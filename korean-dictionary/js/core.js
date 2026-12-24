/* 자료 읽기와 저장. 다른 스크립트가 함께 쓴다. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const arr = v => Array.isArray(v) ? v : [];
const get = (p, kind) => fetch('data/' + p).then(r => { if (!r.ok) throw Error(p); return r[kind](); });
const once = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k).catch(e => { m.delete(k); throw e; })); return m.get(k); }; };
const local = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
const day = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ago = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : m < 10080 ? `${Math.floor(m / 1440)}일 전` : day(t).replaceAll('-', '. '); };

/* 낱말 기록: made는 Claude가 쓴 풀이, saved는 본 때와 저장 표시 */
const mine = new Map(), made = new Map(), saved = new Map();
const key = (w, i) => w + '/' + i;
const unkey = k => { const n = k.lastIndexOf('/'); return { w: k.slice(0, n), i: +k.slice(n + 1) }; };
const docId = k => [...k].map(c => c.codePointAt(0).toString(16)).join('-');
for (const [k, v] of local('dict-made') || []) made.set(k, v);
for (const [k, v] of local('dict-saved') || []) saved.set(k, v);
const keepLocal = () => { local('dict-made', [...made].slice(-300)); local('dict-saved', [...saved]); };

/* 배움 기록. done: 레슨 번호(0~749) -> 별 개수 */
const MAX = 7, HOUR = 36e5;
const fresh = () => ({ v: 1, done: {}, skip: 0, xp: 0, days: {}, pts: { n: MAX, at: 0 }, log: [], at: 0 });
let P = { ...fresh(), ...(local('learn') || {}) };
function merge(a, b) {
  const top = (x, y) => { const o = { ...x }; for (const k in y) o[k] = Math.max(o[k] || 0, y[k]); return o; };
  const log = new Map([...arr(a.log), ...arr(b.log)].map(x => [x.at, x]));
  return { v: 1, done: top(a.done, b.done), skip: Math.max(a.skip || 0, b.skip || 0), xp: Math.max(a.xp || 0, b.xp || 0), days: top(a.days, b.days),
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
const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; };
function streak() {
  let n = 0; const d = new Date();
  if (!P.days[day(d)]) d.setDate(d.getDate() - 1);
  while (P.days[day(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* 공유 저장소(claude.ai에서 열었을 때) */
let db = null, sample = null, warn = '', chain = Promise.resolve(), later = 0;
const sampleReady = use('sample').then(s => sample = s);
function saveP() {
  P.at = Date.now(); local('learn', P);
  clearTimeout(later);
  later = setTimeout(() => { if (db) { const o = JSON.parse(JSON.stringify(P)); chain = chain.then(() => db.doc('progress/main').set(o)).catch(() => {}); } }, 500);
}
async function put(col, k, v) {
  keepLocal();
  if (!db) return;
  try { await db.doc(`${col}/${docId(k)}`).set(col === 'words' ? { k, v, at: Date.now() } : { k, ...v }); }
  catch { warn = '이 기기에만 저장했습니다. 공유 저장소에는 쓰지 못했습니다.'; }
}
const dbReady = use('db').then(async d => {
  if (!d) return;
  const read = (f, g) => f().then(g).catch(() => {});
  await Promise.all([
    read(() => d.collection('words').get(), s => s.docs.forEach(x => { const v = x.data(); if (v?.k && v.v) made.set(v.k, v.v); })),
    read(() => d.collection('saved').get(), s => s.docs.forEach(x => { const v = x.data(), old = saved.get(v?.k); if (v?.k && !(old?.at > v.at)) saved.set(v.k, { star: !!v.star, at: v.at }); })),
    read(() => d.doc('progress/main').get(), s => { if (s.exists) { const at = P.at; P = merge(P, s.data()); local('learn', P); if (at > s.data().at) later = -1; } else if (P.at) later = -1; }),
  ]);
  db = d;
  if (later === -1) { const at = P.at; saveP(); P.at = at; }
});

/* 호랑이 '호야' */
const tiger = (mood = 'hi') => `<svg class="tiger" viewBox="0 0 120 120" aria-hidden="true"><path d="M22 116c0-26 14-38 38-38s38 12 38 38z" fill="#f79a2b"/><path d="M42 116c0-16 6-24 18-24s18 8 18 24z" fill="#fff3df"/><path d="M26 102l10-3M25 110l10-1M94 102l-10-3M95 110l-10-1" stroke="#4a2a16" stroke-width="4" stroke-linecap="round"/><circle cx="29" cy="24" r="14" fill="#f79a2b"/><circle cx="91" cy="24" r="14" fill="#f79a2b"/><circle cx="29" cy="25" r="7" fill="#ffd3b0"/><circle cx="91" cy="25" r="7" fill="#ffd3b0"/><rect x="14" y="16" width="92" height="74" rx="36" fill="#f79a2b"/><path d="M60 18v13M49 19l2 10M71 19l-2 10M16 48l11 3M17 60l10 0M104 48l-11 3M103 60l-10 0" stroke="#4a2a16" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="60" cy="71" rx="24" ry="17" fill="#fff3df"/>${mood === 'sad' ? '<path d="M34 53q6-6 12 0M74 53q6-6 12 0" stroke="#4a2a16" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M50 81q10-9 20 0" stroke="#4a2a16" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M36 60q-5 9 0 11 5-2 0-11" fill="#6cc3f5"/>' : mood === 'joy' ? '<path d="M34 52q6-9 12 0M74 52q6-9 12 0" stroke="#4a2a16" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M47 72q13 20 26 0z" fill="#b8323a"/>' : '<circle cx="40" cy="50" r="7" fill="#33190b"/><circle cx="80" cy="50" r="7" fill="#33190b"/><circle cx="42.500" cy="47.500" r="2.400" fill="#fff"/><circle cx="82.500" cy="47.500" r="2.400" fill="#fff"/><path d="M50 74q5 6 10 0 5 6 10 0" stroke="#4a2a16" stroke-width="4" fill="none" stroke-linecap="round"/>'}<path d="M53 62h14l-7 8z" fill="#4a2a16"/></svg>`;
const ICON = {
  home: '<path d="M4 12l8-8 8 8v8h-6v-6h-4v6H4z"/>', learn: '<path d="M12 5L1 10l11 5 11-5zM5 13.500V18c4 3 10 3 14 0v-4.500l-7 3.200z"/>', dict: '<path d="M5 3h12a2 2 0 012 2v16H7a3 3 0 01-3-3V4zm2 13a1.500 1.500 0 000 3h10v-3zM8 7v2h8V7z"/>',
  pt: '<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>', fire: '<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 3-7 1 1 2 2 2 3 1-3 1-6 2-9z"/>', xp: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
  word: '<path d="M5 4h14v4h-2V7h-3.500v10H16v2H8v-2h2.500V7H7v1H5z"/>', sent: '<path d="M3 4h18v12H11l-5 5v-5H3z"/>', pair: '<path d="M3 6h8v12H3zM13 6h8v12h-8z"/>', pen: '<path d="M4 17L15 6l3 3L7 20H4zM16 5l2-2 3 3-2 2z"/>', exam: '<path d="M6 3h12v2h4v3c0 3-2 5-4.500 5A6 6 0 0113 16v3h4v2H7v-2h4v-3a6 6 0 01-4.500-3C4 13 2 11 2 8V5h4z"/>', ok: '<path d="M9 19l-6-6 2.500-2.500L9 14 18.500 4.500 21 7z"/>', lock: '<path d="M6 10V8a6 6 0 0112 0v2h1v11H5V10zm3 0h6V8a3 3 0 00-6 0z"/>', say: '<path d="M4 9v6h4l6 5V4L8 9zM17 8c2 2 2 6 0 8l1.500 1.500c3-3 3-8 0-11z"/>', x: '<path d="M5 7.500L7.500 5 12 9.500 16.500 5 19 7.500 14.500 12l4.500 4.500-2.500 2.500L12 14.500 7.500 19 5 16.500 9.500 12z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
