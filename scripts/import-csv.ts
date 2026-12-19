import fs from "node:fs";
import path from "node:path";

const FORMULA_PREFIX = /^[=+@\t\r]|^-[A-Za-z(]/;

function sanitizeCsvCell(val: string): string {
  const trimmed = val.trim();
  if (FORMULA_PREFIX.test(trimmed)) {
    throw new Error(`CSV formula injection rejected: "${trimmed}"`);
  }
  return trimmed;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(sanitizeCsvCell(cell));
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(sanitizeCsvCell(cell));
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(sanitizeCsvCell(cell));
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(sanitizeCsvCell(cell));
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.length > 0));
}

function main() {
  const csvPath = process.argv[2];
  const outPath = process.argv[3];
  if (!csvPath || !outPath) {
    console.log("Usage: npm run import:csv -- <input.csv> <output-records.json>");
    return;
  }

  const regionsIdxPath = path.resolve("public", "geo", "regions-index.json");
  const validRegions = new Set<string>();
  if (fs.existsSync(regionsIdxPath)) {
    const idx = JSON.parse(fs.readFileSync(regionsIdxPath, "utf-8")) as {
      regions?: Record<string, unknown>;
    };
    for (const k of Object.keys(idx.regions ?? {})) validRegions.add(k);
  }

  const rows = parseCsvRows(fs.readFileSync(path.resolve(csvPath), "utf-8"));
  if (rows.length < 2) {
    throw new Error("CSV must include a header row and at least one data row");
  }
  const headers = rows[0];
  const records: Record<string, unknown> = {};

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });
    if (!row.regionId) continue;
    if (
      validRegions.size > 0 &&
      !validRegions.has(row.regionId) &&
      !/^(ZONE|POLITY)-/.test(row.regionId)
    ) {
      throw new Error(`Row ${i + 1}: unknown regionId "${row.regionId}"`);
    }
    records[row.regionId] = {
      primaryCategoryId: row.categoryId || "default",
      summary: row.summary || "",
      tags: row.tags ? row.tags.split(";").map((t) => t.trim()).filter(Boolean) : [],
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
