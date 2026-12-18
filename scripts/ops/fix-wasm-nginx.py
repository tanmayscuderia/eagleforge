#!/usr/bin/env python3
"""Run ON THE VPS: install the wasm location in the eagleforge server block
(alias-aware, since a regex location does not inherit the prefix alias) and
drop the stray blocks that landed in the port-80 redirect server."""
import re

path = '/etc/nginx/sites-available/ats-studio'
s = open(path).read()

# 1. remove ALL stray wasm blocks (they sit in the port-80 redirect server)
s = re.sub(r'    location ~\* \.wasm\$ \{\n(?:.*\n)*?    \}\n', '', s)

# 2. alias-aware wasm location inside the eagleforge server block
anchor = (
    '    location /eagleforge/ {\n'
    '        limit_req zone=ats_anon burst=60 nodelay;\n'
    '        alias /opt/ats/eagleforge/web/;\n'
    '        index index.html;\n'
    '    }\n'
)
wasm = (
    '    location ~* ^/eagleforge(/.+\\.wasm)$ {\n'
    '        alias /opt/ats/eagleforge/web$1;\n'
    '        default_type application/wasm;\n'
    '        add_header Cross-Origin-Opener-Policy "same-origin" always;\n'
    '        add_header Cross-Origin-Embedder-Policy "require-corp" always;\n'
    '        add_header Strict-Transport-Security "max-age=31536000" always;\n'
    '        add_header X-Content-Type-Options "nosniff" always;\n'
    '    }\n'
)
assert anchor in s, 'eagleforge location block not found'
i = s.index(anchor) + len(anchor)
s = s[:i] + wasm + s[i:]

open(path, 'w').write(s)
print('wasm location installed in the eagleforge server block')
