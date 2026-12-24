#!/usr/bin/env python3
"""국립국어원 사전 XML에서 표제어 목록과 참고 자료를 뽑아 data/ 를 만든다.

사용: python3 -I scripts/build_index.py <korean-dict-nikl 폴더> <libhangul hanja.txt> <data 폴더>

표준국어대사전과 우리말샘의 예문은 (출판물 인용이 섞여 있어) 쓰지 않는다. 뜻풀이와 기초사전 예문은
ref/에 담아 카드를 쓰고 검사할 때 기준으로 삼는다.
"""
import io, re, sys, json, glob, os
from multiprocessing import Pool
import xml.etree.ElementTree as ET

SRC, HANJA, OUT = sys.argv[1:4]
SHARDS = 64
MAXDEF = 160


def clean(w):
    w = re.sub(r'<[^>]+>', '', w or '')
    w = re.sub(r'(?<=\D)\d\d$', '', w.strip())      # 어깨번호: 가01 -> 가
    w = re.sub(r'\((이|가|을|를|은|는|에|의|로|도)\)', r'\1', w)   # 발(이) 넓다 -> 발이 넓다
    return re.sub(r'\s+', ' ', w.replace('-', '').replace('^', ' ').replace('ㆍ', '·')).strip()


def forms(w):
    """발이 넓다[너르다] -> [발이 넓다, 발이 너르다], 가뭄에 콩 나듯 (한다) -> [가뭄에 콩 나듯]"""
    tidy = lambda x: re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)|\[[^\]]*\]', '', x)).strip()
    out = [tidy(w)]
    for m in re.finditer(r'(\S+)\[([^\]]+)\]', w):
        out += [tidy(w[:m.start()] + alt.strip() + w[m.end():]) for alt in m[2].split('/')]
    return [x for x in dict.fromkeys(out) if x] or [w]


def rel(w):
    return forms(re.sub(r'\d+$', '', clean(w)))[0]


def items(path, tag):
    # 일부 파일에 XML이 허용하지 않는 제어 문자가 섞여 있다
    raw = re.sub(rb'[\x00-\x08\x0b\x0c\x0e-\x1f]', b'', open(path, 'rb').read())
    for _, el in ET.iterparse(io.BytesIO(raw)):
        if el.tag == tag:
            yield el
            el.clear()


def shorten(d):
    d = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', d or '')).strip()
    d = re.sub(r'(?<=[가-힣])\d\d?(?=’)', '', d)      # ‘충분하다01’의 어근 -> ‘충분하다’의 어근
    return d if len(d) <= MAXDEF else d[:MAXDEF] + '…'


# 자료에 섞인 다른 꼴의 한자를 우리나라에서 쓰는 꼴로 맞춘다
GLYPH = str.maketrans('絕豐艷兔', '絶豊艶兎')


def origin(info):
    parts = []
    for o in info.findall('original_language_info'):
        lang = o.findtext('language_type') or ''
        if '병기' in lang:      # 한자를 둘로 적은 말(嫉妬/嫉妒)은 앞의 것만 쓴다
            break
        t = (o.findtext('original_language') or '').strip().translate(GLYPH)
        if t and t != 'null':
            parts.append((t, lang))
    if not parts or all(l == '고유어' for _, l in parts):
        return ''
    # 한자 말고는 언어 이름을 밝힌다
    langs = [l for _, l in parts if l not in ('한자', '고유어', '')]
    s = ''.join(t for t, _ in parts)
    return s + (' (' + ', '.join(dict.fromkeys(langs)) + ')' if langs else '')


def stdict(path):
    out = []
    for it in items(path, 'item'):
        wi = it.find('word_info')
        w = clean(wi.findtext('word'))
        syn, ant, poss, defs = [], [], [], []
        for li in wi.iter('lexical_info'):
            t = li.findtext('type')
            if t in ('동의어', '비슷한말'):
                syn.append(rel(li.findtext('word')))
            elif t == '반대말':
                ant.append(rel(li.findtext('word')))
        for p in wi.findall('pos_info'):
            pos = p.findtext('pos') or ''
            if pos and pos != '품사 없음' and pos not in poss:
                poss.append(pos)
            for s in p.iter('sense_info'):
                defs.append(shorten(s.findtext('definition')))
        unit = wi.findtext('word_unit') or ''
        out.append(dict(w=w, h=origin(wi), p='·'.join(poss) if unit == '단어' else unit,
                        t=wi.findtext('word_type') or '', d=defs[:12], s=syn, a=ant, o='표준'))
    return out


