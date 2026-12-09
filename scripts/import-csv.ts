import fs from "node:fs";
import path from "node:path";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function sanitizeCsvCell(val: string): string {
  const trimmed = val.trim();
  if (FORMULA_PREFIX.test(trimmed)) {
    throw new Error(`CSV formula injection rejected: "${trimmed}"`);
  }
  return trimmed;
}

function main() {
  const csvPath = process.argv[2];
  const outPath = process.argv[3];
  if (!csvPath || !outPath) {
    console.log("Usage: npm run import:csv -- <input.csv> <output-records.json>");
    return;
  }
  const lines = fs.readFileSync(path.resolve(csvPath), "utf-8").split(/\r?\n/).filter(Boolean);
  const headers = lines[0].split(",").map(sanitizeCsvCell);
  const records: Record<string, unknown> = {};

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map(sanitizeCsvCell);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });
    if (!row.regionId) continue;
    records[row.regionId] = {
      regionId: row.regionId,
      primaryCategoryId: row.categoryId || "default",
      summary: row.summary || "",
      tags: row.tags ? row.tags.split(";").map((t) => t.trim()) : [],
      details: {},
      sources: [
        {
          sourceId: row.sourceId || "majumdar-hcip",
          confidence: "medium"
        }
      ]
    };
  }

  fs.writeFileSync(path.resolve(outPath), JSON.stringify({ records }, null, 2));
  console.log(`import:csv wrote ${Object.keys(records).length} records to ${outPath}`);
}

main();
