/* 홈과 화면 전환, 기본어와 코스 고르기, 기다리기 */
const VIEWS = ['home', 'learn', 'play', 'board', 'dict', 'me'], VICON = ['home', 'learn', 'play', 'rank', 'dict', 'user'];
let view = 'home';
const badge = id => `<i class="badge" aria-hidden="true">${LANG[id][2]}</i>`;
const baseSwitch = () => `<div class="base" role="group" aria-label="${t('기본어', 'I speak')}"><span>${t('기본어', 'I speak')}</span>${[['ko', '한국어'], ['en', 'English']].map(([b, n]) => `<button data-base="${b}" aria-pressed="${(P.base || 'ko') === b}">${n}</button>`).join('')}</div>`;
/* 맨 윗줄은 특별 코스, 아래는 언어 코스. 언어는 기초와 심화를 바꾸어 가며 고른다. attr는 칸마다 붙일 속성을 만든다. */
let tier = '';
const aCourse = id => `data-course="${id}" aria-pressed="${C?.id === id}"`;
const courseTiles = (ids, attr) => `<div class="courses">${ids.map(id => { const m = doneOf(id); return `<button type="button" ${attr(id)}>${badge(id)}<b>${esc(nameOfCourse(id))}</b>${m ? `<small>${t(`${m}레슨 마침`, `${m} lesson${m > 1 ? 's' : ''} done`)}</small>` : ''}</button>`; }).join('')}</div>`;
const courseGrid = (attr = aCourse) => `<section class="special"><h2>${t('특별 코스', 'Special courses')}</h2>${courseTiles(SUBJECT, attr)}</section><section><div class="tiers"><h2>${t('언어 코스', 'Languages')}</h2><div role="group" aria-label="${t('수준', 'Level')}">${[['', t('기초', 'Basic')], ['-x', t('심화', 'Advanced')]].map(([k, n]) => `<button type="button" data-tier="${k}" aria-pressed="${tier === k}">${n}</button>`).join('')}</div></div>${courseTiles(LISTS[P.base || 'ko'].filter(id => tier ? hasX(id) : !SUBJECT.includes(id)).map(id => id + tier), attr)}</section>`;
const canPlay = () => !!C && GAMES.includes(C.id);   // 대결이 있는 코스에서만 대결이 보인다

