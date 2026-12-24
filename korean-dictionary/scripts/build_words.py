#!/usr/bin/env python3
"""entries/*.txt(직접 쓴 풀이)를 검사해 data/words.json으로 묶는다.

사용: python3 -I scripts/build_words.py <korean-dictionary 폴더>
예문이 셋이면 두 번째 칸에 ;;로 이어 쓴다. 뜻이 사전과 멀면 알려 준다.
한 줄 형식: 표제어|품사|한자 훈 음,...|영어|뜻 ;; 둘째 뜻|예문>영어|예문>영어|비슷한말|반대말|맥락
"""
import glob, json, sys
root = sys.argv[1]
heads = {l.split('\t')[0].replace(' ', '') for p in glob.glob(root + '/data/idx/*.txt') for l in open(p, encoding='utf8').read().split('\n')}
hun = {c: m for c, m in json.load(open(root + '/data/hanja.json', encoding='utf8'))}
ref = {w: rows for p in glob.glob(root + '/data/ref/*.json') for w, rows in json.load(open(p, encoding='utf8'))}
out, seen, bad, note = [], set(), 0, []


def near(d, w):
    """뜻풀이가 사전의 어느 뜻과 가장 많이 겹치는지 0~1"""
    g = lambda s: {x[i:i + 2] for x in s.split() for i in range(len(x) - 1)}
    a = g(d)
    senses = [s for r in ref.get(w, []) for k in (4, 9) if len(r) > k and r[k] for s in r[k]]
    return max((len(a & g(s)) / max(1, min(len(a), len(g(s)))) for s in senses), default=0)


for path in sorted(glob.glob(root + '/entries/*.txt')):
    for n, line in enumerate(open(path, encoding='utf8'), 1):
        f = line.rstrip('\n').split('|')
        at = f'{path.split("/")[-1]}:{n} {f[0]}'
        if len(f) != 10:
            print('칸 수 오류', len(f), at); bad += 1; continue
        w, pos, han, en, defs, e1, e2, syn, ant, ctx = f
        if w in seen:
            print('중복', at); bad += 1
        seen.add(w)
        h = []
        for x in filter(None, han.split(',')):
            c, g = x.split(' ', 1)
            h.append([c, g])
            if c not in hun:
                note.append(f'한자표에 없음 {c} {at}')
        if h:
            syl = [c for c in w if c != '적' or len(w) == len(h)]
            for s, (c, g) in zip(syl, h):
                if s not in g.split()[-1] and s not in hun.get(c, {}):
                    print('음 불일치', s, c, g, at); bad += 1
            for c, g in h:
                r = g.split()[-1]
                if c in hun and r not in hun[c] and not any(r in v for v in hun[c].values()):
                    note.append(f'음 확인 {c} {g} {at}')
        sp = lambda s: [x.strip() for x in s.split(',') if x.strip()]
        for x in sp(syn) + sp(ant):
            if x.replace(' ', '') not in heads:
                note.append(f'목록에 없는 말 {x} {at}')
        if w.replace(' ', '') not in heads:
            note.append(f'표제어 없음 {at}')
        for d in defs.split(';;'):
            if near(d.strip(), w) < .4:
                note.append(f'사전 뜻과 멂, 확인할 것: {d.strip()} {at}')
        ex = [x.strip().split('>', 1) for e in (e1, e2) for x in e.split(';;')]
        if any(len(e) != 2 for e in ex):
            print('예문 오류', at); bad += 1; continue
        out.append(dict(w=w, p=pos, h=h, en=en, d=[x.strip() for x in defs.split(';;')], x=ex, s=sp(syn), a=sp(ant), c=ctx))
print('\n'.join(note))
if bad:
    sys.exit(f'{bad}건 오류')
with open(root + '/data/words.json', 'w', encoding='utf8') as fp:
    fp.write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n]')
print(len(out), '개 저장')
