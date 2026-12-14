#!/usr/bin/env python3
"""
Phase 4 Repeatable Theme ETL:
1. Filters & ingests concrete, verified dishes and art/culture traditions from
   automation/n8n/homp-extracted.json into food & art-forms datasets (strictly excluding
   negative filler or non-concrete blurbs).
2. Emits state-partitioned lazy theme shards at public/data/themes/<domain>/<stateCode>.json.
"""
import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REGIONS_IDX = json.loads((ROOT / "public/geo/regions-index.json").read_text())["regions"]
HOMP_PATH = ROOT / "automation/n8n/homp-extracted.json"

STOP_PHRASES = (
    "rather than",
    "not a culinary",
    "not known for",
    "no specific",
    "popular tourist destination",
    "unable to",
    "unavailable",
    "n/a",
)


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def build_district_lookup():
    by_state_name = {}
    by_name = {}
    for rid, info in REGIONS_IDX.items():
        st = norm(info["stateName"])
        nm = norm(info["name"])
        by_state_name[(st, nm)] = rid
        if nm not in by_name:
            by_name[nm] = rid
    return by_state_name, by_name


def is_concrete(text: str) -> bool:
    t = (text or "").strip()
    if len(t) < 40 or len(t) > 360:
        return False
    low = t.lower()
    return not any(p in low for p in STOP_PHRASES)


def ingest_homp():
    if not HOMP_PATH.exists():
        print("homp-extracted.json not found; skipping HOMP ingestion")
        return 0, 0
    raw = json.loads(HOMP_PATH.read_text())
    entries = raw if isinstance(raw, list) else raw.get("results", raw.get("episodes", raw.get("items", [])))
    by_state_name, by_name = build_district_lookup()

    food_path = ROOT / "src/plugins/themes/food/data.json"
    art_path = ROOT / "src/plugins/themes/art-forms/data.json"
    food_data = json.loads(food_path.read_text())
    art_data = json.loads(art_path.read_text())

    food_cats = list(food_data["categories"].keys())
    art_cats = list(art_data["categories"].keys())

    added_food = 0
    added_art = 0
    src_homp = [{"sourceId": "ndtv-homp", "pageOrSection": "NDTV Good Times — Highway on My Plate (Rocky & Mayur)", "confidence": "medium"}]

    for ep in entries:
        if not isinstance(ep, dict):
            continue
        place = str(ep.get("place") or "").strip()
        state = str(ep.get("state") or "").strip()
        if not place:
            continue
        rid = by_state_name.get((norm(state), norm(place))) or by_name.get(norm(place))
        if not rid or rid not in REGIONS_IDX:
            continue

        sc = REGIONS_IDX[rid]["stateCode"]
        food_summary = str(ep.get("foodSummary") or "").strip()
        if rid not in food_data["records"] and is_concrete(food_summary):
            default_cat = (
                food_data.get("stateDefaults", {}).get(sc, {}).get("primaryCategoryId")
                or food_cats[0]
            )
            tags = [str(t).strip() for t in (ep.get("tags") or []) if isinstance(t, str) and t.strip()][:4]
            if not tags:
                tags = [place, state or "Regional"]
            food_data["records"][rid] = {
                "primaryCategoryId": default_cat,
                "summary": food_summary,
                "tags": tags,
                "details": {
                    "origin": f"{place}, {REGIONS_IDX[rid]['stateName']}",
                    "dish": tags[0],
                },
                "sources": src_homp,
            }
            added_food += 1

        art_note = str(ep.get("artCultureNote") or "").strip()
        if rid not in art_data["records"] and is_concrete(art_note):
            default_cat = (
                art_data.get("stateDefaults", {}).get(sc, {}).get("primaryCategoryId")
                or art_cats[0]
            )
            art_data["records"][rid] = {
                "primaryCategoryId": default_cat,
                "summary": art_note,
                "tags": [place, "Culture & Craft"],
                "details": {
                    "tradition": place,
                    "region": REGIONS_IDX[rid]["stateName"],
                },
                "sources": src_homp,
            }
            added_art += 1

    food_path.write_text(json.dumps(food_data, indent=2) + "\n")
    art_path.write_text(json.dumps(art_data, indent=2) + "\n")
    print(f"HOMP ETL: +{added_food} food records (total {len(food_data['records'])}), +{added_art} art-forms records (total {len(art_data['records'])})")
    return added_food, added_art


def emit_state_theme_shards():
    theme_files = [
        ("food", ROOT / "src/plugins/themes/food/data.json"),
        ("art-forms", ROOT / "src/plugins/themes/art-forms/data.json"),
        ("landmarks", ROOT / "src/plugins/themes/landmarks/data.json"),
        ("crops", ROOT / "src/plugins/themes/crops/data.json"),
        ("soils-of-india", ROOT / "src/plugins/earth-sciences/soils-of-india/data.json"),
        ("stones-and-rocks", ROOT / "src/plugins/earth-sciences/stones-and-rocks/data.json"),
        ("mines-and-minerals", ROOT / "src/plugins/earth-sciences/mines-and-minerals/data.json"),
        ("wildlife-and-fauna", ROOT / "src/plugins/earth-sciences/wildlife-and-fauna/data.json"),
        ("birds-of-india", ROOT / "src/plugins/earth-sciences/birds-of-india/data.json"),
        ("vegetation-and-forests", ROOT / "src/plugins/earth-sciences/vegetation-and-forests/data.json"),
        ("industries-of-india", ROOT / "src/plugins/themes/industries-of-india/data.json"),
        ("rivers", ROOT / "src/plugins/rivers/evergreen/data.json"),
        ("languages", ROOT / "src/plugins/languages/2011/data.json"),
    ]
    total_shards = 0
    for domain, path in theme_files:
        d = json.loads(path.read_text())
        by_state = defaultdict(dict)
        for rid, rec in (d.get("records") or {}).items():
            sc = REGIONS_IDX.get(rid, {}).get("stateCode") or rid[:5]
            by_state[sc][rid] = rec
        out_dir = ROOT / "public/data/themes" / domain
        out_dir.mkdir(parents=True, exist_ok=True)
        for sc, recs in by_state.items():
            (out_dir / f"{sc}.json").write_text(json.dumps({"stateCode": sc, "records": recs}))
            total_shards += 1
    print(f"State theme shards: wrote {total_shards} shards across {len(theme_files)} themes")


def main():
    ingest_homp()
    emit_state_theme_shards()


if __name__ == "__main__":
    main()
