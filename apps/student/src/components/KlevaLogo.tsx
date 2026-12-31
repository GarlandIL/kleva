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
        {/* Left emerald pillar, clipped cleanly above diagonal gap */}
        <polygon points="5.5,6.5 11.5,6.5 11.5,16.5 5.5,22.5" fill="#065F46" />
        <polygon points="5.5,6.5 11.5,6.5 11.5,16.5" fill="#044736" />

        {/* Ascending amber arrow with two-tone spine bevel */}
        <polygon
          points="5.5,25.8 21.2,10.1 17.3,6.2 31.2,4.5 29.5,18.4 25.6,14.5 8.6,31.5 5.5,31.5"
          fill="#E28308"
        />
        <polygon
          points="5.5,30.2 31.2,4.5 29.5,18.4 25.6,14.5 8.6,31.5 5.5,31.5"
          fill="#B85D07"
        />

        {/* Lower-right emerald K leg, aligned flat on baseline */}
        <polygon points="17,26.1 21.2,21.9 30.8,31.5 22.4,31.5" fill="#065F46" />
        <polygon points="21.2,21.9 30.8,31.5 25.5,31.5" fill="#034433" />
      </svg>

      {showWordmark && (
        <span className="font-display text-xl font-extrabold tracking-tight text-[#111827]">
          kleva
        </span>
      )}
    </div>
  );
}
