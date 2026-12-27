import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./shared";

function main() {
  const slug = process.argv[2];
  const mode = process.argv[3] === "time-series" ? "time-series" : "evergreen";
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    console.log("Usage: npm run new:plugin -- <slug> [evergreen|time-series]");
    return;
  }

  const targetDir = path.join(ROOT, "src", "plugins", "themes", slug);
  if (fs.existsSync(targetDir)) {
    throw new Error(`Plugin already exists at ${targetDir}`);
  }
  fs.mkdirSync(targetDir, { recursive: true });

  const manifest = {
    id: slug,
    domain: slug,
    temporalMode: mode,
    name: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    description: `Curated regional dataset for ${slug}.`,
    ...(mode === "time-series" ? { year: 2026, snapshotDate: "2026-01-01" } : {}),
    cardLayout: "thematic-kv",
    licenseMetadata: {
      licenseCode: "CC-BY-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution: "Kshetraka Atlas Curators",
      shareAlikeRequired: false
    },
    sources: [{ sourceId: "majumdar-hcip", confidence: "high" }]
  };

  const data = {
    coverageMode: "partial",
    categories: {
      default: { categoryId: "default", label: "Primary Category", paletteToken: "peacock-teal" }
    },
    records: {}
  };

  fs.writeFileSync(path.join(targetDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(targetDir, "data.json"), JSON.stringify(data, null, 2));
  console.log(`new:plugin scaffolded src/plugins/themes/${slug}/ (pure JSON)`);
  console.log(`\nNew Plugin Checklist:`);
  console.log(`  1. Populate manifest.json & data.json with valid Census 2011 regionIds and citations.`);
  console.log(`  2. Generate Study Notes via n8n (automation/n8n-universal-exam-notes.json) into src/data/study-notes/${slug}__<item>.json.`);
  console.log(`  3. Run: npm run verify:notes && npm run verify:all && npm run qa:themes`);
  console.log(`  4. Confirm new /layer/${slug} and /notes/${slug}/* entries appear in dist/sitemap.xml.`);
}

main();
