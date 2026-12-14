import fs from "node:fs";
import path from "node:path";

function main() {
  const manifestPath = path.resolve(process.cwd(), "src/data/audioManifest.json");
  const outDir = path.resolve(process.cwd(), "public/data/audio");
  fs.mkdirSync(outDir, { recursive: true });

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Record<string, string>;
  const byDomain: Record<string, Record<string, string>> = {};

  for (const [key, url] of Object.entries(manifest)) {
    let domain = "misc";
    if (key.startsWith("stop-")) {
      // stop-<domain>-IN-XX-XXX
      const m = key.match(/^stop-(.+)-IN-\d{2}-\d{3}$/);
      if (m) domain = m[1];
    } else if (key.startsWith("state-")) {
      // state-<domain>-IN-XX
      const m = key.match(/^state-(.+)-IN-\d{2}$/);
      if (m) domain = m[1];
    } else if (key.startsWith("polities-")) {
      domain = "polities";
    } else if (key.startsWith("centre-elections-")) {
      domain = "centre-elections";
    } else if (key.startsWith("state-elections-")) {
      domain = "state-elections";
    }

    if (!byDomain[domain]) byDomain[domain] = {};
    byDomain[domain][key] = url;
  }

  for (const [domain, entries] of Object.entries(byDomain)) {
    fs.writeFileSync(path.join(outDir, `${domain}.json`), JSON.stringify(entries));
  }
  console.log(
    `build-audio-shards: wrote ${Object.keys(byDomain).length} domain audio shards (${Object.keys(manifest).length} clips)`
  );
}

main();