def opendict(path):
    out = []
    for it in items(path, 'item'):
        wi, si = it.find('wordInfo'), it.find('senseInfo')
        # 표준어권의 일상어만: 전문어·방언·북한어·옛말은 뺀다
        if si.findtext('type') != '일반어' or si.find('cat_info') is not None:
            continue
        if wi.findtext('word_unit') != '어휘':
            continue
        d = shorten(si.findtext('definition'))
        if '→' in d or not d:
            continue
        syn, ant = [], []
        for r in si.iter('relation'):
            t = r.findtext('type')
            if t == '비슷한말':
                syn.append(rel(r.findtext('word')))
            elif t == '반대말':
                ant.append(rel(r.findtext('word')))
        out.append(dict(w=clean(wi.findtext('word')), h=origin(wi), p=si.findtext('pos') or '',
                        t=wi.findtext('word_type') or '', d=[d], s=syn, a=ant, o='우리말샘'))
    return out


def hanja_first(h):
    return h.split('/')[0].strip() if '/' in h and re.search('[\u3400-\u9fff]', h) else h


def krdict(path):
    out = []
    f = lambda e, a: next((x.get('val') for x in e.findall('feat') if x.get('att') == a), '')
    for it in items(path, 'LexicalEntry'):
        w = clean(f(it.find('Lemma'), 'writtenForm'))
        syn, ant, en, defs, exs = [], [], [], [], []
        for s in it.findall('Sense'):
            defs.append(shorten(f(s, 'definition')))
            # 기초사전 예문은 국립국어원이 직접 쓴 것이라 참고할 수 있다. 문장으로 된 것만 뜻마다 하나씩
            exs += [f(x, 'example') for x in s.findall('SenseExample') if f(x, 'type') == '문장'][:1]
            for r in s.findall('SenseRelation'):
                t = f(r, 'type')
                if t in ('유의어', '비슷한말', '동의어'):
                    syn.append(rel(f(r, 'lemma')))
                elif t == '반대말':
                    ant.append(rel(f(r, 'lemma')))
            for q in s.findall('Equivalent'):
                if f(q, 'language') == '영어':
                    en += [x.strip() for x in re.split('[;]', f(q, 'lemma')) if x.strip() and 'no equivalent' not in x]
        lv = {'초급': 1, '중급': 2, '고급': 3}.get(f(it, 'vocabularyLevel'), 0)
        out.append(dict(w=w, h=hanja_first(f(it, 'origin').translate(GLYPH)), p=f(it, 'partOfSpeech').replace('품사 없음', '') or f(it, 'lexicalUnit'),
                        t='', d=defs[:12], s=syn, a=ant, e=en, l=lv, x=exs[:3], o='기초'))
    return out


def run(job):
    kind, path = job
    return globals()[kind](path)


uniq = lambda xs, self='': [x for x in dict.fromkeys(xs) if x and x != self]
bare = lambda h: re.sub(r'[^\u3400-\u9fff\uf900-\ufaff]', '', h)


# 한 항목의 칸 순서. 끝의 빈칸은 잘라 낸다. app의 unpack()과 맞춰야 한다.
FIELDS = 'hptodsaelkx'
CODE = {'p': [], 't': ['', '고유어', '한자어', '외래어', '혼종어'], 'o': ['표준', '기초', '우리말샘']}


POS_FIX = {'관·명': '관형사·명사', '감·명': '감탄사·명사', '수·관': '수사·관형사', '문법‧표현': '문법·표현', '품사 없음': ''}


def pack(r):
    row = []
    for k in FIELDS:
        v = r.get(k) or ''
        if k == 'p':
            v = POS_FIX.get(v, v)
            if v not in CODE['p']:
                CODE['p'].append(v)
            v = CODE['p'].index(v)
        elif k in CODE:
            v = CODE[k].index(v)
        row.append(v or 0)
    while row[-1] == 0:
        row.pop()
    return row


def alike(a, b):
    """두 뜻풀이가 두 글자씩 얼마나 겹치는지 0~1"""
    g = lambda ds: {x[i:i + 2] for d in ds for x in d.split() for i in range(len(x) - 1)}
    a, b = g(a), g(b)
    return len(a & b) / max(1, min(len(a), len(b)))


def shard(w):
    h = 0
    for c in w.replace(' ', ''):
        h = (h * 31 + ord(c)) & 0xFFFFFFFF
    return h % SHARDS


CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'


def group(w):
    c = ord(w[0]) - 0xAC00
    return c // 588 if 0 <= c < 11172 else 19


