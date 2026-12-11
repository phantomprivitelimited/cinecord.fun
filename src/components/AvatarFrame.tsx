import React, { useId } from 'react';
import { resolveMediaUrl } from '../lib/runtimeUrls';

interface AvatarFrameProps {
  src?: string;
  name: string;
  overlayId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  borderClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarFrameProps['size']>, string> = {
  xs: 'w-8 h-8 text-xs',
  sm: 'w-9 h-9 text-xs',
  md: 'w-14 h-14 text-base',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-20 h-20 text-2xl',
};

const RING_CLASSES = new Set([
  'overlay-amber-halo',
  'overlay-gold-bezel',
  'overlay-obsidian-prism',
  'overlay-crimson-velvet',
  'overlay-emerald-circuit',
]);

const CUSTOM_GLOW_MAP: Record<string, string> = {
  'overlay-cat-ears': 'ring-2 ring-pink-400/80 shadow-[0_0_12px_rgba(244,114,182,0.4)]',
  'overlay-anime-sparkle': 'ring-2 ring-fuchsia-400 shadow-[0_0_14px_rgba(232,121,249,0.5)]',
  'overlay-kitsune-fox': 'ring-2 ring-orange-400 shadow-[0_0_12px_rgba(251,146,60,0.45)]',
  'overlay-angel-halo': 'ring-2 ring-amber-300 shadow-[0_0_14px_rgba(253,224,71,0.5)]',
  'overlay-angel': 'ring-2 ring-amber-200/80 shadow-[0_0_14px_rgba(253,224,71,0.4)]',
  'overlay-demon-horns': 'ring-2 ring-rose-500 shadow-[0_0_14px_rgba(244,63,94,0.5)]',
  'overlay-cyber-neon': 'ring-2 ring-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.5)]',
  'overlay-angry': 'ring-2 ring-red-600 shadow-[0_0_14px_rgba(220,38,38,0.55)]',
  'overlay-crystal-crown-noir': 'ring-1 ring-slate-300/60 shadow-[0_0_12px_rgba(203,213,225,0.28)]',
  'overlay-dark-moon': 'ring-1 ring-sky-200/50 shadow-[0_0_16px_rgba(148,163,184,0.35)]',
  'overlay-lord-of-the-dead-noir': 'ring-1 ring-zinc-400/60 shadow-[0_0_14px_rgba(113,113,122,0.45)]',
  'overlay-aurora-fox-noir': 'ring-1 ring-zinc-200/70 shadow-[0_0_14px_rgba(228,228,231,0.35)]',
  'overlay-heartbloom-noir': 'ring-1 ring-zinc-300/50 shadow-[0_0_14px_rgba(212,212,216,0.3)]',
  'overlay-rose-filigree': 'ring-1 ring-indigo-200/70 shadow-[0_0_14px_rgba(199,210,254,0.4)]',
  'overlay-butterfly-waltz': 'ring-1 ring-violet-300/60 shadow-[0_0_14px_rgba(196,181,253,0.4)]',
  'overlay-string-lights': 'ring-1 ring-amber-300/40 shadow-[0_0_12px_rgba(251,191,36,0.25)]',
  'overlay-bunny-maid': 'ring-1 ring-zinc-300/60 shadow-[0_0_12px_rgba(244,244,245,0.28)]',
  'overlay-venom': 'ring-2 ring-zinc-900 shadow-[0_0_16px_rgba(0,0,0,0.9)]',
  'overlay-hold-me': 'ring-1 ring-slate-400/50 shadow-[0_0_12px_rgba(148,163,184,0.35)]',
  'overlay-crescent-dreams': 'ring-2 ring-amber-200/70 shadow-[0_0_16px_rgba(253,230,138,0.4)]',
  'overlay-wraithling': 'ring-1 ring-zinc-400/50 shadow-[0_0_14px_rgba(161,161,170,0.35)]',
  'overlay-moon-dusk': 'ring-1 ring-amber-200/70 shadow-[0_0_18px_rgba(253,230,138,0.45)]',
  'overlay-fallen-angel-black': 'ring-1 ring-purple-300/40 shadow-[0_0_14px_rgba(88,28,135,0.4)]',
  'overlay-snow-leopard': 'ring-1 ring-slate-200/70 shadow-[0_0_12px_rgba(226,232,240,0.35)]',
  'overlay-twilight-dusk': 'ring-2 ring-slate-300/50 shadow-[0_0_18px_rgba(203,213,225,0.4)]',
  'overlay-deadpool': 'ring-2 ring-red-600/80 shadow-[0_0_14px_rgba(220,38,38,0.45)]',
  'overlay-eye-see-you': 'ring-2 ring-zinc-400/70 shadow-[0_0_14px_rgba(161,161,170,0.4)]',
  'overlay-star-struck': 'ring-1 ring-sky-400/70 shadow-[0_0_16px_rgba(56,189,248,0.45)]',
  'overlay-ribbon-kitten': 'ring-2 ring-pink-300/80 shadow-[0_0_14px_rgba(249,168,212,0.4)]',
  'overlay-hellflame': 'ring-2 ring-fuchsia-500 shadow-[0_0_18px_rgba(236,72,153,0.6)]',
  'overlay-heartbloom': 'ring-1 ring-pink-300/70 shadow-[0_0_16px_rgba(244,114,182,0.45)]',
  'overlay-dark-roses-black': 'ring-1 ring-purple-400/50 shadow-[0_0_14px_rgba(168,85,247,0.35)]',
  'overlay-solar-pulse': 'ring-2 ring-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.6)]',
  'overlay-ambient-ripples-golden': 'ring-2 ring-amber-200/80 shadow-[0_0_18px_rgba(251,191,36,0.45)]',
  'overlay-bunny-babe': 'ring-1 ring-pink-400/70 shadow-[0_0_12px_rgba(244,114,182,0.35)]',
  'overlay-moonflowers': 'ring-2 ring-emerald-300/60 shadow-[0_0_14px_rgba(110,231,183,0.35)]',
  'overlay-fallen-angel-white': 'ring-1 ring-indigo-200/70 shadow-[0_0_16px_rgba(199,210,254,0.45)]',
};

export const AvatarFrame: React.FC<AvatarFrameProps> = ({
  src,
  name,
  overlayId = '',
  size = 'sm',
  className = '',
  borderClassName = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const sizeCls = SIZE_CLASSES[size];
  const ringCls = RING_CLASSES.has(overlayId) ? overlayId : '';
  const customGlow = CUSTOM_GLOW_MAP[overlayId] || '';
  const resolvedSrc = resolveMediaUrl(src);

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeCls} ${className}`}>
      {/* Inner Circular Avatar */}
      <div
        className={`w-full h-full rounded-full overflow-hidden bg-[var(--bg-elevated)] ${borderClassName} ${ringCls} ${customGlow} ${
          ringCls ? 'anim-pulse-glow' : ''
        }`}
      >
        {resolvedSrc ? (
          <img src={resolvedSrc} alt={name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center font-bold font-display text-[var(--text-primary)]">
            {(name || 'U').slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>

      {/* Decorative Overlay Layers (All Animated) */}
      {overlayId === 'overlay-angry' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-flicker" aria-hidden="true">
          <path d="M14 45 A38 38 0 0 1 55 12" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M86 52 A38 38 0 0 1 46 88" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
          {/* Anime Anger Symbol top-right */}
          <path d="M68 16 Q72 22 66 26 M79 14 Q75 20 82 24 M67 30 Q74 27 78 33 M83 28 Q76 26 74 20" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
          {/* Exclamation bubble bottom-left */}
          <path d="M16 74 L24 68 L28 76 L26 86 L12 88 Z" fill="#e5e7eb" stroke="#111827" strokeWidth="1.5" />
          <rect x="19" y="72" width="3" height="7" rx="1.5" fill="#111827" />
          <circle cx="20.5" cy="82.5" r="1.6" fill="#111827" />
        </svg>
      )}

      {overlayId === 'overlay-crystal-crown-noir' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[22%] w-[144%] h-[144%] overflow-visible anim-float" aria-hidden="true">
          <path d="M22 28 L30 10 L42 22 L50 6 L58 22 L70 10 L78 28 Z" fill="#27272a" stroke="#d4d4d8" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="50" cy="6" r="2.2" fill="#f4f4f5" className="anim-twinkle" />
          <circle cx="30" cy="10" r="1.8" fill="#e4e4e7" className="anim-twinkle" />
          <circle cx="70" cy="10" r="1.8" fill="#e4e4e7" className="anim-twinkle" />
          <path d="M20 30 Q35 38 50 31 Q65 38 80 30" fill="none" stroke="#a1a1aa" strokeWidth="1.4" strokeDasharray="2 2" />
          <path d="M18 32 L14 48 M82 32 L86 48" stroke="#a1a1aa" strokeWidth="1.2" strokeDasharray="2 2" />
        </svg>
      )}

      {overlayId === 'overlay-dark-moon' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-pulse-glow" aria-hidden="true">
          <defs>
            <radialGradient id={`dm_${uid}`} cx="30%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="60%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <path d="M54 8 A42 42 0 1 0 82 80 A34 34 0 1 1 54 8 Z" fill={`url(#dm_${uid})`} opacity="0.92" />
          <circle cx="22" cy="40" r="4" fill="#334155" opacity="0.7" />
          <circle cx="28" cy="64" r="5" fill="#1e293b" opacity="0.7" />
          <circle cx="44" cy="80" r="3" fill="#475569" opacity="0.6" />
        </svg>
      )}

