import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./shared";

interface StudyNote {
  schemaVersion: string;
  pluginId: string;
  regionId: string;
  reviewStatus: string;
  header: {
    title: string;
    category: string;
    location: string;
    designation: string;
    liveMapUrl: string;
  };
  quickFacts: Record<string, string>;
  executiveSummary: string[];
  historyTimeline: Array<{ era: string; event: string }>;
  deepDive: { label: string; points: string[] };
  comparisonTable: Array<Record<string, string>>;
  folkloreTraditions: {
    isHistoricalFact: boolean;
    disclaimer: string;
    entries: string[];
  };
  conservationAndCurrentAffairs: string[];
  examTakeaways: {
    rapidRecall: string[];
    traps: string[];
    prelimsMcqs: Array<{ q: string; options: string[]; answer: string }>;
    mainsPrompt: string;
  };
  sources: Array<{ name: string; url: string }>;
  videoReferences: Array<{ title: string; channel: string; note: string; searchUrl: string }>;
}

export interface NotesIndexEntry {
  pluginId: string;
  regionId: string;
  slug: string;
  title: string;
  category: string;
  location: string;
  url: string;
}

const esc = (s: unknown): string =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const escJsonLd = (obj: unknown): string =>
  JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

function renderNoteHtml(note: StudyNote, canonicalPath: string): string {
  const canonicalUrl = `https://www.kshetraka.in${canonicalPath}`;
  const title = `${note.header.title} — Study Notes & PDF | Kshetraka Atlas`;
  const desc = `${note.header.title} (${note.header.location}): ${note.executiveSummary[0] ?? ""}`.slice(0, 160);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: `${note.header.title} — Exam Notes & Essay`,
        description: desc,
        url: canonicalUrl,
        publisher: { "@type": "Organization", name: "ARYIX", url: "https://www.aryix.co.in/" },
        license: "https://creativecommons.org/licenses/by/4.0/"
      },
      {
        "@type": "FAQPage",
        mainEntity: note.examTakeaways.prelimsMcqs.map((m) => ({
          "@type": "Question",
          name: m.q,
          acceptedAnswer: { "@type": "Answer", text: m.answer }
        }))
      }
    ]
  };

  const qf = Object.entries(note.quickFacts)
    .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`)
    .join("");
  const es = note.executiveSummary.map((x) => `<li>${esc(x)}</li>`).join("");
  const tl = note.historyTimeline
    .map((t) => `<li><strong>${esc(t.era)}:</strong> ${esc(t.event)}</li>`)
    .join("");
  const dd = note.deepDive.points.map((x) => `<li>${esc(x)}</li>`).join("");
  const cols = note.comparisonTable[0] ? Object.keys(note.comparisonTable[0]) : [];
  const cmpHead = cols.map((c) => `<th>${esc(c)}</th>`).join("");
  const cmpRows = note.comparisonTable
    .map((r) => `<tr>${cols.map((c) => `<td>${esc(r[c])}</td>`).join("")}</tr>`)
    .join("");
  const lore = note.folkloreTraditions.entries.map((x) => `<li>${esc(x)}</li>`).join("");
  const cons = note.conservationAndCurrentAffairs.map((x) => `<li>${esc(x)}</li>`).join("");
  const rr = note.examTakeaways.rapidRecall.map((x) => `<li>${esc(x)}</li>`).join("");
  const traps = note.examTakeaways.traps.map((x) => `<li>${esc(x)}</li>`).join("");
  const mcqs = note.examTakeaways.prelimsMcqs
    .map(
      (m, i) =>
        `<div class="mcq"><strong>Q${i + 1}.</strong> ${esc(m.q)}<br><small>Options: ${m.options
          .map(esc)
          .join(" · ")} — <em>Answer: ${esc(m.answer)}</em></small></div>`
    )
    .join("");
  const srcs = note.sources
    .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a></li>`)
    .join("");
  const vids = note.videoReferences
    .map(
      (v) =>
        `<li><strong>${esc(v.title)}</strong> (${esc(v.channel)}) — ${esc(v.note)} · <a href="${esc(
          v.searchUrl
        )}" target="_blank" rel="noopener noreferrer">Watch on YouTube →</a></li>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <meta name="description" content="${esc(desc)}" />
  <meta name="robots" content="index, follow" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:image" content="https://www.kshetraka.in/og-image.png" />
  <script type="application/ld+json">${escJsonLd(jsonLd)}</script>
  <script src="/gtm-init.js"></script>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PZWKHGGG"></script>
  <link rel="stylesheet" href="/notes.css" />
  <script src="/notes.js" defer></script>
</head>
<body>
  <nav class="toolbar" aria-label="Study note actions">
    <div>
      <a href="/notes">← All Study Notes</a>
      <a href="${esc(note.header.liveMapUrl)}">Open on Map</a>
    </div>
    <button type="button" id="print-note-btn">Print / Save as PDF</button>
  </nav>
  <article class="note">
    <header class="hdr">
      <div class="meta">Kshetraka Atlas · ${esc(note.header.category)}</div>
      <h1>${esc(note.header.title)}</h1>
      <p class="sub">${esc(note.header.location)} · ${esc(note.header.designation)}</p>
      <a class="cta" href="${esc(note.header.liveMapUrl)}">Explore on Interactive Map →</a>
    </header>
    <table>${qf}</table>
    <h2>Executive Summary (30-Second Read)</h2><ul>${es}</ul>
    <h2>1. Origin, Historical Evolution &amp; Timeline</h2><ul>${tl}</ul>
    <h2>2. ${esc(note.deepDive.label)}</h2><ul>${dd}</ul>
    ${cols.length > 0 ? `<h2>3. Comparative Reference</h2><table class="cmp"><thead><tr>${cmpHead}</tr></thead><tbody>${cmpRows}</tbody></table>` : ""}
    <aside class="lore"><div class="badge">${esc(note.folkloreTraditions.disclaimer)}</div><ul>${lore}</ul></aside>
    <h2>5. Conservation &amp; Current Affairs</h2><ul>${cons}</ul>
    <h2>6. UPSC / State PSC Exam Takeaways</h2>
    <h3>Rapid Recall</h3><ul>${rr}</ul>
    <h3>Common Exam Traps</h3><ul>${traps}</ul>
    <h3>Practice MCQs</h3>${mcqs}
    <p><strong>Mains Prompt:</strong> ${esc(note.examTakeaways.mainsPrompt)}</p>
    <h2>7. Sources &amp; Video References</h2>
    <ul>${srcs}</ul>
    <h3>Curated Video References (External Links Only)</h3>
    <ul>${vids}</ul>
    <footer>CC BY 4.0 · Live Map: <a href="${esc(note.header.liveMapUrl)}">${esc(note.header.liveMapUrl)}</a> · Report an error on GitHub Issues</footer>
  </article>
</body>
</html>\n`;
}

