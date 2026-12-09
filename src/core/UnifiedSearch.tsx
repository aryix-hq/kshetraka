import { useEffect, useMemo, useRef, useState } from "react";
import type { SearchIndexEntry } from "../types/plugin";

interface UnifiedSearchProps {
  onSelectEntry: (entry: SearchIndexEntry) => void;
}

function fold(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function UnifiedSearch({ onSelectEntry }: UnifiedSearchProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchIndexEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const openSearch = async () => {
    dialogRef.current?.showModal();
    setTimeout(() => inputRef.current?.focus(), 20);
    if (!entries && !loading) {
      setLoading(true);
      try {
        const res = await fetch("/data/search-core.json");
        if (res.ok) {
          const data = (await res.json()) as SearchIndexEntry[];
          setEntries(data);
        }
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entries, loading]);

  const results = useMemo(() => {
    if (!entries) return [];
    const q = fold(query);
    if (!q) return entries.slice(0, 8);

    const scored: Array<{ entry: SearchIndexEntry; score: number }> = [];
    for (const entry of entries) {
      const titleFold = fold(entry.title);
      let score = 0;
      if (titleFold === q) score = 100;
      else if (titleFold.startsWith(q)) score = 80;
      else if (titleFold.includes(q)) score = 50;
      else if (entry.keywords.some((k) => k.includes(q))) score = 40;
      else if (fold(entry.subtitle).includes(q)) score = 20;

      if (score > 0) scored.push({ entry, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12).map((s) => s.entry);
  }, [entries, query]);

  const handleSelect = (entry: SearchIndexEntry) => {
    onSelectEntry(entry);
    dialogRef.current?.close();
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Open unified search"
        className="pointer-events-auto flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs text-secondary hover:bg-subtle"
      >
        <span className="truncate">Search districts, art, polities…</span>
        <kbd className="hidden rounded border border-[var(--border-subtle)] bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
          ⌘K
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Unified Search"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="m-auto w-[92vw] max-w-lg rounded-xl border border-[var(--border-subtle)] bg-surface p-0 text-primary shadow-2xl backdrop:bg-[var(--bg-scrim)]"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] p-3">
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && results[activeIdx]) {
                e.preventDefault();
                handleSelect(results[activeIdx]);
              }
            }}
            placeholder="Type a district, art form, polity, or year…"
            className="min-h-11 w-full bg-transparent text-sm text-primary placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 min-w-11 rounded-lg px-2 text-xs text-muted hover:bg-subtle hover:text-primary"
          >
            Esc
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading && <p className="p-3 text-xs text-muted">Loading search index…</p>}
          {!loading && results.length === 0 && (
            <p className="p-3 text-xs text-muted">No matching regions, layers, or polities found.</p>
          )}
          <ul className="space-y-1">
            {results.map((entry, idx) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(entry)}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs ${
                    idx === activeIdx ? "bg-subtle text-primary" : "text-secondary hover:bg-subtle/60"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-primary">{entry.title}</p>
                    <p className="truncate text-muted">{entry.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded bg-elevated px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                    {entry.kind}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
