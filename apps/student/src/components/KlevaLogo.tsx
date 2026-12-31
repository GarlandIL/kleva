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
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} translate="no">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="32" height="32" rx="7" fill="#064E3B" />
        <path d="M10 8.5H14.2V27.5H10V8.5Z" fill="#FAF9F5" />
        <path
          d="M15.2 18.2L18.4 15.8L26.5 27.5H21.4L15.2 18.2Z"
          fill="#FAF9F5"
        />
        <path
          d="M14.2 17.6L21.9 8.5H26.6L17.2 19.3L14.2 17.6Z"
          fill="#F59E0B"
        />
      </svg>

      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
          Kleva
        </span>
      )}
    </div>
  );
}
