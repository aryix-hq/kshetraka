import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./shared";

interface StudyNote {
  pluginId?: string;
  regionId?: string;
  header?: { title?: string; category?: string; location?: string; liveMapUrl?: string };
  quickFacts?: Record<string, string>;
  executiveSummary?: string[];
  historyTimeline?: Array<{ era?: string; event?: string }>;
  deepDive?: { label?: string; points?: string[] };
  folkloreTraditions?: { isHistoricalFact?: boolean; disclaimer?: string; entries?: string[] };
  examTakeaways?: {
    rapidRecall?: string[];
    traps?: string[];
    prelimsMcqs?: Array<{ q?: string; options?: string[]; answer?: string }>;
    mainsPrompt?: string;
  };
  sources?: Array<{ name?: string; url?: string }>;
  videoReferences?: Array<{ title?: string; channel?: string; searchUrl?: string }>;
}

const DUMMY_RE = /\b(lorem ipsum|todo|tbd|example\.com|john doe|acme corp)\b/i;

function main() {
  const notesDir = path.join(ROOT, "src", "data", "study-notes");
  if (!fs.existsSync(notesDir)) {
    console.log("verify:notes skipped (no src/data/study-notes directory)");
    return;
  }

  const catalog = JSON.parse(
    fs.readFileSync(path.join(ROOT, "public", "data", "plugins-catalog.json"), "utf-8")
  ) as { plugins: Array<{ id: string }> };
  const pluginIds = new Set(catalog.plugins.map((p) => p.id));

  const regionsIdx = JSON.parse(
    fs.readFileSync(path.join(ROOT, "public", "geo", "regions-index.json"), "utf-8")
  ) as { regions: Record<string, { name: string }> };

  const files = fs.readdirSync(notesDir).filter((f) => f.endsWith(".json")).sort();
  const seenKeys = new Set<string>();
  const errors: string[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(notesDir, file), "utf-8");
    let note: StudyNote;
    try {
      note = JSON.parse(raw) as StudyNote;
    } catch {
      errors.push(`${file}: invalid JSON`);
      continue;
    }

    if (DUMMY_RE.test(raw)) {
      errors.push(`${file}: contains placeholder/dummy text`);
    }

    const base = file.replace(/\.json$/, "");
    if (seenKeys.has(base)) errors.push(`${file}: duplicate note key`);
    seenKeys.add(base);

    const pid = note.pluginId ?? "";
    const rid = note.regionId ?? "";
    if (!pluginIds.has(pid)) {
      errors.push(`${file}: unknown pluginId "${pid}"`);
      continue;
    }
    if (!regionsIdx.regions[rid]) {
      errors.push(`${file}: unknown regionId "${rid}" in regions-index.json`);
      continue;
    }

    const pluginDataPath = path.join(ROOT, "public", "data", "plugins", `${pid}.json`);
    if (fs.existsSync(pluginDataPath)) {
      const pData = JSON.parse(fs.readFileSync(pluginDataPath, "utf-8")) as {
        records?: Record<string, unknown>;
      };
      if (!pData.records?.[rid]) {
        errors.push(
          `${file}: regionId "${rid}" (${regionsIdx.regions[rid].name}) is NOT mapped inside public/data/plugins/${pid}.json`
        );
      }
    }

    const expectedMapUrl = `https://www.kshetraka.in/explore?theme=${pid}&region=${rid}`;
    if (note.header?.liveMapUrl !== expectedMapUrl) {
      errors.push(`${file}: liveMapUrl "${note.header?.liveMapUrl}" != "${expectedMapUrl}"`);
    }

    if (Object.keys(note.quickFacts ?? {}).length < 4) {
      errors.push(`${file}: quickFacts needs >= 4 entries`);
    }
    if ((note.executiveSummary ?? []).length < 2) {
      errors.push(`${file}: executiveSummary needs >= 2 bullets`);
    }
    if ((note.historyTimeline ?? []).length < 2) {
      errors.push(`${file}: historyTimeline needs >= 2 entries`);
    }
    if ((note.deepDive?.points ?? []).length < 2) {
      errors.push(`${file}: deepDive.points needs >= 2 entries`);
    }
    if (note.folkloreTraditions?.isHistoricalFact !== false || !note.folkloreTraditions?.disclaimer) {
      errors.push(`${file}: folkloreTraditions must set isHistoricalFact: false and include disclaimer`);
    }
    const mcqs = note.examTakeaways?.prelimsMcqs ?? [];
    if (mcqs.length !== 3) {
      errors.push(`${file}: expected exactly 3 prelimsMcqs, found ${mcqs.length}`);
    }
    if (!note.examTakeaways?.mainsPrompt) {
      errors.push(`${file}: missing examTakeaways.mainsPrompt`);
    }
    if ((note.sources ?? []).length < 2) {
      errors.push(`${file}: needs >= 2 authoritative sources`);
    }
    for (const s of note.sources ?? []) {
      if (!s.url || !/^https:\/\//.test(s.url)) {
        errors.push(`${file}: source "${s.name}" missing valid https:// URL`);
      }
    }
    if ((note.videoReferences ?? []).length < 1) {
      errors.push(`${file}: needs >= 1 external videoReference`);
    }
  }

  if (errors.length > 0) {
    console.error("verify:notes FAILED:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`verify:notes passed (${files.length} study notes strictly verified against plugin mappings & citations)`);
}

main();
