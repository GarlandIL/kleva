import { useState } from "react";
import { ArrowRight } from "lucide-react";

export function MoleBridgeLab() {
  const [volumeCm3, setVolumeCm3] = useState(25);
  const [molarity, setMolarity] = useState(0.2);

  const volumeDm3 = Math.round((volumeCm3 / 1000) * 10000) / 10000;
  const molesNaOH = Math.round(molarity * volumeDm3 * 100000) / 100000;
  const molesH2SO4 = Math.round((molesNaOH / 2) * 100000) / 100000;

  return (
    <div className="my-6 space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="flex justify-between text-xs font-semibold text-[#4B5563] tabular-nums">
            <span>Volume of NaOH (cm3)</span>
            <strong className="text-[#111827]">{volumeCm3} cm3</strong>
          </span>
          <input
            type="range"
            min={10}
            max={50}
            step={5}
            value={volumeCm3}
            onChange={(e) => setVolumeCm3(Number(e.target.value))}
            className="min-h-11 w-full cursor-pointer accent-[#064E3B]"
          />
        </label>

        <label className="block space-y-1">
          <span className="flex justify-between text-xs font-semibold text-[#4B5563] tabular-nums">
            <span>Concentration of NaOH (M)</span>
            <strong className="text-[#111827]">{molarity.toFixed(1)} mol/dm3</strong>
          </span>
          <input
            type="range"
            min={0.1}
            max={0.5}
            step={0.1}
            value={molarity}
            onChange={(e) => setMolarity(Number(e.target.value))}
            className="min-h-11 w-full cursor-pointer accent-[#064E3B]"
          />
        </label>
      </div>

      <div className="grid gap-2 border-t border-[#ECEAE3] pt-4 text-xs sm:grid-cols-3">
        <div className="rounded-lg bg-[#FAF9F5] p-3">
          <p className="font-semibold text-[#4B5563]">1. Convert to dm3</p>
          <p className="mt-1 font-mono text-sm font-bold text-[#111827] tabular-nums">
            {volumeCm3} / 1000 = {volumeDm3} dm3
          </p>
        </div>

        <div className="rounded-lg bg-[#FAF9F5] p-3">
          <p className="font-semibold text-[#4B5563]">2. Moles of NaOH (C × V)</p>
          <p className="mt-1 font-mono text-sm font-bold text-[#111827] tabular-nums">
            {molesNaOH} mol
          </p>
        </div>

        <div className="rounded-lg border-l-4 border-[#064E3B] bg-[#FAF9F5] p-3">
          <p className="inline-flex items-center gap-1 font-semibold text-[#064E3B]">
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
            <span>3. Divide by 2 (H2SO4)</span>
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-[#064E3B] tabular-nums">
            {molesH2SO4} mol
          </p>
        </div>
      </div>
    </div>
  );
}
