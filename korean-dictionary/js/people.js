/* 시작 화면과 가입, 프로필, 리더보드, 설정 */
const goalOf = () => P.goal || 50;   // 하루 목표 XP
// 아이디를 만들고 코스를 골라 시작하기 전에는 아무것도 할 수 없다
const locked = () => !P.gate || !me?.h;

/* 가입 정보 */
const HANDLE = /^[\p{L}\p{N}_]{2,12}$/u;
function ageOf(birth) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(birth || ''); if (!m) return -1;
  const now = new Date(), d = new Date(+m[1], m[2] - 1, +m[3]); if (d.getMonth() !== m[2] - 1 || d > now) return -1;
  const n = now.getFullYear() - d.getFullYear() - (now < new Date(now.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
  return n <= 120 ? n : -1;
}
const okInfo = f => HANDLE.test(f.h.trim()) && f.name.trim().length > 0 && ageOf(f.birth) >= 0;
const ageText = f => { const n = ageOf(f.birth); return n < 0 ? t('생년월일을 넣으면 저절로 나와요', 'Filled in from your date of birth') : t(`만 ${n}세`, `${n} years old`); };
const infoForm = f => `<div class="info"><label>${t('아이디', 'Username')}<input data-info="h" value="${esc(f.h)}" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${t('글자, 숫자, 밑줄로 2~12자', '2 to 12 letters, numbers or _')}"></label>
  <label>${t('이름', 'Name')}<input data-info="name" value="${esc(f.name)}" maxlength="30" autocomplete="off"></label>
  <label>${t('생년월일', 'Date of birth')}<input type="date" data-info="birth" value="${esc(f.birth)}" min="1905-01-01" max="${day(Date.now())}"></label>
  <label>${t('나이', 'Age')}<output>${ageText(f)}</output></label>
  <p class="near" role="status">${esc(f.err || '')}</p><p class="sub">${ico('lock')}<span>${t('이름, 나이, 생년월일은 나만 볼 수 있어요. 리더보드에는 아이디와 아바타, XP만 나와요. 아이디에는 진짜 이름을 쓰지 마세요.', 'Only you can see your name, age and date of birth. The leaderboard shows your username, avatar and XP. Do not use your real name as your username.')}</span></p></div>`;
const newInfo = () => ({ h: me?.h || '', name: me?.name || '', birth: me?.birth || '', av: me?.av || avRandom(), err: '' });
// 다른 사람이 쓰는 아이디인지 리더보드에서 살펴본다. 저장소가 없으면 이 기기에서만 쓰므로 묻지 않는다.
async function taken(h) {
  if (!db) return false;
  try { return (await db.collection('board').get()).docs.some(x => x.id !== uid && String(x.data()?.h).toLowerCase() === h.toLowerCase()); } catch { return false; }
}

/* 시작 화면: 리오가 말풍선으로 하나씩 묻고, 답에 맞추어 코스와 목표를 정한 뒤 첫 레슨으로 데려간다. */
let O = null, typing = 0;
const STEPS = ['hello', 'info', 'avatar', 'course', 'why', 'know', 'goal', 'bell', 'ready'];
const WHY = () => [['people', t('여러 나라 사람과 이야기하려고', 'To talk with people'), t('사람을 잇는 일이네요. 멋져요!', 'Connecting with people. Lovely!')], ['trip', t('여행 가려고', 'To travel'), t('여행 가방은 제가 챙길게요!', 'I will pack the bags!')], ['school', t('학교 공부에 도움이 되려고', 'To do better at school'), t('시험도 걱정 없게 도와줄게요!', 'We will be ready for every test!')], ['work', t('일에 쓰려고', 'For my work'), t('실력이 쑥쑥 자랄 거예요!', 'Your skills will grow fast!')], ['brain', t('머리를 쓰는 게 좋아서', 'To keep my mind sharp'), t('부엉이도 공부를 아주 좋아해요!', 'Owls love learning too!')], ['fun', t('그냥 재미있어서', 'Just for fun'), t('재미가 최고예요!', 'Fun is the best reason!')]];
const KNOW = () => [[0, t('처음 배워요', 'I am new to this'), t('좋아요, 첫걸음부터 천천히 가요!', 'Great, we will start from the very beginning!')], [3, t('조금 알아요', 'I know a little'), t('오, 벌써 시작했군요!', 'Oh, you have already started!')], [9, t('꽤 알아요', 'I know quite a lot'), t('대단해요! 실력을 보여 주세요.', 'Impressive! Show me what you can do.')]];
const GOAL = () => [[10, t('가볍게', 'Casual'), t('하루에 한 레슨이면 충분해요!', 'One lesson a day is a fine start!')], [30, t('꾸준히', 'Regular'), t('꾸준함이 가장 힘이 세요!', 'Steady wins!')], [50, t('열심히', 'Serious'), t('좋은 자세예요!', 'I like your spirit!')], [100, t('아주 열심히', 'Intense'), t('우아! 저도 망토를 고쳐 맬게요!', 'Wow! Let me fix my cape!')]];
const says_ = () => {
  const name = nameOfCourse(O.course || C.id);
  return { hello: t('안녕하세요! 저는 부엉이 리오예요.', 'HI IM LEO! I am LEO the owl.'), info: t('먼저 아이디를 만들어요!', 'First, let us make your account!'), avatar: t(`${O.f.h}, 어떤 모습인가요?`, `${O.f.h}, what do you look like?`), course: t('무엇을 배우고 싶어요?', 'What would you like to learn?'), why: t(`${name}, 왜 배우고 싶어요?`, `Why are you learning ${name}?`), know: t(`${name}, 얼마나 알아요?`, `How much ${name} do you know?`), goal: t('하루에 얼마나 공부할까요?', 'What is your daily goal?'), bell: t('잊지 않게 제가 알려 줄까요?', 'Shall I remind you to practise?'), ready: O.know ? t('준비됐어요! 어디에서 시작할까요?', 'All set! Where shall we start?') : t('준비됐어요! 첫 레슨을 같이 해요!', 'All set! Let us do your first lesson together!') }[O.step];
};
function openStart() { O = { step: 'hello', course: '', why: P.why || '', know: null, goal: P.goal || 0, reply: '', f: newInfo() }; drawStart(true); }
const optRow = (k, v, on, main, sub = '', ic = '') => `<button class="choice" data-pick="${k}" data-v="${v}" aria-pressed="${on}">${ic}<b>${esc(main)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
const stepOk = () => { const s = O.step; return s === 'info' ? okInfo(O.f) : s === 'course' ? !!O.course : s === 'why' ? !!O.why : s === 'know' ? O.know !== null : s === 'goal' ? !!O.goal : true; };
function drawStart(talk) {
  const box = $('begin'); box.hidden = !O; document.body.classList.toggle('starting', !!O);
  for (const x of [document.querySelector('nav'), $('main'), $('rail')]) x.inert = !!O;
  clearInterval(typing); if (!O) { box.innerHTML = ''; return; }
  const s = O.step, n = STEPS.indexOf(s), line = O.reply || says_();
  const body = {
    hello: () => `<p class="sub">${t('아이디를 만들고 코스를 고르면 바로 첫 레슨을 시작해요.', 'Make an account, choose a course and start your first lesson.')}</p>${baseSwitch()}`,
    info: () => infoForm(O.f), avatar: () => avEditor(O.f.av),
    course: () => courseGrid(id => `data-pick="course" data-v="${id}" aria-pressed="${O.course === id}"`),
    why: () => `<div class="choices">${WHY().map(x => optRow('why', x[0], O.why === x[0], x[1])).join('')}</div>`,
    know: () => `<div class="choices one">${KNOW().map((x, i) => optRow('know', x[0], O.know === x[0], x[1], '', `<span class="lvl" aria-hidden="true">${[1, 2, 3].map(j => `<i class="${j <= i + 1 ? 'on' : ''}"></i>`).join('')}</span>`)).join('')}</div>`,
    goal: () => `<div class="choices one">${GOAL().map(x => optRow('goal', x[0], O.goal === x[0], x[1], t(`하루 ${x[0]} XP, 레슨 ${x[0] / 10}개`, `${x[0]} XP a day, ${x[0] / 10} lesson${x[0] > 10 ? 's' : ''}`))).join('')}</div>`,
    bell: () => bellHtml(),
    ready: () => `<div class="choices one">${optRow('from', 'first', false, doneList().length ? t('이어서 배우기', 'Carry on from where I was') : t('처음부터 배우기', 'Start from the beginning'), doneList().length ? t('지난 기록 다음 레슨부터 해요', 'Take the next lesson') : t('가장 쉬운 레슨부터 해요', 'Take the easiest lesson first'))}${O.know ? optRow('from', 'test', false, t('실력 확인하기', 'Find my level'), t('짧은 시험을 통과하면 앞부분을 건너뛰어요', 'Pass a short test to jump ahead')) : ''}</div>`,
  }[s]();
  box.innerHTML = `<div class="begin-in s-${s}"><header>${n ? `<button data-go="back" aria-label="${t('뒤로', 'Back')}">${ico('back')}</button><div class="bar"><i style="width:${100 * n / (STEPS.length - 1)}%"></i></div>` : `<b class="logo">${SITE()}</b>`}</header>
    <div class="host ${talk ? 'talk' : ''}">${leo(O.reply || s === 'ready' ? 'joy' : 'hi')}<p class="bubble" aria-live="polite" aria-label="${esc(line)}"><span aria-hidden="true">${esc(line)}</span></p></div><div class="begin-body">${body}</div>
    ${s === 'ready' ? '' : `<footer><button class="big" data-go="next" ${stepOk() ? '' : 'disabled'}>${s === 'hello' ? t('시작하기', 'Get started') : s === 'bell' && !bell.on ? t('나중에 하기', 'Maybe later') : t('계속하기', 'Continue')}</button></footer>`}</div>`;
  if (talk && !matchMedia('(prefers-reduced-motion:reduce)').matches) {   // 리오가 말하듯 글자가 하나씩 나온다
    const el = box.querySelector('.bubble span'), chars = [...line]; let i = 0; el.innerHTML = `<u>${esc(line)}</u>`;
    typing = setInterval(() => { i++; el.innerHTML = esc(chars.slice(0, i).join('')) + `<u>${esc(chars.slice(i).join(''))}</u>`; if (i >= chars.length) { clearInterval(typing); box.querySelector('.host')?.classList.remove('talk'); } }, 32);
  }
}
const cleanInfo = f => ({ h: f.h.trim(), name: f.name.trim(), birth: f.birth });
function leaveStart(then) {
  P.intro = true; P.gate = 1; P.goal = O.goal; P.why = O.why; O = null; drawStart(); saveP();
  location.hash = 'learn'; go('learn'); begin(then);
}
$('begin').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || !O) return; const d = b.dataset, move = k => { O.step = STEPS[STEPS.indexOf(O.step) + k]; O.reply = ''; bellNote = ''; drawStart(true); $('begin').scrollTop = 0; };
  if (d.av) { O.f.av = avPress(d.av, O.f.av); const y = $('begin').scrollTop; drawStart(); $('begin').scrollTop = y; return; }
  if (d.go === 'back') return move(-1);
  if (d.go === 'next') {
    if (!stepOk()) return;
    if (O.step === 'info') { b.disabled = true; if (await taken(O.f.h.trim())) { O.f.err = t('이미 누가 쓰는 아이디예요. 다른 아이디를 지어 주세요.', 'That username is taken. Please choose another.'); return drawStart(); } O.f = { ...O.f, ...cleanInfo(O.f), err: '' }; }
    if (O.step === 'avatar') saveMe({ ...cleanInfo(O.f), av: O.f.av, since: me?.since || Date.now() });
    if (O.step === 'course' && C.id !== O.course) { b.disabled = true; if (!await change(O.course)) return drawStart(); }
    return move(1);
  }
  if (!d.pick) return;
  if (d.pick === 'from') return leaveStart(d.v === 'test' ? -O.know : Math.max(0, nextId()));
  if (d.pick === 'course') { O.course = d.v; O.reply = t(`${nameOfCourse(d.v)}! 같이 배워요!`, `${nameOfCourse(d.v)}! Let us learn it together!`); }
  else { const v = d.pick === 'why' ? d.v : +d.v; O[d.pick] = v; O.reply = { why: WHY, know: KNOW, goal: GOAL }[d.pick]().find(x => x[0] === v)[2]; }
  const y = $('begin').scrollTop; drawStart(true); $('begin').scrollTop = y;
});

/* 프로필 */
let E = null;   // 고치는 중인 가입 정보
function drawMe() {
  const f = me, seen = Object.keys(P.c).filter(k => k.startsWith('v2:')).map(k => [k.slice(3).replace(/-en$/, ''), P.c[k].d.replace(/0/g, '').length]).filter(([id, n]) => n && LANG[id]).sort((a, b) => b[1] - a[1]);
  const cell = (ic, n, name) => `<div class="cell ${ic}">${ico(ic)}<b>${n}</b><span>${name}</span></div>`;
  $('me').innerHTML = `<div class="who">${avatar(f.av, 'huge')}<div><h2>${esc(f.h)}</h2><p>${t(`${day(f.since || Date.now()).replaceAll('-', '. ')}부터 함께했어요`, `Joined ${day(f.since || Date.now())}`)}</p><div class="acts"><button class="ghost" data-me="avatar">${ico('user')}${t('아바타 꾸미기', 'Edit avatar')}</button><button class="ghost" data-me="info">${ico('pen')}${t('내 정보 고치기', 'Edit my details')}</button></div></div></div>
  <section><h2>${t('내 기록', 'Statistics')}</h2><div class="cells">${cell('fire', streak(), t('연속 학습일', 'Day streak'))}${cell('xp', P.xp, t('모은 XP', 'Total XP'))}${cell('rank', boardXp(), t(`${leagueName(leagueOf(boardXp()))} 리그 XP`, `${leagueName(leagueOf(boardXp()))} League XP`))}${cell('coin', coinsLeft(), t('코인', 'Coins'))}${cell('pt', `${points().n}/${MAX}`, t('포인트', 'Points'))}${cell('ok', seen.reduce((n, x) => n + x[1], 0).toLocaleString(), t('마친 레슨', 'Lessons done'))}</div></section>
  <section><h2>${t('배우는 코스', 'My courses')}</h2>${seen.length ? seen.map(([id, n]) => `<div class="mine">${badge(id)}<b>${esc(nameOfCourse(id))}</b><div class="bar"><i style="width:${Math.max(1, 100 * n / TOTAL)}%"></i></div><small>${n}/${TOTAL.toLocaleString()}</small></div>`).join('') : `<p class="empty">${t('첫 레슨을 마치면 여기에 나와요.', 'Finish a lesson and it will appear here.')}</p>`}</section>
  <section><h2>${t('내 정보', 'My details')}</h2><dl class="facts"><div><dt>${t('이름', 'Name')}</dt><dd>${esc(f.name)}</dd></div><div><dt>${t('생년월일', 'Date of birth')}</dt><dd>${esc(f.birth.replaceAll('-', '. '))}</dd></div><div><dt>${t('나이', 'Age')}</dt><dd>${ageText(f)}</dd></div></dl><p class="sub">${ico('lock')}<span>${t('이 정보는 나에게만 보여요.', 'Only you can see this.')}</span></p></section>`;
}
function editMe(what) {
  E ||= { what, ...newInfo() };
  $('edit').innerHTML = `<form><header><h2>${E.what === 'avatar' ? t('아바타 꾸미기', 'Edit avatar') : t('내 정보 고치기', 'Edit my details')}</h2><button type="button" data-me="close" aria-label="${t('닫기', 'Close')}">${ico('x')}</button></header>${E.what === 'avatar' ? avEditor(E.av) : infoForm(E)}<div class="acts"><button type="button" class="big" data-me="save" ${okInfo(E) ? '' : 'disabled'}>${t('저장', 'Save')}</button></div></form>`;
  if (!$('edit').open) $('edit').showModal();
}
$('edit').addEventListener('close', () => { E = null; });
$('edit').addEventListener('submit', e => { e.preventDefault(); $('edit').querySelector('[data-me=save]')?.click(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.av && E) { E.av = avPress(d.av, E.av); const y = $('edit').scrollTop; editMe(); $('edit').scrollTop = y; }
  else if (d.me === 'close') $('edit').close();
  else if (d.me === 'save') { if (!E || !okInfo(E)) return; b.disabled = true; if (E.h.trim() !== me.h && await taken(E.h.trim())) { E.err = t('이미 누가 쓰는 아이디예요. 다른 아이디를 지어 주세요.', 'That username is taken. Please choose another.'); return editMe(); } saveMe({ ...cleanInfo(E), av: E.av }); $('edit').close(); route(); }
  else if (d.me) editMe(d.me);
});
document.addEventListener('input', e => {
  const k = e.target.dataset?.info, f = O?.f && $('begin').contains(e.target) ? O.f : E; if (!k || !f) return;
  f[k] = e.target.value; const box = e.target.closest('.info'); box.querySelector('output').textContent = ageText(f); box.querySelector('.near').textContent = '';
  (f === E ? $('edit').querySelector('[data-me=save]') : $('begin').querySelector('[data-go=next]')).disabled = !okInfo(f);
});
$('begin').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) $('begin').querySelector('[data-go=next]')?.click(); });

/* 리더보드: 레슨으로 번 XP에서 포인트로 바꾼 XP를 뺀 만큼으로 겨룬다 */
let ranks = null, watching = null;
const myRow = () => ({ id: uid || 'me', h: me?.h || '', av: me?.av, xp: boardXp() });
const rankList = () => [...(ranks || []).filter(x => x.id !== (uid || 'me')), myRow()].sort((a, b) => b.xp - a.xp || (a.id < b.id ? -1 : 1));
function watch() {
  if (watching || !db) return;
  watching = db.collection('board').orderBy('xp', 'desc').limit(500).onSnapshot(s => { ranks = s.docs.map(x => { const v = x.data(); return { id: x.id, h: String(v.h || '').slice(0, 12), av: v.av, xp: Math.max(0, Math.floor(Number(v.xp) || 0)) }; }).filter(x => x.h); if (view === 'board') drawBoard(); }, () => { boardErr = true; if (view === 'board') drawBoard(); });
}
/* 리그 아홉 개. 리더보드 XP가 기준을 넘으면 올라가고, 같은 리그 안에서 XP가 많은 차례로 순위를 매긴다. */
const LEAGUES = [[0, '브론즈', 'Bronze', '#c77b3f', '#8a4c1f'], [100, '실버', 'Silver', '#b9c4cc', '#77858f'], [300, '골드', 'Gold', '#ffc93c', '#b98200'], [600, '루비', 'Ruby', '#e8325a', '#9c1436'], [1000, '에메랄드', 'Emerald', '#1fb978', '#0c754a'], [1500, '사파이어', 'Sapphire', '#2f7df0', '#154da3'], [2200, '자수정', 'Amethyst', '#a35be0', '#6b2ba3'], [3000, '흑요석', 'Obsidian', '#4b4660', '#1e1b2b'], [4000, '다이아몬드', 'Diamond', '#8fe3f7', '#3a9fc0']];
const leagueOf = xp => LEAGUES.findLastIndex(x => xp >= x[0]);
const leagueName = i => t(LEAGUES[i][1], LEAGUES[i][2]);
const GEM = [, , , 'M20 14h24l12 14-24 26L8 28z', 'M20 8h24l10 10v28L44 56H20L10 46V18z', 'M32 6c14 12 20 21 20 31a20 20 0 01-40 0C12 27 18 18 32 6z', 'M32 6l22 13v26L32 58 10 45V19z', 'M30 5l17 14 6 22-15 17-21-5-6-21z', 'M18 10h28l14 16-28 32L4 26z'];
const FACET = [, , , 'M8 28h48M20 14l5 14 7 26 7-26 5-14', 'M20 20h24v24H20zM10 18l10 2M54 18l-10 2M10 46l10-2M54 46l-10-2', 'M32 6v51M13 34l19 8 19-8', 'M32 6v20M10 45l22-19 22 19M10 19l22 7 22-7', 'M30 5l-3 24 11 29M11 32l16-3 26 12M47 19L27 29', 'M4 26h56M18 10l4 16 10 32 10-32 4-16M22 26l10-16 10 16'];
function league(i) {
  const [, , , c, d] = LEAGUES[i], name = leagueName(i);
  return `<svg class="league" viewBox="0 0 64 64" role="img" aria-label="${name}">${i < 3
    ? `<path d="M18 4h10l6 18H24zM46 4H36l-6 18h10z" fill="#e8434f"/><circle cx="32" cy="39" r="21" fill="${d}"/><circle cx="32" cy="39" r="17" fill="${c}"/><path d="M32 27l3.700 7.500 8.300 1.200-6 5.900 1.400 8.200L32 46l-7.400 3.800 1.400-8.200-6-5.900 8.300-1.200z" fill="#fff" opacity=".88"/>`
    : `<path d="${GEM[i]}" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="${FACET[i]}" fill="none" stroke="#fff" stroke-width="1.800" stroke-linejoin="round" opacity=".6"/>`}</svg>`;
}
const myLeague = () => { const i = leagueOf(boardXp()), row = rankList().filter(x => leagueOf(x.xp) === i); return { i, no: row.findIndex(x => x.id === (uid || 'me')) + 1, next: LEAGUES[i + 1] ? LEAGUES[i + 1][0] - boardXp() : 0 }; };
let seeLeague = -1;   // 눌러서 보고 있는 리그. -1이면 내 리그
function drawBoard() {
  watch(); const alone = !db, { i: mine_, no, next } = myLeague(), at_ = seeLeague < 0 ? mine_ : seeLeague, row = rankList().filter(x => leagueOf(x.xp) === at_), xp = boardXp(), [from] = LEAGUES[mine_];
  $('board').innerHTML = `<h2 class="title">${t('리더보드', 'Leaderboard')}</h2>
  <div class="cup">${league(mine_)}<div><h3>${t(`${leagueName(mine_)} 리그 ${no}위`, `${leagueName(mine_)} League, No. ${no}`)}</h3><p>${t(`내 리더보드 XP ${xp.toLocaleString()}`, `My leaderboard XP: ${xp.toLocaleString()}`)}</p>${next ? `<div class="bar"><i style="width:${100 * (xp - from) / (xp - from + next)}%"></i></div><p>${t(`${leagueName(mine_ + 1)} 리그까지 ${next.toLocaleString()} XP`, `${next.toLocaleString()} XP to the ${leagueName(mine_ + 1)} League`)}</p>` : `<p>${t('가장 높은 리그예요!', 'This is the top league!')}</p>`}${P.spent ? `<small>${t(`모은 XP ${P.xp}에서 포인트로 바꾼 ${P.spent}을 뺐어요.`, `${P.xp} earned, minus ${P.spent} swapped for points.`)}</small>` : ''}</div></div>
  <div class="leagues" role="group" aria-label="${t('리그 고르기', 'Choose a league')}">${LEAGUES.map((x, i) => `<button data-league="${i}" aria-pressed="${i === at_}" class="${i > mine_ ? 'far' : ''}">${league(i)}<b>${leagueName(i)}</b><small>${x[0].toLocaleString()} XP</small></button>`).join('')}</div>
  <h3 class="lname">${t(`${leagueName(at_)} 리그 순위`, `${leagueName(at_)} League ranking`)}</h3><p class="sub">${t('같은 리그 안에서 XP가 많을수록 순위가 높아요.', 'Within a league, more XP means a higher rank.')}</p>
  ${row.length ? `<ol class="ranks">${row.map((x, i) => `<li class="${x.id === (uid || 'me') ? 'mine-row' : ''}"><b class="pos p${i + 1}">${i + 1}</b>${avatar(x.av)}<span>${esc(x.h)}${x.id === (uid || 'me') ? ` <small>${t('나', 'me')}</small>` : ''}</span><b>${x.xp.toLocaleString()} XP</b></li>`).join('')}</ol>` : `<p class="empty">${t('아직 이 리그에 있는 사람이 없어요.', 'Nobody is in this league yet.')}</p>`}
  ${alone ? `<p class="empty">${window.claude ? t('리더보드를 불러오는 중이에요. 로그인하지 않았다면 내 기록만 보여요.', 'Loading. If you are not signed in, you will see only your own record.') : t('이 웹사이트에는 여러 사람의 기록을 모으는 서버가 없어서 내 기록만 보여요. 다른 사람과 겨루려면 claude.ai에 있는 리오 스쿨을 함께 써 주세요.', 'This website has no server, so it shows only your own record. To compete with others, use LEO SCHOOL on claude.ai.')}</p>` : boardErr ? `<p class="empty">${t('내 줄을 리더보드에 올리지 못했어요. 이 페이지에서 참여할 수 있는 권한이 있어야 다른 사람에게 보여요.', 'Your row could not be saved. You need permission to take part on this page.')}</p>` : row.length < 2 && at_ === mine_ ? `<p class="empty">${t('이 리그에는 아직 나뿐이에요. 다른 이용자가 이 리그에 오면 여기에 나와요.', 'You are the only one in this league so far. Others will appear here when they reach it.')}</p>` : ''}`;
}
$('board').addEventListener('click', e => { const b = e.target.closest('[data-league]'); if (!b) return; seeLeague = +b.dataset.league; drawBoard(); $('board').querySelector(`[data-league="${seeLeague}"]`).focus({ preventScroll: true }); });

/* 설정: 알림, 공지, 유의 사항, 출처 */
const NEWS = () => [
  ['2026. 12. 26.', t('새 소식', 'What is new'), t(['언어마다 심화 코스가 생겼고, 아랍어와 그리스어, 터키어를 배울 수 있어요.', '언어마다 사전이 생겼어요. 사전에서 언어를 골라 보세요.', '아이디와 아바타를 만들고 리더보드에서 겨룰 수 있어요. 리그는 브론즈부터 다이아몬드까지 아홉 개이고, XP를 모으면 올라가요.', '레슨 하나를 마치면 5코인, 1분 안에 마치면 10코인을 받아요.', '레슨 하나에 1포인트를 쓰고, 열 문제를 이어서 맞히면 1포인트를 받아요.', '기다려서 포인트를 채우기는 2시간에 한 번 할 수 있고, 10XP를 1포인트로 바꿀 수도 있어요.', '레슨을 풀다가 포인트가 떨어지면 100코인을 1포인트로 바꾸어 이어서 풀 수 있어요.', '저장한 말은 이제 사전에서 볼 수 있어요.'],
    ['Every language now has an advanced course, and you can learn Arabic, Greek and Turkish.', 'Every language has a dictionary.', 'Make a username and avatar and compete on the leaderboard. There are nine leagues from Bronze to Diamond, and earning XP moves you up.', 'A lesson earns 5 coins, or 10 if you finish within a minute.', 'Each lesson uses 1 point, and 10 right answers in a row earn 1 point.', 'You can wait to refill your points once every 2 hours, or swap 10 XP for 1 point.', 'If you run out of points during a lesson, you can swap 100 coins for 1 point and carry on.', 'Saved words now live in the dictionary.'])],
];
const CARE = () => t([
  '코스의 낱말과 문장, 번역은 Claude가 쓴 것이라 틀릴 수 있어요. 원어민의 검토는 받지 않았어요.',
  '외국어 사전의 뜻은 한국어기초사전에서 가져왔어요. 독일어, 이탈리아어, 포르투갈어, 폴란드어, 히브리어, 라틴어, 그리스어, 터키어는 그 자료에 없어서 코스에 나오는 말만 실려 있어요.',
  '사전 카드에 있는 네이버 사전은 바깥 링크예요. 이 사이트의 뜻풀이는 네이버 사전에서 가져온 것이 아니에요.',
  '이름과 생년월일은 나만 볼 수 있는 곳에 저장해요. claude.ai에서는 내 개인 저장 공간과 이 기기에, 웹사이트에서는 이 기기의 브라우저에만 저장해요. 브라우저 기록을 지우면 함께 지워질 수 있어요.',
  '아이디에는 비밀번호가 없어요. 이 기기를 함께 쓰는 사람은 내 기록을 볼 수 있어요.',
  '리더보드에는 아이디와 아바타, XP가 다른 이용자에게 보여요. XP를 포인트로 바꾸면 리더보드 XP가 줄어 리그가 내려갈 수 있어요.',
  '알림은 기기와 브라우저의 설정에 따라 오지 않을 수 있어요.',
  '소리는 기기에 들어 있는 목소리로 나와요. 그 언어의 목소리가 없으면 듣기 문제가 글로 바뀌어요.',
], [
  'Course words, sentences and translations were written by Claude and may contain mistakes. No native speaker has reviewed them.',
  'Meanings in the foreign-language dictionaries come from the Basic Korean Dictionary. German, Italian, Portuguese, Polish, Hebrew, Latin, Greek and Turkish are not in it, so those dictionaries hold only the course words.',
  'The Naver Dictionary button is an outside link. The meanings on this site were not taken from Naver.',
  'Your name and date of birth are kept where only you can see them: in your private space and on this device on claude.ai, and only in this browser on the website. Clearing your browser data may erase them.',
  'Your username has no password. Anyone who shares this device can see your record.',
  'Other players can see your username, avatar and XP on the leaderboard.',
  'Reminders depend on your device and browser settings.',
  'Sounds use the voices on your device. Without a voice for that language, listening questions become reading questions.',
]);
const SOURCES = () => { const a = (u, n) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`; return [
  [t('한국어 사전', 'Korean dictionary'), t(`국립국어원 ${a('https://stdict.korean.go.kr', '표준국어대사전')}, ${a('https://krdict.korean.go.kr', '한국어기초사전')}, ${a('https://opendict.korean.go.kr', '우리말샘')} (CC BY-SA 2.0 KR). 쉬운 카드의 글은 이 사전들을 본떠 Claude가 썼어요.`, `National Institute of Korean Language: ${a('https://stdict.korean.go.kr', 'Standard Korean Dictionary')}, ${a('https://krdict.korean.go.kr', 'Basic Korean Dictionary')}, ${a('https://opendict.korean.go.kr', 'Urimalsaem')} (CC BY-SA 2.0 KR). The easy cards were written by Claude, modelled on them.`)],
  [t('한자의 훈과 음', 'Hanja readings'), 'libhangul (BSD)'],
  [t('영어, 일본어, 중국어, 불어, 스페인어, 아랍어 사전', 'English, Japanese, Chinese, French, Spanish and Arabic dictionaries'), t(`${a('https://krdict.korean.go.kr', '한국어기초사전')}의 다국어 대역과 뜻풀이, 예문을 외국어에서 찾을 수 있게 뒤집은 것이에요 (CC BY-SA 2.0 KR). 이 자료도 같은 조건으로 나눠요.`, `Built by reversing the translations, definitions and examples in the ${a('https://krdict.korean.go.kr', 'Basic Korean Dictionary')} (CC BY-SA 2.0 KR), and shared under the same licence.`)],
  [t('그 밖의 언어 사전과 모든 코스', 'Other dictionaries and all courses'), t('낱말, 문장, 문제, 설명은 Claude가 직접 썼어요.', 'Words, sentences, questions and explanations were written by Claude.')],
  [t('중국어 병음과 번체', 'Chinese pinyin and traditional characters'), 'pypinyin (MIT), OpenCC (Apache 2.0)'],
  [t('한국어 로마자', 'Korean romanisation'), 'korean_romanizer (Apache 2.0)'],
  [t('글꼴', 'Fonts'), 'Jua, Noto Sans KR, Noto Serif KR (SIL OFL)'],
  [t('부엉이 리오와 아바타, 아이콘', 'LEO, avatars and icons'), t('이 사이트를 위해 직접 그렸어요.', 'Drawn for this site.')],
  [t('화면의 짜임', 'Layout'), t('듀오링고의 흐름을 참고했어요. 그림과 글은 쓰지 않았어요. 듀오링고와 관계가 없는 사이트예요.', 'Inspired by the flow of Duolingo. None of its art or text is used, and this site is not connected with Duolingo.')],
]; };
let setTab = 'bell';
function bellBox(tab) {
  if (tab) setTab = tab;
  const tabs = [['bell', t('알림', 'Reminders')], ['news', t('공지', 'Notices')], ['care', t('유의 사항', 'Please note')], ['src', t('출처', 'Sources')]];
  const body = { bell: () => `<div class="term">${leo('hi')}<div><p>${t('시간이 되면 제가 알려 줄게요!', 'I will remind you when it is time!')}</p></div></div>${bellHtml()}`,
    news: () => NEWS().map(([d, h, xs]) => `<h3>${h} <small>${d}</small></h3><ul class="notes">${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join(''),
    care: () => `<ul class="notes">${CARE().map(x => `<li>${esc(x)}</li>`).join('')}</ul>`,
    src: () => `<dl class="srcs">${SOURCES().map(([h, x]) => `<div><dt>${h}</dt><dd>${x}</dd></div>`).join('')}</dl>` }[setTab]();
  $('bell').innerHTML = `<form method="dialog"><header><h2>${t('설정', 'Settings')}</h2><button aria-label="${t('닫기', 'Close')}">${ico('x')}</button></header><div class="settabs" role="group" aria-label="${t('설정', 'Settings')}">${tabs.map(([k, n]) => `<button type="button" data-set="${k}" aria-pressed="${k === setTab}">${n}</button>`).join('')}</div>${body}</form>`;
  if (!$('bell').open) $('bell').showModal();
}
document.addEventListener('click', e => { const k = e.target.closest('button[data-set]')?.dataset.set; if (k) { bellBox(k); $('bell').scrollTop = 0; } });
