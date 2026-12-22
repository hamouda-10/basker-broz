import React from 'react';

export function HalfSunLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 73 37"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Filled half disc */}
      <path d="M22.5 34 A14 14 0 0 1 50.5 34 Z" fill="currentColor" />
      {/* Base horizon line */}
      <line x1="12" y1="34" x2="61" y2="34" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {/* 7 short rays with round ends */}
      <line x1="36.5" y1="3" x2="36.5" y2="12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="20.5" y1="7.5" x2="25.2" y2="15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="52.5" y1="7.5" x2="47.8" y2="15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="9.5" y1="18.2" x2="17" y2="22.8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="63.5" y1="18.2" x2="56" y2="22.8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="4" y1="31" x2="11" y2="31" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="69" y1="31" x2="62" y2="31" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function BasketIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Curved handle */}
      <path
        d="M9 12 C9 5, 23 5, 23 12"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Rim line */}
      <line x1="3.5" y1="12.5" x2="28.5" y2="12.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      {/* Filled tapered basket body */}
      <path d="M5.5 13.5 H26.5 L23.5 25.5 H8.5 Z" fill="currentColor" />
      {/* Small accent orange dot */}
      <circle cx="16" cy="19.5" r="2" fill="#d45022" />
    </svg>
  );
}

export function ArrowLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M26 8H3M3 8L9.5 1.5M3 8L9.5 14.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MenuBarsIcon({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 36 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <line
        x1="2"
        y1="5.5"
        x2="34"
        y2="5.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        style={{
          transformOrigin: '18px 5.5px',
          transform: open ? 'translateY(6.5px) rotate(45deg)' : 'none',
          transition: 'transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1)',
        }}
      />
      <line
        x1="2"
        y1="18.5"
        x2="34"
        y2="18.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        style={{
          transformOrigin: '18px 18.5px',
          transform: open ? 'translateY(-6.5px) rotate(-45deg)' : 'none',
          transition: 'transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1)',
        }}
      />
    </svg>
  );
}
