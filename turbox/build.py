#!/usr/bin/env python3
"""Builds dist/index.html: one self-contained file (fonts, CSS, all games inlined).

Add a game: drop a file in src/games/ that calls TB.register({...}) and list it in GAMES.
"""
import base64
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'

# Order = order of cards in the hub.
GAMES = ['road', 'blocks', 'planets', 'snake', 'stack', 'jumper', 'hoops', 'breaker', 'cave', 'moles', 'space', 'darts']


def main():
    shell = (SRC / 'shell.html').read_text(encoding='utf-8')
    fa = base64.b64encode((ROOT / 'assets' / 'baloo-a.woff2').read_bytes()).decode()
    fb = base64.b64encode((ROOT / 'assets' / 'baloo-b.woff2').read_bytes()).decode()
    parts = [SRC / 'core.js', SRC / 'meta.js', SRC / 'run.js']
    parts += [SRC / 'games' / (g + '.js') for g in GAMES if (SRC / 'games' / (g + '.js')).exists()]
    parts += [SRC / 'main.js']
    scripts = []
    for p in parts:
        code = p.read_text(encoding='utf-8')
        if '</script' in code.lower():
            raise SystemExit('closing script tag inside ' + str(p))
        scripts.append('<script>\n' + code + '\n</script>')
    html = shell.replace('%%FONT_A%%', fa).replace('%%FONT_B%%', fb).replace('%%SCRIPTS%%', '\n'.join(scripts))
    out = ROOT / 'dist' / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding='utf-8')
    print('wrote', out, len(html.encode('utf-8')), 'bytes,', len(parts) - 4, 'games')


if __name__ == '__main__':
    main()
