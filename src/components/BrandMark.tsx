import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2"
      width="28"
      height="28"
      rx="8"
      className="fill-teal-600 dark:fill-teal-500"
    />
    <path
      d="M10.5 11.5H21.5M10.5 16H18.5M10.5 20.5H15"
      stroke="white"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="21.5" cy="20.5" r="2" fill="white" />
  </svg>
);
