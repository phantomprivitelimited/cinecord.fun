export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type NitroTier = 'free' | 'nitro' | 'nitro_studio';
export type ChannelType = 'text' | 'announcement' | 'theater';
export type MessageType = 'text' | 'media' | 'gif' | 'sticker' | 'gift' | 'bot';
export type JoinPolicy = 'open' | 'invite_only';
export type ActivityVerb = 'playing' | 'watching' | 'listening' | 'streaming';

export interface SocialConnections {
  youtube?: string;
  instagram?: string;
  twitter?: string;
  twitch?: string;
  github?: string;
  spotify?: string;
}

export interface ServerTag {
  serverId: string;
  text: string;
  icon: string;
  color: string;
}

export interface UserActivity {
  type: ActivityVerb;
  title: string;
  logoKey: string;
  startedAt: number;
}

export interface ActivityLogEntry {
  id: string;
  type: ActivityVerb;
  title: string;
  logoKey: string;
  totalMinutes: number;
  lastPlayedAt: number;
}

export interface Friendship {
  id: string;
  participantIds: string[];
  requesterId: string;
  status: 'pending' | 'accepted';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  bio?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  region?: string;
  templateTheme?: string;
  overlayId?: string;
  profileFrameId?: string;
  profileEffectId?: string;
  nameplateId?: string;
  fontId?: string;
  serverTag?: ServerTag | null;
  currentActivity?: UserActivity | null;
  activityHistory?: ActivityLogEntry[];
  nitroTier: NitroTier;
  coins: number;
  connections?: SocialConnections;
  ownedItems?: string[];
  completedQuests?: string[];
  status: UserStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Server {
  id: string;
  name: string;
  description?: string;
  iconUrl?: string;
  bannerUrl?: string;
  gameCategory: string;
  region?: string;
  joinPolicy: JoinPolicy;
  inviteCode: string;
  ownerId: string;
  tagText?: string;
  tagIcon?: string;
  tagColor?: string;
  botEnabled: boolean;
  botName?: string;
  botWelcomeMessage?: string;
  botAutoModWords?: string[];
  staffIds?: string[];
  memberCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServerMember {
  uid: string;
  serverId: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  overlayId?: string;
  nameplateId?: string;
  fontId?: string;
  serverTag?: ServerTag | null;
  region?: string;
  inviteCode?: string;
  roleIds: string[];
  banned: boolean;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface ServerRole {
  id: string;
  serverId: string;
  name: string;
  color: string;
  position: number;
  hoist: boolean;
  canManageServer?: boolean;
  canManageRoles?: boolean;
  canManageChannels?: boolean;
  canInvite?: boolean;
  canText: boolean;
  canSendMedia?: boolean;
  canKickBan?: boolean;
  allowedChannelIds?: string[];
  blockedChannelIds?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServerChannel {
  id: string;
  serverId: string;
  name: string;
  topic?: string;
  type: ChannelType;
  categoryName?: string;
  position: number;
  locked: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChannelMessage {
  id: string;
  serverId: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  authorOverlay?: string;
  authorFont?: string;
  authorNameplate?: string;
  authorServerTag?: ServerTag | null;
  authorRoleColor?: string;
  content: string;
  type: MessageType;
  mediaUrl?: string;
  mediaKind?: string;
  giftName?: string;
  giftValue?: number;
  reactions?: Record<string, string[]>;
  replyToId?: string;
  replyToSnippet?: string;
  createdAt?: unknown;
}

export interface DirectThread {
  id: string;
  participantIds: string[];
  lastMessage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  type: 'text' | 'media' | 'gif' | 'sticker' | 'gift';
  mediaUrl?: string;
  mediaKind?: string;
  giftName?: string;
  giftValue?: number;
  createdAt?: unknown;
}

export interface CustomAsset {
  id: string;
  creatorId: string;
  title: string;
  kind: 'gif' | 'sticker';
  url: string;
  createdAt?: unknown;
}

export interface PublicPresence {
  uid: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  overlayId: string;
  nameplateId?: string;
  fontId?: string;
  serverTag?: ServerTag | null;
  currentActivity?: UserActivity | null;
  region: string;
  status: UserStatus;
  currentServerName?: string;
  currentChannelName?: string;
  connectedAt: string;
}
