#!/usr/bin/env bash
# One command: build → ship web + api → verify identity → live smoke.
# The checks ARE the deploy gate — a red audit means the deploy did not land.
set -euo pipefail
cd "$(dirname "$0")/.."

echo '── kit app export (skips honestly when the sibling eaglekit repo is absent)'
pnpm run build:kit-app || exit 1

echo '── build web'
pnpm --filter @eagle/web build
echo '── ship web → ats-vps:/opt/ats/eagleforge/web'
rsync -az --delete -e "ssh -o BatchMode=yes" apps/web/dist/ ats-vps:/opt/ats/eagleforge/web/
echo '── ship api → ats-vps:/opt/ats/eagleforge/api + restart container'
rsync -az --delete -e "ssh -o BatchMode=yes" apps/api/src/ ats-vps:/opt/ats/eagleforge/api/src/
ssh -o BatchMode=yes ats-vps 'docker restart eagleforge-api' >/dev/null
sleep 3
echo '── gate: deployment identity must match HEAD'
node scripts/quality/verify-deployment.mjs
echo '── gate: live smoke audit'
node scripts/quality/live-smoke.mjs
echo '✓ deployed and audited'
