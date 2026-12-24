/* 배움: 5개 섹션 x 15개 단원 x 10개 레슨 */
let C = [], sec = 0, L = null;
const NU = 15, NL = 10, SECN = NU * NL, TOTAL = 750;
const KIND = [['낱말 ①', 'word'], ['낱말 ②', 'word'], ['문장 ①', 'sent'], ['낱말 ③', 'word'], ['낱말 ④', 'word'], ['문장 ②', 'sent'], ['짝 맞추기', 'pair'], ['쓰기', 'pen'], ['문장 다지기', 'sent'], ['단원 시험', 'exam']];
const at = id => ({ s: Math.floor(id / SECN), u: Math.floor(id % SECN / NL), l: id % NL });
const unit = id => C[at(id).s].u[at(id).u];
const isOpen = id => id in P.done || (id % SECN === 0 && id / SECN <= P.skip) || id === 0 || (id - 1) in P.done;
const nextId = () => { for (let i = Math.min(P.skip, 4) * SECN; i < TOTAL; i++) if (!(i in P.done)) return i; for (let i = 0; i < TOTAL; i++) if (!(i in P.done)) return i; return -1; };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const nameOf = id => id < 0 ? `섹션 ${-id} 건너뛰기 시험` : `${unit(id).t}, ${KIND[id % NL][0]}`;

function drawPath() {
  const s = C[sec], next = nextId();
  const locked = !isOpen(sec * SECN) && !s.u.some((_, u) => (sec * SECN + u * NL) in P.done);
  $('secs').innerHTML = C.map((x, i) => `<button data-sec="${i}" aria-pressed="${i === sec}" class="c${i}">${i + 1}<span>${esc(x.t)}</span></button>`).join('');
  $('learn').className = `view c${sec}`;
  $('path').innerHTML = (locked ? `<div class="jump">${tiger()}<div><h2>${esc(s.t)}</h2><p>앞 섹션을 마치면 열립니다. 이미 아는 내용이면 시험을 보고 건너뛸 수 있어요.</p><button class="big" data-jump="${sec}">시험 보고 건너뛰기</button></div></div>` : '') +
    s.u.map((u, ui) => {
      const base = sec * SECN + ui * NL, done = KIND.filter((_, l) => (base + l) in P.done).length;
      return `<section class="unit"><header><div><p>섹션 ${sec + 1}, 단원 ${ui + 1}</p><h2>${esc(u.t)}</h2></div><button data-guide="${base}">단원 안내<small>${done}/10</small></button></header><div class="nodes">` +
        KIND.map(([n, ic], l) => {
          const id = base + l, ok = id in P.done, open = isOpen(id), x = [0, 1, 1.6, 1, 0, -1, -1.6, -1, 0, 0][l] * (ui % 2 ? -1 : 1);
          return `<div class="node" style="--x:${x}">${id === next && open ? '<b class="tip">시작</b>' : ''}<button data-lesson="${id}" class="${ok ? 'done' : open ? 'open' : 'lock'}${l === 9 ? ' exam' : ''}" aria-label="${esc(n)}${ok ? ', 끝냄' : open ? '' : ', 잠김'}" ${open ? '' : 'aria-disabled="true"'}>${ico(open ? ic : 'lock')}</button><span>${n}${ok ? ` <i>${'★'.repeat(P.done[id])}</i>` : ''}</span></div>`;
        }).join('') + `<div class="pal ${ui % 2 ? 'r' : 'l'}">${tiger(done === 10 ? 'joy' : 'hi')}</div></div></section>`;
    }).join('');
}
function topbar() {
  const { n, wait } = points();
  document.querySelectorAll('.stats').forEach(e => e.innerHTML = `<span class="fire" title="연속 학습">${ico('fire')}<b>${streak()}</b>일</span><span class="xp" title="경험치">${ico('xp')}<b>${P.xp}</b></span><span class="pt" title="포인트">${ico('pt')}<b>${n}</b>/${MAX}${n < MAX ? `<small>${clock(wait)}</small>` : ''}</span>`);
  if (L && $('lpt')) $('lpt').innerHTML = `${ico('pt')}<b>${n}</b>`;
}

