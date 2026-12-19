import { useEffect, useMemo, useState } from "react";
import type { Topology } from "topojson-specification";
import type { RegionsIndexFile } from "../types/plugin";

export type ElectionMode = "lok-sabha" | "vidhan-sabha" | "rajya-sabha";

interface ElectionsIndex {
  lokSabhaYears: number[];
  vidhanSabha: Record<string, number[]>;
  stateNames: Record<string, string>;
  rajyaSabhaYears: number[];
}

interface SeatEntry {
  pcNo?: number;
  pcName?: string;
  acNo?: number;
  acName?: string;
  state?: string;
  stateCode?: string;
  res: string;
  winner: string;
  party: string;
  votes: number;
  runnerUp: string;
  runnerParty: string;
  margin: number;
  electors?: number;
  turnout: number;
}

interface ConstituencyShard {
  year: number;
  state?: string;
  stateCode?: string;
  delimitation: "post-2008" | "pre-2008";
  totalSeats: number;
  mappedCount: number;
  parties: Record<string, { seats: number; color: string }>;
  seats: Record<string, SeatEntry>;
  unmappedSeats: SeatEntry[];
}

interface RajyaSabhaStateData {
  stateCode: string;
  electionYear: number;
  totalStateSeats: number;
  dominantParty: string;
  color: string;
  partyTally: Record<string, number>;
  members: Array<{
    elected_mp_name: string;
    party: string;
    term_start: string;
    term_end: string;
  }>;
}

interface RajyaSabhaShard {
  year: number;
  totalElectedSeats: number;
  states: Record<string, RajyaSabhaStateData>;
}

interface ElectionsPanelProps {
  initialMode: ElectionMode;
  initialYear?: number;
  selectedRegionId: string | null;
  regionsIndex: RegionsIndexFile | null;
  onSelectRegion: (regionId: string | null) => void;
  onMapOverlayChange: (overlay: {
    topology: Topology | null;
    fills: Record<string, string> | null;
    meta: Record<string, { name: string; stateName: string; stateCode?: string }> | null;
  }) => void;
}

