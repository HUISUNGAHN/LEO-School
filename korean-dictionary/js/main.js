/* 홈과 화면 전환, 기본어와 코스 고르기, 기다리기 */
const VIEWS = ['home', 'learn', 'play', 'dict'];
let view = 'home';
const goalOf = () => P.goal || 50;   // 하루 목표 XP
const badge = id => `<i class="badge" aria-hidden="true">${LANG[id][2]}</i>`;
const baseSwitch = () => `<div class="base" role="group" aria-label="${t('기본어', 'I speak')}"><span>${t('기본어', 'I speak')}</span>${[['ko', '한국어'], ['en', 'English']].map(([b, n]) => `<button data-base="${b}" aria-pressed="${(P.base || 'ko') === b}">${n}</button>`).join('')}</div>`;
/* 코스 스무 개를 다섯 칸씩 네 줄로 놓는다. 맨 윗줄이 특별 코스이다. */
const courseTiles = ids => `<div class="courses">${ids.map(id => { const m = doneOf(id); return `<button data-course="${id}" aria-pressed="${C?.id === id}">${badge(id)}<b>${esc(nameOfCourse(id))}</b>${m ? `<small>${t(`${m}레슨 마침`, `${m} lesson${m > 1 ? 's' : ''} done`)}</small>` : ''}</button>`; }).join('')}</div>`;
const courseGrid = () => `<section class="special"><h2>${t('특별 코스', 'Special courses')}</h2>${courseTiles(SUBJECT)}</section><section><h2>${t('언어 코스', 'Languages')}</h2>${courseTiles(LISTS[P.base || 'ko'].filter(id => !SUBJECT.includes(id)))}</section>`;

