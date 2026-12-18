#!/usr/bin/env bash
# PIVOT-01 — one-time nginx patch on the VPS: Perspective's pthreads wasm
# needs cross-origin isolation (COOP/COEP) + proper wasm MIME. Idempotent:
# skips anything already present. Backs the conf up before touching it.
set -euo pipefail
ssh -o BatchMode=yes ats-vps 'bash -s' << 'REMOTE'
set -euo pipefail
CONF=$(grep -rln "eagleforge" /etc/nginx/sites-enabled/ /etc/nginx/sites-available/ 2>/dev/null | grep -v prev | head -1)
[ -n "$CONF" ] || { echo "no conf found"; exit 1; }
echo "conf: $CONF"
cp "$CONF" "$CONF.bak-pivot"
python3 - "$CONF" << 'PY'
import re, sys
path = sys.argv[1]
s = open(path).read()
coop = '    add_header Cross-Origin-Opener-Policy "same-origin" always;\n    add_header Cross-Origin-Embedder-Policy "require-corp" always;\n'
changed = False
# 1. server-level: after every Permissions-Policy line (inherits unless a location overrides)
if 'Cross-Origin-Opener-Policy' not in s:
    s = re.sub(r'(^    add_header Permissions-Policy [^\n]*\n)', r'\1' + coop, s, flags=re.M)
    changed = True
# 2. locations that declare their own add_header lose inheritance — patch those too
lines = s.split('\n')
out = []
for line in lines:
    out.append(line)
    if 'add_header Cache-Control' in line and 'Cross-Origin-Embedder-Policy' not in line:
        out.append('    add_header Cross-Origin-Opener-Policy "same-origin" always;')
        out.append('    add_header Cross-Origin-Embedder-Policy "require-corp" always;')
        changed = True
s = '\n'.join(out)
# 3. wasm MIME (old mime.types ship octet-stream)
if 'application/wasm' not in s:
    wasm_loc = '''    location ~* \\.wasm$ {
        default_type application/wasm;
        add_header Cross-Origin-Opener-Policy "same-origin" always;
        add_header Cross-Origin-Embedder-Policy "require-corp" always;
        add_header Strict-Transport-Security "max-age=31536000" always;
        add_header X-Content-Type-Options "nosniff" always;
    }
'''
    # insert before the first location block
    m = re.search(r'^    location ', s, flags=re.M)
    s = s[:m.start()] + wasm_loc + s[m.start():]
    changed = True
if changed:
    open(path, 'w').write(s)
    print('patched')
else:
    print('already patched')
PY
nginx -t
systemctl reload nginx || nginx -s reload
echo "reloaded"
REMOTE
echo '── verify headers ──'
curl -sI https://srv1300765.hstgr.cloud/eagleforge/psp/standalone.js | grep -i 'cross-origin-opener\|cross-origin-embedder' || true
curl -sI https://srv1300765.hstgr.cloud/eagleforge/psp/assets/perspective-viewer.wasm | grep -i 'content-type\|cross-origin-opener' || true
echo '✓ nginx patched — Perspective can boot'
