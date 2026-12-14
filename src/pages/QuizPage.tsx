import { useMemo, useState } from "react";

interface QuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  exploreTheme: string;
  exploreRegion?: string;
}

const QUESTION_BANK: QuizQuestion[] = [
  {
    id: "q-makrana-marble",
    topic: "Stones & Rocks (GSI)",
    prompt: "Which Rajasthan district is home to Makrana Marble, recognised by GSI as a Global Heritage Stone Resource?",
    options: ["Nagaur", "Jaisalmer", "Udaipur", "Kota"],
    answerIndex: 0,
    explanation: "Nagaur district's Makrana belt yields pure calcitic white marble from the Proterozoic Delhi Supergroup.",
    exploreTheme: "stones-and-rocks",
    exploreRegion: "IN-08-115"
  },
  {
    id: "q-lalbagh-gneiss",
    topic: "Stones & Rocks (GSI)",
    prompt: "How old is the Archaean Peninsular Gneiss National Geological Monument at Bengaluru's Lalbagh Hill?",
    options: ["66 million years", "500 million years", "3.0 billion years", "12,000 years"],
    answerIndex: 2,
    explanation: "Lalbagh Hill exposes 3-billion-year-old Archaean Peninsular Gneiss of the Dharwar Craton.",
    exploreTheme: "stones-and-rocks",
    exploreRegion: "IN-29-572"
  },
  {
    id: "q-panna-diamond",
    topic: "Mines & Minerals (GSI)",
    prompt: "Which district hosts India's only active primary diamond-bearing kimberlite/lamproite pipe (Majhgawan)?",
    options: ["Dhanbad", "Panna", "Ballari", "Kolar"],
    answerIndex: 1,
    explanation: "Panna in Madhya Pradesh hosts the Majhgawan pipe along the Vindhyan fringe.",
    exploreTheme: "mines-and-minerals",
    exploreRegion: "IN-23-426"
  },
  {
    id: "q-jharia-coal",
    topic: "Mines & Minerals (GSI)",
    prompt: "Dhanbad's Jharia Coalfield in the Damodar Valley is India's premier source of which mineral?",
    options: ["Prime Coking Coal", "Lignite", "Bauxite", "Magnesite"],
    answerIndex: 0,
    explanation: "Jharia in Jharkhand is India's primary reserve of prime coking coal.",
    exploreTheme: "mines-and-minerals",
    exploreRegion: "IN-20-355"
  },
  {
    id: "q-mysuru-pak",
    topic: "Culinary Heritage",
    prompt: "In which palace kitchen was the GI-tagged confection Mysuru Pak originally created?",
    options: ["Amber Palace", "Mysore Palace", "Laxmi Vilas Palace", "City Palace Udaipur"],
    answerIndex: 1,
    explanation: "Mysuru Pak was crafted in the royal kitchens of Mysore Palace from gram flour, ghee, and sugar syrup.",
    exploreTheme: "food",
    exploreRegion: "IN-29-577"
  },
  {
    id: "q-godavari-origin",
    topic: "Rivers & Basins",
    prompt: "Where does the 1,465 km Godavari River originate before flowing eastward to the Bay of Bengal?",
    options: ["Trimbakeshwar, Nashik", "Amarkantak Plateau", "Brahmagiri, Kodagu", "Gangotri Glacier"],
    answerIndex: 0,
    explanation: "The Godavari rises in the Western Ghats at Trimbakeshwar near Nashik in Maharashtra.",
    exploreTheme: "rivers",
    exploreRegion: "IN-27-516"
  },
  {
    id: "q-andhra-1953",
    topic: "Constitutional History",
    prompt: "Which state became India's first linguistic state when it was carved out of Madras State on October 1, 1953?",
    options: ["Karnataka", "Kerala", "Andhra State", "Maharashtra"],
    answerIndex: 2,
    explanation: "Andhra State was formed on October 1, 1953, sparking the nationwide linguistic reorganisation.",
    exploreTheme: "polities-1956"
  },
  {
    id: "q-nalanda-mahavihara",
    topic: "Heritage & Landmarks",
    prompt: "In which Indian state is the UNESCO World Heritage ancient university complex of Nalanda Mahavihara located?",
    options: ["Uttar Pradesh", "Bihar", "Odisha", "Madhya Pradesh"],
    answerIndex: 1,
    explanation: "Nalanda Mahavihara in Bihar operated from the 5th to the 12th–14th century CE as a global centre of learning.",
    exploreTheme: "landmarks",
    exploreRegion: "IN-10-229"
  },
  {
    id: "q-1950-part-b",
    topic: "Constitutional History",
    prompt: "Under the First Schedule of the Constitution of India (1950), which of these was classified as a Part B State?",
    options: ["Assam", "PEPSU", "Delhi", "Coorg"],
    answerIndex: 1,
    explanation: "PEPSU (Patiala and East Punjab States Union) was one of the 8 Part B princely unions in 1950.",
    exploreTheme: "polities-1950",
    exploreRegion: "IN-03-048"
  },
  {
    id: "q-1956-reorg",
    topic: "Constitutional History",
    prompt: "How many States and Union Territories were created by the States Reorganisation Act of November 1, 1956?",
    options: ["14 States & 6 UTs", "16 States & 4 UTs", "22 States & 9 UTs", "28 States & 8 UTs"],
    answerIndex: 0,
    explanation: "The States Reorganisation Act abolished Part A/B/C distinctions and created 14 linguistic States and 6 Union Territories.",
    exploreTheme: "polities-1956"
  },
  {
    id: "q-1957-kerala",
    topic: "State Elections",
    prompt: "Which state elected India's first non-Congress (CPI) state ministry under E. M. S. Namboodiripad in 1957?",
    options: ["West Bengal", "Tripura", "Kerala", "Tamil Nadu"],
    answerIndex: 2,
    explanation: "Kerala's 1957 Vidhan Sabha election produced the world's first democratically elected Communist state government.",
    exploreTheme: "state-elections-1957",
    exploreRegion: "IN-32-601"
  },
  {
    id: "q-1967-dmk",
    topic: "State Elections",
    prompt: "Which regional party swept Madras State in 1967, inaugurating an unbroken era of Dravidian governance in Tamil Nadu?",
    options: ["DMK", "TDP", "AGP", "SAD"],
    answerIndex: 0,
    explanation: "The Dravida Munnetra Kazhagam (DMK) under C. N. Annadurai won Madras State in 1967.",
    exploreTheme: "state-elections-1967",
    exploreRegion: "IN-33-603"
  },
  {
    id: "q-1984-lok-sabha",
    topic: "Centre Elections",
    prompt: "How many Lok Sabha seats did the Indian National Congress win in the 1984 general election—an all-time parliamentary record?",
    options: ["282", "352", "414", "303"],
    answerIndex: 2,
    explanation: "In the 8th Lok Sabha (1984), Congress won 414 out of 541 seats under Prime Minister Rajiv Gandhi.",
    exploreTheme: "centre-elections-1984",
    exploreRegion: "IN-07-094"
  },
  {
    id: "q-kaveri-origin",
    topic: "Rivers & Basins",
    prompt: "In which Karnataka district does the Kaveri River originate at Talakaveri in the Brahmagiri hills?",
    options: ["Mysuru", "Kodagu", "Hassan", "Chikkamagaluru"],
    answerIndex: 1,
    explanation: "Talakaveri in Kodagu district is the source of the Kaveri River before it flows across Karnataka and Tamil Nadu.",
    exploreTheme: "rivers",
    exploreRegion: "IN-29-576"
  },
  {
    id: "q-manipuri-script",
    topic: "Languages & Scripts",
    prompt: "What is the indigenous script used to write Meitei (Manipuri), a classical Scheduled Language of India?",
    options: ["Ol Chiki", "Meitei Mayek", "Modi", "Grantha"],
    answerIndex: 1,
    explanation: "Meitei is written in the indigenous Meitei Mayek abugida script.",
    exploreTheme: "languages-2011",
    exploreRegion: "IN-14-277"
  },
  {
    id: "q-kathakali",
    topic: "Performing Arts",
    prompt: "Which classical dance-drama tradition of Kerala is renowned for its elaborate hand-painted makeup (vesham) and mudras?",
    options: ["Kuchipudi", "Kathakali", "Sattriya", "Manipuri"],
    answerIndex: 1,
    explanation: "Kathakali originated in Kerala's temple theatres and combines storytelling, music, and intricate facial makeup.",
    exploreTheme: "art-forms",
    exploreRegion: "IN-32-594"
  },
  {
    id: "q-regur-soil",
    topic: "Soils of India",
    prompt: "Black cotton soil (Regur), known for moisture retention across the Deccan Plateau, is predominantly derived from which rock?",
    options: ["Alluvial silt", "Deccan Trap Basalt", "Laterite", "Himalayan granite"],
    answerIndex: 1,
    explanation: "Weathering of Cretaceous Deccan Trap basaltic lava flows formed India's fertile Black Cotton (Vertisol) soils.",
    exploreTheme: "soils-of-india",
    exploreRegion: "IN-27-505"
  },
  {
    id: "q-darjeeling-tea",
    topic: "Crops & Agriculture",
    prompt: "Which Himalayan hill district's tea became India's very first Geographical Indication (GI) tagged product in 2004?",
    options: ["Kangra", "Darjeeling", "Nilgiris", "Idukki"],
    answerIndex: 1,
    explanation: "Darjeeling Tea from West Bengal received India's first GI tag in 2004.",
    exploreTheme: "crops",
    exploreRegion: "IN-19-327"
  },
  {
    id: "q-kaziranga-rhino",
    topic: "Wildlife & Fauna",
    prompt: "Kaziranga National Park in Assam is world-famous for harbouring the largest population of which endangered mammal?",
    options: ["Asiatic Lion", "Greater One-Horned Rhinoceros", "Snow Leopard", "Nilgiri Tahr"],
    answerIndex: 1,
    explanation: "Kaziranga's Brahmaputra floodplains protect over two-thirds of the world's Greater One-Horned Rhinoceroses.",
    exploreTheme: "wildlife-and-fauna",
    exploreRegion: "IN-18-314"
  },
  {
    id: "q-great-indian-bustard",
    topic: "Birds of India",
    prompt: "In which arid grassland region of Rajasthan is the critically endangered Great Indian Bustard primarily conserved?",
    options: ["Keoladeo Ghana", "Desert National Park, Jaisalmer", "Ranthambore", "Sariska"],
    answerIndex: 1,
    explanation: "Desert National Park in Jaisalmer and Barmer districts is the last major stronghold of the Great Indian Bustard.",
    exploreTheme: "birds-of-india",
    exploreRegion: "IN-08-114"
  }
];

