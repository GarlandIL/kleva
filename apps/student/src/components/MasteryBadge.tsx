import { AlertCircle, CheckCircle2, CircleDashed, TrendingUp, Zap } from "lucide-react";
import type { MasteryBand } from "@kleva/engine";

interface MasteryBadgeProps {
  band: MasteryBand;
}

const BAND_META: Record<
  MasteryBand,
  { label: string; classes: string; Icon: typeof CheckCircle2 }
> = {
  not_started: {
    label: "Not started",
    classes: "bg-[#ECEAE3] text-[#4B5563] border-[#DDD9CE]",
    Icon: CircleDashed,
  },
  weak: {
    label: "Weak",
    classes: "bg-red-50 text-[#B91C1C] border-red-200",
    Icon: AlertCircle,
  },
  developing: {
    label: "Developing",
    classes: "bg-amber-50 text-[#B45309] border-amber-200",
    Icon: TrendingUp,
  },
  strong: {
    label: "Strong",
    classes: "bg-teal-50 text-[#0F766E] border-teal-200",
    Icon: Zap,
  },
  mastered: {
    label: "Mastered",
    classes: "bg-emerald-50 text-[#047857] border-emerald-200",
    Icon: CheckCircle2,
  },
};

export function MasteryBadge({ band }: MasteryBadgeProps) {
  const { label, classes, Icon } = BAND_META[band];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
