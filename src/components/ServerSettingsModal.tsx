import React, { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Bot, Copy, Hash, Plus, Shield, Tag, Trash2, Upload, Users, Megaphone, X } from 'lucide-react';
import { db, handleFirestoreError, makeSafeId, OperationType, uploadMediaFile } from '../lib/firebase';
import { GAME_CATEGORIES, GLOBAL_REGIONS } from '../constants/catalog';
import { ChannelType, JoinPolicy, Server, ServerChannel, ServerMember, ServerRole } from '../types';
import { SERVER_TAG_COLORS, SERVER_TAG_ICONS, ServerTagBadge } from './ServerTagBadge';

interface ServerSettingsModalProps {
  server: Server;
  channels: ServerChannel[];
  roles: ServerRole[];
  members: ServerMember[];
  currentUserId: string;
  onClose: () => void;
  onClaimRoleQuest?: () => void;
}

const ROLE_COLORS = ['#f59e0b', '#38bdf8', '#10b981', '#fb7185', '#a78bfa', '#f97316', '#94a3b8'];

export const ServerSettingsModal: React.FC<ServerSettingsModalProps> = ({
  server,
  channels,
  roles,
  members,
  currentUserId,
  onClose,
  onClaimRoleQuest,
}) => {
  const [tab, setTab] = useState<'overview' | 'channels' | 'roles' | 'members' | 'bot'>('overview');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  // Overview state
  const [name, setName] = useState(server.name);
  const [description, setDescription] = useState(server.description || '');
  const [gameCategory, setGameCategory] = useState(server.gameCategory);
  const [region, setRegion] = useState(server.region || GLOBAL_REGIONS[0]);
  const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>(server.joinPolicy);
  const [iconUrl, setIconUrl] = useState(server.iconUrl || '');
  const [bannerUrl, setBannerUrl] = useState(server.bannerUrl || '');
  const [tagText, setTagText] = useState(server.tagText || '');
  const [tagIcon, setTagIcon] = useState(server.tagIcon || '💎');
  const [tagColor, setTagColor] = useState(server.tagColor || '#818cf8');
  const [uploading, setUploading] = useState(false);

  // Channel creation state
  const [newChName, setNewChName] = useState('');
  const [newChType, setNewChType] = useState<ChannelType>('text');
  const [newChCategory, setNewChCategory] = useState('Text Channels');
  const [newChTopic, setNewChTopic] = useState('');

  // Role creation / editing state
  const [editingRoleId, setEditingRoleId] = useState<string | null>(roles[0]?.id || null);
  const [roleName, setRoleName] = useState('');
  const [roleColor, setRoleColor] = useState(ROLE_COLORS[0]);
  const [roleHoist, setRoleHoist] = useState(true);

  // Bot state
  const [botEnabled, setBotEnabled] = useState(server.botEnabled);
  const [botName, setBotName] = useState(server.botName || 'ServerBot');
  const [botWelcomeMessage, setBotWelcomeMessage] = useState(
    server.botWelcomeMessage || 'Welcome! Type /help for server commands.'
  );
  const [autoModText, setAutoModText] = useState((server.botAutoModWords || []).join(', '));

  const notify = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(''), 2400);
  };

  const handleUpload = async (file: File | undefined, target: 'icon' | 'banner') => {
    if (!file) return;
    setUploading(true);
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

  const saveOverview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await updateDoc(doc(db, 'servers', server.id), {
        name: name.trim().slice(0, 64),
        description: description.trim().slice(0, 400),
        gameCategory,
        region,
        joinPolicy,
        iconUrl: iconUrl.trim().slice(0, 1024),
        bannerUrl: bannerUrl.trim().slice(0, 1024),
        tagText: tagText.trim().slice(0, 6),
        tagIcon: tagIcon.slice(0, 16),
        tagColor: tagColor.slice(0, 16),
        updatedAt: serverTimestamp(),
      });
      notify('Server settings & tag updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `servers/${server.id}`);
    }
  };

  const regenerateInvite = async () => {
    const nextCode = Math.random().toString(36).slice(2, 10).toUpperCase();
    try {
      await updateDoc(doc(db, 'servers', server.id), {
        inviteCode: nextCode,
        updatedAt: serverTimestamp(),
      });
      notify('New invite code generated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `servers/${server.id}`);
    }
  };

  const handleDeleteServer = async () => {
    if (server.ownerId !== currentUserId) {
      setError('Only the server creator can delete this server.');
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to delete server "${server.name}"? This action cannot be undone.`);
    if (!confirmed) return;
    try {
      await deleteDoc(doc(db, 'servers', server.id));
      onClose();
      window.location.reload();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `servers/${server.id}`);
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChName.trim()) return;
    const chId = makeSafeId('ch');
    try {
      await setDoc(doc(db, 'servers', server.id, 'channels', chId), {
        id: chId,
        serverId: server.id,
        name: newChName.trim().slice(0, 48),
        topic: newChTopic.trim().slice(0, 200),
        type: newChType,
        categoryName: newChCategory.trim().slice(0, 48) || 'Channels',
        position: channels.length,
        locked: false,
        createdBy: currentUserId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewChName('');
      setNewChTopic('');
      notify('Channel created.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `servers/${server.id}/channels/${chId}`);
    }
  };

  const handleDeleteChannel = async (channelId: string) => {
    if (channels.length <= 1) {
      setError('A server must keep at least one channel.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'servers', server.id, 'channels', channelId));
      notify('Channel removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `servers/${server.id}/channels/${channelId}`);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;
    const roleId = makeSafeId('role');
    try {
      await setDoc(doc(db, 'servers', server.id, 'roles', roleId), {
        id: roleId,
        serverId: server.id,
        name: roleName.trim().slice(0, 48),
        color: roleColor,
        position: 50,
        hoist: roleHoist,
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
      setRoleName('');
      setEditingRoleId(roleId);
      onClaimRoleQuest?.();
      notify('Custom role created.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `servers/${server.id}/roles/${roleId}`);
    }
  };

  const updateRoleField = async (role: ServerRole, patch: Partial<ServerRole>) => {
    try {
      await updateDoc(doc(db, 'servers', server.id, 'roles', role.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      notify(`Updated role "${role.name}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `servers/${server.id}/roles/${role.id}`);
    }
  };

  const toggleRoleChannelBlock = async (role: ServerRole, channelId: string, mode: 'allow' | 'block') => {
    const blocked = new Set(role.blockedChannelIds || []);
    const allowed = new Set(role.allowedChannelIds || []);
    if (mode === 'block') {
      if (blocked.has(channelId)) blocked.delete(channelId);
      else {
        blocked.add(channelId);
        allowed.delete(channelId);
      }
    } else {
      if (allowed.has(channelId)) allowed.delete(channelId);
      else {
        allowed.add(channelId);
        blocked.delete(channelId);
      }
    }
    await updateRoleField(role, {
      allowedChannelIds: Array.from(allowed),
      blockedChannelIds: Array.from(blocked),
    });
  };

  const toggleMemberRole = async (member: ServerMember, roleId: string) => {
    const nextSet = new Set(member.roleIds || []);
    if (nextSet.has(roleId)) nextSet.delete(roleId);
    else nextSet.add(roleId);
    const nextRoleIds = Array.from(nextSet);

    try {
      await updateDoc(doc(db, 'servers', server.id, 'members', member.uid), {
        roleIds: nextRoleIds,
        updatedAt: serverTimestamp(),
      });

      // Sync staffIds on server document for delegated management permissions
      const staffRoleIds = new Set(
        roles.filter((r) => r.canManageServer || r.canManageRoles || r.canManageChannels || r.canKickBan).map((r) => r.id)
      );
      const nextStaff = new Set(server.staffIds || [server.ownerId]);
      const hasStaffRole = nextRoleIds.some((id) => staffRoleIds.has(id));
      if (hasStaffRole) nextStaff.add(member.uid);
      else if (member.uid !== server.ownerId) nextStaff.delete(member.uid);

      await updateDoc(doc(db, 'servers', server.id), {
        staffIds: Array.from(nextStaff).slice(0, 30),
        updatedAt: serverTimestamp(),
      });

      notify(`Updated roles for ${member.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `servers/${server.id}/members/${member.uid}`);
    }
  };

  const toggleBanMember = async (member: ServerMember) => {
    if (member.uid === server.ownerId) return;
    try {
      await updateDoc(doc(db, 'servers', server.id, 'members', member.uid), {
        banned: !member.banned,
        updatedAt: serverTimestamp(),
      });
      notify(member.banned ? `Unbanned ${member.displayName}` : `Banned ${member.displayName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `servers/${server.id}/members/${member.uid}`);
    }
  };

  const saveBotSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const words = autoModText
      .split(',')
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 30);
    try {
      await updateDoc(doc(db, 'servers', server.id), {
        botEnabled,
        botName: botName.trim().slice(0, 48) || 'ServerBot',
        botWelcomeMessage: botWelcomeMessage.trim().slice(0, 300),
        botAutoModWords: words,
        updatedAt: serverTimestamp(),
      });
      notify('Server Bot settings saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `servers/${server.id}`);
    }
  };

  const activeRole = roles.find((r) => r.id === editingRoleId) || roles[0] || null;
  const fullInviteString = `${server.id}:${server.inviteCode}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-4xl h-[92dvh] sm:h-[86vh] flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--border-subtle)] shrink-0 gap-2">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold font-display truncate">{server.name} — Server Settings</h2>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {server.gameCategory} · {server.region || 'Global'}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {savedNotice && <span className="text-xs text-emerald-400 font-medium hidden sm:inline">{savedNotice}</span>}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row flex-1 min-h-0">
          <nav className="flex md:flex-col overflow-x-auto md:overflow-y-auto md:w-48 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-2 md:p-3 gap-1 md:space-y-1 shrink-0">
            {[
              { id: 'overview', label: 'Overview & Invite', icon: Users },
              { id: 'channels', label: 'Channels', icon: Hash },
              { id: 'roles', label: 'Roles & Permissions', icon: Shield },
              { id: 'members', label: 'Members & Bans', icon: Users },
              { id: 'bot', label: 'Server Bot', icon: Bot },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors whitespace-nowrap shrink-0 md:w-full ${
                    tab === item.id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {error && <p className="text-xs text-rose-400">{error}</p>}

            {tab === 'overview' && (
              <form onSubmit={saveOverview} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Server PFP (Image or GIF)</label>
                    <div className="flex items-center gap-3">
                      <img src={iconUrl} alt="Server icon" referrerPolicy="no-referrer" className="w-14 h-14 rounded-xl object-cover" />
                      <label className="cursor-pointer px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploading ? 'Uploading...' : 'Change PFP / GIF'}</span>
                        <input type="file" accept="image/*,.gif" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0], 'icon')} />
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
                      <img src={bannerUrl} alt="Banner" referrerPolicy="no-referrer" className="w-24 h-14 rounded-lg object-cover" />
                      <label className="cursor-pointer px-3 py-2 rounded-lg text-xs border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Change Banner / GIF</span>
                        <input type="file" accept="image/*,.gif" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0], 'banner')} />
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
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Game Category</label>
                    <select
                      value={gameCategory}
                      onChange={(e) => setGameCategory(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                    >
                      {GAME_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Region</label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                    >
                      {GLOBAL_REGIONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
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
                      <option value="open">Open Discovery (Anyone)</option>
                      <option value="invite_only">Invite Only (Invite Code Required)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] resize-none"
                  />
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span>Custom Server Tag (Members Can Equip on Profile)</span>
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Appears beside member names in Chat and Profiles (e.g. GOAT, ZROY, NOPE).
                      </p>
                    </div>
                    {tagText.trim() && (
                      <ServerTagBadge
                        size="sm"
                        tag={{ serverId: server.id, text: tagText.trim(), icon: tagIcon, color: tagColor }}
                      />
                    )}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--text-secondary)]">Tag Text (1–6 chars)</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={tagText}
                        onChange={(e) => setTagText(e.target.value)}
                        placeholder="e.g. GOAT"
                        className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--text-secondary)]">Badge Icon</label>
                      <div className="flex flex-wrap gap-1">
                        {SERVER_TAG_ICONS.map((ic) => (
                          <button
                            key={ic}
                            type="button"
                            onClick={() => setTagIcon(ic)}
                            className={`w-7 h-7 rounded border text-xs flex items-center justify-center ${
                              tagIcon === ic ? 'border-[var(--accent)] bg-[var(--bg-elevated)]' : 'border-[var(--border-subtle)]'
                            }`}
                          >
                            {ic}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--text-secondary)]">Glow Tint</label>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {SERVER_TAG_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setTagColor(c.value)}
                            className={`w-6 h-6 rounded-full border-2 ${
                              tagColor === c.value ? 'border-white scale-110' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: c.value }}
                            title={c.name}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">Shareable Global Invite Token</span>
                    <button type="button" onClick={regenerateInvite} className="text-xs text-[var(--accent)] hover:underline">
                      Regenerate
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-xs font-mono px-3 py-2 rounded bg-[var(--bg-surface)] truncate">{fullInviteString}</code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(fullInviteString);
                        notify('Invite token copied!');
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>

                <button type="submit" className="px-5 py-2 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)]">
                  Save Overview
                </button>

                {server.ownerId === currentUserId && (
                  <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5 space-y-3 mt-6">
                    <div>
                      <h4 className="text-sm font-semibold text-rose-400 font-display">Danger Zone</h4>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        Permanently delete this server and remove all channels, roles, and messages. This cannot be undone.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDeleteServer}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      Delete Server
                    </button>
                  </div>
                )}
              </form>
            )}

            {tab === 'channels' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateChannel} className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-4">
                  <h3 className="text-sm font-semibold font-display">Create Channel</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newChName}
                      onChange={(e) => setNewChName(e.target.value)}
                      placeholder="channel-name"
                      className="px-3 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                    <select
                      value={newChType}
                      onChange={(e) => setNewChType(e.target.value as ChannelType)}
                      className="px-3 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    >
                      <option value="text">Text / Chill Chat</option>
                      <option value="announcement">Announcement Channel</option>
                      <option value="theater">🎬 MultiMovies Theater (Watch Party)</option>
                    </select>
                    <input
                      type="text"
                      value={newChCategory}
                      onChange={(e) => setNewChCategory(e.target.value)}
                      placeholder="Category (e.g. Text Channels)"
                      className="px-3 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                    <input
                      type="text"
                      value={newChTopic}
                      onChange={(e) => setNewChTopic(e.target.value)}
                      placeholder="Channel topic..."
                      className="px-3 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Channel</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {channels.filter((ch) => (ch.type as string) !== 'voice').map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between px-4 py-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {ch.type === 'announcement' ? (
                          <Megaphone className="w-4 h-4 text-sky-400" />
                        ) : (
                          <Hash className="w-4 h-4 text-[var(--text-secondary)]" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{ch.name}</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {ch.categoryName || 'Channels'} · {ch.type}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteChannel(ch.id)}
                        className="p-1.5 rounded hover:bg-rose-500/15 text-rose-400"
                        title="Delete channel"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'roles' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateRole} className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-3">
                  <h3 className="text-sm font-semibold font-display">Create Custom Role</h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      required
                      value={roleName}
                      onChange={(e) => setRoleName(e.target.value)}
                      placeholder="Role name (e.g. Admin, VIP, Moderator)"
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                    <div className="flex items-center gap-1.5">
                      {ROLE_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setRoleColor(c)}
                          className={`w-6 h-6 rounded-full border-2 ${roleColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <input type="checkbox" checked={roleHoist} onChange={(e) => setRoleHoist(e.target.checked)} />
                      <span>Display on right sidebar</span>
                    </label>
                    <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)]">
                      Create Role
                    </button>
                  </div>
                </form>

                <div className="grid md:grid-cols-12 gap-4">
                  <div className="md:col-span-4 space-y-1.5">
                    {roles.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setEditingRoleId(r.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border ${
                          activeRole?.id === r.id
                            ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                          <span className="truncate">{r.name}</span>
                        </span>
                        <span className="font-mono text-[var(--text-muted)]">{r.hoist ? 'Hoisted' : 'Flat'}</span>
                      </button>
                    ))}
                  </div>

                  {activeRole && (
                    <div className="md:col-span-8 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold" style={{ color: activeRole.color }}>
                          Permissions for {activeRole.name}
                        </h4>
                        <label className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={activeRole.hoist}
                            onChange={(e) => updateRoleField(activeRole, { hoist: e.target.checked })}
                          />
                          <span>Display separately in right member sidebar</span>
                        </label>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                        {[
                          { key: 'canText', label: 'Can Send Text Messages' },
                          { key: 'canSendMedia', label: 'Can Upload Photos & Videos' },
                          { key: 'canInvite', label: 'Can Invite Friends' },
                          { key: 'canManageChannels', label: 'Can Create / Edit Channels' },
                          { key: 'canManageRoles', label: 'Can Manage Roles' },
                          { key: 'canKickBan', label: 'Can Kick / Ban Members' },
                        ].map((perm) => {
                          const checked = Boolean(activeRole[perm.key as keyof ServerRole]);
                          return (
                            <label
                              key={perm.key}
                              className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer"
                            >
                              <span>{perm.label}</span>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => updateRoleField(activeRole, { [perm.key]: e.target.checked })}
                              />
                            </label>
                          );
                        })}
                      </div>

                      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                        <p className="text-xs font-semibold text-[var(--text-secondary)]">
                          Where This Role Can Text (Per-Channel Rules)
                        </p>
                        <div className="space-y-1.5">
                          {channels.map((ch) => {
                            const isBlocked = (activeRole.blockedChannelIds || []).includes(ch.id);
                            return (
                              <div
                                key={ch.id}
                                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-surface)] text-xs"
                              >
                                <span className="font-mono">#{ch.name}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleRoleChannelBlock(activeRole, ch.id, 'block')}
                                  className={`px-2.5 py-1 rounded text-xs font-medium ${
                                    isBlocked ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                                  }`}
                                >
                                  {isBlocked ? 'Texting Blocked' : 'Texting Allowed'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'members' && (
              <div className="space-y-3">
                {members.map((m) => (
                  <div
                    key={m.uid}
                    className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold">
                          {m.displayName} <span className="text-xs font-mono text-[var(--text-muted)]">@{m.username}</span>
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {m.region || 'Global'} {m.banned ? '· BANNED' : ''}
                        </p>
                      </div>
                      {m.uid !== server.ownerId && (
                        <button
                          type="button"
                          onClick={() => toggleBanMember(m)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                            m.banned ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {m.banned ? 'Unban Member' : 'Ban Member'}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {roles.map((r) => {
                        const assigned = (m.roleIds || []).includes(r.id);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => toggleMemberRole(m, r.id)}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                              assigned
                                ? 'border-[var(--accent)] bg-[var(--bg-elevated)]'
                                : 'border-[var(--border-subtle)] opacity-60 hover:opacity-100'
                            }`}
                            style={{ color: r.color }}
                          >
                            {assigned ? '✓ ' : '+ '}
                            {r.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'bot' && (
              <form onSubmit={saveBotSettings} className="space-y-5">
                <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold font-display">Deterministic Server Utility Bot</h3>
                      <p className="text-xs text-[var(--text-secondary)]">Rule-based command & moderation utility (no AI chatbot).</p>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input type="checkbox" checked={botEnabled} onChange={(e) => setBotEnabled(e.target.checked)} />
                      <span>Enabled</span>
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Bot Name</label>
                    <input
                      type="text"
                      value={botName}
                      onChange={(e) => setBotName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Welcome Message</label>
                    <input
                      type="text"
                      value={botWelcomeMessage}
                      onChange={(e) => setBotWelcomeMessage(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Auto-Mod Blocked Words (comma-separated)</label>
                    <input
                      type="text"
                      value={autoModText}
                      onChange={(e) => setAutoModText(e.target.value)}
                      placeholder="spam, scamlink"
                      className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                  </div>

                  <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-2 border-t border-[var(--border-subtle)]">
                    <p className="font-semibold text-[var(--text-primary)]">Available Slash Commands in Chat:</p>
                    <p className="font-mono">/help · /roll 20 · /poll Question | Opt A | Opt B · /announce Message</p>
                  </div>
                </div>

                <button type="submit" className="px-5 py-2 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)]">
                  Save Bot Config
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