export function ElectionsPanel({
  initialMode,
  initialYear,
  selectedRegionId,
  regionsIndex,
  onSelectRegion,
  onMapOverlayChange
}: ElectionsPanelProps) {
  const [mode, setMode] = useState<ElectionMode>(initialMode);
  const [index, setIndex] = useState<ElectionsIndex | null>(null);
  const [lsYear, setLsYear] = useState<number>(initialYear && initialYear >= 1951 ? initialYear : 2024);
  const [vsState, setVsState] = useState<string>("IN-29");
  const [vsYear, setVsYear] = useState<number>(2023);
  const [rsYear, setRsYear] = useState<number>(2024);
  const [partyFilter, setPartyFilter] = useState<string | null>(null);
  const [showAllParties, setShowAllParties] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showUnmapped, setShowUnmapped] = useState(false);

  const [pcTopo, setPcTopo] = useState<Topology | null>(null);
  const [acTopos, setAcTopos] = useState<Record<string, Topology>>({});
  const [lsShard, setLsShard] = useState<ConstituencyShard | null>(null);
  const [vsShard, setVsShard] = useState<ConstituencyShard | null>(null);
  const [rsShard, setRsShard] = useState<RajyaSabhaShard | null>(null);
  const [seatHistory, setSeatHistory] = useState<Array<{ year: number; winner: string; party: string; margin: number }>>([]);

  useEffect(() => {
    setMode(initialMode);
    setPartyFilter(null);
    setSeatHistory([]);
    setShowAllParties(false);
  }, [initialMode]);

  useEffect(() => {
    fetch("/data/elections/elections-index.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: ElectionsIndex) => {
        setIndex(d);
        if (d.lokSabhaYears.length > 0 && !d.lokSabhaYears.includes(lsYear)) {
          setLsYear(d.lokSabhaYears[d.lokSabhaYears.length - 1]);
        }
        const stYears = d.vidhanSabha[vsState];
        if (stYears && stYears.length > 0) {
          setVsYear(stYears[stYears.length - 1]);
        }
      })
      .catch(() => setLoadError("Unable to load elections index."));
  }, []);

  // Load Lok Sabha PC TopoJSON + year shard
  useEffect(() => {
    if (mode !== "lok-sabha") return;
    let cancelled = false;
    (async () => {
      if (!pcTopo) {
        const res = await fetch("/geo/india-pc-2008.topo.json");
        if (res.ok && !cancelled) setPcTopo(await res.json());
      }
      const lsTargetYr = lsYear === 1952 ? 1951 : lsYear;
      const shardRes = await fetch(`/data/elections/ls/${lsTargetYr}.json`);
      if (shardRes.ok && !cancelled) {
        setLsShard(await shardRes.json());
        setPartyFilter(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, lsYear]);

  // Load Vidhan Sabha State AC TopoJSON + state-year shard
  useEffect(() => {
    if (mode !== "vidhan-sabha" || !index) return;
    const years = index.vidhanSabha[vsState] ?? [];
    const targetYr = years.includes(vsYear) ? vsYear : years[years.length - 1];
    if (!targetYr) return;
    if (targetYr !== vsYear) setVsYear(targetYr);

    const topoKey = vsState === "IN-28" && targetYr <= 2014 ? "IN-28-pre2014" : vsState;
    let cancelled = false;
    (async () => {
      if (!acTopos[topoKey]) {
        const res = await fetch(`/geo/ac/${topoKey}.topo.json`);
        if (res.ok && !cancelled) {
          const t = (await res.json()) as Topology;
          setAcTopos((prev) => ({ ...prev, [topoKey]: t }));
        }
      }
      const shardRes = await fetch(`/data/elections/vs/${vsState}/${targetYr}.json`);
      if (shardRes.ok && !cancelled) {
        setVsShard(await shardRes.json());
        setPartyFilter(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, vsState, vsYear, index]);

  // Load Rajya Sabha cycle shard
  useEffect(() => {
    if (mode !== "rajya-sabha") return;
    let cancelled = false;
    fetch(`/data/elections/rs/${rsYear}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: RajyaSabhaShard | null) => {
        if (!cancelled && d) {
          setRsShard(d);
          setPartyFilter(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mode, rsYear]);

  // Push active election topology + fills + hover meta up to MapCanvas
  useEffect(() => {
    if (mode === "lok-sabha" && pcTopo && lsShard) {
      const fills: Record<string, string> = {};
      const meta: Record<string, { name: string; stateName: string; stateCode?: string }> = {};
      for (const [gid, seat] of Object.entries(lsShard.seats)) {
        const pCol = lsShard.parties[seat.party]?.color ?? "#8A8275";
        fills[gid] = partyFilter && seat.party !== partyFilter ? "rgba(120,110,96,0.2)" : pCol;
        meta[gid] = {
          name: `${seat.pcName ?? gid} (${seat.party})`,
          stateName: seat.state ?? "",
          stateCode: seat.stateCode
        };
      }
      onMapOverlayChange({ topology: pcTopo, fills, meta });
    } else if (
      mode === "vidhan-sabha" &&
      vsShard &&
      acTopos[vsState === "IN-28" && vsShard.year <= 2014 ? "IN-28-pre2014" : vsState]
    ) {
      const topoKey = vsState === "IN-28" && vsShard.year <= 2014 ? "IN-28-pre2014" : vsState;
      const fills: Record<string, string> = {};
      const meta: Record<string, { name: string; stateName: string; stateCode?: string }> = {};
      for (const [gid, seat] of Object.entries(vsShard.seats)) {
        const pCol = vsShard.parties[seat.party]?.color ?? "#8A8275";
        fills[gid] = partyFilter && seat.party !== partyFilter ? "rgba(120,110,96,0.2)" : pCol;
        meta[gid] = {
          name: `${seat.acName ?? gid} (${seat.party})`,
          stateName: vsShard.state ?? vsState,
          stateCode: vsState
        };
      }
      onMapOverlayChange({ topology: acTopos[topoKey], fills, meta });
    } else if (mode === "rajya-sabha" && rsShard && regionsIndex) {
      const TELANGANA_DISTS = new Set([
        "IN-28-532", "IN-28-533", "IN-28-534", "IN-28-535", "IN-28-536",
        "IN-28-537", "IN-28-538", "IN-28-539", "IN-28-540", "IN-28-541"
      ]);
      const fills: Record<string, string> = {};
      const meta: Record<string, { name: string; stateName: string; stateCode?: string }> = {};
      for (const [rid, reg] of Object.entries(regionsIndex.regions)) {
        const sc =
          rsShard.year >= 2014 && TELANGANA_DISTS.has(rid)
            ? "IN-36"
            : reg.stateCode === "IN-99"
              ? "IN-01"
              : reg.stateCode;
        const st = rsShard.states[sc];
        const dispState = sc === "IN-36" ? "Telangana" : reg.stateName;
        if (st) {
          fills[rid] =
            partyFilter && st.dominantParty !== partyFilter ? "rgba(120,110,96,0.2)" : st.color;
          meta[rid] = {
            name: `${dispState} (${st.dominantParty} · ${st.totalStateSeats} RS seats)`,
            stateName: reg.name,
            stateCode: sc
          };
        }
      }
      onMapOverlayChange({ topology: null, fills, meta });
    }
  }, [mode, pcTopo, lsShard, acTopos, vsState, vsShard, rsShard, regionsIndex, partyFilter]);

  // Load historical winners for clicked Lok Sabha seat across recent/major years
  useEffect(() => {
    if (mode !== "lok-sabha" || !selectedRegionId || !selectedRegionId.startsWith("PC-") || !index) {
      setSeatHistory([]);
      return;
    }
    let cancelled = false;
    const recentYears = index.lokSabhaYears.slice(-6).reverse();
    Promise.all(
      recentYears.map(async (yr) => {
        try {
          const res = await fetch(`/data/elections/ls/${yr}.json`);
          if (!res.ok) return null;
          const d = (await res.json()) as ConstituencyShard;
          const s = d.seats[selectedRegionId];
          return s ? { year: yr, winner: s.winner, party: s.party, margin: s.margin } : null;
        } catch {
          return null;
        }
      })
    ).then((items) => {
      if (!cancelled) {
        setSeatHistory(items.filter((x): x is NonNullable<typeof x> => Boolean(x)));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mode, selectedRegionId, index]);

  const activeShard = mode === "lok-sabha" ? lsShard : mode === "vidhan-sabha" ? vsShard : null;
  const selectedSeat =
    activeShard && selectedRegionId ? activeShard.seats[selectedRegionId] ?? null : null;

  const selectedRsState = useMemo(() => {
    if (mode !== "rajya-sabha" || !rsShard || !selectedRegionId || !regionsIndex) return null;
    const reg = regionsIndex.regions[selectedRegionId];
    if (!reg) return null;
    const TELANGANA_DISTS = new Set([
      "IN-28-532", "IN-28-533", "IN-28-534", "IN-28-535", "IN-28-536",
      "IN-28-537", "IN-28-538", "IN-28-539", "IN-28-540", "IN-28-541"
    ]);
    const sc =
      rsShard.year >= 2014 && TELANGANA_DISTS.has(selectedRegionId)
        ? "IN-36"
        : reg.stateCode === "IN-99"
          ? "IN-01"
          : reg.stateCode;
    return rsShard.states[sc] ?? null;
  }, [mode, rsShard, selectedRegionId, regionsIndex]);

  const RS_PARTY_COLORS: Record<string, string> = {
    BJP: "#E09F3E",
    INC: "#4E88B8",
    AITC: "#5CA4A9",
    DMK: "#C95D63",
    AAP: "#4A7C59",
    BJD: "#6B9E78",
    YSRCP: "#4F86C6",
    BRS: "#B06F9B",
    BHRS: "#B06F9B",
    SP: "#D4634E",
    "CPI(M)": "#C84B31",
    CPI: "#D4634E",
    "JD(U)": "#6D9F71",
    RJD: "#5C8D5A",
    SHS: "#D97706",
    NCP: "#3B82F6",
    AIADMK: "#4D7C5F",
    TDP: "#EAB308",
    IND: "#8A8275"
  };

  const rsPartyTotals = useMemo(() => {
    if (!rsShard) return [];
    const totals: Record<string, { seats: number; color: string }> = {};
    for (const st of Object.values(rsShard.states)) {
      for (const [party, count] of Object.entries(st.partyTally)) {
        if (!totals[party]) {
          totals[party] = { seats: 0, color: RS_PARTY_COLORS[party] ?? "#8A8275" };
        }
        totals[party].seats += count;
      }
    }
    return Object.entries(totals).sort((a, b) => b[1].seats - a[1].seats);
  }, [rsShard]);

  if (collapsed) {
    return (
      <div className="pointer-events-auto">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-surface/95 px-3.5 text-xs font-semibold text-primary shadow-lg hover:bg-elevated"
        >
          ▶ Elections Explorer
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="ECI Elections Explorer"
      className="pointer-events-auto flex max-h-[75dvh] min-h-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-surface/95 p-4 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
          Elections Explorer
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Collapse Elections Explorer"
          className="min-h-11 rounded-lg px-2 text-xs text-muted hover:bg-subtle hover:text-primary"
        >
          Minimize
        </button>
      </div>

      {loadError && (
        <div role="alert" className="rounded-lg border border-[var(--border-strong)] bg-elevated px-3 py-2 text-xs text-primary">
          {loadError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-elevated p-1">
        {(
          [
            ["lok-sabha", "Lok Sabha"],
            ["vidhan-sabha", "Vidhan Sabha"],
            ["rajya-sabha", "Rajya Sabha"]
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setPartyFilter(null);
              setSeatHistory([]);
              setShowAllParties(false);
              onSelectRegion(null);
            }}
            className={`min-h-11 flex-1 rounded-lg px-2 text-xs font-semibold transition ${
              mode === m
                ? "bg-[var(--accent-primary)] text-[var(--text-inverse)]"
                : "text-secondary hover:bg-subtle hover:text-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "lok-sabha" && index && (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="ls-year-select" className="text-xs font-medium text-secondary">
            General Election
          </label>
          <select
            id="ls-year-select"
            value={lsYear}
            onChange={(e) => setLsYear(Number(e.target.value))}
            className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs font-semibold text-primary"
          >
            {index.lokSabhaYears.map((y) => (
              <option key={y} value={y}>
                {y} Lok Sabha
              </option>
            ))}
          </select>
        </div>
      )}

      {mode === "vidhan-sabha" && index && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="vs-state-select" className="mb-1 block text-xs text-muted">
              State / UT
            </label>
            <select
              id="vs-state-select"
              value={vsState}
              onChange={(e) => {
                setVsState(e.target.value);
                onSelectRegion(null);
              }}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-elevated px-2 text-xs font-semibold text-primary"
            >
              {Object.keys(index.vidhanSabha).map((sc) => (
                <option key={sc} value={sc}>
                  {index.stateNames[sc] ?? sc}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="vs-year-select" className="mb-1 block text-xs text-muted">
              Election Year
            </label>
            <select
              id="vs-year-select"
              value={vsYear}
              onChange={(e) => setVsYear(Number(e.target.value))}
              className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-elevated px-2 text-xs font-semibold text-primary"
            >
              {(index.vidhanSabha[vsState] ?? []).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {mode === "rajya-sabha" && index && (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="rs-year-select" className="text-xs font-medium text-secondary">
            Biennial Cycle
          </label>
          <select
            id="rs-year-select"
            value={rsYear}
            onChange={(e) => setRsYear(Number(e.target.value))}
            className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-elevated px-3 text-xs font-semibold text-primary"
          >
            {index.rajyaSabhaYears.map((y) => (
              <option key={y} value={y}>
                {y} Rajya Sabha (State Level)
              </option>
            ))}
          </select>
        </div>
      )}

      {activeShard && (
        <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-elevated/80 p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-accent">
              {activeShard.mappedCount}/{activeShard.totalSeats} seats mapped
            </span>
            <span className="rounded bg-surface px-2 py-0.5 text-xs text-muted">
              {activeShard.delimitation === "post-2008" ? "Post-2008 Polygons" : "Pre-2008 Historical"}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(() => {
              const sortedParties = Object.entries(activeShard.parties).sort(
                (a, b) => b[1].seats - a[1].seats
              );
              const visibleParties = showAllParties ? sortedParties : sortedParties.slice(0, 12);
              return (
                <>
                  {visibleParties.map(([party, info]) => (
                    <button
                      key={party}
                      type="button"
                      onClick={() => setPartyFilter((p) => (p === party ? null : party))}
                      className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                        partyFilter === party
                          ? "border-[var(--accent-primary)] bg-subtle text-primary"
                          : "border-[var(--border-subtle)] bg-surface text-secondary hover:text-primary"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: info.color }}
                      />
                      <span>{party}</span>
                      <span className="font-mono text-muted">{info.seats}</span>
                    </button>
                  ))}
                  {sortedParties.length > 12 && (
                    <button
                      type="button"
                      onClick={() => setShowAllParties((v) => !v)}
                      className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-surface px-2.5 text-xs font-medium text-accent hover:bg-subtle"
                    >
                      {showAllParties ? "Show fewer" : `+${sortedParties.length - 12} more`}
                    </button>
                  )}
                </>
              );
            })()}
          </div>

          {activeShard.unmappedSeats.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowUnmapped((v) => !v)}
                className="min-h-11 text-xs font-medium text-accent hover:underline"
              >
                {showUnmapped ? "Hide" : "Show"} {activeShard.unmappedSeats.length} Pre-2008 / Unmapped Seats
              </button>
              {showUnmapped && (
                <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-surface p-2 text-xs">
                  {activeShard.unmappedSeats.map((s, i) => (
                    <div
                      key={`${s.pcNo ?? s.acNo}-${i}`}
                      className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] py-1.5 last:border-b-0"
                    >
                      <span className="font-medium text-primary">
                        {s.pcName ?? s.acName} ({s.state})
                      </span>
                      <span className="shrink-0 font-mono text-accent">
                        {s.party} · {s.winner}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {selectedSeat && (
        <div className="space-y-2 rounded-xl border border-[var(--accent-primary)] bg-elevated p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-xs uppercase text-accent">
                {selectedSeat.pcName ? `PC #${selectedSeat.pcNo}` : `AC #${selectedSeat.acNo}`} · {selectedSeat.res}
              </p>
              <h3 className="font-display text-base font-semibold text-primary">
                {selectedSeat.pcName ?? selectedSeat.acName}
              </h3>
            </div>
            <span className="rounded bg-subtle px-2 py-0.5 font-mono text-xs font-semibold text-accent">
              {selectedSeat.party}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <dt className="text-muted">Winner</dt>
              <dd className="font-semibold text-primary">{selectedSeat.winner}</dd>
            </div>
            <div>
              <dt className="text-muted">Votes</dt>
              <dd className="font-mono text-primary">{selectedSeat.votes.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-muted">Runner-Up</dt>
              <dd className="text-secondary">
                {selectedSeat.runnerUp} ({selectedSeat.runnerParty})
              </dd>
            </div>
            <div>
              <dt className="text-muted">Margin / Turnout</dt>
              <dd className="font-mono text-secondary">
                +{selectedSeat.margin.toLocaleString()} · {selectedSeat.turnout}%
              </dd>
            </div>
          </dl>

          {seatHistory.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-2">
              <p className="mb-1 text-xs font-semibold text-muted">Seat History</p>
              <div className="space-y-1 text-xs">
                {seatHistory.map((h) => (
                  <div key={h.year} className="flex items-center justify-between gap-2">
                    <span className="font-mono text-muted">{h.year}</span>
                    <span className="truncate text-primary">{h.winner}</span>
                    <span className="shrink-0 font-mono text-accent">{h.party}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === "rajya-sabha" && rsShard && (
        <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-elevated/80 p-3">
          <p className="text-xs text-secondary">
            Rajya Sabha has no constituency polygons — click any State/UT on the map to inspect its {rsYear} delegation.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {rsPartyTotals.slice(0, 10).map(([party, info]) => (
              <button
                key={party}
                type="button"
                onClick={() => setPartyFilter((p) => (p === party ? null : party))}
                className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium ${
                  partyFilter === party
                    ? "border-[var(--accent-primary)] bg-subtle text-primary"
                    : "border-[var(--border-subtle)] bg-surface text-secondary"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: info.color }}
                />
                <span>{party}</span>
                <span className="font-mono text-muted">{info.seats}</span>
              </button>
            ))}
          </div>

          {selectedRsState && (
            <div className="mt-2 space-y-2 rounded-lg border border-[var(--accent-primary)] bg-surface p-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-primary">
                  {index?.stateNames[selectedRsState.stateCode] ?? selectedRsState.stateCode}
                </span>
                <span className="font-mono text-accent">
                  {selectedRsState.totalStateSeats} RS Seats · {selectedRsState.dominantParty}
                </span>
              </div>
              {selectedRsState.members.length > 0 ? (
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                  {selectedRsState.members.map((m, idx) => (
                    <li
                      key={`${m.elected_mp_name}-${idx}`}
                      className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] py-1 last:border-b-0"
                    >
                      <span className="text-primary">{m.elected_mp_name}</span>
                      <span className="shrink-0 font-mono text-accent">{m.party}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">
                  Dominant Party: {selectedRsState.dominantParty} ({selectedRsState.totalStateSeats} seats)
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {!selectedSeat && mode !== "rajya-sabha" && (
        <p className="text-xs text-muted">
          Click any constituency polygon on the map to inspect its ECI winner, party, votes, runner-up, and margin.
        </p>
      )}
    </aside>
  );
}