function getDailySeed(): number {
  const today = new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function QuizPage({
  onClose,
  onExploreTopic
}: {
  onClose: () => void;
  onExploreTopic: (theme: string, regionId?: string) => void;
}) {
  const dailyQuestions = useMemo(() => {
    const seed = getDailySeed();
    const copy = [...QUESTION_BANK];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (seed + i * 7) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 5);
  }, []);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [sharedScore, setSharedScore] = useState(false);
  const [streak, setStreak] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("kshetraka-quiz-streak") || "0");
    } catch {
      return 0;
    }
  });

  const answeredCount = Object.keys(answers).length;
  const correctCount = dailyQuestions.filter((q) => answers[q.id] === q.answerIndex).length;
  const finished = answeredCount === dailyQuestions.length;

  const selectOption = (q: QuizQuestion, idx: number) => {
    if (answers[q.id] !== undefined) return;
    const next = { ...answers, [q.id]: idx };
    setAnswers(next);
    if (Object.keys(next).length === dailyQuestions.length) {
      const today = new Date().toISOString().slice(0, 10);
      try {
        const lastDay = localStorage.getItem("kshetraka-quiz-last-day");
        if (lastDay !== today) {
          const nextStreak = streak + 1;
          setStreak(nextStreak);
          localStorage.setItem("kshetraka-quiz-streak", String(nextStreak));
          localStorage.setItem("kshetraka-quiz-last-day", today);
        }
      } catch {
        // Ignore storage errors
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daily India Atlas Quiz"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-scrim)] p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-surface p-6 text-primary shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">
              Daily Atlas Challenge · {new Date().toISOString().slice(0, 10)}
            </p>
            <h1 className="font-display text-2xl font-semibold text-primary">
              Kshetraka Daily Quiz
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[var(--border-subtle)] bg-elevated px-3 py-1 font-mono text-xs text-secondary">
              Streak: {streak}d
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-elevated px-3 py-2 text-xs font-medium text-primary hover:bg-subtle"
            >
              Close
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {dailyQuestions.map((q, qIdx) => {
            const chosen = answers[q.id];
            const isAnswered = chosen !== undefined;
            return (
              <section
                key={q.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-elevated/60 p-4"
              >
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Q{qIdx + 1} · {q.topic}
                </p>
                <h2 className="mt-1 text-sm font-semibold text-primary">{q.prompt}</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, idx) => {
                    const isCorrect = idx === q.answerIndex;
                    const isPicked = idx === chosen;
                    let style = "border-[var(--border-subtle)] bg-surface text-secondary hover:bg-subtle";
                    if (isAnswered) {
                      if (isCorrect) style = "border-emerald-500/60 bg-emerald-500/15 text-primary";
                      else if (isPicked) style = "border-rose-500/60 bg-rose-500/15 text-primary";
                      else style = "border-[var(--border-subtle)] bg-surface/50 text-muted";
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => selectOption(q, idx)}
                        className={`min-h-11 rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-xs text-secondary">
                    <p className="flex-1">{q.explanation}</p>
                    <button
                      type="button"
                      onClick={() => onExploreTopic(q.exploreTheme, q.exploreRegion)}
                      className="min-h-11 shrink-0 rounded-lg border border-accent/40 bg-accent/15 px-3 py-1.5 font-medium text-primary hover:bg-accent/25"
                    >
                      View on Map →
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {finished && (
          <div className="mt-5 rounded-xl border border-accent/40 bg-accent/10 p-4 text-center">
            <p className="font-display text-lg font-semibold text-primary">
              Score: {correctCount} / {dailyQuestions.length}
            </p>
            <p className="mt-1 text-xs text-secondary">
              Zero-PII local streak updated. Come back tomorrow for 5 new questions across India.
            </p>
            <button
              type="button"
              onClick={async () => {
                const grid = dailyQuestions
                  .map((q) => (answers[q.id] === q.answerIndex ? "🟩" : "⬜"))
                  .join("");
                const text = `Kshetraka Daily Atlas Quiz: ${correctCount}/${dailyQuestions.length} ${grid}\nhttps://www.kshetraka.in/quiz`;
                try {
                  await navigator.clipboard.writeText(text);
                  setSharedScore(true);
                  window.setTimeout(() => setSharedScore(false), 2500);
                } catch {
                  // Ignore clipboard failures
                }
              }}
              className="mt-3 min-h-11 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
            >
              {sharedScore ? "Score Copied ✓" : "Share Score"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
