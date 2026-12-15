import React from 'react';
import { COLORS, jakarta } from '../brand/theme';

export const BrandWatermark: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 112,
        right: 48,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: compact ? '8px 14px' : '10px 18px',
        borderRadius: 999,
        background: 'rgba(14, 11, 9, 0.86)',
        border: `1.5px solid rgba(232, 184, 75, 0.45)`,
        zIndex: 50,
      }}
    >
      {/* Circular gold-emerald emblem */}
      <svg width={32} height={32} viewBox="0 0 36 36" fill="none">
        <circle cx="18" cy="18" r="16" fill="#0B3A2C" stroke="#E8B84B" strokeWidth="2.2" />
        <path
          d="M11 23L18 11L25 23H11Z"
          stroke="#F9E4A2"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="19.5" r="2.2" fill="#E8B84B" />
      </svg>
      <div
        style={{
          fontFamily: jakarta.fontFamily,
          fontSize: 18,
          fontWeight: 800,
          letterSpacing: '0.06em',
          color: COLORS.goldLight,
          textTransform: 'uppercase',
        }}
      >
        UMKM<span style={{ color: '#5EEAD4' }}>menujuDigital</span>
      </div>
    </div>
  );
};