if __name__ == '__main__':
    jobs = [(k, p) for k in ('stdict', 'krdict', 'opendict') for p in sorted(glob.glob(f'{SRC}/{k}/*.xml'))]
    words = {}      # 표제어 -> 동음이의어 목록
    with Pool(4) as pool:
        for (kind, _), rows in zip(jobs, pool.imap(run, jobs)):
            for w, r in ((w, dict(r)) for r in rows if r['w'] for w in forms(r['w'])):
                r['s'], r['a'] = uniq(r['s'], w)[:10], uniq(r['a'], w)[:8]
                cur = words.get(w)
                if cur is None:
                    words[w] = [r]
                elif kind == 'stdict':
                    if not any(c['d'] == r['d'] and c['h'] == r['h'] for c in cur):
                        cur.append(r)
                elif kind == 'krdict':
                    # 한자와 품사가 맞는 표준국어대사전 항목에 영어·난이도를 붙인다
                    # 소리도 한자도 같은 말이 여럿이면(먹다, 배) 뜻풀이가 가장 비슷한 항목을 고른다
                    same = [c for c in cur if bare(c['h']) == bare(r['h']) and c['o'] == '표준']
                    score = lambda c: alike(c['d'], r['d']) + (.2 if c['p'] and (c['p'] in r['p'] or r['p'] in c['p']) else 0)
                    best = max(same, key=score, default=None)
                    if best is not None and len(same) > 1 and score(best) < .3:
                        best = None
                    if best is None:
                        cur.append(r)
                    else:
                        best['k'] = (best.get('k', []) + r['d'])[:12]     # 기초사전의 쉬운 뜻풀이
                        best['x'] = (best.get('x', []) + r['x'])[:3]
                        best['e'] = uniq(best.get('e', []) + r['e'])
                        best['l'] = min([x for x in (best.get('l'), r['l']) if x] or [0])
                        best['s'] = uniq(r['s'] + best['s'])[:10]
                        best['a'] = uniq(r['a'] + best['a'])[:8]
                elif cur[0]['o'] == '우리말샘':
                    cur[0]['d'] = (cur[0]['d'] + r['d'])[:12]
                    cur[0]['s'] = uniq(cur[0]['s'] + r['s'], w)[:10]
                    cur[0]['a'] = uniq(cur[0]['a'] + r['a'], w)[:8]

    for d in ('idx', 'ref'):
        os.makedirs(f'{OUT}/{d}', exist_ok=True)
    idx, ref, chars = [[] for _ in range(20)], [[] for _ in range(SHARDS)], set()
    for w in sorted(words):
        hs = words[w]
        hs.sort(key=lambda r: (r.get('l') or 9, r['d'] and r['d'][0].startswith('→')))
        lv = min((r['l'] for r in hs if r.get('l')), default=0)
        han = uniq([bare(r['h']) for r in hs])[:4]
        idx[group(w)].append(f"{w}\t{lv or ''}\t{','.join(han)}".rstrip('\t'))
        for r in hs:
            chars.update(bare(r['h']))
            r.pop('w', None)
        ref[shard(w)].append([w, [pack(r) for r in hs]])
    for i, rows in enumerate(idx):
        open(f'{OUT}/idx/{i}.txt', 'w', encoding='utf8').write('\n'.join(rows))
    dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    for i, rows in enumerate(ref):
        open(f'{OUT}/ref/{i}.json', 'w', encoding='utf8').write('[\n' + ',\n'.join(map(dump, rows)) + '\n]')
    # 등급이 있는 기본 어휘는 처음에 바로 불러온다
    core = sorted((min(r['l'] for r in hs if r.get('l')), w) for w, hs in words.items() if any(r.get('l') for r in hs))
    open(f'{OUT}/core.txt', 'w', encoding='utf8').write('\n'.join(f'{w}\t{l}' for l, w in core))

    # 영어로 찾기: 표제어<TAB>영어 대응어
    open(f'{OUT}/en.txt', 'w', encoding='utf8').write('\n'.join(
        f"{w}\t{'; '.join(uniq([e for r in hs for e in r.get('e', [])])[:8])}" for w, hs in sorted(words.items()) if any(r.get('e') for r in hs)))

    hun = {}
    for line in open(HANJA, encoding='utf8'):
        p = line.rstrip('\n').split(':')
        if len(p) == 3 and len(p[1]) == 1 and p[1] in chars and p[2]:
            hun.setdefault(p[1], {}).setdefault(p[0], p[2])
    open(f'{OUT}/hanja.json', 'w', encoding='utf8').write('[\n' + ',\n'.join(dump([c, m]) for c, m in sorted(hun.items())) + '\n]')
    by = {}
    for hs in words.values():
        by[hs[0]['o']] = by.get(hs[0]['o'], 0) + 1
    stats = dict(headwords=len(words), entries=sum(map(len, words.values())), core=len(core), english=sum(any(r.get('e') for r in h) for h in words.values()), by=by, chars=len(chars), hun=len(hun), pos=CODE['p'])
    open(f'{OUT}/stats.json', 'w').write(json.dumps(stats, ensure_ascii=False, indent=1))
    print(stats)
