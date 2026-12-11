import React, { useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Gamepad2, Tag, Upload, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType, uploadMediaFile } from '../lib/firebase';
import { GENERATED_ASSETS, getFontClass, GLOBAL_REGIONS, SHOP_ITEMS } from '../constants/catalog';
import {
  ActivityLogEntry,
  ActivityVerb,
  Server,
  ServerTag,
  SocialConnections,
  UserActivity,
  UserProfile,
  UserStatus,
} from '../types';
import { ACTIVITY_PRESETS, ActivityLogo, formatActivityHeadline } from './ActivityBadge';
import { AvatarFrame } from './AvatarFrame';
import { NameplateBar } from './NameplateBar';
import { ProfileFrameWrapper } from './ProfileFrameWrapper';
import { ServerTagBadge } from './ServerTagBadge';

interface ProfileModalProps {
  profile: UserProfile;
  joinedServers: Server[];
  onClose: () => void;
  onUpdated: (next: UserProfile) => void;
}

const DURATION_OPTIONS = [
  { label: 'Just started (live)', minutes: 1 },
  { label: '30 mins', minutes: 30 },
  { label: '1 hour', minutes: 60 },
  { label: '2 hours', minutes: 120 },
  { label: '3 hours', minutes: 180 },
  { label: '5 hours', minutes: 300 },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({ profile, joinedServers, onClose, onUpdated }) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio || '');
  const [region, setRegion] = useState(profile.region || GLOBAL_REGIONS[0]);
  const [status, setStatus] = useState<UserStatus>(profile.status || 'online');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || '');
  const [bannerUrl, setBannerUrl] = useState(profile.bannerUrl || '');
  const [templateTheme, setTemplateTheme] = useState(profile.templateTheme || 'pitch-black');
  const [overlayId, setOverlayId] = useState(profile.overlayId || '');
  const [profileFrameId, setProfileFrameId] = useState(profile.profileFrameId || '');
  const [profileEffectId, setProfileEffectId] = useState(profile.profileEffectId || '');
  const [nameplateId, setNameplateId] = useState(profile.nameplateId || '');
  const [fontId, setFontId] = useState(profile.fontId || 'font-default');
  const [selectedTagServerId, setSelectedTagServerId] = useState(profile.serverTag?.serverId || '');
  const [connections, setConnections] = useState<SocialConnections>(profile.connections || {});

  // Activity state
  const [activityEnabled, setActivityEnabled] = useState(Boolean(profile.currentActivity));
  const [activityVerb, setActivityVerb] = useState<ActivityVerb>(profile.currentActivity?.type || 'watching');
  const [activityTitle, setActivityTitle] = useState(profile.currentActivity?.title || 'YouTube');
  const [activityLogoKey, setActivityLogoKey] = useState(profile.currentActivity?.logoKey || 'youtube');
  const [activityMinutes, setActivityMinutes] = useState<number>(() => {
    if (!profile.currentActivity?.startedAt) return 60;
    return Math.max(1, Math.round((Date.now() - profile.currentActivity.startedAt) / 60000));
  });

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const owned = new Set(profile.ownedItems || ['theme-pitch-black', 'theme-obsidian-studio', 'font-default']);
  const hasStudioNitro = profile.nitroTier === 'nitro_studio';
  const availableThemes = SHOP_ITEMS.filter((item) => item.category === 'theme' && (item.price === 0 || owned.has(item.id)));
  const availableOverlays = SHOP_ITEMS.filter((item) => item.category === 'overlay' && (owned.has(item.id) || hasStudioNitro));
  const availableProfileFrames = SHOP_ITEMS.filter((item) => item.category === 'profile_frame' && (owned.has(item.id) || hasStudioNitro));
  const availableProfileEffects = SHOP_ITEMS.filter((item) => item.category === 'profile_effect' && (owned.has(item.id) || hasStudioNitro));
  const availableNameplates = SHOP_ITEMS.filter((item) => item.category === 'nameplate' && (owned.has(item.id) || hasStudioNitro));
  const availableFonts = SHOP_ITEMS.filter((item) => item.category === 'font' && (item.price === 0 || owned.has(item.id) || hasStudioNitro));

  const serversWithTags = joinedServers.filter((srv) => Boolean(srv.tagText && srv.tagText.trim()));
  const selectedServerForTag = serversWithTags.find((s) => s.id === selectedTagServerId);
  const resolvedServerTag: ServerTag | null = selectedServerForTag
    ? {
        serverId: selectedServerForTag.id,
        text: (selectedServerForTag.tagText || '').trim().slice(0, 8),
        icon: selectedServerForTag.tagIcon || '💎',
        color: selectedServerForTag.tagColor || '#818cf8',
      }
    : null;

  const previewActivity: UserActivity | null =
    activityEnabled && activityTitle.trim()
      ? {
          type: activityVerb,
          title: activityTitle.trim().slice(0, 64),
          logoKey: activityLogoKey || 'custom',
          startedAt: Date.now() - Math.max(1, activityMinutes) * 60000,
        }
      : null;

  const handleFileUpload = async (file: File | undefined, target: 'avatar' | 'banner') => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadMediaFile(file);
      if (target === 'avatar') setAvatarUrl(res.url);
      else setBannerUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanHandle = username.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '');
    if (cleanHandle.length < 2 || cleanHandle.length > 32) {
      setError('Username must be 2–32 characters (letters, numbers, underscores, periods).');
      return;
    }
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }

    setSaving(true);
    try {
      if (cleanHandle !== profile.username.toLowerCase()) {
        const handleRef = doc(db, 'usernames', cleanHandle);
        const snap = await getDoc(handleRef);
        if (snap.exists() && snap.data().uid !== profile.uid) {
          setError(`@${cleanHandle} is already taken. Choose another username.`);
          setSaving(false);
          return;
        }
        await setDoc(handleRef, {
          handle: cleanHandle,
          uid: profile.uid,
          displayName: displayName.trim().slice(0, 64),
          avatarUrl: avatarUrl.trim().slice(0, 1024),
          updatedAt: serverTimestamp(),
        });
      }

      const cleanedConnections: SocialConnections = {};
      (['youtube', 'instagram', 'twitter', 'twitch', 'github', 'spotify'] as const).forEach((key) => {
        const val = connections[key]?.trim();
        if (val) cleanedConnections[key] = val.slice(0, 180);
      });

      // Merge current activity into activityHistory so hours played/watched accumulate
      const nextHistory: ActivityLogEntry[] = [...(profile.activityHistory || [])];
      if (previewActivity) {
        const existingIdx = nextHistory.findIndex(
          (entry) =>
            entry.title.toLowerCase() === previewActivity.title.toLowerCase() &&
            entry.type === previewActivity.type
        );
        const entryMins = Math.max(1, activityMinutes);
        if (existingIdx >= 0) {
          const prev = nextHistory[existingIdx];
          nextHistory[existingIdx] = {
            ...prev,
            logoKey: previewActivity.logoKey,
            totalMinutes: Math.max(prev.totalMinutes, entryMins),
            lastPlayedAt: Date.now(),
          };
        } else {
          nextHistory.unshift({
            id: `${previewActivity.logoKey}_${Date.now()}`,
            type: previewActivity.type,
            title: previewActivity.title,
            logoKey: previewActivity.logoKey,
            totalMinutes: entryMins,
            lastPlayedAt: Date.now(),
          });
        }
      }
      const boundedHistory = nextHistory.slice(0, 20);

      const userPath = `users/${profile.uid}`;
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          username: cleanHandle,
          displayName: displayName.trim().slice(0, 64),
          bio: bio.trim().slice(0, 400),
          region: region.slice(0, 64),
          status,
          avatarUrl: avatarUrl.trim().slice(0, 1024),
          bannerUrl: bannerUrl.trim().slice(0, 1024),
          templateTheme,
          overlayId,
          profileFrameId,
          profileEffectId,
          nameplateId,
          fontId,
          serverTag: resolvedServerTag,
          currentActivity: previewActivity,
          activityHistory: boundedHistory,
          connections: cleanedConnections,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }

      onUpdated({
        ...profile,
        username: cleanHandle,
        displayName: displayName.trim().slice(0, 64),
        bio: bio.trim().slice(0, 400),
        region,
        status,
        avatarUrl: avatarUrl.trim(),
        bannerUrl: bannerUrl.trim(),
        templateTheme,
        overlayId,
        profileFrameId,
        profileEffectId,
        nameplateId,
        fontId,
        serverTag: resolvedServerTag,
        currentActivity: previewActivity,
        activityHistory: boundedHistory,
        connections: cleanedConnections,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--border-subtle)] sticky top-0 bg-[var(--bg-surface)] z-10">
          <h2 className="text-base sm:text-lg font-semibold font-display truncate">Customize Profile &amp; Cosmetics</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 sm:p-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Profile Picture (Image or GIF)</label>
              <div className="flex items-center gap-3">
                <AvatarFrame src={avatarUrl} name={displayName} overlayId={overlayId} size="md" />
                <label className="cursor-pointer px-3 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:opacity-90 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload PFP / GIF'}</span>
                  <input
                    type="file"
                    accept="image/*,.gif"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], 'avatar')}
                  />
                </label>
              </div>
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Or paste image / GIF URL..."
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Profile Banner (Image or GIF)</label>
              <div className="h-14 rounded-lg overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)] relative">
                {bannerUrl ? (
                  <img src={bannerUrl} alt="Banner" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)]">No banner set</div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-1.5 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Banner / GIF</span>
                  <input
                    type="file"
                    accept="image/*,.gif"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], 'banner')}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setBannerUrl(GENERATED_ASSETS.bannerAuroraSky)}
                  className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Aurora Preset
                </button>
                <button
                  type="button"
                  onClick={() => setBannerUrl(GENERATED_ASSETS.bannerObsidianStudio)}
                  className="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Studio Preset
                </button>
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
              <label className="text-xs font-medium text-[var(--text-secondary)]">Display Name</label>
              <input
                type="text"
                required
                maxLength={64}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Custom @username</label>
              <input
                type="text"
                required
                maxLength={32}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm font-mono bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">State / Country Region</label>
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
              <label className="text-xs font-medium text-[var(--text-secondary)]">Presence Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as UserStatus)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                <option value="online">Online</option>
                <option value="idle">Idle / Away</option>
                <option value="dnd">Do Not Disturb</option>
                <option value="offline">Appear Offline</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Bio</label>
            <textarea
              rows={2}
              maxLength={400}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell friends what games you play or communities you hang out in..."
              className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] resize-none"
            />
          </div>

          {/* Current Activity Status Builder */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-emerald-400" />
                <div>
                  <p className="text-xs font-semibold">Profile Activity Status (Games &amp; Watching)</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Shows what you&apos;re playing or watching with logo &amp; hours on your profile and Activity tab.
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={activityEnabled}
                  onChange={(e) => setActivityEnabled(e.target.checked)}
                />
                <span>Show Activity</span>
              </label>
            </div>

            {activityEnabled && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {ACTIVITY_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        setActivityLogoKey(preset.key);
                        setActivityVerb(preset.defaultVerb);
                        if (preset.key !== 'custom') setActivityTitle(preset.label);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs border flex items-center gap-1.5 transition-colors ${
                        activityLogoKey === preset.key
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ActivityLogo logoKey={preset.key} size={14} />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--text-secondary)]">Action</label>
                    <select
                      value={activityVerb}
                      onChange={(e) => setActivityVerb(e.target.value as ActivityVerb)}
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    >
                      <option value="playing">Playing</option>
                      <option value="watching">Watching</option>
                      <option value="listening">Listening to</option>
                      <option value="streaming">Streaming</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--text-secondary)]">Game / App Name</label>
                    <input
                      type="text"
                      maxLength={64}
                      value={activityTitle}
                      onChange={(e) => setActivityTitle(e.target.value)}
                      placeholder="YouTube, Minecraft, Valorant..."
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--text-secondary)]">Time Elapsed</label>
                    <select
                      value={activityMinutes}
                      onChange={(e) => setActivityMinutes(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                    >
                      {DURATION_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={opt.minutes}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {previewActivity && (
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-emerald-500/30">
                    <ActivityLogo logoKey={previewActivity.logoKey} size={22} />
                    <span className="text-xs font-medium text-emerald-300">
                      {formatActivityHeadline(previewActivity)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Server Tag Attachment */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-semibold">Attach Server Tag to Profile</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Pick a custom tag created by one of your joined servers (configured in Server Settings).
                  </p>
                </div>
              </div>
              {resolvedServerTag && <ServerTagBadge tag={resolvedServerTag} size="sm" />}
            </div>
            <select
              value={selectedTagServerId}
              onChange={(e) => setSelectedTagServerId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
            >
              <option value="">No Server Tag</option>
              {serversWithTags.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.tagIcon || '💎'} {srv.tagText} — from {srv.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Template Theme (Shop)</label>
              <select
                value={templateTheme}
                onChange={(e) => setTemplateTheme(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                {availableThemes.map((t) => (
                  <option key={t.id} value={t.value}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Avatar Overlay (Shop)</label>
              <select
                value={overlayId}
                onChange={(e) => setOverlayId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                <option value="">None</option>
                {availableOverlays.map((o) => (
                  <option key={o.id} value={o.value}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Profile Frame (Shop)</label>
              <select
                value={profileFrameId}
                onChange={(e) => setProfileFrameId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                <option value="">None</option>
                {availableProfileFrames.map((f) => (
                  <option key={f.id} value={f.value}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Profile Effect (Shop)</label>
              <select
                value={profileEffectId}
                onChange={(e) => setProfileEffectId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                <option value="">None</option>
                {availableProfileEffects.map((ef) => (
                  <option key={ef.id} value={ef.value}>
                    {ef.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Nameplate (Shop)</label>
              <select
                value={nameplateId}
                onChange={(e) => setNameplateId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                <option value="">None</option>
                {availableNameplates.map((np) => (
                  <option key={np.id} value={np.value}>
                    {np.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Display Font (Shop)</label>
              <select
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              >
                {availableFonts.map((fn) => (
                  <option key={fn.id} value={fn.value}>
                    {fn.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-4">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Live Animated Cosmetics Preview</p>
            <div className="flex flex-col items-center gap-4 pt-3 pb-2">
              <ProfileFrameWrapper frameId={profileFrameId} effectId={profileEffectId} compact className="w-72">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
                  <div className="h-14 bg-[var(--bg-elevated)]">
                    {bannerUrl ? (
                      <img src={bannerUrl} alt="Preview banner" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900" />
                    )}
                  </div>
                  <div className="px-4 pb-4 -mt-7 space-y-1.5">
                    <AvatarFrame
                      src={avatarUrl}
                      name={displayName}
                      overlayId={overlayId}
                      size="md"
                      borderClassName="border-4 border-[var(--bg-canvas)]"
                    />
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className={`text-sm font-bold truncate ${getFontClass(fontId)}`}>{displayName || 'Display Name'}</p>
                      <ServerTagBadge tag={resolvedServerTag} />
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">@{username || 'username'}</p>
                    {previewActivity && (
                      <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-300">
                        <ActivityLogo logoKey={previewActivity.logoKey} size={16} />
                        <span className="truncate">{formatActivityHeadline(previewActivity)}</span>
                      </div>
                    )}
                    {bio && <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{bio}</p>}
                  </div>
                </div>
              </ProfileFrameWrapper>

              <div className="w-full max-w-xs space-y-1">
                <p className="text-[11px] text-[var(--text-muted)] text-center">Member Sidebar Nameplate</p>
                <NameplateBar
                  nameplateId={nameplateId}
                  fontId={fontId}
                  serverTag={resolvedServerTag}
                  activityLogoKey={previewActivity?.logoKey}
                  activityText={previewActivity ? formatActivityHeadline(previewActivity) : undefined}
                  displayName={displayName || 'Display Name'}
                  subtitle={region || 'Global'}
                  avatarUrl={avatarUrl}
                  overlayId={overlayId}
                  isOnline={status !== 'offline'}
                  compact
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
            <h3 className="text-sm font-semibold font-display">Social Connections</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {(['youtube', 'instagram', 'twitter', 'twitch', 'github', 'spotify'] as const).map((platform) => (
                <div key={platform} className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] capitalize">{platform}</label>
                  <input
                    type="text"
                    value={connections[platform] || ''}
                    onChange={(e) => setConnections((prev) => ({ ...prev, [platform]: e.target.value }))}
                    placeholder={`https://${platform}.com/yourhandle`}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                  />
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-5 py-2 rounded-lg text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
