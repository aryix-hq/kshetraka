#!/usr/bin/env python3
"""
Local Zero-Token TTS Audio Generator for Kshetraka Atlas.
Supports:
  - Kokoro-82M (`kokoro` + `soundfile`) for English & European narration
  - AI4Bharat IndicTTS (`indictts` / `TTS` / `transformers` Indic-Parler-TTS) for 13+ Indian languages
  - macOS `say` + `ffmpeg` fallback for immediate offline `.m4a` synthesis
  - Optional Ollama (`127.0.0.1:11434`) script polishing (`--refine-ollama`)

Usage:
  python3 scripts/generate-tts.py [--engine auto|kokoro|indictts|say] [--lang en|hi|kn|ta|te|bn|mr|gu|ml|pa|or|as] [--only-missing] [--refine-ollama]
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORIES_TS = os.path.join(ROOT, "src", "data", "editorialStories.ts")
AUDIO_OUT_DIR = os.path.join(ROOT, "public", "audio", "stories")
MANIFEST_OUT = os.path.join(ROOT, "src", "data", "audioManifest.json")


def refine_with_ollama(text: str, model: str = "qwen2.5-coder:14b") -> str:
    payload = json.dumps({
        "model": model,
        "prompt": (
            "Rewrite the following museum-atlas narration into 1-2 crisp, natural spoken sentences "
            "under 45 words. Keep all dates and place names exact. Return ONLY the spoken text:\n\n"
            + text
        ),
        "stream": False,
    }).encode("utf-8")
    req = urllib.request.Request(
        "http://127.0.0.1:11434/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            out = (data.get("response") or "").strip()
            return out if out else text
    except Exception:
        return text


def extract_narrations() -> dict[str, str]:
    """Extract polities chronicles and domain-namespaced tour/record narrations."""
    with open(STORIES_TS, "r", encoding="utf-8") as f:
        src = f.read()

    items: dict[str, str] = {}

    # 1. Chronicles: POLITIES_CHRONICLES, CENTRE_ELECTIONS_CHRONICLES, STATE_ELECTIONS_CHRONICLES
    for const_name, prefix in (
        ("POLITIES_CHRONICLES", "polities"),
        ("CENTRE_ELECTIONS_CHRONICLES", "centre-elections"),
        ("STATE_ELECTIONS_CHRONICLES", "state-elections"),
    ):
        block_m = re.search(
            rf"export const {const_name}[^=]*=\s*\{{(.*?)\n\}};",
            src,
            re.DOTALL,
        )
        if block_m:
            for m in re.finditer(
                r"(\d{3,4}):\s*\{[^}]*?narrationText:\s*\"([^\"]+)\"",
                block_m.group(1),
                re.DOTALL,
            ):
                year, text = m.group(1), m.group(2)
                items[f"{prefix}-{year}"] = text

    # 2. Domain-namespaced tourStops from DOMAIN_STORIES
    domain_blocks = re.findall(
        r"(?:\"?([a-z-]+)\"?):\s*\{\s*domain:\s*\"([a-z-]+)\"(.*?)(?=\n  (?:\"?[a-z-]+\"?:\s*\{\s*domain:|\};))",
        src,
        re.DOTALL,
    )
    for _, domain, block in domain_blocks:
        for m in re.finditer(
            r"regionId:\s*\"([^\"]+)\"[^}]*?narrationText:\s*\"([^\"]+)\"",
            block,
            re.DOTALL,
        ):
            rid, text = m.group(1), m.group(2)
            items[f"stop-{domain}-{rid}"] = text

    # 3. District record summaries from all non-polities plugins
    plugins_dir = os.path.join(ROOT, "src", "plugins")
    for root_dir, _, files in os.walk(plugins_dir):
        if "manifest.json" in files and "data.json" in files:
            with open(os.path.join(root_dir, "manifest.json"), "r", encoding="utf-8") as mf:
                mjson = json.load(mf)
            domain = mjson.get("domain")
            if not domain or domain == "polities":
                continue
            with open(os.path.join(root_dir, "data.json"), "r", encoding="utf-8") as df:
                djson = json.load(df)
            for rid, rec in (djson.get("records") or {}).items():
                key = f"stop-{domain}-{rid}"
                if isinstance(rec, dict) and rec.get("summary") and key not in items:
                    items[key] = rec["summary"]
            for sc, srec in (djson.get("stateDefaults") or {}).items():
                if domain in ("centre-elections", "state-elections"):
                    continue
                skey = f"state-{domain}-{sc}"
                if isinstance(srec, dict) and srec.get("summary") and skey not in items:
                    items[skey] = srec["summary"]

    return items


_KOKORO_PIPELINE = None


def synthesize_kokoro(text: str, out_m4a: str, ffmpeg_bin: str) -> bool:
    global _KOKORO_PIPELINE
    try:
        from kokoro import KPipeline
        import soundfile as sf
        import numpy as np
    except ImportError:
        return False

    if _KOKORO_PIPELINE is None:
        _KOKORO_PIPELINE = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    chunks = [audio for _, _, audio in _KOKORO_PIPELINE(text, voice="af_heart", speed=1.0)]
    if not chunks:
        return False
    combined = np.concatenate(chunks)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = tmp.name
    try:
        sf.write(tmp_wav, combined, 24000)
        subprocess.run(
            [ffmpeg_bin, "-y", "-i", tmp_wav, "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", out_m4a],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return True
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def synthesize_indictts(text: str, out_m4a: str, ffmpeg_bin: str, lang: str = "hi") -> bool:
    """Synthesize Indian-language narration via AI4Bharat Indic-Parler-TTS when installed."""
    try:
        import torch
        import soundfile as sf
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer
    except ImportError:
        return False

    model_id = "ai4bharat/indic-parler-tts"
    device = "mps" if torch.backends.mps.is_available() else ("cuda:0" if torch.cuda.is_available() else "cpu")
    model = ParlerTTSForConditionalGeneration.from_pretrained(model_id).to(device)
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    desc_tokenizer = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    description = f"A clear, warm museum narrator speaking in {lang} with studio audio quality."
    input_ids = desc_tokenizer(description, return_tensors="pt").input_ids.to(device)
    prompt_ids = tokenizer(text, return_tensors="pt").input_ids.to(device)
    generation = model.generate(input_ids=input_ids, prompt_input_ids=prompt_ids)
    audio_arr = generation.cpu().numpy().squeeze()

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = tmp.name
    try:
        sf.write(tmp_wav, audio_arr, model.config.sampling_rate)
        subprocess.run(
            [ffmpeg_bin, "-y", "-i", tmp_wav, "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", out_m4a],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return os.path.exists(out_m4a) and os.path.getsize(out_m4a) > 1024
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def synthesize_say(text: str, out_m4a: str, ffmpeg_bin: str, voice: str = "Rishi", rate: int = 175) -> bool:
    say_bin = shutil.which("say")
    if not say_bin:
        return False
    with tempfile.NamedTemporaryFile(suffix=".aiff", delete=False) as tmp:
        tmp_aiff = tmp.name
    try:
        subprocess.run([say_bin, "-v", voice, "-r", str(rate), "-o", tmp_aiff, text], check=True)
        subprocess.run(
            [ffmpeg_bin, "-y", "-i", tmp_aiff, "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", out_m4a],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return os.path.exists(out_m4a) and os.path.getsize(out_m4a) > 1024
    finally:
        if os.path.exists(tmp_aiff):
            os.remove(tmp_aiff)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["auto", "kokoro", "indictts", "say"], default="auto")
    parser.add_argument("--lang", default="en")
    parser.add_argument("--only-missing", action="store_true")
    parser.add_argument("--refine-ollama", action="store_true")
    args = parser.parse_args()

    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        raise RuntimeError("ffmpeg is required to encode .m4a audio")

    if not args.only_missing and os.path.isdir(AUDIO_OUT_DIR):
        shutil.rmtree(AUDIO_OUT_DIR)
    os.makedirs(AUDIO_OUT_DIR, exist_ok=True)

    narrations = extract_narrations()
    manifest: dict[str, str] = {}
    if args.only_missing and os.path.exists(MANIFEST_OUT):
        with open(MANIFEST_OUT, "r", encoding="utf-8") as mf:
            manifest = json.load(mf)

    for key, raw_text in sorted(narrations.items()):
        out_file = os.path.join(AUDIO_OUT_DIR, f"{key}.m4a")
        if args.only_missing and os.path.exists(out_file) and os.path.getsize(out_file) > 1024:
            manifest[key] = f"/audio/stories/{key}.m4a"
            continue
        text = refine_with_ollama(raw_text) if args.refine_ollama else raw_text
        ok = False
        if args.engine == "indictts" or (args.engine == "auto" and args.lang != "en"):
            ok = synthesize_indictts(text, out_file, ffmpeg_bin, lang=args.lang)
        if not ok and args.engine in ("auto", "kokoro"):
            ok = synthesize_kokoro(text, out_file, ffmpeg_bin)
        if not ok and args.engine in ("auto", "say"):
            ok = synthesize_say(text, out_file, ffmpeg_bin)
        if ok:
            manifest[key] = f"/audio/stories/{key}.m4a"

    with open(MANIFEST_OUT, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, sort_keys=True)
        f.write("\n")

    print(f"generate-tts: synthesized {len(manifest)}/{len(narrations)} clips to {AUDIO_OUT_DIR}")


if __name__ == "__main__":
    main()