/* 문제 만들기. 모든 문제는 저장할 수 있게 글자와 숫자로만 이루어진다. */
const last = id => at(id).s === 4;   // 마지막 섹션은 뜻도 한국어이다
const Q = {
  card: w => ({ k: 'card', w }),
  mean: (w, pool) => ({ k: 'pick', ask: '뜻이 맞는 것을 고르세요', q: w[0], say: w[0], a: w[1], o: shuffle([w[1], ...pick(pool.filter(x => x[1] !== w[1] && x[0] !== w[0]), 3).map(x => x[1])]), w }),
  word: (w, pool) => ({ k: 'pick', ask: '알맞은 한국어를 고르세요', q: w[1], a: w[0], o: shuffle([w[0], ...pick(pool.filter(x => x[1] !== w[1] && x[0] !== w[0]), 3).map(x => x[0])]), w }),
  type: (w, pool) => w[0].replaceAll(' ', '').length > 6 ? Q.word(w, pool) : ({ k: 'type', ask: '한국어로 쓰세요', q: w[1], hint: `첫소리: ${cho(w[0])}`, a: w[0], w }),
  match: ws => ({ k: 'match', ask: '짝을 맞추세요', p: ws, r: shuffle(ws.map((_, i) => i)) }),
  build: (s, pool, gist) => { const t = s[0].split(' '); return { k: 'build', ask: gist ? '말을 바른 차례로 놓으세요' : '이 문장을 한국어로 만드세요', q: s[1], a: s[0], t: shuffle([...t, ...(gist ? [] : pick([...new Set(pool.flatMap(x => x[0].split(' ')))].filter(x => !t.includes(x)), 3))]) }; },
  blank: (s, pool, ws) => {
    const t = s[0].split(' '); let i = t.findIndex(x => ws.some(w => w[0].length > 1 && x.startsWith(w[0].replace(/다$/, ''))));
    if (i < 0) i = t.reduce((m, x, j) => x.length > t[m].length ? j : m, 0);
    const others = [...new Set(pool.filter(x => x !== s).flatMap(x => x[0].split(' ')))].filter(x => !t.includes(x));
    // 길이가 비슷한 말을 먼저 골라 너무 쉽게 티 나지 않게 한다
    const o = pick(shuffle(others).sort((a, b) => Math.abs(a.length - t[i].length) - Math.abs(b.length - t[i].length)).slice(0, 6), 3);
    return { k: 'pick', ask: '빈칸에 들어갈 말을 고르세요', q: t.map((x, j) => j === i ? '＿＿＿' : x).join(' '), sub: s[1], a: t[i], full: s[0], o: shuffle([t[i], ...o]) };
  },
  gist: (s, pool) => ({ k: 'pick', ask: '무슨 뜻인지 고르세요', q: s[0], say: s[0], a: s[1], o: shuffle([s[1], ...pick(pool.filter(x => x !== s), 3).map(x => x[1])]) }),
  anti: (r, pool) => { const [a, b] = Math.random() < .5 ? r : [r[1], r[0]]; return { k: 'pick', ask: '반대되거나 짝이 되는 말을 고르세요', q: a, say: a, a: b, o: shuffle([b, ...pick(pool.filter(x => !r.includes(x[0])), 3).map(x => x[0])]) }; },
};
function make(id) {
  const u = unit(id), l = id % NL, W = u.w, S = u.s, g = last(id), five = n => W.slice(n * 5, n * 5 + 5), sent = s => [Q.gist(s, S), Q.blank(s, S, W), Q.build(s, S, g)];
  if (l === 0 || l === 1 || l === 3 || l === 4) {
    const w = five(l > 2 ? l - 1 : l);
    return [Q.card(w[0]), Q.card(w[1]), Q.mean(w[0], W), Q.word(w[1], W), Q.card(w[2]), Q.card(w[3]), Q.mean(w[2], W), Q.word(w[3], W), Q.card(w[4]), Q.mean(w[4], W), Q.match(w), ...pick(w, 3).map(x => Q.type(x, W)), Q.word(w[0], W), Q.mean(w[3], W)];
  }
  if (l === 2 || l === 5) { const s = l === 2 ? S.slice(0, 3) : S.slice(3), w = l === 2 ? W.slice(0, 10) : W.slice(10); return [Q.match(pick(w, 5)), ...s.map(x => Q.gist(x, S)), ...s.map(x => Q.blank(x, S, W)), ...pick(w, 2).map(x => Q.word(x, W)), ...s.map(x => Q.build(x, S, g))]; }
  if (l === 6) { const m = shuffle(W); return [Q.match(m.slice(0, 5)), ...u.r.slice(0, 5).map(r => Q.anti(r, W)), Q.match(m.slice(5, 10)), ...pick(W, Math.max(2, 6 - u.r.length)).map(x => Q.mean(x, W)), Q.match(m.slice(10, 15)), Q.match(m.slice(15, 20))]; }
  if (l === 7) return pick(W, 10).flatMap((x, i) => i % 3 === 2 ? [Q.type(x, W), Q.mean(x, W)] : [Q.type(x, W)]);
  if (l === 8) return [...shuffle(S).map(x => Q.build(x, S, g)), ...shuffle(S).map(x => Q.blank(x, S, W)), Q.match(pick(W, 5))];
  const w = shuffle(W), s = shuffle(S);
  return shuffle([...w.slice(0, 4).map(x => Q.mean(x, W)), ...w.slice(4, 8).map(x => Q.word(x, W)), ...w.slice(8, 11).map(x => Q.type(x, W)), ...s.slice(0, 2).map(x => Q.build(x, S, g)), ...s.slice(2, 4).map(x => Q.blank(x, S, W)), Q.match(w.slice(11, 16))]);
}
function makeJump(n) {   // 앞 섹션 전체에서 고루 낸다
  const us = C.slice(0, n).flatMap(s => s.u), r = pick(us, 15);
  return r.map((u, i) => [() => Q.mean(pick(u.w, 1)[0], u.w), () => Q.word(pick(u.w, 1)[0], u.w), () => Q.blank(pick(u.s, 1)[0], u.s, u.w)][i % 3]());
}

