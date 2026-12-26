#!/usr/bin/env python3
"""한국어기초사전의 다국어 대역을 뒤집어 외국어 사전을 만든다: data/lex/
사용: PYTHONPATH=<pypinyin, opencc 폴더> python3 scripts/build_lexicon.py <한국어기초사전 XML 폴더>

s/<n>.json  뜻 묶음: [한국어 표제어, 한자, 품사, 등급, 한국어 뜻, 영어 대응어, 영어 뜻, 한국어 예문]
<언어>.txt  표제어 목록: 표제어 \t 읽기(번체) \t 뜻 번호들 \t 짧은 한국어 뜻
"""
import html, json, re, sys, glob, unicodedata
from collections import Counter
from pathlib import Path
from multiprocessing import Pool
import xml.etree.ElementTree as ET
from opencc import OpenCC
from pypinyin import Style, lazy_pinyin

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'data/lex'
LANGS = {'영어': 'en', '일본어': 'ja', '중국어': 'zh', '프랑스어': 'fr', '스페인어': 'es', '아랍어': 'ar'}
SHARD, LEVEL = 1000, {'초급': 1, '중급': 2, '고급': 3}
squash = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'&quot(?!;)', '&quot;', s or '')).replace('\u200b', '')).strip()


def parse(path):
    raw = re.sub(rb'[\x00-\x08\x0b\x0c\x0e-\x1f]', b'', Path(path).read_bytes())
    out = []
    for e in ET.fromstring(raw).iter('LexicalEntry'):
        f = {x.get('att'): x.get('val') for x in e.findall('feat')}
        word = squash(e.find("Lemma/feat[@att='writtenForm']").get('val')).replace('^', ' ').replace('-', '')
        for s in e.findall('Sense'):
            g = {x.get('att'): x.get('val') for x in s.findall('feat')}
            eq = {}
            for q in s.findall('Equivalent'):
                v = {x.get('att'): x.get('val') for x in q.findall('feat')}
                if v.get('language') in LANGS:
                    eq[LANGS[v['language']]] = (squash(v.get('lemma')), squash(v.get('definition')))
            if not eq or not g.get('definition'):
                continue
            ex = [squash(x.find("feat[@att='example']").get('val')) for x in s.findall('SenseExample') if x.find("feat[@att='type']").get('val') == '문장']
            ex = min((x for x in ex if len(x) <= 60), key=lambda x: abs(len(x) - 28), default='')
            en = eq.get('en', ('', ''))
            pos = f.get('partOfSpeech') or ''
            out.append(([word, squash(f.get('origin')), '' if pos == '품사 없음' else pos, LEVEL.get(f.get('vocabularyLevel'), 0), squash(g['definition']), en[0], en[1], ex], {k: v[0] for k, v in eq.items()}))
    return out


TASHKEEL = re.compile(r'[\u064b-\u0652\u0670\u0640]')


def lemmas(lang, text):
    """대역 칸 하나를 표제어로 나눈다. 돌려주는 값은 (표제어, 읽기)"""
    text = re.sub(r'\([^)]*\)|（[^）]*）|\[[^\]]*\]|<[^>]*>', '', text)
    for x in re.split({'ja': r'[。、,;；]', 'zh': r'[，、；。,;]', 'ar': r'[،,;؛/]'}.get(lang, r'[,;/]'), text):
        x, read = squash(x), ''
        if lang == 'ja':
            m = re.fullmatch(r'(.+?)【(.+?)】(.*)', x)
            if m:
                x, read = m[2].split('・')[0], m[1]
        if lang == 'ar':
            read, x = (x if TASHKEEL.search(x) else ''), TASHKEEL.sub('', x)
        x = x.strip(' .·…~-')
        # 풀어 쓴 설명은 표제어가 아니다
        limit = {'ja': 14, 'zh': 9}.get(lang, 34)
        if not x or len(x) > limit or len(x.split()) > 4 or re.search(r'[가-힣【】:：“”"]', x) or 'لا يوجد' in x:
            continue
        yield x, read


if __name__ == '__main__':
    with Pool(4) as p:
        rows = [r for part in p.map(parse, sorted(glob.glob(str(SRC / '*.xml')))) for r in part]
    rows.sort(key=lambda r: (r[0][0], r[0][4]))
    (OUT / 's').mkdir(parents=True, exist_ok=True)
    for i in range(0, len(rows), SHARD):
        (OUT / f's/{i // SHARD}.json').write_text(json.dumps([r[0] for r in rows[i:i + SHARD]], ensure_ascii=False, separators=(',', ':')), 'utf-8')
    tw = OpenCC('s2twp')
    for lang in LANGS.values():
        book = {}
        for i, (s, eq) in enumerate(rows):
            for k, (x, read) in enumerate(lemmas(lang, eq.get(lang, ''))):
                key = unicodedata.normalize('NFC', x)
                if lang in ('en', 'fr', 'es') and key.lower() in book:
                    key = key.lower()
                b = book.setdefault(key, ['', []])
                b[0] = b[0] or read
                b[1].append((k, s[3] or 9, i))   # 대역의 앞에 적힌 말일수록, 쉬운 말일수록 먼저
        lines = []
        for x in sorted(book):
            read, ids = book[x]
            many = Counter(rows[i][0][0] for *_, i in ids)   # 같은 한국어 낱말의 뜻이 여럿 걸리면 더 알맞은 짝이다
            ids = [i for *_, i in sorted(set(ids), key=lambda y: (y[0], y[1], -many[rows[y[2]][0][0]], y[2]))][:20]
            if lang == 'zh':
                t = tw.convert(x)
                read = ' '.join(lazy_pinyin(x, style=Style.TONE)) + (f'|{t}' if t != x else '')
            gloss = ', '.join(dict.fromkeys(rows[i][0][0] for i in ids[:4]))
            lines.append('\t'.join([x, read, ' '.join(map(str, ids)), gloss]))
        (OUT / f'{lang}.txt').write_text('\n'.join(lines), 'utf-8')
        print(lang, len(lines))
    print('뜻', len(rows))
