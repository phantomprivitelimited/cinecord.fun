import React from 'react';
import { getFontClass } from '../constants/catalog';
import { ServerTag } from '../types';
import { ActivityLogo } from './ActivityBadge';
import { AvatarFrame } from './AvatarFrame';
import { ServerTagBadge } from './ServerTagBadge';

interface NameplateBarProps {
  nameplateId?: string;
  fontId?: string;
  serverTag?: ServerTag | null;
  activityLogoKey?: string;
  activityText?: string;
  displayName: string;
  subtitle?: string;
  avatarUrl?: string;
  overlayId?: string;
  nameColor?: string;
  isOnline?: boolean;
  compact?: boolean;
  className?: string;
}

const NAMEPLATE_BG: Record<string, string> = {
  'nameplate-yule-cat': 'bg-gradient-to-r from-[#0e1015] via-[#1c232d] to-[#262b34] border-white/15',
  'nameplate-star-struck-noir': 'bg-gradient-to-r from-[#0a0a0d] via-[#151821] to-[#272b36] border-white/15',
  'nameplate-snow-day': 'bg-gradient-to-r from-[#071633] via-[#0d2d6b] to-[#1d4ed8] border-sky-400/35',
  'nameplate-spirit-wolf-noir': 'bg-gradient-to-r from-[#09090b] via-[#18181b] to-[#3f3f46] border-zinc-400/25',
  'nameplate-bunny-rawr': 'bg-gradient-to-r from-[#0d0d10] via-[#1f2026] to-[#32343d] border-zinc-400/25',
  'nameplate-dark-moon-blood': 'bg-gradient-to-r from-[#17060a] via-[#450a14] to-[#7f1d1d] border-red-500/35',
  'nameplate-butterfly-waltz-noir': 'bg-gradient-to-r from-[#09090b] via-[#1b1b22] to-[#3f3f46] border-zinc-300/25',
  'nameplate-always-watching': 'bg-gradient-to-r from-[#050507] via-[#101014] to-[#1c1c22] border-zinc-500/30',
  'nameplate-wandering-eyes': 'bg-gradient-to-r from-[#070709] via-[#141418] to-[#27272a] border-zinc-500/25',
  'nameplate-cat-beans-noir': 'bg-gradient-to-r from-[#0e0f12] via-[#1f2128] to-[#32353f] border-pink-300/25',
  'nameplate-moon-bloom-noir': 'bg-gradient-to-r from-[#08080b] via-[#15161c] to-[#252730] border-zinc-300/25',
  'nameplate-nevermore': 'bg-gradient-to-r from-[#0c0e12] via-[#272c35] to-[#475569] border-slate-300/25',
  'nameplate-leopard-print': 'bg-gradient-to-r from-[#09090b] via-[#1f2024] to-[#3f3f46] border-zinc-300/25',
  'nameplate-mystic-rose-petals': 'bg-gradient-to-r from-[#0b0914] via-[#241b35] to-[#3b2d54] border-violet-300/25',
  'nameplate-dark-moon-base': 'bg-gradient-to-r from-[#070a0f] via-[#111927] to-[#243248] border-slate-300/25',
  'nameplate-trapped-souls': 'bg-gradient-to-r from-[#050507] via-[#111216] to-[#202229] border-zinc-400/25',
};

