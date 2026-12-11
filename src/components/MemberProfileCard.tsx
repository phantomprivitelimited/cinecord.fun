import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Check,
  Clock,
  ExternalLink,
  Gamepad2,
  Globe,
  MessageSquare,
  Server as ServerIcon,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { db, isSafeExternalWebUrl } from '../lib/firebase';
import { getFontClass } from '../constants/catalog';
import { Friendship, Server, ServerRole, UserProfile } from '../types';
import {
  ActivityLogo,
  formatActivityHeadline,
  formatHoursTotal,
  VERB_LABEL,
} from './ActivityBadge';
import { AvatarFrame } from './AvatarFrame';
import { NameplateBar } from './NameplateBar';
import { ProfileFrameWrapper } from './ProfileFrameWrapper';
import { ServerTagBadge } from './ServerTagBadge';

interface MemberProfileCardProps {
  member: UserProfile;
  currentUserId: string;
  joinedServers: Server[];
  myFriendIds: string[];
  friendships: Friendship[];
  roles?: ServerRole[];
  isSelf?: boolean;
  onClose: () => void;
  onStartDM?: (target: UserProfile) => void;
  onEditSelf?: () => void;
  onInspectUser?: (uid: string) => void;
}

const CONNECTION_LABELS: Record<string, string> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  twitter: 'X / Twitter',
  twitch: 'Twitch',
  github: 'GitHub',
  spotify: 'Spotify',
};