/* 레슨 진행. L.st: ask 푸는 중, ok 맞음, no 틀림, end 끝, out 포인트 없음 */
function begin(id) {
  if (points().n < 1) { L = { id, st: 'out', q: [], i: 0, n: 1, bad: 0 }; return lesson(); }
  const q = id < 0 ? makeJump(-id) : make(id);
  L = { id, q, i: 0, n: q.length, ok: 0, bad: 0, st: 'ask', sel: null, put: [], hit: [], tap: null };
  lesson();
}
const voice = () => { try { return speechSynthesis.getVoices().find(v => v.lang.startsWith('ko')); } catch { return null; } };
function speak(t) { const v = voice(); if (!v) return; const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = 'ko-KR'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
function lesson() {
  const box = $('lesson'); box.hidden = !L; document.body.classList.toggle('inlesson', !!L);
  if (!L) { topbar(); return; }
  box.className = `c${L.id < 0 ? -L.id : at(L.id).s}`;
  const q = L.q[L.i];
  if (L.st === 'out') {
    const { n, wait } = points();
    box.innerHTML = `<div class="stage end">${tiger('sad')}<h2>포인트를 다 썼어요</h2><p>포인트는 한 시간에 하나씩 채워집니다.${n < 1 ? ` 다음 포인트까지 <b id="wait">${clock(wait)}</b> 남았어요.` : ''}</p></div><footer><div><button class="big" data-l="quit">나가기</button></div></footer>`;
  } else if (L.st === 'end') {
    const words = [...new Map(L.q.filter(x => x.w).map(x => [x.w[0], x.w])).values()].slice(0, 6);
    box.innerHTML = `<div class="stage end">${tiger(L.fail ? 'sad' : 'joy')}<h2>${L.fail ? '아쉬워요, 다시 도전해 보세요' : L.id < 0 ? '건너뛰기 성공!' : '레슨을 마쳤어요!'}</h2>${L.fail ? '<p>세 문제까지만 틀려야 통과합니다.</p>' : ''}<div class="score"><p><b>+${L.gain}</b>경험치</p><p><b>${Math.round(100 * L.n / (L.n + L.bad))}%</b>정확도</p><p><b>${points().n}</b>남은 포인트</p></div>${words.length ? `<h3>사전에서 다시 보기</h3><div class="toks">${words.map(w => `<button class="tok" data-look="${esc(w[0])}">${esc(w[0])}</button>`).join('')}</div>` : ''}</div><footer><div><button class="big" data-l="quit">계속하기</button></div></footer>`;
  } else {
    const said = L.st !== 'ask', full = q.full || q.a;
    const sayBtn = q.say && voice() ? `<button class="say" data-say="${esc(q.say)}" aria-label="소리 듣기">${ico('say')}</button>` : '';
    let body = '';
    if (q.k === 'card') body = `<div class="flash">${tiger()}<div><p class="kr">${voice() ? `<button class="say" data-say="${esc(q.w[0])}" aria-label="소리 듣기">${ico('say')}</button>` : ''}${esc(q.w[0])}</p><p>${esc(q.w[1])}</p></div></div>`;
    if (q.k === 'pick') body = `<p class="q">${sayBtn}${esc(q.q)}</p>${q.sub ? `<p class="sub">${esc(q.sub)}</p>` : ''}<div class="opts">${q.o.map((o, i) => `<button data-opt="${i}" aria-pressed="${L.sel === i}" ${said ? 'disabled' : ''} class="${said && o === q.a ? 'right' : said && L.sel === i ? 'wrong' : ''}"><kbd>${i + 1}</kbd>${esc(o)}</button>`).join('')}</div>`;
    if (q.k === 'type') body = `<p class="q">${esc(q.q)}</p><p class="sub">${esc(q.hint)}</p><input id="answer" autocomplete="off" spellcheck="false" lang="ko" aria-label="답" placeholder="여기에 쓰세요" value="${esc(L.sel || '')}" ${said ? 'disabled' : ''}>`;
    if (q.k === 'build') body = `<p class="q small">${esc(q.q)}</p><div class="line">${L.put.map(i => `<button class="tok" data-off="${i}" ${said ? 'disabled' : ''}>${esc(q.t[i])}</button>`).join('')}</div>${L.near ? '<p class="near" role="status">낱말은 모두 맞아요. 차례를 다시 살펴보세요. 포인트는 줄지 않았어요.</p>' : ''}<div class="toks">${q.t.map((t, i) => `<button class="tok" data-on="${i}" ${said || L.put.includes(i) ? 'disabled' : ''} ${L.put.includes(i) ? 'data-used' : ''}>${esc(t)}</button>`).join('')}</div>`;
    if (q.k === 'match') { const b = (side, i, t) => { const id = side + i, done = L.hit.includes(i); return `<button data-pair="${id}" aria-pressed="${L.tap === id}" ${done || said ? 'disabled' : ''} class="${done ? 'right' : L.miss?.includes(id) ? 'wrong' : ''}">${esc(t)}</button>`; };
      body = `<div class="match">${q.p.map((_, j) => b('a', j, q.p[j][0]) + b('b', q.r[j], q.p[q.r[j]][1])).join('')}</div>`; }
    const ready = q.k === 'card' || (q.k === 'pick' && L.sel != null) || (q.k === 'type' && L.sel?.trim()) || (q.k === 'build' && L.put.length);
    box.innerHTML = `<header><button data-l="ask" aria-label="그만두기">${ico('x')}</button><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${L.n}" aria-valuenow="${L.ok}"><i style="width:${100 * L.ok / L.n}%"></i></div><span id="lpt" class="pt"></span></header>
      <div class="stage"><h2>${q.k === 'card' ? '새로운 말' : q.ask}</h2>${body}</div>
      <footer class="${said ? L.st : ''}" role="status"><div>${said ? `<p><b>${L.st === 'ok' ? '맞았어요!' : '틀렸어요'}</b>${L.st === 'no' && full ? `<span>정답: ${esc(full)}</span>` : q.full ? `<span>${esc(q.full)}</span>` : ''}</p>` : '<p></p>'}${q.k === 'match' && !said ? '' : `<button class="big" data-l="go" ${said || ready ? '' : 'disabled'}>${said || q.k === 'card' ? '계속하기' : '확인'}</button>`}</div></footer>` + (L.quit ? '<div class="ask" role="alertdialog" aria-label="그만둘까요"><div><h2>레슨을 그만둘까요?</h2><p>지금까지 푼 문제는 기록되지 않습니다. 쓴 포인트는 돌아오지 않아요.</p><button class="big" data-l="stay">계속 풀기</button><button class="flat" data-l="quit">그만두기</button></div></div>' : '');
    topbar();
    if (q.k === 'type' && !said && !L.quit) { const a = $('answer'); a.focus(); a.setSelectionRange(a.value.length, a.value.length); }
  }
}
function wrong() { L.bad++; if (lose() < 1) { finish('out'); return true; } return false; }
const flat = s => s.replace(/[\s.,!?~·]/g, '');
function check() {
  const q = L.q[L.i];
  if (q.k === 'card') { L.ok++; return step(); }
  if (q.k === 'pick') L.st = q.o[L.sel] === q.a ? 'ok' : 'no';
  if (q.k === 'type') L.st = flat(L.sel) === flat(q.a) ? 'ok' : 'no';
  if (q.k === 'build') {
    const put = L.put.map(i => q.t[i]), a = q.a.split(' ');
    // 우리말은 어순이 자유로운 편이라, 낱말과 끝맺음이 맞으면 틀렸다고 하지 않고 다시 보게 한다
    if (put.join(' ') === q.a) L.st = 'ok';
    else if ([...put].sort().join() === [...a].sort().join() && !L.near && put.at(-1) === a.at(-1)) { L.near = true; return lesson(); }
    else L.st = 'no';
  }
  settle();
}
function settle() {
  if (L.st === 'ok') L.ok++;
  else { L.q.push(L.q[L.i]); if (wrong()) return; }
  lesson();
}
function step() {
  L.i++; Object.assign(L, { st: 'ask', sel: null, put: [], hit: [], tap: null, near: false, miss: null, slip: false });
  if (L.i >= L.q.length) finish('end'); else lesson();
}
function finish(st) {
  L.st = st; L.quit = false;
  const now = Date.now(), id = L.id;
  if (st === 'end') {
    L.fail = id < 0 && L.bad > 3;
    L.gain = L.fail ? 0 : id < 0 ? 30 : (id % NL === 9 ? 20 : 10) + (L.bad ? 0 : 5);
    if (!L.fail) {
      if (id < 0) P.skip = Math.max(P.skip, -id);
      else P.done[id] = Math.max(P.done[id] || 0, L.bad === 0 ? 3 : L.bad < 3 ? 2 : 1);
      P.xp += L.gain; P.days[day(now)] = (P.days[day(now)] || 0) + L.gain;
    }
  } else L.gain = 0;
  P.log = [...P.log, { at: now, id, ok: st === 'end' && !L.fail, bad: L.bad, xp: L.gain }].slice(-200);
  saveP(); lesson();
}
function guide(id) {
  const u = unit(id);
  $('guide').innerHTML = `<form method="dialog" class="c${at(id).s}"><header><h2>${esc(u.t)}</h2><button aria-label="닫기">${ico('x')}</button></header><p class="tipbox">${esc(u.d)}</p><h3>이 단원의 말</h3><dl>${u.w.map(w => `<div><dt>${esc(w[0])}</dt><dd>${esc(w[1])}</dd></div>`).join('')}</dl><h3>이 단원의 문장</h3>${u.s.map(s => `<p class="gs">${esc(s[0])}<small>${esc(s[1])}</small></p>`).join('')}</form>`;
  $('guide').showModal(); $('guide').scrollTop = 0;
}

/* 조작 */
$('learn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.sec) { sec = +s.sec; drawPath(); $('main').scrollTop = 0; }
  else if (s.guide) guide(+s.guide);
  else if (s.jump) begin(-s.jump);
  else if (s.lesson && b.getAttribute('aria-disabled') !== 'true') begin(+s.lesson);
});
$('lesson').addEventListener('input', e => { if (e.target.id === 'answer') { L.sel = e.target.value; $('lesson').querySelector('[data-l=go]').disabled = !L.sel.trim(); } });
$('lesson').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !L) return; const s = b.dataset, q = L.q[L.i];
  if (s.say) return speak(s.say);
  if (s.l === 'go') return L.st === 'ask' ? check() : step();
  if (s.l === 'ask') { L.quit = true; return lesson(); }
  if (s.l === 'stay') { L.quit = false; return lesson(); }
  if (s.l === 'quit') { L = null; lesson(); return route(); }
  if (s.look) { L = null; lesson(); location.hash = 'dict'; go('dict'); return show(s.look); }
  if (s.opt) { L.sel = +s.opt; return lesson(); }
  if (s.on) { L.put.push(+s.on); L.near = false; return lesson(); }
  if (s.off) { L.put.splice(L.put.indexOf(+s.off), 1); L.near = false; return lesson(); }
  if (s.pair) {
    const id = s.pair; L.miss = null;
    if (!L.tap || L.tap[0] === id[0]) { L.tap = L.tap === id ? null : id; return lesson(); }
    if (L.tap.slice(1) === id.slice(1)) { L.hit.push(+id.slice(1)); L.tap = null; if (L.hit.length === q.p.length) { L.st = 'ok'; return settle(); } return lesson(); }
    L.miss = [L.tap, id]; L.tap = null; if (!wrong()) lesson();
  }
});
addEventListener('keydown', e => {
  if (!L || e.isComposing || $('guide').open) return;
  if (e.key === 'Enter' && !L.quit && !e.target.closest('button:not([data-l=go]):not([data-opt])')) { const b = $('lesson').querySelector('footer .big'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  else if (/^[1-4]$/.test(e.key) && L.st === 'ask' && L.q[L.i].k === 'pick') $('lesson').querySelector(`[data-opt="${e.key - 1}"]`)?.click();
  else if (e.key === 'Escape' && (L.st === 'ask' || L.st === 'ok' || L.st === 'no')) { L.quit = !L.quit; lesson(); }
});
