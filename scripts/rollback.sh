#!/usr/bin/env bash
# Manual rollback to the release preserved by the last `pnpm deploy:live`
# (/opt/ats/eagleforge/{web,api}.prev). deploy.sh restores automatically when a
# gate fails; this is the explicit, tested path for "revert what is live now".
set -euo pipefail
REMOTE=/opt/ats/eagleforge
ssh -o BatchMode=yes ats-vps "test -d $REMOTE/web.prev" || { echo "no rollback target ($REMOTE/web.prev) — nothing to restore"; exit 1; }
ssh -o BatchMode=yes ats-vps "rm -rf $REMOTE/web.next $REMOTE/api.next && mv $REMOTE/web $REMOTE/web.next && mv $REMOTE/api $REMOTE/api.next && mv $REMOTE/web.prev $REMOTE/web && mv $REMOTE/api.prev $REMOTE/api && docker restart eagleforge-api"
sleep 3
echo '── rolled back — live version.json now serves:'
curl -s --max-time 15 https://srv1300765.hstgr.cloud/eagleforge/version.json || true
echo
echo '✓ previous release restored (identity intentionally differs from HEAD — this IS the rollback)'