      {(overlayId === 'overlay-angel' || overlayId === 'overlay-angel-halo') && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <ellipse cx="50" cy="11" rx="23" ry="6" fill="none" stroke="#fde047" strokeWidth="3.8" className="anim-pulse-glow" />
          <ellipse cx="50" cy="11" rx="23" ry="6" fill="none" stroke="#fef9c3" strokeWidth="1.4" />
          <path d="M20 26 Q6 14 14 6 Q20 12 24 20 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M16 32 Q2 24 8 15 Q16 20 20 28 Z" fill="#ffffff" />
          <path d="M80 26 Q94 14 86 6 Q80 12 76 20 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M84 32 Q98 24 92 15 Q84 20 80 28 Z" fill="#ffffff" />
        </svg>
      )}

      {overlayId === 'overlay-cat-ears' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-sway" aria-hidden="true">
          <path d="M15 35 L11 3 L41 19 Z" fill="#18181b" stroke="#f472b6" strokeWidth="3" strokeLinejoin="round" />
          <path d="M19 29 L16 11 L33 20 Z" fill="#fbcfe8" />
          <path d="M85 35 L89 3 L59 19 Z" fill="#18181b" stroke="#f472b6" strokeWidth="3" strokeLinejoin="round" />
          <path d="M81 29 L84 11 L67 20 Z" fill="#fbcfe8" />
          <path d="M5 54 L13 55 M4 60 L13 59" stroke="#f4f4f5" strokeWidth="2" strokeLinecap="round" />
          <path d="M95 54 L87 55 M96 60 L87 59" stroke="#f4f4f5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}

      {overlayId === 'overlay-lord-of-the-dead-noir' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <path d="M14 56 Q10 82 50 92 Q90 82 86 56" fill="none" stroke="#71717a" strokeWidth="6" opacity="0.45" />
          {[22, 36, 50, 64, 78].map((cx, i) => {
            const cy = i === 2 ? 86 : i === 1 || i === 3 ? 82 : 73;
            return (
              <g key={cx}>
                <circle cx={cx} cy={cy} r="6.5" fill="#d4d4d8" stroke="#27272a" strokeWidth="1.5" />
                <circle cx={cx - 2.2} cy={cy - 0.5} r="1.4" fill="#18181b" />
                <circle cx={cx + 2.2} cy={cy - 0.5} r="1.4" fill="#18181b" />
              </g>
            );
          })}
        </svg>
      )}

      {overlayId === 'overlay-aurora-fox-noir' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-sway" aria-hidden="true">
          <path d="M16 36 L10 4 L40 19 Z" fill="#e4e4e7" stroke="#3f3f46" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M20 29 L16 11 L32 20 Z" fill="#52525b" />
          <path d="M84 36 L90 4 L60 19 Z" fill="#e4e4e7" stroke="#3f3f46" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M80 29 L84 11 L68 20 Z" fill="#52525b" />
          <path d="M14 70 Q50 98 86 70 Q76 88 50 90 Q24 88 14 70 Z" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="2" />
        </svg>
      )}

      {overlayId === 'overlay-heartbloom-noir' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <path d="M22 72 C14 62 28 54 32 64 C36 54 50 62 42 72 L32 82 Z" fill="#3f3f46" stroke="#e4e4e7" strokeWidth="1.8" className="anim-pulse-glow" />
          <path d="M15 80 C10 73 20 68 23 75 C26 68 36 73 31 80 L23 87 Z" fill="#71717a" stroke="#f4f4f5" strokeWidth="1.4" />
          {[
            [74, 20],
            [85, 34],
            [62, 13],
          ].map(([x, y]) => (
            <g key={`${x}_${y}`} className="anim-twinkle">
              <circle cx={x} cy={y - 4} r="3" fill="#e4e4e7" opacity="0.8" />
              <circle cx={x + 4} cy={y} r="3" fill="#e4e4e7" opacity="0.8" />
              <circle cx={x} cy={y + 4} r="3" fill="#e4e4e7" opacity="0.8" />
              <circle cx={x - 4} cy={y} r="3" fill="#e4e4e7" opacity="0.8" />
              <circle cx={x} cy={y} r="2" fill="#27272a" />
            </g>
          ))}
        </svg>
      )}

      {overlayId === 'overlay-rose-filigree' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-spin-slow" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#e0e7ff" strokeWidth="2.2" strokeDasharray="8 3" />
          {[
            [20, 26],
            [80, 26],
            [18, 72],
            [82, 72],
            [50, 91],
          ].map(([x, y]) => (
            <g key={`${x}_${y}`}>
              <circle cx={x} cy={y} r="6.5" fill="#e0e7ff" stroke="#a5b4fc" strokeWidth="1.5" />
              <path d={`M${x - 3} ${y} Q${x} ${y - 4} ${x + 3} ${y}`} fill="none" stroke="#6366f1" strokeWidth="1.3" />
            </g>
          ))}
        </svg>
      )}

      {overlayId === 'overlay-butterfly-waltz' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#ddd6fe" strokeWidth="1.5" strokeOpacity="0.6" />
          <g transform="translate(12, 10) rotate(-18)" className="anim-sway">
            <ellipse cx="10" cy="10" rx="8" ry="10" fill="#ede9fe" stroke="#a78bfa" strokeWidth="1.5" />
            <ellipse cx="22" cy="10" rx="8" ry="10" fill="#f5f3ff" stroke="#a78bfa" strokeWidth="1.5" />
            <ellipse cx="12" cy="22" rx="5" ry="7" fill="#c4b5fd" />
            <ellipse cx="20" cy="22" rx="5" ry="7" fill="#c4b5fd" />
            <line x1="16" y1="6" x2="16" y2="25" stroke="#4c1d95" strokeWidth="2" strokeLinecap="round" />
          </g>
          <path d="M78 74 L82 70 L86 74 L82 78 Z" fill="#fde047" className="anim-twinkle" />
          <path d="M26 84 L29 81 L32 84 L29 87 Z" fill="#ddd6fe" className="anim-twinkle" />
        </svg>
      )}

      {overlayId === 'overlay-string-lights' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#27272a" strokeWidth="2.5" />
          {[
            [50, 6, '#ef4444'],
            [79, 17, '#38bdf8'],
            [93, 46, '#facc15'],
            [82, 78, '#22c55e'],
            [52, 94, '#ef4444'],
            [20, 82, '#38bdf8'],
            [7, 50, '#facc15'],
            [20, 18, '#22c55e'],
          ].map(([cx, cy, color], idx) => (
            <g key={`${String(cx)}_${String(cy)}`} className={idx % 2 === 0 ? 'anim-twinkle' : 'anim-pulse-glow'}>
              <circle cx={Number(cx)} cy={Number(cy)} r="5.5" fill={String(color)} opacity="0.38" />
              <circle cx={Number(cx)} cy={Number(cy)} r="3.4" fill={String(color)} stroke="#18181b" strokeWidth="1" />
            </g>
          ))}
        </svg>
      )}

      {overlayId === 'overlay-bunny-maid' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-sway" aria-hidden="true">
          <path d="M18 32 Q8 6 24 8 Q32 14 34 24 Z" fill="#18181b" stroke="#e4e4e7" strokeWidth="2" />
          <path d="M82 32 Q92 6 76 8 Q68 14 66 24 Z" fill="#18181b" stroke="#e4e4e7" strokeWidth="2" />
          <path d="M18 30 Q34 14 50 18 Q66 14 82 30" fill="none" stroke="#f4f4f5" strokeWidth="5" strokeDasharray="5 3" strokeLinecap="round" />
          <path d="M18 30 Q34 14 50 18 Q66 14 82 30" fill="none" stroke="#18181b" strokeWidth="2" />
        </svg>
      )}

      {overlayId === 'overlay-venom' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[22%] w-[144%] h-[144%] overflow-visible anim-flicker" aria-hidden="true">
          <path
            d="M50 2 L54 14 L66 4 L63 17 L79 11 L71 23 L90 22 L77 33 L96 40 L81 47 L97 58 L81 60 L92 74 L76 70 L82 88 L67 79 L66 96 L56 82 L50 98 L44 82 L34 96 L33 79 L18 88 L24 70 L8 74 L19 60 L3 58 L19 47 L4 40 L23 33 L10 22 L29 23 L21 11 L37 17 L34 4 L46 14 Z"
            fill="#09090b"
            stroke="#e4e4e7"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {overlayId === 'overlay-hold-me' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-drift-x" aria-hidden="true">
          <path d="M14 26 Q2 50 16 78 L26 72 L18 58 L28 50 L18 42 L26 28 Z" fill="#52525b" stroke="#e4e4e7" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M86 26 Q98 50 84 78 L74 72 L82 58 L72 50 L82 42 L74 28 Z" fill="#52525b" stroke="#e4e4e7" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      )}

      {overlayId === 'overlay-crescent-dreams' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-float" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#fef08a" strokeWidth="3" className="anim-pulse-glow" />
          <ellipse cx="32" cy="84" rx="14" ry="8" fill="#cbd5e1" opacity="0.88" />
          <ellipse cx="50" cy="88" rx="16" ry="8" fill="#e2e8f0" opacity="0.92" />
          <ellipse cx="68" cy="84" rx="14" ry="8" fill="#cbd5e1" opacity="0.88" />
          <path d="M74 14 L76 19 L81 21 L76 23 L74 28 L72 23 L67 21 L72 19 Z" fill="#fef08a" className="anim-twinkle" />
        </svg>
      )}

      {overlayId === 'overlay-wraithling' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float-slow" aria-hidden="true">
          <path d="M10 38 Q24 8 54 10 Q82 12 88 42 Q76 26 56 26 Q30 26 10 38 Z" fill="#a1a1aa" stroke="#27272a" strokeWidth="2" />
          <circle cx="72" cy="18" r="2.2" fill="#09090b" />
          <circle cx="79" cy="20" r="2" fill="#09090b" />
          <path d="M10 38 L4 52 M16 36 L12 52 M22 34 L20 48" stroke="#d4d4d8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}

      {overlayId === 'overlay-moon-dusk' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-pulse-glow" aria-hidden="true">
          <defs>
            <radialGradient id={`md_${uid}`} cx="25%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#ca8a04" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          <path d="M68 10 A42 42 0 1 0 34 88 A36 36 0 1 1 68 10 Z" fill={`url(#md_${uid})`} />
        </svg>
      )}

      {overlayId === 'overlay-fallen-angel-black' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[22%] w-[144%] h-[144%] overflow-visible anim-float" aria-hidden="true">
          <path d="M18 32 Q-6 18 6 58 Q10 74 22 86 Q22 60 18 32 Z" fill="#18181b" stroke="#a855f7" strokeWidth="1.5" />
          <path d="M12 44 L4 50 M14 56 L6 64 M18 68 L12 78" stroke="#7e22ce" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M82 32 Q106 18 94 58 Q90 74 78 86 Q78 60 82 32 Z" fill="#18181b" stroke="#a855f7" strokeWidth="1.5" />
          <path d="M88 44 L96 50 M86 56 L94 64 M82 68 L88 78" stroke="#7e22ce" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}

      {overlayId === 'overlay-snow-leopard' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-sway" aria-hidden="true">
          <path d="M16 32 Q8 12 28 12 Q36 16 38 22 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="2.2" />
          <path d="M84 32 Q92 12 72 12 Q64 16 62 22 Z" fill="#e2e8f0" stroke="#475569" strokeWidth="2.2" />
          <circle cx="23" cy="20" r="1.8" fill="#334155" />
          <circle cx="77" cy="20" r="1.8" fill="#334155" />
          <path d="M22 82 Q50 96 80 78" fill="none" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
          <circle cx="34" cy="86" r="1.8" fill="#334155" />
          <circle cx="50" cy="89" r="2" fill="#334155" />
          <circle cx="66" cy="85" r="1.8" fill="#334155" />
        </svg>
      )}

      {overlayId === 'overlay-twilight-dusk' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-spin-slow" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeOpacity="0.45" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="2 5" />
          {[
            [18, 20],
            [80, 22],
            [14, 62],
            [86, 68],
            [52, 8],
          ].map(([x, y]) => (
            <circle key={`${x}_${y}`} cx={x} cy={y} r="1.8" fill="#f8fafc" className="anim-twinkle" />
          ))}
        </svg>
      )}

      {overlayId === 'overlay-deadpool' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-float" aria-hidden="true">
          <path d="M18 22 C15 18 21 15 23 19 C25 15 31 18 28 22 L23 27 Z" fill="#ec4899" className="anim-twinkle" />
          <path d="M74 18 C71 14 77 11 79 15 C81 11 87 14 84 18 L79 23 Z" fill="#ec4899" className="anim-twinkle" />
          <circle cx="38" cy="78" r="11" fill="#dc2626" stroke="#18181b" strokeWidth="1.8" />
          <ellipse cx="34" cy="77" rx="3.2" ry="4" fill="#18181b" />
          <ellipse cx="42" cy="77" rx="3.2" ry="4" fill="#18181b" />
          <circle cx="34.5" cy="77" r="1.1" fill="#ffffff" />
          <circle cx="41.5" cy="77" r="1.1" fill="#ffffff" />
          <rect x="46" y="78" width="20" height="10" rx="5" fill="#b91c1c" stroke="#18181b" strokeWidth="1.5" />
        </svg>
      )}

      {overlayId === 'overlay-eye-see-you' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#27272a" strokeWidth="6" />
          {[
            [50, 7],
            [86, 30],
            [86, 70],
            [50, 93],
            [14, 70],
            [14, 30],
          ].map(([cx, cy]) => (
            <g key={`${cx}_${cy}`} className="anim-blink">
              <ellipse cx={cx} cy={cy} rx="6" ry="3.8" fill="#f4f4f5" stroke="#18181b" strokeWidth="1.2" />
              <circle cx={cx} cy={cy} r="2" fill="#09090b" />
            </g>
          ))}
        </svg>
      )}

      {overlayId === 'overlay-star-struck' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <ellipse cx="34" cy="86" rx="16" ry="7" fill="#1e3a8a" />
          <ellipse cx="64" cy="86" rx="16" ry="7" fill="#1d4ed8" />
          <path d="M22 68 A12 12 0 1 0 36 80 A9 9 0 1 1 22 68 Z" fill="#fef08a" className="anim-pulse-glow" />
          <path d="M74 14 L76 20 L82 22 L76 24 L74 30 L72 24 L66 22 L72 20 Z" fill="#bae6fd" className="anim-twinkle" />
          <path d="M22 16 L24 20 L28 21 L24 22 L22 26 L20 22 L16 21 L20 20 Z" fill="#fde047" className="anim-twinkle" />
        </svg>
      )}

      {overlayId === 'overlay-ribbon-kitten' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-sway" aria-hidden="true">
          <path d="M16 34 L12 4 L40 19 Z" fill="#fef3c7" stroke="#f9a8d4" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M84 34 L88 4 L60 19 Z" fill="#fef3c7" stroke="#f9a8d4" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="20" cy="24" r="3.5" fill="#f472b6" />
          <path d="M14 21 L20 24 L14 27 Z M26 21 L20 24 L26 27 Z" fill="#f9a8d4" />
          <circle cx="80" cy="24" r="3.5" fill="#f472b6" />
          <path d="M74 21 L80 24 L74 27 Z M86 21 L80 24 L86 27 Z" fill="#f9a8d4" />
          <ellipse cx="26" cy="82" rx="7" ry="6" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
          <ellipse cx="74" cy="82" rx="7" ry="6" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="50" cy="89" r="5" fill="#facc15" stroke="#854d0e" strokeWidth="1.5" className="anim-pulse-glow" />
        </svg>
      )}

      {overlayId === 'overlay-hellflame' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-flicker" aria-hidden="true">
          <defs>
            <linearGradient id={`hf_${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9333ea" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <path d="M50 4 Q66 10 86 24 Q96 48 88 72 Q70 94 44 94 Q16 90 10 64 Q4 36 24 14 Q36 6 50 4 Z" fill="none" stroke={`url(#hf_${uid})`} strokeWidth="5.5" />
          <path d="M16 74 Q4 52 14 28 Q26 12 46 8" fill="none" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}

      {overlayId === 'overlay-heartbloom' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <path d="M24 72 C16 62 30 54 34 64 C38 54 52 62 44 72 L34 82 Z" fill="#f472b6" stroke="#fbcfe8" strokeWidth="1.8" className="anim-pulse-glow" />
          <path d="M15 80 C10 73 20 68 23 75 C26 68 36 73 31 80 L23 87 Z" fill="#ec4899" stroke="#fce7f3" strokeWidth="1.4" />
          {[
            [74, 20],
            [85, 34],
            [62, 13],
          ].map(([x, y]) => (
            <g key={`${x}_${y}`} className="anim-twinkle">
              <circle cx={x} cy={y - 4} r="3" fill="#fbcfe8" />
              <circle cx={x + 4} cy={y} r="3" fill="#fbcfe8" />
              <circle cx={x} cy={y + 4} r="3" fill="#fbcfe8" />
              <circle cx={x - 4} cy={y} r="3" fill="#fbcfe8" />
              <circle cx={x} cy={y} r="2" fill="#f43f5e" />
            </g>
          ))}
        </svg>
      )}

      {overlayId === 'overlay-dark-roses-black' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-spin-slow" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#3b0764" strokeWidth="2.5" />
          {[
            [20, 24],
            [80, 26],
            [18, 72],
            [82, 72],
            [50, 91],
          ].map(([x, y]) => (
            <g key={`${x}_${y}`}>
              <circle cx={x} cy={y} r="6.5" fill="#18181b" stroke="#c084fc" strokeWidth="1.5" />
              <circle cx={x} cy={y} r="3" fill="#581c87" />
            </g>
          ))}
        </svg>
      )}

      {overlayId === 'overlay-solar-pulse' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-spin-slow" aria-hidden="true">
          <defs>
            <linearGradient id={`sp_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="44" fill="none" stroke={`url(#sp_${uid})`} strokeWidth="5" />
          <circle cx="78" cy="20" r="5" fill="#fef08a" opacity="0.9" className="anim-pulse-glow" />
        </svg>
      )}

      {overlayId === 'overlay-ambient-ripples-golden' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-pulse-glow" aria-hidden="true">
          <circle cx="50" cy="50" r="43" fill="none" stroke="#fde68a" strokeWidth="2.8" opacity="0.9" />
          <circle cx="50" cy="50" r="48" fill="none" stroke="#f59e0b" strokeWidth="1.4" opacity="0.55" />
        </svg>
      )}

      {overlayId === 'overlay-bunny-babe' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-sway" aria-hidden="true">
          <ellipse cx="14" cy="48" rx="7" ry="26" transform="rotate(14 14 48)" fill="#18181b" stroke="#f472b6" strokeWidth="2" />
          <ellipse cx="14" cy="50" rx="3.5" ry="18" transform="rotate(14 14 50)" fill="#f9a8d4" />
          <ellipse cx="86" cy="48" rx="7" ry="26" transform="rotate(-14 86 48)" fill="#18181b" stroke="#f472b6" strokeWidth="2" />
          <ellipse cx="86" cy="50" rx="3.5" ry="18" transform="rotate(-14 86 50)" fill="#f9a8d4" />
          <circle cx="50" cy="12" r="4.5" fill="#ec4899" />
          <path d="M38 7 L50 12 L38 17 Z M62 7 L50 12 L62 17 Z" fill="#f472b6" />
        </svg>
      )}

      {overlayId === 'overlay-moonflowers' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[20%] w-[140%] h-[140%] overflow-visible anim-float" aria-hidden="true">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#166534" strokeWidth="3.2" />
          {[
            [22, 22],
            [78, 22],
            [16, 62],
            [84, 62],
            [36, 88],
            [64, 88],
          ].map(([x, y]) => (
            <g key={`${x}_${y}`} className="anim-twinkle">
              <circle cx={x} cy={y} r="5.5" fill="#fef9c3" stroke="#86efac" strokeWidth="1.5" />
              <circle cx={x} cy={y} r="2" fill="#facc15" />
            </g>
          ))}
          <circle cx="50" cy="8" r="5" fill="#6ee7b7" opacity="0.85" />
        </svg>
      )}

      {overlayId === 'overlay-fallen-angel-white' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[22%] w-[144%] h-[144%] overflow-visible anim-float" aria-hidden="true">
          <path d="M18 32 Q-6 18 6 58 Q10 74 22 86 Q22 60 18 32 Z" fill="#f8fafc" stroke="#a5b4fc" strokeWidth="1.5" />
          <path d="M12 44 L4 50 M14 56 L6 64 M18 68 L12 78" stroke="#c7d2fe" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M82 32 Q106 18 94 58 Q90 74 78 86 Q78 60 82 32 Z" fill="#f8fafc" stroke="#a5b4fc" strokeWidth="1.5" />
          <path d="M88 44 L96 50 M86 56 L94 64 M82 68 L88 78" stroke="#c7d2fe" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}

      {overlayId === 'overlay-anime-sparkle' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[16%] w-[132%] h-[132%] overflow-visible anim-float" aria-hidden="true">
          <defs>
            <linearGradient id={`an_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f472b6" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="43" fill="none" stroke={`url(#an_${uid})`} strokeWidth="3" strokeDasharray="10 4" className="anim-spin-slow" />
          <path d="M16 14 L19 22 L27 25 L19 28 L16 36 L13 28 L5 25 L13 22 Z" fill="#fde047" className="anim-twinkle" />
          <path d="M84 68 L86 74 L92 76 L86 78 L84 84 L82 78 L76 76 L82 74 Z" fill="#38bdf8" className="anim-twinkle" />
          <path d="M82 14 L84 18 L88 20 L84 22 L82 26 L80 22 L76 20 L80 18 Z" fill="#f472b6" className="anim-twinkle" />
        </svg>
      )}

      {overlayId === 'overlay-kitsune-fox' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-sway" aria-hidden="true">
          <path d="M18 36 L8 2 L42 18 Z" fill="#fff7ed" stroke="#fb923c" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M21 29 L14 10 L35 20 Z" fill="#ef4444" />
          <path d="M82 36 L92 2 L58 18 Z" fill="#fff7ed" stroke="#fb923c" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M79 29 L86 10 L65 20 Z" fill="#ef4444" />
          <path d="M36 90 Q50 98 64 90" fill="none" stroke="#fb923c" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}

      {overlayId === 'overlay-demon-horns' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[18%] w-[136%] h-[136%] overflow-visible anim-pulse-glow" aria-hidden="true">
          <path d="M24 26 Q12 10 22 2 Q28 14 36 20 Z" fill="#e11d48" stroke="#fda4af" strokeWidth="2" />
          <path d="M76 26 Q88 10 78 2 Q72 14 64 20 Z" fill="#e11d48" stroke="#fda4af" strokeWidth="2" />
          <path d="M78 82 L90 92 L82 95 Z" fill="#e11d48" />
        </svg>
      )}

      {overlayId === 'overlay-cyber-neon' && (
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[14%] w-[128%] h-[128%] overflow-visible anim-flicker" aria-hidden="true">
          <path d="M12 28 L12 12 L28 12" fill="none" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M72 12 L88 12 L88 28" fill="none" stroke="#e879f9" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 72 L12 88 L28 88" fill="none" stroke="#e879f9" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M72 88 L88 88 L88 72" fill="none" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};
