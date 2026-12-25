/* 배움: 코스를 고르고, 길을 따라 레슨을 풀고, 문제마다 학습과 풀기를 오간다. */
let C = null, sec = 0, L = null, pop = null;
let NS = 10, NL = 50, TOTAL = 3500;   // 단원마다 섹션 수, 섹션마다 레슨 수, 전체 레슨 수
const KIND = [['낱말 ①', 'word'], ['낱말 ②', 'word'], ['문장 ①', 'sent'], ['낱말 ③', 'word'], ['낱말 ④', 'word'], ['문장 ②', 'sent'], ['짝 맞추기', 'pair'], ['쓰기', 'pen'], ['문장 다지기', 'sent'], ['단원 시험', 'exam']];
const NODE = [['새 낱말 ①', 'New words 1', 'word'], ['새 낱말 ②', 'New words 2', 'word'], ['문장 읽기', 'Reading sentences', 'sent'], ['듣기', 'Listening', 'ear'], ['쓰기', 'Writing', 'pen'], ['짝 맞추기', 'Matching', 'pair'], ['문장 만들기', 'Building sentences', 'sent'], ['복습', 'Review', 'book'], ['다지기', 'Practice', 'pen'], ['섹션 시험', 'Section test', 'exam']];
// 지역 영어만 배우는 코스에서 섹션마다 힘주는 곳. 숫자는 NODE의 자리이다.
const FOCUS = [[0, 1, 3, 5, 2, 0, 1, 5, 7, 9], [4, 8, 0, 4, 8, 5, 4, 8, 7, 9], [2, 6, 2, 6, 8, 2, 6, 8, 7, 9], [1, 0, 5, 4, 1, 0, 8, 5, 7, 9], [7, 8, 6, 4, 3, 2, 5, 8, 7, 9]];

const at = id => ({ s: Math.floor(id / (NS * NL)), u: Math.floor(id % (NS * NL) / NL), l: id % NL });
const unit = id => C.units[at(id).s].s[at(id).u];
const store = () => C.id === 'ko' ? null : (P.c[storeKey(C.id)] ||= { d: '', skip: 0 });
const starsOf = id => +(C.id === 'ko' ? P.done[id] : store().d[id]) || 0;
const setStars = (id, n) => { if (C.id === 'ko') return P.done[id] = n; const x = store(); x.d = x.d.padEnd(id, '0').slice(0, id) + n + x.d.slice(id + 1); };
const skipped = () => C.id === 'ko' ? P.skip : store().skip;
const doneList = () => C.id === 'ko' ? Object.keys(P.done).map(Number) : [...store().d].flatMap((x, i) => +x ? [i] : []);
const isOpen = id => id === 0 || starsOf(id) > 0 || (id % C.hop === 0 && id / C.hop <= skipped()) || starsOf(id - 1) > 0;
const nextId = () => { for (let i = Math.min(skipped() * C.hop, TOTAL - 1); i < TOTAL; i++) if (!starsOf(i)) return i; for (let i = 0; i < TOTAL; i++) if (!starsOf(i)) return i; return -1; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const kindAt = id => { if (C.id === 'ko') return KIND[id % NL]; const n = Math.floor(id % NL / 5); if (C.subject) return n === 9 ? ['Section test', 'exam'] : [['Learn', 'First steps', 'Practice', 'Practice', 'Getting stronger', 'Mixed', 'Harder', 'Harder', 'Challenge'][n], n < 2 ? 'book' : n < 6 ? 'pen' : 'xp']; const x = NODE[unit(id).dialect ? FOCUS[unit(id).focus][n] : n]; return [t(x[0], x[1]), x[2]]; };
const nameOf = id => id < 0 ? t('건너뛰기 시험', 'Jump-ahead test') : `${unit(id).t}, ${kindAt(id)[0]}${C.per > 1 ? ` ${id % C.per + 1}` : ''}`;

async function openCourse(id) {
  C = await loadCourse(id);
  NS = C.units[0].s.length; NL = C.id === 'ko' ? 10 : 50; TOTAL = C.units.length * NS * NL;
  P.cur = { ...P.cur, [P.base]: id };
  const n = nextId(); sec = n < 0 ? 0 : at(n).s; pop = null;
}

/* 글자 보이기: 물{mul} 꼴은 한자 위에는 읽기를 얹고, 다른 말은 아래에 읽기를 따로 쓴다. */
const glue = s => C.cjk ? s.replace(/ /g, '') : s;
const show_ = s => C.cjk ? glue(esc(s).replace(/([\u3400-\u9fff々]+)\{([^}]*)\}/g, '<ruby>$1<rt>$2</rt></ruby>').replace(/\{[^}]*\}/g, '')) : esc(plain(s));
const attrs = () => `lang="${C.tag || 'en'}"${C.rtl ? ' dir="rtl"' : ''}`;
const word = s => C.subject ? esc(s) : `<span ${attrs()}>${show_(s)}</span>`;
const says = s => glue(plain(s));

