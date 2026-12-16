import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'sm' }) => {
  const boxClass = size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const svgClass = size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div
      className={`${boxClass} bg-[#323654] flex items-center justify-center shrink-0 shadow-[0_6px_16px_-6px_rgba(50,54,84,0.5)]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClass}
      >
        {/* Geometric architectural ledger bars + upward balance crest */}
        <rect x="5" y="15" width="4" height="8" rx="1.5" fill="#BDC3DC" />
        <rect x="12" y="10" width="4" height="13" rx="1.5" fill="#E6EAF5" />
        <rect x="19" y="5" width="4" height="18" rx="1.5" fill="#FFFFFF" />
        <path
          d="M5.5 11.5L12 7L16.5 9.5L22.5 4.5"
          stroke="#93C5FD"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
