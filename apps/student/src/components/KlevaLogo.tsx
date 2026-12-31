import { useId } from "react";

interface KlevaLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function KlevaLogo({
  size = 32,
  showWordmark = true,
  className = "",
}: KlevaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const maskId = `kleva-cut-${uid}`;

  return (
    <div className={`inline-flex items-center gap-2 ${className}`} translate="no">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="36" height="36" fill="white" />
            <path
              d="M6.5 25.5L22.5 9.5"
              stroke="black"
              strokeWidth="6.4"
              strokeLinecap="butt"
            />
          </mask>
        </defs>

        <g mask={`url(#${maskId})`}>
          <path d="M8.5 8.5L14 6.2V29.5H8.5V8.5Z" fill="#064E3B" />
          <path d="M15.2 19.6L19.4 16L28.2 29.5H21.8L15.2 19.6Z" fill="#064E3B" />
        </g>

        <path
          d="M6.2 23.8L20.8 9.2L18.4 6.8L29.2 4.6L27 15.4L24.6 13L9.8 27.6L6.2 23.8Z"
          fill="#D97706"
        />
      </svg>

      {showWordmark && (
        <span className="font-display text-xl font-extrabold tracking-tight text-[#111827]">
          kleva
        </span>
      )}
    </div>
  );
}