function logRow(x) {
  if (x.game) return { at: x.at, h: `<button data-game="${x.game}">${ico('play')}<span><b>${t(`${LANG[x.game][0]} 대결`, `${LANG[x.game][1]} match`)}</b><small>${{ me: t('이김', 'Won'), ai: t('짐', 'Lost'), draw: t('비김', 'Draw') }[x.who]}, ${LEVELS()[x.level]}</small></span>` };
  const id = x.c, name = x.n || (x.id < 0 ? t('건너뛰기 시험', 'Jump-ahead test') : t(`레슨 ${x.id + 1}`, `Lesson ${x.id + 1}`));
  return { at: x.at, h: `<button data-goto="${x.v === 2 ? x.id : -1}" data-in="${id}">${badge(id)}<span><b>${esc(name)}</b><small>${esc(nameOfCourse(id))}, ${x.ok ? `${x.xp} XP, ${x.bad ? t(`${x.bad}번 틀림`, `${x.bad} wrong`) : t('모두 맞음', 'all correct')}` : x.id < 0 && x.bad < MAX ? t('통과하지 못함', 'not passed') : t('포인트가 떨어져 멈춤', 'ran out of points')}</small></span>` };
}
function home() {
  const id = nextId(), done = doneList(), n = done.length, { n: pt, wait } = points(), today = new Date();
  const week = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() - 6 + i); return { d: t('일월화수목금토', 'SMTWTFS')[d.getDay()], x: P.days[day(d)] || 0 }; });
  const max = Math.max(20, ...week.map(x => x.x)), per = NS * NL;
  const recs = P.log.filter(x => x.game ? canPlay() : inList(x.c)).map(logRow).sort((a, b) => b.at - a.at).slice(0, 12);
  $('home').innerHTML = `<div class="home-top">${baseSwitch()}<button class="ghost" data-set="bell">${ico('gear')}${t('설정', 'Settings')}</button></div><div class="hero c${id < 0 ? 0 : at(id).s}"><div class="hey"><h2 class="bubble">${t('안녕하세요, 리오예요!', 'HI IM LEO')}</h2>${leo(pt ? n ? 'joy' : 'hi' : 'sad')}</div><div><p>${esc(nameOfCourse(C.id))}${id < 0 ? '' : `<br>${esc(levelName(id))}`}</p><h3>${id < 0 ? t('모든 레슨을 마쳤어요. 정말 대단해요!', 'You finished every lesson. Amazing!') : esc(nameOf(id))}</h3>${pt ? id < 0 ? '' : `<button class="big" id="cont">${n ? t('이어서 배우기', 'Continue') : t('배우기 시작', 'Start learning')}</button>` : `<p>${t('다음 포인트까지', 'Next point in')} <b class="waits">${clock(wait)}</b></p><button class="big" data-rest>${t('포인트 채우기', 'Get points')}</button>`}</div></div>
  ${courseGrid()}
  <div class="cols"><section><h2>${t('최근 기록', 'Recent activity')}</h2>${recs.length ? `<ul class="recs">${recs.map(r => `<li>${r.h}<time>${ago(r.at)}</time></button></li>`).join('')}</ul>` : `<p class="empty">${t('아직 기록이 없어요. 레슨을 마치거나 대결을 하면 여기에 모입니다.', 'Nothing yet. Finish a lesson or play a match and it will appear here.')}</p>`}</section>
  <div><section><h2>${t('이번 주 XP', 'XP this week')}</h2><div class="week">${week.map(x => `<div><b>${x.x || ''}</b><i style="height:${Math.round(84 * x.x / max) + 4}px" class="${x.x ? 'on' : ''}"></i><span>${x.d}</span></div>`).join('')}</div></section>
  <section><h2>${t('배움 진도', 'Progress')}</h2><p class="prog"><b>${n}</b>/${TOTAL.toLocaleString()} ${t('레슨', 'lessons')}</p>${C.units.map((s, i) => { const m = done.filter(k => at(k).s === i).length; return `<div class="sp c${i}"><span>${i + 1}. ${esc(s.t)}</span><div class="bar"><i style="width:${100 * m / per}%"></i></div><small>${m}/${per}</small></div>`; }).join('')}</section></div></div>`;
}

