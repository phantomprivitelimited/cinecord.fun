import React, { useId } from 'react';

interface ProfileFrameWrapperProps {
  frameId?: string;
  effectId?: string;
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
}

const FRAME_CARD_GLOW: Record<string, string> = {
  'frame-holiday-lights-multi': 'shadow-[0_0_24px_rgba(250,204,21,0.22)]',
  'frame-totality-noir': 'shadow-[0_0_28px_rgba(228,228,231,0.24)]',
  'frame-holiday-lights-white': 'shadow-[0_0_24px_rgba(254,243,199,0.24)]',
  'frame-star-chart-noir': 'shadow-[0_0_22px_rgba(212,212,216,0.2)]',
  'frame-hare-raising': 'shadow-[0_0_20px_rgba(244,244,245,0.18)]',
  'frame-vengeance-noir': 'shadow-[0_0_24px_rgba(161,161,170,0.26)]',
  'frame-moonflowers-noir': 'shadow-[0_0_24px_rgba(228,228,231,0.22)]',
  'frame-mariposa-noir': 'shadow-[0_0_26px_rgba(212,212,216,0.24)]',
  'frame-always-watching': 'shadow-[0_0_28px_rgba(0,0,0,0.92)]',
  'frame-totality': 'shadow-[0_0_32px_rgba(249,115,22,0.34)]',
  'frame-meow-meow-cat-white': 'shadow-[0_0_24px_rgba(249,168,212,0.28)]',
  'frame-dark-moon': 'shadow-[0_0_28px_rgba(45,212,191,0.24)]',
  'frame-mariposa-white': 'shadow-[0_0_30px_rgba(255,255,255,0.3)]',
  'frame-bunny-bliss': 'shadow-[0_0_26px_rgba(192,132,252,0.3)]',
  'frame-dragon-noir': 'shadow-[0_0_28px_rgba(161,161,170,0.26)]',
  'frame-never-let-go': 'shadow-[0_0_24px_rgba(212,212,216,0.22)]',
};

