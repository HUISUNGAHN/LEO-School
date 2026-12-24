/* 사전: 어휘 카드 */
let POS = [];
const TYPE = ['', '고유어', '한자어', '외래어', '혼종어'], SRC = ['표준국어대사전', '한국어기초사전', '우리말샘'], LV = ['', '초급', '중급', '고급'];
const SHARDS = 64;
const shard = w => { let h = 0; for (const c of w.replaceAll(' ', '')) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0; return h % SHARDS; };
const group = w => { const c = w.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? Math.floor(c / 588) : 19; };
const unpack = r => ({ h: r[0] || '', p: POS[r[1] || 0] || '', t: TYPE[r[2] || 0], o: SRC[r[3] || 0], d: arr(r[4]), s: arr(r[5]), a: arr(r[6]), e: arr(r[7]), l: r[8] || 0 });
const loadIdx = once(g => get(`idx/${g}.txt`, 'text').then(t => t.split('\n').map(l => { const [w, v, h] = l.split('\t'); return { w, n: w.replaceAll(' ', ''), l: +v || 0, h: h || '' }; })));
const loadPos = once(() => get('stats.json', 'json').then(o => POS = o.pos));
const loadRef = once(n => Promise.all([get(`ref/${n}.json`, 'json'), loadPos(0)]).then(([a]) => new Map(a)));
const loadEn = once(() => get('en.txt', 'text').then(t => t.split('\n').map(l => { const [w, e] = l.split('\t'); return { w, e, k: e.toLowerCase() }; })));
const loadHun = once(() => get('hanja.json', 'json').then(a => new Map(a)));
const loadAll = () => Promise.all([...Array(20).keys()].map(loadIdx)).then(a => a.flat());
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = s => [...s].map(c => { const n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('');
const bare = h => (h.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).join('');
// 기초사전에만 있는 말은 갈래가 적혀 있지 않아 원어 표기로 알 수 있을 때만 채운다
const typeOf = r => r.t || (!r.h ? '' : /^[\u3400-\u9fff\uf900-\ufaff]+$/.test(r.h) ? '한자어' : bare(r.h) ? '혼종어' : '');

let shown = [], limit = 40, turn = 0, wide = false, cur = null, note = '';
function chrome() {
  $('history').innerHTML = [...saved].sort((a, b) => b[1].at - a[1].at).slice(0, 8).map(([k]) => { const { w, i } = unkey(k); return `<button class="chip" data-w="${esc(w)}" data-i="${i}">${esc(w)}</button>`; }).join('');
}
const placeholder = () => { cur = null; $('list').innerHTML = ''; $('card').innerHTML = '<div class="placeholder">한자어·순우리말·외래어·용언·관용 표현 등<br>어떤 어휘든 입력하면 카드가 나타납니다.</div>'; };
function draw(msg, extra = '') {
  note = msg; draw.extra = extra;
  $('card').innerHTML = '';
  $('list').innerHTML = `<p role="status">${esc(msg)}</p><ul>` + shown.slice(0, limit).map(o => `<li><button data-w="${esc(o.w)}"><b>${esc(o.w)}</b><small>${esc(o.note || [o.h, LV[o.l || 0]].filter(Boolean).join('  '))}</small></button></li>`).join('') + '</ul>' +
    (shown.length > limit ? '<button class="more" data-more>더 보기</button>' : '') + extra;
}
async function search() {
  const q = $('wordInput').value.trim().replace(/\s+/g, ' '), n = q.replaceAll(' ', ''), me = ++turn;
  if (!q) return placeholder();
  cur = null; $('card').innerHTML = '';
  if (!$('list').innerHTML) $('list').innerHTML = '<p role="status">찾는 중</p>';
  const byLv = (a, b) => (a.l || 9) - (b.l || 9), latin = /^[a-z][a-z' -]*$/i.test(q), jamo = /^[ㄱ-ㅎ]+$/.test(n), han = !!bare(n);
  try {
    let hit;
    if (latin) {
      const k = q.toLowerCase(), rank = e => { const i = e.k.split('; ').indexOf(k); return i === 0 ? 0 : i > 0 ? 1 : e.k.split(/[^a-z]+/).includes(k) ? 2 : 3; };
      const info = new Map((await loadAll()).map(o => [o.w, o]));
      hit = (await loadEn(0)).filter(e => e.k.includes(k)).map(e => ({ ...info.get(e.w), note: e.e, r: rank(e) })).sort((a, b) => a.r - b.r || byLv(a, b));
    } else if (jamo) hit = (await loadAll()).filter(o => (o.l || wide) && cho(o.n).startsWith(n)).sort((a, b) => (a.n.length !== n.length) - (b.n.length !== n.length) || byLv(a, b));
    else if (han) hit = (await loadAll()).filter(o => o.h.includes(n)).sort((a, b) => !a.h.split(',').includes(n) - !b.h.split(',').includes(n) || byLv(a, b) || a.n.length - b.n.length);
    else {
      const r = o => o.n === n ? 0 : o.n.startsWith(n) ? 1 : 2;
      hit = (wide ? (await loadAll()).filter(o => o.n.includes(n)) : (await loadIdx(group(n))).filter(o => o.n.startsWith(n))).sort((a, b) => r(a) - r(b) || byLv(a, b) || a.n.length - b.n.length);
    }
    if (me !== turn) return;
    const exact = hit.some(o => o.n === n);
    shown = hit;
    draw(hit.length ? `${hit.length.toLocaleString()}개 찾음` : '목록에 없는 말입니다. 활용형이나 새말일 수 있습니다.',
      (!wide && !latin && !han ? `<button class="more" data-wide>${jamo ? '모든 낱말에서' : `‘${esc(q)}’ 들어간 말 모두`} 찾기</button>` : '') +
      (/[가-힣]/.test(n) && !exact ? `<button class="more" data-ask="${esc(q)}">‘${esc(q)}’ 카드 만들기</button>` : ''));
  } catch { if (me === turn) $('list').innerHTML = '<p role="status" class="err">목록을 불러오지 못했습니다. 잠시 뒤 다시 찾아 주세요.</p>'; }
}

// 표에 있는 훈음을 낱말의 소리에 맞춰 고른다. 두음 법칙이 적용된 소리(리→이)도 표에 함께 있다.
function hanjaOf(w, h, table) {
  const cs = [...h], ws = [...w.replaceAll(' ', '')], han = [...bare(h)], line = cs.length === ws.length;
  let at = -1;
  return han.map(c => {
    at = cs.indexOf(c, at + 1);
    const m = table.get(c), s = line ? ws[at] : '';
    return [c, m ? (m[s] || Object.values(m)[0]).split(', ').slice(0, 2).join(', ') : s];
  });
}
function match(w, homs) {
  const v = mine.get(w); if (!v) return -1;
  const h = v.h.map(x => x[0]).join('');
  const i = homs.findIndex(r => bare(r.h) === h && (!v.p || !r.p || v.p.includes(r.p.split('·')[0]) || r.p.includes(v.p.split('·')[0])));
  return i >= 0 ? i : Math.max(0, homs.findIndex(r => bare(r.h) === h));
}
async function show(w, i, still) {
  turn++;
  const me = cur = { w, i: i ?? 0, busy: false };
  let homs = [], table = new Map();
  try { [homs, table] = await Promise.all([loadRef(shard(w)).then(m => (m.get(w) || []).map(unpack)), loadHun(0)]); } catch { warn = '사전 자료를 불러오지 못했습니다.'; }
  if (cur !== me) return;
  const own = match(w, homs);
  if (i == null) me.i = Math.max(0, own);
  const k = key(w, me.i);
  Object.assign(me, { homs, table, r: homs[me.i] || { h: '', p: '', t: '', o: '', d: [], s: [], a: [], e: [], l: 0 }, v: made.get(k) || (own === me.i || !homs.length ? mine.get(w) : null) });
  if (!still) { saved.set(k, { star: !!saved.get(k)?.star, at: Date.now() }); put('saved', k, saved.get(k)); chrome(); $('main').scrollTop = 0; }
  $('list').innerHTML = '';
  render();
  if (!me.v && !still) { await sampleReady; if (cur === me && sample) ask(); else if (cur === me) render(); }
}
const pairs = xs => xs.length ? `<div class="pairs">${xs.map(x => `<button data-go="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '<p class="value">-</p>';
function render() {
  if (!cur?.r) return;
  const { w, i, homs, r, v, table } = cur, h = v?.h?.length ? v.h : hanjaOf(w, r.h, table);
  const std = r.d[0]?.startsWith('→') ? r.d[0].replace(/^→\s*/, '').replace(/\d*\.$/, '') : '';
  const star = saved.get(key(w, i))?.star, type = typeOf(r) || v?.t || '';
  const tags = [v?.p || r.p, r.l && LV[r.l]].filter(Boolean);
  const exs = v ? v.x.map(([a, b]) => `<div class="ex"><p class="value">${esc(a)}</p>${b ? `<p class="en">${esc(b)}</p>` : ''}</div>`) : [];
  $('card').innerHTML = (homs.length > 1 ? `<div class="homs" role="group" aria-label="소리가 같은 말">${homs.map((x, j) => `<button class="chip" data-hom="${j}" aria-pressed="${j === i}">${esc(bare(x.h) || x.h || `${w} ${j + 1}`)}</button>`).join('')}</div>` : '') +
    `<div class="card"><div class="seal" aria-hidden="true">${esc([...w][0])}</div><h2 class="headword">${esc(w)}</h2>
    <div class="tags">${type ? `<span class="tag type">${esc(type)}</span>` : ''}${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` +
    (h.length ? `<p class="hanja">${h.map(([c, g]) => `<span class="h"><b lang="ko-Hani">${esc(c)}</b> <span>${esc(g)}</span></span>`).join('')}</p>` : r.h ? `<p class="origin">${esc(r.h)}</p>` : '') +
    (std ? `<p class="std">표준어가 아닌 말입니다. 바른 말은 <b>${esc(std)}</b>입니다.</p>` : '') + '<hr class="divider">' +
    `<div class="row"><h3 class="label">정의와 예문</h3>${v ? v.d.map((d, j) => `<div class="sense"><p class="value">${v.d.length > 1 ? `<span class="senseNo">${j + 1}.</span>` : ''}${esc(d)}</p></div>`).join('') + exs.join('') : waiting()}</div>
    <div class="row"><h3 class="label">영어</h3><p class="value">${esc(v?.en || r.e.slice(0, 5).join('; ') || '-')}</p></div>
    <div class="row two"><div><h3 class="label">비슷한말</h3>${pairs(v ? v.s : r.s)}</div><div><h3 class="label">반대말</h3>${pairs(v ? v.a : r.a)}</div></div>` +
    (v?.c ? `<div class="row"><h3 class="label">맥락</h3><p class="note">${esc(v.c)}</p></div>` : '') +
    `<div class="act"><button id="star" aria-pressed="${!!star}">${star ? '저장됨' : '저장'}</button>${v ? '<button id="copy">복사</button>' : ''}${v && made.has(key(w, i)) ? '<button id="again">다시 만들기</button>' : ''}<a href="https://ko.dict.naver.com/#/search?query=${encodeURIComponent(w)}" target="_blank" rel="noopener">네이버 사전</a></div>` +
    (warn ? `<p class="origin" role="status">${esc(warn)}</p>` : '') + '</div>';
}
function waiting() {
  if (cur.busy) return '<p class="note">카드를 만드는 중입니다. 보통 몇 초에서 수십 초 걸립니다.</p>';
  if (cur.err) return `<p class="note">${esc(cur.err)}</p><button class="go" id="ask">다시 시도</button>`;
  return sample ? '<p class="note">아직 풀이를 써 두지 않은 말입니다.</p><button class="go" id="ask">카드 만들기</button>'
    : '<p class="note">아직 풀이를 써 두지 않은 말입니다. claude.ai에서 로그인한 채로 열면 카드를 만들 수 있습니다.</p>';
}

/* 새 풀이 */
const RULE = `너는 한국어 어휘 사전의 집필자이다. 아래 낱말 하나를 중학생도 알아들을 쉽고 정확한 말로 풀이하라.
참고 자료는 사실 확인에만 쓰고, 문장을 베끼거나 어순만 바꾸지 말고 반드시 새로 써라. 참고 자료와 어긋나는 뜻을 지어내지 마라.
JSON 객체 하나만 답하라. 다른 글은 쓰지 마라.
{"ok":true,"w":"표제어(활용형이 들어오면 기본형)","p":"품사","t":"고유어|한자어|외래어|혼종어","h":[["變","변할 변"]],"en":"영어 대응어 1~3개를 ; 로 구분","d":["뜻(가장 중요한 뜻 1~3개, 각각 한 문장)"],"x":[["예문","영어 번역"],["예문","영어 번역"]],"s":["비슷한말"],"a":["반대말"],"c":"맥락: 어떤 상황에서 쓰는지, 자주 어울리는 말, 비슷한말과의 느낌 차이, 헷갈리기 쉬운 점을 2~3문장으로"}
h는 한자마다 이 낱말에서의 뜻에 맞는 훈음 하나씩을 순서대로 쓴다. 한자가 없으면 []. s와 a는 각각 최대 4개이며, 꼭 맞는 말이 없으면 []로 둔다. 어원이나 유래가 확실하지 않으면 쓰지 마라. 뜻을 알 수 없는 말이면 {"ok":false,"why":"짧은 안내와 가까운 바른 말"}만 답하라.`;
const str = x => typeof x === 'string' ? x.trim() : '';
function tidy(o, r, w) {
  const strs = a => arr(a).map(str).filter(Boolean), two = a => arr(a).filter(x => Array.isArray(x) && str(x[0])).map(x => [str(x[0]), str(x[1])]);
  const v = { p: str(o.p), t: str(o.t), h: two(o.h), en: str(o.en), d: strs(o.d).slice(0, 4), x: two(o.x).slice(0, 4), s: strs(o.s).filter(x => x !== w).slice(0, 6), a: strs(o.a).filter(x => x !== w).slice(0, 6), c: str(o.c) };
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
      if (mine.has(base) || (await loadRef(shard(base))).has(base)) { if (cur === me) show(base); return; }
    }
    const v = tidy(o, r, base), k = key(base, me.i);
    made.set(k, v); await put('words', k, v);
    if (cur === me) show(base, me.i, base === w);
  } catch (e) {
    me.busy = false;
    me.err = e?.note || { not_granted: 'Claude 사용을 허용해야 카드를 만들 수 있습니다.', rate_limited: '요청이 많습니다. 잠시 뒤 다시 눌러 주세요.' }[e?.code] || '카드를 만들지 못했습니다.';
    if (cur === me) render();
  }
}

/* 조작 */
{
  let timer;
  const input = $('wordInput');
  const go = async () => {
    clearTimeout(timer); const q = input.value.trim(); if (!q) return search();
    await search();
    const hit = shown.find(o => o.n === q.replaceAll(' ', ''));
    if (hit) show(hit.w); else if (/^[가-힣 ]+$/.test(q)) show(q); else if (shown[0]) show(shown[0].w);
  };
  input.addEventListener('input', () => { clearTimeout(timer); limit = 40; wide = false; timer = setTimeout(search, 150); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) go(); });
  $('goBtn').onclick = go;
  $('dict').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if ('more' in s) { limit += 200; draw(note, draw.extra); }
    else if ('wide' in s) { wide = true; $('list').innerHTML = ''; search(); }
    else if (s.ask) show(s.ask);
    else if (s.go) show(s.go);
    else if (s.hom) show(cur.w, +s.hom);
    else if (s.w) show(s.w, s.i == null ? undefined : +s.i);
    else if (b.id === 'ask') ask();
    else if (b.id === 'again') { const old = cur.v; cur.v = null; await ask(); if (cur?.err) { cur.v = old; render(); } }
    else if (b.id === 'star') { const k = key(cur.w, cur.i), o = { star: !saved.get(k)?.star, at: Date.now() }; saved.set(k, o); render(); await put('saved', k, o); if (warn) render(); }
    else if (b.id === 'copy') {
      const v = cur.v, t = [cur.w + (v.h.length ? ` (${v.h.map(x => x.join(' ')).join(', ')})` : ''), v.en, ...v.d.map((d, j) => `뜻 ${j + 1}. ${d}`), ...v.x.map(x => `예) ${x[0]} / ${x[1]}`), `비슷한말: ${v.s.join(', ') || '없음'}`, `반대말: ${v.a.join(', ') || '없음'}`, `맥락: ${v.c}`].join('\n');
      try { await navigator.clipboard.writeText(t); b.textContent = '복사됨'; } catch { b.textContent = '복사 안 됨'; }
    }
  });
}
