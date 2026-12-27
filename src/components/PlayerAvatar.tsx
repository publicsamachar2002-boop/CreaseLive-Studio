import { useState } from 'react';
import { getInitials } from '../utils/cricketMath';

interface PlayerAvatarProps {
  name: string;
  photoUrl?: string;
  primaryColor: string;
  secondaryColor?: string;
  sizeClass?: string;
  showPhoto?: boolean;
  className?: string;
}

export function PlayerAvatar({
  name,
  photoUrl,
  primaryColor,
  secondaryColor = '#38bdf8',
  sizeClass = 'w-20 h-20',
  showPhoto = true,
  className = '',
}: PlayerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const canShowPhoto = Boolean(showPhoto && photoUrl && !imgFailed);
  const initials = getInitials(name);

  if (canShowPhoto) {
    return (
      <div className={`relative overflow-hidden shrink-0 ${sizeClass} ${className}`}>
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-end justify-center ${sizeClass} ${className}`}
      style={{
        background: `linear-gradient(155deg, ${primaryColor} 0%, #0f172a 100%)`,
      }}
      aria-label={name}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`jersey-${initials}-${primaryColor.replace('#', '')}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={secondaryColor} />
            <stop offset="100%" stopColor={primaryColor} />
          </linearGradient>
        </defs>
        {/* Subtle radial glow */}
        <circle cx="50" cy="36" r="34" fill={secondaryColor} opacity="0.18" />
        {/* Head */}
        <circle cx="50" cy="34" r="18" fill="#e2e8f0" opacity="0.92" />
        {/* Shoulders / Jersey */}
        <path
          d="M 14 100 C 16 68 32 58 50 58 C 68 58 84 68 86 100 Z"
          fill={`url(#jersey-${initials}-${primaryColor.replace('#', '')})`}
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2"
        />
        {/* Collar V */}
        <path d="M 41 59 L 50 71 L 59 59" fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.7" />
        {/* Jersey initials */}
        <text
          x="50"
          y="89"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="16"
          fontWeight="800"
          fontFamily="Barlow Condensed, sans-serif"
          letterSpacing="1"
        >
          {initials}
        </text>
      </svg>
    </div>
  );
}
