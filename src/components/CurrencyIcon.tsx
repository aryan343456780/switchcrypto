import React from 'react';

interface CurrencyIconProps {
  symbol: string;
  color?: string;
  flag?: string;
  size?: number;
}

export const CurrencyIcon: React.FC<CurrencyIconProps> = ({
  symbol,
  color = '#5D5FEF',
  flag,
  size = 28,
}) => {
  if (flag) {
    return (
      <span
        style={{ width: size, height: size, fontSize: Math.round(size * 0.62) }}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-black/5 dark:bg-white/10 leading-none select-none"
      >
        {flag}
      </span>
    );
  }

  const s = symbol.toUpperCase();

  const renderGlyph = () => {
    switch (s) {
      case 'BTC':
        return (
          <path
            d="M14.9 10.7c.2-1.4-.9-2.2-2.4-2.7l.5-2-1.2-.3-.5 1.9-1-.2.5-1.9-1.2-.3-.5 2-1.9-.5-.3 1.3s.9.2.9.2c.5.1.6.4.6.7l-.6 2.4-.9 3.6c-.1.2-.2.4-.6.3 0 0-.9-.2-.9-.2l-.6 1.4 1.8.4.9.2-.5 2 1.2.3.5-2 1 .2-.5 2 1.2.3.5-2c2 .4 3.6.2 4.2-1.6.5-1.5 0-2.4-1.1-2.9.8-.2 1.4-.7 1.6-1.8zm-2.8 3.9c-.4 1.5-2.9.7-3.7.5l.7-2.7c.8.2 3.4.6 3 2.2zm.4-3.9c-.3 1.4-2.4.7-3.1.5l.6-2.4c.7.2 2.9.5 2.5 1.9z"
            fill="#fff"
          />
        );
      case 'ETH':
        return (
          <g fill="#fff">
            <path d="M12 4.5l-.1.4v10l.1.1 4.6-2.7L12 4.5z" fillOpacity="0.85" />
            <path d="M12 4.5L7.4 12.3 12 15V4.5z" />
            <path d="M12 16l-.1.1v3.5l.1.2 4.6-6.5L12 16z" fillOpacity="0.85" />
            <path d="M12 19.8V16l-4.6-2.7L12 19.8z" />
          </g>
        );
      case 'USDT':
        return (
          <path
            d="M13.2 10.6V9.2h3.4V7H7.4v2.2h3.4v1.4c-2.8.1-4.9.7-4.9 1.4s2.1 1.3 4.9 1.4v4.9h2.4v-4.9c2.8-.1 4.9-.7 4.9-1.4s-2.1-1.3-4.9-1.4zm-1.2 2.4c-2.3 0-4.1-.4-4.1-.9s1.8-.9 4.1-.9 4.1.4 4.1.9-1.8.9-4.1.9z"
            fill="#fff"
          />
        );
      case 'SOL':
        return (
          <g fill="#04020D">
            <path d="M7.5 15.6c.1-.1.3-.2.5-.2h9.2c.3 0 .4.4.2.6l-1.5 1.5c-.1.1-.3.2-.5.2H6.2c-.3 0-.4-.4-.2-.6l1.5-1.5z" />
            <path d="M7.5 6.3c.1-.1.3-.2.5-.2h9.2c.3 0 .4.4.2.6L15.9 8.2c-.1.1-.3.2-.5.2H6.2c-.3 0-.4-.4-.2-.6l1.5-1.5z" />
            <path d="M15.9 10.9c-.1-.1-.3-.2-.5-.2H6.2c-.3 0-.4.4-.2.6l1.5 1.5c.1.1.3.2.5.2h9.2c.3 0 .4-.4.2-.6l-1.5-1.5z" />
          </g>
        );
      default:
        return (
          <text
            x="12"
            y="15.5"
            textAnchor="middle"
            fill="#fff"
            fontSize={s.length > 3 ? '7.2' : '8.5'}
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, Inter, sans-serif"
          >
            {s.slice(0, 4)}
          </text>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="shrink-0 rounded-full shadow-sm"
      aria-label={symbol}
    >
      <circle cx="12" cy="12" r="12" fill={color} />
      {renderGlyph()}
    </svg>
  );
};
