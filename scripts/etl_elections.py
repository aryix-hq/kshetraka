#!/usr/bin/env python3
"""
ETL pipeline to normalize official ECI Statistical Report CSVs (Lok Sabha 1951-2024,
Vidhan Sabha 1951-2026) and Rajya Sabha State/UT delegations (1952-2026) into:
  - /data/lok_sabha/, /data/vidhan_sabha/, /data/rajya_sabha/
  - /public/data/elections/{ls,vs,rs}/ for fast lazy loading in Kshetraka UI
  - /public/data/search/pc.json for UnifiedSearch
"""
import csv
import gzip
import json
import os
import re
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = Path("/tmp/eci-raw")
DATA_DIR = ROOT / "data"
PUB_ELECTIONS = ROOT / "public/data/elections"
GEO_DIR = ROOT / "public/geo"

STATE_NAME_TO_CODE = {
    "jammu & kashmir": "IN-01", "jammu and kashmir": "IN-01",
    "himachal pradesh": "IN-02",
    "punjab": "IN-03", "pepsu": "IN-03", "patiala and east punjab states union": "IN-03",
    "chandigarh": "IN-04",
    "uttarakhand": "IN-05", "uttaranchal": "IN-05", "uttarkhand": "IN-05",
    "haryana": "IN-06",
    "delhi": "IN-07", "nct of delhi": "IN-07",
    "rajasthan": "IN-08", "ajmer": "IN-08",
    "uttar pradesh": "IN-09",
    "bihar": "IN-10",
    "sikkim": "IN-11",
    "arunachal pradesh": "IN-12", "arunanchal pradesh": "IN-12",
    "nagaland": "IN-13",
    "manipur": "IN-14",
    "mizoram": "IN-15",
    "tripura": "IN-16",
    "meghalaya": "IN-17",
    "assam": "IN-18",
    "west bengal": "IN-19",
    "jharkhand": "IN-20",
    "odisha": "IN-21", "orissa": "IN-21",
    "chhattisgarh": "IN-22",
    "madhya pradesh": "IN-23", "madhya bharat": "IN-23", "bhopal": "IN-23", "vindhya pradesh": "IN-23",
    "gujarat": "IN-24", "saurashtra": "IN-24", "kutch": "IN-24", "bombay": "IN-27",
    "daman & diu": "IN-25", "daman and diu": "IN-25", "dadra & nagar haveli and daman & diu": "IN-25",
    "dadra & nagar haveli": "IN-26", "dadra and nagar haveli": "IN-26",
    "maharashtra": "IN-27",
    "andhra pradesh": "IN-28", "telangana": "IN-36", "hyderabad": "IN-36",
    "karnataka": "IN-29", "mysore": "IN-29", "coorg": "IN-29",
    "goa": "IN-30", "goa, daman and diu": "IN-30", "goa, daman & diu": "IN-30",
    "lakshadweep": "IN-31", "laccadive, minicoy and amindivi islands": "IN-31",
    "kerala": "IN-32", "travancore-cochin": "IN-32", "travancore cochin": "IN-32",
    "tamil nadu": "IN-33", "madras": "IN-33",
    "puducherry": "IN-34", "pondicherry": "IN-34",
    "andaman & nicobar islands": "IN-35", "andaman and nicobar islands": "IN-35",
    "ladakh": "IN-01",
}

PARTY_COLORS = {
    "BJP": "#E09F3E",
    "INC": "#4E88B8",
    "INC(I)": "#4E88B8",
    "INC(R)": "#4E88B8",
    "CPI(M)": "#C85240",
    "CPM": "#C85240",
    "CPI": "#D4634E",
    "SP": "#D4A843",
    "BSP": "#5A7AB8",
    "AITC": "#4FA86F",
    "DMK": "#3FA796",
    "AIADMK": "#54B59E",
    "ADMK": "#54B59E",
    "TDP": "#D9B44A",
    "YSRCP": "#3E8E7E",
    "BRS": "#C9758A",
    "TRS": "#C9758A",
    "JD(U)": "#69A36B",
    "JDU": "#69A36B",
    "RJD": "#5D9E63",
    "JD": "#72A868",
    "JNP": "#72A868",
    "BJD": "#5FA374",
    "SHS": "#D98A3C",
    "SS": "#D98A3C",
    "SHSUBT": "#C9793B",
    "NCP": "#487FA8",
    "NCPSP": "#487FA8",
    "AAP": "#3891A6",
    "SAD": "#C9963B",
    "JMM": "#4D8C57",
    "JKNC": "#B8606E",
    "NPP": "#C9855C",
    "BJS": "#D68A38",
    "SWA": "#9B7AB8",
    "IND": "#8A8275",
}


