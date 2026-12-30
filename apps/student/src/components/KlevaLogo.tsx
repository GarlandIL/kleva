import { useId } from "react";

interface KlevaLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function KlevaLogo({
  size = 34,
  showWordmark = true,
  className = "",
}: KlevaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `kleva-bg-${uid}`;
  const sparkId = `kleva-spark-${uid}`;

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-xs"
      >
        <defs>
          <linearGradient
            id={bgId}
            x1="4"
            y1="2"
            x2="32"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#064E3B" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
          <linearGradient
            id={sparkId}
            x1="15"
            y1="18"
            x2="27"
            y2="8"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="34" height="34" rx="9" fill={`url(#${bgId})`} />
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="8.5"
          stroke="#FFFFFF"
          strokeOpacity="0.14"
        />
        <path
          d="M9.5 10.2L11.2 8.5H14V27.5H11.2L9.5 25.8V10.2Z"
          fill="#F8FAFC"
        />
        <path
          d="M15.2 18.1L18.4 15.6L26.8 27.5H21.7L15.2 18.1Z"
          fill="#F8FAFC"
        />
        <path
          d="M14.2 17.3L22.0 8.5H26.9L17.4 19.2L14.2 17.3Z"
          fill={`url(#${sparkId})`}
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Kleva
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-800/80">
            UTME Coach
          </span>
        </div>
      )}
    </div>
  );
}