export const MemberProfileCard: React.FC<MemberProfileCardProps> = ({
  member,
  currentUserId,
  joinedServers,
  myFriendIds,
  friendships,
  roles = [],
  isSelf,
  onClose,
  onStartDM,
  onEditSelf,
  onInspectUser,
}) => {
  const [tab, setTab] = useState<'about' | 'activity' | 'mutual_servers' | 'mutual_friends'>('about');
  const [mutualServers, setMutualServers] = useState<Server[]>([]);
  const [mutualFriends, setMutualFriends] = useState<UserProfile[]>([]);
  const [loadingMutuals, setLoadingMutuals] = useState(true);
  const [friendBusy, setFriendBusy] = useState(false);

  const connections = Object.entries(member.connections || {}).filter(([, val]) => Boolean(val && val.trim()));

  // Friendship relation between currentUserId and member.uid
  const pairId = [currentUserId, member.uid].sort().join('_');
  const existingFriendship = friendships.find(
    (f) => f.id === pairId || (f.participantIds.includes(currentUserId) && f.participantIds.includes(member.uid))
  );

  // Compute Mutual Servers + Mutual Friends on profile inspect
  useEffect(() => {
    let active = true;
    const loadMutuals = async () => {
      setLoadingMutuals(true);
      try {
        // 1. Mutual Servers: check which of current user's joinedServers also contain member.uid
        if (isSelf) {
          if (active) setMutualServers(joinedServers);
        } else {
          const checks = await Promise.all(
            joinedServers.map(async (srv) => {
              try {
                const snap = await getDoc(doc(db, 'servers', srv.id, 'members', member.uid));
                return snap.exists() && !snap.data().banned ? srv : null;
              } catch {
                return null;
              }
            })
          );
          if (active) setMutualServers(checks.filter(Boolean) as Server[]);
        }

        // 2. Mutual Friends: query accepted friendships of member.uid and intersect with myFriendIds
        if (isSelf) {
          const selfFriendDocs = await Promise.all(
            myFriendIds.slice(0, 20).map(async (fid) => {
              try {
                const snap = await getDoc(doc(db, 'users', fid));
                return snap.exists() ? (snap.data() as UserProfile) : null;
              } catch {
                return null;
              }
            })
          );
          if (active) setMutualFriends(selfFriendDocs.filter(Boolean) as UserProfile[]);
        } else {
          const q = query(
            collection(db, 'friendships'),
            where('participantIds', 'array-contains', member.uid),
            where('status', '==', 'accepted'),
            limit(50)
          );
          const snap = await getDocs(q);
          const targetFriendUids = snap.docs
            .map((d) => {
              const data = d.data() as Friendship;
              return data.participantIds.find((id) => id !== member.uid);
            })
            .filter(Boolean) as string[];

          const mySet = new Set(myFriendIds);
          const sharedUids = targetFriendUids.filter((uid) => uid !== currentUserId && mySet.has(uid));

          const sharedProfiles = await Promise.all(
            sharedUids.slice(0, 20).map(async (uid) => {
              try {
                const uSnap = await getDoc(doc(db, 'users', uid));
                return uSnap.exists() ? (uSnap.data() as UserProfile) : null;
              } catch {
                return null;
              }
            })
          );
          if (active) setMutualFriends(sharedProfiles.filter(Boolean) as UserProfile[]);
        }
      } catch {
        // Ignore read restrictions
      } finally {
        if (active) setLoadingMutuals(false);
      }
    };
    void loadMutuals();
    return () => {
      active = false;
    };
  }, [member.uid, currentUserId, isSelf, joinedServers, myFriendIds]);

  const handleSendFriendRequest = async () => {
    if (isSelf || friendBusy) return;
    setFriendBusy(true);
    try {
      await setDoc(doc(db, 'friendships', pairId), {
        id: pairId,
        participantIds: [currentUserId, member.uid].sort(),
        requesterId: currentUserId,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const handleAcceptFriend = async () => {
    if (!existingFriendship || friendBusy) return;
    setFriendBusy(true);
    try {
      await updateDoc(doc(db, 'friendships', existingFriendship.id), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
    } finally {
      setFriendBusy(false);
    }
  };

  const handleRemoveFriend = async () => {
    if (!existingFriendship || friendBusy) return;
    setFriendBusy(true);
    try {
      await deleteDoc(doc(db, 'friendships', existingFriendship.id));
    } finally {
      setFriendBusy(false);
    }
  };

  const activityHistory = member.activityHistory || [];
  const mergedActivityRows = (() => {
    const rows = [...activityHistory];
    if (member.currentActivity) {
      const liveMins = Math.max(1, Math.round((Date.now() - member.currentActivity.startedAt) / 60000));
      const idx = rows.findIndex(
        (r) =>
          r.title.toLowerCase() === member.currentActivity?.title.toLowerCase() &&
          r.type === member.currentActivity?.type
      );
      if (idx >= 0) {
        rows[idx] = { ...rows[idx], totalMinutes: Math.max(rows[idx].totalMinutes, liveMins), lastPlayedAt: Date.now() };
      } else {
        rows.unshift({
          id: 'live-now',
          type: member.currentActivity.type,
          title: member.currentActivity.title,
          logoKey: member.currentActivity.logoKey,
          totalMinutes: liveMins,
          lastPlayedAt: Date.now(),
        });
      }
    }
    return rows;
  })();

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-10 overflow-y-auto" onClick={onClose}>
      <ProfileFrameWrapper frameId={member.profileFrameId} effectId={member.profileEffectId} className="w-full max-w-md my-auto">
        <div
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative h-28 bg-[var(--bg-elevated)]">
            {member.bannerUrl ? (
              <img
                src={member.bannerUrl}
                alt="Profile banner"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-slate-800 via-slate-700 to-slate-900" />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile card"
              className="absolute top-3 right-3 p-2 rounded-lg bg-black/55 text-white hover:bg-black/75 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 sm:px-6 pb-5 sm:pb-6">
            <div className="-mt-10 flex items-end justify-between gap-2">
              <AvatarFrame
                src={member.avatarUrl}
                name={member.displayName}
                overlayId={member.overlayId}
                size="xl"
                borderClassName="border-4 border-[var(--bg-surface)]"
              />

              <div className="flex items-center gap-2">
                {isSelf ? (
                  <button
                    type="button"
                    onClick={onEditSelf}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-90"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    {!existingFriendship ? (
                      <button
                        type="button"
                        disabled={friendBusy}
                        onClick={handleSendFriendRequest}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add Friend</span>
                      </button>
                    ) : existingFriendship.status === 'accepted' ? (
                      <button
                        type="button"
                        disabled={friendBusy}
                        onClick={handleRemoveFriend}
                        title="Click to remove friend"
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 flex items-center gap-1"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Friends</span>
                      </button>
                    ) : existingFriendship.requesterId === currentUserId ? (
                      <button
                        type="button"
                        disabled={friendBusy}
                        onClick={handleRemoveFriend}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      >
                        Request Sent
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={friendBusy}
                        onClick={handleAcceptFriend}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept Friend</span>
                      </button>
                    )}

                    {onStartDM && (
                      <button
                        type="button"
                        onClick={() => onStartDM(member)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-90 flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className={`text-lg font-bold ${getFontClass(member.fontId)}`}>{member.displayName}</h3>
                <ServerTagBadge tag={member.serverTag} size="sm" />
                {member.nitroTier !== 'free' && (
                  <span className="text-xs font-medium text-[var(--accent)] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    {member.nitroTier === 'nitro_studio' ? 'Nitro Studio' : 'Nitro'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-mono">@{member.username}</span>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {member.region || 'Global'}
                </span>
              </div>

              {/* Mutual Counts Bar */}
              <div className="flex items-center gap-3 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTab('mutual_servers')}
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <ServerIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span className="font-semibold tabular-nums">{loadingMutuals ? '...' : mutualServers.length}</span>
                  <span>Mutual Server{mutualServers.length === 1 ? '' : 's'}</span>
                </button>
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                <button
                  type="button"
                  onClick={() => setTab('mutual_friends')}
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-semibold tabular-nums">{loadingMutuals ? '...' : mutualFriends.length}</span>
                  <span>{isSelf ? 'Friend' : 'Mutual Friend'}{mutualFriends.length === 1 ? '' : 's'}</span>
                </button>
              </div>

              {member.nameplateId && (
                <div className="pt-2">
                  <NameplateBar
                    nameplateId={member.nameplateId}
                    fontId={member.fontId}
                    serverTag={member.serverTag}
                    displayName={member.displayName}
                    subtitle={`@${member.username}`}
                    avatarUrl={member.avatarUrl}
                    overlayId={member.overlayId}
                    isOnline={member.status !== 'offline'}
                    compact
                  />
                </div>
              )}
            </div>

            {/* Profile Section Tabs */}
            <div className="mt-4 flex items-center gap-1 border-b border-[var(--border-subtle)] text-xs">
              {[
                { id: 'about', label: 'About Me' },
                { id: 'activity', label: 'Activity' },
                { id: 'mutual_servers', label: `Mutual Servers (${mutualServers.length})` },
                { id: 'mutual_friends', label: `${isSelf ? 'Friends' : 'Mutual Friends'} (${mutualFriends.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`px-2.5 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
                    tab === t.id
                      ? 'border-[var(--accent)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="mt-4 max-h-64 overflow-y-auto space-y-4 pr-1">
              {tab === 'about' && (
                <>
                  {member.currentActivity && (
                    <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center gap-3">
                      <ActivityLogo logoKey={member.currentActivity.logoKey} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-emerald-400">ACTIVE NOW</p>
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {formatActivityHeadline(member.currentActivity)}
                        </p>
                      </div>
                    </div>
                  )}

                  {member.bio && (
                    <div>
                      <p className="text-xs font-medium text-[var(--text-muted)] mb-1">About Me</p>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{member.bio}</p>
                    </div>
                  )}

                  {roles.length > 0 && (
                    <div className="pt-3 border-t border-[var(--border-subtle)]">
                      <p className="text-xs font-medium text-[var(--text-muted)] mb-2">Server Roles</p>
                      <div className="flex flex-wrap gap-3 text-xs">
                        {roles.map((role) => (
                          <span key={role.id} className="inline-flex items-center gap-1.5 font-medium" style={{ color: role.color }}>
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: role.color }} />
                            {role.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {connections.length > 0 && (
                    <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                      <p className="text-xs font-medium text-[var(--text-muted)]">Connections</p>
                      <div className="grid grid-cols-2 gap-2">
                        {connections.map(([platform, url]) => {
                          const safe = isSafeExternalWebUrl(url);
                          return safe ? (
                            <a
                              key={platform}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs hover:border-[var(--accent)] transition-colors"
                            >
                              <span className="font-medium">{CONNECTION_LABELS[platform] || platform}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                            </a>
                          ) : (
                            <div
                              key={platform}
                              className="flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)]"
                            >
                              <span className="font-medium">{CONNECTION_LABELS[platform] || platform}</span>
                              <span className="truncate max-w-[90px]">{url}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              {tab === 'activity' && (
                <div className="space-y-3">
                  {member.currentActivity ? (
                    <div className="p-3.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 flex items-center gap-3">
                      <ActivityLogo logoKey={member.currentActivity.logoKey} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-emerald-400">CURRENTLY ACTIVE</p>
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {formatActivityHeadline(member.currentActivity)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-muted)] flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4" />
                      <span>Not currently playing or watching anything.</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[var(--text-muted)]">Games &amp; Activity Hours</p>
                    {mergedActivityRows.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-2">
                        No tracked activity hours yet. {isSelf ? 'Open Edit Profile to set what you play or watch!' : ''}
                      </p>
                    ) : (
                      mergedActivityRows.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ActivityLogo logoKey={entry.logoKey} size={28} />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                {VERB_LABEL[entry.type] || 'Playing'} {entry.title}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">Tracked activity</p>
                            </div>
                          </div>
                          <span className="text-xs font-mono text-emerald-300 flex items-center gap-1 shrink-0 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {formatHoursTotal(entry.totalMinutes)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'mutual_servers' && (
                <div className="space-y-2">
                  {loadingMutuals ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">Checking mutual servers...</p>
                  ) : mutualServers.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">No mutual servers found.</p>
                  ) : (
                    mutualServers.map((srv) => (
                      <div
                        key={srv.id}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-[var(--bg-elevated)] shrink-0">
                            {srv.iconUrl ? (
                              <img src={srv.iconUrl} alt={srv.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                                {srv.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{srv.name}</p>
                            <p className="text-[11px] text-[var(--text-muted)] truncate">{srv.gameCategory}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                          {srv.memberCount} members
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'mutual_friends' && (
                <div className="space-y-2">
                  {loadingMutuals ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">Loading friends...</p>
                  ) : mutualFriends.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                      {isSelf ? 'Add friends from any server or @username to see them here.' : 'No mutual friends yet.'}
                    </p>
                  ) : (
                    mutualFriends.map((fr) => (
                      <button
                        key={fr.uid}
                        type="button"
                        onClick={() => onInspectUser?.(fr.uid)}
                        className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarFrame src={fr.avatarUrl} name={fr.displayName} overlayId={fr.overlayId} size="xs" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className={`text-xs font-semibold truncate ${getFontClass(fr.fontId)}`}>{fr.displayName}</p>
                              <ServerTagBadge tag={fr.serverTag} />
                            </div>
                            <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">@{fr.username}</p>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </ProfileFrameWrapper>
    </div>
  );
};
