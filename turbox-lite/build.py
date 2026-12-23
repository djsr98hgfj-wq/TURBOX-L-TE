#!/usr/bin/env python3
"""Builds dist/index.html for TURBOX LİTE: one self-contained file (fonts, icons, CSS and all scripts inlined).

Add a world: write src/<name>.js that calls TB.defMode({...}) and list it in WORLDS (order = order on the home screen).
"""
import base64
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'

ENGINE = ['core', 'engine', 'world', 'avatar', 'meta', 'quest', 'music', 'play', 'home', 'party']
WORLDS = ['obby', 'run', 'floors', 'potato', 'lava', 'color']


def main():
    shell = (SRC / 'shell.html').read_text(encoding='utf-8')
    fa = base64.b64encode((ROOT / 'assets' / 'baloo-a.woff2').read_bytes()).decode()
    fb = base64.b64encode((ROOT / 'assets' / 'baloo-b.woff2').read_bytes()).decode()
    icons = (SRC / 'icons.svg.part').read_text(encoding='utf-8')
    scripts = []
    for name in ENGINE + WORLDS + ['main']:
        code = (SRC / (name + '.js')).read_text(encoding='utf-8')
        if '</script' in code.lower():
            raise SystemExit('closing script tag inside ' + name)
        scripts.append('<script>\n' + code + '\n</script>')
    for key in ('%%FONT_A%%', '%%FONT_B%%', '%%ICONS%%', '%%SCRIPTS%%'):
        if key not in shell:
            raise SystemExit('missing placeholder ' + key)
    html = (shell.replace('%%FONT_A%%', fa).replace('%%FONT_B%%', fb)
            .replace('%%ICONS%%', icons).replace('%%SCRIPTS%%', '\n'.join(scripts)))
    out = ROOT / 'dist' / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding='utf-8')
    print('wrote', out, len(html.encode('utf-8')), 'bytes,', len(WORLDS), 'worlds')


if __name__ == '__main__':
    main()
