import { Link } from "react-router-dom";
import { ArrowLeft, Compass, Home } from "lucide-react";
import { KlevaLogo } from "../components/KlevaLogo";

export function NotFoundScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F5F0] px-4 text-[#111827]">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-[#DDD9CE] bg-white p-6 text-center">
        <div className="flex justify-center">
          <KlevaLogo />
        </div>

        <div className="space-y-2">
          <p className="inline-block rounded-md bg-[#E7F2EE] px-2.5 py-1 text-xs font-bold text-[#064E3B] tabular-nums">
            Page 404
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
            That study page could not be found.
          </h1>
          <p className="text-sm leading-relaxed text-[#4B5563]">
            The link may be outdated or mistyped. Jump back to your daily mission or open
            the Course &amp; University Advisor.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <Link
            to="/today"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Today&apos;s Mission</span>
          </Link>
          <Link
            to="/setup"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-4 text-xs font-semibold text-[#111827] hover:bg-[#ECEAE3]"
          >
            <Compass className="h-3.5 w-3.5 text-[#064E3B]" aria-hidden="true" />
            <span>Course Advisor</span>
          </Link>
        </div>

        <Link
          to="/practice"
          className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Browse Study &amp; Speed Tricks</span>
        </Link>
      </div>
    </div>
  );
}
