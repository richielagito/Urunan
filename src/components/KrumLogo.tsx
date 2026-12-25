interface KrumLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export default function KrumLogo({ size = 30, showWordmark = true }: KrumLogoProps) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="28" height="28" rx="10" fill="#E85D3F" />
        <circle cx="13.5" cy="17" r="6.5" fill="#FFFFFF" />
        <circle cx="22" cy="11" r="2.5" fill="#FFFFFF" />
        <circle cx="22.5" cy="19" r="1.7" fill="#FFD9CF" />
      </svg>
      {showWordmark && (
        <span
          className="font-extrabold tracking-tight leading-none"
          style={{ fontSize: Math.round(size * 0.72), color: "var(--krum-ink)" }}
        >
          krum
        </span>
      )}
    </span>
  );
}
