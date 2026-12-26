#!/usr/bin/env python3
"""course/lang/*.txt -> data/lang/*.json
필요한 꾸러미: pypinyin, opencc-python-reimplemented, korean_romanizer
공통 원고는 70개 섹션이고, 섹션마다 낱말 한 줄과 문장 한 줄이다. 모든 언어 파일의 줄과 칸이 서로 맞아야 한다."""
import json, re, sys
from pathlib import Path
from opencc import OpenCC
from pypinyin import Style, lazy_pinyin, load_single_dict
from korean_romanizer.romanizer import Romanizer

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'course/lang', ROOT / 'data/lang'
OUT.mkdir(parents=True, exist_ok=True)
save = lambda n, o: (OUT / f'{n}.json').write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')), 'utf-8')
load_single_dict({ord('弹'): 'tán', ord('彈'): 'tán', ord('长'): 'cháng', ord('長'): 'cháng', ord('谁'): 'shéi', ord('誰'): 'shéi'})


def read(name):
    rows = [[c.strip() for c in l.split('|')] for l in (SRC / f'{name}.txt').read_text('utf-8').splitlines() if l.strip()]
    return rows[::2], rows[1::2]


def units():
    out, order = [], []
    for l in (SRC / 'units.txt').read_text('utf-8').splitlines():
        en, ko = [x.strip() for x in l.split('=')]
        if en[0] == '@':
            out.append({'en': en[2:], 'ko': ko, 's': []})
        else:
            n, en = en.split(' ', 1)
            order.append(int(n) - 1)
            out[-1]['s'].append({'en': en, 'ko': ko})
    assert sorted(order) == list(range(70)) and len(out) == 7 and all(len(u['s']) == 10 for u in out)
    return out, order


U, ORDER = units()
EN = read('en')


def pack(name, fix=lambda t: t):
    src = read(name)
    assert len(src[0]) == len(src[1]) == 70, name
    for kind in (0, 1):
        for i, (a, b) in enumerate(zip(EN[kind], src[kind])):
            if len(a) != len(b):
                sys.exit(f'{name} {i + 1}번 섹션: 칸이 {len(a)}개가 아니라 {len(b)}개')
    return {'w': [[fix(x) for x in src[0][i]] for i in ORDER], 's': [[fix(x) for x in src[1][i]] for i in ORDER]}


PUNCT = re.compile(r'[，。？！]')
NEUTRAL = dict(x.split(':') for x in """谢谢:xiè xie|地:de|对不起:duì bu qǐ|早上:zǎo shang|早上好:zǎo shang hǎo|晚上:wǎn shang|名字:míng zi|朋友:péng you|学生:xué sheng|丈夫:zhàng fu|妻子:qī zi
窗户:chuāng hu|穿衣服:chuān yī fu|休息:xiū xi|护士:hù shi|月亮:yuè liang|头发:tóu fa|眼睛:yǎn jing|聪明:cōng ming|叔叔:shū shu|告诉:gào su|知道:zhī dao|故事:gù shi|星星:xīng xing|狐狸:hú li
胡萝卜:hú luó bo|红萝卜:hóng luó bo|葡萄:pú tao|蘑菇:mó gu|咳嗽:ké sou|认识:rèn shi|喜欢:xǐ huan|戒指:jiè zhi|脏:zāng|跑得:pǎo de|清楚:qīng chu|消息:xiāo xi|运气:yùn qi|哪里:nǎ li|这里:zhè li|那里:nà li
什么时候:shén me shí hou|有时候:yǒu shí hou|钥匙:yào shi|便宜:pián yi|舌头:shé tou|石头:shí tou|木头:mù tou|老鼠:lǎo shǔ|牙齿:yá chǐ|桌子上:zhuō zi shang|街上:jiē shang|墙上:qiáng shang|沙发上:shā fā shang|花上:huā shang|天上:tiān shang|那只:nà zhī|睡觉:shuì jiào|耳朵:ěr duo|玻璃:bō li|玻璃杯:bō li bēi|玫瑰:méi gui|金子:jīn zi""".replace('\n', '|').split('|'))
twp, hans = OpenCC('s2tw'), OpenCC('t2s')
# 번체 코스는 대만에서 쓰는 낱말로 바꾼다
TAIWAN = [x.split('=') for x in '早上好=早安 利奥=里歐 奶酪=乳酪 橙子=柳橙 橙色=橘色 土豆=馬鈴薯 西红柿=番茄 胡萝卜=紅蘿蔔 卷心菜=高麗菜 连衣裙=洋裝 公共汽车=公車 自行车=腳踏車 出租车=計程車 晚点=誤點 酒店=飯店 账单=帳單 结账=結帳 圆珠笔=原子筆 螺丝刀=螺絲起子 剃须刀=刮鬍刀 互联网=網際網路 屏幕=螢幕 文件=檔案 信息=訊息 宇航员=太空人 邮递员=郵差 意大利=義大利 拐角=轉角 药店=藥局 账户=帳戶 合同=合約 网络=網路 人工智能=人工智慧 用户=使用者'.split()]


