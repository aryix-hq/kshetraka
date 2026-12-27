#!/usr/bin/env bash
set -euo pipefail

# Zero-secret-on-disk Cloudflare R2 audio uploader.
# Accepts credentials interactively at runtime (never echoed, never written to disk).
#
# Usage:
#   ./scripts/upload-r2-audio.sh --dry-run   # Verify SHA-256 manifest & file count (no creds needed)
#   ./scripts/upload-r2-audio.sh             # Prompt for credentials at runtime and upload to R2

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
AUDIO_DIR="$ROOT_DIR/public/audio/stories"
MANIFEST="$ROOT_DIR/public/data/media-manifest.json"
DRY_RUN=0
CONCURRENCY=6

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    --concurrency) CONCURRENCY="$2"; shift 2 ;;
    -h|--help)
      sed -n '3,9p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) echo "Unknown flag: $1" >&2; exit 2 ;;
  esac
done

cleanup() {
  unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID || true
}
trap cleanup EXIT

echo "1/3 Verifying local audio files against media-manifest.json..."
FILE_COUNT=$(node -e '
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const m = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
let ok = 0, missing = 0, bad = 0;
for (const e of m.localAudio || []) {
  const full = path.join(process.argv[2], path.basename(e.path));
  if (!fs.existsSync(full)) { missing++; continue; }
  const h = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex");
  if (h !== e.sha256) { bad++; continue; }
  ok++;
}
console.log(`${ok}:${missing}:${bad}`);
if (missing > 0 || bad > 0) process.exit(1);
' "$MANIFEST" "$AUDIO_DIR") || {
  echo "Manifest check failed! (ok:missing:bad = ${FILE_COUNT:-error})" >&2
  exit 1
}

OK_COUNT="${FILE_COUNT%%:*}"
echo "    OK: $OK_COUNT verified .m4a clips ready for R2 key prefix: audio/stories/"

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "Dry run complete. No credentials requested and nothing uploaded."
  exit 0
fi

echo
echo "2/3 Enter Cloudflare R2 credentials (held in memory only, cleared on exit):"
read -r -p "    Cloudflare Account ID: " CLOUDFLARE_ACCOUNT_ID
read -r -p "    R2 Bucket Name [kshetraka]: " R2_BUCKET
R2_BUCKET="${R2_BUCKET:-kshetraka}"
read -r -s -p "    Cloudflare API Token (R2 Write, hidden): " CLOUDFLARE_API_TOKEN
echo

if [[ -z "$CLOUDFLARE_ACCOUNT_ID" || -z "$CLOUDFLARE_API_TOKEN" ]]; then
  echo "Error: Account ID and API Token are required." >&2
  exit 1
fi

export CLOUDFLARE_ACCOUNT_ID
export CLOUDFLARE_API_TOKEN

echo
echo "3/3 Uploading $OK_COUNT audio objects to r2://${R2_BUCKET}/audio/stories/ (concurrency=$CONCURRENCY)..."
find "$AUDIO_DIR" -maxdepth 1 -name '*.m4a' | sort | \
  xargs -P "$CONCURRENCY" -I{} bash -c '
    file="$1"
    bucket="$2"
    name="$(basename "$file")"
    npx --yes wrangler r2 object put "${bucket}/audio/stories/${name}" \
      --file "$file" \
      --content-type "audio/mp4" \
      --cache-control "public, max-age=31536000, immutable" \
      --remote >/dev/null
    echo "  + audio/stories/${name}"
  ' _ {} "$R2_BUCKET"

echo
echo "Done! Next step:"
echo "  1. Enable public custom domain or r2.dev URL on bucket '${R2_BUCKET}' (e.g. https://media.kshetraka.in)."
echo "  2. Set VITE_MEDIA_BASE_URL=https://media.kshetraka.in in Cloudflare Workers build settings."
echo "  3. Verify Range support:"
echo "       curl -I -H 'Range: bytes=0-1023' https://media.kshetraka.in/audio/stories/<sample>.m4a"
