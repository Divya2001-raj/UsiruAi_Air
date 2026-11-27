import React from 'react';

interface UsiruLogoBadgeProps {
  size?: number;
}

/**
 * Swirling autumn leaves, acorns, and wind-gusts emblem rendered inside a
 * rounded badge styled dynamically with the active Usiru theme CSS variables.
 */
export const UsiruLogoBadge: React.FC<UsiruLogoBadgeProps> = ({ size = 36 }) => {
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: 'var(--accent-soft)',
        borderColor: 'var(--accent)',
        color: 'var(--accent)',
      }}
      className="relative shrink-0 overflow-hidden rounded-xl border shadow-sm flex items-center justify-center p-1 transition-colors"
      aria-label="Usiru AI swirling leaves, acorns, and wind gusts emblem"
      role="img"
    >
      <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
        {/* Swirling wind gusts dynamically using currentColor (active theme accent) */}
        <path
          d="M5 29 C14 27, 22 18, 34 16 C39 15, 43 18, 41 22 C39.5 25, 35 25, 34 22.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M7 36 C16 35, 25 29, 36 29 C40.5 29, 43 32, 40.5 35 C39 36.8, 36 36.2, 35.5 34.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M9 17 C16 14, 24 10, 32 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.5"
        />

        {/* Primary swirling maple/autumn leaf */}
        <path
          d="M15 26 C14 19, 19 13, 25 11 C25 17, 22 23, 15 26 Z"
          fill="currentColor"
        />
        <path
          d="M15 26 L23.5 13"
          stroke="var(--bg-card)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Secondary drifting leaf */}
        <path
          d="M27 33 C28 28, 32 24, 37 23 C36 28, 32 32, 27 33 Z"
          fill="var(--tl-safe)"
          opacity="0.92"
        />

        {/* Acorn cap & nut tucked in the wind swirl */}
        <g transform="translate(10 29) rotate(-22)">
          <path d="M1 3 C1 0.5, 9 0.5, 9 3 Z" fill="var(--text-primary)" opacity="0.85" />
          <path d="M2 3 L8 3 C8 7.5, 6.2 9.5, 5 10 C3.8 9.5, 2 7.5, 2 3 Z" fill="currentColor" opacity="0.9" />
          <path d="M5 0.5 L5.5 -1" stroke="var(--text-primary)" strokeWidth="1.2" strokeLinecap="round" />
        </g>

        {/* Floating seed/leaf speck */}
        <circle cx="35" cy="11" r="1.8" fill="currentColor" opacity="0.78" />
      </svg>
    </div>
  );
};
