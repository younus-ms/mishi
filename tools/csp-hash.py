#!/usr/bin/env python3
"""Recompute the CSP script hash in docs/index.html after editing the inline module.

GitHub Pages cannot send headers, so the app carries its own CSP in a meta tag.
The inline module is allowed by its exact SHA-256, which means every edit to the
module needs a new hash. Run this after editing, before committing.
"""
import base64
import hashlib
import io
import sys

PATH = 'docs/index.html'
s = io.open(PATH, encoding='utf-8').read()

tag = '<script type="module">'
start = s.index(tag) + len(tag)
end = s.index('</script>', start)
body = s[start:end]
digest = base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode()

marker = 'sha256-'
pos = s.find(marker)
if pos < 0:
    sys.exit('no CSP script hash found in ' + PATH)
quote = s.index("'", pos)
old = s[pos + len(marker):quote]
if old == digest:
    print('unchanged sha256-' + digest)
else:
    s = s[:pos + len(marker)] + digest + s[quote:]
    io.open(PATH, 'w', encoding='utf-8').write(s)
    print('updated sha256-' + digest)
