/* 코스 목록과 기본어. 화면 글은 t('한국어', 'English')로 고른다. */
const EN = () => P.base === 'en';
const t = (ko, en) => EN() ? en : ko;
const SITE = () => t('리오 스쿨', 'LEO SCHOOL');
const plain = s => s.replace(/\{[^}]*\}/g, '');
const reading = s => (s.match(/\{([^}]*)\}/g) || []).map(x => x.slice(1, -1)).join(' ');

// id: [한국어 이름, English name, 표시, 음성 언어]
const LANG = {
  gb: ['영어', 'English', 'EN', 'en-GB'], us: ['미국식 영어', 'American English', 'US', 'en-US'], in: ['인도식 영어', 'Indian English', 'IN', 'en-IN'], au: ['호주식 영어', 'Australian English', 'AU', 'en-AU'],
  fr: ['불어', 'French', 'FR', 'fr-FR'], de: ['독일어', 'German', 'DE', 'de-DE'], it: ['이탈리아어', 'Italian', 'IT', 'it-IT'], es: ['스페인어', 'Spanish', 'ES', 'es-ES'], pl: ['폴란드어', 'Polish', 'PL', 'pl-PL'],
  'zh-Hans': ['중국어(간체)', 'Chinese (Simplified)', '简', 'zh-CN'], 'zh-Hant': ['중국어(번체)', 'Chinese (Traditional)', '繁', 'zh-TW'], pt: ['포르투갈어', 'Portuguese', 'PT', 'pt-BR'],
  ar: ['아랍어', 'Arabic', 'عر', 'ar-SA'], el: ['그리스어', 'Greek', 'ΕΛ', 'el-GR'], tr: ['터키어', 'Turkish', 'TR', 'tr-TR'],
  he: ['유대어(히브리어)', 'Hebrew', 'עב', 'he-IL'], la: ['라틴어', 'Latin', 'LA', 'it-IT'], ja: ['일본어', 'Japanese', '日', 'ja-JP'], kr: ['한국어', 'Korean', '한', 'ko-KR'],
  math: ['수학', 'Maths', '÷×'], music: ['음악', 'Music', '♪'], chess: ['체스', 'Chess', ico('play')], checkers: ['체커스', 'Checkers', ico('disc')], rummy: ['럼미', 'Rummy', 'A♠'],
};
const WORLD = ['fr', 'de', 'it', 'es', 'pl', 'zh-Hans', 'zh-Hant', 'pt', 'he', 'la', 'ja', 'ar', 'el', 'tr'];
const SUBJECT = ['music', 'math', 'chess', 'checkers', 'rummy'];   // 특별 코스
const LISTS = { ko: ['gb', 'us', 'in', 'au', ...WORLD, ...SUBJECT], en: ['kr', 'us', 'in', 'au', ...WORLD, ...SUBJECT] };
/* 심화 코스는 기초 코스의 id 뒤에 -x를 붙인다: fr-x. 영어로 지역 영어를 배우는 코스에는 심화가 없다. */
const stem = id => id.replace(/-x$/, '');
for (const id of Object.keys(LANG)) if (!SUBJECT.includes(id)) LANG[id + '-x'] = [LANG[id][0] + ' 심화', 'Advanced ' + LANG[id][1], LANG[id][2], LANG[id][3]];
const hasX = id => !SUBJECT.includes(id) && !(EN() && ['us', 'in', 'au'].includes(id));
const inList = id => !!id && LISTS[P.base || 'ko'].includes(stem(id)) && (id === stem(id) || hasX(stem(id)));
const tongue = id => LANG[stem(id)][EN() ? 1 : 0];   // 코스가 가르치는 말의 이름
const nameOfCourse = id => LANG[id][EN() ? 1 : 0];
// 지역 영어는 기본어에 따라 짜임이 달라 기록을 따로 둔다
const storeKey = id => EN() && ['us', 'in', 'au'].includes(id) ? id + '-en' : id;

/* 공통 원고의 영국식 영어를 지역 영어로 바꾸는 말 */
const LOCAL = {
  us: { neighbour: 'neighbor', trousers: 'pants', grey: 'gray', film: 'movie', football: 'soccer', holiday: 'vacation', bill: 'check', theatre: 'theater', wardrobe: 'closet', programme: 'program', ill: 'sick', shop: 'store', parcel: 'package', postman: 'mail carrier', clever: 'smart', 'straight on': 'straight ahead' },
  au: { trousers: 'pants', programme: 'program' }, in: {},
};
const localise = (s, id) => Object.entries(LOCAL[id] || {}).reduce((x, [a, b]) => x.replace(RegExp(`\\b${a}\\b`, 'gi'), m => m[0] < 'a' ? b[0].toUpperCase() + b.slice(1) : b), s);

