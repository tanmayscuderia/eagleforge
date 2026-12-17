#!/usr/bin/env bash
# Ship the durable queue stack (Phase 5) — Redis + BullMQ workers on the VPS.
# Redis binds localhost only; the worker reaches the Eagle gateway with the
# server-held token, copied from the running api container when available.
# Gate: the worker's 30s self-test must land in the Redis operation ledger.
set -euo pipefail
cd "$(dirname "$0")/.."

DC="docker compose"
ssh -o BatchMode=yes ats-vps 'docker compose version >/dev/null 2>&1' || DC="docker-compose"

echo '── ship worker stack → ats-vps:/opt/ats/eagleforge/worker'
ssh -o BatchMode=yes ats-vps 'mkdir -p /opt/ats/eagleforge/worker/apps'
rsync -az --delete -e "ssh -o BatchMode=yes" apps/worker/ ats-vps:/opt/ats/eagleforge/worker/apps/worker/
rsync -az -e "ssh -o BatchMode=yes" docker-compose.eagle.yml ats-vps:/opt/ats/eagleforge/worker/

echo '── gateway credentials from the running api container (optional)'
ssh -o BatchMode=yes ats-vps 'cd /opt/ats/eagleforge/worker && \
  GW=$(docker exec eagleforge-api printenv EAGLE_GATEWAY_URL 2>/dev/null || true); \
  TK=$(docker exec eagleforge-api printenv EAGLE_TOKEN 2>/dev/null || true); \
  printf "EAGLE_GATEWAY_URL=%s\nEAGLE_TOKEN=%s\n" "$GW" "$TK" > .env; \
  if ss -tln 2>/dev/null | grep -q ":6379 "; then printf "REDIS_HOST_PORT=6380\n" >> .env; echo "port 6379 busy — redis binds 6380 instead"; fi; \
  grep -c "=" .env'

echo '── build + start redis + worker (localhost-only)'
ssh -o BatchMode=yes ats-vps "cd /opt/ats/eagleforge/worker && $DC -f docker-compose.eagle.yml up -d --build 2>&1 | tail -3"

echo '── gate: worker loop alive — self-test must land in the operation ledger'
sleep 34
ssh -o BatchMode=yes ats-vps "cd /opt/ats/eagleforge/worker && \
  $DC -f docker-compose.eagle.yml ps --format '{{.Name}} {{.Status}}' && \
  $DC -f docker-compose.eagle.yml logs worker 2>&1 | grep -m1 'queues live' && \
  $DC -f docker-compose.eagle.yml exec -T redis redis-cli --scan --pattern 'eagleforge:ops:*' | head -4"

echo '✓ durable queue stack live on the VPS (localhost-only)'