export const NameplateBar: React.FC<NameplateBarProps> = ({
  nameplateId = '',
  fontId = '',
  serverTag,
  activityLogoKey,
  activityText,
  displayName,
  subtitle,
  avatarUrl,
  overlayId = '',
  nameColor,
  isOnline,
  compact = false,
  className = '',
}) => {
  const fontCls = getFontClass(fontId);
  const bgCls = nameplateId ? NAMEPLATE_BG[nameplateId] || '' : '';
  const hasPlate = Boolean(bgCls);

  return (
    <div
      className={`relative overflow-hidden flex items-center gap-2.5 rounded-lg border transition-all ${
        hasPlate ? bgCls : 'border-transparent'
      } ${compact ? 'px-2.5 py-1.5' : 'px-2 py-1.5'} ${className}`}
    >
      {/* Animated Right-Side Artwork Layer */}
      {hasPlate && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Subtle shimmer sweep */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent anim-shimmer-bar" />

          {nameplateId === 'nameplate-yule-cat' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[58%] overflow-visible">
              <g className="anim-float">
                <circle cx="152" cy="22" r="12" fill="#18181b" stroke="#52525b" strokeWidth="1.2" />
                <path d="M142 15 L140 5 L149 12 Z M162 15 L164 5 L155 12 Z" fill="#18181b" />
                <circle cx="148" cy="20" r="1.8" fill="#fde047" />
                <circle cx="156" cy="20" r="1.8" fill="#fde047" />
                <path d="M142 29 Q152 33 162 29" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
              </g>
              <circle cx="122" cy="10" r="2.2" fill="#ef4444" className="anim-twinkle" />
              <circle cx="134" cy="34" r="2.2" fill="#22c55e" className="anim-twinkle" />
              <circle cx="170" cy="11" r="2.2" fill="#eab308" className="anim-twinkle" />
            </svg>
          )}

          {nameplateId === 'nameplate-star-struck-noir' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[60%]">
              <path d="M84 44 Q102 20 132 28 Q154 16 180 34 L180 44 Z" fill="#09090b" opacity="0.7" className="anim-drift-x" />
              <path d="M156 10 A9 9 0 1 0 156 26 A7 7 0 1 1 156 10 Z" fill="#f4f4f5" className="anim-pulse-glow" />
              <circle cx="122" cy="14" r="1.4" fill="#ffffff" className="anim-twinkle" />
              <circle cx="138" cy="10" r="1.8" fill="#e4e4e7" className="anim-twinkle" />
              <circle cx="168" cy="15" r="1.2" fill="#ffffff" className="anim-twinkle" />
            </svg>
          )}

          {nameplateId === 'nameplate-snow-day' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[65%]">
              <path d="M60 32 Q104 18 144 26 Q164 14 180 20" fill="none" stroke="#93c5fd" strokeWidth="6" strokeOpacity="0.28" className="anim-drift-x" />
              <circle cx="110" cy="15" r="1.8" fill="#e0f2fe" className="anim-petal-fall" />
              <circle cx="134" cy="12" r="2.2" fill="#ffffff" className="anim-petal-fall" />
              <circle cx="154" cy="18" r="1.6" fill="#bae6fd" className="anim-petal-fall" />
              <circle cx="168" cy="10" r="2" fill="#ffffff" className="anim-twinkle" />
            </svg>
          )}

          {nameplateId === 'nameplate-spirit-wolf-noir' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[58%]">
              <g className="anim-drift-x">
                <path d="M98 22 Q128 8 176 6 L176 38 Q134 36 98 22 Z" fill="#27272a" stroke="#a1a1aa" strokeWidth="1" opacity="0.85" />
                <path d="M126 19 Q142 14 156 20 Q142 25 126 19 Z" fill="#f4f4f5" className="anim-pulse-glow" />
                <circle cx="144" cy="19" r="2.2" fill="#09090b" />
              </g>
            </svg>
          )}

          {nameplateId === 'nameplate-bunny-rawr' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[55%]">
              <g className="anim-sway">
                <ellipse cx="142" cy="16" rx="5" ry="12" transform="rotate(-14 142 16)" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.2" />
                <ellipse cx="160" cy="16" rx="5" ry="12" transform="rotate(14 160 16)" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.2" />
                <circle cx="151" cy="28" r="12" fill="#f4f4f5" stroke="#18181b" strokeWidth="1.4" />
                <circle cx="146" cy="26" r="2.4" fill="#09090b" />
                <circle cx="156" cy="26" r="2.4" fill="#09090b" />
                <path d="M148 31 L154 31" stroke="#09090b" strokeWidth="1.5" />
              </g>
            </svg>
          )}

          {(nameplateId === 'nameplate-dark-moon-blood' || nameplateId === 'nameplate-dark-moon-base') && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[62%]">
              <circle
                cx="154"
                cy="20"
                r="16"
                fill={nameplateId === 'nameplate-dark-moon-blood' ? '#ef4444' : '#cbd5e1'}
                opacity="0.82"
                className="anim-pulse-glow"
              />
              {/* Gothic spire & raven */}
              <path d="M98 44 L106 18 L114 44 M120 44 L126 24 L132 44" fill="#09090b" />
              <path d="M142 44 Q142 26 154 24 Q162 22 166 28 L172 28 L166 32 Q162 40 154 44 Z" fill="#09090b" className="anim-float" />
            </svg>
          )}

          {nameplateId === 'nameplate-butterfly-waltz-noir' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[62%]">
              <g className="anim-float">
                <path d="M122 24 Q112 16 116 28 Q122 30 122 24 Z M122 24 Q130 14 128 28 Q122 30 122 24 Z" fill="#e4e4e7" />
              </g>
              <g className="anim-float-slow">
                <path d="M158 18 Q144 6 148 24 Q158 26 158 18 Z M158 18 Q170 4 168 24 Q158 26 158 18 Z" fill="#f4f4f5" />
              </g>
              <path d="M138 9 L139 13 L143 14 L139 15 L138 19 L137 15 L133 14 L137 13 Z" fill="#ffffff" className="anim-twinkle" />
              <circle cx="106" cy="14" r="1.4" fill="#d4d4d8" className="anim-twinkle" />
            </svg>
          )}

          {(nameplateId === 'nameplate-always-watching' || nameplateId === 'nameplate-wandering-eyes') && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[58%]">
              {[
                { x: 118, y: 15, rx: 8, ry: 4 },
                { x: 146, y: 22, rx: 12, ry: 6 },
                { x: 168, y: 12, rx: 7, ry: 3.5 },
              ].map((eye, idx) => (
                <g key={idx} className="anim-blink">
                  <ellipse cx={eye.x} cy={eye.y} rx={eye.rx} ry={eye.ry} fill="#f4f4f5" stroke="#09090b" strokeWidth="1.2" />
                  <circle cx={eye.x} cy={eye.y} r={eye.ry * 0.6} fill="#09090b" />
                </g>
              ))}
            </svg>
          )}

          {nameplateId === 'nameplate-cat-beans-noir' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[50%]">
              <g className="anim-float">
                <path d="M136 44 L138 20 Q149 10 160 20 L162 44 Z" fill="#52525b" stroke="#e4e4e7" strokeWidth="1.4" />
                <ellipse cx="149" cy="29" rx="6" ry="4.5" fill="#f9a8d4" />
                <circle cx="143" cy="21" r="2.1" fill="#f9a8d4" />
                <circle cx="149" cy="19" r="2.1" fill="#f9a8d4" />
                <circle cx="155" cy="21" r="2.1" fill="#f9a8d4" />
              </g>
            </svg>
          )}

          {nameplateId === 'nameplate-moon-bloom-noir' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[58%]">
              <path d="M148 12 A10 10 0 1 0 148 32 A7.5 7.5 0 1 1 148 12 Z" fill="#f4f4f5" className="anim-pulse-glow" />
              <circle cx="126" cy="28" r="4" fill="#e4e4e7" className="anim-twinkle" />
              <circle cx="164" cy="14" r="3" fill="#d4d4d8" className="anim-twinkle" />
              <path d="M134 11 L135 14 L138 15 L135 16 L134 19 L133 16 L130 15 L133 14 Z" fill="#ffffff" className="anim-twinkle" />
            </svg>
          )}

          {nameplateId === 'nameplate-nevermore' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[62%]">
              <path d="M92 44 L104 16 L116 44 M118 44 L132 10 L146 44 M144 44 L158 20 L172 44" fill="#18181b" opacity="0.6" className="anim-drift-x" />
            </svg>
          )}

          {nameplateId === 'nameplate-leopard-print' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[60%]">
              <circle cx="112" cy="16" r="5" fill="#09090b" opacity="0.55" />
              <circle cx="132" cy="30" r="6" fill="#09090b" opacity="0.6" />
              <circle cx="152" cy="16" r="5.5" fill="#09090b" opacity="0.55" />
              <circle cx="168" cy="32" r="5" fill="#09090b" opacity="0.6" />
              <path d="M140 10 L141 14 L145 15 L141 16 L140 20 L139 16 L135 15 L139 14 Z" fill="#ffffff" className="anim-twinkle" />
              <path d="M162 22 L163 25 L166 26 L163 27 L162 30 L161 27 L158 26 L161 25 Z" fill="#e4e4e7" className="anim-twinkle" />
            </svg>
          )}

          {nameplateId === 'nameplate-mystic-rose-petals' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[62%]">
              <ellipse cx="114" cy="16" rx="6" ry="3" transform="rotate(25 114 16)" fill="#e9d5ff" opacity="0.8" className="anim-petal-fall" />
              <ellipse cx="138" cy="24" rx="7" ry="3.5" transform="rotate(-20 138 24)" fill="#c4b5fd" opacity="0.85" className="anim-float" />
              <ellipse cx="160" cy="14" rx="6" ry="3" transform="rotate(15 160 14)" fill="#f3e8ff" opacity="0.8" className="anim-petal-fall" />
            </svg>
          )}

          {nameplateId === 'nameplate-trapped-souls' && (
            <svg viewBox="0 0 180 44" className="absolute right-0 top-0 h-full w-[58%]">
              <g className="anim-pulse-glow" opacity="0.75">
                <circle cx="122" cy="26" r="6" fill="#d4d4d8" />
                <path d="M117 22 L114 11 M120 20 L119 8 M124 20 L125 8 M127 22 L130 12" stroke="#d4d4d8" strokeWidth="2.2" strokeLinecap="round" />
              </g>
              <g className="anim-float" opacity="0.8">
                <circle cx="156" cy="24" r="7" fill="#e4e4e7" />
                <path d="M150 19 L147 8 M154 17 L153 5 M158 17 L160 6 M162 20 L166 10" stroke="#e4e4e7" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </svg>
          )}
        </div>
      )}

      {/* Left Avatar */}
      <div className="relative z-10 shrink-0">
        <AvatarFrame src={avatarUrl} name={displayName} overlayId={overlayId} size="xs" />
        {isOnline && (
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[var(--bg-sidebar)]" />
        )}
      </div>

      {/* Text Content */}
      <div className="relative z-10 min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <p
            className={`text-xs font-semibold truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${fontCls}`}
            style={{ color: nameColor || 'var(--text-primary)' }}
          >
            {displayName}
          </p>
          <ServerTagBadge tag={serverTag} />
        </div>
        {activityText ? (
          <p className="text-[11px] text-emerald-300/95 truncate flex items-center gap-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {activityLogoKey && <ActivityLogo logoKey={activityLogoKey} size={12} />}
            <span className="truncate">{activityText}</span>
          </p>
        ) : (
          subtitle && (
            <p className="text-[11px] text-[var(--text-muted)] truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              {subtitle}
            </p>
          )
        )}
      </div>
    </div>
  );
};
