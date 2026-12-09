import fs from "node:fs";
import path from "node:path";
import type { SearchIndexEntry, StoryInfographic } from "../src/types/plugin";
import { readJson, ROOT, walkFiles } from "./shared";

const MAX_STORY_BYTES = 25 * 1024;

function main() {
  const srcStoriesDir = path.join(ROOT, "src", "data", "stories");
  const outStoriesDir = path.join(ROOT, "public", "data", "stories");
  fs.mkdirSync(outStoriesDir, { recursive: true });

  const storySearchEntries: SearchIndexEntry[] = [];
  const files = walkFiles(srcStoriesDir).filter((f) => f.endsWith(".json"));

  for (const file of files) {
    const story = readJson<StoryInfographic>(file);
    const minified = JSON.stringify(story);
    if (Buffer.byteLength(minified, "utf-8") > MAX_STORY_BYTES) {
      throw new Error(`Story ${story.storyId} exceeds 25 KB lightweight cap`);
    }
    fs.writeFileSync(path.join(outStoriesDir, `${story.storyId}.json`), minified);

    storySearchEntries.push({
      id: `story:${story.storyId}`,
      kind: "story",
      title: story.title,
      subtitle: `${story.narrativeKind} story · ${story.domain}`,
      keywords: [story.title.toLowerCase(), ...(story.keywords ?? []).map((k) => k.toLowerCase())],
      targetRegionId: story.regionId,
      targetPluginId: story.domain,
      targetStoryId: story.storyId
    });
  }

  fs.writeFileSync(
    path.join(ROOT, "public", "data", "search-stories.json"),
    JSON.stringify(storySearchEntries)
  );
  console.log(`build:stories emitted ${files.length} stories + ${storySearchEntries.length} search entries`);
}

main();
