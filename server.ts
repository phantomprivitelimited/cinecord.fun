import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const DATA_DIR = path.resolve(__dirname, 'data');
const OWNER_AUTH_FILE = path.join(DATA_DIR, 'owner-auth.json');
const SESSION_SECRET = process.env.OWNER_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

interface OwnerAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface LoginEvent {
  id: string;
  uid: string;
  username: string;
  displayName: string;
  email: string;
  region: string;
  method: string;
  timestamp: string;
}

interface ActivityEvent {
  id: string;
  kind: string;
  actor: string;
  detail: string;
  timestamp: string;
}

interface ServerTagPayload {
  serverId: string;
  text: string;
  icon: string;
  color: string;
}

interface ActivityPayload {
  type: 'playing' | 'watching' | 'listening' | 'streaming';
  title: string;
  logoKey: string;
  startedAt: number;
}

interface PublicPresence {
  uid: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  overlayId: string;
  nameplateId: string;
  fontId: string;
  serverTag: ServerTagPayload | null;
  currentActivity: ActivityPayload | null;
  region: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  currentServerName?: string;
  currentChannelName?: string;
  connectedAt: string;
}

interface ClientSession extends PublicPresence {
  email: string;
  socket: WebSocket;
}

const clients = new Map<WebSocket, ClientSession>();
const knownUsers = new Map<string, { uid: string; username: string; displayName: string; email: string; region: string; lastSeen: string }>();
const loginHistory: LoginEvent[] = [];
const recentEvents: ActivityEvent[] = [];
const counters = {
  totalLogins: 0,
  totalMessagesObserved: 0,
  totalUploads: 0,
  totalServersCreated: 0,
};

function pushEvent(kind: string, actor: string, detail: string) {
  recentEvents.unshift({
    id: crypto.randomUUID(),
    kind,
    actor,
    detail: detail.slice(0, 220),
    timestamp: new Date().toISOString(),
  });
  if (recentEvents.length > 120) recentEvents.length = 120;
}

function readOwnerAuthFile(): OwnerAuthRecord | null {
  try {
    if (!fs.existsSync(OWNER_AUTH_FILE)) return null;
    const raw = fs.readFileSync(OWNER_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as OwnerAuthRecord;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signOwnerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnerToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: string; exp?: number };
    return parsed.role === 'owner' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function isOwnerPasswordConfigured(): { configured: boolean; source: 'env' | 'claimed' | 'none' } {
  const envPass = process.env.OWNER_DASHBOARD_PASSWORD?.trim();
  if (envPass) return { configured: true, source: 'env' };
  if (readOwnerAuthFile()) return { configured: true, source: 'claimed' };
  return { configured: false, source: 'none' };
}

function checkOwnerPassword(candidate: string): boolean {
  const envPass = process.env.OWNER_DASHBOARD_PASSWORD?.trim();
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const saved = readOwnerAuthFile();
  if (!saved) return false;
  return verifyPassword(candidate, saved.salt, saved.hash);
}

function sanitizeServerTag(raw: unknown): ServerTagPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.serverId !== 'string' || typeof r.text !== 'string') return null;
  return {
    serverId: r.serverId.slice(0, 128),
    text: r.text.slice(0, 8),
    icon: typeof r.icon === 'string' ? r.icon.slice(0, 16) : '🏷️',
    color: typeof r.color === 'string' ? r.color.slice(0, 16) : '#6366f1',
  };
}

function sanitizeActivity(raw: unknown): ActivityPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.title !== 'string' || !r.title.trim()) return null;
  const verb = r.type === 'watching' || r.type === 'listening' || r.type === 'streaming' ? r.type : 'playing';
  return {
    type: verb,
    title: r.title.slice(0, 64),
    logoKey: typeof r.logoKey === 'string' ? r.logoKey.slice(0, 32) : 'custom',
    startedAt: typeof r.startedAt === 'number' && Number.isFinite(r.startedAt) ? r.startedAt : Date.now(),
  };
}

function getOnlineSnapshot(): PublicPresence[] {
  const byUid = new Map<string, PublicPresence>();
  for (const session of clients.values()) {
    byUid.set(session.uid, {
      uid: session.uid,
      username: session.username,
      displayName: session.displayName,
      avatarUrl: session.avatarUrl,
      overlayId: session.overlayId,
      nameplateId: session.nameplateId,
      fontId: session.fontId,
      serverTag: session.serverTag,
      currentActivity: session.currentActivity,
      region: session.region,
      status: session.status,
      currentServerName: session.currentServerName,
      currentChannelName: session.currentChannelName,
      connectedAt: session.connectedAt,
    });
  }
  return Array.from(byUid.values());
}

