{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const arr = v => Array.isArray(v) ? v : [];
const get = (p, kind) => fetch('data/' + p).then(r => { if (!r.ok) throw Error(p); return r[kind](); });
const once = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k).catch(e => { m.delete(k); throw e; })); return m.get(k); }; };

/* 자료 */
let POS = [];   // data/stats.json의 pos
const TYPE = ['', '고유어', '한자어', '외래어', '혼종어'], SRC = ['표준국어대사전', '한국어기초사전', '우리말샘'], LV = ['', '초급', '중급', '고급'];
const SHARDS = 64;
const shard = w => { let h = 0; for (const c of w.replaceAll(' ', '')) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0; return h % SHARDS; };
const group = w => { const c = w.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? Math.floor(c / 588) : 19; };
const unpack = r => ({ h: r[0] || '', p: POS[r[1] || 0], t: TYPE[r[2] || 0], o: SRC[r[3] || 0], d: arr(r[4]), s: arr(r[5]), a: arr(r[6]), e: arr(r[7]), l: r[8] || 0 });
const loadIdx = once(g => get(`idx/${g}.txt`, 'text').then(t => t.split('\n').map(l => { const [w, v, h] = l.split('\t'); return { w, n: w.replaceAll(' ', ''), l: +v || 0, h: h || '' }; })));
const loadPos = once(() => get('stats.json', 'json').then(o => POS = o.pos));
const loadRef = once(n => Promise.all([get(`ref/${n}.json`, 'json'), loadPos(0)]).then(([a]) => new Map(a)));
const loadEn = once(() => get('en.txt', 'text').then(t => t.split('\n').map(l => { const [w, e] = l.split('\t'); return { w, e, k: e.toLowerCase() }; })));
const loadHun = once(() => get('hanja.json', 'json').then(a => new Map(a)));
const loadCore = once(() => get('core.txt', 'text').then(t => t.split('\n').map(l => { const [w, v] = l.split('\t'); return { w, n: w.replaceAll(' ', ''), l: +v, h: '' }; })));
const loadAll = () => Promise.all([...Array(20).keys()].map(loadIdx)).then(a => a.flat());

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = s => [...s].map(c => { const n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('');
const bare = h => (h.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).join('');

/* 저장소: 풀이는 words, 별표와 최근 본 말은 saved */
const mine = new Map(), made = new Map(), saved = new Map();
const key = (w, i) => w + '/' + i;
const docId = k => [...k].map(c => c.codePointAt(0).toString(16)).join('-');
let db = null, sample = null, sampleReady = null;
const local = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
for (const [k, v] of local('dict-made') || []) made.set(k, v);
for (const [k, v] of local('dict-saved') || []) saved.set(k, v);
const keepLocal = () => { local('dict-made', [...made].slice(-300)); local('dict-saved', [...saved]); };
const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
sampleReady = use('sample').then(s => sample = s);
use('db').then(async d => {
  if (!d) return;
  try {
    const [a, b] = await Promise.all([d.collection('words').get(), d.collection('saved').get()]);
    a.docs.forEach(x => { const v = x.data(); if (v?.k && v.v) made.set(v.k, v.v); });
    b.docs.forEach(x => { const v = x.data(); const old = saved.get(v?.k); if (v?.k && !(old?.at > v.at)) saved.set(v.k, { star: !!v.star, at: v.at }); });
    db = d;
  } catch { db = d; }
  if (!$('q').value) list();
  if (cur && !cur.busy) show(cur.w, cur.i, true);
});
let warn = '';
async function put(col, k, v) {
  keepLocal();
  if (!db) return;
  try { await db.doc(`${col}/${docId(k)}`).set(col === 'words' ? { k, v, at: Date.now() } : { k, ...v }); }
  catch { warn = '이 기기에만 저장했습니다. 공유 저장소에는 쓰지 못했습니다.'; }
}

/* 목록 */
let tab = 'mine', shown = [], limit = 80, turn = 0, wide = false;
const TABS = [['mine', '완성된 풀이'], ['star', '저장한 말'], ['recent', '최근 본 말']];
function row(o) {
  const on = cur && cur.w === o.w && (o.i == null || o.i === cur.i);
  return `<li><button data-w="${esc(o.w)}" ${o.i != null ? `data-i="${o.i}"` : ''} aria-current="${!!on}"><b>${esc(o.w)}</b><small>${esc(o.note || [o.h, LV[o.l || 0]].filter(Boolean).join('  '))}</small></button></li>`;
}
function draw(msg, extra = '') {
  $('msg').textContent = msg;
  $('list').innerHTML = shown.slice(0, limit).map(row).join('') + (shown.length > limit ? '<li><button class="more" data-more>더 보기</button></li>' : '') + extra;
}
function list() {
  $('tabs').hidden = false; $('tabs').style.display = '';
  $('tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('');
  const split = k => { const n = k.lastIndexOf('/'); return { w: k.slice(0, n), i: +k.slice(n + 1) }; };
  if (tab === 'mine') {
    shown = [...[...mine.values()].map(v => ({ w: v.w, note: v.en })), ...[...made].filter(([k]) => split(k).w).map(([k, v]) => ({ ...split(k), note: v.en }))].sort((a, b) => a.w.localeCompare(b.w, 'ko'));
    draw(`뜻풀이를 써 둔 말 ${shown.length}개`);
  } else {
    shown = [...saved].filter(([, v]) => tab === 'recent' || v.star).sort((a, b) => b[1].at - a[1].at).map(([k]) => ({ ...split(k), note: (made.get(k) || mine.get(split(k).w))?.en || '' }));
    draw(shown.length ? `${shown.length}개` : tab === 'star' ? '낱말 화면의 저장 단추를 누르면 여기에 모입니다.' : '아직 찾아본 말이 없습니다.');
  }
}
async function search() {
  const q = $('q').value.trim().replace(/\s+/g, ' '), me = ++turn;
  if (!q) return list();
  $('tabs').style.display = 'none';
  const n = q.replaceAll(' ', '');
  $('msg').textContent = '찾는 중';
  try {
    let hit;
    if (/^[a-z][a-z' -]*$/i.test(q)) {
      const k = q.toLowerCase(), rank = e => { const p = e.k.split('; '); const i = p.indexOf(k); return i === 0 ? 0 : i > 0 ? 1 : e.k.split(/[^a-z]+/).includes(k) ? 2 : 3; };
      const lv = new Map((await loadCore(0)).map(o => [o.w, o.l]));
      hit = (await loadEn(0)).filter(e => e.k.includes(k)).map(e => ({ w: e.w, note: e.e, r: rank(e) * 10 + (lv.get(e.w) || 4) })).sort((a, b) => a.r - b.r);
    } else if (/^[ㄱ-ㅎ]+$/.test(n)) {
      hit = (wide ? await loadAll() : await loadCore(0)).filter(o => cho(o.n).startsWith(n));
      hit.sort((a, b) => (a.n.length !== n.length) - (b.n.length !== n.length) || (a.l || 9) - (b.l || 9));
    } else if (bare(n)) {
      hit = (await loadAll()).filter(o => o.h.includes(n)).sort((a, b) => !a.h.split(',').includes(n) - !b.h.split(',').includes(n) || (a.l || 9) - (b.l || 9) || a.n.length - b.n.length);
    } else {
      const src = wide ? await loadAll() : await loadIdx(group(n));
      hit = src.filter(o => wide ? o.n.includes(n) : o.n.startsWith(n));
      const r = o => o.n === n ? 0 : o.n.startsWith(n) ? 1 : 2;
      hit.sort((a, b) => r(a) - r(b) || (a.l || 9) - (b.l || 9) || a.n.length - b.n.length);
    }
    if (me !== turn) return;
    shown = hit;
    const exact = hit.some(o => o.w.replaceAll(' ', '') === n), ko = /[가-힣]/.test(n);
    draw(hit.length ? `${hit.length.toLocaleString()}개 찾음` : '목록에 없는 말입니다. 활용형이나 새말일 수 있습니다.',
      (!wide && !/^[a-z]/i.test(q) && !bare(n) ? `<li><button class="more" data-wide>${/^[ㄱ-ㅎ]/.test(n) ? '모든 낱말에서' : `‘${esc(q)}’ 들어간 말 모두`} 찾기</button></li>` : '') +
      (ko && !exact ? `<li><button class="more" data-ask="${esc(q)}">‘${esc(q)}’ 풀이 요청</button></li>` : ''));
  } catch { if (me === turn) $('msg').textContent = '목록을 불러오지 못했습니다. 잠시 뒤 다시 찾아 주세요.'; }
}

/* 낱말 */
let cur = null;
// 표에 있는 훈음을 낱말의 소리에 맞춰 고른다. 두음 법칙이 적용된 소리(리→이)도 표에 함께 있다.
function hanjaOf(w, h, table) {
  const cs = [...h], ws = [...w.replaceAll(' ', '')], han = [...bare(h)];
  const line = cs.length === ws.length;
  return han.map((c, j) => {
    const m = table.get(c); if (!m) return [c, line ? ws[cs.indexOf(c)] : ''];
    const s = line ? ws[cs.indexOf(c, j ? cs.indexOf(han[j - 1]) : 0)] : null;
    const g = m[s] || Object.values(m)[0];
    return [c, g.split(', ').slice(0, 2).join(', ')];
  });
}
function match(w, homs) {
  const v = mine.get(w); if (!v) return -1;
  const h = v.h.map(x => x[0]).join('');
  const i = homs.findIndex(r => bare(r.h) === h && (!v.p || !r.p || v.p.includes(r.p.split('·')[0]) || r.p.includes(v.p.split('·')[0])));
  return i >= 0 ? i : Math.max(0, homs.findIndex(r => bare(r.h) === h));
}
async function show(w, i, still) {
  const me = cur = { w, i: i ?? 0, busy: false };
  if (!still) { document.body.classList.add('picked'); $('main').scrollTop = 0; if (innerWidth <= 680) scrollTo(0, 0); }
  let homs = [], table = new Map();
  try { [homs, table] = await Promise.all([loadRef(shard(w)).then(m => (m.get(w) || []).map(unpack)), loadHun(0)]); } catch { warn = '사전 자료를 불러오지 못했습니다.'; }
  if (cur !== me) return;
  const own = match(w, homs);
  if (i == null) me.i = Math.max(0, own);
  const k = key(w, me.i);
  Object.assign(me, { homs, table, r: homs[me.i] || { h: '', p: '', t: '', o: '', d: [], s: [], a: [], e: [], l: 0 }, v: made.get(k) || (own === me.i || !homs.length ? mine.get(w) : null) });
  if (!still) { const o = saved.get(k); saved.set(k, { star: !!o?.star, at: Date.now() }); put('saved', k, saved.get(k)); }
  render();
  document.querySelectorAll('#list [data-w]').forEach(b => b.setAttribute('aria-current', b.dataset.w === w && (b.dataset.i == null || +b.dataset.i === me.i)));
  if (!me.v && !still) { await sampleReady; if (cur === me && sample) ask(); else if (cur === me) render(); }
}
const chips = xs => xs.length ? `<div class="chips">${xs.map(x => `<button data-go="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '<p class="none">꼭 맞는 말이 없습니다.</p>';
function render() {
  const { w, i, homs, r, v, table } = cur;
  const from = hanjaOf(w, r.h, table);
  const h = v?.h?.length ? v.h : from;
  const std = r.d[0]?.startsWith('→') ? r.d[0].replace(/^→\s*/, '').replace(/\d*\.$/, '') : '';
  const en = v?.en || r.e.slice(0, 5).join('; ');
  const star = saved.get(key(w, i))?.star;
  const meta = [v?.p || r.p, v?.t || r.t, !bare(r.h) && r.h, r.l && `학습 난이도 ${LV[r.l]}`].filter(Boolean).join(', ');
  $('art').innerHTML = (homs.length > 1 ? `<div class="homs" role="group" aria-label="소리가 같은 말">${homs.map((x, j) => `<button data-hom="${j}" aria-pressed="${j === i}">${esc(bare(x.h) || x.h || `${w} ${j + 1}`)}</button>`).join('')}</div>` : '') +
    `<div class="top"><div><h2 class="${w.length > 6 ? 'long' : ''}">${esc(w)}</h2><p class="meta">${esc(meta)}</p></div><button id="star" aria-pressed="${!!star}">${star ? '저장됨' : '저장'}</button></div>` +
    (h.length ? `<ul class="han">${h.map(([c, g]) => `<li><span lang="ko-Hani">${esc(c)}</span><b>${esc(g)}</b></li>`).join('')}</ul>` : '') +
    (std ? `<p class="std">표준어가 아닌 말입니다. 바른 말은 <b>${esc(std)}</b>입니다.</p>` : '') +
    (en ? `<p class="en" lang="en">${esc(en)}</p>` : '') +
    (v ? `<h3>뜻</h3>${v.d.length > 1 ? `<ol class="defs">${v.d.map(d => `<li>${esc(d)}</li>`).join('')}</ol>` : `<p class="defs">${esc(v.d[0])}</p>`}
      <h3>예문</h3>${v.x.map(([a, b]) => `<div class="ex"><p>${esc(a)}</p><p lang="en">${esc(b)}</p></div>`).join('')}` : `<div class="wait">${waiting()}</div>`) +
    `<div class="pair"><div><h3>비슷한말</h3>${chips(v ? v.s : r.s)}</div><div><h3>반대말</h3>${chips(v ? v.a : r.a)}</div></div>` +
    (v?.c ? `<h3>맥락</h3><p class="ctx">${esc(v.c)}</p>` : '') +
    `<div class="act"><a href="https://ko.dict.naver.com/#/search?query=${encodeURIComponent(w)}" target="_blank" rel="noopener">네이버 사전에서 보기</a>${v ? '<button id="copy">풀이 복사</button>' : ''}${v && made.has(key(w, i)) ? '<button id="again">다시 풀이하기</button>' : ''}</div>` +
    (warn ? `<p class="meta" role="status">${esc(warn)}</p>` : '');
}
function waiting() {
  if (cur.busy) return '<p>뜻풀이, 예문, 맥락을 쓰고 있습니다. 보통 몇 초에서 수십 초 걸립니다.</p>';
  if (cur.err) return `<p>${esc(cur.err)}</p><p><button class="go" id="ask">다시 시도</button></p>`;
  if (sample) return '<p>이 말의 뜻풀이는 아직 써 두지 않았습니다.</p><p><button class="go" id="ask">지금 풀이하기</button></p>';
  return '<p>이 말의 뜻풀이는 아직 써 두지 않았습니다. claude.ai에서 로그인한 채로 이 페이지를 열면 바로 풀이를 받을 수 있습니다.</p>';
}

/* 새 풀이 */
const RULE = `너는 한국어 어휘 사전의 집필자이다. 아래 낱말 하나를 중학생도 알아들을 쉽고 정확한 말로 풀이하라.
참고 자료는 사실 확인에만 쓰고, 문장을 베끼거나 어순만 바꾸지 말고 반드시 새로 써라. 참고 자료와 어긋나는 뜻을 지어내지 마라.
JSON 객체 하나만 답하라. 다른 글은 쓰지 마라.
{"ok":true,"w":"표제어(활용형이 들어오면 기본형)","p":"품사","t":"고유어|한자어|외래어|혼종어","h":[["變","변할 변"]],"en":"영어 대응어 1~3개를 ; 로 구분","d":["뜻(가장 중요한 뜻 1~3개, 각각 한 문장)"],"x":[["예문","영어 번역"],["예문","영어 번역"]],"s":["비슷한말"],"a":["반대말"],"c":"맥락: 어떤 상황에서 쓰는지, 자주 어울리는 말, 비슷한말과의 느낌 차이, 헷갈리기 쉬운 점을 2~3문장으로"}
h는 한자마다 이 낱말에서의 뜻에 맞는 훈음 하나씩을 순서대로 쓴다. 한자가 없으면 []. s와 a는 각각 최대 4개이며, 꼭 맞는 말이 없으면 []로 둔다. 어원이나 유래가 확실하지 않으면 쓰지 마라. 뜻을 알 수 없는 말이면 {"ok":false,"why":"짧은 안내와 가까운 바른 말"}만 답하라.`;
const str = x => typeof x === 'string' ? x.trim() : '';
function tidy(o, r, w) {
  const strs = a => arr(a).map(str).filter(Boolean);
  const v = { p: str(o.p), t: str(o.t), h: arr(o.h).filter(x => Array.isArray(x) && str(x[0]) && str(x[1])).map(x => [str(x[0]), str(x[1])]), en: str(o.en), d: strs(o.d).slice(0, 4), x: arr(o.x).filter(x => Array.isArray(x) && str(x[0])).map(x => [str(x[0]), str(x[1])]).slice(0, 4), s: strs(o.s).filter(x => x !== w).slice(0, 6), a: strs(o.a).filter(x => x !== w).slice(0, 6), c: str(o.c) };
  if (!v.d.length || !v.x.length) throw Error('빈 풀이');
  // 사전에 한자가 적혀 있으면 글자는 사전을 따른다
  if (r.h && v.h.map(x => x[0]).join('') !== bare(r.h)) v.h = [];
  return v;
}
async function ask() {
  const me = cur, { w, r, homs } = me;
  if (me.busy || !sample) return;
  me.busy = true; me.err = ''; render();
  const ref = homs.length ? `\n참고 자료: ${JSON.stringify({ 한자또는원어: r.h, 품사: r.p, 갈래: r.t, 뜻: r.d, 비슷한말: r.s, 반대말: r.a, 영어: r.e })}` : '\n참고 자료 없음: 사전 목록에 없는 입력이다. 활용형이면 기본형으로 풀이하라.';
  try {
    const res = await sample([{ role: 'user', content: `${RULE}\n\n낱말: ${w}${ref}` }], { modelTier: 'default' });
    const t = res.text, o = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    if (o.ok === false) throw { note: str(o.why) || '뜻을 찾지 못했습니다.' };
    const base = !homs.length && str(o.w) ? str(o.w) : w;
    if (base !== w) {   // 활용형이면 기본형 낱말로 옮겨 간다
      saved.delete(key(w, 0)); keepLocal(); db?.doc(`saved/${docId(key(w, 0))}`).delete().catch(() => {});
      const known = (await loadRef(shard(base))).has(base) || mine.has(base);
      if (known) { if (cur === me) show(base); return; }
    }
    const v = tidy(o, r, base), k = key(base, me.i);
    made.set(k, v); await put('words', k, v);
    if (cur === me) show(base, me.i, true);
    if (!$('q').value) list();
  } catch (e) {
    me.busy = false;
    me.err = e?.note || { not_granted: 'Claude 사용을 허용해야 풀이를 받을 수 있습니다.', rate_limited: '요청이 많습니다. 잠시 뒤 다시 눌러 주세요.' }[e?.code] || '풀이를 만들지 못했습니다.';
    if (cur === me) render();
  }
}

/* 조작 */
let timer;
$('q').addEventListener('input', () => { clearTimeout(timer); limit = 80; wide = false; document.body.classList.remove('picked'); timer = setTimeout(search, 120); });
$('q').addEventListener('keydown', async e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  clearTimeout(timer); const q = $('q').value.trim(); if (!q) return;
  await search();
  const hit = shown.find(o => o.w.replaceAll(' ', '') === q.replaceAll(' ', ''));
  if (hit) show(hit.w); else if (/^[가-힣 ]+$/.test(q)) show(q); else if (shown[0]) show(shown[0].w);
});
$('back').onclick = () => document.body.classList.remove('picked');
$('tabs').onclick = e => { const t = e.target.dataset.tab; if (t) { tab = t; limit = 80; list(); } };
$('list').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if ('more' in s) { limit += 200; const m = $('msg').textContent; draw(m); }
  else if ('wide' in s) { wide = true; search(); }
  else if (s.ask) show(s.ask);
  else show(s.w, s.i == null ? undefined : +s.i);
};
$('art').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) show(b.dataset.go);
  else if (b.dataset.hom) show(cur.w, +b.dataset.hom);
  else if (b.id === 'ask') ask();
  else if (b.id === 'again') { const old = cur.v; cur.v = null; await ask(); if (cur.err) cur.v = old, render(); }
  else if (b.id === 'star') {
    const k = key(cur.w, cur.i), o = { star: !saved.get(k)?.star, at: Date.now() };
    saved.set(k, o); render(); if (!$('q').value) list(); await put('saved', k, o); if (warn) render();
  } else if (b.id === 'copy') {
    const v = cur.v, t = [cur.w + (v.h.length ? ` (${v.h.map(x => x.join(' ')).join(', ')})` : ''), v.en, ...v.d.map((d, j) => `뜻 ${j + 1}. ${d}`), ...v.x.map(x => `예) ${x[0]} / ${x[1]}`), `비슷한말: ${v.s.join(', ') || '없음'}`, `반대말: ${v.a.join(', ') || '없음'}`, `맥락: ${v.c}`].join('\n');
    try { await navigator.clipboard.writeText(t); b.textContent = '복사했습니다'; } catch { b.textContent = '복사하지 못했습니다'; }
  }
};

/* 시작 */
const start = async d => {
  try { (await get('words.json', 'json')).forEach(v => mine.set(v.w, v)); } catch { warn = '써 둔 풀이를 불러오지 못했습니다.'; }
  if (d?.tab) tab = d.tab;
  if (d?.q) { $('q').value = d.q; search(); } else list();
  await show(d?.w || '격변', d?.i, true);
  if (d?.picked) document.body.classList.add('picked');
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ q: $('q').value, tab, w: cur?.w, i: cur?.i, picked: document.body.classList.contains('picked') }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
