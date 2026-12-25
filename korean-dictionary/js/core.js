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

/* 부엉이 LEO */
const leo = (mood = 'hi') => {
  const up = mood === 'joy', ink = '#33190b', brow = 'stroke="#33190b" stroke-width="4.5" fill="none" stroke-linecap="round"';
  const wing = up ? 'M22 78C6 70 1 54 6 40c12 5 23 17 27 32z' : 'M21 66C9 78 8 96 18 108c9-6 14-20 13-36z';
  const eye = x => up ? `<path d="M${x - 9} 52q9-12 18 0" ${brow}/>` : mood === 'sad' ? `<path d="M${x - 9} 50q9 9 18 0" ${brow}/>` : `<circle cx="${x}" cy="49" r="9.500" fill="${ink}"/><circle cx="${x + 3}" cy="45.500" r="3.200" fill="#fff"/>`;
  return `<svg class="leo" viewBox="0 0 120 120" aria-hidden="true"><path d="M44 110v5M51 110v5M69 110v5M76 110v5" stroke="#f2a01e" stroke-width="6" stroke-linecap="round"/><path d="${wing}" fill="#6b4022"/><path d="${wing}" fill="#6b4022" transform="matrix(-1 0 0 1 120 0)"/><path d="M19 10c12 0 21 4 27 9h28c6-5 15-9 27-9 1 10-1 18-4 24 4 9 5 20 5 32 0 29-15 46-42 46S18 95 18 66c0-12 1-23 5-32-3-6-5-14-4-24z" fill="#8e5a33"/><path d="M60 78c17 0 26 7 26 17 0 9-10 14-26 14s-26-5-26-14c0-10 9-17 26-17z" fill="#f3dcb8"/><path d="M46 92q4 5 8 0M56 92q4 5 8 0M66 92q4 5 8 0M51 100q4 5 8 0M61 100q4 5 8 0" stroke="#b98552" stroke-width="2.600" fill="none" stroke-linecap="round"/><circle cx="41" cy="49" r="20" fill="#fff3df"/><circle cx="79" cy="49" r="20" fill="#fff3df"/><path d="M49 24l11 14 11-14z" fill="#6b4022"/>${eye(41)}${eye(79)}${mood === 'sad' ? '<path d="M33 60q-5 9 0 11 5-2 0-11" fill="#6cc3f5"/>' : ''}<path d="M52 56q8-6 16 0l-8 13z" fill="#f2a01e"/><path d="M25 75q35 16 70 0l1 9q-36 16-72 0z" fill="#e2483d"/><path d="M76 84l14-4 3 20-11 3z" fill="#c2362d"/></svg>`;
};
const ICON = {
  home: '<path d="M4 12l8-8 8 8v8h-6v-6h-4v6H4z"/>', learn: '<path d="M12 5L1 10l11 5 11-5zM5 13.500V18c4 3 10 3 14 0v-4.500l-7 3.200z"/>', dict: '<path d="M5 3h12a2 2 0 012 2v16H7a3 3 0 01-3-3V4zm2 13a1.500 1.500 0 000 3h10v-3zM8 7v2h8V7z"/>',
  pt: '<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>', fire: '<path d="M12 2c1 5 7 7 7 13a7 7 0 01-14 0c0-3 2-4 3-7 1 1 2 2 2 3 1-3 1-6 2-9z"/>', xp: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
  word: '<path d="M5 4h14v4h-2V7h-3.500v10H16v2H8v-2h2.500V7H7v1H5z"/>', sent: '<path d="M3 4h18v12H11l-5 5v-5H3z"/>', pair: '<path d="M3 6h8v12H3zM13 6h8v12h-8z"/>', pen: '<path d="M4 17L15 6l3 3L7 20H4zM16 5l2-2 3 3-2 2z"/>', exam: '<path d="M6 3h12v2h4v3c0 3-2 5-4.500 5A6 6 0 0113 16v3h4v2H7v-2h4v-3a6 6 0 01-4.500-3C4 13 2 11 2 8V5h4z"/>', ok: '<path d="M9 19l-6-6 2.500-2.500L9 14 18.500 4.500 21 7z"/>', lock: '<path d="M6 10V8a6 6 0 0112 0v2h1v11H5V10zm3 0h6V8a3 3 0 00-6 0z"/>', say: '<path d="M4 9v6h4l6 5V4L8 9zM17 8c2 2 2 6 0 8l1.500 1.500c3-3 3-8 0-11z"/>', x: '<path d="M5 7.500L7.500 5 12 9.500 16.500 5 19 7.500 14.500 12l4.500 4.500-2.500 2.500L12 14.500 7.500 19 5 16.500 9.500 12z"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