/* 코스 모양: 어느 코스나 10단원, 단원마다 30세션, 세션마다 15레슨으로 모두 4,500레슨이다.
   주제 하나를 네 세션으로 나누어(낱말 앞쪽, 뒤쪽, 문장, 모두) 익히고, 단원 끝의 두 세션은 그 단원을 되짚는다.
   세션 = { t, w: [[배우는 말, 뜻]], s: [[문장, 뜻]], pool, spool(보기로 쓸 말과 문장), ... } */
const TEN = {
  lang: [['첫걸음', 'First steps'], ['기본 말', 'Basic words'], ['하루와 계절', 'Days and seasons'], ['밖으로 나가기', 'Out and about'], ['마을과 학교와 일', 'Town, school and work'], ['나와 내 방', 'Me and my home'], ['살림과 물건', 'Household things'], ['사람과 사회', 'People and society'], ['문화와 자연', 'Culture and nature'], ['더 넓은 세상', 'The wider world']],
  langx: [['사람과 마음', 'People and minds'], ['마음과 건강', 'Feelings and health'], ['배움과 일', 'Study and work'], ['일과 경제', 'Work and the economy'], ['나라와 법', 'Nation and law'], ['법과 환경', 'Law and environment'], ['과학과 기술', 'Science and technology'], ['언론과 문학', 'Media and literature'], ['예술과 사회', 'Arts and society'], ['생각과 토론', 'Ideas and debate']],
  local: ['Meet the words', 'Say and hear', 'Spelling', 'In a sentence', 'Meet them again', 'Stronger spelling', 'More sentences', 'Switching words', 'Nearly there', 'Mastery'],
  math: ['Numbers', 'Times tables', 'Number facts', 'Fractions', 'Percent and measuring', 'Shapes and negatives', 'Algebra', 'Powers and averages', 'Data and graphs', 'Higher maths'],
  music: ['Reading notes', 'Keys and note lengths', 'Rhythm', 'Intervals', 'Scales', 'Keys and first chords', 'Chords', 'Playing together', 'Review and history', 'Advanced music'],
  chess: ['Board and pieces', 'Kings and pawns', 'Special rules', 'Captures', 'Tactics', 'Finding good moves', 'Checkmate', 'Openings', 'Plans and endgames', 'Mastery'],
  checkers: ['First steps', 'The rules', 'Moving safely', 'Captures', 'Strategy', 'Traps and plans', 'Kings', 'Seeing ahead', 'Strong play', 'Mastery'],
  rummy: ['The cards', 'Making melds', 'More melds', 'Your turn', 'Winning turns', 'Strategy', 'Speed', 'Faster still', 'Reading the game', 'Mastery'],
};
const file = once(n => get(n, 'json'));
const again_ = k => t(`단원 복습 ${k}`, `Unit review ${k}`);
// 주제 하나를 parts개의 세션으로 나눈다
function split4(x, parts, nw, ns) {
  const half = a => k => k < 2 ? a.slice(k * Math.ceil(a.length / 2), (k + 1) * Math.ceil(a.length / 2)) : a, W = nw || half(x.w), S = ns || half(x.s);
  return Array.from({ length: parts }, (_, k) => ({ ...x, t: `${x.t} ${k + 1}`, w: W(k), s: S(k).length ? S(k) : x.s, pool: x.w, spool: x.s }));
}
function review(topics, k) { const w = topics.flatMap(x => x.w.filter((_, i) => i % 2 === k)), s = topics.flatMap(x => x.s.filter((_, i) => i % 2 === k)); return { t: again_(k + 1), w, s, pool: topics.flatMap(x => x.w), spool: topics.flatMap(x => x.s), dialect: topics[0].dialect }; }
async function loadCourse(id) {
  const base = { id, tag: SUBJECT.includes(id) ? t('ko-KR', 'en-GB') : LANG[id][3], cjk: /^(zh|ja)/.test(id), rtl: /^(he|ar)/.test(id), label: EN() ? ['Unit', 'Session'] : ['단원', '세션'] };
  const tens = a => Array.from({ length: 10 }, (_, i) => a.slice(i * 7, i * 7 + 7));
  if (id === 'chess') BANK = await file('games/chess.json');
  if (SUBJECT.includes(id)) {
    const ko = EN() ? null : KO_SESSIONS[id].split('\n').map(l => l.split(/ = (.*)/)), all = SUBJECTS[id].flatMap(([, ...s]) => s).map(([x, tip, gen, a], i) => ({ t: ko ? ko[i][0] : x, tip: ko ? ko[i][1].replace(/~/g, '\n') : tip, gen, a }));
    return { ...base, subject: true, units: tens(all).map((g, i) => ({ t: (ko ? KO_TEN : TEN)[id][i], s: [...g.flatMap(x => [0, 1, 2, 3].map(k => ({ ...x, t: `${x.t} ${k + 1}`, lv: k * 2, mix: g }))), ...[0, 1].map(k => ({ t: again_(k + 1), tip: g.map(x => `${x.t}: ${x.tip.split('\n')[0]}`).join('\n'), lv: 5 + k, mix: g, all: true }))] })) };
  }
  if (id !== stem(id)) {
    // 심화: 주제 20개를 단원마다 7개씩, 두 주제씩 밀어 가며 겹쳐 배운다
    const b = await file('lang/adv.json'), g = EN() ? 'en' : 'ko', k = stem(id), fix = LOCAL[k] ? s => localise(s, k) : s => s, d = b[k] || b.en;
    const topics = b.u.map((x, i) => ({ t: x[g], w: d.w[i].map((w, j) => [fix(w.replace(/ \(.*\)$/, '')), b[g].w[i][j]]), s: d.s[i].map((s, j) => [fix(s), b[g].s[i][j]]) }));
    return { ...base, units: TEN.langx.map((x, i) => { const g7 = Array.from({ length: 7 }, (_, j) => topics[(i * 2 + j) % 20]); return { t: t(...x), s: [...g7.flatMap(y => split4(y, 4, () => y.w)), review(g7, 0), review(g7, 1)] }; }) };
  }
  const b = await file('lang/base.json'), g = EN() ? 'en' : 'ko', L10 = ['us', 'in', 'au'].includes(id);
  if (L10 && EN()) {
    // 영어를 쓰는 사람에게는 지역말만 가르친다: 열네 주제를 두 세션씩 나누어 열 단원 동안 점점 어렵게 되풀이한다
    const d = await file(`lang/${id}.json`), topics = d.map(x => ({ t: x.en, w: x.w.map(w => [w[0], w[1]]), s: x.w.map(w => [w[3], `${w[0]} = ${w[1]}`, w[0]]), dialect: true }));
    return { ...base, units: TEN.local.map(x => ({ t: x, s: [...topics.flatMap(y => split4(y, 2)), review(topics, 0), review(topics, 1)] })) };
  }
  const d = id === 'gb' || L10 ? b.en : await file(`lang/${id === 'kr' ? 'ko' : id}.json`), extra = L10 ? (await file(`lang/${id}.json`)).flatMap(x => x.w) : null;
  const topics = b.u.flatMap(u => u.s).map((x, i) => {
    const fix = L10 ? s => localise(s, id) : s => s, more = extra ? extra.slice(i * 2, i * 2 + 2) : [];
    return { t: x[g], w: [...d.w[i].map((w, j) => [fix(w.replace(/ \(.*\)$/, '')), b[g].w[i][j]]), ...more.map(w => [w[0], w[2]])], s: [...d.s[i].map((s, j) => [fix(s), b[g].s[i][j]]), ...more.map(w => [w[3], `${w[0]}: ${w[2]}`, w[0]])] };
  });
  return { ...base, units: tens(topics).map((x, i) => ({ t: t(...TEN.lang[i]), s: [...x.flatMap(y => split4(y, 4)), review(x, 0), review(x, 1)] })) };
}

