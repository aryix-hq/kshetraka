import fs from "node:fs";
import path from "node:path";

export const ROOT = process.cwd();
export const PLUGINS_DIR = path.join(ROOT, "src", "plugins");
export const SOURCES_PATH = path.join(ROOT, "src", "data", "sources.json");
export const MEDIA_LOCK_PATH = path.join(ROOT, "src", "data", "media-lock.json");

export function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
}

export function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

export function findPluginDirs(): string[] {
  if (!fs.existsSync(PLUGINS_DIR)) return [];
  return walkFiles(PLUGINS_DIR)
    .filter((f) => path.basename(f) === "manifest.json")
    .map((f) => path.dirname(f));
}

export function isStrictHttpsUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") return false;
    return true;
  } catch {
    return false;
  }
}
