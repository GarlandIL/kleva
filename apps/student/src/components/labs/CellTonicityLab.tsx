import { useState } from "react";

type Tonicity = "hypotonic" | "isotonic" | "hypertonic";

const SCENARIOS: Record<
  Tonicity,
  {
    label: string;
    waterDirection: string;
    animalTitle: string;
    animalOutcome: string;
    plantTitle: string;
    plantOutcome: string;
  }
> = {
  hypotonic: {
    label: "Pure / Distilled Water (Hypotonic)",
    waterDirection: "Water flows INTO the cell (outside has more free water).",
    animalTitle: "Swells & Bursts (Haemolysis)",
    animalOutcome: "No rigid wall holds back incoming water, so the thin membrane bursts.",
    plantTitle: "Firm & Swollen (Turgid)",
    plantOutcome: "Cellulose cell wall pushes back strongly, keeping stems upright without bursting.",
  },
  isotonic: {
    label: "Balanced Salt Solution (Isotonic)",
    waterDirection: "Equal water enters and leaves (no net shape change).",
    animalTitle: "Normal Biconcave Shape",
    animalOutcome: "Cell stays healthy and stable inside blood plasma.",
    plantTitle: "Flaccid (Soft)",
    plantOutcome: "Without extra inward water push, soft leaves begin to droop gently.",
  },
  hypertonic: {
    label: "Concentrated Salt / Sugar (Hypertonic)",
    waterDirection: "Water rushes OUT toward the saltier outside medium.",
    animalTitle: "Shrivels & Wrinkles (Crenation)",
    animalOutcome: "Losing water collapses the flexible animal cell membrane.",
    plantTitle: "Membrane Pulls Away (Plasmolysis)",
    plantOutcome: "Outer cell wall stays stiff, while shrinking cytoplasm pulls cleanly away inside.",
  },
};

export function CellTonicityLab() {
  const [tonicity, setTonicity] = useState<Tonicity>("hypotonic");
  const current = SCENARIOS[tonicity];

  return (
    <div className="my-6 space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
      <div className="flex flex-wrap gap-2">
        {(["hypotonic", "isotonic", "hypertonic"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTonicity(t)}
            className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
              tonicity === t
                ? "border-[#064E3B] bg-[#064E3B] text-white"
                : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
            }`}
          >
            {SCENARIOS[t].label}
          </button>
        ))}
      </div>

      <p className="border-l-2 border-[#D97706] pl-3 text-xs font-semibold text-[#111827]">
        {current.waterDirection}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[#ECEAE3] bg-[#FAF9F5] p-3.5 text-xs">
          <p className="font-bold text-[#4B5563]">Animal Red Blood Cell (No Wall)</p>
          <p className="mt-1 text-sm font-bold text-[#111827]">{current.animalTitle}</p>
          <p className="mt-1 leading-relaxed text-[#4B5563]">{current.animalOutcome}</p>
        </div>

        <div className="rounded-lg border border-[#ECEAE3] bg-[#FAF9F5] p-3.5 text-xs">
          <p className="font-bold text-[#4B5563]">Plant Cell (Rigid Cellulose Wall)</p>
          <p className="mt-1 text-sm font-bold text-[#064E3B]">{current.plantTitle}</p>
          <p className="mt-1 leading-relaxed text-[#4B5563]">{current.plantOutcome}</p>
        </div>
      </div>
    </div>
  );
}
