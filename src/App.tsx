import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  limit,
} from 'firebase/firestore';
import {
  Check,
  Compass,
  Hash,
  Megaphone,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  ShoppingBag,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { GENERATED_ASSETS, GLOBAL_REGIONS } from './constants/catalog';
import { useRealtimeSocket } from './hooks/useRealtimeSocket';
import {
  DirectThread,
  Friendship,
  Server,
  ServerChannel,
  ServerMember,
  ServerRole,
  UserProfile,
} from './types';
import { ProfileModal } from './components/ProfileModal';
import { MemberProfileCard } from './components/MemberProfileCard';
import { ServerModal } from './components/ServerModal';
import { ServerSettingsModal } from './components/ServerSettingsModal';
import { ChatWorkspace } from './components/ChatWorkspace';
import { TheaterChannelView } from './components/TheaterChannelView';
import { ShopAndQuestsModal } from './components/ShopAndQuestsModal';
import { OwnerDashboardModal } from './components/OwnerDashboardModal';
import { NameplateBar } from './components/NameplateBar';
import { AvatarFrame } from './components/AvatarFrame';
import { formatActivityHeadline } from './components/ActivityBadge';

function getOrCreateGuestUid(): string {
  const STORAGE_KEY = 'cinecord_guest_uid';
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    const fresh = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export default function App() {
  const [guestUid] = useState<string>(() => getOrCreateGuestUid());
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Navigation & workspace state
  const [viewMode, setViewMode] = useState<'dm' | 'server'>('dm');
  const [joinedServers, setJoinedServers] = useState<Server[]>([]);
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [channels, setChannels] = useState<ServerChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [roles, setRoles] = useState<ServerRole[]>([]);
  const [members, setMembers] = useState<ServerMember[]>([]);

  // Mobile drawers state
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileMembersOpen, setMobileMembersOpen] = useState(false);

  // Direct Messages & Friendships state
  const [dmThreads, setDmThreads] = useState<DirectThread[]>([]);
  const [activeDmThreadId, setActiveDmThreadId] = useState<string | null>(null);
  const [dmLookupHandle, setDmLookupHandle] = useState('');
  const [dmError, setDmError] = useState('');
  const [dmPartners, setDmPartners] = useState<Record<string, UserProfile>>({});
  const [friendships, setFriendships] = useState<Friendship[]>([]);

  // Modals
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [shopModalTab, setShopModalTab] = useState<'quests' | 'shop' | null>(null);
  const [showOwnerConsole, setShowOwnerConsole] = useState(false);
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);

  const [totalVisits, setTotalVisits] = useState(() => {
    try {
      const stored = window.localStorage.getItem('cinecord_total_visits');
      const base = stored ? parseInt(stored, 10) : 1380;
      if (!window.sessionStorage.getItem('cinecord_session_counted')) {
        window.sessionStorage.setItem('cinecord_session_counted', '1');
        const next = base + 1;
        window.localStorage.setItem('cinecord_total_visits', String(next));
        return next;
      }
      return base;
    } catch {
      return 1381;
    }
  });

  const [totalJoined, setTotalJoined] = useState(342);

  useEffect(() => {
    let active = true;
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      if (!active) return;
      setTotalJoined(342 + snap.size);
    }, () => {});
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Quest triggers tracked during session
  const [didMessage, setDidMessage] = useState(false);
  const [didMediaOrGift, setDidMediaOrGift] = useState(false);
  const [didRoleCreate, setDidRoleCreate] = useState(false);

  // Apply theme CSS variables and dark/light class
  useEffect(() => {
    const rawTheme = profile?.templateTheme || 'pitch-black';
    const theme = rawTheme === 'aurora-cinema' ? 'aurora-navy' : rawTheme;
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'nordic-slate') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, [profile?.templateTheme]);

  // Instant guest profile bootstrap (no login screen required)
  useEffect(() => {
    let active = true;
    const bootstrapProfile = async () => {
      const userRef = doc(db, 'users', guestUid);
      try {
        const snap = await getDoc(userRef);
        if (!active) return;
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const suffix = guestUid.replace(/[^a-z0-9]/gi, '').slice(-5).toLowerCase() || '001';
          const uniqueHandle = `member_${suffix}`;
          const initialProfile: UserProfile = {
            uid: guestUid,
            username: uniqueHandle,
            displayName: `Member ${suffix.toUpperCase()}`,
            bio: 'Exploring global servers and real-time chat.',
            avatarUrl: '',
            bannerUrl: GENERATED_ASSETS.bannerObsidianStudio,
            region: GLOBAL_REGIONS[0],
            templateTheme: 'pitch-black',
            overlayId: '',
            profileFrameId: '',
            profileEffectId: '',
            nameplateId: '',
            fontId: 'font-default',
            serverTag: null,
            currentActivity: null,
            activityHistory: [],
            nitroTier: 'free',
            coins: 150,
            connections: {},
            ownedItems: ['theme-pitch-black', 'theme-obsidian-studio', 'font-default'],
            completedQuests: [],
            status: 'online',
          };

          await setDoc(userRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await setDoc(doc(db, 'usernames', uniqueHandle), {
            handle: uniqueHandle,
            uid: guestUid,
            displayName: initialProfile.displayName,
            avatarUrl: '',
            updatedAt: serverTimestamp(),
          });

          if (active) setProfile(initialProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${guestUid}`);
      } finally {
        if (active) setWorkspaceReady(true);
      }
    };
    void bootstrapProfile();
    return () => {
      active = false;
    };
  }, [guestUid]);

  // Live profile sync
  useEffect(() => {
    if (!workspaceReady) return;
    const unsub = onSnapshot(
      doc(db, 'users', guestUid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${guestUid}`)
    );
    return unsub;
  }, [workspaceReady, guestUid]);

  const rt = useRealtimeSocket({
    profile,
    email: '',
    method: 'guest',
  });

  // Subscribe to all servers the current user joined or owns
  useEffect(() => {
    if (!workspaceReady || !profile?.uid) return;
    const unsub = onSnapshot(
      collection(db, 'users', profile.uid, 'joinedServers'),
      async (snap) => {
        const joinedIds = snap.docs.map((d) => String(d.data().serverId || d.id));
        let ownedIds: string[] = [];
        try {
          const ownedSnap = await getDocs(
            query(collection(db, 'servers'), where('ownerId', '==', profile.uid), limit(30))
          );
          ownedIds = ownedSnap.docs.map((d) => d.id);
        } catch {
          // Ignore fallback query issues
        }

        const uniqueIds = Array.from(new Set([...joinedIds, ...ownedIds]));
        const serverDocs = await Promise.all(
          uniqueIds.map(async (sid) => {
            try {
              const [sSnap, mSnap] = await Promise.all([
                getDoc(doc(db, 'servers', sid)),
                getDoc(doc(db, 'servers', sid, 'members', profile.uid)),
              ]);
              if (!sSnap.exists()) return null;
              if (mSnap.exists() && mSnap.data().banned) return null;
              return sSnap.data() as Server;
            } catch {
              return null;
            }
          })
        );
        const valid = serverDocs.filter(Boolean) as Server[];
        setJoinedServers(valid);
        if (valid.length > 0 && !activeServerId && viewMode === 'server') {
          setActiveServerId(valid[0].id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${profile.uid}/joinedServers`)
    );
    return unsub;
  }, [workspaceReady, profile?.uid]);

  // Ensure newly created or entered activeServerId loads immediately into joinedServers
  useEffect(() => {
    if (!activeServerId || !workspaceReady) return;
    if (joinedServers.some((s) => s.id === activeServerId)) return;
    getDoc(doc(db, 'servers', activeServerId))
      .then((sSnap) => {
        if (sSnap.exists()) {
          const srv = sSnap.data() as Server;
          setJoinedServers((prev) => (prev.some((x) => x.id === srv.id) ? prev : [...prev, srv]));
        }
      })
      .catch(() => {});
  }, [activeServerId, workspaceReady, joinedServers]);

  // Subscribe to active server's channels, roles, and members
  useEffect(() => {
    if (!activeServerId || !workspaceReady) {
      setChannels([]);
      setRoles([]);
      setMembers([]);
      return;
    }

    const unsubCh = onSnapshot(
      query(
        collection(db, 'servers', activeServerId, 'channels'),
        orderBy('position', 'asc'),
        limit(50)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as ServerChannel)
          .filter((c) => (c.type as string) !== 'voice');
        setChannels(list);
        if (list.length > 0 && (!activeChannelId || !list.some((c) => c.id === activeChannelId))) {
          setActiveChannelId(list[0].id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `servers/${activeServerId}/channels`)
    );

    const unsubRoles = onSnapshot(
      query(
        collection(db, 'servers', activeServerId, 'roles'),
        orderBy('position', 'desc'),
        limit(40)
      ),
      (snap) => {
        setRoles(snap.docs.map((d) => d.data() as ServerRole));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `servers/${activeServerId}/roles`)
    );

    const unsubMembers = onSnapshot(
      query(collection(db, 'servers', activeServerId, 'members'), limit(100)),
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as ServerMember));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `servers/${activeServerId}/members`)
    );

    return () => {
      unsubCh();
      unsubRoles();
      unsubMembers();
    };
  }, [activeServerId, workspaceReady]);

  // Subscribe to DM threads
  useEffect(() => {
    if (!workspaceReady || !profile?.uid) return;
    const q = query(
      collection(db, 'directMessages'),
      where('participantIds', 'array-contains', profile.uid),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const list = snap.docs.map((d) => d.data() as DirectThread);
        setDmThreads(list);
        for (const t of list) {
          const otherUid = t.participantIds.find((id) => id !== profile.uid);
          if (otherUid && !dmPartners[otherUid]) {
            try {
              const pSnap = await getDoc(doc(db, 'users', otherUid));
              if (pSnap.exists()) {
                setDmPartners((prev) => ({ ...prev, [otherUid]: pSnap.data() as UserProfile }));
              }
            } catch {
              // Ignore
            }
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'directMessages')
    );
    return unsub;
  }, [workspaceReady, profile?.uid]);

  // Subscribe to friendships & pending friend requests
  useEffect(() => {
    if (!workspaceReady || !profile?.uid) return;
    const q = query(
      collection(db, 'friendships'),
      where('participantIds', 'array-contains', profile.uid),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const list = snap.docs.map((d) => d.data() as Friendship);
        setFriendships(list);
        for (const f of list) {
          const otherUid = f.participantIds.find((id) => id !== profile.uid);
          if (otherUid && !dmPartners[otherUid]) {
            try {
              const pSnap = await getDoc(doc(db, 'users', otherUid));
              if (pSnap.exists()) {
                setDmPartners((prev) => ({ ...prev, [otherUid]: pSnap.data() as UserProfile }));
              }
            } catch {
              // Ignore
            }
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendships')
    );
    return unsub;
  }, [workspaceReady, profile?.uid]);

  const myFriendIds = useMemo(() => {
    if (!profile) return [];
    return friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => f.participantIds.find((id) => id !== profile.uid))
      .filter(Boolean) as string[];
  }, [friendships, profile?.uid]);

  const incomingFriendRequests = useMemo(() => {
    if (!profile) return [];
    return friendships.filter((f) => f.status === 'pending' && f.requesterId !== profile.uid);
  }, [friendships, profile?.uid]);

  const activeServer = useMemo(
    () => joinedServers.find((s) => s.id === activeServerId) || null,
    [joinedServers, activeServerId]
  );

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) || null,
    [channels, activeChannelId]
  );

  // Sync location context to WebSocket for Owner Console visibility
  useEffect(() => {
    if (!rt.connected) return;
    if (viewMode === 'server' && activeServer && activeChannel) {
      rt.updateLocationContext(activeServer.name, `#${activeChannel.name}`);
    } else {
      rt.updateLocationContext('Direct Messages', 'Home');
    }
  }, [viewMode, activeServer?.name, activeChannel?.name, rt.connected, rt.updateLocationContext]);

  // Compute current user's effective role permissions in active server
  const currentMembership = useMemo(
    () => members.find((m) => m.uid === profile?.uid) || null,
    [members, profile?.uid]
  );

  const currentUserRoles = useMemo(() => {
    if (!currentMembership) return [];
    const idSet = new Set(currentMembership.roleIds || []);
    return roles.filter((r) => idSet.has(r.id));
  }, [currentMembership, roles]);

  const isServerOwner = Boolean(activeServer && profile && activeServer.ownerId === profile.uid);
  const isServerStaff = useMemo(() => {
    if (isServerOwner) return true;
    return currentUserRoles.some((r) => r.canManageServer || r.canManageChannels || r.canManageRoles || r.canKickBan);
  }, [isServerOwner, currentUserRoles]);

  const canTextInActiveChannel = useMemo(() => {
    if (isServerOwner) return true;
    if (!activeChannel) return true;
    if (activeChannel.locked && !isServerStaff) return false;
    if (currentUserRoles.length === 0) return true;
    const anyAllowed = currentUserRoles.some((r) => {
      if (!r.canText) return false;
      if ((r.blockedChannelIds || []).includes(activeChannel.id)) return false;
      if ((r.allowedChannelIds || []).length > 0 && !(r.allowedChannelIds || []).includes(activeChannel.id)) {
        return false;
      }
      return true;
    });
    return anyAllowed;
  }, [isServerOwner, isServerStaff, activeChannel, currentUserRoles]);

  const canSendMediaInServer = useMemo(() => {
    if (isServerOwner) return true;
    if (currentUserRoles.length === 0) return true;
    return currentUserRoles.some((r) => r.canSendMedia !== false);
  }, [isServerOwner, currentUserRoles]);

  const onlineUidMap = useMemo(() => {
    const map = new Map<string, (typeof rt.onlineUsers)[number]>();
    rt.onlineUsers.forEach((u) => map.set(u.uid, u));
    return map;
  }, [rt.onlineUsers]);

  // Build right-side Member List grouped by Hoisted Roles (Online) + Offline
  const memberSidebarGroups = useMemo(() => {
    const activeMembers = members.filter((m) => !m.banned);
    const hoistedRoles = roles.filter((r) => r.hoist).sort((a, b) => b.position - a.position);

    const onlineMembers = activeMembers.filter((m) => {
      const p = onlineUidMap.get(m.uid);
      return p && p.status !== 'offline';
    });
    const offlineMembers = activeMembers.filter((m) => {
      const p = onlineUidMap.get(m.uid);
      return !p || p.status === 'offline';
    });

    const assignedOnlineUids = new Set<string>();
    const groups: { id: string; title: string; color?: string; members: ServerMember[] }[] = [];

    for (const role of hoistedRoles) {
      const matched = onlineMembers.filter((m) => {
        if (assignedOnlineUids.has(m.uid)) return false;
        return (m.roleIds || []).includes(role.id);
      });
      if (matched.length > 0) {
        matched.forEach((m) => assignedOnlineUids.add(m.uid));
        groups.push({ id: role.id, title: role.name, color: role.color, members: matched });
      }
    }

    const remainingOnline = onlineMembers.filter((m) => !assignedOnlineUids.has(m.uid));
    if (remainingOnline.length > 0) {
      groups.push({ id: 'online-default', title: 'Online', members: remainingOnline });
    }
    if (offlineMembers.length > 0) {
      groups.push({ id: 'offline', title: 'Offline', members: offlineMembers });
    }
    return groups;
  }, [members, roles, onlineUidMap]);

  const inspectUserById = async (uid: string) => {
    if (profile && uid === profile.uid) {
      setInspectedUser(profile);
      return;
    }
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        setInspectedUser(snap.data() as UserProfile);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }
  };

  const startDirectMessageWith = async (target: UserProfile) => {
    if (!profile || target.uid === profile.uid) return;
    const sorted = [profile.uid, target.uid].sort();
    const threadId = `${sorted[0].slice(0, 24)}_${sorted[1].slice(0, 24)}`;
    try {
      const existing = await getDoc(doc(db, 'directMessages', threadId));
      if (!existing.exists()) {
        await setDoc(doc(db, 'directMessages', threadId), {
          id: threadId,
          participantIds: sorted,
          lastMessage: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setDmPartners((prev) => ({ ...prev, [target.uid]: target }));
      setActiveDmThreadId(threadId);
      setViewMode('dm');
      setInspectedUser(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `directMessages/${threadId}`);
    }
  };

  const handleStartDmByHandle = async (e: React.FormEvent) => {
    e.preventDefault();
    setDmError('');
    const handle = dmLookupHandle.trim().replace(/^@/, '').toLowerCase();
    if (!handle) return;
    try {
      const snap = await getDoc(doc(db, 'usernames', handle));
      if (!snap.exists()) {
        setDmError(`No user found with @${handle}`);
        return;
      }
      const targetUid = String(snap.data().uid);
      const userSnap = await getDoc(doc(db, 'users', targetUid));
      if (!userSnap.exists()) {
        setDmError('User profile unavailable.');
        return;
      }
      setDmLookupHandle('');
      await startDirectMessageWith(userSnap.data() as UserProfile);
    } catch (err) {
      setDmError(err instanceof Error ? err.message : 'Lookup failed');
    }
  };

  // Determine which Quests are eligible to claim
  const eligibleQuestIds = useMemo(() => {
    const set = new Set<string>();
    if (!profile) return set;
    const hasSocial = Object.values(profile.connections || {}).some((v) => Boolean(v && v.trim()));
    if (profile.displayName && (profile.bio || profile.avatarUrl)) set.add('quest-customize-pfp');
    if (profile.displayName && profile.bio && hasSocial) set.add('quest-profile-setup');
    if (joinedServers.length > 0) set.add('quest-server-founder');
    if (didMessage) set.add('quest-first-message');
    if (didMediaOrGift) set.add('quest-share-media');
    if (dmThreads.length > 0) set.add('quest-dm-friend');
    if (didRoleCreate || roles.length > 2) set.add('quest-custom-role');
    return set;
  }, [profile, joinedServers.length, didMessage, didMediaOrGift, dmThreads.length, didRoleCreate, roles.length]);

  const handleCoinsSpent = useCallback((nextCoins: number) => {
    setProfile((prev) => (prev ? { ...prev, coins: nextCoins } : prev));
  }, []);

  if (!workspaceReady || !profile) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-sm">
        Loading CineCord...
      </div>
    );
  }

  const activeDmThread = dmThreads.find((t) => t.id === activeDmThreadId) || dmThreads[0] || null;
  const activeDmPartnerUid = activeDmThread?.participantIds.find((id) => id !== profile.uid);
  const activeDmPartner = activeDmPartnerUid ? dmPartners[activeDmPartnerUid] : undefined;

  // Group channels by categoryName
  const channelCategories = Array.from(new Set(channels.map((c) => c.categoryName || 'Channels')));

  const renderServerRail = (isMobileDrawer = false) => (
    <aside className="w-[68px] bg-[var(--bg-rail)] border-r border-[var(--border-subtle)] flex flex-col items-center py-3 gap-2.5 shrink-0 min-h-0 overflow-y-auto">
      <button
        type="button"
        onClick={() => {
          setViewMode('dm');
          if (isMobileDrawer && !activeDmThread) setMobileNavOpen(false);
        }}
        title="Direct Messages & Home"
        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
          viewMode === 'dm'
            ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      <div className="w-8 h-px bg-[var(--border-subtle)] my-0.5" />

      <div className="flex-1 w-full overflow-y-auto flex flex-col items-center gap-2.5 px-2">
        {joinedServers.map((srv) => {
          const isActive = viewMode === 'server' && activeServerId === srv.id;
          return (
            <button
              key={srv.id}
              type="button"
              title={srv.name}
              onClick={() => {
                setActiveServerId(srv.id);
                setViewMode('server');
              }}
              className={`w-11 h-11 rounded-xl overflow-hidden border transition-all shrink-0 ${
                isActive
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                  : 'border-[var(--border-subtle)] opacity-80 hover:opacity-100'
              }`}
            >
              {srv.iconUrl ? (
                <img src={srv.iconUrl} alt={srv.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[var(--bg-surface)] flex items-center justify-center text-sm font-bold">
                  {srv.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setShowServerModal(true);
            if (isMobileDrawer) setMobileNavOpen(false);
          }}
          title="Create or Join Global Server"
          className="w-11 h-11 rounded-xl border border-dashed border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] flex items-center justify-center shrink-0"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      <div className="w-8 h-px bg-[var(--border-subtle)]" />

      <button
        type="button"
        onClick={() => {
          setShopModalTab('quests');
          if (isMobileDrawer) setMobileNavOpen(false);
        }}
        title="Quests & Rewards"
        className="w-11 h-11 rounded-xl bg-[var(--bg-surface)] text-amber-400 hover:bg-[var(--bg-elevated)] flex items-center justify-center shrink-0"
      >
        <Trophy className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={() => {
          setShopModalTab('shop');
          if (isMobileDrawer) setMobileNavOpen(false);
        }}
        title="Cosmetics & Nitro Shop"
        className="w-11 h-11 rounded-xl bg-[var(--bg-surface)] text-sky-400 hover:bg-[var(--bg-elevated)] flex items-center justify-center shrink-0"
      >
        <ShoppingBag className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={() => {
          setShowOwnerConsole(true);
          if (isMobileDrawer) setMobileNavOpen(false);
        }}
        title="Owner Operations Console"
        className="w-11 h-11 rounded-xl bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0"
      >
        <Shield className="w-5 h-5" />
      </button>

      <div className="mt-auto px-1.5 py-2 flex flex-col items-center gap-1 text-[9px] font-mono text-[var(--text-muted)] border-t border-[var(--border-subtle)] w-full">
        <div className="flex items-center gap-1 bg-[var(--bg-surface)] px-1.5 py-0.5 rounded w-full justify-center" title="Total Website Visits">
          <span>👁️</span> <span>{totalVisits}</span>
        </div>
        <div className="flex items-center gap-1 bg-[var(--bg-surface)] px-1.5 py-0.5 rounded w-full justify-center" title="Total Joined Members">
          <span>👥</span> <span>{totalJoined}</span>
        </div>
      </div>
    </aside>
  );

  const renderChannelOrDmSidebar = (isMobileDrawer = false) => (
    <aside
      className={`${
        isMobileDrawer ? 'flex-1 min-w-0' : 'w-64 border-r border-[var(--border-subtle)] shrink-0'
      } bg-[var(--bg-sidebar)] flex flex-col min-h-0`}
    >
      {viewMode === 'server' && activeServer ? (
        <>
          <div className="relative border-b border-[var(--border-subtle)]">
            {activeServer.bannerUrl && (
              <div className="h-20 w-full overflow-hidden">
                <img
                  src={activeServer.bannerUrl}
                  alt={activeServer.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-bold font-display truncate">{activeServer.name}</h2>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{activeServer.gameCategory}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${activeServer.id}:${activeServer.inviteCode}`);
                  }}
                  title="Copy Server Invite Token"
                  className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
                {isServerStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowServerSettings(true);
                      if (isMobileDrawer) setMobileNavOpen(false);
                    }}
                    title="Server Settings, Roles & Channels"
                    className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}
                {isMobileDrawer && (
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close menu"
                    className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
            {channelCategories.map((cat) => (
              <div key={cat} className="space-y-1">
                <div className="px-2 flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-[var(--text-muted)] tracking-wide">
                    {cat}
                  </p>
                </div>
                {channels
                  .filter((c) => (c.categoryName || 'Channels') === cat)
                  .map((ch) => {
                    const active = activeChannel?.id === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setActiveChannelId(ch.id);
                          if (isMobileDrawer) setMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 md:py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {ch.type === 'announcement' ? (
                            <Megaphone className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          ) : (
                            <Hash className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">{ch.name}</span>
                        </span>
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="p-4 border-b border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold font-display">Direct Messages</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowServerModal(true);
                    if (isMobileDrawer) setMobileNavOpen(false);
                  }}
                  className="text-xs text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Explore</span>
                </button>
                {isMobileDrawer && (
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close menu"
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleStartDmByHandle} className="flex gap-1.5">
              <input
                type="text"
                value={dmLookupHandle}
                onChange={(e) => setDmLookupHandle(e.target.value)}
                placeholder="Find @username..."
                className="flex-1 min-w-0 px-2.5 py-2 md:py-1.5 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
              <button
                type="submit"
                className="px-3 py-2 md:py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)]"
              >
                DM
              </button>
            </form>
            {dmError && <p className="text-[11px] text-rose-400">{dmError}</p>}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
            <button
              type="button"
              onClick={() => {
                setShopModalTab('quests');
                if (isMobileDrawer) setMobileNavOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Quests & Earn Coins</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShopModalTab('shop');
                if (isMobileDrawer) setMobileNavOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
            >
              <ShoppingBag className="w-4 h-4 text-sky-400" />
              <span>Nameplates, Effects &amp; Shop</span>
            </button>

            {incomingFriendRequests.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="px-2 text-[11px] font-semibold text-emerald-400">
                  Friend Requests ({incomingFriendRequests.length})
                </p>
                {incomingFriendRequests.map((req) => {
                  const sender = dmPartners[req.requesterId];
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          void inspectUserById(req.requesterId);
                          if (isMobileDrawer) setMobileNavOpen(false);
                        }}
                        className="text-xs font-medium truncate text-left hover:underline"
                      >
                        {sender?.displayName || 'User'}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void updateDoc(doc(db, 'friendships', req.id), {
                              status: 'accepted',
                              updatedAt: serverTimestamp(),
                            })
                          }
                          className="p-1 rounded bg-emerald-600 text-white"
                          title="Accept Friend"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteDoc(doc(db, 'friendships', req.id))}
                          className="p-1 rounded bg-rose-500/20 text-rose-300"
                          title="Decline"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="px-2 pt-3 pb-1 text-[11px] font-semibold text-[var(--text-muted)]">
              Conversations
            </p>

            {dmThreads.length === 0 ? (
              <p className="px-2 text-xs text-[var(--text-muted)]">
                Enter a friend&apos;s @username above or click any server member to start chatting.
              </p>
            ) : (
              dmThreads.map((t) => {
                const otherId = t.participantIds.find((id) => id !== profile.uid) || '';
                const partner = dmPartners[otherId];
                const active = viewMode === 'dm' && activeDmThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveDmThreadId(t.id);
                      setViewMode('dm');
                      if (isMobileDrawer) setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left ${
                      active ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[var(--bg-canvas)] overflow-hidden shrink-0">
                      {partner?.avatarUrl ? (
                        <img src={partner.avatarUrl} alt={partner.displayName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                          {(partner?.displayName || 'F').slice(0, 1)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{partner?.displayName || 'Friend'}</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{t.lastMessage || 'Open conversation'}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Bottom User Profile Bar */}
      <div className="p-2 border-t border-[var(--border-subtle)] bg-[var(--bg-rail)]/60 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => {
            setShowProfileModal(true);
            if (isMobileDrawer) setMobileNavOpen(false);
          }}
          className="flex-1 min-w-0 text-left hover:opacity-95"
        >
          <NameplateBar
            nameplateId={profile.nameplateId}
            fontId={profile.fontId}
            serverTag={profile.serverTag}
            activityLogoKey={profile.currentActivity?.logoKey}
            activityText={profile.currentActivity ? formatActivityHeadline(profile.currentActivity) : undefined}
            displayName={profile.displayName}
            subtitle={`${profile.coins} Coins`}
            avatarUrl={profile.avatarUrl}
            overlayId={profile.overlayId}
            isOnline={profile.status !== 'offline'}
            compact
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowProfileModal(true);
            if (isMobileDrawer) setMobileNavOpen(false);
          }}
          title="Customize Profile & Connections"
          className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );

  const renderMemberSidebarContent = (isMobileDrawer = false) => (
    <>
      <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">Server Members</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
            {members.filter((m) => !m.banned).length}
          </span>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileMembersOpen(false)}
              aria-label="Close members"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {memberSidebarGroups.map((group) => (
          <div key={group.id} className="space-y-1.5">
            <p
              className="px-2 text-[11px] font-semibold tracking-wide flex items-center justify-between"
              style={{ color: group.color || 'var(--text-muted)' }}
            >
              <span className="truncate">{group.title}</span>
              <span className="font-mono tabular-nums">{group.members.length}</span>
            </p>

            {group.members.map((m) => {
              const presence = onlineUidMap.get(m.uid);
              const isOnline = Boolean(presence && presence.status !== 'offline');
              const memberTopRole = roles.find((r) => (m.roleIds || []).includes(r.id));
              return (
                <button
                  key={m.uid}
                  type="button"
                  onClick={() => {
                    void inspectUserById(m.uid);
                    if (isMobileDrawer) setMobileMembersOpen(false);
                  }}
                  className={`w-full rounded-lg hover:brightness-110 transition-all text-left ${
                    isOnline ? 'opacity-100' : 'opacity-55'
                  }`}
                >
                  <NameplateBar
                    nameplateId={presence?.nameplateId || m.nameplateId || ''}
                    fontId={presence?.fontId || m.fontId || ''}
                    serverTag={presence?.serverTag || m.serverTag || null}
                    activityLogoKey={presence?.currentActivity?.logoKey}
                    activityText={
                      presence?.currentActivity ? formatActivityHeadline(presence.currentActivity) : undefined
                    }
                    displayName={presence?.displayName || m.displayName}
                    subtitle={presence?.region || m.region || 'Global'}
                    avatarUrl={presence?.avatarUrl || m.avatarUrl}
                    overlayId={presence?.overlayId || m.overlayId || ''}
                    nameColor={memberTopRole?.color || 'var(--text-primary)'}
                    isOnline={isOnline}
                    compact
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop 1. Far-Left Server Rail */}
      <div className="hidden md:flex min-h-0">{renderServerRail(false)}</div>

      {/* Desktop 2. Channel / DM Sidebar */}
      <div className="hidden md:flex min-h-0">{renderChannelOrDmSidebar(false)}</div>

      {/* Mobile Slide-Over Workspace Drawer (Servers + Channels/DMs + Profile) */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs md:hidden flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-[88vw] max-w-[340px] h-full flex bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderServerRail(true)}
            {renderChannelOrDmSidebar(true)}
          </div>
        </div>
      )}

      {/* Mobile / Tablet Slide-Over Members Drawer */}
      {mobileMembersOpen && viewMode === 'server' && activeServer && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs lg:hidden flex justify-end"
          onClick={() => setMobileMembersOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-subtle)] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderMemberSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* 3. Main Viewport */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {viewMode === 'dm' ? (
          activeDmThread ? (
            <ChatWorkspace
              mode="dm"
              profile={profile}
              dmThread={activeDmThread}
              dmPartnerName={activeDmPartner?.displayName}
              onSelectAuthor={inspectUserById}
              onCoinsSpent={handleCoinsSpent}
              onTelemetry={rt.emitTelemetry}
              onFirstMessageQuest={() => setDidMessage(true)}
              onMediaOrGiftQuest={() => setDidMediaOrGift(true)}
              onOpenMobileNav={() => setMobileNavOpen(true)}
            />
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Compact Mobile Top Header on Welcome Screen */}
              <div className="md:hidden h-12 px-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open servers and messages"
                  className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <span className="text-sm font-bold font-display truncate">CineCord</span>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  aria-label="Edit profile"
                  className="min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center"
                >
                  <AvatarFrame
                    src={profile.avatarUrl}
                    name={profile.displayName}
                    overlayId={profile.overlayId}
                    size="sm"
                  />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center p-5 sm:p-8 text-center space-y-5">
                <div className="space-y-2 max-w-md">
                  <h2 className="text-xl sm:text-2xl font-bold font-display">
                    Welcome to CineCord, {profile.displayName}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Create or join a global server, customize your animated profile and server tag, or start a direct message with friends.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
                  <button
                    type="button"
                    onClick={() => setShowServerModal(true)}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)]"
                  >
                    Create or Join Server
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopModalTab('quests')}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  >
                    Open Quests &amp; Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(true)}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  >
                    Edit Profile &amp; Activity
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(true)}
                    className="md:hidden min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)] inline-flex items-center gap-1.5"
                  >
                    <Users className="w-4 h-4 text-[var(--accent)]" />
                    <span>Servers &amp; DMs</span>
                  </button>
                </div>
              </div>
            </div>
          )
        ) : activeServer && activeChannel ? (
          activeChannel.type === 'theater' ? (
            <TheaterChannelView
              server={activeServer}
              channel={activeChannel}
              profile={profile}
              members={members}
              onOpenMobileNav={() => setMobileNavOpen(true)}
              onOpenMobileMembers={() => setMobileMembersOpen(true)}
              onCoinsSpent={handleCoinsSpent}
              onTelemetry={rt.emitTelemetry}
            />
          ) : (
            <ChatWorkspace
              mode="channel"
              profile={profile}
              server={activeServer}
              channel={activeChannel}
              canText={canTextInActiveChannel}
              canSendMedia={canSendMediaInServer}
              isStaff={isServerStaff}
              authorRoleColor={currentUserRoles[0]?.color}
              onSelectAuthor={inspectUserById}
              onCoinsSpent={handleCoinsSpent}
              onTelemetry={rt.emitTelemetry}
              onFirstMessageQuest={() => setDidMessage(true)}
              onMediaOrGiftQuest={() => setDidMediaOrGift(true)}
              onOpenMobileNav={() => setMobileNavOpen(true)}
              onOpenMobileMembers={() => setMobileMembersOpen(true)}
            />
          )
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="md:hidden h-12 px-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open servers and channels"
                className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface)]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold font-display truncate">{activeServer?.name || 'CineCord'}</span>
              <div className="w-11" />
            </div>
            <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-[var(--text-secondary)]">
              Select a channel or create a server to begin.
            </div>
          </div>
        )}
      </main>

      {/* 4. Right Member List Sidebar (Desktop lg+) */}
      {viewMode === 'server' && activeServer && (
        <aside className="hidden lg:flex w-60 bg-[var(--bg-sidebar)] border-l border-[var(--border-subtle)] flex-col shrink-0 min-h-0">
          {renderMemberSidebarContent(false)}
        </aside>
      )}

      {/* Modals */}
      {showProfileModal && (
        <ProfileModal
          profile={profile}
          joinedServers={joinedServers}
          onClose={() => setShowProfileModal(false)}
          onUpdated={(next) => {
            setProfile(next);
            if (currentMembership) {
              void updateDoc(doc(db, 'servers', currentMembership.serverId, 'members', profile.uid), {
                displayName: next.displayName,
                username: next.username,
                avatarUrl: next.avatarUrl || '',
                overlayId: next.overlayId || '',
                nameplateId: next.nameplateId || '',
                fontId: next.fontId || '',
                serverTag: next.serverTag || null,
                region: next.region || 'Global',
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
          }}
        />
      )}

      {showServerModal && (
        <ServerModal
          profile={profile}
          joinedServerIds={new Set(joinedServers.map((s) => s.id))}
          onClose={() => setShowServerModal(false)}
          onServerEntered={(srvId) => {
            setActiveServerId(srvId);
            setViewMode('server');
          }}
          onTelemetry={rt.emitTelemetry}
        />
      )}

      {showServerSettings && activeServer && (
        <ServerSettingsModal
          server={activeServer}
          channels={channels}
          roles={roles}
          members={members}
          currentUserId={profile.uid}
          onClose={() => setShowServerSettings(false)}
          onClaimRoleQuest={() => setDidRoleCreate(true)}
        />
      )}

      {shopModalTab && (
        <ShopAndQuestsModal
          profile={profile}
          initialTab={shopModalTab}
          eligibleQuestIds={eligibleQuestIds}
          onClose={() => setShopModalTab(null)}
          onUpdated={(next) => setProfile(next)}
        />
      )}

      {showOwnerConsole && <OwnerDashboardModal onClose={() => setShowOwnerConsole(false)} />}

      {inspectedUser && (
        <MemberProfileCard
          member={inspectedUser}
          currentUserId={profile.uid}
          joinedServers={joinedServers}
          myFriendIds={myFriendIds}
          friendships={friendships}
          isSelf={inspectedUser.uid === profile.uid}
          roles={
            viewMode === 'server'
              ? roles.filter((r) => {
                  const targetM = members.find((m) => m.uid === inspectedUser.uid);
                  return targetM ? (targetM.roleIds || []).includes(r.id) : false;
                })
              : []
          }
          onClose={() => setInspectedUser(null)}
          onStartDM={startDirectMessageWith}
          onInspectUser={inspectUserById}
          onEditSelf={() => {
            setInspectedUser(null);
            setShowProfileModal(true);
          }}
        />
      )}
    </div>
  );
}