def taiwan(t):
    for a, b in TAIWAN:
        t = t.replace(a, b)
    return re.sub('鍾', '鐘', twp.convert(t)).replace('管絃', '管弦').replace('裡歐', '里歐').replace('海里', '海裡')


def pinyin(token):
    core = PUNCT.sub('', token)
    if not re.search(r'[\u4e00-\u9fff]', core):
        return token
    key = hans.convert(core)
    p = NEUTRAL[key].split(' ') if key in NEUTRAL else lazy_pinyin(key, style=Style.TONE)
    if len(key) > 1 and key[-1] == '里' and len(p) == len(key):
        p[-1] = 'li'  # '안'을 뜻하는 里는 가볍게 읽는다
    # 병음은 사전 표기를 따라 성조 변화를 적지 않는다
    p = [{'一': 'yī', '不': 'bù'}.get(c, x) if key not in NEUTRAL else x for c, x in zip(key, p)] if len(p) == len(key) else p
    out = p[0] + ''.join(("'" if x[0] in 'aāáǎàeēéěèoōóǒò' else '') + x for x in p[1:])
    return f'{core}{{{out}}}{token[len(core):]}'


zh = lambda t: ' '.join(pinyin(x) for x in t.split(' '))


def romaja(t):
    # 꾸러미가 하지 않는 비음화와 유음화를 국어의 로마자 표기법에 맞게 보탠다
    r = Romanizer(t.replace('읽고', '일고').replace('알약', '알략').replace('~', '')).romanize().strip()
    r = re.sub(r'(?<=[kpt])h', '', r) if re.search(r'[가-힣]*[^가-힣]?[하한합힌]', t) else r  # 용언의 ㅎ은 앞 받침과 어울려 거센소리가 된다
    for a, b in (('ngr', 'ngn'), ('nr', 'll'), ('lr', 'll'), ('k(?=[nm])', 'ng'), ('p(?=[nm])', 'm'), ('t(?=[nm])', 'n')):
        r = re.sub(a, b, r)
    return f'{t}{{{r}}}'



bare = lambda t: re.sub(r'\(.*?\)', '', t.split(', ')[0]).strip()

save('base', {'u': U, 'en': pack('en'), 'ko': pack('ko')})
for n in ('fr', 'de', 'it', 'es', 'pt', 'pl', 'la', 'ja', 'he', 'ar', 'el', 'tr'):
    save(n, pack(n))
save('zh-Hans', pack('zh', zh))
save('zh-Hant', pack('zh', lambda t: zh(taiwan(t))))


def korean():
    w, s = read('ko')
    return {'w': [[romaja(bare(x)) for x in w[i]] for i in ORDER], 's': [[romaja(x) for x in s[i]] for i in ORDER]}


save('ko', korean())

for n in ('us', 'in', 'au'):
    topics = []
    for l in (SRC / f'{n}.txt').read_text('utf-8').splitlines():
        if l.startswith('#'):
            en, ko = l[1:].split(' = ')
            topics.append({'en': en.strip(), 'ko': ko.strip(), 'w': []})
        elif l.strip():
            w = l.split(' = ')
            assert len(w) == 4, l
            topics[-1]['w'].append(w)
    assert len(topics) == 14 and all(len(t['w']) == 10 for t in topics), n
    save(n, topics)

def advanced():
    """course/lang/adv/*.txt: 심화 코스의 주제 20개. 짜임은 기초 원고와 같다."""
    rows = lambda n: [[c.strip() for c in l.split('|')] for l in (SRC / f'adv/{n}.txt').read_text('utf-8').splitlines() if l.strip()]
    base = rows('en')
    out = {'u': [dict(zip(('en', 'ko'), (x.strip() for x in l.split('=')))) for l in (SRC / 'adv/units.txt').read_text('utf-8').splitlines() if l.strip()]}
    def add(key, name, fix=lambda t: t):
        r = rows(name)
        assert [len(x) for x in r] == [len(x) for x in base] and len(r) == 40, name
        out[key] = {'w': [[fix(c) for c in x] for x in r[::2]], 's': [[fix(c) for c in x] for x in r[1::2]]}
    for n in ('en', 'ko', 'fr', 'de', 'it', 'es', 'pt', 'pl', 'la', 'ja', 'he', 'ar', 'el', 'tr'):
        add(n, n)
    add('kr', 'ko', romaja)
    add('zh-Hans', 'zh', zh)
    add('zh-Hant', 'zh', lambda t: zh(taiwan(t)))
    save('adv', out)


advanced()
print('ok')
