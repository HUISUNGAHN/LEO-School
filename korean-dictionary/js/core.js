/* 자료 읽기와 저장. 다른 스크립트가 함께 쓴다. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const arr = v => Array.isArray(v) ? v : [];
const get = (p, kind) => fetch('data/' + p).then(r => { if (!r.ok) throw Error(p); return r[kind](); });
const once = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k).catch(e => { m.delete(k); throw e; })); return m.get(k); }; };
const local = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
const day = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ago = then => { const m = Math.floor((Date.now() - then) / 6e4); return m < 1 ? t('방금', 'now') : m < 60 ? t(`${m}분 전`, `${m} min ago`) : m < 1440 ? t(`${Math.floor(m / 60)}시간 전`, `${Math.floor(m / 60)} h ago`) : m < 10080 ? t(`${Math.floor(m / 1440)}일 전`, `${Math.floor(m / 1440)} d ago`) : day(then).replaceAll('-', '. '); };

/* 낱말 기록: made는 Claude가 쓴 풀이, saved는 본 때와 저장 표시 */
const mine = new Map(), made = new Map(), saved = new Map();
const key = (w, i) => w + '/' + i;
const unkey = k => { const n = k.lastIndexOf('/'); return { w: k.slice(0, n), i: +k.slice(n + 1) }; };
const docId = k => [...k].map(c => c.codePointAt(0).toString(16)).join('-');
for (const [k, v] of local('dict-made') || []) made.set(k, v);
for (const [k, v] of local('dict-saved') || []) saved.set(k, v);
const keepLocal = () => { local('dict-made', [...made].slice(-300)); local('dict-saved', [...saved]); };

/* 배움 기록. 한국어 깊이 배우기(ko)는 done(레슨 번호 -> 별 개수)과 skip에,
   다른 코스는 c[코스] = { d: 레슨마다 별 개수를 한 글자씩 이은 줄, skip }에 적는다. base는 기본어, cur는 기본어별로 고른 코스.
   spent는 주간 리그가 생기기 전에 포인트로 바꾼 XP, coins는 레슨으로 받은 코인, paid는 포인트로 바꾼 코인, run은 이어서 맞힌 문제 수, rest는 마지막으로 기다린 때, gate는 시작 화면을 마쳤다는 표시. */