/* 넓은 화면의 오른쪽 칸 */
function rail() {
  const x = P.days[day(Date.now())] || 0, goal = goalOf(), { n, wait } = points(), lg = myLeague();
  $('rail').innerHTML = `<div class="stats">${statsHtml()}</div><section class="box"><h2>${t('오늘의 목표', 'Daily goal')}</h2><p>${t(`XP ${goal} 얻기`, `Earn ${goal} XP`)}</p><div class="goal">${ico('xp')}<div class="bar"><i style="width:${Math.min(100, 100 * x / goal)}%"></i></div><b>${Math.min(x, goal)}/${goal}</b></div><div class="aims" role="group" aria-label="${t('하루 목표 고르기', 'Choose a daily goal')}">${[10, 30, 50, 100].map(g => `<button data-aim="${g}" aria-pressed="${g === goal}">${g}</button>`).join('')}</div></section>
  <section class="box"><h2>${t('포인트', 'Points')} ${n}/${MAX}</h2><div class="pips">${[...Array(MAX)].map((_, i) => `<i class="${i < n ? 'on' : ''}">${ico('pt')}</i>`).join('')}</div><p>${n < MAX ? `${t('다음 포인트까지', 'Next point in')} <b class="waits">${clock(wait)}</b>` : t('가득 차 있어요.', 'Your points are full.')}<br>${t(`레슨 하나에 1포인트를 써요. ${RUN}문제를 이어서 맞히면 1포인트를 받아요. 지금 ${P.run || 0}문제째예요.`, `Each lesson uses 1 point. Get ${RUN} right in a row to earn one. You are at ${P.run || 0}.`)}</p><button class="ghost" data-rest ${n < MAX ? '' : 'disabled'}>${ico('pt')}${t('포인트 채우기', 'Get points')}</button></section>
  <section class="box"><h2>${t('리더보드', 'Leaderboard')}</h2>${LIVE ? `<div class="mylg">${league(lg.i)}<p>${lg.no ? t(`${leagueName(lg.i)} 리그 ${lg.no}등`, `${leagueName(lg.i)} League, No. ${lg.no}`) : t(`${leagueName(lg.i)} 리그`, `${leagueName(lg.i)} League`)}<br>${lg.no ? `${boardXp().toLocaleString()} XP` : unsettled() ? t('지난주 순위를 셈하는 중', 'Working out last week') : t(`레슨 ${Math.min(lg.n, NEED)}/${NEED}개를 마쳤어요`, `${Math.min(lg.n, NEED)}/${NEED} lessons to join`)}</p></div><a class="ghost" href="#board">${ico('rank')}${t('순위 보기', 'See the ranking')}</a>` : `<p>${t('다른 사람과 겨루는 리더보드는 웹사이트에서 해요. 배운 기록은 서로 이어지지 않아요.', 'Leaderboards run on the website. Progress is not shared between the two.')}</p><a class="ghost" href="${SITE_URL}" target="_blank" rel="noopener">${ico('rank')}${t('웹사이트 열기', 'Open the website')}</a>`}</section>
  ${canPlay() ? `<section class="box"><h2>${t('AI와 대결', 'Play the AI')}</h2><div class="trio">${GAMES.map(g => `<button data-game="${g}">${badge(g)}<b>${esc(nameOfCourse(g))}</b></button>`).join('')}</div></section>` : ''}`;
}
const NAV = () => [t('홈', 'Home'), t('배움', 'Learn'), t('대결', 'Play'), t('리더보드', 'Ranking'), t('사전', 'Dictionary'), t('프로필', 'Profile')];
function go(v) {
  const off = x => x === 'play' && !canPlay() || x === 'board' && !LIVE; if (off(v)) v = 'home';
  view = v; document.body.style.setProperty('--n', VIEWS.filter(x => !off(x)).length); document.body.dataset.view = v; document.documentElement.lang = P.base || 'ko'; document.querySelector('nav h1').textContent = SITE();
  for (const x of VIEWS) $(x).hidden = x !== v;
  document.querySelectorAll('nav a').forEach((a, i) => { a.hidden = off(VIEWS[i]); a.innerHTML = ico(VICON[i]) + `<span>${NAV()[i]}</span>`; a.setAttribute('aria-current', a.hash === '#' + v ? 'page' : 'false'); });
  if (v === 'home') home(); if (v === 'learn') drawPath(); if (v === 'play') drawPlay(); if (v === 'dict') openDict(); if (v === 'board') drawBoard(); if (v === 'me' && me?.h) drawMe();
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
  if (base) { P.base = base; id = inList(P.cur[base]) ? P.cur[base] : LISTS[base][0]; }
  try { await openCourse(id); } catch { P.base = old[0]; alertBox(t('코스를 불러오지 못했어요', 'Could not load this course'), t('인터넷 연결을 확인하고 다시 눌러 주세요.', 'Check your connection and try again.')); return false; }
  tier = C.id === stem(C.id) ? '' : '-x'; dlang = ''; saveP(); if (locked()) go('home'); else route(); return true;
}
function alertBox(h, p) { $('rest').innerHTML = `<form method="dialog" class="notice">${leo('sad')}<h2>${esc(h)}</h2><p>${esc(p)}</p><button class="big">${t('확인', 'OK')}</button></form>`; if (!$('rest').open) $('rest').showModal(); }