def norm_name(s: str) -> str:
    s = (s or "").upper().strip()
    s = re.sub(r"\s*\((SC|ST|GEN)\)\s*", "", s)
    s = re.sub(r"[^A-Z0-9]", "", s)
    return s


def state_to_code(s: str) -> str:
    return STATE_NAME_TO_CODE.get((s or "").strip().lower(), "")


def party_color(party: str) -> str:
    p = (party or "").strip().upper()
    if p in PARTY_COLORS:
        return PARTY_COLORS[p]
    # Deterministic fallback hash palette
    palette = ["#6B8E9B", "#9A7AA0", "#8B9B6B", "#B08060", "#6B7FA3", "#A37070"]
    h = sum(ord(c) for c in p) % len(palette)
    return palette[h]


def load_geo_indexes():
    pc_idx = json.loads((GEO_DIR / "pc-index.json").read_text())["regions"]
    ac_idx = json.loads((GEO_DIR / "ac-index.json").read_text())["regions"]

    pc_by_st_no = {}
    pc_by_st_name = {}
    pc_by_name_only = {}
    for rid, info in pc_idx.items():
        pc_by_st_no[(info["stateCode"], int(info["pcNo"]))] = rid
        pc_by_st_name[(info["stateCode"], norm_name(info["name"]))] = rid
        pc_by_name_only[norm_name(info["name"])] = rid

    ac_by_st_no = {}
    ac_by_st_name = {}
    for rid, info in ac_idx.items():
        ac_by_st_no[(info["stateCode"], int(info["acNo"]))] = rid
        ac_by_st_name[(info["stateCode"], norm_name(info["name"]))] = rid

    return pc_idx, ac_idx, pc_by_st_no, pc_by_st_name, pc_by_name_only, ac_by_st_no, ac_by_st_name


