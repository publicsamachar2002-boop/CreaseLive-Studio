import type { StadiumTheme } from '../types/cricket';
import { findBackgroundPreset } from '../data/backgrounds';

interface StadiumBackdropProps {
  theme: StadiumTheme;
  bgPresetId?: string;
  animationsEnabled?: boolean;
  customBgUrl?: string;
}

const SPARKS = Array.from({ length: 22 }).map((_, i) => ({
  left: `${(i * 47 + 9) % 96}%`,
  top: `${(i * 31 + 14) % 86}%`,
  size: (i % 4) * 3 + 4,
  delay: `${(i * 0.43).toFixed(2)}s`,
  duration: `${4.5 + (i % 5) * 0.9}s`,
  color: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#38bdf8' : '#f472b6',
}));

const CONFETTI = Array.from({ length: 28 }).map((_, i) => ({
  left: `${(i * 37 + 5) % 96}%`,
  top: `${(i * 23 + 8) % 84}%`,
  w: (i % 3) * 4 + 7,
  h: (i % 2) * 4 + 5,
  delay: `${(i * 0.28).toFixed(2)}s`,
  duration: `${3.8 + (i % 5) * 0.8}s`,
  color: ['#facc15', '#38bdf8', '#f43f5e', '#4ade80', '#e879f9', '#fb923c'][i % 6],
}));

const STARS = Array.from({ length: 34 }).map((_, i) => ({
  left: `${(i * 53 + 7) % 98}%`,
  top: `${(i * 29 + 5) % 72}%`,
  size: (i % 3) + 2,
  delay: `${(i * 0.35).toFixed(2)}s`,
}));

