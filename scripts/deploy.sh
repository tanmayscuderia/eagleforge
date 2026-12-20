#!/usr/bin/env bash
# One command: build → preserve previous release → ship web + api → verify
# identity → live smoke. The checks ARE the deploy gate — and since the audit
# (Phase 8) a failed gate ROLLS BACK to the preserved release instead of
# leaving a broken build live. Rollback target: /opt/ats/eagleforge/{web,api}.prev
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTE=/opt/ats/eagleforge
SSH=(ssh -o BatchMode=yes ats-vps)

echo '── kit app export (skips honestly when the sibling eaglekit repo is absent)'
pnpm run build:kit-app || exit 1
echo '── build web'
pnpm --filter @eagle/web build

echo '── preserve the previous release (rollback target)'
"${SSH[@]}" "rm -rf $REMOTE/web.prev $REMOTE/api.prev && cp -a $REMOTE/web $REMOTE/web.prev && cp -a $REMOTE/api $REMOTE/api.prev"

rollback() {
  echo '── ROLLBACK: a deploy gate failed — restoring the previous release'
  "${SSH[@]}" "rm -rf $REMOTE/web $REMOTE/api && mv $REMOTE/web.prev $REMOTE/web && mv $REMOTE/api.prev $REMOTE/api && docker restart eagleforge-api" || true
  echo '✗ deploy aborted — previous release restored (live is unchanged)'
}
shipped=0
trap 'if [ "$shipped" = 1 ]; then rollback; fi' ERR

echo "── ship web → ats-vps:$REMOTE/web"
rsync -az --delete -e "ssh -o BatchMode=yes" apps/web/dist/ ats-vps:$REMOTE/web/
echo "── ship api → ats-vps:$REMOTE/api + restart container"
rsync -az --delete -e "ssh -o BatchMode=yes" apps/api/src/ ats-vps:$REMOTE/api/src/
"${SSH[@]}" 'docker restart eagleforge-api' >/dev/null
sleep 3
shipped=1
echo '── gate: deployment identity must match HEAD'
node scripts/quality/verify-deployment.mjs
echo '── gate: live smoke audit'
node scripts/quality/live-smoke.mjs
shipped=0
trap - ERR

echo '── gates passed — dropping the rollback copies'
"${SSH[@]}" "rm -rf $REMOTE/web.prev $REMOTE/api.prev"
echo '✓ deployed and audited'