function logRow(x) {
  if (x.game) return { at: x.at, h: `<button data-game="${x.game}">${ico('play')}<span><b>${t(`${LANG[x.game][0]} 대결`, `${LANG[x.game][1]} match`)}</b><small>${{ me: t('이김', 'Won'), ai: t('짐', 'Lost'), draw: t('비김', 'Draw') }[x.who]}, ${LEVELS()[x.level]}</small></span>` };
  const id = x.c, name = x.n || (x.id < 0 ? t('건너뛰기 시험', 'Jump-ahead test') : t(`레슨 ${x.id + 1}`, `Lesson ${x.id + 1}`));
  return { at: x.at, h: `<button data-goto="${x.v === 2 ? x.id : -1}" data-in="${id}">${badge(id)}<span><b>${esc(name)}</b><small>${esc(nameOfCourse(id))}, ${x.ok ? `${x.xp} XP, ${x.bad ? t(`${x.bad}번 틀림`, `${x.bad} wrong`) : t('모두 맞음', 'all correct')}` : x.id < 0 && x.bad < MAX ? t('통과하지 못함', 'not passed') : t('포인트가 떨어져 멈춤', 'ran out of points')}</small></span>` };
}
function home() {
  const id = nextId(), done = doneList(), n = done.length, { n: pt, wait } = points(), today = new Date();
  const week = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() - 6 + i); return { d: t('일월화수목금토', 'SMTWTFS')[d.getDay()], x: P.days[day(d)] || 0 }; });
  const max = Math.max(20, ...week.map(x => x.x)), per = NS * NL;
  const recs = [...P.log.filter(x => x.game || LISTS[P.base || 'ko'].includes(x.c || 'ko')).map(logRow), ...(EN() ? [] : [...saved]).map(([k, v]) => { const { w, i } = unkey(k), m = made.get(k) || mine.get(w); return { at: v.at, h: `<button data-word="${esc(w)}" data-i="${i}">${ico('dict')}<span><b>${esc(w)}</b><small>${esc(m?.en || '사전에서 찾아봄')}</small></span>` }; })].sort((a, b) => b.at - a.at).slice(0, 12);
  const stars = [...saved].filter(([, v]) => v.star);
  $('home').innerHTML = `<div class="home-top">${baseSwitch()}<button class="ghost" data-bell="box">${ico('bell')}${t('알림', 'Reminders')}</button></div><div class="hero c${id < 0 ? 0 : at(id).s}"><div class="hey"><h2 class="bubble">${t('안녕하세요, 리오예요!', 'HI IM LEO')}</h2>${leo(pt ? n ? 'joy' : 'hi' : 'sad')}</div><div><p>${esc(nameOfCourse(C.id))}${id < 0 ? '' : `<br>${esc(levelName(id))}`}</p><h3>${id < 0 ? t('모든 레슨을 마쳤어요. 정말 대단해요!', 'You finished every lesson. Amazing!') : esc(nameOf(id))}</h3>${pt ? id < 0 ? '' : `<button class="big" id="cont">${n ? t('이어서 배우기', 'Continue') : t('배우기 시작', 'Start learning')}</button>` : `<p>${t('다음 포인트까지', 'Next point in')} <b class="waits">${clock(wait)}</b></p><button class="big" data-rest>${t('기다리고 채우기', 'Wait to refill')}</button>`}</div></div>
  ${courseGrid()}
  <div class="cols"><section><h2>${t('최근 기록', 'Recent activity')}</h2>${recs.length ? `<ul class="recs">${recs.map(r => `<li>${r.h}<time>${ago(r.at)}</time></button></li>`).join('')}</ul>` : `<p class="empty">${t('아직 기록이 없어요. 레슨을 마치거나 대결을 하면 여기에 모입니다.', 'Nothing yet. Finish a lesson or play a match and it will appear here.')}</p>`}</section>
  <div><section><h2>${t('이번 주 XP', 'XP this week')}</h2><div class="week">${week.map(x => `<div><b>${x.x || ''}</b><i style="height:${Math.round(84 * x.x / max) + 4}px" class="${x.x ? 'on' : ''}"></i><span>${x.d}</span></div>`).join('')}</div></section>
  <section><h2>${t('배움 진도', 'Progress')}</h2><p class="prog"><b>${n}</b>/${TOTAL.toLocaleString()} ${t('레슨', 'lessons')}</p>${C.units.map((s, i) => { const m = done.filter(k => at(k).s === i).length; return `<div class="sp c${i}"><span>${i + 1}. ${esc(s.t)}</span><div class="bar"><i style="width:${100 * m / per}%"></i></div><small>${m}/${per}</small></div>`; }).join('')}</section>
  ${EN() ? '' : `<section><h2>저장한 말</h2>${stars.length ? `<div class="toks">${stars.map(([k]) => { const { w, i } = unkey(k); return `<button class="tok" data-word="${esc(w)}" data-i="${i}">${esc(w)}</button>`; }).join('')}</div>` : '<p class="empty">사전 카드에서 저장을 누르면 여기에 모입니다.</p>'}</section>`}</div></div>`;
}