export function StadiumBackdrop({
  theme,
  bgPresetId,
  animationsEnabled = true,
  customBgUrl,
}: StadiumBackdropProps) {
  const fallbackId =
    theme === 'night'
      ? 'stad-night'
      : theme === 'sunset'
      ? 'stad-sunset'
      : theme === 'royal'
      ? 'stad-royal'
      : 'stad-daylight';

  const preset = findBackgroundPreset(bgPresetId || fallbackId);

  if (customBgUrl) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-slate-950">
        <img
          src={customBgUrl}
          alt="Stadium background"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover ${animationsEnabled ? 'animate-bg-drift' : ''}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/45" />
      </div>
    );
  }

  // FULL CRICKET STADIUM SVG THEME (12 distinct stadium palettes)
  if (preset.stadiumPalette) {
    const cfg = preset.stadiumPalette;
    return (
      <div className="absolute inset-0 overflow-hidden select-none">
        <svg
          viewBox="0 0 1280 720"
          preserveAspectRatio="xMidYMid slice"
          className={`w-full h-full block ${animationsEnabled && preset.animated ? 'animate-bg-drift' : ''}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`sky-${preset.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cfg.skyTop} />
              <stop offset="100%" stopColor={cfg.skyBottom} />
            </linearGradient>
            <radialGradient id={`field-glow-${preset.id}`} cx="50%" cy="62%" r="52%">
              <stop offset="0%" stopColor={cfg.grassLight} />
              <stop offset="78%" stopColor={cfg.grassDark} />
              <stop offset="100%" stopColor="#0f240c" />
            </radialGradient>
            <radialGradient id={`flood-l-${preset.id}`} cx="14%" cy="18%" r="44%">
              <stop offset="0%" stopColor={cfg.floodlight} />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            <radialGradient id={`flood-r-${preset.id}`} cx="86%" cy="18%" r="44%">
              <stop offset="0%" stopColor={cfg.floodlight} />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            <clipPath id={`field-clip-${preset.id}`}>
              <ellipse cx="640" cy="495" rx="790" ry="270" />
            </clipPath>
            <linearGradient id={`pitch-grad-${preset.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e5cfa5" />
              <stop offset="50%" stopColor={cfg.pitchColor} />
              <stop offset="100%" stopColor="#c4a673" />
            </linearGradient>
          </defs>

          <rect width="1280" height="360" fill={`url(#sky-${preset.id})`} />
          <path d="M -60 250 Q 640 155 1340 250 L 1340 390 L -60 390 Z" fill={cfg.tier2} />
          <path d="M -60 280 Q 640 198 1340 280 L 1340 420 L -60 420 Z" fill={cfg.tier1} />

          <g stroke="rgba(255,255,255,0.14)" strokeWidth="2">
            {Array.from({ length: 18 }).map((_, i) => {
              const x = 40 + i * 74;
              return <line key={i} x1={x} y1={212} x2={x + (x - 640) * 0.08} y2={265} />;
            })}
          </g>

          <g opacity="0.28" fill={cfg.crowdAccent}>
            {Array.from({ length: 90 }).map((_, i) => {
              const x = (i * 149) % 1280;
              const y = 262 + ((i * 37) % 68);
              const r = (i % 3) + 1.2;
              return <circle key={i} cx={x} cy={y} r={r} />;
            })}
          </g>

          <path d="M -40 338 Q 640 264 1320 338 L 1320 360 Q 640 286 -40 360 Z" fill="#0f172a" />
          <path d="M -40 340 Q 640 266 1320 340" fill="none" stroke="#f59e0b" strokeWidth="3.5" opacity="0.88" />
          <path d="M -40 352 Q 640 278 1320 352" fill="none" stroke={preset.accentColor} strokeWidth="2.5" opacity="0.78" />

          <ellipse cx="640" cy="495" rx="790" ry="270" fill={`url(#field-glow-${preset.id})`} />
          <g clipPath={`url(#field-clip-${preset.id})`} opacity="0.24">
            {Array.from({ length: 16 }).map((_, i) => (
              <rect key={i} x={i * 95 - 120} y={220} width={48} height={520} fill="#ffffff" transform="skewX(-8)" />
            ))}
          </g>

          <ellipse cx="640" cy="495" rx="615" ry="188" fill="none" stroke={cfg.boundaryRing} strokeWidth="4" opacity="0.88" />
          <ellipse cx="640" cy="472" rx="275" ry="92" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="10 10" opacity="0.75" />

          <polygon points="602,382 678,382 706,568 574,568" fill={`url(#pitch-grad-${preset.id})`} />
          <g stroke="#ffffff" strokeWidth="2.2" opacity="0.92">
            <line x1="596" y1="398" x2="684" y2="398" />
            <line x1="566" y1="538" x2="714" y2="538" />
          </g>

          {/* Stumps */}
          <g fill="#f8fafc" stroke="#0f172a" strokeWidth="0.6">
            <rect x="633" y="370" width="2.5" height="16" rx="1" />
            <rect x="639" y="370" width="2.5" height="16" rx="1" />
            <rect x="645" y="370" width="2.5" height="16" rx="1" />
            <rect x="631" y="540" width="3.2" height="24" rx="1" />
            <rect x="639" y="540" width="3.2" height="24" rx="1" />
            <rect x="647" y="540" width="3.2" height="24" rx="1" />
          </g>

          {/* Floodlight towers */}
          <g opacity="0.9">
            <rect x="148" y="138" width="8" height="118" fill="#334155" />
            <rect x="122" y="118" width="60" height="26" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
            <g fill="#fef9c3">
              {[130, 142, 154, 166].map((lx) => (
                <rect key={`l1-${lx}`} x={lx} y="124" width="7" height="5" rx="1" />
              ))}
              {[130, 142, 154, 166].map((lx) => (
                <rect key={`l2-${lx}`} x={lx} y="132" width="7" height="5" rx="1" />
              ))}
            </g>
            <rect x="1124" y="138" width="8" height="118" fill="#334155" />
            <rect x="1098" y="118" width="60" height="26" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
            <g fill="#fef9c3">
              {[1106, 1118, 1130, 1142].map((lx) => (
                <rect key={`r1-${lx}`} x={lx} y="124" width="7" height="5" rx="1" />
              ))}
              {[1106, 1118, 1130, 1142].map((lx) => (
                <rect key={`r2-${lx}`} x={lx} y="132" width="7" height="5" rx="1" />
              ))}
            </g>
          </g>

          <rect width="1280" height="720" fill={`url(#flood-l-${preset.id})`} />
          <rect width="1280" height="720" fill={`url(#flood-r-${preset.id})`} />
        </svg>

        {/* Animated swaying stadium floodlight beams */}
        {animationsEnabled && (
          <>
            <div
              className="pointer-events-none absolute -top-10 left-[8%] w-[260px] h-[110%] animate-beam-left"
              style={{
                background: `linear-gradient(180deg, ${cfg.floodlight}, transparent 85%)`,
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />
            <div
              className="pointer-events-none absolute -top-10 right-[8%] w-[260px] h-[110%] animate-beam-right"
              style={{
                background: `linear-gradient(180deg, ${cfg.floodlight}, transparent 85%)`,
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />
          </>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />
      </div>
    );
  }

  // MODERN STYLED / NEON / ROYAL / OCEAN / PRO STUDIO / ANIMATED FX BACKGROUNDS (52 themes)
  return (
    <div
      className={`absolute inset-0 overflow-hidden select-none ${
        animationsEnabled && preset.animated ? 'animate-gradient-flow' : ''
      }`}
      style={{ background: preset.swatch }}
    >
      {/* Drifting soft aurora light blobs for cinematic TV broadcast depth */}
      <div
        className={`pointer-events-none absolute -top-28 -left-28 w-[58%] h-[58%] rounded-full blur-[90px] ${
          animationsEnabled ? 'animate-aurora-a' : 'opacity-35'
        }`}
        style={{ background: preset.accentColor }}
      />
      <div
        className={`pointer-events-none absolute -bottom-28 -right-24 w-[52%] h-[52%] rounded-full blur-[100px] ${
          animationsEnabled ? 'animate-aurora-b' : 'opacity-30'
        }`}
        style={{ background: preset.accentColor }}
      />

      {/* Subtle cricket pitch & boundary line watermark so it always looks sports-native */}
      <svg
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.14]"
        aria-hidden="true"
      >
        <ellipse cx="640" cy="495" rx="560" ry="185" fill="none" stroke="#ffffff" strokeWidth="4" />
        <ellipse cx="640" cy="480" rx="250" ry="88" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="12 10" />
        <polygon points="608,402 672,402 694,562 586,562" fill="rgba(255,255,255,0.22)" />
      </svg>

      {/* Scrolling perspective grid overlay */}
      {preset.overlayType === 'grid' && (
        <div
          className={`pointer-events-none absolute inset-0 opacity-20 ${
            animationsEnabled ? 'animate-grid-scroll' : ''
          }`}
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.32) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      )}

      {/* Animated sweeping spotlights */}
      {(preset.overlayType === 'beams' || preset.overlayType === 'waves') && (
        <>
          <div
            className={`pointer-events-none absolute -top-14 left-[4%] w-[340px] h-[125%] ${
              animationsEnabled ? 'animate-beam-left' : 'opacity-25'
            }`}
            style={{
              background: `linear-gradient(180deg, ${preset.accentColor}70, transparent 85%)`,
              clipPath: 'polygon(34% 0%, 66% 0%, 100% 100%, 0% 100%)',
            }}
          />
          <div
            className={`pointer-events-none absolute -top-14 right-[4%] w-[340px] h-[125%] ${
              animationsEnabled ? 'animate-beam-right' : 'opacity-25'
            }`}
            style={{
              background: `linear-gradient(180deg, ${preset.accentColor}70, transparent 85%)`,
              clipPath: 'polygon(34% 0%, 66% 0%, 100% 100%, 0% 100%)',
            }}
          />
        </>
      )}

      {/* Floating Sparks / Soft Bokeh Orbs */}
      {preset.overlayType === 'sparks' && (
        <div className="pointer-events-none absolute inset-0">
          {SPARKS.map((s, idx) => (
            <span
              key={idx}
              className={`absolute rounded-full ${animationsEnabled ? 'animate-particle-float' : 'opacity-45'}`}
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size + 4}px`,
                height: `${s.size + 4}px`,
                backgroundColor: s.color,
                filter: idx % 2 === 0 ? 'blur(1px)' : 'none',
                boxShadow: `0 0 18px ${s.color}`,
                animationDelay: s.delay,
                animationDuration: s.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Championship Confetti */}
      {preset.overlayType === 'confetti' && (
        <div className="pointer-events-none absolute inset-0">
          {CONFETTI.map((c, idx) => (
            <span
              key={idx}
              className={`absolute rounded-[2px] ${animationsEnabled ? 'animate-particle-float' : 'opacity-55'}`}
              style={{
                left: c.left,
                top: c.top,
                width: `${c.w}px`,
                height: `${c.h}px`,
                backgroundColor: c.color,
                boxShadow: `0 0 10px ${c.color}88`,
                transform: `rotate(${idx * 27}deg)`,
                animationDelay: c.delay,
                animationDuration: c.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Twinkling Starfield */}
      {preset.overlayType === 'stars' && (
        <div className="pointer-events-none absolute inset-0">
          {STARS.map((st, idx) => (
            <span
              key={idx}
              className={`absolute rounded-full bg-white ${animationsEnabled ? 'animate-sub-pulse' : 'opacity-60'}`}
              style={{
                left: st.left,
                top: st.top,
                width: `${st.size + 1}px`,
                height: `${st.size + 1}px`,
                boxShadow: `0 0 12px ${preset.accentColor}`,
                animationDelay: st.delay,
              }}
            />
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/52 via-black/8 to-black/26" />
    </div>
  );
}
