import React from 'react';
import { ActivityVerb, UserActivity } from '../types';

export interface ActivityPreset {
  key: string;
  label: string;
  defaultVerb: ActivityVerb;
  accentColor: string;
}

export const ACTIVITY_PRESETS: ActivityPreset[] = [
  { key: 'youtube', label: 'YouTube', defaultVerb: 'watching', accentColor: '#ef4444' },
  { key: 'minecraft', label: 'Minecraft', defaultVerb: 'playing', accentColor: '#22c55e' },
  { key: 'valorant', label: 'Valorant', defaultVerb: 'playing', accentColor: '#fb7185' },
  { key: 'gta', label: 'GTA V', defaultVerb: 'playing', accentColor: '#10b981' },
  { key: 'fortnite', label: 'Fortnite', defaultVerb: 'playing', accentColor: '#38bdf8' },
  { key: 'roblox', label: 'Roblox', defaultVerb: 'playing', accentColor: '#e4e4e7' },
  { key: 'spotify', label: 'Spotify', defaultVerb: 'listening', accentColor: '#1db954' },
  { key: 'twitch', label: 'Twitch', defaultVerb: 'streaming', accentColor: '#a855f7' },
  { key: 'netflix', label: 'Streaming / Shows', defaultVerb: 'watching', accentColor: '#dc2626' },
  { key: 'cs2', label: 'Counter-Strike 2', defaultVerb: 'playing', accentColor: '#f59e0b' },
  { key: 'lol', label: 'League of Legends', defaultVerb: 'playing', accentColor: '#eab308' },
  { key: 'custom', label: 'Custom Activity', defaultVerb: 'playing', accentColor: '#6366f1' },
];

export const VERB_LABEL: Record<ActivityVerb, string> = {
  playing: 'Playing',
  watching: 'Watching',
  listening: 'Listening to',
  streaming: 'Streaming',
};

export function formatActivityDuration(startedAt: number, now: number = Date.now()): string {
  const diffMs = Math.max(0, now - startedAt);
  const totalMins = Math.floor(diffMs / 60000);
  if (totalMins < 1) return 'just started';
  if (totalMins < 60) return `for ${totalMins} min${totalMins === 1 ? '' : 's'}`;
  const hours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  if (remMins < 5) {
    return `for ${hours} hour${hours === 1 ? '' : 's'}`;
  }
  return `for ${hours} hr${hours === 1 ? '' : 's'} ${remMins}m`;
}

export function formatHoursTotal(totalMinutes: number): string {
  if (totalMinutes < 60) {
    const m = Math.max(1, Math.round(totalMinutes));
    return `${m} min${m === 1 ? '' : 's'}`;
  }
  const hrs = totalMinutes / 60;
  if (Math.abs(hrs - Math.round(hrs)) < 0.08) {
    const whole = Math.round(hrs);
    return `${whole} hour${whole === 1 ? '' : 's'}`;
  }
  return `${hrs.toFixed(1)} hours`;
}

export function formatActivityHeadline(activity: UserActivity, now: number = Date.now()): string {
  const verb = VERB_LABEL[activity.type] || 'Playing';
  const duration = formatActivityDuration(activity.startedAt, now);
  return `${verb} ${activity.title} ${duration}`;
}

export const ActivityLogo: React.FC<{ logoKey?: string; size?: number; className?: string }> = ({
  logoKey = 'custom',
  size = 28,
  className = '',
}) => {
  const key = logoKey.toLowerCase();

  if (key === 'youtube') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="YouTube logo">
        <rect x="2" y="6" width="28" height="20" rx="6" fill="#FF0000" />
        <polygon points="13,11 22,16 13,21" fill="#FFFFFF" />
      </svg>
    );
  }

  if (key === 'minecraft') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Minecraft logo">
        <rect x="3" y="3" width="26" height="26" rx="4" fill="#5D4037" stroke="#2e1f18" strokeWidth="1.5" />
        <rect x="3" y="3" width="26" height="9" rx="2" fill="#4CAF50" />
        <rect x="7" y="10" width="4" height="4" fill="#4CAF50" />
        <rect x="17" y="10" width="5" height="5" fill="#4CAF50" />
        <rect x="23" y="10" width="3" height="3" fill="#388E3C" />
        <rect x="8" y="17" width="4" height="4" fill="#795548" />
        <rect x="18" y="20" width="5" height="4" fill="#4E342E" />
      </svg>
    );
  }

  if (key === 'spotify') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Spotify logo">
        <circle cx="16" cy="16" r="14" fill="#1DB954" />
        <path d="M9 12.5 Q16 10 23 13" fill="none" stroke="#09090b" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M10.5 16.5 Q16 14.5 21.5 17" fill="none" stroke="#09090b" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M12 20.5 Q16 19 20 20.8" fill="none" stroke="#09090b" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (key === 'valorant') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Valorant logo">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#18181b" stroke="#FF4655" strokeWidth="1.5" />
        <path d="M6 9 L14 23 L10 23 L6 16 Z M26 9 L26 16 L21 23 L17 23 Z" fill="#FF4655" />
      </svg>
    );
  }

  if (key === 'twitch') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Twitch logo">
        <path d="M5 4 H27 V19 L21 25 H16 L12 29 V25 H5 Z" fill="#9146FF" />
        <rect x="8" y="7" width="16" height="12" fill="#ffffff" />
        <rect x="13" y="10" width="2.4" height="6" fill="#9146FF" />
        <rect x="19" y="10" width="2.4" height="6" fill="#9146FF" />
      </svg>
    );
  }

  if (key === 'roblox') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Roblox logo">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
        <g transform="rotate(14 16 16)">
          <rect x="7" y="7" width="18" height="18" rx="2" fill="#f4f4f5" />
          <rect x="13.5" y="13.5" width="5" height="5" fill="#18181b" />
        </g>
      </svg>
    );
  }

  if (key === 'gta') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="GTA V logo">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
        <path d="M9 9 L16 24 L23 9 H18.5 L16 16 L13.5 9 Z" fill="#ffffff" />
      </svg>
    );
  }

  if (key === 'fortnite') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Fortnite logo">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.5" />
        <path d="M11 7 H22 V11 H15.5 V14.5 H20.5 V18.5 H15.5 V25 H11 Z" fill="#ffffff" />
      </svg>
    );
  }

  if (key === 'netflix') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Streaming logo">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#141414" stroke="#E50914" strokeWidth="1.4" />
        <path d="M9 25 V7 H13.2 L19 19 V7 H23 V25 H18.8 L13 13 V25 Z" fill="#E50914" />
      </svg>
    );
  }

  if (key === 'cs2') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="CS2 logo">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="7" fill="none" stroke="#f59e0b" strokeWidth="2" />
        <path d="M16 6 V11 M16 21 V26 M6 16 H11 M21 16 H26" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (key === 'lol') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="LoL logo">
        <circle cx="16" cy="16" r="13.5" fill="#0f172a" stroke="#eab308" strokeWidth="2" />
        <path d="M12 8 V21 H21 V24 H9 V8 Z" fill="#fde047" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-label="Activity logo">
      <rect x="2" y="2" width="28" height="28" rx="7" fill="#312e81" stroke="#818cf8" strokeWidth="1.5" />
      <path d="M9 17 Q9 12 14 12 H18 Q23 12 23 17 L24 21 Q24 23 21.5 23 L19 20 H13 L10.5 23 Q8 23 8 21 Z" fill="#e0e7ff" />
      <circle cx="13" cy="16" r="1.3" fill="#312e81" />
      <circle cx="19" cy="16" r="1.3" fill="#312e81" />
    </svg>
  );
};