const levelName = id => `${C.label[0]} ${at(id).s + 1}, ${C.label[1]} ${at(id).s * (C.id === 'ko' ? 0 : NS) + at(id).u + 1}`;
function drawPath() {
  const u = C.units[sec], next = nextId(), nodes = NL / C.per, base = sec * NS * NL;
  $('secs').innerHTML = C.units.map((x, i) => `<button data-sec="${i}" aria-pressed="${i === sec}" class="c${i}" title="${esc(x.t)}">${i + 1}<span>${esc(x.t)}</span></button>`).join('');
  $('learn').className = `view c${sec}`;
  $('path').innerHTML = u.s.map((s, si) => {
    const first = base + si * NL, count = Array.from({ length: NL }, (_, l) => starsOf(first + l) > 0).filter(Boolean).length;
    const canJump = first % C.hop === 0 && first > 0 && !isOpen(first);
    return `<section class="unit"><header><div><p>${esc(levelName(first))}</p><h2>${esc(s.t)}</h2></div><button data-guide="${first}">${ico('book')}<span>${t('안내서', 'Guide')}<small>${count}/${NL}</small></span></button></header><div class="nodes">` +
      (canJump ? `<button class="hop" data-jump="${first / C.hop}">${ico('xp')}${t('여기로 건너뛰기', 'Jump here')}</button>` : '') +
      Array.from({ length: nodes }, (_, n) => {
        const a = first + n * C.per, ids = Array.from({ length: C.per }, (_, k) => a + k), got = ids.filter(starsOf).length, open = isOpen(a) || got > 0, full = got === C.per;
        const [name, ic] = kindAt(a), here = next >= a && next < a + C.per && open, x = [0, 1, 1.6, 1, 0, -1, -1.6, -1, 0, 0][n % 10] * (si % 2 ? -1 : 1);
        return `<div class="node" style="--x:${x}">${here ? `<b class="tip">${t('시작', 'START')}</b>` : ''}<button data-node="${a}" aria-expanded="${pop === a}" style="--p:${360 * got / C.per}deg" class="${full ? 'done' : open ? 'open' : 'lock'}${n === nodes - 1 ? ' exam' : ''}" aria-label="${esc(name)}, ${got}/${C.per}${open ? '' : t(', 잠김', ', locked')}"><i>${ico(open ? full ? 'ok' : ic : 'lock')}</i></button><span>${esc(name)}</span>${pop === a ? popup(a, ids, open) : ''}</div>`;
      }).join('') + `<div class="pal ${si % 2 ? 'r' : 'l'}">${leo(count === NL ? 'joy' : 'hi')}</div></div></section>`;
  }).join('');
}
function popup(a, ids, open) {
  const go = ids.find(i => !starsOf(i)) ?? a;
  return `<div class="pop"><h3>${esc(kindAt(a)[0])}</h3>${open ? `<p>${C.per > 1 ? t(`레슨 ${go - a + 1}/${C.per}`, `Lesson ${go - a + 1} of ${C.per}`) : t('레슨 1개', '1 lesson')}</p>${C.per > 1 ? `<div class="mini">${ids.map((i, k) => `<button data-lesson="${i}" ${isOpen(i) ? '' : 'disabled'} class="${starsOf(i) ? 'on' : ''}" aria-label="${t(`${k + 1}번 레슨`, `Lesson ${k + 1}`)}">${starsOf(i) ? '★' : k + 1}</button>`).join('')}</div>` : ''}<button class="big" data-lesson="${go}">${starsOf(go) ? t('다시 하기', 'Practise again') : t('시작', 'Start')} +10 XP</button>` : `<p>${t('앞 레슨을 모두 마치면 열려요.', 'Finish the lessons above to unlock this.')}</p>`}</div>`;
}
const statsHtml = () => { const { n, wait } = points(); return `<button class="flag" data-courses title="${t('코스 바꾸기', 'Change course')}"><i>${C ? LANG[C.id][2] : ''}</i><b>${C ? esc(nameOfCourse(C.id)) : ''}</b></button><span class="fire" title="${t('연속 학습', 'Day streak')}">${ico('fire')}<b>${streak()}</b></span><span class="xp" title="XP">${ico('xp')}<b>${P.xp}</b></span><button class="pt" data-ad title="${t('포인트', 'Points')}">${ico('pt')}<b>${n}</b>/${MAX}${n < MAX ? `<small>${clock(wait)}</small>` : ''}</button>`; };
function topbar() {
  document.querySelectorAll('.stats').forEach(e => e.innerHTML = statsHtml());
  if (L && $('lpt')) $('lpt').innerHTML = `${ico('pt')}<b>${points().n}</b>`;
}

