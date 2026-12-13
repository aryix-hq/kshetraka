import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { readJson, ROOT, walkFiles } from "./shared";

function main() {
  const routesPath = path.join(ROOT, "public", "_routes.json");
  const routes = readJson<{ version: number; include: string[]; exclude: string[] }>(routesPath);
  if (routes.version !== 1 || routes.include.length !== 1 || routes.include[0] !== "/api/*" || routes.exclude.length !== 0) {
    throw new Error("public/_routes.json must strictly match {version:1, include:[\"/api/*\"], exclude:[]}");
  }

  const distDir = path.join(ROOT, "dist");
  if (!fs.existsSync(distDir)) {
    throw new Error("dist/ does not exist — run npm run build before verify:bundle");
  }
  const files = walkFiles(distDir);
  if (files.length >= 15000) {
    throw new Error(`dist/ file count (${files.length}) approaches Cloudflare Pages 20,000 limit`);
  }

  let totalGzipJs = 0;
  for (const file of files) {
    if (file.endsWith(".js")) {
      totalGzipJs += zlib.gzipSync(fs.readFileSync(file)).length;
    }
  }
  if (totalGzipJs > 350 * 1024) {
    throw new Error(`Compressed JS bundle (${totalGzipJs} bytes) exceeds 350 KB budget`);
  }

  const atlasIndexPath = path.join(distDir, "data", "atlas-index.json");
  if (fs.existsSync(atlasIndexPath)) {
    const gz = zlib.gzipSync(fs.readFileSync(atlasIndexPath)).length;
    if (gz > 25 * 1024) {
      throw new Error(`atlas-index.json (${gz} bytes gz) exceeds 25 KB budget`);
    }
  }
  const searchCorePath = path.join(distDir, "data", "search-core.json");
  if (fs.existsSync(searchCorePath)) {
    const gz = zlib.gzipSync(fs.readFileSync(searchCorePath)).length;
    if (gz > 45 * 1024) {
      throw new Error(`search-core.json (${gz} bytes gz) exceeds 45 KB budget`);
    }
  }
  console.log(`verify:bundle passed (${files.length} files, ${(totalGzipJs / 1024).toFixed(1)} KB gzipped JS)`);
}

main();
