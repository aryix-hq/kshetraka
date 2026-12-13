#!/usr/bin/env python3
"""
Local Zero-Token TTS Audio Generator for Kshetraka Atlas.
Supports:
  - Kokoro-82M (`kokoro` + `soundfile`) when installed
  - macOS `say` + `ffmpeg` fallback for immediate offline `.m4a` synthesis
  - Optional Ollama (`127.0.0.1:11434`) script polishing (`--refine-ollama`)

Usage:
  python3 scripts/generate-tts.py [--engine auto|kokoro|say] [--refine-ollama]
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

    # 1. Polities chronicles: `1947: { ... narrationText: "..." }`
    for m in re.finditer(
        r"(\d{4}):\s*\{[^}]*?narrationText:\s*\"([^\"]+)\"",
        src,
        re.DOTALL,
    ):
        year, text = m.group(1), m.group(2)
        items[f"polities-{year}"] = text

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

    return items


def synthesize_kokoro(text: str, out_m4a: str, ffmpeg_bin: str) -> bool:
    try:
        from kokoro import KPipeline
        import soundfile as sf
        import numpy as np
    except ImportError:
        return False

    pipeline = KPipeline(lang_code="a")
    chunks = [audio for _, _, audio in pipeline(text, voice="af_heart", speed=1.0)]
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
    parser.add_argument("--engine", choices=["auto", "kokoro", "say"], default="auto")
    parser.add_argument("--refine-ollama", action="store_true")
    args = parser.parse_args()

    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        raise RuntimeError("ffmpeg is required to encode .m4a audio")

    if os.path.isdir(AUDIO_OUT_DIR):
        shutil.rmtree(AUDIO_OUT_DIR)
    os.makedirs(AUDIO_OUT_DIR, exist_ok=True)

    narrations = extract_narrations()
    manifest: dict[str, str] = {}

    for key, raw_text in sorted(narrations.items()):
        text = refine_with_ollama(raw_text) if args.refine_ollama else raw_text
        out_file = os.path.join(AUDIO_OUT_DIR, f"{key}.m4a")
        ok = False
        if args.engine in ("auto", "kokoro"):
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