const MAX = 7, HOUR = 36e5;
const fresh = () => ({ v: 1, done: {}, skip: 0, c: {}, base: '', cur: {}, play: {}, xp: 0, spent: 0, coins: 0, paid: 0, run: 0, rest: 0, gate: 0, wk: null, past: [], won: [], shown: 0, days: {}, pts: { n: MAX, at: 0 }, log: [], at: 0 });
let P = { ...fresh(), ...(local('learn') || {}) };
function merge(a, b) {
  const top = (x, y) => { const o = { ...x }; for (const k in y) o[k] = Math.max(o[k] || 0, y[k]); return o; };
  const log = new Map([...arr(a.log), ...arr(b.log)].map(x => [x.at, x]));
  const now = Math.max(weekOf(Date.now()), a.wk?.w || 0, b.wk?.w || 0), byWeek = k => [...new Map([...arr(a[k]), ...arr(b[k])].sort((x, y) => (x.x || 0) - (y.x || 0)).map(x => [x.w, x])).values()].sort((x, y) => x.w - y.w);
  a = roll({ ...a }, now); b = roll({ ...b }, now);
  const wk = { w: now, e: Math.max(a.wk.e, b.wk.e), s: Math.max(a.wk.s, b.wk.s), n: Math.max(a.wk.n, b.wk.n), j: Math.min(a.wk.j || Infinity, b.wk.j || Infinity) }; if (wk.j === Infinity) wk.j = 0;
  const c = {}, x = a.c || {}, y = b.c || {}, play = {}, newer = (a.at || 0) >= (b.at || 0) ? a : b;
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
    const p = x[k]?.d || '', q = y[k]?.d || '';
    c[k] = { d: Array.from({ length: Math.max(p.length, q.length) }, (_, i) => Math.max(p[i] || 0, q[i] || 0)).join(''), skip: Math.max(x[k]?.skip || 0, y[k]?.skip || 0) };
  }
  for (const k of new Set([...Object.keys(a.play || {}), ...Object.keys(b.play || {})])) play[k] = [0, 1, 2].map(i => Math.max(a.play?.[k]?.[i] || 0, b.play?.[k]?.[i] || 0));
  return { v: 1, c, play, wk, past: byWeek('past').slice(-8), won: byWeek('won'), shown: Math.max(a.shown || 0, b.shown || 0), base: newer.base || a.base || b.base || '', goal: newer.goal || a.goal || b.goal || 0, why: newer.why || a.why || b.why || '', intro: !!(a.intro || b.intro), gate: Math.max(a.gate || 0, b.gate || 0), spent: Math.max(a.spent || 0, b.spent || 0), coins: Math.max(a.coins || 0, b.coins || 0), paid: Math.max(a.paid || 0, b.paid || 0), rest: Math.max(a.rest || 0, b.rest || 0), run: newer.run || 0, cur: { ...a.cur, ...b.cur, ...newer.cur }, done: top(a.done, b.done), skip: Math.max(a.skip || 0, b.skip || 0), xp: Math.max(a.xp || 0, b.xp || 0), days: top(a.days, b.days),
    pts: (a.at || 0) >= (b.at || 0) ? a.pts : b.pts, log: [...log.values()].sort((x, y) => x.at - y.at).slice(-200), at: Math.max(a.at || 0, b.at || 0) };
}
// 가득 차지 않았을 때 at부터 한 시간마다 하나씩 찬다
function points() {
  const p = P.pts, now = Date.now();
  if (p.n >= MAX) return { n: MAX, wait: 0 };
  if (p.at > now) p.at = now;
  const got = Math.floor((now - p.at) / HOUR);
  if (got > 0) { p.n = Math.min(MAX, p.n + got); p.at += got * HOUR; }
  return { n: p.n, wait: p.n >= MAX ? 0 : HOUR - (now - p.at) };
}
function lose() {
  points();
  if (P.pts.n >= MAX) P.pts.at = Date.now();
  P.pts.n = Math.max(0, P.pts.n - 1);
  saveP();
  return P.pts.n;
}
// 포인트를 n개 보탠다. 7개를 넘지 않는다.
function gain(n) { points(); P.pts.n = Math.min(MAX, P.pts.n + n); }
const clock = ms => { const s = Math.ceil(ms / 1000); const m = Math.floor(s / 60), r = String(s % 60).padStart(2, '0'); return t(`${m}분 ${r}초`, `${m}:${r}`); };
/* 주간 리그. 한 주는 한국 시각 월요일 0시에 바뀐다. 모두가 같은 때에 바뀌도록 기기의 시간대는 쓰지 않는다.
   P.wk는 이번 주 { w 주 번호, e 번 XP, s 포인트로 바꾼 XP, n 마친 레슨, j 리더보드에 들어간 때(0이면 아직) },
   P.past는 들어갔던 지난 주들 { w, lg 리그, x XP, j }, P.won은 셈을 마친 결과 { w, lg, no 등수, of 사람 수, to 다음 리그, coins, cup }. */