/* 문제 만들기. 모든 문제는 저장할 수 있게 글자와 숫자로만 이루어진다. w, s, p, tip은 학습 화면에 쓴다. */
const uniq = (a, f = x => x) => [...new Map(a.map(x => [f(x), x])).values()];
const others = (w, pool, side) => pick(uniq(pool.filter(x => plain(x[0]) !== plain(w[0]) && x[1] !== w[1]), x => plain(x[side])), 3).map(x => x[side]);
const letters = w => !/^(en|fr|de|it|es|pl|pt)/.test(C.tag) || w.includes('{');   // 자판으로 치기 어려운 글자
const Q = {
  mean: (w, pool) => ({ k: 'pick', ask: t('뜻이 맞는 것을 고르세요', 'What does this mean?'), q: w[0], tq: 1, say: says(w[0]), a: w[1], o: shuffle([w[1], ...others(w, pool, 1)]), w }),
  word: (w, pool) => ({ k: 'pick', ask: t(`알맞은 ${C.id === 'ko' ? '한국어' : nameOfCourse(C.id)}를 고르세요`.replace(/어\)를/, '어)를'), `Choose the ${nameOfCourse(C.id)}`), q: w[1], a: w[0], to: 1, o: shuffle([w[0], ...others(w, pool, 0)]), w }),
  hear: (w, pool) => ({ ...Q.mean(w, pool), ask: t('듣고 뜻을 고르세요', 'Listen and choose the meaning'), hear: 1 }),
  type: (w, pool) => {
    const a = says(w[0]);
    if (C.id === 'ko' ? a.replaceAll(' ', '').length > 6 : a.length > 22) return Q.word(w, pool);
    if (C.id !== 'ko' && letters(w[0])) return [...a].length < 2 || [...a].length > 12 ? Q.word(w, pool) : { k: 'build', ask: t('글자를 차례로 놓아 낱말을 쓰세요', 'Spell the word'), q: w[1], a: [...a].join('|'), t: shuffle([...a]), sep: '|', w };
    return { k: 'type', ask: t(`${C.id === 'ko' ? '한국어' : nameOfCourse(C.id)}로 쓰세요`, `Write it in ${nameOfCourse(C.id)}`), q: w[1], hint: C.id === 'ko' ? `첫소리: ${cho(w[0])}` : t('첫 글자: ', 'Starts with: ') + a.replace(/(\S)\S*/g, '$1…'), a, w };
  },
  match: ws => { const p = uniq(uniq(ws, x => x[1]), x => plain(x[0])).slice(0, 5); return { k: 'match', ask: t('짝을 맞추세요', 'Match the pairs'), p, r: shuffle(p.map((_, i) => i)) }; },
  build: (s, pool, gist) => {
    const w = s[0].split(' '), own = w.map(plain), more = pick(uniq(pool.flatMap(x => x[0].split(' ')), plain).filter(x => !own.includes(plain(x))), 3);
    return { k: 'build', ask: gist || s[2] ? t('말을 바른 차례로 놓으세요', 'Put the words in order') : t('이 문장을 만드세요', 'Build this sentence'), q: s[1], a: own.join('|'), t: shuffle([...w, ...(gist || s[2] ? [] : more)]), sep: '|', gap: C.cjk ? '' : ' ', s };
  },
  blank: (s, pool, ws) => {
    const w = s[0].split(' '), stem = x => plain(x).replace(C.id === 'ko' ? /다$/ : /^(the|der|die|das|le|la|les|il|lo|el|los|las|o|a|os|as) |^l'/i, '');
    let i = s[2] ? w.findIndex(x => x.toLowerCase().startsWith(s[2].split(' ')[0].toLowerCase())) : w.findIndex(x => ws.some(y => stem(y[0]).length > 1 && plain(x).toLowerCase().startsWith(stem(y[0]).toLowerCase())));
    if (i < 0) i = w.reduce((m, x, j) => plain(x).length > plain(w[m]).length ? j : m, 0);
    const bare = x => x.replace(/[.,!?，。？！、]+$/, ''), own = w.map(x => plain(bare(x))), rest = uniq(pool.filter(x => x !== s).flatMap(x => x[0].split(' ')).map(bare), plain).filter(x => x && !own.includes(plain(x)));
    // 길이가 비슷한 말을 먼저 골라 너무 쉽게 티 나지 않게 한다
    const o = pick(shuffle(rest).sort((a, b) => Math.abs(plain(a).length - own[i].length) - Math.abs(plain(b).length - own[i].length)).slice(0, 6), 3);
    return { k: 'pick', ask: t('빈칸에 들어갈 말을 고르세요', 'Fill in the blank'), q: w.map((x, j) => j === i ? '＿＿＿' + x.slice(bare(x).length) : x).join(' '), tq: 1, to: 1, sub: s[1], a: bare(w[i]), full: s[0], o: shuffle([bare(w[i]), ...o]), s };
  },
  gist: (s, pool) => ({ k: 'pick', ask: s[2] ? t('이 문장에 나온 지역 말과 그 뜻을 고르세요', 'Which local word is used, and what does it mean?') : t('무슨 뜻인지 고르세요', 'What does this sentence mean?'), q: s[0], tq: 1, say: says(s[0]), a: s[1], o: shuffle([s[1], ...pick(uniq(pool.filter(x => x[1] !== s[1]), x => x[1]), 3).map(x => x[1])]), s }),
  anti: (r, pool) => { const [a, b] = Math.random() < .5 ? r : [r[1], r[0]]; return { k: 'pick', ask: '반대되거나 짝이 되는 말을 고르세요', q: a, say: a, a: b, o: shuffle([b, ...pick(pool.filter(x => !r.includes(x[0])), 3).map(x => x[0])]), w: pool.find(x => x[0] === a), and: `${a}의 짝이 되는 말은 ${b}입니다.` }; },
};
function makeKo(id) {
  const u = unit(id), l = id % NL, W = u.w, S = u.s, g = at(id).s === 4, five = n => W.slice(n * 5, n * 5 + 5);
  if (l === 0 || l === 1 || l === 3 || l === 4) { const w = five(l > 2 ? l - 1 : l); return [...w.map(x => Q.mean(x, W)), ...w.map(x => Q.word(x, W)), Q.match(w), ...pick(w, 3).map(x => Q.type(x, W))]; }
  if (l === 2 || l === 5) { const s = l === 2 ? S.slice(0, 3) : S.slice(3), w = l === 2 ? W.slice(0, 10) : W.slice(10); return [Q.match(pick(w, 5)), ...s.map(x => Q.gist(x, S)), ...s.map(x => Q.blank(x, S, W)), ...pick(w, 2).map(x => Q.word(x, W)), ...s.map(x => Q.build(x, S, g))]; }
  if (l === 6) { const m = shuffle(W); return [Q.match(m.slice(0, 5)), ...u.r.slice(0, 5).map(r => Q.anti(r, W)), Q.match(m.slice(5, 10)), ...pick(W, Math.max(2, 6 - u.r.length)).map(x => Q.mean(x, W)), Q.match(m.slice(10, 15)), Q.match(m.slice(15, 20))]; }
  if (l === 7) return pick(W, 10).flatMap((x, i) => i % 3 === 2 ? [Q.type(x, W), Q.mean(x, W)] : [Q.type(x, W)]);
  if (l === 8) return [...S.map(x => Q.build(x, S, g)), ...S.map(x => Q.blank(x, S, W)), Q.match(pick(W, 5))];
  const w = shuffle(W), s = shuffle(S);
  return [...w.slice(0, 4).map(x => Q.mean(x, W)), ...w.slice(4, 8).map(x => Q.word(x, W)), ...w.slice(8, 11).map(x => Q.type(x, W)), ...s.slice(0, 2).map(x => Q.build(x, S, g)), ...s.slice(2, 4).map(x => Q.blank(x, S, W)), Q.match(w.slice(11, 16))];
}
const flatSecs = () => C.units.flatMap(u => u.s);
function makeWords(id) {
  const u = unit(id), n = Math.floor(id % NL / 5), step = id % 5, W = u.w, S = u.s, all = flatSecs(), here = Math.floor(id / NL), half = Math.ceil(W.length / 2);
  const kind = u.dialect ? FOCUS[u.focus][n] : n;
  const turn = (a, k, m) => Array.from({ length: Math.min(m, a.length) }, (_, i) => a[(k + i) % a.length]);   // 걸음마다 다른 낱말에서 시작한다
  const near = uniq(all.slice(Math.max(0, here - 5), here + 1).flatMap(x => x.w), x => plain(x[0])), pool = W.length > 5 ? W : near;
  const spool = S.length > 3 ? S : uniq([...S, ...all.slice(Math.max(0, here - 3), here + 4).flatMap(x => x.s)], x => x[0]);
  const f = { m: x => Q.mean(x, pool), w: x => Q.word(x, pool), t: x => Q.type(x, pool), h: x => Q.hear(x, pool), g: x => Q.gist(x, spool), b: x => Q.blank(x, spool, W), s: x => Q.build(x, spool) };
  if (kind < 2) { const w = turn(kind ? W.slice(half) : W.slice(0, half), step, 4); return [...w.map(f.m), ...w.map(f.w), ...pick(w, step > 1 ? 3 : 2).map(f.t), Q.match(turn(W, step + kind * half, 5))]; }
  if (kind === 2) { const s = turn(S, step, 4); return [...s.map(f.g), ...s.map(f.b), ...pick(W, 3).map(f.m), ...(step > 2 ? s.slice(0, 2).map(f.s) : [])]; }
  if (kind === 3) { const w = turn(W, step * 2, 7); return [...w.map(f.h), ...pick(S, 2).map(s => ({ ...f.g(s), hear: 1, ask: t('듣고 뜻을 고르세요', 'Listen and choose the meaning') })), ...pick(w, 3).map(f.w)]; }
  if (kind === 4) return [...turn(W, step * 2, 9).map(f.t), ...pick(W, 2).map(f.w)];
  if (kind === 5) { const m = shuffle(W), r = shuffle(near); return [Q.match(m.slice(0, 5)), Q.match(m.slice(-5)), Q.match(r.slice(0, 5)), ...m.slice(0, 4).map(f.w), ...m.slice(-3).map(f.m), Q.match(r.slice(5, 10).length === 5 ? r.slice(5, 10) : m.slice(0, 5))]; }
  if (kind === 6) { const s = turn(S, step, 5); return [...s.map(f.s), ...s.slice(0, 3).map(f.b), ...pick(W, 3).map(f.t)]; }
  if (kind === 7) { const w = pick(near, 10), s = pick(all.slice(Math.max(0, here - 5), here + 1).flatMap(x => x.s), 3); return [...w.slice(0, 4).map(x => Q.mean(x, near)), ...w.slice(4, 8).map(x => Q.word(x, near)), ...s.map(f.b), Q.match(w.slice(5))]; }
  if (kind === 8) { const w = pick(W, 6); return [...w.map(f.t), ...pick(S, 3).map(f.s), ...pick(S, 2).map(f.b), ...pick(W, 2).map(f.h)]; }
  const w = shuffle(W), s = shuffle(S);
  return [...w.slice(0, 4).map(f.m), ...w.slice(4, 8).map(f.w), ...w.slice(0, 3).map(f.t), ...s.slice(0, 2).map(f.s), ...s.slice(-2).map(f.b), Q.match(w.slice(-5))];
}
function makeSubject(sect, level, n) {
  const out = new Map();
  for (let i = 0; i < 400 && out.size < n; i++) {
    const g = GEN[sect.gen](sect.a, level);
    const q = { k: g.k || (g.o ? 'pick' : 'type'), ask: g.ask || 'Choose the right answer', tip: sect.tip, ...g };
    if (g.o) q.o = shuffle(uniq([g.a, ...g.o].map(String))).slice(0), q.a = String(g.a);
    if (q.o?.length > 4) q.o = shuffle([q.a, ...q.o.filter(x => x !== q.a).slice(0, 3)]);
    out.set(q.key || JSON.stringify([q.q, q.fig]), q);
  }
  return [...out.values()];
}
const make = id => C.id === 'ko' ? makeKo(id) : C.subject ? makeSubject(unit(id), Math.floor(id % NL / 5), id % NL > 44 ? 12 : 10) : makeWords(id);
function makeJump(n) {   // 건너뛸 자리의 바로 앞 내용에서 고루 낸다
  const all = flatSecs(), end = n * C.hop / NL, us = all.slice(Math.max(0, end - 15), end);
  if (C.subject) return shuffle(Array.from({ length: 12 }, (_, i) => us[i % us.length])).flatMap(u => makeSubject(u, 6, 1));
  return Array.from({ length: 15 }, (_, i) => us[i % us.length]).map((u, i) => [() => Q.mean(pick(u.w, 1)[0], u.w), () => Q.word(pick(u.w, 1)[0], u.w), () => Q.blank(pick(u.s, 1)[0], u.s.length > 3 ? u.s : us.flatMap(x => x.s), u.w)][i % 3]());
}

