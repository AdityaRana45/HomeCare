function WavingBuddy({ className = '', inline = false, size = 52, tool = 'wrench' }) {
  const height = Math.round((size * 56) / 76);

  return (
    <span
      className={`waving-buddy ${inline ? 'waving-buddy--inline' : ''} ${className}`.trim()}
      aria-hidden="true"
    >
      <svg viewBox="0 0 76 56" width={size} height={height} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Right Hand Raised & Waving "Hi!" */}
        <g className="buddy-arm">
          <path
            d="M52 39 C58 35, 62 28, 63 18"
            stroke="#fed7aa"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          {/* Open Waving Hand Palm & Fingers */}
          <circle cx="63" cy="17" r="3.1" fill="#fed7aa" />
          <path
            d="M61 15 L59.6 11 M63 14.2 L63 10.2 M65 15 L66.4 11.4"
            stroke="#fed7aa"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Technician Shirt Shoulders */}
        <path
          d="M23 52 C23 41, 29 36, 39 36 C49 36, 55 41, 55 52 Z"
          fill="#10b981"
        />
        {/* White Collar Detail */}
        <path d="M34 36 L39 42 L44 36" fill="#ffffff" opacity="0.92" />

        {tool === 'hammer' ? (
          /* Left Arm Out at Side/Chest Holding Unmistakable Hammer Tool */
          <g>
            <path
              d="M25 40 C19 44, 18 49, 22 48"
              stroke="#fed7aa"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <g transform="rotate(-30 16 36)">
              <rect x="13.5" y="25.5" width="5.2" height="22" rx="2.6" fill="#1e293b" />
              <rect x="14.5" y="26.5" width="3.2" height="20" rx="1.6" fill="#f97316" />
              <path
                d="M6 21.5 L21.5 21.5 C24.5 21.5, 26.8 23.2, 27.5 26.5 C24.8 25.4, 22.8 25.5, 21 26.8 L6 26.8 Z"
                fill="#e2e8f0"
                stroke="#1e293b"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <rect x="4.8" y="20.5" width="3.2" height="7.3" rx="1.2" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.4" />
            </g>
            <circle cx="21.5" cy="46.5" r="3.2" fill="#fed7aa" stroke="#ea580c" strokeWidth="0.8" />
          </g>
        ) : (
          /* Left Arm Resting Down Holding Silver Wrench (for Navbar) */
          <g>
            <path
              d="M25 40 C20 44, 22 49, 31 47"
              stroke="#fed7aa"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              d="M33 49 L26 37"
              stroke="#cbd5e1"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle cx="25.2" cy="35.8" r="2.8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
            <circle cx="24.6" cy="34.7" r="1.2" fill="#2d3a56" />
            <circle cx="31" cy="47" r="2.7" fill="#fed7aa" />
          </g>
        )}

        {/* Friendly Cartoon Head */}
        <circle cx="39" cy="25" r="12" fill="#fed7aa" />

        {/* Cute Rosy Cheeks */}
        <circle cx="32" cy="27.5" r="2.2" fill="#fb7185" opacity="0.65" />
        <circle cx="46" cy="27.5" r="2.2" fill="#fb7185" opacity="0.65" />

        {/* Eyes & Cheerful Smile */}
        <circle className="buddy-eye" cx="35" cy="24" r="1.7" fill="#1e293b" />
        <circle className="buddy-eye" cx="43" cy="24" r="1.7" fill="#1e293b" />
        <path
          d="M35.5 28.5 Q39 32 42.5 28.5"
          stroke="#1e293b"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />

        {/* Emerald Green HomeCare Service Cap */}
        <path d="M26.5 21 C26.5 12.5, 33 9, 39 9 C45 9, 51.5 12.5, 51.5 21 Z" fill="#059669" />
        {/* Cap Visor */}
        <path
          d="M25.5 20.5 Q39 17.5 53.5 21.5"
          stroke="#34d399"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Small Light Mint Emblem Dot on Cap */}
        <circle cx="39" cy="14.5" r="2.2" fill="#d1fae5" />
      </svg>
    </span>
  );
}

export default WavingBuddy;