/* 넓은 화면의 오른쪽 칸 */
function rail() {
  const x = P.days[day(Date.now())] || 0, goal = goalOf(), { n, wait } = points();
  $('rail').innerHTML = `<div class="stats">${statsHtml()}</div><section class="box"><h2>${t('오늘의 목표', 'Daily goal')}</h2><p>${t(`XP ${goal} 얻기`, `Earn ${goal} XP`)}</p><div class="goal">${ico('xp')}<div class="bar"><i style="width:${Math.min(100, 100 * x / goal)}%"></i></div><b>${Math.min(x, goal)}/${goal}</b></div><div class="aims" role="group" aria-label="${t('하루 목표 고르기', 'Choose a daily goal')}">${[10, 30, 50, 100].map(g => `<button data-aim="${g}" aria-pressed="${g === goal}">${g}</button>`).join('')}</div></section>
  <section class="box"><h2>${t('포인트', 'Points')} ${n}/${MAX}</h2><div class="pips">${[...Array(MAX)].map((_, i) => `<i class="${i < n ? 'on' : ''}">${ico('pt')}</i>`).join('')}</div><p>${n < MAX ? `${t('다음 포인트까지', 'Next point in')} <b class="waits">${clock(wait)}</b>` : t('가득 차 있어요.', 'Your points are full.')}<br>${t('레슨을 마칠 때마다 10XP와 1포인트를 받아요.', 'Every lesson earns 10 XP and 1 point.')}</p><button class="ghost" data-rest ${n < MAX ? '' : 'disabled'}>${ico('clock')}${t('기다리고 가득 채우기', 'Wait to refill')}</button></section>
  <section class="box"><h2>${t('공부 알림', 'Reminders')}</h2><p>${bell.on ? t(`매일 ${bell.time}에 리오가 알려 줘요.`, `LEO reminds you every day at ${bell.time}.`) : t('리오가 공부할 시간을 알려 줄 수 있어요.', 'LEO can remind you to practise.')}</p><button class="ghost" data-bell="box">${ico('bell')}${t('알림 정하기', 'Set reminders')}</button></section>
  <section class="box"><h2>${t('AI와 대결', 'Play the AI')}</h2><div class="trio">${GAMES.map(g => `<button data-game="${g}">${badge(g)}<b>${esc(nameOfCourse(g))}</b></button>`).join('')}</div></section>`;
}
const NAV = () => [t('홈', 'Home'), t('배움', 'Learn'), t('대결', 'Play'), t('사전', 'Dictionary')];
function go(v) {
  view = v; document.body.dataset.view = v; document.documentElement.lang = P.base || 'ko'; document.querySelector('nav h1').textContent = SITE();
  for (const x of VIEWS) $(x).hidden = x !== v;
  document.querySelectorAll('nav a').forEach((a, i) => { a.innerHTML = ico(VIEWS[i]) + `<span>${NAV()[i]}</span>`; a.setAttribute('aria-current', a.hash === '#' + v ? 'page' : 'false'); });
  if (v === 'home') home(); if (v === 'learn') drawPath(); if (v === 'play') drawPlay(); if (v === 'dict') chrome();
  rail(); topbar();
}
const route = () => { const h = location.hash.slice(1); go(VIEWS.includes(h) ? h : 'home'); };
const toNext = () => { if (view === 'learn') document.querySelector('.tip')?.scrollIntoView({ block: 'center' }); };

/* 코스와 기본어 */
function chooser() {
  $('pick').innerHTML = `<form method="dialog"><header><h2>${t('무엇을 배울까요?', 'What would you like to learn?')}</h2><button aria-label="${t('닫기', 'Close')}">${ico('x')}</button></header>${baseSwitch()}${courseGrid()}</form>`;
  if (!$('pick').open) $('pick').showModal();
}
async function change(id, base) {
  const old = [P.base, C?.id];
  if (base) { P.base = base; id = P.cur[base] || LISTS[base][0]; }
  try { await openCourse(id); } catch { P.base = old[0]; alertBox(t('코스를 불러오지 못했어요', 'Could not load this course'), t('인터넷 연결을 확인하고 다시 눌러 주세요.', 'Check your connection and try again.')); return false; }
  saveP(); route(); return true;
}
function alertBox(h, p) { $('rest').innerHTML = `<form method="dialog" class="notice">${leo('sad')}<h2>${esc(h)}</h2><p>${esc(p)}</p><button class="big">${t('확인', 'OK')}</button></form>`; if (!$('rest').open) $('rest').showModal(); }