function renderIndexHtml(entries: NotesIndexEntry[]): string {
  const cards = entries
    .map(
      (e) => `<a class="card" href="${esc(e.url)}">
        <div class="meta">${esc(e.pluginId)}</div>
        <strong>${esc(e.title)}</strong>
        <span class="sub">${esc(e.location)}</span>
      </a>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Study Notes &amp; Printable PDFs — Kshetraka Atlas</title>
  <link rel="canonical" href="https://www.kshetraka.in/notes" />
  <meta name="description" content="Free UPSC & State PSC study notes with verified history, folklore disclaimers, MCQs, and 1-click A4 Print-to-PDF layouts." />
  <meta name="robots" content="index, follow" />
  <script src="/gtm-init.js"></script>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PZWKHGGG"></script>
  <link rel="stylesheet" href="/notes.css" />
</head>
<body>
  <nav class="toolbar" aria-label="Directory navigation">
    <a href="/">← Kshetraka Home</a>
    <a href="/explore">Explore Interactive Map →</a>
  </nav>
  <main class="note">
    <header class="hdr">
      <div class="meta">Kshetraka Atlas · Beta Collection</div>
      <h1>Study Notes &amp; Printable PDFs</h1>
      <p class="sub">Verified history, clearly labeled oral traditions, and UPSC/State PSC rapid-recall sheets — open any note to read or click Print / Save as PDF.</p>
    </header>
    <div class="grid">${cards}</div>
    <footer>CC BY 4.0 · Stewarded by ARYIX · More notes roll out continuously across all 89 layers.</footer>
  </main>
</body>
</html>\n`;
}

export function buildStudyNotes(distDir: string): NotesIndexEntry[] {
  const notesDir = path.join(ROOT, "src", "data", "study-notes");
  if (!fs.existsSync(notesDir)) return [];

  const files = fs.readdirSync(notesDir).filter((f) => f.endsWith(".json")).sort();
  const entries: NotesIndexEntry[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(notesDir, file), "utf-8");
    const note = JSON.parse(raw) as StudyNote;
    const base = file.replace(/\.json$/, "");
    const parts = base.split("__");
    const pluginId = note.pluginId || parts[0];
    const slug = parts[1] || base;
    const canonicalPath = `/notes/${pluginId}/${slug}`;

    const outPath = path.join(distDir, "notes", pluginId, `${slug}.html`);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, renderNoteHtml(note, canonicalPath), "utf-8");

    entries.push({
      pluginId,
      regionId: note.regionId,
      slug,
      title: note.header.title,
      category: note.header.category,
      location: note.header.location,
      url: canonicalPath
    });
  }

  const indexHtml = renderIndexHtml(entries);
  fs.mkdirSync(path.join(distDir, "notes"), { recursive: true });
  fs.writeFileSync(path.join(distDir, "notes", "index.html"), indexHtml, "utf-8");
  fs.writeFileSync(path.join(distDir, "notes.html"), indexHtml, "utf-8");

  const publicDataDir = path.join(ROOT, "public", "data");
  fs.mkdirSync(publicDataDir, { recursive: true });
  fs.writeFileSync(
    path.join(publicDataDir, "notes-index.json"),
    JSON.stringify({ updatedAt: "2026-12-27", notes: entries }, null, 2) + "\n",
    "utf-8"
  );

  console.log(`build:notes generated ${entries.length} study note HTML pages + /notes directory + notes-index.json`);
  return entries;
}