function broadcastAll(payload: unknown) {
  const raw = JSON.stringify(payload);
  for (const ws of clients.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    }
  }
}

function broadcastPresence() {
  broadcastAll({
    type: 'presence:list',
    users: getOnlineSnapshot(),
  });
}

function safeJsonParse(raw: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    return null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16mb' }));

  // Allow cross-origin requests from Vercel frontend when hosted separately
  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const reqOrigin = req.headers.origin;
    if (allowedOrigins.length === 0) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (reqOrigin && allowedOrigins.includes(reqOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', reqOrigin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, uptime: Math.round(process.uptime()) });
  });

  // Secure static serving for uploaded photos, videos, server icons, and banners
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9_.\-]+$/.test(filename)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(resolved);
  });

  // Upload endpoint for chat images/videos, custom stickers/GIFs, server PFPs, and banners
  app.post('/api/uploads', (req, res) => {
    const body = req.body as { dataUrl?: unknown; kind?: unknown; filename?: unknown };
    if (typeof body?.dataUrl !== 'string') {
      res.status(400).json({ error: 'Missing dataUrl' });
      return;
    }

    const match = body.dataUrl.match(/^data:([a-zA-Z0-9\/\-\.+]*);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Unsupported media format.' });
      return;
    }

    const mime = match[1] || 'image/png';
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 12 * 1024 * 1024) {
      res.status(413).json({ error: 'File exceeds 12MB upload limit.' });
      return;
    }

    const extMap: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/svg+xml': 'svg',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
    };
    const ext = extMap[mime] || (mime.includes('image') ? 'png' : 'bin');
    const safeName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).json({ error: 'Invalid target path' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    counters.totalUploads += 1;
    pushEvent('upload', 'Member', `Uploaded ${mime} asset (${Math.round(buffer.length / 1024)} KB)`);

    res.json({
      url: `/uploads/${safeName}`,
      mime,
      size: buffer.length,
    });
  });

  // Public presence endpoint for online status synchronization
  app.get('/api/presence', (_req, res) => {
    res.json({ onlineUsers: getOnlineSnapshot() });
  });

  // Owner Console: Status & First-Run Claim / Login
  app.get('/api/owner/status', (_req, res) => {
    const status = isOwnerPasswordConfigured();
    res.json(status);
  });

  app.post('/api/owner/bootstrap', (req, res) => {
    const current = isOwnerPasswordConfigured();
    if (current.configured) {
      res.status(409).json({ error: 'Owner password is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const record: OwnerAuthRecord = {
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(OWNER_AUTH_FILE, JSON.stringify(record, null, 2), { flag: 'wx' });
    const token = signOwnerToken();
    pushEvent('owner', 'Platform Owner', 'Claimed Owner Console password');
    res.json({ token });
  });

  app.post('/api/owner/login', (req, res) => {
    const current = isOwnerPasswordConfigured();
    if (!current.configured) {
      res.status(400).json({ error: 'Owner password not set up yet.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !checkOwnerPassword(password)) {
      res.status(401).json({ error: 'Invalid owner password.' });
      return;
    }
    const token = signOwnerToken();
    pushEvent('owner', 'Platform Owner', 'Logged into Owner Console');
    res.json({ token });
  });

  app.post('/api/owner/reset', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const record: OwnerAuthRecord = {
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    try {
      fs.writeFileSync(OWNER_AUTH_FILE, JSON.stringify(record, null, 2), { flag: 'w' });
    } catch {
      res.status(500).json({ error: 'Failed to reset owner password' });
      return;
    }
    const token = signOwnerToken();
    pushEvent('owner', 'Platform Owner', 'Reset Owner Console password');
    res.json({ token });
  });

  app.get('/api/owner/stats', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token || !verifyOwnerToken(token)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const onlineSessions = Array.from(clients.values()).map((c) => ({
      uid: c.uid,
      username: c.username,
      displayName: c.displayName,
      email: c.email,
      region: c.region,
      status: c.status,
      currentServerName: c.currentServerName || 'Home / Direct Messages',
      currentChannelName: c.currentChannelName || 'Browsing',
      connectedAt: c.connectedAt,
    }));

    res.json({
      counters: {
        ...counters,
        onlineNow: new Set(onlineSessions.map((s) => s.uid)).size,
        knownUsersCount: knownUsers.size,
      },
      onlineSessions,
      knownUsers: Array.from(knownUsers.values()),
      loginHistory: loginHistory.slice(0, 60),
      recentEvents: recentEvents.slice(0, 80),
    });
  });

  // Vite dev middleware or production dist static serving
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));
  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      const msg = safeJsonParse(raw.toString());
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'user:hello') {
        const uid = typeof msg.uid === 'string' ? msg.uid.slice(0, 128) : '';
        if (!uid) return;
        const username = typeof msg.username === 'string' ? msg.username.slice(0, 32) : 'member';
        const displayName = typeof msg.displayName === 'string' ? msg.displayName.slice(0, 64) : username;
        const avatarUrl = typeof msg.avatarUrl === 'string' ? msg.avatarUrl.slice(0, 1024) : '';
        const overlayId = typeof msg.overlayId === 'string' ? msg.overlayId.slice(0, 48) : '';
        const nameplateId = typeof msg.nameplateId === 'string' ? msg.nameplateId.slice(0, 48) : '';
        const fontId = typeof msg.fontId === 'string' ? msg.fontId.slice(0, 48) : '';
        const serverTag = sanitizeServerTag(msg.serverTag);
        const currentActivity = sanitizeActivity(msg.currentActivity);
        const region = typeof msg.region === 'string' ? msg.region.slice(0, 64) : 'Global';
        const email = typeof msg.email === 'string' ? msg.email.slice(0, 160) : '';
        const method = typeof msg.method === 'string' ? msg.method.slice(0, 32) : 'session';
        const status = (msg.status === 'idle' || msg.status === 'dnd' || msg.status === 'offline') ? msg.status : 'online';

        const existingSession = clients.get(ws);
        const nowIso = new Date().toISOString();

        clients.set(ws, {
          uid,
          username,
          displayName,
          avatarUrl,
          overlayId,
          nameplateId,
          fontId,
          serverTag,
          currentActivity,
          region,
          email,
          status,
          socket: ws,
          connectedAt: existingSession?.connectedAt || nowIso,
          currentServerName: existingSession?.currentServerName,
          currentChannelName: existingSession?.currentChannelName,
        });

        knownUsers.set(uid, { uid, username, displayName, email, region, lastSeen: nowIso });

        if (!existingSession) {
          counters.totalLogins += 1;
          loginHistory.unshift({
            id: crypto.randomUUID(),
            uid,
            username,
            displayName,
            email,
            region,
            method,
            timestamp: nowIso,
          });
          if (loginHistory.length > 200) loginHistory.length = 200;
          pushEvent('login', `${displayName} (@${username})`, `Signed in from ${region}`);
        }

        broadcastPresence();
        return;
      }

      const session = clients.get(ws);
      if (!session) return;

      if (msg.type === 'user:status') {
        if (msg.status === 'online' || msg.status === 'idle' || msg.status === 'dnd' || msg.status === 'offline') {
          session.status = msg.status;
        }
        if (typeof msg.currentServerName === 'string') session.currentServerName = msg.currentServerName.slice(0, 64);
        if (typeof msg.currentChannelName === 'string') session.currentChannelName = msg.currentChannelName.slice(0, 48);
        if (typeof msg.region === 'string') session.region = msg.region.slice(0, 64);
        if (typeof msg.displayName === 'string') session.displayName = msg.displayName.slice(0, 64);
        if (typeof msg.avatarUrl === 'string') session.avatarUrl = msg.avatarUrl.slice(0, 1024);
        if (typeof msg.overlayId === 'string') session.overlayId = msg.overlayId.slice(0, 48);
        if (typeof msg.nameplateId === 'string') session.nameplateId = msg.nameplateId.slice(0, 48);
        if (typeof msg.fontId === 'string') session.fontId = msg.fontId.slice(0, 48);
        if ('serverTag' in msg) session.serverTag = sanitizeServerTag(msg.serverTag);
        if ('currentActivity' in msg) session.currentActivity = sanitizeActivity(msg.currentActivity);
        broadcastPresence();
        return;
      }

      if (msg.type === 'telemetry:event') {
        const kind = typeof msg.kind === 'string' ? msg.kind.slice(0, 32) : 'activity';
        const detail = typeof msg.detail === 'string' ? msg.detail.slice(0, 200) : '';
        if (kind === 'message') counters.totalMessagesObserved += 1;
        if (kind === 'server_created') counters.totalServersCreated += 1;
        if (detail) pushEvent(kind, `${session.displayName} (@${session.username})`, detail);
        return;
      }
    });

    ws.on('close', () => {
      const session = clients.get(ws);
      if (session) {
        clients.delete(ws);
        broadcastPresence();
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CineCord server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CineCord server:', err);
  process.exit(1);
});
