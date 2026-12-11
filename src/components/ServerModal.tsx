import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Globe, Lock, Plus, Search, Upload, Users, X } from 'lucide-react';
import { db, handleFirestoreError, makeSafeId, OperationType, uploadMediaFile } from '../lib/firebase';
import { GAME_CATEGORIES, GENERATED_ASSETS, GLOBAL_REGIONS } from '../constants/catalog';
import { JoinPolicy, Server, UserProfile } from '../types';

interface ServerModalProps {
  profile: UserProfile;
  joinedServerIds: Set<string>;
  onClose: () => void;
  onServerEntered: (serverId: string) => void;
  onTelemetry: (kind: string, detail: string) => void;
}

export const ServerModal: React.FC<ServerModalProps> = ({
  profile,
  joinedServerIds,
  onClose,
  onServerEntered,
  onTelemetry,
}) => {
  const [tab, setTab] = useState<'create' | 'discover'>('create');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [gameCategory, setGameCategory] = useState(GAME_CATEGORIES[0]);
  const [region, setRegion] = useState(profile.region || GLOBAL_REGIONS[0]);
  const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>('open');
  const [iconUrl, setIconUrl] = useState(GENERATED_ASSETS.serverCommunityCrest);
  const [bannerUrl, setBannerUrl] = useState(GENERATED_ASSETS.bannerAuroraSky);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Discover / Join state
  const [inviteInput, setInviteInput] = useState('');
  const [publicServers, setPublicServers] = useState<Server[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingPublic, setLoadingPublic] = useState(false);

  useEffect(() => {
    if (tab !== 'discover') return;
    let active = true;
    const loadOpenServers = async () => {
      setLoadingPublic(true);
      try {
        const q = query(collection(db, 'servers'), where('joinPolicy', '==', 'open'), limit(30));
        const snap = await getDocs(q);
        if (active) {
          setPublicServers(snap.docs.map((d) => d.data() as Server));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'servers');
      } finally {
        if (active) setLoadingPublic(false);
      }
    };
    void loadOpenServers();
    return () => {
      active = false;
    };
  }, [tab]);

  const handleUpload = async (file: File | undefined, target: 'icon' | 'banner') => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadMediaFile(file);
      if (target === 'icon') setIconUrl(res.url);
      else setBannerUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateServer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Server name must be at least 2 characters.');
      return;
    }
    setError('');
    setSubmitting(true);

    const serverId = makeSafeId('srv');
    const inviteCode = (Math.random().toString(36).slice(2) + 'ABCDEFGH').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
    const roleOwnerId = makeSafeId('role');
    const roleMemberId = makeSafeId('role');

    try {
      // 1. Commit the server document first so Firestore rules' exists()/get() checks on /servers/{serverId} succeed
      await setDoc(doc(db, 'servers', serverId), {
        id: serverId,
        name: cleanName.slice(0, 64),
        description: description.trim().slice(0, 400),
        iconUrl: iconUrl.trim().slice(0, 1024),
        bannerUrl: bannerUrl.trim().slice(0, 1024),
        gameCategory,
        region,
        joinPolicy,
        inviteCode,
        ownerId: profile.uid,
        botEnabled: true,
        botName: 'ServerBot',
        botWelcomeMessage: 'Welcome to the server! Type /help for bot commands.',
        botAutoModWords: [],
        staffIds: [profile.uid],
        memberCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 2. Batch-create roles, founder membership, default channels, and user's joinedServers index
      const batch = writeBatch(db);

      batch.set(doc(db, 'servers', serverId, 'roles', roleOwnerId), {
        id: roleOwnerId,
        serverId,
        name: 'Founder',
        color: '#f59e0b',
        position: 100,
        hoist: true,
        canManageServer: true,
        canManageRoles: true,
        canManageChannels: true,
        canInvite: true,
        canText: true,
        canSendMedia: true,
        canKickBan: true,
        allowedChannelIds: [],
        blockedChannelIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'servers', serverId, 'roles', roleMemberId), {
        id: roleMemberId,
        serverId,
        name: 'Member',
        color: '#94a3b8',
        position: 10,
        hoist: true,
        canManageServer: false,
        canManageRoles: false,
        canManageChannels: false,
        canInvite: true,
        canText: true,
        canSendMedia: true,
        canKickBan: false,
        allowedChannelIds: [],
        blockedChannelIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'servers', serverId, 'members', profile.uid), {
        uid: profile.uid,
        serverId,
        displayName: profile.displayName,
        username: profile.username,
        avatarUrl: profile.avatarUrl || '',
        overlayId: profile.overlayId || '',
        nameplateId: profile.nameplateId || '',
        fontId: profile.fontId || '',
        serverTag: profile.serverTag || null,
        region: profile.region || region,
        roleIds: [roleOwnerId],
        banned: false,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const defaultChannels = [
        { name: 'announcements', type: 'announcement', categoryName: 'Information', topic: 'Official server updates' },
        { name: 'general', type: 'text', categoryName: 'Text Channels', topic: 'Hang out, share GIFs, stickers, photos, and videos' },
        { name: 'media-and-clips', type: 'text', categoryName: 'Text Channels', topic: 'Drop screenshots, clips, and custom stickers' },
      ];

      defaultChannels.forEach((ch, idx) => {
        const chId = makeSafeId('ch');
        batch.set(doc(db, 'servers', serverId, 'channels', chId), {
          id: chId,
          serverId,
          name: ch.name,
          topic: ch.topic,
          type: ch.type,
          categoryName: ch.categoryName,
          position: idx,
          locked: false,
          createdBy: profile.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      batch.set(doc(db, 'users', profile.uid, 'joinedServers', serverId), {
        serverId,
        joinedAt: serverTimestamp(),
      });

      await batch.commit();
      onTelemetry('server_created', `Created server "${cleanName}" (${gameCategory})`);
      onServerEntered(serverId);
      onClose();
    } catch (err) {
      console.error('Server creation error:', err);
      setError(err instanceof Error ? err.message : 'Unable to create server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const joinTargetServer = async (srv: Server, providedInvite?: string) => {
    setError('');
    setSubmitting(true);
    try {
      const existingMemberSnap = await getDoc(doc(db, 'servers', srv.id, 'members', profile.uid));
      if (existingMemberSnap.exists()) {
        const data = existingMemberSnap.data();
        if (data.banned) {
          setError('You are banned from this server.');
          setSubmitting(false);
          return;
        }
        await setDoc(doc(db, 'users', profile.uid, 'joinedServers', srv.id), {
          serverId: srv.id,
          joinedAt: serverTimestamp(),
        });
        onServerEntered(srv.id);
        onClose();
        return;
      }

      // Find default member role if any
      const rolesSnap = await getDocs(query(collection(db, 'servers', srv.id, 'roles'), limit(10)));
      const memberRole = rolesSnap.docs.find((d) => d.data().name === 'Member');
      const roleIds = memberRole ? [memberRole.id] : [];

      await setDoc(doc(db, 'servers', srv.id, 'members', profile.uid), {
        uid: profile.uid,
        serverId: srv.id,
        displayName: profile.displayName,
        username: profile.username,
        avatarUrl: profile.avatarUrl || '',
        overlayId: profile.overlayId || '',
        nameplateId: profile.nameplateId || '',
        fontId: profile.fontId || '',
        serverTag: profile.serverTag || null,
        region: profile.region || 'Global / Multi-Region',
        ...(providedInvite ? { inviteCode: providedInvite } : {}),
        roleIds,
        banned: false,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'users', profile.uid, 'joinedServers', srv.id), {
        serverId: srv.id,
        joinedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'servers', srv.id), {
        memberCount: increment(1),
        updatedAt: serverTimestamp(),
      });

      onTelemetry('server_joined', `Joined server "${srv.name}" from ${profile.region || 'Global'}`);
      onServerEntered(srv.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join server. Check invite code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinByInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = inviteInput.trim();
    if (!raw) return;
    setError('');
    setSubmitting(true);
    try {
      // Allow format serverId:INVITECODE or serverId
      const [srvIdPart, codePart] = raw.includes(':') ? raw.split(':') : [raw, ''];
      const srvSnap = await getDoc(doc(db, 'servers', srvIdPart.trim()));
      if (!srvSnap.exists()) {
        setError('Server not found. Paste the full Server ID:InviteCode string.');
        setSubmitting(false);
        return;
      }
      const srv = srvSnap.data() as Server;
      await joinTargetServer(srv, codePart.trim() || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid invite');
      setSubmitting(false);
    }
  };

  const filteredPublic = publicServers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.gameCategory.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.region || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-lg bg-[var(--bg-canvas)] min-w-0">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                tab === 'create' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              Create Server
            </button>
            <button
              type="button"
              onClick={() => setTab('discover')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                tab === 'discover' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              Discover &amp; Join
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'create' ? (
          <form onSubmit={handleCreateServer} className="p-6 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Server Picture / PFP (Image or GIF)</label>
                <div className="flex items-center gap-3">
                  <img
                    src={iconUrl}
                    alt="Server icon"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-[var(--border-subtle)]"
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload PFP / GIF'}</span>
                    <input
                      type="file"
                      accept="image/*,.gif"
                      className="hidden"
                      onChange={(e) => handleUpload(e.target.files?.[0], 'icon')}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="Or paste PFP image / GIF URL..."
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Server Banner (Image or GIF)</label>
                <div className="flex items-center gap-3">
                  <img
                    src={bannerUrl}
                    alt="Server banner"
                    referrerPolicy="no-referrer"
                    className="w-24 h-14 rounded-lg object-cover border border-[var(--border-subtle)]"
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Banner / GIF</span>
                    <input
                      type="file"
                      accept="image/*,.gif"
                      className="hidden"
                      onChange={(e) => handleUpload(e.target.files?.[0], 'banner')}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="Or paste banner image / GIF URL..."
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Server Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={64}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Obsidian Gaming Club"
                  className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Game / Community Category</label>
                <select
                  value={gameCategory}
                  onChange={(e) => setGameCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                >
                  {GAME_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Primary Region</label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                >
                  {GLOBAL_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Who Can Join</label>
                <select
                  value={joinPolicy}
                  onChange={(e) => setJoinPolicy(e.target.value as JoinPolicy)}
                  className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                >
                  <option value="open">Open — Anyone from any state/country</option>
                  <option value="invite_only">Invite Only — Requires invite code</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Description</label>
              <textarea
                rows={2}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Chill chats, gaming squads, custom channels, and community hangouts..."
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] resize-none"
              />
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-[var(--text-secondary)]">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="px-5 py-2 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Creating...' : 'Create Server'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-5">
            <form onSubmit={handleJoinByInvite} className="flex items-center gap-2">
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Paste invite link token (ServerID:InviteCode)..."
                className="flex-1 px-3.5 py-2 rounded-lg text-sm font-mono bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] whitespace-nowrap shrink-0"
              >
                Join by Invite
              </button>
            </form>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search public servers by name, game category, or country..."
                className="w-full pl-9 pr-4 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {loadingPublic ? (
                <p className="text-sm text-[var(--text-secondary)] py-6 text-center">Loading global communities...</p>
              ) : filteredPublic.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
                  No open servers match your filter yet. Create the first one!
                </p>
              ) : (
                filteredPublic.map((srv) => {
                  const alreadyIn = joinedServerIds.has(srv.id);
                  return (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={srv.iconUrl || GENERATED_ASSETS.serverCommunityCrest}
                          alt={srv.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold truncate">{srv.name}</h4>
                          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] truncate">
                            <span>{srv.gameCategory}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Globe className="w-3 h-3" />
                              {srv.region || 'Global'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Users className="w-3 h-3" />
                              {srv.memberCount}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => joinTargetServer(srv)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                          alreadyIn
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        }`}
                      >
                        {alreadyIn ? 'Open' : srv.joinPolicy === 'invite_only' ? <Lock className="w-3.5 h-3.5" /> : 'Join'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