const WEEK = 168 * HOUR, WEEK0 = 87 * HOUR, NEED = 5, ROOM = 15, UP = 5, DOWN = 5, PRIZE = [10000, 5000, 3000], TOP = 8;
const weekOf = at => Math.floor((at - WEEK0) / WEEK), weekEnd = w => (w + 1) * WEEK + WEEK0;
const leagueIn = p => p.won?.at(-1)?.to ?? 0;
function roll(p, w = weekOf(Date.now())) {
  p.past ||= []; p.won ||= [];
  if (!p.wk) { const a = arr(p.log).filter(x => x.xp > 0 && weekOf(x.at) === w), e = a.reduce((n, x) => n + x.xp, 0); p.wk = { w, e, s: Math.min(e, p.spent || 0), n: a.length, j: 0 }; }
  if (p.wk.w < w) { const { j, e, s } = p.wk; if (j) p.past = [...p.past, { w: p.wk.w, lg: leagueIn(p), x: Math.max(0, e - s), j }].slice(-8); p.wk = { w, e: 0, s: 0, n: 0, j: 0 }; }
  return p;
}
const wk = () => roll(P).wk;
// 리더보드에는 이번 주에 벌고 포인트로 바꾸지 않은 XP만 쓴다
const boardXp = () => Math.max(0, wk().e - wk().s);
const SWAP = 10;   // 포인트 하나의 값(XP)
function swapXp() { if (boardXp() < SWAP || points().n >= MAX) return false; wk().s += SWAP; gain(1); saveP(); return true; }
const COINS = 100;   // 포인트 하나의 값(코인)
const coinsLeft = () => Math.max(0, (P.coins || 0) + arr(P.won).reduce((n, x) => n + x.coins, 0) - (P.paid || 0));
// 코인은 레슨을 풀다가 포인트가 떨어졌을 때만 바꿀 수 있다
const midOut = () => L?.st === 'out' && L.q.length > 0 && points().n < 1;
function swapCoins() { if (coinsLeft() < COINS || !midOut()) return false; P.paid = (P.paid || 0) + COINS; gain(1); saveP(); return true; }
function streak() {
  let n = 0; const d = new Date();
  if (!P.days[day(d)]) d.setDate(d.getDate() - 1);
  while (P.days[day(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* 공유 저장소(claude.ai에서 열었을 때)
   - words: 사전 카드. 편집할 수 있는 사람만 쓴다.
   - progress/main, saved: 주인의 기록. 다른 이용자의 기록은 자기만 볼 수 있는 data/users/<id>/ 아래에 둔다.
   - data/users/<id>/profile: 이름과 생년월일이 든 가입 정보. 본인만 볼 수 있다.
   - board/<id>: 리더보드 한 줄. 아이디, 아바타, 주마다의 리그와 XP만 담고, 저마다 자기 줄만 쓴다. */
let db = null, uid = '', owner = false, editor = false, sample = null, warn = '', chain = Promise.resolve(), later = 0;
let me = local('me');   // { h: 아이디, name, birth, av: 아바타, since, at }
const sampleReady = use('sample').then(s => sample = s);
const home_ = kind => owner || !uid ? { progress: 'progress/main', saved: 'saved' }[kind] : { progress: `data/users/${uid}/progress`, saved: `data/users/${uid}/lists/saved` }[kind];
const send = (path, o) => { if (db) { o = JSON.parse(JSON.stringify(o)); chain = chain.then(() => db.doc(path).set(o)).catch(() => {}); } };
let boardErr = false, boardSent = '';
function sendBoard() {
  if (!db || !uid || !me?.h) return;
  const w = wk(), o = { h: me.h, av: me.av, w: w.w, lg: leagueIn(P), x: boardXp(), j: w.j, past: P.past }, k = JSON.stringify(o); if (k === boardSent) return; boardSent = k;
  chain = chain.then(() => db.doc(`board/${uid}`).set({ ...o, at: Date.now() })).then(() => { boardErr = false; }, () => { boardErr = true; boardSent = ''; });
}
function saveP() {
  P.at = Date.now(); local('learn', P);
  clearTimeout(later); later = setTimeout(() => { send(home_('progress'), P); sendBoard(); }, 500);
}
function saveMe(o) { me = { ...me, ...o, at: Date.now() }; local('me', me); if (uid) send(`data/users/${uid}/profile`, me); sendBoard(); }
async function put(col, k, v) {
  keepLocal();
  if (!db || (col === 'words' && !editor)) return;
  try { await db.doc(`${col === 'saved' ? home_('saved') : col}/${docId(k)}`).set(col === 'words' ? { k, v, at: Date.now() } : { k, ...v }); }
  catch { warn = t('이 기기에만 저장했습니다. 공유 저장소에는 쓰지 못했습니다.', 'Saved on this device only.'); }
}
const dbReady = Promise.all([use('db'), use('user')]).then(async ([d, u]) => {
  if (!d) return;
  if (u) { [uid, owner, editor] = await Promise.all([u.id?.(), u.isOwner?.(), u.canEdit?.()].map(x => Promise.resolve(x).catch(() => null))); uid ||= ''; }
  const read = (f, g) => f().then(g).catch(() => {});
  await Promise.all([
    read(() => d.collection('words').get(), s => s.docs.forEach(x => { const v = x.data(); if (v?.k && v.v) made.set(v.k, v.v); })),
    read(() => d.collection(home_('saved')).get(), s => s.docs.forEach(x => { const v = x.data(), old = saved.get(v?.k); if (v?.k && !(old?.at > v.at)) saved.set(v.k, { star: !!v.star, at: v.at }); })),
    read(() => d.doc(home_('progress')).get(), s => { if (s.exists) { const at = P.at; P = merge(P, s.data()); local('learn', P); if (at > s.data().at) later = -1; } else if (P.at) later = -1; }),
    uid ? read(() => d.doc(`data/users/${uid}/profile`).get(), s => { if (s.exists && !(me?.at > s.data().at)) { me = { ...s.data() }; local('me', me); } else if (me) later = -2; }) : 0,
  ]);
  db = d;
  if (later === -2) saveMe({});
  if (later < 0) { const at = P.at; saveP(); P.at = at; }
  sendBoard();
});

/* 부엉이 LEO */
const leo = (mood = 'hi') => {
  const up = mood === 'joy', brow = 'stroke="#3d2415" stroke-width="4.5" fill="none" stroke-linecap="round"';
  const wing = up ? 'M24 86C10 82 3 70 5 58c11 0 21 8 25 18z' : 'M22 78c-9 6-12 17-7 27 9-2 15-10 15-20z';
  const eye = x => up ? `<path d="M${x - 10} 56q10-13 20 0" ${brow}/>` : `<circle cx="${x}" cy="53" r="13" fill="#3d2415"/><circle cx="${x + 4.5}" cy="47.500" r="4.800" fill="#fff"/><circle cx="${x - 4.5}" cy="58.500" r="2.600" fill="#fff"/>${mood === 'sad' ? `<path d="M${x < 60 ? x - 9 : x + 9} 37L${x < 60 ? x + 7 : x - 7} 32" ${brow}/>` : ''}`;
  return `<svg class="leo" viewBox="0 0 120 120" aria-hidden="true"><path d="M50 111v3M70 111v3" stroke="#ffab2e" stroke-width="9" stroke-linecap="round"/><path d="${wing}" fill="#8f5f3c"/><path d="${wing}" fill="#8f5f3c" transform="matrix(-1 0 0 1 120 0)"/><path d="M60 68c24 0 37 9 37 23 0 13-14 21-37 21s-37-8-37-21c0-14 13-23 37-23z" fill="#b98056"/><ellipse cx="60" cy="98" rx="22" ry="13" fill="#ffe9c9"/><path d="M49 98q3.500 4 7 0M64 98q3.500 4 7 0M56.500 104q3.500 4 7 0" stroke="#d9a877" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M17 11c1-5 6-6 10-3l16 10h34l16-10c4-3 9-2 10 3 1 8-1 15-4 21 6 7 9 14 9 23 0 21-20 33-48 33S12 76 12 55c0-9 3-16 9-23-3-6-5-13-4-21z" fill="#b98056"/><path d="M51 18h18l-9 13z" fill="#8f5f3c"/><path d="M60 40c5-9 12-12 20-12 14 0 23 11 23 25 0 17-15 28-43 28S17 70 17 53c0-14 9-25 23-25 8 0 15 3 20 12z" fill="#fff4e0"/>${eye(38)}${eye(82)}<ellipse cx="29" cy="71" rx="7" ry="4.500" fill="#ffb3a7"/><ellipse cx="91" cy="71" rx="7" ry="4.500" fill="#ffb3a7"/>${mood === 'sad' ? '<path d="M27 64q-6 9 0 12 6-3 0-12" fill="#6cc3f5"/>' : ''}<path d="M55 61q5-4 10 0 1 1 0 3l-4 6q-1 1-2 0l-4-6q-1-2 0-3z" fill="#ffab2e"/><path d="M28 83q32 13 64 0 4 0 3 5-1 4-5 5-30 9-60 0-4-1-5-5-1-5 3-5z" fill="#f25f55"/><path d="M75 91l12-3 3 15q-5 4-11 3z" fill="#d9463d"/></svg>`;
};
const ICON = {
  gear: '<path fill-rule="evenodd" d="M10 2h4l.6 2.700 1.900.8 2.400-1.500 2.800 2.800-1.500 2.400.8 1.900L23.500 12v3l-2.500.6-.8 1.900 1.500 2.400-2.800 2.800-2.400-1.500-1.900.8L14 24h-4l-.6-2-1.900-.8-2.400 1.500-2.800-2.800 1.500-2.400-.8-1.900L.500 15v-3l2.500-.7.8-1.900-1.500-2.400 2.800-2.800 2.400 1.500 1.900-.8zM12 9a4 4 0 100 8 4 4 0 000-8z" transform="translate(1.200 .3) scale(.9)"/>', user: '<path d="M12 2a5 5 0 110 10 5 5 0 010-10zM3 21c0-5 4-7.500 9-7.500s9 2.500 9 7.500z"/>', rank: '<path d="M9 4h6v17H9zM2 11h6v10H2zM16 14h6v7h-6z"/>', coin: '<path fill-rule="evenodd" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 110 14 7 7 0 010-14zm-1.500 3h3v8h-3z"/>', star: '<path d="M12 2l3 6.500 7 .9-5.200 4.900 1.400 7L12 17.900l-6.200 3.400 1.400-7L2 9.400l7-.9z"/>', swap: '<path d="M7 3v4h13v3H7v4L1 8.500zM17 10v4H4v3h13v4l6-5.500z"/>',
  back: '<path d="M14 4l3 3-5 5 5 5-3 3-8-8z"/>', bell: '<path d="M12 2a2 2 0 012 2c3 1 5 3.500 5 7v5l2 2v1H3v-1l2-2v-5c0-3.500 2-6 5-7a2 2 0 012-2zm-3 18h6a3 3 0 01-6 0z"/>',
  disc: '<path d="M12 4c5 0 9 2.500 9 5.500v5c0 3-4 5.500-9 5.500s-9-2.500-9-5.500v-5C3 6.500 7 4 12 4zm0 2C8 6 5 7.700 5 9.500S8 13 12 13s7-1.700 7-3.500S16 6 12 6z"/>',
  play: '<path d="M12 2a4 4 0 012.600 7H16v2h-1.500c.200 3 1 5 3 7H6.500c2-2 2.800-4 3-7H8V9h1.400A4 4 0 0112 2zM5 19h14v3H5z"/>', clock: '<path fill-rule="evenodd" d="M12 2a10 10 0 100 20 10 10 0 000-20zm-1.500 4.500h3V11l3.500 2.500-1.700 2.400-4.800-3.400z"/>', book: '<path d="M3 5c3-1 6-1 8 .5v14C9 18 6 18 3 19zm18 0c-3-1-6-1-8 .5v14c2-1.500 5-1.500 8-.5z"/>', ear: '<path d="M12 2a7 7 0 017 7c0 4-4 5-4 9a4 4 0 01-8 0h2.500a1.500 1.500 0 003 0c0-5 4-6 4-9a4.500 4.500 0 00-9 0H5a7 7 0 017-7z"/>', home: '<path d="M4 12l8-8 8 8v8h-6v-6h-4v6H4z"/>', learn: '<path d="M12 5L1 10l11 5 11-5zM5 13.500V18c4 3 10 3 14 0v-4.500l-7 3.200z"/>', dict: '<path d="M5 3h12a2 2 0 012 2v16H7a3 3 0 01-3-3V4zm2 13a1.500 1.500 0 000 3h10v-3zM8 7v2h8V7z"/>',
  pt: '<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>', fire: '<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 3-7 1 1 2 2 2 3 1-3 1-6 2-9z"/>', xp: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
  word: '<path d="M5 4h14v4h-2V7h-3.500v10H16v2H8v-2h2.500V7H7v1H5z"/>', sent: '<path d="M3 4h18v12H11l-5 5v-5H3z"/>', pair: '<path d="M3 6h8v12H3zM13 6h8v12h-8z"/>', pen: '<path d="M4 17L15 6l3 3L7 20H4zM16 5l2-2 3 3-2 2z"/>', exam: '<path d="M6 3h12v2h4v3c0 3-2 5-4.500 5A6 6 0 0113 16v3h4v2H7v-2h4v-3a6 6 0 01-4.500-3C4 13 2 11 2 8V5h4z"/>', ok: '<path d="M9 19l-6-6 2.500-2.500L9 14 18.500 4.500 21 7z"/>', lock: '<path d="M6 10V8a6 6 0 0112 0v2h1v11H5V10zm3 0h6V8a3 3 0 00-6 0z"/>', say: '<path d="M4 9v6h4l6 5V4L8 9zM17 8c2 2 2 6 0 8l1.500 1.500c3-3 3-8 0-11z"/>', x: '<path d="M5 7.500L7.500 5 12 9.500 16.500 5 19 7.500 14.500 12l4.500 4.500-2.500 2.500L12 14.500 7.500 19 5 16.500 9.500 12z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
