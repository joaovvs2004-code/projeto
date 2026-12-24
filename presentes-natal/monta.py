"""Junta fonte.html, os scripts e a letra em um único index.html, legível e sem nada de fora.
Uso: python3 monta.py 1-globo-de-neve"""
import base64
import re
import sys
from pathlib import Path

raiz = Path(__file__).parent
for pasta in sys.argv[1:]:
    p = raiz / pasta
    html = (p / 'fonte.html').read_text()
    html = html.replace('/*CAVEAT*/', base64.b64encode((raiz / 'comum/caveat.woff2').read_bytes()).decode())
    html = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + (p / m[1]).read_text() + '</script>', html)
    assert 'src="' not in html and '/*CAVEAT*/' not in html, 'sobrou arquivo de fora'
    (p / 'index.html').write_text(html)
    print(p / 'index.html', len(html) // 1024, 'KB')
