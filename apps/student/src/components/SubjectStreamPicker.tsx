import { useMemo, useState } from "react";
import { Check, Lock, Search, X } from "lucide-react";
import {
  SUBJECT_CATALOG,
  SUBJECT_NAME_MAP,
  type SubjectCategory,
  type SubjectCode,
} from "@kleva/content-schema";

export type ElectiveStream = Exclude<SubjectCategory, "compulsory">;

const STREAMS: readonly { id: ElectiveStream; label: string }[] = [
  { id: "science", label: "Sciences" },
  { id: "commercial", label: "Commercial" },
  { id: "arts", label: "Arts & Humanities" },
  { id: "language", label: "Languages" },
];

const ELECTIVE_SUBJECTS = SUBJECT_CATALOG.filter((s) => s.code !== "ENG");

interface SubjectStreamPickerProps {
  selected: readonly Exclude<SubjectCode, "ENG">[];
  onToggle: (code: Exclude<SubjectCode, "ENG">) => void;
  maxSelection?: number;
  initialStream?: ElectiveStream;
  showCompulsoryEnglish?: boolean;
  emptyHint?: string;
}

export function SubjectStreamPicker({
  selected,
  onToggle,
  maxSelection = 3,
  initialStream = "science",
  showCompulsoryEnglish = false,
  emptyHint = "Pick up to 3 subjects below.",
}: SubjectStreamPickerProps) {
  const [activeStream, setActiveStream] = useState<ElectiveStream>(initialStream);
  const [query, setQuery] = useState("");

  const visibleSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return ELECTIVE_SUBJECTS.filter(
        (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q),
      );
    }
    return ELECTIVE_SUBJECTS.filter((s) => s.category === activeStream);
  }, [activeStream, query]);

  const countByStream = useMemo(() => {
    const map: Record<ElectiveStream, number> = {
      science: 0,
      commercial: 0,
      arts: 0,
      language: 0,
    };
    for (const code of selected) {
      const info = ELECTIVE_SUBJECTS.find((s) => s.code === code);
      if (info && info.category !== "compulsory") {
        map[info.category] += 1;
      }
    }
    return map;
  }, [selected]);

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-xl border border-[#DDD9CE] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#111827] tabular-nums">
            Selected electives ({selected.length} of {maxSelection})
          </p>
          {showCompulsoryEnglish && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Use of English included</span>
            </span>
          )}
        </div>

        {selected.length === 0 ? (
          <p className="text-xs text-[#4B5563]">{emptyHint}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selected.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onToggle(code)}
                aria-label={`Remove ${SUBJECT_NAME_MAP[code]}`}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#064E3B] bg-[#EDF5F2] px-3 text-xs font-semibold text-[#064E3B] hover:bg-[#DCECE6]"
              >
                <span>{SUBJECT_NAME_MAP[code]}</span>
                <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4B5563]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any of 24 UTME subjects..."
          aria-label="Search UTME subjects"
          className="min-h-11 w-full rounded-xl border border-[#DDD9CE] bg-white pl-10 pr-4 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
        />
      </div>

      {!query.trim() && (
        <div
          role="tablist"
          aria-label="UTME subject streams"
          className="flex flex-wrap gap-1.5 border-b border-[#DDD9CE] pb-3"
        >
          {STREAMS.map((stream) => {
            const active = activeStream === stream.id;
            const pickedCount = countByStream[stream.id];
            return (
              <button
                key={stream.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveStream(stream.id)}
                className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#064E3B] bg-[#064E3B] text-white"
                    : "border-[#DDD9CE] bg-white text-[#4B5563] hover:bg-[#ECEAE3] hover:text-[#111827]"
                }`}
              >
                <span>{stream.label}</span>
                {pickedCount > 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#EDF5F2] text-[#064E3B]"
                    }`}
                  >
                    {pickedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleSubjects.map((subj) => {
          const code = subj.code as Exclude<SubjectCode, "ENG">;
          const checked = selected.includes(code);
          return (
            <button
              key={subj.code}
              type="button"
              onClick={() => onToggle(code)}
              aria-pressed={checked}
              className={`flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-xs font-semibold transition-colors ${
                checked
                  ? "border-[#064E3B] bg-[#064E3B] text-white"
                  : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/60 hover:bg-[#FAF9F5]"
              }`}
            >
              <span className="min-w-0 truncate">{subj.name}</span>
              {checked && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}

        {visibleSubjects.length === 0 && (
          <p className="col-span-full rounded-xl border border-[#DDD9CE] bg-white p-4 text-xs text-[#4B5563]">
            No UTME subject matched &ldquo;{query}&rdquo;. Clear search to browse streams.
          </p>
        )}
      </div>
    </div>
  );
}