const SharkMaidCharacter: React.FC<{ mode: 'twin' | 'lean'; uid: string; compact?: boolean }> = ({
  mode,
  uid,
  compact,
}) => {
  const rightPos = compact ? '-right-2 w-20' : '-right-4 w-36 sm:w-44';
  const topPos = compact ? 'top-2 bottom-0' : 'top-6 bottom-1';

  return (
    <div className={`pointer-events-none absolute ${rightPos} ${topPos} z-30 overflow-visible`} aria-hidden="true">
      {/* Pose A: Peeking / Blushing Shark Maid (like image_6377d9ee.png) */}
      <svg
        viewBox="0 0 130 220"
        className={`w-full h-full overflow-visible ${mode === 'twin' ? 'anim-pose-a' : 'opacity-0 pointer-events-none'}`}
      >
        <defs>
          <linearGradient id={`${uid}-hair`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
        </defs>
        {/* Wagging Shark Tail */}
        <g className="anim-wag">
          <path d="M56 142 Q18 158 14 128 Q26 142 42 132 Q24 114 36 106 Q44 128 66 130 Z" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <circle cx="38" cy="136" r="2.2" fill="#e11d48" />
        </g>
        {/* Maid Dress & Legs */}
        <path d="M74 172 L66 214 L84 214 L88 176 Z" fill="#443038" />
        <path d="M90 172 L96 214 L112 214 L108 170 Z" fill="#33232a" />
        <path d="M52 146 Q88 118 114 134 L120 178 Q84 186 48 164 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
        {/* White Maid Apron & Ribbon Straps */}
        <path d="M62 148 Q86 134 108 144 L104 176 Q78 178 58 162 Z" fill="#f8fafc" opacity="0.92" />
        <path d="M56 154 L108 148 M64 166 L112 162" stroke="#18181b" strokeWidth="3.5" strokeLinecap="round" />
        {/* Head + Dark Navy Hair + Pink Undersides */}
        <g className="anim-float">
          <path d="M56 44 Q74 16 104 28 Q122 44 112 82 L64 78 Z" fill={`url(#${uid}-hair)`} />
          <path d="M96 58 L112 72 L100 76 Z" fill="#f43f5e" />
          <path d="M64 46 Q62 72 84 74 Q102 72 102 48 Z" fill="#ffe4e6" />
          {/* Maid Frill Headband */}
          <path d="M58 36 Q78 14 106 32 Q94 22 82 22 Q68 24 58 36 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M66 24 L70 16 L76 23 M82 21 L88 14 L92 22" fill="#475569" />
          {/* Blinking Ruby Eyes & Blush */}
          <g className="anim-blink">
            <ellipse cx="75" cy="57" rx="3.4" ry="4.4" fill="#dc2626" />
            <ellipse cx="91" cy="57" rx="3.4" ry="4.4" fill="#dc2626" />
            <circle cx="74" cy="55.5" r="1.3" fill="#ffffff" />
            <circle cx="90" cy="55.5" r="1.3" fill="#ffffff" />
          </g>
          <ellipse cx="69" cy="63" rx="4" ry="2" fill="#fda4af" opacity="0.7" />
          <ellipse cx="95" cy="63" rx="4" ry="2" fill="#fda4af" opacity="0.7" />
          {/* Hand near face */}
          <ellipse cx="72" cy="78" rx="6" ry="9" fill="#ffe4e6" stroke="#fda4af" strokeWidth="1" />
        </g>
        {/* Sparkle Bubbles */}
        <circle cx="48" cy="84" r="3" fill="#38bdf8" opacity="0.75" className="anim-twinkle" />
        <circle cx="116" cy="112" r="2.5" fill="#f43f5e" opacity="0.75" className="anim-twinkle" />
      </svg>

      {/* Pose B: Leaning / Lounging Shark Maid (like image_0a28b861.png) */}
      <svg
        viewBox="0 0 130 220"
        className={`w-full h-full overflow-visible absolute inset-0 ${mode === 'twin' ? 'anim-pose-b' : 'anim-float-slow'}`}
      >
        {/* Sweeping Shark Tail on Right */}
        <g className="anim-wag">
          <path d="M74 140 Q112 138 122 104 Q118 128 126 142 Q108 158 76 156 Z" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <circle cx="96" cy="138" r="2.2" fill="#c084fc" />
        </g>
        {/* Leaning Body & Apron */}
        <path d="M40 102 Q72 90 92 128 L72 172 L30 156 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
        <path d="M46 112 Q66 108 78 134 L62 162 L38 148 Z" fill="#f8fafc" opacity="0.92" />
        <path d="M42 128 L82 142" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
        {/* Arm Reaching Down */}
        <path d="M62 118 L72 172" stroke="#ffe4e6" strokeWidth="7" strokeLinecap="round" />
        <path d="M66 154 Q74 150 78 158" stroke="#f8fafc" strokeWidth="4" />
        {/* Head */}
        <g className="anim-sway">
          <path d="M36 44 Q58 22 86 38 Q94 64 78 82 L36 74 Z" fill="#1e1b4b" />
          <path d="M34 62 L24 72 L38 74 Z" fill="#f43f5e" />
          <circle cx="60" cy="60" r="18" fill="#ffe4e6" />
          <path d="M42 40 Q62 18 88 38 Q72 28 42 40 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          <g className="anim-blink">
            <ellipse cx="54" cy="60" rx="3.2" ry="4.2" fill="#dc2626" />
            <ellipse cx="68" cy="60" rx="3.2" ry="4.2" fill="#dc2626" />
            <circle cx="53" cy="58.5" r="1.2" fill="#ffffff" />
            <circle cx="67" cy="58.5" r="1.2" fill="#ffffff" />
          </g>
          <ellipse cx="48" cy="66" rx="3.8" ry="2" fill="#fda4af" opacity="0.7" />
        </g>
        <path d="M108 82 L110 87 L115 89 L110 91 L108 96 L106 91 L101 89 L106 87 Z" fill="#f9a8d4" className="anim-twinkle" />
      </svg>
    </div>
  );
};

export const ProfileFrameWrapper: React.FC<ProfileFrameWrapperProps> = ({
  frameId = '',
  effectId = '',
  compact = false,
  className = '',
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const glowCls = FRAME_CARD_GLOW[frameId] || '';
  const topCrestHeight = compact ? 'h-10 -top-4' : 'h-16 -top-7';
  const bottomCrestHeight = compact ? 'h-7 -bottom-2.5' : 'h-12 -bottom-4';

  if (!frameId && !effectId) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div className={`relative ${glowCls} ${className}`}>
      {/* Back-layer aura / tails behind card */}
      {frameId === 'frame-dragon-noir' && (
        <svg
          viewBox="0 0 240 280"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] z-0 overflow-visible anim-pulse-glow"
          aria-hidden="true"
        >
          <path
            d="M36 60 Q4 115 26 185 Q42 245 115 262 Q192 274 222 215 Q236 180 218 145"
            fill="none"
            stroke="#52525b"
            strokeWidth="16"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M36 60 Q4 115 26 185 Q42 245 115 262 Q192 274 222 215"
            fill="none"
            stroke="#d4d4d8"
            strokeWidth="3"
            strokeDasharray="6 6"
            opacity="0.6"
          />
        </svg>
      )}

      {frameId === 'frame-always-watching' && (
        <div
          className="pointer-events-none absolute -inset-2.5 rounded-2xl bg-gradient-to-b from-black/80 via-transparent to-black/85 blur-sm z-0 anim-pulse-glow"
          aria-hidden="true"
        />
      )}

      {(frameId === 'frame-mariposa-noir' || frameId === 'frame-mariposa-white') && (
        <div
          className={`pointer-events-none absolute -top-2 inset-x-1 h-12 rounded-t-2xl blur-md z-0 anim-pulse-glow ${
            frameId === 'frame-mariposa-white'
              ? 'bg-gradient-to-b from-white/50 via-amber-100/20 to-transparent'
              : 'bg-gradient-to-b from-zinc-200/35 via-zinc-400/15 to-transparent'
          }`}
          aria-hidden="true"
        />
      )}

      {/* Main Profile Card */}
      <div className="relative z-10">{children}</div>

      {/* Perimeter Borders / Side & Corner Frames (Animated) */}
      {frameId === 'frame-star-chart-noir' && (
        <svg
          viewBox="0 0 220 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-20 overflow-visible anim-pulse-glow"
          aria-hidden="true"
        >
          <rect x="6" y="10" width="208" height="244" rx="14" fill="none" stroke="#d4d4d8" strokeWidth="1.6" strokeOpacity="0.85" />
          <rect x="11" y="15" width="198" height="234" rx="10" fill="none" stroke="#71717a" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="12" cy="18" r="3" fill="#e4e4e7" className="anim-twinkle" />
          <circle cx="208" cy="18" r="3" fill="#e4e4e7" className="anim-twinkle" />
          <circle cx="12" cy="246" r="3" fill="#e4e4e7" className="anim-twinkle" />
          <circle cx="208" cy="246" r="3" fill="#e4e4e7" className="anim-twinkle" />
          <path d="M10 42 L20 32 M210 42 L200 32 M10 222 L20 232 M210 222 L200 232" stroke="#d4d4d8" strokeWidth="1.4" />
        </svg>
      )}

      {frameId === 'frame-hare-raising' && (
        <svg
          viewBox="0 0 220 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-20 overflow-visible anim-pulse-glow"
          aria-hidden="true"
        >
          <rect x="6" y="10" width="208" height="244" rx="12" fill="none" stroke="#e4e4e7" strokeWidth="2.2" />
          <rect x="10" y="14" width="200" height="236" rx="9" fill="none" stroke="#a1a1aa" strokeWidth="1.4" strokeDasharray="2 4" />
        </svg>
      )}

      {frameId === 'frame-dark-moon' && (
        <svg
          viewBox="0 0 220 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-20 overflow-visible anim-pulse-glow"
          aria-hidden="true"
        >
          <rect x="6" y="10" width="208" height="244" rx="14" fill="none" stroke="#14b8a6" strokeWidth="1.8" strokeOpacity="0.55" />
          <path d="M6 36 L14 64 L6 98 L14 138 L6 178 L12 222" fill="none" stroke="#18181b" strokeWidth="3.5" />
          <path d="M214 36 L206 64 L214 98 L206 138 L214 178 L208 222" fill="none" stroke="#18181b" strokeWidth="3.5" />
          <path d="M18 252 Q110 242 202 252" fill="none" stroke="#0f766e" strokeWidth="3" strokeOpacity="0.45" />
        </svg>
      )}

      {frameId === 'frame-bunny-bliss' && (
        <svg
          viewBox="0 0 220 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-20 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-bunny-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="50%" stopColor="#f9a8d4" />
              <stop offset="100%" stopColor="#c4b5fd" />
            </linearGradient>
          </defs>
          <rect x="6" y="10" width="208" height="244" rx="16" fill="none" stroke={`url(#${uid}-bunny-grad)`} strokeWidth="2.6" className="anim-pulse-glow" />
          <circle cx="14" cy="40" r="3" fill="#f9a8d4" className="anim-twinkle" />
          <circle cx="206" cy="52" r="2.5" fill="#93c5fd" className="anim-twinkle" />
          <circle cx="16" cy="220" r="3" fill="#c4b5fd" className="anim-twinkle" />
          <circle cx="204" cy="236" r="3" fill="#fde047" className="anim-twinkle" />
        </svg>
      )}

      {frameId === 'frame-never-let-go' && (
        <svg
          viewBox="0 0 220 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-[6px] w-[calc(100%+12px)] h-[calc(100%+12px)] z-20 overflow-visible"
          aria-hidden="true"
        >
          <rect x="8" y="10" width="204" height="242" rx="14" fill="none" stroke="#d4d4d8" strokeWidth="1.8" strokeOpacity="0.7" />
          <g className="anim-drift-x">
            <path d="M2 54 L20 62 M0 74 L22 78 M2 96 L20 94 M3 116 L18 110" stroke="#e4e4e7" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M2 54 L20 62 M0 74 L22 78 M2 96 L20 94" stroke="#27272a" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M218 54 L200 62 M220 74 L198 78 M218 96 L200 94 M217 116 L202 110" stroke="#e4e4e7" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M218 54 L200 62 M220 74 L198 78 M218 96 L200 94" stroke="#27272a" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </svg>
      )}

      {/* Top Crest Decorative Artwork (All Animated!) */}
      {frameId === 'frame-holiday-lights-multi' && (
        <svg
          viewBox="0 0 220 64"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <path d="M6 48 Q18 16 42 20 Q78 26 110 18 Q142 26 178 20 Q202 16 214 48" fill="none" stroke="#18181b" strokeWidth="2.5" />
          {[
            { x: 16, y: 36, c: '#ef4444' },
            { x: 34, y: 24, c: '#22c55e' },
            { x: 56, y: 26, c: '#eab308' },
            { x: 78, y: 24, c: '#38bdf8' },
            { x: 100, y: 22, c: '#ec4899' },
            { x: 122, y: 22, c: '#ef4444' },
            { x: 144, y: 25, c: '#22c55e' },
            { x: 166, y: 25, c: '#38bdf8' },
            { x: 188, y: 24, c: '#eab308' },
            { x: 205, y: 37, c: '#f43f5e' },
          ].map((b, idx) => (
            <g key={idx} className={idx % 2 === 0 ? 'anim-twinkle' : 'anim-pulse-glow'}>
              <circle cx={b.x} cy={b.y} r="7" fill={b.c} opacity="0.32" />
              <ellipse cx={b.x} cy={b.y} rx="3.4" ry="4.8" fill={b.c} />
            </g>
          ))}
        </svg>
      )}

      {frameId === 'frame-holiday-lights-white' && (
        <svg
          viewBox="0 0 220 64"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <path d="M6 46 Q20 18 48 22 Q110 28 172 22 Q200 18 214 46" fill="none" stroke="#52525b" strokeWidth="2" />
          {[18, 36, 56, 78, 100, 122, 144, 166, 186, 204].map((x, idx) => {
            const y = idx === 0 || idx === 9 ? 34 : 25;
            return (
              <g key={idx} className={idx % 2 === 0 ? 'anim-pulse-glow' : 'anim-twinkle'}>
                <circle cx={x} cy={y} r="8" fill="#fef3c7" opacity="0.38" />
                <ellipse cx={x} cy={y} rx="3.3" ry="4.6" fill="#fffbeb" />
              </g>
            );
          })}
          <path d="M36 10 L38 15 L43 17 L38 19 L36 24 L34 19 L29 17 L34 15 Z" fill="#fef08a" className="anim-twinkle" />
          <path d="M184 10 L186 15 L191 17 L186 19 L184 24 L182 19 L177 17 L182 15 Z" fill="#fef08a" className="anim-twinkle" />
        </svg>
      )}

      {frameId === 'frame-totality-noir' && (
        <svg
          viewBox="0 0 220 72"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[110%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`${uid}-totnoir`} cx="68%" cy="38%" r="34%">
              <stop offset="45%" stopColor="#09090b" />
              <stop offset="68%" stopColor="#f4f4f5" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          <g className="anim-pulse-glow">
            <circle cx="148" cy="26" r="24" fill={`url(#${uid}-totnoir)`} />
            <circle cx="148" cy="26" r="14" fill="#09090b" stroke="#f4f4f5" strokeWidth="2" />
          </g>
          <path d="M22 44 Q42 18 72 28 Q94 10 120 28 Q138 22 156 36 Q180 26 198 44 Z" fill="#27272a" stroke="#71717a" strokeWidth="1.2" opacity="0.92" className="anim-drift-x" />
        </svg>
      )}

      {frameId === 'frame-totality' && (
        <svg
          viewBox="0 0 220 72"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[110%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`${uid}-totgold`} cx="68%" cy="38%" r="36%">
              <stop offset="45%" stopColor="#09090b" />
              <stop offset="66%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          <g className="anim-pulse-glow">
            <circle cx="148" cy="26" r="26" fill={`url(#${uid}-totgold)`} />
            <circle cx="148" cy="26" r="14" fill="#09090b" stroke="#fbbf24" strokeWidth="2.2" />
          </g>
          <path d="M22 44 Q42 18 72 28 Q94 10 120 28 Q138 22 156 36 Q180 26 198 44 Z" fill="#431407" stroke="#ea580c" strokeWidth="1.2" opacity="0.92" className="anim-drift-x" />
        </svg>
      )}

      {frameId === 'frame-star-chart-noir' && (
        <svg
          viewBox="0 0 220 68"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[106%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <path d="M18 46 Q62 34 86 24 Q110 4 134 24 Q158 34 202 46" fill="none" stroke="#e4e4e7" strokeWidth="1.8" />
          <g className="anim-float">
            <circle cx="110" cy="24" r="14" fill="#09090b" stroke="#e4e4e7" strokeWidth="1.8" />
            <path d="M113 15 A8.5 8.5 0 1 0 113 33 A6.5 6.5 0 1 1 113 15 Z" fill="#f4f4f5" />
            <circle cx="117" cy="24" r="1.4" fill="#f4f4f5" className="anim-twinkle" />
          </g>
        </svg>
      )}

      {frameId === 'frame-hare-raising' && (
        <svg
          viewBox="0 0 220 68"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[106%] ${topCrestHeight} z-20 overflow-visible anim-sway`}
          aria-hidden="true"
        >
          <path d="M72 44 Q64 14 78 10 Q90 12 96 38" fill="#e4e4e7" stroke="#27272a" strokeWidth="2" />
          <path d="M148 44 Q156 14 142 10 Q130 12 124 38" fill="#e4e4e7" stroke="#27272a" strokeWidth="2" />
          <circle cx="110" cy="36" r="15" fill="#18181b" stroke="#f4f4f5" strokeWidth="2" />
          <circle cx="104" cy="34" r="2.6" fill="#f4f4f5" />
          <circle cx="116" cy="34" r="2.6" fill="#f4f4f5" />
          <path d="M107 40 L113 40 L110 43 Z" fill="#a1a1aa" />
        </svg>
      )}

      {frameId === 'frame-vengeance-noir' && (
        <svg
          viewBox="0 0 220 68"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <path d="M16 48 Q24 22 36 36 Q48 14 62 34 Q78 20 96 36 Q110 10 124 36 Q142 18 158 34 Q174 14 188 36 Q198 22 206 48 Z" fill="#18181b" stroke="#e4e4e7" strokeWidth="1.6" className="anim-flicker" />
          <path d="M74 14 Q79 10 82 14 Q85 10 90 14 Q85 16 82 18 Q79 16 74 14 Z" fill="#e4e4e7" className="anim-float" />
          <path d="M132 10 Q136 6 139 10 Q142 6 146 10 Q142 12 139 14 Q136 12 132 10 Z" fill="#d4d4d8" className="anim-float-slow" />
        </svg>
      )}

      {frameId === 'frame-moonflowers-noir' && (
        <>
          <svg
            viewBox="0 0 220 68"
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible anim-float`}
            aria-hidden="true"
          >
            <path d="M18 48 Q64 26 110 34 Q156 26 202 48" fill="none" stroke="#a1a1aa" strokeWidth="2.4" />
            {[
              { x: 46, y: 34, r: 9 },
              { x: 76, y: 28, r: 11 },
              { x: 110, y: 32, r: 12 },
              { x: 146, y: 28, r: 10 },
              { x: 174, y: 35, r: 8 },
            ].map((f, idx) => (
              <g key={idx}>
                <circle cx={f.x} cy={f.y} r={f.r} fill="#f4f4f5" stroke="#3f3f46" strokeWidth="1.5" />
                <circle cx={f.x} cy={f.y} r={f.r * 0.35} fill="#52525b" />
              </g>
            ))}
          </svg>
          <svg
            viewBox="0 0 220 40"
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[104%] ${bottomCrestHeight} z-20 overflow-visible anim-pulse-glow`}
            aria-hidden="true"
          >
            <path d="M22 10 Q110 32 198 10" fill="none" stroke="#a1a1aa" strokeWidth="2" />
            <circle cx="52" cy="18" r="7" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.2" />
            <circle cx="168" cy="18" r="7" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.2" />
          </svg>
        </>
      )}

      {(frameId === 'frame-mariposa-noir' || frameId === 'frame-mariposa-white') && (
        <svg
          viewBox="0 0 220 72"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[106%] ${topCrestHeight} z-20 overflow-visible anim-float`}
          aria-hidden="true"
        >
          <path
            d="M110 36 Q78 8 44 18 Q54 44 96 42 Z"
            fill={frameId === 'frame-mariposa-white' ? '#f8fafc' : '#27272a'}
            stroke={frameId === 'frame-mariposa-white' ? '#e2e8f0' : '#d4d4d8'}
            strokeWidth="1.8"
          />
          <path
            d="M108 40 Q74 44 62 56 Q88 58 104 46 Z"
            fill={frameId === 'frame-mariposa-white' ? '#e2e8f0' : '#3f3f46'}
            stroke={frameId === 'frame-mariposa-white' ? '#ffffff' : '#a1a1aa'}
            strokeWidth="1.4"
          />
          <path
            d="M110 36 Q142 8 176 18 Q166 44 124 42 Z"
            fill={frameId === 'frame-mariposa-white' ? '#f8fafc' : '#27272a'}
            stroke={frameId === 'frame-mariposa-white' ? '#e2e8f0' : '#d4d4d8'}
            strokeWidth="1.8"
          />
          <path
            d="M112 40 Q146 44 158 56 Q132 58 116 46 Z"
            fill={frameId === 'frame-mariposa-white' ? '#e2e8f0' : '#3f3f46'}
            stroke={frameId === 'frame-mariposa-white' ? '#ffffff' : '#a1a1aa'}
            strokeWidth="1.4"
          />
          <ellipse cx="110" cy="38" rx="3" ry="12" fill={frameId === 'frame-mariposa-white' ? '#94a3b8' : '#e4e4e7'} />
        </svg>
      )}

      {frameId === 'frame-always-watching' && (
        <>
          <svg
            viewBox="0 0 220 72"
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible`}
            aria-hidden="true"
          >
            <path d="M24 46 Q68 8 110 16 Q152 8 196 46 Z" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
            {[
              { x: 64, y: 32, rx: 11, ry: 6 },
              { x: 110, y: 26, rx: 18, ry: 9 },
              { x: 156, y: 32, rx: 11, ry: 6 },
            ].map((eye, idx) => (
              <g key={idx} className="anim-blink">
                <ellipse cx={eye.x} cy={eye.y} rx={eye.rx} ry={eye.ry} fill="#f4f4f5" stroke="#18181b" strokeWidth="1.8" />
                <circle cx={eye.x} cy={eye.y} r={eye.ry * 0.6} fill="#09090b" />
                <circle cx={eye.x - 1.5} cy={eye.y - 1.5} r="1.4" fill="#ffffff" />
              </g>
            ))}
          </svg>
          <svg
            viewBox="0 0 220 40"
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[104%] ${bottomCrestHeight} z-20 overflow-visible anim-blink`}
            aria-hidden="true"
          >
            <ellipse cx="78" cy="20" rx="10" ry="5" fill="#e4e4e7" stroke="#09090b" strokeWidth="1.5" />
            <circle cx="78" cy="20" r="3" fill="#09090b" />
            <ellipse cx="142" cy="20" rx="10" ry="5" fill="#e4e4e7" stroke="#09090b" strokeWidth="1.5" />
            <circle cx="142" cy="20" r="3" fill="#09090b" />
          </svg>
        </>
      )}

      {frameId === 'frame-meow-meow-cat-white' && (
        <svg
          viewBox="0 0 220 68"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[106%] ${topCrestHeight} z-20 overflow-visible anim-float`}
          aria-hidden="true"
        >
          <path d="M36 46 Q28 12 58 22 Q110 14 162 22 Q192 12 184 46 Z" fill="#fff1f2" stroke="#fbcfe8" strokeWidth="2" />
          <path d="M44 38 Q40 20 56 26 Z" fill="#fda4af" />
          <path d="M176 38 Q180 20 164 26 Z" fill="#fda4af" />
          <g className="anim-blink">
            <circle cx="88" cy="34" r="2.8" fill="#18181b" />
            <circle cx="132" cy="34" r="2.8" fill="#18181b" />
          </g>
          <ellipse cx="78" cy="39" rx="5" ry="2.6" fill="#fda4af" opacity="0.7" />
          <ellipse cx="142" cy="39" rx="5" ry="2.6" fill="#fda4af" opacity="0.7" />
          <path d="M104 37 Q107 40 110 36 Q113 40 116 37" fill="none" stroke="#18181b" strokeWidth="2" strokeLinecap="round" />
          <path d="M26 24 L28 29 L33 31 L28 33 L26 38 L24 33 L19 31 L24 29 Z" fill="#fde047" className="anim-twinkle" />
          <path d="M194 20 L196 25 L201 27 L196 29 L194 34 L192 29 L187 27 L192 25 Z" fill="#fde047" className="anim-twinkle" />
        </svg>
      )}

      {frameId === 'frame-dark-moon' && (
        <svg
          viewBox="0 0 220 72"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible`}
          aria-hidden="true"
        >
          <circle cx="142" cy="28" r="20" fill="#cbd5e1" opacity="0.88" className="anim-pulse-glow" />
          <circle cx="148" cy="24" r="16" fill="#94a3b8" opacity="0.35" />
          <g className="anim-float">
            <path d="M52 46 Q50 30 62 28 Q68 24 72 28 L76 29 L71 32 Q69 40 62 46 Z" fill="#09090b" stroke="#2dd4bf" strokeWidth="0.9" />
            <path d="M84 46 Q84 26 96 24 Q102 22 106 26 L110 27 L105 30 Q100 38 94 46 Z" fill="#09090b" stroke="#2dd4bf" strokeWidth="0.9" />
          </g>
          <path d="M18 46 Q110 34 202 46" fill="none" stroke="#14b8a6" strokeWidth="2" strokeOpacity="0.6" />
        </svg>
      )}

      {frameId === 'frame-bunny-bliss' && (
        <svg
          viewBox="0 0 220 68"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible anim-float`}
          aria-hidden="true"
        >
          <circle cx="52" cy="38" r="11" fill="#ffffff" />
          <circle cx="68" cy="36" r="13" fill="#ffffff" />
          <circle cx="152" cy="36" r="13" fill="#ffffff" />
          <circle cx="168" cy="38" r="11" fill="#ffffff" />
          <path d="M96 34 L110 40 L96 46 Z" fill="#f472b6" />
          <path d="M124 34 L110 40 L124 46 Z" fill="#f472b6" />
          <circle cx="110" cy="40" r="5" fill="#fbcfe8" stroke="#f472b6" strokeWidth="1.5" />
          <path d="M32 22 L34 27 L39 29 L34 31 L32 36 L30 31 L25 29 L30 27 Z" fill="#c084fc" className="anim-twinkle" />
          <path d="M188 22 L190 27 L195 29 L190 31 L188 36 L186 31 L181 29 L186 27 Z" fill="#60a5fa" className="anim-twinkle" />
        </svg>
      )}

      {frameId === 'frame-dragon-noir' && (
        <svg
          viewBox="0 0 220 72"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[108%] ${topCrestHeight} z-20 overflow-visible anim-float-slow`}
          aria-hidden="true"
        >
          <path d="M30 46 Q34 12 72 16 Q104 18 118 32 Q132 12 166 20 Q158 34 142 36 Q152 44 134 46 Q104 42 78 36 Q52 38 38 46 Z" fill="#27272a" stroke="#e4e4e7" strokeWidth="1.8" />
          <path d="M148 16 L160 6 L154 20 M162 20 L176 14 L164 26" stroke="#f4f4f5" strokeWidth="2" strokeLinecap="round" />
          <circle cx="152" cy="26" r="2.2" fill="#f4f4f5" className="anim-pulse-glow" />
        </svg>
      )}

      {frameId === 'frame-never-let-go' && (
        <svg
          viewBox="0 0 220 68"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-[106%] ${topCrestHeight} z-20 overflow-visible anim-pulse-glow`}
          aria-hidden="true"
        >
          <path d="M90 28 Q100 18 110 34 Q120 18 130 28 L124 44 L96 44 Z" fill="#18181b" stroke="#e4e4e7" strokeWidth="1.8" />
          <path d="M110 30 Q104 24 100 30 Q100 36 110 42 Q120 36 120 30 Q116 24 110 30 Z" fill="#3f3f46" stroke="#f4f4f5" strokeWidth="1.4" />
        </svg>
      )}

      {/* Profile Effects Layer (Animated Over-Card Effects including Shark Maid) */}
      {(effectId === 'effect-shark-maid' || effectId === 'effect-shark-maid-lean') && (
        <SharkMaidCharacter
          mode={effectId === 'effect-shark-maid' ? 'twin' : 'lean'}
          uid={uid}
          compact={compact}
        />
      )}

      {effectId === 'effect-sakura-storm' && (
        <svg
          viewBox="0 0 220 260"
          className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-hidden rounded-xl"
          aria-hidden="true"
        >
          {[
            { x: 35, y: 24, r: 22 },
            { x: 96, y: 58, r: -18 },
            { x: 165, y: 36, r: 30 },
            { x: 58, y: 132, r: 12 },
            { x: 148, y: 144, r: -28 },
            { x: 188, y: 204, r: 18 },
          ].map((p, idx) => (
            <ellipse
              key={idx}
              cx={p.x}
              cy={p.y}
              rx="6"
              ry="3"
              transform={`rotate(${p.r} ${p.x} ${p.y})`}
              fill={idx % 2 === 0 ? '#f472b6' : '#fbcfe8'}
              opacity="0.85"
              className="anim-petal-fall"
            />
          ))}
        </svg>
      )}

      {effectId === 'effect-blood-moon-bats' && (
        <svg
          viewBox="0 0 220 260"
          className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
          aria-hidden="true"
        >
          <path d="M28 52 Q36 44 42 52 Q48 44 56 52 Q48 56 42 58 Q36 56 28 52 Z" fill="#ef4444" className="anim-float" />
          <path d="M148 34 Q158 24 166 34 Q174 24 184 34 Q174 38 166 42 Q158 38 148 34 Z" fill="#dc2626" className="anim-float-slow" />
          <path d="M122 184 Q130 176 136 184 Q142 176 150 184 Q142 188 136 190 Q130 188 122 184 Z" fill="#b91c1c" className="anim-float" />
          <circle cx="72" cy="112" r="2.2" fill="#fca5a5" className="anim-twinkle" />
          <circle cx="172" cy="142" r="2.5" fill="#ef4444" className="anim-twinkle" />
        </svg>
      )}

      {effectId === 'effect-starlight-cascade' && (
        <svg
          viewBox="0 0 220 260"
          className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-hidden rounded-xl"
          aria-hidden="true"
        >
          <path d="M28 32 L78 64" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" className="anim-drift-x" />
          <path d="M132 22 L192 58" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" className="anim-drift-x" />
          <path d="M168 36 L171 42 L177 45 L171 48 L168 54 L165 48 L159 45 L165 42 Z" fill="#bae6fd" className="anim-twinkle" />
          <path d="M44 188 L46 193 L51 195 L46 197 L44 202 L42 197 L37 195 L42 193 Z" fill="#fde047" className="anim-twinkle" />
          <circle cx="152" cy="198" r="2.5" fill="#38bdf8" className="anim-twinkle" />
        </svg>
      )}

      {effectId === 'effect-cyber-glitch' && (
        <div className="pointer-events-none absolute inset-0 z-30 rounded-xl overflow-hidden" aria-hidden="true">
          <div className="absolute inset-x-0 top-0 h-full bg-gradient-to-b from-cyan-400/15 via-transparent to-fuchsia-500/15 anim-pulse-glow" />
          <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400 anim-flicker" />
          <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-fuchsia-400 anim-flicker" />
        </div>
      )}
    </div>
  );
};
