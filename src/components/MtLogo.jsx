import React from 'react';

export default function MtLogo({ size = 56, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Medhavi Tutorial Logo"
    >
      {/* Outer ring */}
      <circle cx="60" cy="60" r="57" fill="#FFFFFF" stroke="#0B1E3D" strokeWidth="3.5" />
      <circle cx="60" cy="60" r="52.5" stroke="#F26522" strokeWidth="1.5" />

      {/* Rising sun rays */}
      <path
        d="M60 15V22M47 18L50 24M73 18L70 24M38 25L44 29M82 25L76 29"
        stroke="#F26522"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M51 31A9 9 0 0 1 69 31H51Z" fill="#F26522" />

      {/* Open book above MT */}
      <path
        d="M36 37C44 33 53 34 60 39C67 34 76 33 84 37V41C76 37 67 38 60 43C53 38 44 37 36 41V37Z"
        fill="#0B1E3D"
      />
      <path
        d="M40 32C47 29 54 30 60 35C66 30 73 29 80 32"
        stroke="#0B1E3D"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Bold M (Navy) and T (Saffron) */}
      <text
        x="23"
        y="74"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontSize="40"
        fill="#0B1E3D"
        letterSpacing="-2"
      >
        M
      </text>
      <text
        x="63"
        y="74"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontSize="40"
        fill="#F26522"
      >
        T
      </text>

      {/* Swoosh arc across MT */}
      <path
        d="M38 78C50 61 72 53 94 56C75 58 55 67 43 81Z"
        fill="url(#mtSwoosh)"
      />

      {/* Institute Name */}
      <text
        x="60"
        y="89"
        textAnchor="middle"
        fontFamily="Outfit, sans-serif"
        fontWeight="800"
        fontSize="9.2"
        fill="#0B1E3D"
        letterSpacing="0.5"
      >
        MEDHAVI TUTORIAL
      </text>

      {/* Bottom tagline band */}
      <path d="M22 97C40 107 80 107 98 97L93 105C75 113 45 113 27 105Z" fill="#0B1E3D" />
      <text
        x="60"
        y="104.5"
        textAnchor="middle"
        fontFamily="Noto Sans Devanagari, sans-serif"
        fontWeight="700"
        fontSize="7"
        fill="#FDB813"
      >
        ★ ज्ञान से सफलता तक ★
      </text>

      <defs>
        <linearGradient id="mtSwoosh" x1="38" y1="81" x2="94" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F26522" />
          <stop offset="55%" stopColor="#0B1E3D" />
          <stop offset="100%" stopColor="#0B1E3D" />
        </linearGradient>
      </defs>
    </svg>
  );
}