/* 기다리기: 리오와 15초를 함께 기다리면 포인트가 가득 찬다. 화면을 가리면 시간이 멈춘다. */
const WAIT_S = 15; let restTimer = 0;
function showRest() {
  const box = $('rest'); clearInterval(restTimer);
  if (points().n >= MAX) { box.innerHTML = `<form method="dialog" class="notice">${leo('joy')}<h2>${t('포인트가 가득 차 있어요', 'Your points are full')}</h2><p>${t('포인트를 쓴 다음에 기다리면 7개까지 다시 채울 수 있어요.', 'After you use some, wait here to refill them to 7.')}</p><button class="big">${t('확인', 'OK')}</button></form>`; if (!box.open) box.showModal(); return; }
  let left = WAIT_S;
  box.innerHTML = `<div class="notice rest">${leo('hi')}<h2>${t('리오와 함께 기다려요', 'Wait with LEO')}</h2><p>${t(`${WAIT_S}초만 쉬면 포인트가 가득 차요.`, `Rest for ${WAIT_S} seconds to refill your points.`)}</p><b class="count" role="timer">${left}</b><div class="bar"><i style="width:0"></i></div><div class="acts"><button class="ghost" data-rest-x>${t('그만 기다리기', 'Stop waiting')}</button><button class="big" data-rest-ok disabled>${t('포인트 받기', 'Get my points')}</button></div></div>`;
  if (!box.open) box.showModal();
  restTimer = setInterval(() => {
    if (document.hidden) return; left--;
    box.querySelector('.count').textContent = left; box.querySelector('.bar i').style.width = `${100 * (WAIT_S - left) / WAIT_S}%`;
    if (left > 0) return; clearInterval(restTimer);
    box.querySelector('h2').textContent = t('다 기다렸어요!', 'All done!'); box.querySelector('[data-rest-ok]').disabled = false;
  }, 1000);
}
$('rest').addEventListener('close', () => clearInterval(restTimer));
$('rest').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('restX' in b.dataset) $('rest').close();
  if ('restOk' in b.dataset) { P.pts = { n: MAX, at: Date.now() }; saveP(); $('rest').close(); if (L?.st === 'out') { const id = L.id; L = null; begin(id); } else if (!L) route(); else topbar(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('rest' in d) showRest();
  else if (d.aim) { P.goal = +d.aim; saveP(); rail(); }
  else if ('courses' in d) chooser();
  else if (d.base) { if (d.base !== (P.base || 'ko')) change(0, d.base).then(() => { if ($('pick').open) chooser(); }); e.preventDefault(); }
  else if (d.course) { e.preventDefault(); $('pick').close(); change(d.course).then(() => { location.hash = 'learn'; $('main').scrollTop = 0; toNext(); }); }
  else if (d.game) { if (!G || G.g !== d.game) { turnNo++; G = null; startGame(d.game); } location.hash = 'play'; go('play'); }
});
$('home').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cont') { const id = nextId(); if (id >= 0) { sec = at(id).s; begin(id); } }
  else if (b.dataset.word) { location.hash = 'dict'; go('dict'); show(b.dataset.word, +b.dataset.i); }
  else if (b.dataset.goto) { const id = +b.dataset.goto; change(b.dataset.in).then(() => { if (id >= 0 && id < TOTAL) sec = at(id).s; location.hash = 'learn'; }); }
});
addEventListener('hashchange', () => { if (!L) { route(); $('main').scrollTop = 0; toNext(); } });
document.querySelector('nav').addEventListener('click', e => { if (e.target.closest('a')?.hash === '#learn' && C) { const n = nextId(); if (n >= 0 && view !== 'learn') sec = at(n).s; } });
setInterval(() => {
  if (!C) return;
  const { n, wait } = points(), was = $('rail').dataset.n;
  if (was !== String(n)) { $('rail').dataset.n = n; rail(); }
  topbar(); document.querySelectorAll('.waits,#wait').forEach(x => x.textContent = clock(wait));
  if (n && ((L?.st === 'out' && $('wait')) || (!L && view === 'home' && document.querySelector('.hero .waits')))) L ? lesson() : home();
}, 1000);

const start = async d => {
  const open_ = async () => { P.base ||= 'ko'; const list = LISTS[P.base], id = P.cur[P.base]; await openCourse(list.includes(id) ? id : list[0]); };
  try { const [w] = await Promise.all([get('words.json', 'json'), open_()]); w.forEach(v => mine.set(v.w, v)); }
  catch { $('home').innerHTML = '<p class="empty">자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.</p>'; return; }
  sec = d?.sec ?? sec;
  if (d?.q) $('wordInput').value = d.q;
  route(); placeholder(); toNext();
  if (d?.w) show(d.w, d.i, true); else if (d?.q) search();
  if (d?.L) { L = d.L; lesson(); }
  await dbReady;
  if (L) return topbar();
  try { await open_(); } catch { /* 지금 코스를 그대로 쓴다 */ }   // 다른 기기에서 고른 기본어와 코스를 따른다
  route();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ sec, L, q: $('wordInput').value, w: cur?.w, i: cur?.i }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