/* 기록은 c['v2:코스']에 적는다. 예전 짜임(3,500레슨)으로 배운 만큼은 처음 열 때 새 짜임의 같은 주제로 옮긴다. */
function record_(id) {
  const k = storeKey(id), key_ = 'v2:' + k; if (P.c[key_]) return P.c[key_];
  const out = Array(4500).fill('0'), old = P.c[k], fill = (from, size, part) => { for (let i = 0; i < Math.floor(size * part + 1e-9); i++) out[from + i] = '3'; };
  let skip = 0;
  if (old) {
    const place = i => k.endsWith('-en') ? [Math.floor(i / 14) * 900 + i % 14 * 30, 30] : [Math.floor(i / 7) * 450 + i % 7 * 60, 60];
    for (let i = 0; i < 70; i++) fill(...place(i), old.d.slice(i * 50, i * 50 + 50).replace(/0/g, '').length / 50);
    skip = old.skip ? Math.floor(place(Math.min(69, old.skip))[0] / 150) : 0;
  }
  return P.c[key_] = { d: out.join('').replace(/0+$/, ''), skip };
}
const doneOf = id => (P.c['v2:' + storeKey(id)] || (P.c[storeKey(id)] ? record_(id) : { d: '' })).d.replace(/0/g, '').length;