/* 포인트 채우기. 리오와 15초를 함께 기다리면 가득 차고(2시간에 한 번), XP를 포인트로 바꿀 수도 있다. 레슨을 풀다가 떨어졌을 때는 코인도 바꿀 수 있다. 화면을 가리면 시간이 멈춘다. */
const WAIT_S = 15, WAIT_GAP = 2 * HOUR; let restTimer = 0;
const restLeft = () => Math.max(0, Math.min(WAIT_GAP, (P.rest || 0) + WAIT_GAP - Date.now()));
const hm = ms => { const m = Math.ceil(ms / 6e4); return t(`${m >= 60 ? `${Math.floor(m / 60)}시간 ` : ''}${m % 60 || m < 60 ? `${m % 60}분` : ''}`.trim(), `${Math.floor(m / 60)} h ${m % 60} min`); };
function showRest() {
  const box = $('rest'), { n } = points(), gap = restLeft(), xp = boardXp(); clearInterval(restTimer);
  box.innerHTML = `<div class="notice">${leo(n >= MAX ? 'joy' : 'hi')}<h2>${n >= MAX ? t('포인트가 가득 차 있어요', 'Your points are full') : t(`포인트 ${n}/${MAX}`, `Points ${n}/${MAX}`)}</h2><p>${t('레슨 하나에 1포인트를 써요. 포인트는 한 시간에 하나씩 저절로 차요.', 'Each lesson uses 1 point. One point comes back every hour.')}</p>
  <div class="ways"><button class="choice" data-wait ${n >= MAX || gap ? 'disabled' : ''}>${ico('clock')}<span><b>${t(`리오와 ${WAIT_S}초 기다리기`, `Wait ${WAIT_S} seconds with LEO`)}</b><small>${gap ? t(`${hm(gap)} 뒤에 다시 할 수 있어요`, `Ready again in ${hm(gap)}`) : t('가득 채워요. 2시간에 한 번 할 수 있어요', 'Fills them all. Once every 2 hours')}</small></span></button>
  <button class="choice" data-swap ${n >= MAX || xp < SWAP ? 'disabled' : ''}>${ico('swap')}<span><b>${t(`${SWAP} XP를 1포인트로 바꾸기`, `Swap ${SWAP} XP for 1 point`)}</b><small>${t(`이번 주에 번 XP ${xp}${LIVE ? '. 바꾼 XP는 리더보드에서 빠져요' : ''}`, `You have ${xp} XP this week${LIVE ? '. Swapped XP leaves the leaderboard' : ''}`)}</small></span></button>
  ${midOut() ? `<button class="choice" data-swap-coins ${coinsLeft() < COINS ? 'disabled' : ''}>${ico('coin')}<span><b>${t(`${COINS}코인을 1포인트로 바꾸기`, `Swap ${COINS} coins for 1 point`)}</b><small>${t(`지금 있는 코인 ${coinsLeft()}${LIVE ? '. 리더보드 XP는 그대로예요' : ''}`, `You have ${coinsLeft()} coins${LIVE ? '. Your leaderboard XP stays the same' : ''}`)}</small></span></button>` : ''}</div>
  <button class="flat" data-rest-x>${t('닫기', 'Close')}</button></div>`;
  if (!box.open) box.showModal();
}
// 포인트를 받은 뒤 있던 자리로 돌아간다. 풀던 레슨은 멈춘 문제부터 잇고, 멈춘 동안은 시간에서 뺀다
function refilled() {
  if (L?.st === 'out') {
    $('rest').close();
    if (!L.q.length) { const id = L.id; L = null; begin(id); }
    else { L.st = 'run'; L.t0 = Date.now() - L.ms; P.log = P.log.filter(x => x.at !== L.end); saveP(); lesson(); }
  } else if (!L) { const y = $('main').scrollTop; route(); $('main').scrollTop = y; } else topbar();
}
function waitRest() {
  const box = $('rest'); if (points().n >= MAX || restLeft()) return showRest();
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
  if ('wait' in b.dataset) waitRest();
  if (('swap' in b.dataset && swapXp()) || ('swapCoins' in b.dataset && swapCoins())) { L?.st === 'out' || showRest(); refilled(); }
  if ('restOk' in b.dataset) { P.pts = { n: MAX, at: Date.now() }; P.rest = Date.now(); saveP(); $('rest').close(); refilled(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('rest' in d) L?.st === 'out' && points().n ? refilled() : showRest();
  else if (d.aim) { P.goal = +d.aim; saveP(); rail(); }
  else if ('courses' in d) chooser();
  else if (d.tier !== undefined) { tier = d.tier; if (O) { const y = $('begin').scrollTop; drawStart(); $('begin').scrollTop = y; } else if ($('pick').open) chooser(); else { const y = $('main').scrollTop; home(); $('main').scrollTop = y; } }
  else if (d.base) { if (d.base !== (P.base || 'ko')) change(0, d.base).then(() => { if ($('pick').open) chooser(); if (O) { O.course = ''; drawStart(true); } }); e.preventDefault(); }
  else if (d.course) { e.preventDefault(); $('pick').close(); change(d.course).then(() => { location.hash = 'learn'; $('main').scrollTop = 0; toNext(); }); }
  else if (d.game && canPlay()) { if (!G || G.g !== d.game) { turnNo++; G = null; startGame(d.game); } location.hash = 'play'; go('play'); }
});
$('home').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cont') { const id = nextId(); if (id >= 0) { sec = at(id).s; begin(id); } }
  else if (b.dataset.goto) { const id = +b.dataset.goto; change(b.dataset.in).then(() => { if (id >= 0 && id < TOTAL) sec = at(id).s; location.hash = 'learn'; }); }
});
addEventListener('hashchange', () => { if (!L && !O) { route(); $('main').scrollTop = 0; toNext(); } });
document.querySelector('nav').addEventListener('click', e => { if (e.target.closest('a')?.hash === '#learn' && C) { const n = nextId(); if (n >= 0 && view !== 'learn') sec = at(n).s; } });
setInterval(() => {
  if (!C) return;
  weekTick(); document.querySelectorAll('.wkleft').forEach(x => { const s = weekLeft(); if (x.textContent !== s) x.textContent = s; });
  const { n, wait } = points(), was = $('rail').dataset.n;
  if (was !== String(n)) { $('rail').dataset.n = n; rail(); }
  topbar(); document.querySelectorAll('.waits,#wait').forEach(x => x.textContent = clock(wait));
  if (n && ((L?.st === 'out' && $('wait')) || (!L && view === 'home' && document.querySelector('.hero .waits')))) L ? lesson() : home();
}, 1000);

