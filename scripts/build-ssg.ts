import fs from "node:fs";
import path from "node:path";
import type { PluginsCatalogFile } from "../src/types/plugin";
import { buildStudyNotes } from "./build-notes";
import { readJson, ROOT } from "./shared";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeJsonLd(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function buildShell(
  templateHtml: string,
  opts: { title: string; description: string; canonicalPath: string; jsonLd: unknown; gscToken?: string }
): string {
  const safeTitle = escapeHtml(opts.title);
  const safeDesc = escapeHtml(opts.description);
  const canonicalUrl = escapeHtml(`https://www.kshetraka.in${opts.canonicalPath}`);
  const gscMeta = opts.gscToken
    ? `<meta name="google-site-verification" content="${escapeHtml(opts.gscToken)}" />`
    : "";
  const robotsMeta =
    opts.canonicalPath === "/404"
      ? `<meta name="robots" content="noindex, nofollow" />`
      : `<meta name="robots" content="index, follow" />`;
  const extraHead = `
    <link rel="canonical" href="${canonicalUrl}" />
    ${robotsMeta}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Kshetraka Atlas" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="https://www.kshetraka.in/og-image.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="https://www.kshetraka.in/og-image.png" />
    ${gscMeta}
    <script type="application/ld+json">${escapeJsonLd(opts.jsonLd)}</script>
  `;

  return templateHtml
    .replace(/<link\s+rel="canonical"[^>]*>\s*/i, "")
    .replace(/<meta\s+name="robots"[^>]*>\s*/gi, "")
    .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="twitter:[^"]+"[^>]*>\s*/gi, "")
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, "")
    .replace(/<title>.*?<\/title>/, () => `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/, () => `<meta name="description" content="${safeDesc}" />`)
    .replace("</head>", () => `${extraHead}\n  </head>`);
}

function main() {
  const distDir = path.join(ROOT, "dist");
  const indexHtmlPath = path.join(distDir, "index.html");
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error("dist/index.html missing — run vite build first");
  }
  const templateHtml = fs.readFileSync(indexHtmlPath, "utf-8");
  const catalog = readJson<PluginsCatalogFile>(path.join(ROOT, "public", "data", "plugins-catalog.json"));
  const gscToken = process.env.VITE_GSC_VERIFICATION || undefined;

  const routes: Array<{
    file: string;
    canonicalPath: string;
    title: string;
    description: string;
    jsonLd: unknown;
  }> = [
    {
      file: "explore.html",
      canonicalPath: "/explore",
      title: "Explore the Map — Kshetraka Atlas",
      description: "Interactive blank-canvas map of India's 641 districts.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebApplication", name: "Kshetraka Atlas Map" }
    },
    {
      file: "sources.html",
      canonicalPath: "/sources",
      title: "Authoritative Sources & Bibliography — Kshetraka Atlas",
      description: "Verifiable Tier 1 and Tier 2 geospatial, historical, and cultural sources.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Sources — Kshetraka Atlas" }
    },
    {
      file: "privacy.html",
      canonicalPath: "/privacy",
      title: "Privacy & DPDP Compliance — Kshetraka Atlas",
      description: "Zero-PII architecture, DPDP Act 2023 notice, and Grievance Officer details.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Privacy — Kshetraka Atlas" }
    },
    {
      file: "support.html",
      canonicalPath: "/support",
      title: "Commercial Support & Sponsorships — Kshetraka Atlas",
      description: "Support open-source Indian cartography and cultural datasets via ARYIX.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Support — Kshetraka Atlas" }
    },
    {
      file: "correct-data.html",
      canonicalPath: "/correct-data",
      title: "Request a Data Correction — Kshetraka Atlas",
      description: "Submit factual corrections or missing district records under CC BY 4.0.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Correct Data — Kshetraka Atlas" }
    },
    {
      file: "quiz.html",
      canonicalPath: "/quiz",
      title: "Daily India Atlas Quiz — Kshetraka Atlas",
      description: "Test your knowledge of India's culture, history, rivers, and earth sciences in 5 daily questions.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "Daily Quiz — Kshetraka Atlas" }
    },
    {
      file: "mcp.html",
      canonicalPath: "/mcp",
      title: "MCP Server & Usage Guide — Kshetraka Atlas",
      description: "Connect AI agents and developer tools to Kshetraka Atlas via the stateless JSON-RPC 2.0 MCP endpoint (/api/mcp).",
      jsonLd: { "@context": "https://schema.org", "@type": "WebAPI", name: "Kshetraka Atlas MCP Server", url: "https://www.kshetraka.in/api/mcp" }
    },
    {
      file: "404.html",
      canonicalPath: "/404",
      title: "Page Not Found — Kshetraka Atlas",
      description: "The requested map route could not be found.",
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "404 — Kshetraka Atlas" }
    }
  ];

  for (const p of catalog.plugins) {
    const csvExists = fs.existsSync(path.join(ROOT, "public", "data", "exports", `${p.id}.csv`));
    const distributions: Array<Record<string, string>> = [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: `https://www.kshetraka.in/data/plugins/${p.id}.json`
      }
    ];
    if (csvExists) {
      distributions.push({
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: `https://www.kshetraka.in/data/exports/${p.id}.csv`
      });
    }
    const baseDataset = (canonicalPath: string): Record<string, unknown> => ({
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: p.name,
      description: p.description,
      url: `https://www.kshetraka.in${canonicalPath}`,
      license: p.licenseMetadata.licenseUrl,
      isAccessibleForFree: true,
      creator: {
        "@type": "Organization",
        name: "ARYIX",
        url: "https://www.aryix.co.in/"
      },
      spatialCoverage: {
        "@type": "Place",
        name: "India"
      },
      ...(p.year ? { temporalCoverage: String(p.year) } : {}),
      ...(p.keywords && p.keywords.length > 0 ? { keywords: p.keywords } : {}),
      distribution: distributions
    });

    routes.push({
      file: path.join("layer", `${p.id}.html`),
      canonicalPath: `/layer/${p.id}`,
      title: `${p.name} — Kshetraka Atlas`,
      description: p.description,
      jsonLd: baseDataset(`/layer/${p.id}`)
    });
    if (p.domain === "polities" && p.year) {
      routes.push({
        file: path.join("year", `${p.year}.html`),
        canonicalPath: `/year/${p.year}`,
        title: `${p.name} — Kshetraka Atlas`,
        description: p.description,
        jsonLd: baseDataset(`/year/${p.year}`)
      });
    }
  }

  const urls: string[] = ["https://www.kshetraka.in/"];
  for (const r of routes) {
    const outPath = path.join(distDir, r.file);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buildShell(templateHtml, { ...r, gscToken }));
    if (r.file !== "404.html") {
      urls.push(`https://www.kshetraka.in${r.canonicalPath}`);
    }
  }

  const noteEntries = buildStudyNotes(distDir);
  if (noteEntries.length > 0) {
    urls.push("https://www.kshetraka.in/notes");
    for (const n of noteEntries) {
      urls.push(`https://www.kshetraka.in${n.url}`);
    }
  }

  const uniqueUrls = Array.from(new Set(urls));
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueUrls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join("\n")}\n</urlset>\n`;
  fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemapXml);

  const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>https://www.kshetraka.in/sitemap.xml</loc></sitemap>\n</sitemapindex>\n`;
  fs.writeFileSync(path.join(distDir, "sitemap-index.xml"), sitemapIndexXml);

  console.log(`build:ssg generated ${routes.length} flat HTML shells + sitemap-index.xml`);
}

main();
