#!/usr/bin/env python3
"""Builds turbox-ai/index.html: one self-contained file (fonts, CSS and all scripts inlined).

The built file is committed on purpose: it is what gets opened, hosted and handed over.
"""
import base64
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
# Order matters: every file shares one scope.
JS = ['icons', 'core', 'md', 'sound', 'engines', 'claude', 'tools', 'brain', 'orb', 'voice', 'chat', 'studio', 'ui', 'settings', 'toolbox', 'main']


def main():
    parts = []
    for name in JS:
        code = (SRC / (name + '.js')).read_text(encoding='utf-8')
        # Any of these inside an inline script can end it early or swallow the real closing tag.
        # Lookbehind breaks the whole script on iPhones older than iOS 16.4.
        for bad in ('</script', '<script', '<!--', '(?<=', '(?<!'):
            if bad in code.lower():
                raise SystemExit(bad + ' inside ' + name + '.js')
        parts.append(code)
    script = '<script>\n(() => {\n\'use strict\';\n' + '\n'.join(parts) + '\n})();\n</script>'
    fill = {
        '%%KUFAM%%': base64.b64encode((ROOT / 'assets' / 'kufam.woff2').read_bytes()).decode(),
        '%%ONEST%%': base64.b64encode((ROOT / 'assets' / 'onest.woff2').read_bytes()).decode(),
        '%%CSS%%': (SRC / 'style.css').read_text(encoding='utf-8'),
        '%%SCRIPTS%%': script,
    }
    html = (SRC / 'shell.html').read_text(encoding='utf-8')
    for key, value in fill.items():
        if html.count(key) != 1:
            raise SystemExit('placeholder problem: ' + key)
        html = html.replace(key, value)
    out = ROOT / 'index.html'
    out.write_text(html, encoding='utf-8')
    print('wrote', out, len(html.encode('utf-8')), 'bytes')


if __name__ == '__main__':
    main()
