#!/usr/bin/env python3
"""Run ON THE VPS: move the wasm location into the eagleforge server block."""
import re, sys

path = '/etc/nginx/sites-available/ats-studio'
s = open(path).read()

# 1. remove any misplaced wasm block (first match)
s = re.sub(r'    location ~\* \.wasm\$ \{\n(?:.*\n)*?    \}\n', '', s, count=1)

# 2. insert the wasm location inside the eagleforge server block — right after
#    the embedder header pair (server scope, before any location)
wasm = (
    '    location ~* \\.wasm$ {\n'
    '        default_type application/wasm;\n'
    '        add_header Cross-Origin-Opener-Policy "same-origin" always;\n'
    '        add_header Cross-Origin-Embedder-Policy "require-corp" always;\n'
    '        add_header Strict-Transport-Security "max-age=31536000" always;\n'
    '        add_header X-Content-Type-Options "nosniff" always;\n'
    '    }\n'
)
anchor = '    add_header Cross-Origin-Embedder-Policy "require-corp" always;\n'
i = s.index(anchor) + len(anchor)
s = s[:i] + wasm + s[i:]

open(path, 'w').write(s)
print('wasm location moved into the eagleforge server block')
