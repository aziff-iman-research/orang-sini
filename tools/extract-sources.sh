#!/usr/bin/env bash
# Copies the three published reports into sources/pdf/ and extracts one text file per PDF page.
# Everything under sources/ is gitignored and must never be committed.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# Usage: tools/extract-sources.sh [folder holding orang-kita.pdf, kosj-chinese.pdf and kosj-indian.pdf]
# With no folder, the copies already in sources/pdf/ are read again.
SRC="${1:-$ROOT/sources/pdf}"
PDFTOTEXT="$(command -v pdftotext || echo /opt/homebrew/bin/pdftotext)"
PDFINFO="$(command -v pdfinfo || echo /opt/homebrew/bin/pdfinfo)"

extract() {
  local id="$1" src="$SRC/$1.pdf"
  local pdf="$ROOT/sources/pdf/$id.pdf" out="$ROOT/sources/text/$id"

  [[ -f "$src" ]] || { echo "missing source PDF: $src" >&2; exit 1; }
  mkdir -p "$ROOT/sources/pdf"
  [[ "$src" -ef "$pdf" ]] || cp "$src" "$pdf"

  local pages
  pages="$("$PDFINFO" "$pdf" 2>/dev/null | awk '/^Pages:/ {print $2}')"
  rm -rf "$out"
  mkdir -p "$out"
  for ((n = 1; n <= pages; n++)); do
    "$PDFTOTEXT" -q -f "$n" -l "$n" "$pdf" "$out/p$(printf '%03d' "$n").txt"
  done
  echo "$id: $pages pages"
}

extract orang-kita
extract kosj-chinese
extract kosj-indian
