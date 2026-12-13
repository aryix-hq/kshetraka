# Reusable n8n Research & Data Population Pipeline

Kshetraka includes a topic-agnostic n8n workflow blueprint at [`automation/n8n/kshetraka-research-populate-workflow.json`](../automation/n8n/kshetraka-research-populate-workflow.json) for researching, extracting, validating, and populating new datasets (such as `stones-and-rocks`, `mines-and-minerals`, `textiles`, `festivals`, or expanding `food`/`crops`).

## Pipeline Architecture

1. **Topic & Regions Trigger (`POST /webhook/kshetraka-ingest`)**: Accepts a JSON payload with the target `topic`, `sourceId`, `allowedCategories`, and `regions[]`.
2. **Loop Regions (`SplitInBatches`)**: Processes one district/region at a time to keep source fetches polite and LLM extraction focused.
3. **Fetch Official / Reference Source**: Retrieves Tier 1 / Tier 2 reference material (GSI, Survey of India, MoES, Ministry of Culture, or Wikipedia summary API).
4. **Sanitize & Shield Untrusted Input**: Strips markup and wraps external text in `<<<UNTRUSTED_EXTERNAL_INPUT>>>` boundaries.
5. **Ollama Structured Extractor**: Uses local Ollama (`http://127.0.0.1:11434/api/generate`, `qwen2.5-coder:14b`, `format: "json"`) at `$0` cloud token cost to emit a clean `summary`, `tags`, `details`, and `keywords`.
6. **Schema & Citation Guard**: Enforces field length limits, checks against banned placeholder strings, and attaches verified `sources[]` citations.
7. **Assemble Dataset Records**: Outputs the merged `records` map ready to write into `src/plugins/themes/<domain>/data.json`.

## Example Trigger Payload

```json
{
  "topic": "Indian Minerals & Mines",
  "sourceId": "gsi-home",
  "defaultCategoryId": "metallic-ores",
  "allowedCategories": ["coal-lignite", "metallic-ores", "industrial-minerals"],
  "regions": [
    {
      "regionId": "IN-20-355",
      "query": "Dhanbad Jharia Coalfield",
      "sourceUrl": "https://en.wikipedia.org/api/rest_v1/page/summary/Jharia_coalfield"
    }
  ]
}
```

## Post-Population Verification & Audio Synthesis

After writing the generated records into `src/plugins/themes/<domain>/data.json`, synthesize domain-namespaced audio clips and run the full verification suite:

```bash
python3 scripts/generate-tts.py --engine auto --refine-ollama
npm run verify:all
```
