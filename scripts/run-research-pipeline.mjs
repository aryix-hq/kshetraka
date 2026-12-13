#!/usr/bin/env node
/**
 * Local CLI runner mirroring `automation/n8n/kshetraka-research-populate-workflow.json`.
 * Executes: Fetch Source -> Sanitize & Shield -> Ollama Structured Extractor -> Schema Guard -> Merge into data.json
 */
import fs from "node:fs";
import path from "node:path";

const BANNED = /acme corp|dummy company|john doe|test@example\.com/i;

async function fetchSourceText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "KshetrakaAtlasBot/1.0 (https://www.kshetraka.in)" }
  });
  if (!res.ok) throw new Error(`Source fetch failed (${res.status}): ${url}`);
  const data = await res.json();
  const raw = data.extract || data.description || JSON.stringify(data);
  const clean = String(raw).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 3800);
  return `<<<UNTRUSTED_EXTERNAL_INPUT>>>\n${clean}\n<<<END_UNTRUSTED_EXTERNAL_INPUT>>>`;
}

async function extractWithOllama(region, job, sanitizedSource) {
  const prompt = [
    `Extract a clean, factual Kshetraka Atlas record for region ${region.regionId} (${region.query}) on topic "${job.topic}".`,
    `Allowed primaryCategoryId values: ${JSON.stringify(job.allowedCategories)}.`,
    `Return ONLY valid JSON with keys: primaryCategoryId, summary (concise 1-sentence, max 170 chars), tags (array of 2-4 strings), details (object with 2 short string fields like dish and origin).`,
    `Source text:\n${sanitizedSource}`
  ].join("\n");

  const res = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "qwen2.5-coder:14b",
      format: "json",
      stream: false,
      prompt
    })
  });
  if (!res.ok) throw new Error(`Ollama error (${res.status})`);
  const payload = await res.json();
  return JSON.parse(payload.response || "{}");
}

async function main() {
  const jobPath = process.argv[2];
  if (!jobPath) {
    console.error("Usage: node scripts/run-research-pipeline.mjs <job.json>");
    process.exit(1);
  }
  const job = JSON.parse(fs.readFileSync(jobPath, "utf8"));
  const dataPath = path.resolve("src/plugins/themes", job.domain, "data.json");
  const dataJson = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  dataJson.records = dataJson.records || {};

  let added = 0;
  for (const region of job.regions) {
    try {
      const shielded = await fetchSourceText(region.sourceUrl);
      const parsed = await extractWithOllama(region, job, shielded);
      if (!parsed.summary || BANNED.test(parsed.summary)) {
        console.warn(`Skipping ${region.regionId}: invalid summary`);
        continue;
      }
      const cat = job.allowedCategories.includes(parsed.primaryCategoryId)
        ? parsed.primaryCategoryId
        : job.defaultCategoryId;

      dataJson.records[region.regionId] = {
        primaryCategoryId: cat,
        summary: String(parsed.summary).slice(0, 220),
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 4).map(String) : [],
        details: typeof parsed.details === "object" && parsed.details ? parsed.details : {},
        sources: [{ sourceId: job.sourceId || "majumdar-hcip", confidence: "high" }]
      };
      added += 1;
      console.log(`+ ${region.regionId} (${region.query}): ${dataJson.records[region.regionId].summary}`);
    } catch (err) {
      console.warn(`! ${region.regionId}: ${err.message}`);
    }
  }

  fs.writeFileSync(dataPath, JSON.stringify(dataJson, null, 2) + "\n");
  console.log(`Pipeline complete: populated ${added}/${job.regions.length} records into ${dataPath}`);
}

main();
