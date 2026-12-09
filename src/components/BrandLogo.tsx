import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md' }) => {
  const iconBox = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const svgDim = size === 'sm' ? 20 : 22;
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="flex items-center gap-2.5 group select-none">
      <div
        className={`relative flex ${iconBox} items-center justify-center rounded-xl bg-gradient-to-br from-[#10B981] via-[#5D5FEF] to-[#7C3AED] shadow-lg shadow-[#5D5FEF]/30 transition-transform group-hover:scale-105`}
      >
        <svg
          width={svgDim}
          height={svgDim}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L19.8 7V17L12 21.5L4.2 17V7L12 2.5Z"
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="1.4"
          />
          <path
            d="M14.5 7.5H10.2C8.9 7.5 8 8.3 8 9.4C8 10.5 8.8 11.2 10.2 11.5L13.8 12.2C15.2 12.5 16 13.2 16 14.4C16 15.6 15 16.5 13.6 16.5H9.2"
            stroke="white"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 5.5V7.5M12 16.5V18.5"
            stroke="#A7F3D0"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span
        className={`font-display ${textClass} font-extrabold tracking-tight text-[#04020D] dark:text-white`}
      >
        Switch
        <span className="bg-gradient-to-r from-[#5D5FEF] via-[#8B7BFF] to-[#10B981] bg-clip-text text-transparent">
          Crypto
        </span>
      </span>
    </div>
  );
};
