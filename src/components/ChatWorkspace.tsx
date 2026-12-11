import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Gift,
  Hash,
  Image as ImageIcon,
  Lock,
  Megaphone,
  Menu,
  Paperclip,
  Plus,
  Reply,
  Send,
  Smile,
  Sparkles,
  Sticker,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, isSafeHttpUrl, makeSafeId, OperationType, uploadMediaFile } from '../lib/firebase';
import {
  BUILTIN_GIFS,
  BUILTIN_STICKERS,
  EMOJI_CATEGORIES,
  getFontClass,
  GIFT_BAR_ITEMS,
  GiftItem,
} from '../constants/catalog';
import {
  ChannelMessage,
  CustomAsset,
  DirectMessage,
  DirectThread,
  Server,
  ServerChannel,
  ServerRole,
  UserProfile,
} from '../types';
import { AvatarFrame } from './AvatarFrame';
import { ServerTagBadge } from './ServerTagBadge';

interface ChatWorkspaceProps {
  mode: 'channel' | 'dm';
  profile: UserProfile;
  server?: Server;
  channel?: ServerChannel;
  dmThread?: DirectThread;
  dmPartnerName?: string;
  canText?: boolean;
  canSendMedia?: boolean;
  isStaff?: boolean;
  authorRoleColor?: string;
  onSelectAuthor: (uid: string) => void;
  onCoinsSpent: (newCoins: number) => void;
  onTelemetry: (kind: string, detail: string) => void;
  onFirstMessageQuest?: () => void;
  onMediaOrGiftQuest?: () => void;
  onOpenMobileNav?: () => void;
  onOpenMobileMembers?: () => void;
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  mode,
  profile,
  server,
  channel,
  dmThread,
  dmPartnerName,
  canText = true,
  canSendMedia = true,
  isStaff = false,
  authorRoleColor,
  onSelectAuthor,
  onCoinsSpent,
  onTelemetry,
  onFirstMessageQuest,
  onMediaOrGiftQuest,
  onOpenMobileNav,
  onOpenMobileMembers,
}) => {
  const [messages, setMessages] = useState<(ChannelMessage | DirectMessage)[]>([]);
  const [customAssets, setCustomAssets] = useState<CustomAsset[]>([]);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; snippet: string } | null>(null);
  const [drawer, setDrawer] = useState<'none' | 'emoji' | 'sticker' | 'gif' | 'gift'>('none');
  const [emojiCategory, setEmojiCategory] = useState<string>('Reactions');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Custom GIF/Sticker creation inside drawer
  const [customAssetTitle, setCustomAssetTitle] = useState('');
  const [customAssetUrl, setCustomAssetUrl] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const path =
    mode === 'channel' && server && channel
      ? `servers/${server.id}/channels/${channel.id}/messages`
      : mode === 'dm' && dmThread
      ? `directMessages/${dmThread.id}/messages`
      : null;

  useEffect(() => {
    if (!path) {
      setMessages([]);
      return;
    }
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => d.data() as ChannelMessage | DirectMessage));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [path]);

  useEffect(() => {
    const q = query(collection(db, 'customAssets'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setCustomAssets(snap.docs.map((d) => d.data() as CustomAsset));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customAssets')
    );
    return unsub;
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMessageDoc = async (payload: {
    content: string;
    type: 'text' | 'media' | 'gif' | 'sticker' | 'gift' | 'bot';
    mediaUrl?: string;
    mediaKind?: string;
    giftName?: string;
    giftValue?: number;
  }) => {
    if (!path) return;
    setError('');

    // Auto-mod check for server channel
    if (mode === 'channel' && server?.botEnabled && server.botAutoModWords?.length) {
      const lower = payload.content.toLowerCase();
      const blockedHit = server.botAutoModWords.find((w) => w && lower.includes(w));
      if (blockedHit) {
        setError(`Message blocked by ${server.botName || 'ServerBot'} auto-moderation filter.`);
        return;
      }
    }

    const msgId = makeSafeId('msg');
    try {
      if (mode === 'channel' && server && channel) {
        await setDoc(doc(db, path, msgId), {
          id: msgId,
          serverId: server.id,
          channelId: channel.id,
          authorId: profile.uid,
          authorName: profile.displayName,
          authorAvatar: profile.avatarUrl || '',
          authorOverlay: profile.overlayId || '',
          authorFont: profile.fontId || '',
          authorNameplate: profile.nameplateId || '',
          authorServerTag: profile.serverTag || null,
          authorRoleColor: authorRoleColor || '#f1f5f9',
          content: payload.content.slice(0, 2000),
          type: payload.type,
          ...(payload.mediaUrl ? { mediaUrl: payload.mediaUrl.slice(0, 1024) } : {}),
          ...(payload.mediaKind ? { mediaKind: payload.mediaKind } : {}),
          ...(payload.giftName ? { giftName: payload.giftName } : {}),
          ...(typeof payload.giftValue === 'number' ? { giftValue: payload.giftValue } : {}),
          ...(replyTo ? { replyToId: replyTo.id, replyToSnippet: replyTo.snippet.slice(0, 160) } : {}),
          reactions: {},
          createdAt: serverTimestamp(),
        });
      } else if (mode === 'dm' && dmThread) {
        await setDoc(doc(db, path, msgId), {
          id: msgId,
          threadId: dmThread.id,
          authorId: profile.uid,
          authorName: profile.displayName,
          authorAvatar: profile.avatarUrl || '',
          content: payload.content.slice(0, 2000),
          type: payload.type === 'bot' ? 'text' : payload.type,
          ...(payload.mediaUrl ? { mediaUrl: payload.mediaUrl.slice(0, 1024) } : {}),
          ...(payload.mediaKind ? { mediaKind: payload.mediaKind } : {}),
          ...(payload.giftName ? { giftName: payload.giftName } : {}),
          ...(typeof payload.giftValue === 'number' ? { giftValue: payload.giftValue } : {}),
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'directMessages', dmThread.id), {
          lastMessage: (payload.content || payload.giftName || `[${payload.type}]`).slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      }

      setReplyTo(null);
      onTelemetry('message', `Sent ${payload.type} message`);
      onFirstMessageQuest?.();
      if (payload.type === 'media' || payload.type === 'gift') {
        onMediaOrGiftQuest?.();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${path}/${msgId}`);
    }
  };

  const handleBotSlashCommand = async (raw: string): Promise<boolean> => {
    if (mode !== 'channel' || !server?.botEnabled || !raw.startsWith('/')) return false;
    const parts = raw.slice(1).trim().split(' ');
    const cmd = parts[0]?.toLowerCase();
    const arg = parts.slice(1).join(' ').trim();
    const botLabel = server.botName || 'ServerBot';

    let botReply = '';
    if (cmd === 'help') {
      botReply = `[${botLabel}] Commands: /help · /roll [sides] · /poll Question | Opt1 | Opt2 · /announce <text>`;
    } else if (cmd === 'roll') {
      const sides = Math.max(2, Math.min(1000, Number(arg) || 6));
      const roll = Math.floor(Math.random() * sides) + 1;
      botReply = `[${botLabel}] ${profile.displayName} rolled ${roll} (1–${sides})`;
    } else if (cmd === 'poll') {
      const segments = arg.split('|').map((s) => s.trim()).filter(Boolean);
      const q = segments[0] || 'Squad poll?';
      const opts = segments.slice(1);
      botReply = `[${botLabel} Poll] ${q} — Options: ${opts.length ? opts.join(' / ') : 'Yes / No'}`;
    } else if (cmd === 'announce') {
      botReply = `[${botLabel} Announcement] ${arg || 'Attention all members!'}`;
    } else {
      return false;
    }

    await sendMessageDoc({ content: botReply, type: 'bot' });
    return true;
  };

  const handleSubmitText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !canText) return;
    setText('');

    const handledByBot = await handleBotSlashCommand(trimmed);
    if (handledByBot) return;

    await sendMessageDoc({ content: trimmed, type: 'text' });
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file || !canSendMedia) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadMediaFile(file);
      const isVideo = res.mime.startsWith('video/');
      await sendMessageDoc({
        content: file.name,
        type: 'media',
        mediaUrl: res.url,
        mediaKind: isVideo ? 'video' : 'image',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Media upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSendGift = async (gift: GiftItem) => {
    if (profile.coins < gift.cost) {
      setError(`You need ${gift.cost} Coins to send ${gift.name}. Complete Quests to earn more!`);
      return;
    }
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        coins: increment(-gift.cost),
        updatedAt: serverTimestamp(),
      });
      onCoinsSpent(profile.coins - gift.cost);
      await sendMessageDoc({
        content: `${gift.emoji} Sent ${gift.name} — ${gift.note}`,
        type: 'gift',
        giftName: `${gift.emoji} ${gift.name}`,
        giftValue: gift.cost,
      });
      setDrawer('none');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const handleAddCustomAsset = async (kind: 'gif' | 'sticker') => {
    if (!customAssetTitle.trim() || !isSafeHttpUrl(customAssetUrl)) {
      setError('Provide a title and a valid image/GIF URL.');
      return;
    }
    const id = makeSafeId(kind);
    try {
      await setDoc(doc(db, 'customAssets', id), {
        id,
        creatorId: profile.uid,
        title: customAssetTitle.trim().slice(0, 64),
        kind,
        url: customAssetUrl.trim().slice(0, 1024),
        createdAt: serverTimestamp(),
      });
      setCustomAssetTitle('');
      setCustomAssetUrl('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `customAssets/${id}`);
    }
  };

  const handleCustomAssetFile = async (file: File | undefined, kind: 'gif' | 'sticker') => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadMediaFile(file);
      const id = makeSafeId(kind);
      await setDoc(doc(db, 'customAssets', id), {
        id,
        creatorId: profile.uid,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 64) || `Custom ${kind}`,
        kind,
        url: res.url,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const toggleReaction = async (msg: ChannelMessage, emoji: string) => {
    if (mode !== 'channel' || !path) return;
    const reactions = { ...(msg.reactions || {}) };
    const list = new Set(reactions[emoji] || []);
    if (list.has(profile.uid)) list.delete(profile.uid);
    else list.add(profile.uid);
    if (list.size === 0) delete reactions[emoji];
    else reactions[emoji] = Array.from(list);
    try {
      await updateDoc(doc(db, path, msg.id), { reactions });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${path}/${msg.id}`);
    }
  };

  const deleteMessage = async (msgId: string) => {
    if (!path) return;
    try {
      await deleteDoc(doc(db, path, msgId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${path}/${msgId}`);
    }
  };

  const allStickers = [
    ...BUILTIN_STICKERS,
    ...customAssets.filter((a) => a.kind === 'sticker').map((a) => ({ id: a.id, title: a.title, kind: 'sticker' as const, url: a.url })),
  ];
  const allGifs = [
    ...BUILTIN_GIFS,
    ...customAssets.filter((a) => a.kind === 'gif').map((a) => ({ id: a.id, title: a.title, kind: 'gif' as const, url: a.url })),
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)]">
      {mode === 'channel' && channel ? (
        <div className="px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {onOpenMobileNav && (
              <button
                type="button"
                onClick={onOpenMobileNav}
                aria-label="Open servers and channels"
                className="md:hidden min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-primary)] shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            {channel.type === 'announcement' ? (
              <Megaphone className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <Hash className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
            )}
            <h2 className="text-sm font-semibold font-display truncate">{channel.name}</h2>
            {channel.topic && (
              <span className="hidden sm:inline text-xs text-[var(--text-muted)] truncate">· {channel.topic}</span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!canText && (
              <span className="text-xs text-rose-400 flex items-center gap-1 shrink-0">
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Role Read-Only</span>
              </span>
            )}
            {onOpenMobileMembers && (
              <button
                type="button"
                onClick={onOpenMobileMembers}
                aria-label="Open server members"
                className="lg:hidden min-h-[40px] min-w-[40px] -mr-1 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              >
                <Users className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="px-3 sm:px-5 py-2.5 sm:py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {onOpenMobileNav && (
              <button
                type="button"
                onClick={onOpenMobileNav}
                aria-label="Open messages and servers"
                className="md:hidden min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-primary)] shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-sm font-semibold font-display truncate">DM · {dmPartnerName || 'Friend'}</h2>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-3 sm:py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-sm font-semibold">No messages yet</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Send a message, upload photos or videos, drop a custom sticker, or send a gift from the Gift Bar.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const chMsg = msg as ChannelMessage;
            const isBot = msg.type === 'bot';
            const canDelete = msg.authorId === profile.uid || isStaff;
            return (
              <div key={msg.id} className="group flex items-start gap-3 hover:bg-[var(--bg-surface)]/45 -mx-2 px-2 py-1.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => onSelectAuthor(msg.authorId)}
                  className="shrink-0 mt-0.5"
                >
                  <AvatarFrame
                    src={msg.authorAvatar}
                    name={msg.authorName}
                    overlayId={chMsg.authorOverlay}
                    size="sm"
                  />
                </button>

                <div className="flex-1 min-w-0 space-y-1">
                  {chMsg.replyToSnippet && (
                    <p className="text-xs text-[var(--text-muted)] truncate pl-2 border-l border-[var(--border-subtle)]">
                      Replying to: {chMsg.replyToSnippet}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectAuthor(msg.authorId)}
                        className={`text-sm font-semibold hover:underline truncate ${isBot ? '' : getFontClass(chMsg.authorFont)}`}
                        style={{ color: isBot ? 'var(--accent)' : chMsg.authorRoleColor || 'var(--text-primary)' }}
                      >
                        {isBot ? `${server?.botName || 'ServerBot'}` : msg.authorName}
                      </button>
                      {!isBot && <ServerTagBadge tag={chMsg.authorServerTag} />}
                      {isBot && <span className="text-[11px] font-mono text-[var(--accent)]">BOT UTILITY</span>}
                    </div>

                    <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 flex items-center gap-1 transition-opacity shrink-0">
                      {mode === 'channel' && (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleReaction(chMsg, '🔥')}
                            className="px-1.5 py-0.5 rounded text-xs hover:bg-[var(--bg-elevated)]"
                            title="React"
                          >
                            🔥
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleReaction(chMsg, '🍿')}
                            className="px-1.5 py-0.5 rounded text-xs hover:bg-[var(--bg-elevated)]"
                            title="React"
                          >
                            🍿
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyTo({ id: msg.id, snippet: msg.content || msg.giftName || '[media]' })}
                            className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                            title="Reply"
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteMessage(msg.id)}
                          className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {msg.type === 'gift' ? (
                    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10">
                      <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-amber-300">{msg.giftName}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {msg.content} · <span className="font-mono tabular-nums">{msg.giftValue} Coins</span>
                        </p>
                      </div>
                    </div>
                  ) : msg.type === 'sticker' || msg.type === 'gif' ? (
                    <div className="pt-1">
                      {isSafeHttpUrl(msg.mediaUrl) && (
                        <img
                          src={msg.mediaUrl}
                          alt={msg.content}
                          referrerPolicy="no-referrer"
                          className={msg.type === 'sticker' ? 'w-28 h-28 sm:w-32 sm:h-32 rounded-xl object-contain' : 'max-w-[240px] sm:max-w-xs w-full rounded-xl border border-[var(--border-subtle)]'}
                        />
                      )}
                    </div>
                  ) : msg.type === 'media' && msg.mediaUrl && isSafeHttpUrl(msg.mediaUrl) ? (
                    <div className="space-y-1.5 pt-1">
                      {msg.mediaKind === 'video' ? (
                        <video
                          src={msg.mediaUrl}
                          controls
                          className="max-w-full sm:max-w-md max-h-72 rounded-xl border border-[var(--border-subtle)] bg-black"
                        />
                      ) : (
                        <img
                          src={msg.mediaUrl}
                          alt={msg.content || 'Uploaded photo'}
                          referrerPolicy="no-referrer"
                          className="max-w-full sm:max-w-md max-h-72 rounded-xl border border-[var(--border-subtle)] object-contain"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap break-words leading-relaxed">
                      {msg.content}
                    </p>
                  )}

                  {mode === 'channel' && chMsg.reactions && Object.keys(chMsg.reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.entries(chMsg.reactions).map(([emoji, uids]) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => toggleReaction(chMsg, emoji)}
                          className={`px-2 py-0.5 rounded-md text-xs border transition-colors ${
                            uids.includes(profile.uid)
                              ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          {emoji} <span className="font-mono tabular-nums">{uids.length}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Interactive Drawers: Emoji / Stickers / GIFs / Gift Bar */}
      {drawer !== 'none' && (
        <div className="mx-2.5 sm:mx-5 mb-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 space-y-3 shrink-0 max-h-[45vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['emoji', 'sticker', 'gif', 'gift'] as const).map((tabId) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setDrawer(tabId)}
                  className={`px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium capitalize ${
                    drawer === tabId ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {tabId === 'gift' ? `Gift (${profile.coins})` : tabId}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setDrawer('none')} className="p-1.5 text-[var(--text-secondary)] shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>

          {drawer === 'emoji' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(EMOJI_CATEGORIES).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEmojiCategory(cat)}
                    className={`px-2.5 py-1 rounded text-xs ${
                      emojiCategory === cat ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                {EMOJI_CATEGORIES[emojiCategory].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setText((prev) => prev + em)}
                    className="p-1.5 text-lg rounded hover:bg-[var(--bg-elevated)]"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(drawer === 'sticker' || drawer === 'gif') && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-44 overflow-y-auto">
                {(drawer === 'sticker' ? allStickers : allGifs).map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    disabled={!canText}
                    onClick={() => {
                      sendMessageDoc({
                        content: asset.title,
                        type: drawer,
                        mediaUrl: asset.url,
                        mediaKind: drawer,
                      });
                      setDrawer('none');
                    }}
                    className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] flex flex-col items-center gap-1"
                  >
                    <img src={asset.url} alt={asset.title} referrerPolicy="no-referrer" className="w-full h-16 object-contain rounded" />
                    <span className="text-[11px] truncate w-full text-center text-[var(--text-secondary)]">{asset.title}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <input
                  type="text"
                  value={customAssetTitle}
                  onChange={(e) => setCustomAssetTitle(e.target.value)}
                  placeholder={`Custom ${drawer} title`}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                />
                <input
                  type="text"
                  value={customAssetUrl}
                  onChange={(e) => setCustomAssetUrl(e.target.value)}
                  placeholder="Image/GIF URL..."
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                />
                <button
                  type="button"
                  onClick={() => handleAddCustomAsset(drawer)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add URL</span>
                </button>
                <label className="cursor-pointer px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Upload {drawer.toUpperCase()}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleCustomAssetFile(e.target.files?.[0], drawer)}
                  />
                </label>
              </div>
            </div>
          )}

          {drawer === 'gift' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {GIFT_BAR_ITEMS.map((gift) => (
                <button
                  key={gift.id}
                  type="button"
                  disabled={!canText || profile.coins < gift.cost}
                  onClick={() => handleSendGift(gift)}
                  className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] text-left flex items-center justify-between gap-2 disabled:opacity-45"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {gift.emoji} {gift.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{gift.note}</p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[var(--accent)] tabular-nums shrink-0">
                    {gift.cost}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Composer */}
      <div className="px-2.5 sm:px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4 pt-2 shrink-0 space-y-2">
        {replyTo && (
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
            <span className="truncate">Replying to: {replyTo.snippet}</span>
            <button type="button" onClick={() => setReplyTo(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <form
          onSubmit={handleSubmitText}
          className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/mp4,video/webm"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={!canSendMedia || uploading}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 flex items-center justify-center shrink-0"
            title="Upload Photo or Video"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <input
            type="text"
            disabled={!canText}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              !canText
                ? 'Role read-only.'
                : uploading
                ? 'Uploading...'
                : mode === 'channel'
                ? `Message #${channel?.name || 'channel'}`
                : `Message ${dmPartnerName || 'friend'}`
            }
            className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none disabled:opacity-50"
          />

          {/* Mobile compact drawer toggle (covers Emoji, Stickers, GIFs, Gift Bar via tabs) */}
          <button
            type="button"
            onClick={() => setDrawer(drawer === 'none' ? 'emoji' : 'none')}
            className="sm:hidden min-h-[40px] min-w-[40px] p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center justify-center shrink-0"
            title="Emoji, Stickers, GIFs & Gifts"
          >
            <Smile className="w-4 h-4" />
          </button>

          {/* Desktop inline action buttons */}
          <button
            type="button"
            onClick={() => setDrawer(drawer === 'emoji' ? 'none' : 'emoji')}
            className="hidden sm:flex p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] shrink-0"
            title="Emoji"
          >
            <Smile className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDrawer(drawer === 'sticker' ? 'none' : 'sticker')}
            className="hidden sm:flex p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] shrink-0"
            title="Stickers"
          >
            <Sticker className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDrawer(drawer === 'gif' ? 'none' : 'gif')}
            className="hidden sm:flex px-2 py-1 rounded-lg text-xs font-mono font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] shrink-0"
            title="GIFs"
          >
            GIF
          </button>
          <button
            type="button"
            onClick={() => setDrawer(drawer === 'gift' ? 'none' : 'gift')}
            className="hidden sm:flex p-2 rounded-lg text-amber-400 hover:bg-[var(--bg-elevated)] shrink-0"
            title="Open Gift Bar"
          >
            <Gift className="w-4 h-4" />
          </button>
          <button
            type="submit"
            disabled={!canText || !text.trim()}
            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-2 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] disabled:opacity-40 flex items-center justify-center shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
