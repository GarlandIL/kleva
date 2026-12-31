import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  BookCheck,
  CalendarCheck2,
  ClipboardList,
  Compass,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useKlevaStore } from "../store/useKlevaStore";
import { KlevaLogo } from "./KlevaLogo";

interface AppShellProps {
  children: ReactNode;
  hideNav?: boolean;
}

const NAV_ITEMS = [
  { to: "/today", label: "Today", icon: CalendarCheck2 },
  { to: "/practice", label: "Study", icon: BookCheck },
  { to: "/mock", label: "Mock", icon: ClipboardList },
  { to: "/progress", label: "Report", icon: BarChart3 },
  { to: "/setup", label: "Advisor", icon: Compass },
];

export function AppShell({ children, hideNav = false }: AppShellProps) {
  const { examDate, responses } = useKlevaStore();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    function onUp() {
      setIsOnline(true);
    }
    function onDown() {
      setIsOnline(false);
    }
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  const daysLeft = Math.max(
    0,
    Math.ceil((Date.parse(examDate) - Date.now()) / 86_400_000),
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F6F5F0] text-[#111827]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#064E3B] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {!hideNav && (
        <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-56 md:flex-col md:border-r md:border-[#DDD9CE] md:bg-[#F6F5F0]">
          <div className="flex h-16 items-center border-b border-[#DDD9CE] px-5">
            <KlevaLogo />
          </div>

          <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-5">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                    isActive
                      ? "bg-[#064E3B] text-white"
                      : "text-[#4B5563] hover:bg-[#ECEAE3] hover:text-[#111827]"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="space-y-1.5 border-t border-[#DDD9CE] px-5 py-4 text-xs text-[#4B5563]">
            <p className="font-semibold text-[#111827] tabular-nums">
              {daysLeft} days to UTME
            </p>
            <p className="inline-flex items-center gap-1.5">
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5 text-[#064E3B]" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
              )}
              <span className="tabular-nums">
                {isOnline ? "Online" : "Offline"} · {responses.length} saved locally
              </span>
            </p>
          </div>
        </aside>
      )}

      <div className={`min-w-0 max-w-full ${!hideNav ? "md:pl-56" : ""}`}>
        {!hideNav && (
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#DDD9CE] bg-[#F6F5F0]/95 px-4 backdrop-blur-xs md:hidden">
            <KlevaLogo size={26} />
            <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
              <span className="rounded-md bg-[#ECEAE3] px-2.5 py-1 text-[#111827] tabular-nums">
                {daysLeft}d to UTME
              </span>
            </div>
          </header>
        )}

        <main
          id="main-content"
          className={`animate-kleva-fade-up mx-auto w-full min-w-0 max-w-full ${
            hideNav ? "max-w-5xl" : "max-w-3xl pb-24 md:pb-12"
          } px-4 py-6 sm:px-6`}
        >
          {children}
        </main>
      </div>

      {!hideNav && (
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#DDD9CE] bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#064E3B] ${
                  isActive
                    ? "font-semibold text-[#064E3B]"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
