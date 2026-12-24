#!/usr/bin/env python3
"""course/*.txt(배움 원고)를 검사해 data/course.json으로 묶는다.

사용: python3 -I scripts/build_course.py <korean-dictionary 폴더>
@ 섹션 이름|소개   # 단원 이름|단원 안내   낱말=뜻, ...(20개)   ~반대말/짝, ...   문장 > 뜻(6개)
"""
import glob, json, sys
root, secs, bad = sys.argv[1], [], []
for path in sorted(glob.glob(root + '/course/*.txt')):
    for n, line in enumerate(open(path, encoding='utf8'), 1):
        line, at = line.strip(), f'{path.split("/")[-1]}:{n}'
        if not line:
            continue
        if line[0] == '@':
            t, d = line[1:].strip().split('|')
            secs.append(dict(t=t, d=d, u=[]))
        elif line[0] == '#':
            t, d = line[1:].strip().split('|')
            u = dict(t=t, d=d, w=[], s=[], r=[])
            secs[-1]['u'].append(u)
        elif line[0] == '~':
            u['r'] = [x.strip().split('/') for x in line[1:].split(',')]
            bad += [f'짝 오류 {at} {x}' for x in u['r'] if len(x) != 2]
        elif ' > ' in line:
            u['s'].append([x.strip() for x in line.split(' > ')])
        else:
            u['w'] = [x.strip().split('=') for x in line.split(',')]
            bad += [f'낱말 오류 {at} {x}' for x in u['w'] if len(x) != 2 or not all(x)]
names = []
for s in secs:
    if len(s['u']) != 15:
        bad.append(f"단원 수 {s['t']} {len(s['u'])}")
    for u in s['u']:
        names.append(u['t'])
        if len(u['w']) != 20:
            bad.append(f"낱말 {len(u['w'])}개 {u['t']}")
        if len(u['s']) != 6:
            bad.append(f"문장 {len(u['s'])}개 {u['t']}")
        for k, name in ((0, '낱말'), (1, '뜻')):
            v = [w[k] for w in u['w']]
            bad += [f"{name} 겹침 {u['t']} {x}" for x in set(v) if v.count(x) > 1]
        bad += [f"짧은 문장 {u['t']} {x[0]}" for x in u['s'] if len(x[0].split()) < 3 and u['t'] != '나와 너']
if bad or len(secs) != 5 or len(set(names)) != 75:
    sys.exit('\n'.join(bad) + f'\n섹션 {len(secs)} 단원 {len(set(names))}')
json.dump(secs, open(root + '/data/course.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'), indent=0)
print(f"섹션 {len(secs)}, 단원 {len(names)}, 낱말 {sum(len(u['w']) for s in secs for u in s['u'])}, 문장 {sum(len(u['s']) for s in secs for u in s['u'])}")
