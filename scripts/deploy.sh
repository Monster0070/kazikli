#!/usr/bin/env bash
# Siteyi derleyip gh-pages dalına gönderir (GitHub Actions kullanılamadığında elle yayın).
# Kullanım: scripts/deploy.sh [--update]   (--update: önce fiyatları çeker ve main'e commit eder)
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "${1:-}" == "--update" ]]; then
  npm run -s update
  if ! git diff --quiet data/; then git add data/ && git commit -qm "data: güncelleme" && git push -q; fi
fi
npx vitest run >/dev/null
SITE=https://monster0070.github.io BASE=/kazikli npx astro build >/dev/null
touch dist/.nojekyll
WT=$(mktemp -d)
git fetch -q origin gh-pages
git worktree add -q "$WT" origin/gh-pages --detach
rsync -a --delete --exclude .git dist/ "$WT"/
cd "$WT"
git add -A
if git diff --cached --quiet; then echo "değişiklik yok"; else git commit -qm "yayın: $(date +%F)" && git push -q origin HEAD:gh-pages && echo "yayınlandı"; fi
cd - >/dev/null && git worktree remove --force "$WT"
