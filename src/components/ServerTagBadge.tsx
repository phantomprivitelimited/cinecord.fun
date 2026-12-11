import React from 'react';
import { ServerTag } from '../types';

export const SERVER_TAG_ICONS = ['💎', '🏆', '🤍', '💀', '🔥', '⚡', '🌙', '🎮', '👑', '🦊', '🦈', '⭐'];

export const SERVER_TAG_COLORS = [
  { name: 'Indigo', value: '#818cf8' },
  { name: 'Gold', value: '#fbbf24' },
  { name: 'Rose', value: '#fb7185' },
  { name: 'Emerald', value: '#34d399' },
  { name: 'Sky', value: '#38bdf8' },
  { name: 'Silver', value: '#e4e4e7' },
];

interface ServerTagBadgeProps {
  tag?: ServerTag | null;
  size?: 'xs' | 'sm';
  className?: string;
}

export const ServerTagBadge: React.FC<ServerTagBadgeProps> = ({ tag, size = 'xs', className = '' }) => {
  if (!tag || !tag.text?.trim()) return null;

  const isSm = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded border border-white/15 bg-[#18191e] font-bold tracking-wide leading-none shrink-0 ${
        isSm ? 'px-2 py-1 text-[11px]' : 'px-1.5 py-[3px] text-[10px]'
      } ${className}`}
      style={{
        boxShadow: tag.color ? `inset 0 0 0 1px ${tag.color}28` : undefined,
      }}
      title={`Server Tag: ${tag.text}`}
    >
      <span className="leading-none">{tag.icon || '💎'}</span>
      <span className="leading-none text-zinc-100">{tag.text}</span>
    </span>
  );
};
