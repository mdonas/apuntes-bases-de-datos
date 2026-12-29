#!/usr/bin/env python3
"""Genera docs/index.html (un solo archivo, sin conexión) a partir de los apuntes .md.
Uso: python3 generar.py   (necesita el paquete markdown-it-py)"""
import re, html, json, unicodedata
from collections import Counter
from pathlib import Path
from markdown_it import MarkdownIt

RAIZ = Path(__file__).resolve().parent.parent
md = MarkdownIt('commonmark', {'html': True}).enable('table')

def slug(t):
    t = unicodedata.normalize('NFD', re.sub(r'<[^>]+>', '', t)).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')

archivos = sorted((RAIZ / 'temario-uned').glob('tema-*.md')) + sorted(RAIZ.glob('0*.md'))
ids = {f.name: f.stem for f in archivos}
secciones = {}  # títulos de cada página, para enlazar las preguntas de examen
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
    secciones[pid] = [(h, t) for _, h, t in toc]
    titulo = re.sub(r'<[^>]+>', '', re.search(r'<h1[^>]*>(.*?)</h1>', cuerpo, re.S).group(1))
    grupo = 'Temario del curso' if f.parent.name == 'temario-uned' else 'Capítulos 1 a 7 (repaso)'
    menu[grupo].append((pid, titulo))
    ind = ''.join(f'<a class="n{n}" href="#{h}">{t}</a>' for n, h, t in toc)
    nav = ''
    if i: nav += f'<a href="#{ids[archivos[i-1].name]}">← Anterior</a>'
    if i < len(archivos) - 1: nav += f'<a class="sig" href="#{ids[archivos[i+1].name]}">Siguiente →</a>'
    pags.append(f'<article id="{pid}" data-t="{html.escape(titulo)}"><details class="indice"><summary>En esta página</summary>{ind}</details>{cuerpo}<nav class="pie">{nav}</nav></article>')

# ---------- Exámenes: examenes/banco.json -> página interactiva ----------
banco = json.loads((RAIZ / 'examenes' / 'banco.json').read_text(encoding='utf8'))
preg, exs = banco['preguntas'], banco['examenes']
for k, p in preg.items():
    pag = next(s for s in secciones if s.startswith(f"tema-{p['tema']}-"))
    p['enlace'] = next((h for h, t in secciones[pag] if p['apunte'] in t), None)
    if not p['enlace']: raise SystemExit(f"Pregunta {k}: no hay ningún apartado «{p['apunte']}» en el tema {p['tema']}")
    if len(p['opciones']) != 4 or p['correcta'] not in range(4): raise SystemExit(f'Pregunta {k}: opciones o respuesta mal')
nombres = dict(l.split('. ', 1) for l in (t for _, t in menu['Temario del curso']))
veces = Counter(q for e in exs for q in e['preguntas'])
cab_t = ''.join(f"<th>{e['nombre']}</th>" for e in exs)
filas = ''
for t in range(1, 9):
    c = [sum(preg[q]['tema'] == t for q in e['preguntas']) for e in exs]
    filas += f"<tr><td>Tema {t}. {nombres[f'Tema {t}']}</td>" + ''.join(f'<td>{x}</td>' for x in c) + f'<td><b>{sum(c)}</b></td></tr>'
dudas = sum('duda' in p for p in preg.values())
pags.insert(0, f"""<article id="examenes" data-t="Exámenes"><h1>Exámenes</h1><div id="ex-info">
<p>Banco de {len(preg)} preguntas de los exámenes de 2020 y de 2022 a 2026. Cada acierto suma 0,5, cada fallo resta 0,2 y en blanco no resta.</p>
<blockquote><p><b>Las respuestas no son oficiales.</b> Los exámenes no traen soluciones: las ha resuelto Claude con los apuntes y el libro. Hay {dudas} marcadas como discutibles; ante la duda, pregunta al equipo docente.</p></blockquote></div>
<div id="ex"></div>
<details><summary>Qué cae en cada examen</summary><div class="tabla"><table><tr><th>Preguntas por tema</th>{cab_t}<th>Total</th></tr>{filas}</table></div>
<p>{sum(v > 1 for v in veces.values())} de las {len(preg)} preguntas han salido en más de una convocatoria.</p></details></article>""")

def enlaces(l): return ''.join(f'<a href="#{p}">{t}</a>' for p, t in l)
(g1, l1), (g2, l2) = menu.items()
# El segundo grupo va plegado; se abre solo al visitar una de sus páginas
lista = f'<a class="exa" href="#examenes">Exámenes</a><h2>{g1}</h2>{enlaces(l1)}<details><summary>{g2}</summary>{enlaces(l2)}</details>'
plantilla = (Path(__file__).parent / 'plantilla.html').read_text(encoding='utf8')
(Path(__file__).parent / 'index.html').write_text(plantilla.replace('@@EXAMENES@@', 'const BANCO=' + json.dumps(banco, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n' + (Path(__file__).parent / 'examenes.js').read_text(encoding='utf8')).replace('@@MENU@@', lista).replace('@@PAGINAS@@', '\n'.join(pags)), encoding='utf8')
(Path(__file__).parent / 'clinica.sql').write_bytes((RAIZ / 'clinica.sql').read_bytes())  # enlazado desde los apuntes
print(len(pags), 'páginas')
