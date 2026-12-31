interface KlevaLoaderProps {
  label?: string;
  fullScreen?: boolean;
  size?: number;
}

export function KlevaLoader({
  label = "Loading your study plan...",
  fullScreen = false,
  size = 52,
}: KlevaLoaderProps) {
  const inner = (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3.5 text-center"
    >
      <div className="relative flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <polygon points="5.5,6.5 11.5,6.5 11.5,16.5 5.5,22.5" fill="#065F46" />
          <polygon points="5.5,6.5 11.5,6.5 11.5,16.5" fill="#044736" />

          <g className="animate-kleva-arrow">
            <polygon
              points="5.5,25.8 21.2,10.1 17.3,6.2 31.2,4.5 29.5,18.4 25.6,14.5 8.6,31.5 5.5,31.5"
              fill="#E28308"
            />
            <polygon
              points="5.5,30.2 31.2,4.5 29.5,18.4 25.6,14.5 8.6,31.5 5.5,31.5"
              fill="#B85D07"
            />
          </g>

          <polygon points="17,26.1 21.2,21.9 30.8,31.5 22.4,31.5" fill="#065F46" />
          <polygon points="21.2,21.9 30.8,31.5 25.5,31.5" fill="#034433" />
        </svg>
      </div>

      <div className="space-y-1">
        <span className="font-display block text-lg font-extrabold tracking-tight text-[#111827]">
          kleva
        </span>
        <p className="text-xs font-medium text-[#4B5563]">{label}</p>
      </div>
    </div>
  );

  if (!fullScreen) {
    return <div className="py-10">{inner}</div>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F5F0] px-4">
      {inner}
    </div>
  );
}
