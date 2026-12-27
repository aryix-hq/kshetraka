import fs from "node:fs";
import path from "node:path";

const EXPORT_PLUGINS = [
  "gi-tags",
  "unesco-heritage",
  "temples-and-shrines",
  "historic-battles",
  "food"
] as const;

function csvCell(val: unknown): string {
  const s = String(val ?? "").replace(/\r?\n/g, " ").trim();
  if (s.includes(",") || s.includes('"')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function main() {
  const root = process.cwd();
  const outDir = path.join(root, "public", "data", "exports");
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Master catalog CSV
  const catalogPath = path.join(root, "public", "data", "plugins-catalog.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8")) as {
    plugins: Array<{
      id: string;
      name: string;
      domain: string;
      temporalMode: string;
      year?: number;
      licenseMetadata?: { licenseCode?: string };
      dataUrl: string;
    }>;
  };
  const catLines = ["id,name,domain,temporalMode,year,license,dataUrl"];
  for (const p of catalog.plugins) {
    catLines.push(
      [
        csvCell(p.id),
        csvCell(p.name),
        csvCell(p.domain),
        csvCell(p.temporalMode),
        csvCell(p.year ?? ""),
        csvCell(p.licenseMetadata?.licenseCode ?? "CC BY 4.0"),
        csvCell(p.dataUrl)
      ].join(",")
    );
  }
  fs.writeFileSync(path.join(outDir, "catalog.csv"), catLines.join("\n") + "\n", "utf8");

  // 2. Key dataset CSV exports
  for (const pluginId of EXPORT_PLUGINS) {
    const srcPath = path.join(root, "public", "data", "plugins", `${pluginId}.json`);
    if (!fs.existsSync(srcPath)) continue;
    const ds = JSON.parse(fs.readFileSync(srcPath, "utf8")) as {
      records?: Record<
        string,
        {
          categoryId?: string;
          summary?: string;
          tags?: string[];
          sources?: Array<{ sourceId?: string }>;
          media?: Array<{ url?: string; license?: { licenseCode?: string } }>;
        }
      >;
    };
    const lines = ["regionId,stateCode,categoryId,summary,tags,sources,imageUrl,imageLicense"];
    for (const [rid, rec] of Object.entries(ds.records ?? {})) {
      if (!rec || typeof rec !== "object" || Array.isArray(rec)) continue;
      lines.push(
        [
          csvCell(rid),
          csvCell(rid.slice(0, 5)),
          csvCell(rec.categoryId ?? ""),
          csvCell(rec.summary ?? ""),
          csvCell((rec.tags ?? []).join("; ")),
          csvCell((rec.sources ?? []).map((s) => s.sourceId ?? "").filter(Boolean).join("; ")),
          csvCell(rec.media?.[0]?.url ?? ""),
          csvCell(rec.media?.[0]?.license?.licenseCode ?? "")
        ].join(",")
      );
    }
    fs.writeFileSync(path.join(outDir, `${pluginId}.csv`), lines.join("\n") + "\n", "utf8");
  }

  console.log(`build:exports wrote catalog.csv + ${EXPORT_PLUGINS.length} dataset CSVs to public/data/exports/`);
}

main();
