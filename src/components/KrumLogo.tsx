import type { CSSProperties } from "react";

interface KrumMarkProps {
  size?: number;
  className?: string;
}

export function KrumMark({ size = 20, className = "" }: KrumMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`shrink-0 inline-block ${className}`.trim()}
    >
      <rect x="2" y="2" width="28" height="28" rx="10" fill="#E85D3F" />
      <circle cx="13.5" cy="17" r="6.5" fill="#FFFFFF" />
      <circle cx="22" cy="11" r="2.5" fill="#FFFFFF" />
      <circle cx="22.5" cy="19" r="1.7" fill="#FFD9CF" />
    </svg>
  );
}

interface KrumWordmarkProps {
  withMark?: boolean;
  markSize?: number;
  className?: string;
  style?: CSSProperties;
}

export function KrumWordmark({
  withMark = false,
  markSize = 16,
  className = "",
  style,
}: KrumWordmarkProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 align-baseline font-extrabold tracking-[-0.03em] leading-none lowercase ${className}`.trim()}
      style={style}
    >
      {withMark && <KrumMark size={markSize} />}
      <span>krum</span>
    </span>
  );
}

interface KrumLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export default function KrumLogo({ size = 30, showWordmark = true }: KrumLogoProps) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <KrumMark size={size} />
      {showWordmark && (
        <KrumWordmark
          style={{ fontSize: Math.round(size * 0.72), color: "var(--krum-ink)" }}
        />
      )}
    </span>
  );
}
