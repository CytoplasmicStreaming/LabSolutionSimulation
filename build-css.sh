#!/usr/bin/env bash
set -euo pipefail

# Regenerate static styles.css from src/index.css whenever Tailwind classes change.
npx --yes @tailwindcss/cli@4 -i ./src/index.css -o ./styles.css --minify
echo "Regenerated ./styles.css"
