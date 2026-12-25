/* 코스 목록과 기본어. 화면 글은 t('한국어', 'English')로 고른다. */
const EN = () => P.base === 'en';
const t = (ko, en) => EN() ? en : ko;
const plain = s => s.replace(/\{[^}]*\}/g, '');
const reading = s => (s.match(/\{([^}]*)\}/g) || []).map(x => x.slice(1, -1)).join(' ');

// id: [한국어 이름, English name, 표시, 음성 언어]
const LANG = {
  gb: ['영어', 'English', 'EN', 'en-GB'], us: ['미국식 영어', 'American English', 'US', 'en-US'], in: ['인도식 영어', 'Indian English', 'IN', 'en-IN'], au: ['호주식 영어', 'Australian English', 'AU', 'en-AU'],
  fr: ['불어', 'French', 'FR', 'fr-FR'], de: ['독일어', 'German', 'DE', 'de-DE'], it: ['이탈리아어', 'Italian', 'IT', 'it-IT'], es: ['스페인어', 'Spanish', 'ES', 'es-ES'], pl: ['폴란드어', 'Polish', 'PL', 'pl-PL'],
  'zh-Hans': ['중국어(간체)', 'Chinese (Simplified)', '简', 'zh-CN'], 'zh-Hant': ['중국어(번체)', 'Chinese (Traditional)', '繁', 'zh-TW'], pt: ['포르투갈어', 'Portuguese', 'PT', 'pt-BR'],
  he: ['유대어(히브리어)', 'Hebrew', 'עב', 'he-IL'], la: ['라틴어', 'Latin', 'LA', 'it-IT'], ja: ['일본어', 'Japanese', '日', 'ja-JP'], kr: ['한국어', 'Korean', '한', 'ko-KR'],
  ko: ['한국어 깊이 배우기', 'Korean', '한', 'ko-KR'],
  math: ['수학', 'Maths', '÷×'], music: ['음악', 'Music', '♪'], chess: ['체스', 'Chess', ico('play')], checkers: ['체커스', 'Checkers', ico('disc')], rummy: ['럼미', 'Rummy', 'A♠'],
};
const WORLD = ['fr', 'de', 'it', 'es', 'pl', 'zh-Hans', 'zh-Hant', 'pt', 'he', 'la', 'ja'];
const LISTS = { ko: ['gb', 'us', 'in', 'au', ...WORLD, 'ko'], en: ['kr', 'us', 'in', 'au', ...WORLD, 'math', 'music', 'chess', 'checkers', 'rummy'] };
const SUBJECT = ['math', 'music', 'chess', 'checkers', 'rummy'];
const nameOfCourse = id => LANG[id][EN() ? 1 : 0];
// 지역 영어는 기본어에 따라 짜임이 달라 기록을 따로 둔다
const storeKey = id => EN() && ['us', 'in', 'au'].includes(id) ? id + '-en' : id;

/* 공통 원고의 영국식 영어를 지역 영어로 바꾸는 말 */
const LOCAL = {
  us: { neighbour: 'neighbor', trousers: 'pants', grey: 'gray', film: 'movie', football: 'soccer', holiday: 'vacation', bill: 'check', theatre: 'theater', wardrobe: 'closet', programme: 'program', ill: 'sick', shop: 'store', parcel: 'package', postman: 'mail carrier', clever: 'smart', 'straight on': 'straight ahead' },
  au: { trousers: 'pants', programme: 'program' }, in: {},
};
const localise = (s, id) => Object.entries(LOCAL[id] || {}).reduce((x, [a, b]) => x.replace(RegExp(`\\b${a}\\b`, 'gi'), m => m[0] < 'a' ? b[0].toUpperCase() + b.slice(1) : b), s);

/* 코스 모양: units[단원].s[섹션] = { t, w: [[배우는 말, 뜻]], s: [[문장, 뜻]], ... }
   ko만 예전 짜임(5개 섹션, 75개 단원, 750개 레슨)을 그대로 쓴다. */
const file = once(n => get(n, 'json'));
async function loadCourse(id) {
  const base = { id, n: 10, per: 5, tag: LANG[id][3], cjk: /^(zh|ja)/.test(id), rtl: id === 'he' };
  if (id === 'ko') {
    const d = await file('course.json');
    return { ...base, per: 1, hop: 150, tag: 'ko-KR', units: d.map(x => ({ t: x.t, s: x.u.map(u => ({ ...u, w: u.w, s: u.s, tip: u.d })) })), label: ['섹션', '단원'] };
  }
  const shape = { ...base, hop: 50, label: EN() ? ['Unit', 'Section'] : ['단원', '섹션'] };
  if (id === 'chess') BANK = await file('games/chess.json');
  if (SUBJECT.includes(id)) return { ...shape, subject: true, units: SUBJECTS[id].map(([title, ...s]) => ({ t: title, s: s.map(([x, tip, gen, a]) => ({ t: x, tip, gen, a })) })) };
  const b = await file('lang/base.json'), g = EN() ? 'en' : 'ko', L10 = ['us', 'in', 'au'].includes(id);
  if (L10 && EN()) {
    // 영어를 쓰는 사람에게는 지역말만 가르친다: 열네 주제를 다섯 걸음으로 되풀이한다
    const d = await file(`lang/${id}.json`), step = ['Meanings', 'Spelling', 'In a sentence', 'Switching to local words', 'Mastery'];
    const all = step.flatMap((st, k) => d.map(x => ({ t: `${x.en}: ${st}`, w: x.w.map(w => [w[0], w[1]]), s: x.w.map(w => [w[3], `${w[0]} = ${w[1]}`, w[0]]), focus: k, dialect: true })));
    return { ...shape, units: [...Array(7)].map((_, i) => ({ t: [`Meanings`, 'Meanings and spelling', 'Spelling', 'In a sentence', 'Local words', 'Local words and mastery', 'Mastery'][i], s: all.slice(i * 10, i * 10 + 10) })) };
  }
  const d = id === 'gb' || L10 ? b.en : await file(`lang/${id === 'kr' ? 'ko' : id}.json`), extra = L10 ? (await file(`lang/${id}.json`)).flatMap(x => x.w) : null;
  let n = 0;
  return { ...shape, units: b.u.map(u => ({ t: u[g], s: u.s.map(x => {
    const i = n++, fix = L10 ? s => localise(s, id) : s => s, more = extra ? extra.slice(i * 2, i * 2 + 2) : [];
    return { t: x[g], w: [...d.w[i].map((w, j) => [fix(w.replace(/ \(.*\)$/, '')), b[g].w[i][j]]), ...more.map(w => [w[0], w[2]])], s: [...d.s[i].map((s, j) => [fix(s), b[g].s[i][j]]), ...more.map(w => [w[3], `${w[0]}: ${w[2]}`, w[0]])] };
  }) })) };
}