/* 레슨 진행. L.s[i]는 i번째 문제의 상태(ask 푸는 중, ok 맞음, no 틀림), L.st는 run, end, out */
const blankState = () => ({ st: 'ask', sel: null, put: [], hit: [], tap: null, near: false, miss: null, tab: 'solve' });
function begin(id) {
  pop = null;
  if (points().n < 1) { L = { id, st: 'out', q: [], s: [], i: 0, n: 1, ok: 0, bad: 0 }; return lesson(); }
  const q = shuffle(id < 0 ? makeJump(-id) : make(id)), s = q.map(blankState);
  // 처음 배우는 말이 나오는 자리에서는 학습부터 편다
  if (id >= 0 && !starsOf(id)) {
    if (C.subject) s[0].tab = 'study';
    else if (C.id === 'ko' ? [0, 1, 3, 4].includes(id % NL) : id % NL < 10) { const seen = new Set(); q.forEach((x, i) => { if (x.w && !seen.has(x.w[0])) { seen.add(x.w[0]); s[i].tab = 'study'; } }); }
  }
  L = { id, q, s, i: 0, n: q.length, ok: 0, bad: 0, st: 'run' };
  lesson();
}
const voice = () => { if (!C?.tag) return null; try { const v = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(C.tag.slice(0, 2))); return v.find(x => x.lang.replace('_', '-') === C.tag) || v[0] || null; } catch { return null; } };
function speak(text) { const v = voice(); if (!v) return; const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
const sayBtn = s => s && voice() ? `<button class="say" data-say="${esc(s)}" aria-label="${t('소리 듣기', 'Listen')}">${ico('say')}</button>` : '';
const readLine = s => !C.subject && !C.cjk && reading(s) ? `<p class="read">${esc(reading(s))}</p>` : '';

function study(q) {
  const line = s => `<div class="eg">${sayBtn(says(s[0]))}<div><p>${word(s[0])}</p>${readLine(s[0])}<small>${esc(s[1])}</small></div></div>`;
  if (q.p) return `<p class="lead">${t('이 낱말들을 소리 내어 읽고 뜻을 익혀 보세요.', 'Read these words aloud and learn what they mean.')}</p>${q.p.map(line).join('')}`;
  if (q.w) {
    const w = q.w, base = plain(w[0]).replace(C.id === 'ko' ? /다$/ : /^\S+ (?=\S+$)|^l'/, '').toLowerCase(), eg = unit(Math.max(0, L.id)).s?.find(s => says(s[0]).toLowerCase().includes(base));
    return `<div class="term">${leo()}<div><p class="kr">${sayBtn(says(w[0]))}${word(w[0])}</p>${readLine(w[0])}<p>${esc(w[1])}</p></div></div>${q.and ? `<p class="lead">${esc(q.and)}</p>` : ''}${eg ? `<h3>${t('이렇게 써요', 'In a sentence')}</h3>${line(eg)}` : ''}`;
  }
  if (q.s) return `<p class="lead">${t('문장을 읽고 뜻을 살펴보세요.', 'Read the sentence and its meaning.')}</p>${line(q.s)}${unit(Math.max(0, L.id)).w ? `<h3>${t('이 섹션의 말', 'Words in this section')}</h3><div class="toks">${unit(Math.max(0, L.id)).w.slice(0, 10).map(w => `<span class="tok">${word(w[0])}<small>${esc(w[1])}</small></span>`).join('')}</div>` : ''}`;
  return `<div class="term">${leo()}<div>${q.tip.split('\n').map(x => `<p>${esc(x)}</p>`).join('')}</div></div>${q.eg ? `<h3>For this question</h3><p class="lead">${esc(q.eg)}</p>` : ''}`;
}
const NUM = ['①', '②', '③', '④'];
function solve(q, s) {
  const said = s.st !== 'ask', dis = said ? 'disabled' : '';
  if (q.k === 'pick') return `<div class="opts">${q.o.map((o, i) => { const right = said && o === q.a, miss = said && s.sel === i && !right; return `<button data-opt="${i}" aria-pressed="${s.sel === i}" ${dis} class="${right ? 'right' : miss ? 'wrong' : ''}"><span class="no">${right ? '✓' : miss ? '✕' : NUM[i]}</span><span>${q.to ? word(o) : esc(o)}</span></button>`; }).join('')}</div>`;
  if (q.k === 'type') return `<p class="sub">${esc(q.hint || '')}</p><input id="answer" autocomplete="off" autocapitalize="off" spellcheck="false" ${q.num ? 'inputmode="text"' : `lang="${C.tag}"`} aria-label="${t('답', 'Answer')}" placeholder="${t('여기에 쓰세요', 'Type your answer')}" value="${esc(s.sel || '')}" ${dis}>`;
  if (q.k === 'build') return `<div class="line" ${C.rtl ? 'dir="rtl"' : ''}>${s.put.map(i => `<button class="tok" data-off="${i}" ${dis}>${word(q.t[i])}</button>`).join('')}</div>${s.near ? `<p class="near" role="status">${t('낱말은 모두 맞아요. 차례를 다시 살펴보세요. 포인트는 줄지 않았어요.', 'The words are right. Check the order again. You have not lost a point.')}</p>` : ''}<div class="toks" ${C.rtl ? 'dir="rtl"' : ''}>${q.t.map((x, i) => `<button class="tok" data-on="${i}" ${said || s.put.includes(i) ? 'disabled' : ''} ${s.put.includes(i) ? 'data-used' : ''}>${word(x)}</button>`).join('')}</div>`;
  if (q.k === 'match') { const b = (side, i, x) => { const id = side + i, done = s.hit.includes(i); return `<button data-pair="${id}" aria-pressed="${s.tap === id}" ${done || said ? 'disabled' : ''} class="${done ? 'right' : s.miss?.includes(id) ? 'wrong' : ''}">${side === 'a' ? word(x) : esc(x)}</button>`; }; return `<div class="match">${q.p.map((_, j) => b('a', j, q.p[j][0]) + b('b', q.r[j], q.p[q.r[j]][1])).join('')}</div>`; }
  return '';
}
const answerText = q => q.k === 'pick' ? (q.full || q.a) : q.k === 'tap' ? q.a.slice(0, 6).join(', ') : q.k === 'build' ? (q.gap === undefined ? q.a.replaceAll('|', '') : q.s[0]) : q.k === 'type' ? (q.w ? q.w[0] : String(q.a)) : '';
function lesson() {
  const box = $('lesson'); box.hidden = !L; document.body.classList.toggle('inlesson', !!L);
  if (!L) { topbar(); return; }
  box.className = `c${L.id < 0 ? 0 : at(L.id).s}`;
  if (L.st === 'out') {
    const { n, wait } = points();
    box.innerHTML = `<div class="stage end">${leo('sad')}<h2>${t('포인트를 다 썼어요', 'You are out of points')}</h2><p>${t('포인트는 한 시간에 하나씩 채워집니다. 광고를 하나 보면 바로 채울 수 있어요.', 'You get one point back every hour, or watch one ad to refill now.')}${n < 1 ? `<br>${t('다음 포인트까지', 'Next point in')} <b id="wait">${clock(wait)}</b>` : ''}</p><div class="acts"><button class="big" data-ad>${ico('ad')}${t('광고 보고 채우기', 'Watch an ad to refill')}</button><button class="ghost" data-l="quit">${t('나가기', 'Leave')}</button></div></div>`;
    return;
  }
  if (L.st === 'end') {
    const words = uniq(L.q.filter(x => x.w).map(x => x.w), x => x[0]).slice(0, 6), miss = L.s.filter(x => x.st === 'no').length;
    box.innerHTML = `<div class="stage end">${leo(L.fail ? 'sad' : 'joy')}<h2>${L.fail ? t('아쉬워요, 다시 도전해 보세요', 'So close! Try again') : L.id < 0 ? t('건너뛰기 성공!', 'You jumped ahead!') : t('레슨을 마쳤어요!', 'Lesson complete!')}</h2>${L.fail ? `<p>${t('세 문제까지만 틀려야 통과합니다.', 'You can miss up to three questions.')}</p>` : ''}<div class="score"><p><b>+${L.gain}</b>XP</p><p><b>+${L.plus}</b>${t('포인트', L.plus === 1 ? 'point' : 'points')}</p><p><b>${Math.round(100 * L.ok / Math.max(1, L.ok + miss))}%</b>${t('정확도', 'accuracy')}</p></div>${!L.fail && !L.plus ? `<p>${t('포인트가 이미 가득 차 있어요.', 'Your points are already full.')}</p>` : ''}${words.length && C.id === 'ko' ? `<h3>사전에서 다시 보기</h3><div class="toks">${words.map(w => `<button class="tok" data-look="${esc(w[0])}">${esc(w[0])}</button>`).join('')}</div>` : ''}<div class="acts"><button class="big" data-l="quit">${t('계속하기', 'Continue')}</button></div></div>`;
    return;
  }
  const q = L.q[L.i], s = L.s[L.i], said = s.st !== 'ask', studying = s.tab === 'study', solved = L.s.filter(x => x.st !== 'ask').length, wrongs = L.s.filter(x => x.st === 'no').length;
  const ready = (q.k === 'pick' || q.k === 'tap') ? s.sel != null : q.k === 'type' ? s.sel?.trim() : q.k === 'build' ? s.put.length : false;
  const silent = q.hear && !said && voice(), ans = answerText(q);
  box.innerHTML = `<div class="stage"><header><button data-l="ask" aria-label="${t('그만두기', 'Quit')}">${ico('x')}</button><div class="panel"><p><span>${t('푼 문제', 'Solved')} <b>${solved}</b>/${L.q.length}</span><span>${t('맞힘', 'Right')} <b class="good">${L.ok}</b></span><span>${t('틀림', 'Wrong')} <b class="bad">${wrongs}</b></span><span id="lpt" class="pt"></span></p><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${L.q.length}" aria-valuenow="${solved}"><i style="width:${100 * solved / L.q.length}%"></i></div></div></header>
    <article class="card-q"><div class="qhead"><b>${t(`${L.i + 1}번`, `No. ${L.i + 1}`)}</b><span class="chip-q">${esc(L.id < 0 ? nameOf(L.id) : unit(L.id).t)}</span>${L.id < 0 ? '' : `<span class="chip-q">${esc(kindAt(L.id)[0])}</span>`}<small>${L.i + 1} / ${L.q.length}</small></div>
    <div class="tabs" role="tablist"><button role="tab" data-tab="study" aria-selected="${studying}">${ico('book')}${t('학습', 'Learn')}</button><button role="tab" data-tab="solve" aria-selected="${!studying}">${ico('pen')}${t('풀기', 'Solve')}</button></div>
    ${studying ? `<div class="study">${study(q)}${q.fig ? FIG[q.fig.t](q.fig) : ''}</div>` : `<p class="askline">${esc(q.ask)}</p>${silent ? `<div class="q hearing">${sayBtn(q.say)}</div>` : q.q ? `<div class="q">${sayBtn(q.say)}<div>${q.tq ? word(q.q) + (q.full ? '' : readLine(q.q)) : esc(q.q)}</div></div>` : ''}${q.sub ? `<p class="sub">${esc(q.sub)}</p>` : ''}${q.fig ? FIG[q.fig.t](q.fig, q.k === 'tap' ? { sel: s.sel, said, a: q.a } : null) : ''}${solve(q, s)}`}
    ${said && !studying ? `<div class="result ${s.st}" role="status"><b>${s.st === 'ok' ? t('정답이에요!', 'Correct!') : t('틀렸어요', 'Not quite')}</b>${s.st === 'no' && ans ? `<p>${t('정답', 'Answer')}: ${q.to || q.k === 'build' || q.w && q.k === 'type' ? word(ans) : esc(ans)}</p>` : ''}</div>${q.eg || q.w || q.s ? `<div class="note-q">${q.eg ? esc(q.eg) : q.w ? `${word(q.w[0])} ${reading(q.w[0]) && !C.cjk ? `<i>${esc(reading(q.w[0]))}</i>` : ''}<br>${esc(q.w[1])}` : `${word(q.s[0])}<br>${esc(q.s[1])}`}</div>` : ''}` : ''}
    <div class="actions"><button class="ghost" data-l="prev" ${L.i ? '' : 'disabled'}>${t('이전', 'Back')}</button>${studying ? `<button class="big" data-tab="solve">${t('풀기', 'Solve')}</button>` : q.k === 'match' && !said ? `<button class="big" disabled>${t('짝을 모두 맞추세요', 'Match every pair')}</button>` : `<button class="big" data-l="go" ${said || ready ? '' : 'disabled'}>${said ? L.i === L.q.length - 1 ? t('결과 보기', 'See results') : t('다음 문제', 'Next') : t('제출', 'Submit')}</button>`}</div></article></div>` +
    (L.quit ? `<div class="ask" role="alertdialog" aria-label="${t('그만둘까요', 'Quit?')}"><div><h2>${t('레슨을 그만둘까요?', 'Quit this lesson?')}</h2><p>${t('지금까지 푼 문제는 기록되지 않습니다. 쓴 포인트는 돌아오지 않아요.', 'Your progress in this lesson will be lost, and used points do not come back.')}</p><button class="big" data-l="stay">${t('계속 풀기', 'Keep going')}</button><button class="flat" data-l="quit">${t('그만두기', 'Quit')}</button></div></div>` : '');
  topbar();
  if (q.k === 'type' && !said && !studying && !L.quit) { const a = $('answer'); a.focus({ preventScroll: true }); a.setSelectionRange(a.value.length, a.value.length); }
}
function wrong() { L.bad++; if (lose() < 1) { finish('out'); return true; } return false; }
const flat = s => s.normalize('NFC').toLowerCase().replace(/[\s.,!?~·'’¿¡]/g, '');
const soft = s => flat(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ł/gi, 'l').replace(/œ/g, 'oe'));
function sameText(a, b) {
  if (C.subject) { const n = x => String(x).replace(/[\s,£]/g, '').replace('−', '-'); return n(a) !== '' && Number(n(a)) === Number(n(b)); }   // 수를 쓰는 답
  if (C.id === 'ko') return flat(a) === flat(b);
  const bare = s => s.replace(/^(the|der|die|das|le|la|les|il|lo|i|gli|el|los|las|o|a|os|as|to) |^l['’]/i, '');
  return soft(a) === soft(b) || soft(bare(a.trim())) === soft(bare(b));   // 관사와 억양 부호를 빠뜨린 것은 맞게 보고 바른 꼴을 보여 준다
}
function check() {
  const q = L.q[L.i], s = L.s[L.i];
  if (q.k === 'pick') s.st = q.o[s.sel] === q.a ? 'ok' : 'no';
  if (q.k === 'tap') s.st = q.a.includes(s.sel) ? 'ok' : 'no';
  if (q.k === 'type') s.st = sameText(s.sel, q.a) ? 'ok' : 'no';
  if (q.k === 'build') {
    const put = s.put.map(i => plain(q.t[i])), a = q.a.split('|');
    // 어순이 자유로운 말도 있어, 낱말이 모두 맞으면 한 번은 틀렸다고 하지 않고 다시 보게 한다
    if (put.join('|') === q.a) s.st = 'ok';
    else if (q.gap !== undefined && [...put].sort().join() === [...a].sort().join() && !s.near) { s.near = true; return lesson(); }
    else s.st = 'no';
  }
  settle();
}
function settle() {
  const s = L.s[L.i];
  if (s.st === 'ok') L.ok++;
  else { if (L.id >= 0) { L.q.push(L.q[L.i]); L.s.push(blankState()); } if (wrong()) return; }
  lesson();
}
const goTo = i => { L.i = i; lesson(); $('lesson').querySelector('.stage').scrollTop = 0; };
function step() {
  const later = L.s.findIndex((x, i) => i > L.i && x.st === 'ask'), any = later < 0 ? L.s.findIndex(x => x.st === 'ask') : later;
  any < 0 ? finish('end') : goTo(L.s[L.i + 1] ? L.i + 1 : any);
}
function finish(st) {
  L.st = st; L.quit = false; L.gain = L.plus = 0;
  const now = Date.now(), id = L.id;
  if (st === 'end') {
    L.fail = id < 0 && L.bad > 3;
    if (!L.fail) {
      L.gain = 10;   // 레슨 하나에 10XP, 10XP마다 1포인트
      const before = points().n; gain(1); L.plus = points().n - before;
      if (id >= 0) setStars(id, Math.max(starsOf(id), L.bad === 0 ? 3 : L.bad < 3 ? 2 : 1));
      else if (C.id === 'ko') P.skip = Math.max(P.skip, -id); else store().skip = Math.max(store().skip, -id);
      P.xp += L.gain; P.days[day(now)] = (P.days[day(now)] || 0) + L.gain;
    }
  }
  P.log = [...P.log, { at: now, id, ...(C.id === 'ko' ? {} : { c: C.id }), n: id < 0 ? '' : nameOf(id), ok: st === 'end' && !L.fail, bad: L.bad, xp: L.gain }].slice(-200);
  saveP(); lesson();
}
function guide(id) {
  const u = unit(id);
  $('guide').innerHTML = `<form method="dialog" class="c${at(id).s}"><header><h2>${esc(u.t)}</h2><button aria-label="${t('닫기', 'Close')}">${ico('x')}</button></header>${u.tip ? `<p class="tipbox">${esc(u.tip)}</p>` : ''}${u.w ? `<h3>${t('이 섹션의 말', 'Words')}</h3><dl>${u.w.map(w => `<div><dt>${word(w[0])}${reading(w[0]) && !C.cjk ? ` <i>${esc(reading(w[0]))}</i>` : ''}</dt><dd>${esc(w[1])}</dd></div>`).join('')}</dl><h3>${t('이 섹션의 문장', 'Sentences')}</h3>${u.s.map(s => `<p class="gs">${word(s[0])}<small>${esc(s[1])}</small></p>`).join('')}` : ''}</form>`;
  $('guide').showModal(); $('guide').scrollTop = 0;
}

/* 조작 */
$('learn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.sec) { sec = +s.sec; pop = null; drawPath(); $('main').scrollTop = 0; }
  else if (s.guide) guide(+s.guide);
  else if (s.jump) begin(-s.jump);
  else if (s.node) { pop = pop === +s.node ? null : +s.node; const y = $('main').scrollTop; drawPath(); $('main').scrollTop = y; document.querySelector('.pop')?.scrollIntoView({ block: 'nearest' }); }
  else if (s.lesson) begin(+s.lesson);
});
$('lesson').addEventListener('input', e => { if (e.target.id === 'answer') { L.s[L.i].sel = e.target.value; $('lesson').querySelector('[data-l=go]').disabled = !e.target.value.trim(); } });
$('lesson').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !L) return; const d = b.dataset, q = L.q[L.i], s = L.s[L.i];
  if (d.say) return speak(d.say);
  if (d.tune) return playTune(d.tune);
  if (d.tab) { s.tab = d.tab; return lesson(); }
  if (d.l === 'go') return s.st === 'ask' ? check() : step();
  if (d.l === 'prev') return goTo(L.i - 1);
  if (d.l === 'ask') { L.quit = true; return lesson(); }
  if (d.l === 'stay') { L.quit = false; return lesson(); }
  if (d.l === 'quit') { L = null; lesson(); return route(); }
  if (d.look) { L = null; lesson(); location.hash = 'dict'; go('dict'); return show(d.look); }
  if (!s || s.st !== 'ask') return;
  if (d.opt) { s.sel = +d.opt; return lesson(); }
  if (d.sq) { s.sel = d.sq; return lesson(); }
  if (d.on) { s.put.push(+d.on); s.near = false; return lesson(); }
  if (d.off) { s.put.splice(s.put.indexOf(+d.off), 1); s.near = false; return lesson(); }
  if (d.pair) {
    const id = d.pair; s.miss = null;
    if (!s.tap || s.tap[0] === id[0]) { s.tap = s.tap === id ? null : id; return lesson(); }
    if (s.tap.slice(1) === id.slice(1)) { s.hit.push(+id.slice(1)); s.tap = null; if (s.hit.length === q.p.length) { s.st = 'ok'; return settle(); } return lesson(); }
    s.miss = [s.tap, id]; s.tap = null; if (!wrong()) lesson();
  }
});
addEventListener('keydown', e => {
  if (!L || e.isComposing || document.querySelector('dialog[open]')) return;
  const s = L.s[L.i], q = L.q[L.i], live = L.st === 'run';
  if (e.key === 'Enter' && !L.quit && !e.target.closest('button:not([data-l=go]):not([data-opt])')) { const b = $('lesson').querySelector('.actions .big, .acts .big'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  else if (live && /^[1-4]$/.test(e.key) && s.st === 'ask' && s.tab === 'solve' && q.k === 'pick') $('lesson').querySelector(`[data-opt="${e.key - 1}"]`)?.click();
  else if (e.key === 'Escape' && live) { L.quit = !L.quit; lesson(); }
});
