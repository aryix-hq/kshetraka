import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./shared";

function main() {
  const geoDir = path.join(ROOT, "public", "geo");
  if (!fs.existsSync(geoDir)) {
    console.log("verify:geo skipped (Phase 0 baseline — public/geo/ pending shapefile ingestion)");
    return;
  }
  const topoFiles = fs.readdirSync(geoDir).filter((f) => f.endsWith(".topo.json"));
  for (const f of topoFiles) {
    const size = fs.statSync(path.join(geoDir, f)).size;
    if (size > 1.5 * 1024 * 1024) {
      throw new Error(`TopoJSON ${f} exceeds 1.5 MB cap (${size} bytes)`);
    }
  }
  console.log(`verify:geo passed (${topoFiles.length} TopoJSON files checked)`);
}

main();
