import { useState } from "react";

const SENTENCE_DEMOS = [
  {
    id: "together",
    before: "The principal",
    distractor: ", together with all the prefects,",
    verbGood: "is",
    verbTrap: "are",
    after: "waiting at the school gate.",
    note: "Cross out ', together with all the prefects,'. The bare subject is singular 'The principal', so 'is' wins.",
  },
  {
    id: "neither",
    before: "Neither the coach nor his ",
    distractor: "players (closest to blank)",
    verbGood: "were",
    verbTrap: "was",
    after: "happy about the rain.",
    note: "With 'neither ... nor', look ONLY at the closer subject ('his players', plural), so plural 'were' fits.",
  },
] as const;

const STRESS_WORDS = [
  {
    word: "education",
    rule: "-tion ending: 1 syllable left",
    syllables: ["ed", "u", "CA", "tion"],
    stressedIndex: 2,
  },
  {
    word: "democratic",
    rule: "-ic ending: 1 syllable left",
    syllables: ["dem", "o", "CRAT", "ic"],
    stressedIndex: 2,
  },
  {
    word: "biology",
    rule: "-logy ending: 2 syllables before final",
    syllables: ["bi", "OL", "o", "gy"],
    stressedIndex: 1,
  },
  {
    word: "export (verb)",
    rule: "2-syllable verb: stress 2nd syllable",
    syllables: ["ex", "PORT"],
    stressedIndex: 1,
  },
  {
    word: "export (noun)",
    rule: "2-syllable noun: stress 1st syllable",
    syllables: ["EX", "port"],
    stressedIndex: 0,
  },
] as const;

export function SentenceXRayLab({ mode }: { mode: "concord" | "stress" }) {
  const [sentIdx, setSentIdx] = useState(0);
  const [crossedOut, setCrossedOut] = useState(false);
  const [stressIdx, setStressIdx] = useState(0);
  const [guessSyllable, setGuessSyllable] = useState<number | null>(null);

  if (mode === "stress") {
    const item = STRESS_WORDS[stressIdx]!;
    return (
      <div className="my-6 space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
        <div className="flex flex-wrap gap-1.5">
          {STRESS_WORDS.map((w, i) => (
            <button
              key={w.word}
              type="button"
              onClick={() => {
                setStressIdx(i);
                setGuessSyllable(null);
              }}
              className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                stressIdx === i
                  ? "border-[#064E3B] bg-[#064E3B] text-white"
                  : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
              }`}
            >
              {w.word}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#4B5563]">Tap the syllable that carries primary stress:</p>

        <div className="flex flex-wrap gap-2">
          {item.syllables.map((syl, i) => {
            const picked = guessSyllable === i;
            const correct = i === item.stressedIndex;
            return (
              <button
                key={syl + i}
                type="button"
                onClick={() => setGuessSyllable(i)}
                className={`min-h-12 min-w-14 cursor-pointer rounded-lg border px-4 text-sm font-bold transition-colors ${
                  picked && correct
                    ? "border-[#047857] bg-[#047857] text-white"
                    : picked && !correct
                      ? "border-[#B91C1C] bg-red-50 text-[#B91C1C]"
                      : guessSyllable !== null && correct
                        ? "border-[#047857] bg-[#EDF5F2] text-[#047857]"
                        : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                }`}
              >
                {syl.toLowerCase()}
              </button>
            );
          })}
        </div>

        {guessSyllable !== null && (
          <p className="text-xs font-medium text-[#064E3B]">
            {guessSyllable === item.stressedIndex ? "Correct! " : "Notice the rule: "}
            {item.rule} ({item.syllables.join("-")}).
          </p>
        )}
      </div>
    );
  }

  const demo = SENTENCE_DEMOS[sentIdx]!;
  return (
    <div className="my-6 space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setSentIdx(0);
            setCrossedOut(false);
          }}
          className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
            sentIdx === 0
              ? "border-[#064E3B] bg-[#064E3B] text-white"
              : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
          }`}
        >
          Example 1: Together with
        </button>
        <button
          type="button"
          onClick={() => {
            setSentIdx(1);
            setCrossedOut(false);
          }}
          className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
            sentIdx === 1
              ? "border-[#064E3B] bg-[#064E3B] text-white"
              : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
          }`}
        >
          Example 2: Neither ... nor
        </button>
      </div>

      <p className="text-base leading-relaxed text-[#111827]">
        <span className={crossedOut ? "font-bold text-[#064E3B] underline" : ""}>
          {demo.before}
        </span>{" "}
        <button
          type="button"
          onClick={() => setCrossedOut((c) => !c)}
          className={`inline min-h-11 cursor-pointer rounded px-1.5 py-0.5 text-left transition-colors ${
            crossedOut
              ? "bg-[#ECEAE3] text-[#6B7280] line-through"
              : "border border-amber-300 bg-amber-50 text-[#92400E]"
          }`}
        >
          {demo.distractor}
        </button>{" "}
        <span className="font-bold text-[#064E3B]">[{demo.verbGood}]</span>{" "}
        {demo.after}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
        <span>
          {crossedOut
            ? demo.note
            : "Tap the highlighted phrase inside the sentence to cross it out and test your eye."}
        </span>
      </div>
    </div>
  );
}
