import { useState } from "react";

const CONSTITUTION_STEPS = [
  {
    year: "1922 Clifford",
    summary: "Introduced Nigeria's first Elective Principle (4 elected seats: 3 Lagos, 1 Calabar).",
    structure: "Unitary colonial control; excluded Northern Nigeria from Legislative Council.",
    landmark: "Sparked formation of NNDP (1923) and Nigerian political newspapers.",
  },
  {
    year: "1946 Richards",
    summary: "Created 3 Regional Houses (North, West, East) and brought the North into the Legislative Council.",
    structure: "Still unitary at the centre; Nigerian nationalists rejected lack of consultation.",
    landmark: "Introduced regionalism in structure before real regional power existed.",
  },
  {
    year: "1951 Macpherson",
    summary: "Consulted Nigerians from village level up (Ibadan Conference); introduced Nigerian ministers.",
    structure: "Quasi-federal balance broke down over the 1953 Kano Riot and Enahoro independence motion.",
    landmark: "Demonstrated that regions needed real constitutional autonomy.",
  },
  {
    year: "1954 Lyttelton",
    summary: "Established TRUE FEDERALISM with Exclusive, Concurrent, and Residual legislative lists.",
    structure: "Created Office of Regional Premier (Awolowo West, Bello North, Azikiwe East).",
    landmark: "Legal blueprint carrying Nigeria straight into self-government and Independence.",
  },
] as const;

const LEKKI_ROLES = [
  {
    year: "Mr Bepo Adewale",
    summary: "Dedicated principal of Stardom Schools in Lekki with over 20 years of quiet service.",
    structure: "Internal dilemma: leave his life's educational work or join his family in the UK.",
    landmark: "Embodies principled mentorship amidst Nigeria's emigration wave ('japa').",
  },
  {
    year: "Alhaja",
    summary: "Proprietress and founder of Stardom Schools.",
    structure: "Steers key administrative disputes, school discipline, and farewell honour for Bepo.",
    landmark: "Common UTME trap: never confuse Alhaja (owner) with Mrs Ibidun (Bepo's wife).",
  },
  {
    year: "Mrs Ibidun Adewale",
    summary: "Mr Bepo's wife residing with their children in the United Kingdom.",
    structure: "Encourages Bepo to wrap up his teaching career and relocate to London.",
    landmark: "Represents the family pull creating the central tension of the novel.",
  },
] as const;

export function TimelineCompareLab({ focus }: { focus?: string }) {
  const items = focus === "lekki_headmaster" ? LEKKI_ROLES : CONSTITUTION_STEPS;
  const [idx, setIdx] = useState(0);
  const current = items[idx] ?? items[0]!;

  return (
    <div className="my-6 space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
      <div className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <button
            key={item.year}
            type="button"
            onClick={() => setIdx(i)}
            className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
              idx === i
                ? "border-[#064E3B] bg-[#064E3B] text-white"
                : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
            }`}
          >
            {item.year}
          </button>
        ))}
      </div>

      <div className="space-y-2 border-l-2 border-[#064E3B] pl-4 text-xs leading-relaxed">
        <p className="text-sm font-bold text-[#111827]">{current.year}</p>
        <p className="text-[#111827]">{current.summary}</p>
        <p className="text-[#4B5563]">{current.structure}</p>
        <p className="font-semibold text-[#064E3B]">Exam cue: {current.landmark}</p>
      </div>
    </div>
  );
}
