import sys, json
for line in sys.stdin:
    line = line.strip()
    if not line.startswith('{'): print(line); continue
    r = json.loads(line)
    print('seed', r['seed'], 'maxS', r['maxS'], 'deaths', len(r['deaths']))
    for d in r['deaths']:
        print('  ', d['t'], d['s'], d['why'], 'x', d['x'], 'y', d['y'], '|', d['near'][:140])
        print('     hz:', '; '.join(d['hzs'])[:500])
        print('     hist:', ' '.join('(%s s%s x%s y%s jx%s g%s v%s)' % tuple(h) for h in d['hist'][-9:]))
