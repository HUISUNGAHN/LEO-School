/* 외국어 사전. 한국어는 dict.js의 어휘 카드를 쓴다.
   - 영어, 일본어, 중국어, 불어, 스페인어, 아랍어: 한국어기초사전의 대역을 뒤집은 자료(data/lex)와 코스의 말
   - 그 밖의 언어: 코스(기초와 심화)에 나오는 말
   claude.ai에서는 목록에 없는 말도 Claude가 카드를 쓴다. 자료가 있으면 그 뜻과 맞대어 본 것만 싣는다. */
const DICTS = { ko: ['kr'], en: ['gb'], ja: ['ja'], zh: ['zh-Hans', 'zh-Hant'], fr: ['fr'], de: ['de'], es: ['es'], it: ['it'], pt: ['pt'], pl: ['pl'], ar: ['ar'], tr: ['tr'], el: ['el'], he: ['he'], la: ['la'] };
const BIG = ['en', 'ja', 'zh', 'fr', 'es', 'ar'], RTL = ['ar', 'he'];
const dName = l => l === 'zh' ? t('중국어', 'Chinese') : l === 'he' ? t('히브리어', 'Hebrew') : tongue(DICTS[l][0]);
const NAVER = { en: 'https://en.dict.naver.com/#/search?query=', ja: 'https://ja.dict.naver.com/#/search?query=', zh: 'https://zh.dict.naver.com/#/search?query=' };
const naver = (l, w) => (NAVER[l] || 'https://dict.naver.com/dict.search?query=') + encodeURIComponent(w);
let dlang = '', X = null, xs = { q: '', hit: [], n: 40 };   // X: 펼친 카드 { l, w, e, senses, v, busy, err }
const autoLang = () => { if (!C || C.subject) return 'ko'; const id = stem(C.id); return /^(gb|us|in|au)$/.test(id) ? 'en' : id === 'kr' ? 'ko' : id.startsWith('zh') ? 'zh' : id; };
// 찾기 좋게 다듬는다: 대문자, 억양 부호, 모음 부호, 관사를 뗀다
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u05b0-\u05c7]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/œ/g, 'oe').replace(/[أإآ]/g, 'ا').replace(/ς/g, 'σ').trim();
const noArt = s => s.replace(/^(the|to|der|die|das|le|la|les|il|lo|gli|el|los|las|o|a|os|as) |^l['’]/i, '');
const strip = s => s.replace(/\s*\([^)]*\)/g, '');

const courseWords = once(async key => {
  const [l, g] = key.split(':'), out = new Map(), [b, adv] = await Promise.all([file('lang/base.json'), file('lang/adv.json')]);
  for (const id of DICTS[l]) {
    const d = id === 'gb' ? b.en : await file(`lang/${id}.json`), a = id === 'gb' ? adv.en : adv[id], glue = s => /^zh|ja/.test(id) ? s.replace(/ /g, '') : s;
    for (const [src, mean] of [[d, b[g]], [a, adv[g]]]) src.w.forEach((ws, i) => ws.forEach((w, j) => {
      const word = strip(glue(plain(w))), root = fold(noArt(word)), eg = src.s[i].findIndex(s => fold(glue(plain(s))).includes(root)), k = fold(word);
      const e = out.get(k) || { w: word, r: strip(reading(w)), g: [], ids: [], eg: [], c: 1, k, n: root };
      if (!e.g.includes(mean.w[i][j])) e.g.push(mean.w[i][j]);
      if (eg >= 0 && e.eg.length < 3) e.eg.push([src.s[i][eg], mean.s[i][eg]]);
      out.set(k, e);
    }));
  }
  return out;
});
const book = once(async key => {
  const l = key.split(':')[0], own = await courseWords(key), all = [];
  if (BIG.includes(l)) {
    for (const line of (await get(`lex/${l}.txt`, 'text')).split('\n')) {
      const [w, r, ids, g] = line.split('\t'), [read, trad] = r.split('|'), k = fold(w), e = { w, r: read, trad: trad || '', g: [], kg: g, ids: ids.split(' ').map(Number), eg: [], k, n: fold(noArt(w)) };
      all.push(e);
    }
    // 코스의 말은 뜻과 예문을 보태고, 목록에 없으면 새로 넣는다
    const at_ = new Map(); all.forEach(e => { for (const k of [e.k, e.trad && fold(e.trad)]) if (k && !at_.has(k)) at_.set(k, e); });
    for (const e of own.values()) { const o = at_.get(e.k) || at_.get(e.n); if (o) { o.g.push(...e.g.filter(x => !o.g.includes(x))); o.eg.push(...e.eg); o.c = 1; o.r ||= e.r; } else all.push(e); }
  } else all.push(...own.values());
  return all;
});
const bookOf = l => book(`${l}:${EN() ? 'en' : 'ko'}`);
const sense = once(n => get(`lex/s/${n}.json`, 'json'));
const glossOf = e => [...new Set([...e.g, ...(e.kg ? e.kg.split(', ') : [])])].slice(0, 5).join(', ');

function openDict() {
  const l = dlang || autoLang(); dlang = l;
  $('dlangs').innerHTML = Object.keys(DICTS).map(x => `<button class="chip" data-dict="${x}" aria-pressed="${x === l}">${esc(dName(x))}</button>`).join('');
  $('kodict').hidden = l !== 'ko'; $('lex').hidden = l === 'ko';
  if (l === 'ko') return chrome();
  if (X?.l !== l) { X = null; xs = { q: '', hit: [], n: 40 }; }
  if (!$('lexInput') || $('lex').dataset.l !== l + P.base) {
    $('lex').dataset.l = l + P.base;
    $('lex').innerHTML = `<h2 class="brand">${t(`${dName(l)} 사전`, `${dName(l)} dictionary`)}</h2><div class="inputRow"><input id="lexInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${t('찾을 말', 'Word')}" placeholder="${t(`${dName(l)}나 한국어 뜻으로 찾기`, `Search in ${dName(l)} or by meaning`)}"><button id="lexGo">${t('찾기', 'Search')}</button></div><div id="lexSaved"></div><div id="lexList"></div><div id="lexCard" aria-live="polite"></div><p class="src">${BIG.includes(l) ? t('뜻과 예문은 국립국어원 <a href="https://krdict.korean.go.kr">한국어기초사전</a>(CC BY-SA 2.0 KR)의 다국어 대역에서 가져와 가공했습니다. 코스의 말은 Claude가 풀이했습니다.', 'Meanings and examples are adapted from the <a href="https://krdict.korean.go.kr">Basic Korean Dictionary</a> (CC BY-SA 2.0 KR). Course words were explained by Claude.') : t('코스에 나오는 말을 Claude가 풀이했습니다.', 'Words from the courses, explained by Claude.')} ${t('Claude가 쓴 글은 틀릴 수 있습니다.', 'Text written by Claude may contain mistakes.')}</p>`;
  }
  lexSaved(); if (X) lexCard(); else lexList();
  bookOf(l).then(b => { if (dlang === l && !X && !xs.q) { xs.total = b.length; lexList(); } }).catch(() => {});
}
const lkey = (l, w) => key(`@${l}:${w}`, 0);
const lexMine = star => [...saved].filter(([k, v]) => k.startsWith(`@${dlang}:`) && (!star || v.star)).sort((a, b) => b[1].at - a[1].at).map(([k]) => unkey(k).w.slice(dlang.length + 2));
function lexSaved() {
  const chips = ws => ws.map(w => `<button class="chip" data-lex="${esc(w)}">${esc(w)}</button>`).join(''), star = lexMine(true), seen = lexMine().slice(0, 8);
  $('lexSaved').innerHTML = (seen.length ? `<div class="chips" aria-label="${t('최근 본 말', 'Recently viewed')}">${chips(seen)}</div>` : '') + (star.length ? `<h3 class="starh">${ico('star')}${t('저장한 말', 'Saved words')}</h3><div class="chips">${chips(star)}</div>` : '');
}
function lexList(msg) {
  if (!xs.q) { $('lexCard').innerHTML = ''; $('lexList').innerHTML = `<div class="placeholder">${xs.total ? t(`${xs.total.toLocaleString()}개 낱말이 있어요.<br>`, `${xs.total.toLocaleString()} words.<br>`) : ''}${t('찾을 말을 입력하면 카드가 나타납니다.', 'Type a word to see its card.')}</div>`; return; }
  $('lexCard').innerHTML = '';
  $('lexList').innerHTML = `<p role="status">${esc(msg || (xs.hit.length ? t(`${xs.hit.length.toLocaleString()}개 찾음`, `${xs.hit.length.toLocaleString()} found`) : t('목록에 없는 말입니다.', 'Not in the list.')))}</p><ul>${xs.hit.slice(0, xs.n).map(e => `<li><button data-lex="${esc(e.w)}"><b lang="${DICTS[dlang][0]}">${esc(e.w)}</b><small>${esc([e.r, glossOf(e)].filter(Boolean).join('  '))}</small></button></li>`).join('')}</ul>${xs.hit.length > xs.n ? `<button class="more" data-lexmore>${t('더 보기', 'Show more')}</button>` : ''}${xs.done && !xs.hit.some(e => e.k === fold(xs.q)) ? (sample ? `<button class="more" data-lexnew="${esc(xs.q)}">${t(`‘${esc(xs.q)}’ 카드 만들기`, `Make a card for “${esc(xs.q)}”`)}</button>` : '') + `<a class="more" href="${naver(dlang, xs.q)}" target="_blank" rel="noopener">${t('네이버 사전에서 찾기', 'Look it up on Naver')}</a>` : ''}`;
}
let lexTurn = 0;
async function lexSearch() {
  const q = $('lexInput').value.trim(), k = fold(q), n = fold(noArt(q)), l = dlang, me_ = ++lexTurn; xs = { q, hit: [], n: 40, total: xs.total }; X = null;
  if (!q) return lexList();
  lexList(t('찾는 중', 'Searching'));
  let b; try { b = await bookOf(l); } catch { if (me_ === lexTurn) lexList(t('사전을 불러오지 못했습니다. 잠시 뒤 다시 찾아 주세요.', 'Could not load the dictionary. Please try again.')); return; }
  if (me_ !== lexTurn) return;
  const compact = s => fold(s).replace(/ /g, ''), read = compact(q), ko = /[가-힣]/.test(q);
  const rank = e => {
    if (e.k === k || e.n === n || (e.trad && e.trad === q)) return 0;
    if (ko || EN()) { const g = [...e.g, ...(e.kg ? e.kg.split(', ') : [])].map(fold), i = g.findIndex(x => x === k || noArt(x) === n); if (i >= 0) return 1 + (e.c ? 0 : .3) + i * .1; if (ko && g.some(x => x.startsWith(k))) return 4; }
    if (e.n.startsWith(n) || e.trad?.startsWith(q)) return 2;
    if (e.r && compact(e.r) === read) return 1.5;
    if (n.length > 1 && e.r && compact(e.r).startsWith(read)) return 3;
    if (n.length > 2 && e.n.includes(n)) return 5;
    return 9;
  };
  xs.hit = b.map(e => [rank(e), e]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0] || (y[1].c || 0) - (x[1].c || 0) || x[1].w.length - y[1].w.length).slice(0, 600).map(x => x[1]);
  xs.done = true; lexList();
}
// 낱말 카드를 편다
async function lexShow(w, fresh_) {
  const l = dlang, x = X = { l, w, e: null, senses: [], v: made.get(lkey(l, w)) || null, busy: false, err: '' }; lexTurn++;
  $('lexList').innerHTML = `<p role="status">${t('찾는 중', 'Searching')}</p>`; $('lexCard').innerHTML = '';
  try {
    const b = await bookOf(l), k = fold(w), n = fold(noArt(w)); x.e = b.find(e => e.w === w) || b.find(e => e.trad === w) || b.find(e => e.k === k) || b.find(e => e.n === n) || null;
    if (x.e) { x.w = x.e.w; x.v ||= made.get(lkey(l, x.w)) || null; x.senses = await Promise.all(x.e.ids.map(async i => (await sense(Math.floor(i / 1000)))[i % 1000])); }
  } catch { warn = t('사전 자료를 불러오지 못했습니다.', 'Could not load the dictionary.'); }
  if (X !== x || dlang !== l) return;
  if (x.e || x.v) { const sk = lkey(l, x.w); saved.set(sk, { star: !!saved.get(sk)?.star, at: Date.now() }); put('saved', sk, saved.get(sk)); lexSaved(); }
  $('lexList').innerHTML = ''; lexCard(); $('main').scrollTop = 0;
  if (!x.v) { await sampleReady; if (X === x && sample && (fresh_ || x.senses.length)) lexAsk(); else if (X === x) lexCard(); }
}
const voiceOf = tag => { try { return speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith(tag.slice(0, 2))); } catch { return null; } };
function lexCard() {
  const { l, w, e, senses, v } = X, dir = RTL.includes(l) ? ' dir="rtl"' : '', lang = LANG[DICTS[l][0]][3], star = saved.get(lkey(l, w))?.star, read = v?.r || e?.r || '';
  const pos = [...new Set(senses.map(s => s[2]).filter(Boolean))].slice(0, 2), line = ([a, b]) => `<div class="ex"><p class="value" lang="${lang}"${dir}>${esc(l === 'ja' || l === 'zh' ? plain(a).replace(/ /g, '') : plain(a))}</p>${reading(a) && l !== 'ja' && l !== 'zh' ? `<p class="origin">${esc(reading(a))}</p>` : ''}<p class="en">${esc(b)}</p></div>`;
  // 같은 한국어 낱말의 뜻을 한데 모은다
  const by = new Map(); for (const s of senses) { const k = EN() ? s[0] : s[0] + (s[1] ? ` (${s[1]})` : ''); by.set(k, [...(by.get(k) || []), s]); }
  const block = ([k, ss]) => `<div class="sense"><p class="value"><b>${esc(k)}</b>${EN() ? ` <small>${esc(ss[0][5])}</small>` : ''}</p>${ss.map(s => `<p class="note">${ss.length > 1 ? '· ' : ''}${esc(EN() ? s[6] || s[4] : s[4])}</p>`).join('')}${ss[0][7] ? `<p class="origin">${t('예', 'e.g.')} ${esc(ss[0][7])}</p>` : ''}</div>`;
  const groups = [...by], source = `<p class="origin">${t('출처: 한국어기초사전', 'Source: Basic Korean Dictionary')}</p>`, given_ = groups.slice(0, 5).map(block).join('') + (groups.length > 5 ? `<details class="given"><summary>${t(`다른 뜻 ${groups.length - 5}개`, `${groups.length - 5} more`)}</summary>${groups.slice(5).map(block).join('')}</details>` : '') + source;
  $('lexCard').innerHTML = `<div class="card"><h2 class="headword" lang="${lang}"${dir}>${esc(w)}</h2>${e?.trad ? `<p class="origin" lang="zh-TW">${t('번체', 'Traditional')} ${esc(e.trad)}</p>` : ''}${read ? `<p class="lread">${esc(read)}</p>` : ''}
    <div class="tags"><span class="tag type">${esc(dName(l))}</span>${(v?.p ? [v.p] : EN() ? [] : pos).map(p => `<span class="tag">${esc(p)}</span>`).join('')}${e?.c ? `<span class="tag">${t('코스에 나오는 말', 'In the course')}</span>` : ''}</div><hr class="divider">
    ${e?.g.length ? `<div class="row"><h3 class="label">${t('뜻', 'Meaning')}</h3><p class="value">${esc(e.g.join(', '))}</p>${e.eg.map(line).join('')}</div>` : ''}
    ${v ? `<div class="row"><h3 class="label">${t('쉬운 풀이', 'Explained')}</h3>${v.d.map((d, i) => `<div class="sense"><p class="value">${v.d.length > 1 ? `<span class="senseNo">${i + 1}.</span>` : ''}${esc(d)}</p></div>`).join('')}${v.x.map(line).join('')}</div>${v.c ? `<div class="row"><h3 class="label">${t('맥락', 'Usage')}</h3><p class="note">${esc(v.c)}</p></div>` : ''}` : ''}
    ${senses.length ? v ? `<details class="given"><summary>${t('사전 원문과 맞대어 보기', 'Compare with the dictionary')}</summary>${given_}</details>` : `<div class="row"><h3 class="label">${t('사전의 뜻', 'Dictionary')}</h3>${given_}</div>` : ''}
    ${!v ? X.busy ? `<p class="note">${t('쉬운 풀이를 쓰고 사전과 맞대어 보는 중입니다.', 'Writing an easy explanation and checking it.')}</p>` : X.err ? `<p class="note">${esc(X.err)}</p>` : '' : senses.length || e?.c ? '' : `<p class="origin">${t('자료에 없는 말이라 Claude가 아는 대로 썼습니다. 뜻을 맞대어 확인하지 못했습니다.', 'Not in our data. Claude wrote this from its own knowledge and it was not checked against a dictionary.')}</p>`}
    ${!v && !e && !X.busy && !X.err ? `<p class="note">${t('목록에 없는 말입니다.', 'Not in the list.')}</p>` : ''}
    <div class="act"><button data-lexstar aria-pressed="${!!star}">${star ? t('저장됨', 'Saved') : t('저장', 'Save')}</button>${voiceOf(lang) ? `<button data-lexsay>${t('소리 듣기', 'Listen')}</button>` : ''}${sample && !v && !X.busy ? `<button data-lexask>${t('쉬운 풀이 만들기', 'Explain it simply')}</button>` : ''}<a href="${naver(l, w)}" target="_blank" rel="noopener">${t('네이버 사전', 'Naver')}</a></div>${warn ? `<p class="origin" role="status">${esc(warn)}</p>` : ''}</div>`;
}
/* 쉬운 풀이: 사전의 뜻을 제 말로 풀되 내용은 같게 쓰고, 다시 맞대어 어긋난 것은 버린다 */
async function lexAsk() {
  const x = X, { l, w, senses } = x; if (!sample || x.busy) return; x.busy = true; x.err = ''; lexCard();
  const out = EN() ? '영어' : '한국어', lang = LANG[DICTS[l][0]][0], ref = senses.slice(0, 12).map((s, i) => `${i + 1}. ${s[0]}${s[5] ? ` (${s[5]})` : ''}: ${s[4]}`);
  const ask_ = async text => { const res = await sample([{ role: 'user', content: text }], { modelTier: 'default' }); return parse(res.text); };
  try {
    const o = await ask_(`너는 ${lang} 사전의 집필자이다. 아래 ${lang} 낱말의 카드를 쓰라. 풀이는 ${out}로 쓴다. 정확함이 가장 중요하다. JSON 객체 하나만 답하라.
{"ok":true,"r":"읽기나 발음(로마자, 가나, 병음. 필요 없으면 빈칸)","p":"품사를 ${out}로","d":[["뜻풀이",번호]],"x":[["${lang} 예문","${out} 번역"]],"c":"쓰는 상황, 자주 어울리는 말, 비슷한 말과의 차이를 2문장으로"}
d: ${ref.length ? "참고 자료에서 이 낱말의 가장 중요한 뜻 1~3개를 골라, 쉬운 말로 바꾸어 풀되 내용은 자료와 실질적으로 같게 쓰고 그 번호를 붙인다. 자료에 없는 조건을 보태지 마라." : '중요한 뜻 1~3개를 쓰고 번호는 0으로 한다.'} x: 뜻마다 하나씩 짧고 자연스러운 문장. 이 언어에 없는 말이거나 뜻을 모르면 {"ok":false,"why":"${out}로 짧은 안내"}만 답하라.

낱말: ${JSON.stringify(w)}${ref.length ? `\n참고 자료(한국어 대역과 뜻):\n${ref.join('\n')}` : ''}`);
    if (o.ok === false) throw { note: str(o.why) || t('뜻을 찾지 못했습니다.', 'No meaning found.') };
    let d = arr(o.d).map(y => Array.isArray(y) ? [str(y[0]), +y[1] || 0] : [str(y), 0]).filter(y => y[0]).slice(0, 4), ex = arr(o.x).filter(y => Array.isArray(y) && str(y[0])).map(y => [str(y[0]).replace(/[{}]/g, ''), str(y[1])]).slice(0, 4), c = str(o.c);
    if (!d.length) throw Error('빈 풀이');
    if (ref.length) {
      const ok = await ask_(`너는 사전의 교열자이다. '자료'를 기준으로 ${lang} 낱말 ${JSON.stringify(w)}의 카드를 검사하라. JSON 객체 하나만 답하라: {"d":[true],"x":[true],"c":true}\nd: 뜻마다 함께 적힌 번호의 자료와 실질적으로 같으면 true. x: 예문이 그 뜻으로 바르고 번역이 정확하면 true. c: 틀리거나 불확실한 내용이 없으면 true. 의심스러우면 false.\n자료:\n${ref.join('\n')}\n카드: ${JSON.stringify({ d, x: ex, c })}`);
      d = d.filter((y, i) => arr(ok.d)[i] === true); ex = ex.filter((_, i) => arr(ok.x)[i] === true); if (ok.c !== true) c = '';
      if (!d.length) throw { note: t('쉬운 풀이가 사전과 어긋나 싣지 않았습니다. 사전의 뜻을 봐 주세요.', 'The explanation did not match the dictionary, so it was left out.') };
    }
    const v = { r: str(o.r), p: str(o.p), d: d.map(y => y[0]), x: ex, c }, k = lkey(l, w);
    made.set(k, v); await put('words', k, v); x.v = v; x.busy = false;
    if (!saved.has(k)) { saved.set(k, { star: false, at: Date.now() }); put('saved', k, saved.get(k)); }
  } catch (e) { x.busy = false; x.err = e?.note || { not_granted: t('Claude 사용을 허용해야 카드를 만들 수 있습니다.', 'Allow Claude to make cards.'), rate_limited: t('요청이 많습니다. 잠시 뒤 다시 눌러 주세요.', 'Too many requests. Try again soon.') }[e?.code] || t('카드를 만들지 못했습니다.', 'Could not make the card.'); }
  if (X === x && dlang === l && $('lexCard')) { lexSaved(); lexCard(); }
}
// 레슨을 마친 화면에서 낱말을 누르면 그 언어의 사전으로 간다
function lookUp(w) { dlang = autoLang(); X = null; location.hash = 'dict'; go('dict'); dlang === 'ko' ? show(w) : lexShow(w); }
{
  let timer;
  $('dict').addEventListener('input', e => { if (e.target.id === 'lexInput') { clearTimeout(timer); timer = setTimeout(lexSearch, 180); } });
  $('dict').addEventListener('keydown', e => { if (e.target.id === 'lexInput' && e.key === 'Enter' && !e.isComposing) $('lexGo').click(); });
  $('dict').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.dict) { dlang = d.dict; warn = ''; openDict(); }
    else if (b.id === 'lexGo') { clearTimeout(timer); await lexSearch(); const h = xs.hit[0]; if (h && (h.k === fold(xs.q) || h.n === fold(noArt(xs.q)))) lexShow(h.w); }
    else if (d.lex) lexShow(d.lex);
    else if (d.lexnew) lexShow(d.lexnew, true);
    else if ('lexmore' in d) { xs.n += 100; lexList(); }
    else if ('lexask' in d) lexAsk();
    else if ('lexsay' in d) { const v = voiceOf(LANG[DICTS[X.l][0]][3]), u = new SpeechSynthesisUtterance(X.w); if (v) { u.voice = v; u.lang = v.lang; speechSynthesis.cancel(); speechSynthesis.speak(u); } }
    else if ('lexstar' in d) { const k = lkey(X.l, X.w), o = { star: !saved.get(k)?.star, at: Date.now() }; saved.set(k, o); lexCard(); lexSaved(); await put('saved', k, o); }
  });
}
