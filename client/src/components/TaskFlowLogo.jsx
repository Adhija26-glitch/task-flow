export default function TaskFlowLogo({ compact = false }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="24"
          height="24"
          rx="6"
          stroke="#18181B"
          strokeWidth="1.6"
          fill="#FFFFFF"
        />
        <circle cx="9" cy="9" r="2.2" fill="#0F766E" />
        <circle cx="19" cy="19" r="2.2" fill="#18181B" />
        <path
          d="M11 9H15.5C17.433 9 19 10.567 19 12.5V16.8"
          stroke="#0F766E"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span
          style={{
            fontWeight: 700,
            fontSize: '16px',
            letterSpacing: '-0.02em',
            color: '#18181B',
          }}
        >
          TaskFlow
        </span>
      )}
    </span>
  );
}