const start = async d => {
  const open_ = async () => { P.base ||= 'ko'; const list = LISTS[P.base], id = P.cur[P.base]; await openCourse(inList(id) ? id : list[0]); tier = C.id === stem(C.id) ? '' : '-x'; };
  try { const [w] = await Promise.all([get('words.json', 'json'), open_()]); w.forEach(v => mine.set(v.w, v)); }
  catch { $('home').innerHTML = '<p class="empty">자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.</p>'; return; }
  sec = d?.sec ?? sec;
  if (d?.q) $('wordInput').value = d.q;
  placeholder();
  // 다른 기기에서 만든 아이디가 있을 수 있어 저장소를 잠깐 기다려 본다
  if (locked() && window.claude) await Promise.race([dbReady, new Promise(r => setTimeout(r, 2500))]);
  if (locked()) { go('home'); openStart(); } else { route(); toNext(); }
  if (d?.w) show(d.w, d.i, true); else if (d?.q) search();
  if (d?.L) { L = d.L; lesson(); }
  await dbReady;
  if (O && !locked()) { O = null; drawStart(); }   // 이미 가입한 사람이다
  else if (O) { if (O.step === 'hello') { O.f = newInfo(); drawStart(); } return; }
  if (L) return topbar();
  try { await open_(); } catch { /* 지금 코스를 그대로 쓴다 */ }   // 다른 기기에서 고른 기본어와 코스를 따른다
  route();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ sec, L, q: $('wordInput').value, w: cur?.w, i: cur?.i }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
