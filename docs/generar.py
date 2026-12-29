#!/usr/bin/env python3
"""Genera docs/index.html (un solo archivo, sin conexión) a partir de los apuntes .md.
Uso: python3 generar.py   (necesita el paquete markdown-it-py)"""
import re, html, unicodedata
from pathlib import Path
from markdown_it import MarkdownIt

RAIZ = Path(__file__).resolve().parent.parent
md = MarkdownIt('commonmark', {'html': True}).enable('table')

def slug(t):
    t = unicodedata.normalize('NFD', re.sub(r'<[^>]+>', '', t)).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')

archivos = sorted((RAIZ / 'temario-uned').glob('tema-*.md')) + sorted(RAIZ.glob('0*.md'))
ids = {f.name: f.stem for f in archivos}
menu, pags = {'Temario del curso': [], 'Capítulos 1 a 7 (repaso)': []}, []

for i, f in enumerate(archivos):
    pid, usados, toc = ids[f.name], {}, []
    cuerpo = md.render(f.read_text(encoding='utf8'))
    def cab(m):
        n, txt = m.group(1), m.group(2)
        base = f'{pid}--{slug(txt)}'; usados[base] = usados.get(base, 0) + 1
        hid = base if usados[base] == 1 else f'{base}-{usados[base]}'
        if n in '23': toc.append((n, hid, re.sub(r'<[^>]+>', '', txt)))
        return f'<h{n} id="{hid}">{txt}</h{n}>'
    cuerpo = re.sub(r'<h([1-4])>(.*?)</h\1>', cab, cuerpo, flags=re.S)
    def enl(m):
        n = m.group(1).split('/')[-1]
        return f'href="#{ids[n]}"' if n in ids else m.group(0)
    cuerpo = re.sub(r'href="([^":#]+\.md)(?:#[^"]*)?"', enl, cuerpo)
    cuerpo = cuerpo.replace('<table>', '<div class="tabla"><table>').replace('</table>', '</table></div>')
    titulo = re.sub(r'<[^>]+>', '', re.search(r'<h1[^>]*>(.*?)</h1>', cuerpo, re.S).group(1))
    grupo = 'Temario del curso' if f.parent.name == 'temario-uned' else 'Capítulos 1 a 7 (repaso)'
    menu[grupo].append((pid, titulo))
    ind = ''.join(f'<a class="n{n}" href="#{h}">{t}</a>' for n, h, t in toc)
    nav = ''
    if i: nav += f'<a href="#{ids[archivos[i-1].name]}">← Anterior</a>'
    if i < len(archivos) - 1: nav += f'<a class="sig" href="#{ids[archivos[i+1].name]}">Siguiente →</a>'
    pags.append(f'<article id="{pid}" data-t="{html.escape(titulo)}"><details class="indice"><summary>En esta página</summary>{ind}</details>{cuerpo}<nav class="pie">{nav}</nav></article>')

def enlaces(l): return ''.join(f'<a href="#{p}">{t}</a>' for p, t in l)
(g1, l1), (g2, l2) = menu.items()
# El segundo grupo va plegado; se abre solo al visitar una de sus páginas
lista = f'<h2>{g1}</h2>{enlaces(l1)}<details><summary>{g2}</summary>{enlaces(l2)}</details>'
plantilla = (Path(__file__).parent / 'plantilla.html').read_text(encoding='utf8')
(Path(__file__).parent / 'index.html').write_text(plantilla.replace('@@MENU@@', lista).replace('@@PAGINAS@@', '\n'.join(pags)), encoding='utf8')
(Path(__file__).parent / 'clinica.sql').write_bytes((RAIZ / 'clinica.sql').read_bytes())  # enlazado desde los apuntes
print(len(pags), 'páginas')
