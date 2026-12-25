/* 홈과 화면 전환 */
let view = 'home';
function home() {
  const id = nextId(), n = Object.keys(P.done).length, { n: pt, wait } = points(), today = new Date();
  const week = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() - 6 + i); return { d: '일월화수목금토'[d.getDay()], x: P.days[day(d)] || 0 }; });
  const max = Math.max(20, ...week.map(x => x.x));
  const recs = [...P.log.map(x => ({ at: x.at, h: `<button data-goto="${x.id}">${ico(x.id < 0 ? 'exam' : KIND[x.id % NL][1])}<span><b>${esc(nameOf(x.id))}</b><small>${x.ok ? `경험치 ${x.xp}, ${x.bad ? `${x.bad}번 틀림` : '모두 맞음'}` : x.id < 0 && x.bad < MAX ? '통과하지 못함' : '포인트가 떨어져 멈춤'}</small></span>` })),
    ...[...saved].map(([k, v]) => { const { w, i } = unkey(k), m = made.get(k) || mine.get(w); return { at: v.at, h: `<button data-word="${esc(w)}" data-i="${i}">${ico('dict')}<span><b>${esc(w)}</b><small>${esc(m?.en || '사전에서 찾아봄')}</small></span>` }; })].sort((a, b) => b.at - a.at).slice(0, 20);
  const stars = [...saved].filter(([, v]) => v.star);
  $('home').innerHTML = `<div class="hero c${id < 0 ? 0 : at(id).s}"><div class="hey"><h2 class="bubble">HI IM LEO</h2>${leo(pt ? n ? 'joy' : 'hi' : 'sad')}</div><div><p>${id < 0 ? '모든 레슨을 마쳤어요' : `섹션 ${at(id).s + 1}, 단원 ${at(id).u + 1}`}</p><h3>${id < 0 ? '정말 대단해요!' : esc(nameOf(id))}</h3>${pt ? `<button class="big" id="cont">${n ? '이어서 배우기' : '배우기 시작'}</button>` : `<p>다음 포인트까지 <b class="waits">${clock(wait)}</b></p>`}</div></div>
  <div class="cols"><section><h2>최근 기록</h2>${recs.length ? `<ul class="recs">${recs.map(r => `<li>${r.h}<time>${ago(r.at)}</time></button></li>`).join('')}</ul>` : '<p class="empty">아직 기록이 없어요. 레슨을 마치거나 사전에서 낱말을 찾으면 여기에 모입니다.</p>'}</section>
  <div><section><h2>이번 주 경험치</h2><div class="week">${week.map(x => `<div><b>${x.x || ''}</b><i style="height:${Math.round(84 * x.x / max) + 4}px" class="${x.x ? 'on' : ''}"></i><span>${x.d}</span></div>`).join('')}</div></section>
  <section><h2>배움 진도</h2><p class="prog"><b>${n}</b>/750 레슨</p>${C.map((s, i) => { const m = Object.keys(P.done).filter(k => at(+k).s === i).length; return `<div class="sp c${i}"><span>${esc(s.t)}</span><div class="bar"><i style="width:${100 * m / SECN}%"></i></div><small>${m}/150</small></div>`; }).join('')}</section>
  <section><h2>저장한 말</h2>${stars.length ? `<div class="toks">${stars.map(([k]) => { const { w, i } = unkey(k); return `<button class="tok" data-word="${esc(w)}" data-i="${i}">${esc(w)}</button>`; }).join('')}</div>` : '<p class="empty">사전 카드에서 저장을 누르면 여기에 모입니다.</p>'}</section></div></div>`;
}
function go(v) {
  view = v;
  document.body.dataset.view = v;
  for (const x of ['home', 'learn', 'dict']) $(x).hidden = x !== v;
  document.querySelectorAll('nav a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + v ? 'page' : 'false'));
  if (v === 'home') home(); if (v === 'learn') { drawPath(); } if (v === 'dict') chrome();
  topbar();
}
const route = () => { const h = location.hash.slice(1); go(['home', 'learn', 'dict'].includes(h) ? h : 'home'); };
const toNext = () => { if (view === 'learn') document.querySelector('.tip')?.scrollIntoView({ block: 'center' }); };
$('home').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cont') { const id = nextId(); if (id >= 0) { sec = at(id).s; begin(id); } }
  else if (b.dataset.word) { location.hash = 'dict'; go('dict'); show(b.dataset.word, +b.dataset.i); }
  else if (b.dataset.goto) { const id = +b.dataset.goto; sec = id < 0 ? -id : at(id).s; location.hash = 'learn'; }
});
addEventListener('hashchange', () => { if (!L) { route(); $('main').scrollTop = 0; toNext(); } });
document.querySelector('nav').addEventListener('click', e => { if (e.target.closest('a')?.hash === '#learn') { const n = nextId(); if (n >= 0 && view !== 'learn') sec = at(n).s; } });
setInterval(() => {
  topbar(); const { n, wait } = points();
  document.querySelectorAll('.waits,#wait').forEach(x => x.textContent = clock(wait));
  if (n && ((L?.st === 'out' && $('wait')) || (!L && view === 'home' && document.querySelector('.waits')))) L ? lesson() : home();
}, 1000);

const start = async d => {
  try {
    const [c, w] = await Promise.all([get('course.json', 'json'), get('words.json', 'json')]);
    C = c; w.forEach(v => mine.set(v.w, v));
  } catch { $('home').innerHTML = '<p class="empty">자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.</p>'; return; }
  const n = nextId(); sec = d?.sec ?? (n < 0 ? 0 : at(n).s);
  if (d?.q) $('wordInput').value = d.q;
  route(); placeholder(); toNext();
  if (d?.w) show(d.w, d.i, true); else if (d?.q) search();
  if (d?.L) { L = d.L; lesson(); }
  await dbReady;
  if (!L) route(); else topbar();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ sec, L, q: $('wordInput').value, w: cur?.w, i: cur?.i }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
