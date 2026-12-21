import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./shared";

function main() {
  const errors: string[] = [];
  const electionsDir = path.join(ROOT, "public", "data", "elections");

  // 1. Validate Lok Sabha shards (ls/*.json)
  const lsDir = path.join(electionsDir, "ls");
  let lsCount = 0;
  for (const file of fs.readdirSync(lsDir).sort()) {
    if (!file.endsWith(".json")) continue;
    lsCount++;
    const data = JSON.parse(fs.readFileSync(path.join(lsDir, file), "utf-8"));
    if (data.mappedCount === 0) {
      errors.push(`ls/${file}: mappedCount is 0`);
    }
    for (const [gid, seat] of Object.entries<any>(data.seats ?? {})) {
      if (typeof seat.party === "string" && (/\d{2}-[A-Za-z]{3}-\d{4}/.test(seat.party) || /^\d+$/.test(seat.party))) {
        errors.push(`ls/${file} ${gid}: invalid party "${seat.party}"`);
      }
      if (typeof seat.winner === "string" && seat.winner.includes("CANDIDATE NAME")) {
        errors.push(`ls/${file} ${gid}: leaked PDF header in winner`);
      }
    }
  }

  // 2. Validate Vidhan Sabha shards (vs/*/*.json)
  const vsDir = path.join(electionsDir, "vs");
  let vsCount = 0;
  for (const st of fs.readdirSync(vsDir).sort()) {
    const stDir = path.join(vsDir, st);
    if (!fs.statSync(stDir).isDirectory()) continue;
    for (const file of fs.readdirSync(stDir).sort()) {
      if (!file.endsWith(".json")) continue;
      vsCount++;
      const data = JSON.parse(fs.readFileSync(path.join(stDir, file), "utf-8"));
      if (st === "IN-28" && (file === "2019.json" || file === "2024.json") && data.totalSeats !== 175) {
        errors.push(`vs/${st}/${file}: expected 175 post-2014 AP seats, got ${data.totalSeats}`);
      }
      if (st === "IN-36" && (file === "2018.json" || file === "2023.json") && data.mappedCount !== 119) {
        errors.push(`vs/${st}/${file}: expected 119 mapped Telangana seats, got ${data.mappedCount}`);
      }
      for (const [gid, seat] of Object.entries<any>(data.seats ?? {})) {
        for (const f of ["acName", "winner", "runnerUp"]) {
          if (typeof seat[f] === "string" && seat[f].includes("CANDIDATE NAME")) {
            errors.push(`vs/${st}/${file} ${gid}: leaked PDF header in ${f}`);
          }
        }
      }
    }
  }

  // 3. Validate Rajya Sabha shards (rs/*.json)
  const rsDir = path.join(electionsDir, "rs");
  let rsCount = 0;
  for (const file of fs.readdirSync(rsDir).sort()) {
    if (!file.endsWith(".json")) continue;
    rsCount++;
    const data = JSON.parse(fs.readFileSync(path.join(rsDir, file), "utf-8"));
    for (const [sc, stateObj] of Object.entries<any>(data.states ?? {})) {
      const tallySum = Object.values<number>(stateObj.partyTally ?? {}).reduce((a, b) => a + b, 0);
      if (tallySum !== stateObj.totalStateSeats) {
        errors.push(`rs/${file} ${sc}: partyTally sum (${tallySum}) !== totalStateSeats (${stateObj.totalStateSeats})`);
      }
      for (const m of stateObj.members ?? []) {
        if (typeof m.party === "string" && (/\d{2}-[A-Za-z]{3}-\d{4}/.test(m.party) || /^\d+$/.test(m.party))) {
          errors.push(`rs/${file} ${sc}: invalid party "${m.party}" for ${m.elected_mp_name}`);
        }
      }
    }
  }

  // 4. Validate AC & PC TopoJSON feat.id === properties.regionId alignment
  const acDir = path.join(ROOT, "public", "geo", "ac");
  let geoCount = 0;
  for (const file of fs.readdirSync(acDir).sort()) {
    if (!file.endsWith(".topo.json")) continue;
    geoCount++;
    const topo = JSON.parse(fs.readFileSync(path.join(acDir, file), "utf-8"));
    const objKey = Object.keys(topo.objects ?? {})[0];
    for (const g of topo.objects?.[objKey]?.geometries ?? []) {
      const pid = g.properties?.regionId;
      if (pid && g.id && g.id !== pid) {
        errors.push(`geo/ac/${file}: feat.id (${g.id}) !== properties.regionId (${pid})`);
      }
    }
  }

  if (errors.length > 0) {
    console.error("verify:elections FAILED:\n" + errors.slice(0, 40).map((e) => `  - ${e}`).join("\n"));
    if (errors.length > 40) console.error(`  ... and ${errors.length - 40} more`);
    process.exit(1);
  }

  console.log(`verify:elections passed (${lsCount} LS, ${vsCount} VS, ${rsCount} RS shards, ${geoCount} AC TopoJSONs)`);
}

main();