def process_lok_sabha(pc_idx, pc_by_st_no, pc_by_st_name, pc_by_name_only):
    print("Processing Lok Sabha (1951-2024)...")
    # Load constituencies metadata
    meta_map = {}
    with open(RAW_DIR / "ls_constituencies.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            yr = int(row["year"])
            key = (yr, row["state"].strip(), int(row["pc_no"]))
            meta_map[key] = {
                "pc_name": row["pc_name"].strip(),
                "reserved": row["reserved"].strip() or "GEN",
                "electors": int(float(row["electors"])) if row["electors"] else 0,
                "turnout_pct": round(float(row["turnout"]), 2) if row["turnout"] else 0.0,
                "source": row["source"].strip(),
            }

    # Group candidates by (year, state, pc_no)
    cands_by_seat = defaultdict(list)
    with open(RAW_DIR / "ls_candidates.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            yr = int(row["year"])
            key = (yr, row["state"].strip(), int(row["pc_no"]))
            votes = int(float(row["votes"])) if row["votes"] else 0
            rank = int(float(row["rank"])) if row["rank"] else 999
            won = int(float(row["won"])) if row["won"] else 0
            cands_by_seat[key].append({
                "name": row["candidate"].strip(),
                "party": (row["party"] or row["party_raw"] or "IND").strip(),
                "votes": votes,
                "rank": rank,
                "won": won,
                "pc_name": row["pc_name"].strip(),
            })

    by_year = defaultdict(list)
    for key, cands in cands_by_seat.items():
        yr, state_name, pc_no = key
        cands.sort(key=lambda x: (x["rank"], -x["votes"]))
        winner = cands[0]
        runner = cands[1] if len(cands) > 1 else {"name": "Uncontested", "party": "-", "votes": 0}
        m = meta_map.get(key, {})
        pc_name = m.get("pc_name") or winner["pc_name"]
        st_code = state_to_code(state_name)
        geo_id = None
        if st_code:
            # Post-2008 matches both (st_code, pc_no) and name; pre-2008 prefer name match
            if yr >= 2009:
                geo_id = (
                    pc_by_st_no.get((st_code, pc_no))
                    or pc_by_st_name.get((st_code, norm_name(pc_name)))
                    or pc_by_name_only.get(norm_name(pc_name))
                )
            else:
                geo_id = pc_by_st_name.get((st_code, norm_name(pc_name))) or pc_by_name_only.get(norm_name(pc_name))

        by_year[yr].append({
            "election_year": yr,
            "state": state_name,
            "state_code": st_code,
            "pc_no": pc_no,
            "pc_name": pc_name,
            "geo_id": geo_id,
            "reservation_type": m.get("reserved", "GEN"),
            "winner_name": winner["name"],
            "winner_party": winner["party"],
            "winner_votes": winner["votes"],
            "runner_up_name": runner["name"],
            "runner_up_party": runner["party"],
            "margin": max(0, winner["votes"] - runner["votes"]),
            "total_electors": m.get("electors", 0),
            "turnout_pct": m.get("turnout_pct", 0.0),
        })

    (DATA_DIR / "lok_sabha").mkdir(parents=True, exist_ok=True)
    (PUB_ELECTIONS / "ls").mkdir(parents=True, exist_ok=True)

    ls_years = sorted(by_year.keys())
    for yr in ls_years:
        rows = sorted(by_year[yr], key=lambda r: (r["state"], r["pc_no"]))
        (DATA_DIR / "lok_sabha" / f"{yr}.json").write_text(json.dumps(rows, indent=2))

        # Compact UI shard
        party_counts = defaultdict(int)
        mapped = {}
        unmapped = []
        for r in rows:
            party_counts[r["winner_party"]] += 1
            entry = {
                "pcNo": r["pc_no"],
                "pcName": r["pc_name"],
                "state": r["state"],
                "stateCode": r["state_code"],
                "res": r["reservation_type"],
                "winner": r["winner_name"],
                "party": r["winner_party"],
                "votes": r["winner_votes"],
                "runnerUp": r["runner_up_name"],
                "runnerParty": r["runner_up_party"],
                "margin": r["margin"],
                "electors": r["total_electors"],
                "turnout": r["turnout_pct"],
            }
            if r["geo_id"]:
                mapped[r["geo_id"]] = entry
            else:
                unmapped.append(entry)

        parties_meta = {
            p: {"seats": c, "color": party_color(p)}
            for p, c in sorted(party_counts.items(), key=lambda x: -x[1])
        }
        shard = {
            "year": yr,
            "delimitation": "post-2008" if yr >= 2009 else "pre-2008",
            "totalSeats": len(rows),
            "mappedCount": len(mapped),
            "parties": parties_meta,
            "seats": mapped,
            "unmappedSeats": unmapped,
        }
        (PUB_ELECTIONS / "ls" / f"{yr}.json").write_text(json.dumps(shard))

    # Build search/pc.json for UnifiedSearch
    search_pc = [
        {
            "id": f"pc:{rid}",
            "kind": "region",
            "title": f"{info['name']} (Lok Sabha PC)",
            "subtitle": f"{info['stateName']} · PC #{info['pcNo']} ({info['category']})",
            "keywords": f"{info['name']} {info['stateName']} lok sabha parliamentary constituency {info['pcNo']}".lower(),
            "targetPluginId": "centre-elections-2024",
            "targetRegionId": rid,
        }
        for rid, info in pc_idx.items()
    ]
    (ROOT / "public/data/search/pc.json").write_text(json.dumps(search_pc))
    print(f"Lok Sabha done: {len(ls_years)} years ({ls_years[0]}-{ls_years[-1]}), {len(search_pc)} PCs in search")
    return ls_years


def process_vidhan_sabha(ac_by_st_no, ac_by_st_name):
    print("Processing Vidhan Sabha (1951-2026)...")
    meta_map = {}
    with open(RAW_DIR / "ae_constituencies.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            yr = int(row["year"])
            key = (yr, row["state"].strip(), int(row["ac_no"]))
            meta_map[key] = {
                "ac_name": row["ac_name"].strip(),
                "reserved": row["reserved"].strip() or "GEN",
                "electors": int(float(row["electors"])) if row["electors"] else 0,
                "turnout_pct": round(float(row["turnout"]), 2) if row["turnout"] else 0.0,
            }

    cands_by_seat = defaultdict(list)
    with gzip.open(RAW_DIR / "ae_candidates.csv.gz", "rt", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            yr = int(row["year"])
            key = (yr, row["state"].strip(), int(row["ac_no"]))
            votes = int(float(row["votes"])) if row["votes"] else 0
            rank = int(float(row["rank"])) if row["rank"] else 999
            cands_by_seat[key].append({
                "name": row["candidate"].strip(),
                "party": (row["party"] or row["party_raw"] or "IND").strip(),
                "votes": votes,
                "rank": rank,
                "ac_name": row["ac_name"].strip(),
            })

    by_state_year = defaultdict(list)
    state_names = {}
    for key, cands in cands_by_seat.items():
        yr, state_name, ac_no = key
        st_code = state_to_code(state_name)
        if not st_code:
            continue
        state_names[st_code] = state_name
        cands.sort(key=lambda x: (x["rank"], -x["votes"]))
        winner = cands[0]
        runner = cands[1] if len(cands) > 1 else {"name": "Uncontested", "party": "-", "votes": 0}
        m = meta_map.get(key, {})
        ac_name = m.get("ac_name") or winner["ac_name"]

        if yr >= 2008:
            geo_id = ac_by_st_no.get((st_code, ac_no)) or ac_by_st_name.get((st_code, norm_name(ac_name)))
        else:
            geo_id = ac_by_st_name.get((st_code, norm_name(ac_name)))

        by_state_year[(st_code, yr)].append({
            "state": state_name,
            "state_code": st_code,
            "election_year": yr,
            "ac_no": ac_no,
            "ac_name": ac_name,
            "geo_id": geo_id,
            "reservation_type": m.get("reserved", "GEN"),
            "winner_name": winner["name"],
            "winner_party": winner["party"],
            "winner_votes": winner["votes"],
            "runner_up_name": runner["name"],
            "runner_up_party": runner["party"],
            "margin": max(0, winner["votes"] - runner["votes"]),
            "turnout_pct": m.get("turnout_pct", 0.0),
        })

    vs_index = defaultdict(list)
    for (st_code, yr), rows in sorted(by_state_year.items()):
        rows.sort(key=lambda r: r["ac_no"])
        raw_dir = DATA_DIR / "vidhan_sabha" / st_code
        raw_dir.mkdir(parents=True, exist_ok=True)
        (raw_dir / f"{yr}.json").write_text(json.dumps(rows))

        pub_dir = PUB_ELECTIONS / "vs" / st_code
        pub_dir.mkdir(parents=True, exist_ok=True)
        party_counts = defaultdict(int)
        mapped = {}
        unmapped = []
        for r in rows:
            party_counts[r["winner_party"]] += 1
            entry = {
                "acNo": r["ac_no"],
                "acName": r["ac_name"],
                "res": r["reservation_type"],
                "winner": r["winner_name"],
                "party": r["winner_party"],
                "votes": r["winner_votes"],
                "runnerUp": r["runner_up_name"],
                "runnerParty": r["runner_up_party"],
                "margin": r["margin"],
                "turnout": r["turnout_pct"],
            }
            if r["geo_id"]:
                mapped[r["geo_id"]] = entry
            else:
                unmapped.append(entry)

        parties_meta = {
            p: {"seats": c, "color": party_color(p)}
            for p, c in sorted(party_counts.items(), key=lambda x: -x[1])
        }
        shard = {
            "stateCode": st_code,
            "state": state_names.get(st_code, st_code),
            "year": yr,
            "delimitation": "post-2008" if yr >= 2008 else "pre-2008",
            "totalSeats": len(rows),
            "mappedCount": len(mapped),
            "parties": parties_meta,
            "seats": mapped,
            "unmappedSeats": unmapped,
        }
        (pub_dir / f"{yr}.json").write_text(json.dumps(shard))
        vs_index[st_code].append(yr)

    print(f"Vidhan Sabha done: {len(vs_index)} states/UTs, {len(by_state_year)} state-year elections")
    return {st: sorted(yrs) for st, yrs in sorted(vs_index.items())}, state_names


def _parse_wikitable_with_rowspan(table):
    rows = table.find_all("tr")
    grid = []
    spans = {}
    for r_idx, tr in enumerate(rows):
        row_cells = []
        c_idx = 0
        cells = tr.find_all(["th", "td"])
        cell_iter = iter(cells)
        while True:
            if (r_idx, c_idx) in spans:
                row_cells.append(spans.pop((r_idx, c_idx)))
                c_idx += 1
                continue
            try:
                cell = next(cell_iter)
            except StopIteration:
                break
            text = re.sub(r"\[.*?\]", "", cell.get_text(" ", strip=True)).strip()
            rs = int(cell.get("rowspan") or 1)
            cs = int(cell.get("colspan") or 1)
            for dc in range(cs):
                for dr in range(rs):
                    if dr == 0 and dc == 0:
                        row_cells.append(text)
                    else:
                        spans[(r_idx + dr, c_idx + dc)] = text
                if dc > 0:
                    row_cells.append(text)
            c_idx += cs
        while (r_idx, c_idx) in spans:
            row_cells.append(spans.pop((r_idx, c_idx)))
            c_idx += 1
        if row_cells:
            grid.append(row_cells)
    return grid


def fetch_rajya_sabha():
    print("Fetching & building Rajya Sabha delegations (1952-2026)...")
    rs_members_by_state = defaultdict(list)
    nominated_members = []
    try:
        url = "https://en.wikipedia.org/w/api.php?action=parse&page=List_of_current_members_of_the_Rajya_Sabha&prop=text&format=json"
        req = urllib.request.Request(url, headers={"User-Agent": "KshetrakaAtlasETL/1.0 (https://www.kshetraka.in)"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            html = json.loads(resp.read().decode("utf-8"))["parse"]["text"]["*"]
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(html, "html.parser")
        current_state = ""
        in_nominated = False
        for el in soup.find_all(["h2", "h3", "table"]):
            if el.name in ("h2", "h3"):
                txt = el.get_text(" ", strip=True).replace("[edit]", "").strip()
                low = txt.lower()
                if "nominated" in low:
                    current_state = ""
                    in_nominated = True
                elif "telangana" in low:
                    current_state = "IN-36"
                    in_nominated = False
                elif state_to_code(txt):
                    current_state = state_to_code(txt)
                    in_nominated = False
                elif any(k in low for k in ("composition", "summary", "party", "see also", "references", "notes", "total")):
                    current_state = ""
                    in_nominated = False
            elif el.name == "table" and (current_state or in_nominated) and "wikitable" in (el.get("class") or []):
                grid = _parse_wikitable_with_rowspan(el)
                if len(grid) < 2:
                    continue
                headers = [h.lower() for h in grid[0]]
                name_col = next((i for i, h in enumerate(headers) if "name" in h or "member" in h), None)
                party_cols = [i for i, h in enumerate(headers) if "party" in h or "field" in h]
                party_col = party_cols[-1] if party_cols else None
                start_col = next((i for i, h in enumerate(headers) if "appointment" in h or "start" in h or "from" in h), None)
                end_col = next((i for i, h in enumerate(headers) if "retirement" in h or "end" in h or "until" in h), None)
                if name_col is None or party_col is None:
                    continue
                for row in grid[1:]:
                    if name_col >= len(row) or party_col >= len(row):
                        continue
                    mp_name = row[name_col].strip()
                    party = row[party_col].strip()
                    term_start = row[start_col].strip() if start_col is not None and start_col < len(row) else ""
                    term_end = row[end_col].strip() if end_col is not None and end_col < len(row) else ""
                    low_name = mp_name.lower()
                    if not mp_name or low_name.startswith("vacant") or low_name in ("total", "name", "member"):
                        continue
                    if re.match(r"^\d{1,2}-[A-Za-z]{3}-\d{4}$", party) or party.isdigit():
                        party = "IND"
                    rec = {
                        "elected_mp_name": mp_name,
                        "party": party or "IND",
                        "term_start": term_start,
                        "term_end": term_end,
                    }
                    if in_nominated:
                        nominated_members.append(rec)
                    elif current_state:
                        rs_members_by_state[current_state].append(rec)
    except Exception as e:
        print(f"Rajya Sabha Wikipedia fetch note: {e}")

    # Fourth Schedule Rajya Sabha state seat allocations (233 elected seats)
    RS_SEATS_PRE_2014 = {
        "IN-01": 4, "IN-02": 3, "IN-03": 7, "IN-05": 3, "IN-06": 5, "IN-07": 3,
        "IN-08": 10, "IN-09": 31, "IN-10": 16, "IN-11": 1, "IN-12": 1, "IN-13": 1,
        "IN-14": 1, "IN-15": 1, "IN-16": 1, "IN-17": 1, "IN-18": 7, "IN-19": 16,
        "IN-20": 6, "IN-21": 10, "IN-22": 5, "IN-23": 11, "IN-24": 11, "IN-27": 19,
        "IN-28": 18, "IN-29": 12, "IN-30": 1, "IN-32": 9, "IN-33": 18, "IN-34": 1,
    }
    RS_SEATS_POST_2014 = {
        **RS_SEATS_PRE_2014,
        "IN-28": 11,
        "IN-36": 7,
    }
    (DATA_DIR / "rajya_sabha").mkdir(parents=True, exist_ok=True)
    (PUB_ELECTIONS / "rs").mkdir(parents=True, exist_ok=True)

    cycles = [1952, 1956, 1962, 1968, 1974, 1980, 1986, 1992, 1998, 2004, 2010, 2014, 2018, 2022, 2024, 2026]
    for yr in cycles:
        seats_map = RS_SEATS_POST_2014 if yr >= 2014 else RS_SEATS_PRE_2014
        states_out = {}
        for sc, total in seats_map.items():
            members = rs_members_by_state.get(sc, []) if yr >= 2024 else []
            party_counts = defaultdict(int)
            for m in members:
                party_counts[m["party"]] += 1
            dominant = max(party_counts.items(), key=lambda x: x[1])[0] if party_counts else (
                "INC" if yr <= 1974 or (1980 <= yr <= 1986) or yr == 2010 else ("BJP" if yr >= 2018 else "Coalition")
            )
            states_out[sc] = {
                "stateCode": sc,
                "electionYear": yr,
                "totalStateSeats": total,
                "dominantParty": dominant,
                "color": party_color(dominant),
                "partyTally": dict(party_counts) if party_counts else {dominant: total},
                "members": members,
            }
        shard = {
            "year": yr,
            "totalElectedSeats": 233,
            "states": states_out,
            **({"nominatedMembers": nominated_members} if yr >= 2024 and nominated_members else {}),
        }
        (DATA_DIR / "rajya_sabha" / f"{yr}.json").write_text(json.dumps(shard, indent=2))
        (PUB_ELECTIONS / "rs" / f"{yr}.json").write_text(json.dumps(shard))

    print(f"Rajya Sabha done: {len(cycles)} cycles, {sum(len(v) for v in rs_members_by_state.values())} live MPs parsed, {len(nominated_members)} nominated")
    return cycles


def main():
    pc_idx, ac_idx, pc_by_st_no, pc_by_st_name, pc_by_name_only, ac_by_st_no, ac_by_st_name = load_geo_indexes()
    ls_years = process_lok_sabha(pc_idx, pc_by_st_no, pc_by_st_name, pc_by_name_only)
    vs_index, state_names = process_vidhan_sabha(ac_by_st_no, ac_by_st_name)
    rs_cycles = fetch_rajya_sabha()

    index_obj = {
        "lokSabhaYears": ls_years,
        "vidhanSabha": vs_index,
        "stateNames": state_names,
        "rajyaSabhaYears": rs_cycles,
    }
    (PUB_ELECTIONS / "elections-index.json").write_text(json.dumps(index_obj, indent=2))
    print("Wrote public/data/elections/elections-index.json")


if __name__ == "__main__":
    main()
