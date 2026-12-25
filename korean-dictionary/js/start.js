/* 시작 화면: 리오가 말풍선으로 하나씩 묻고, 답에 맞추어 코스와 목표를 정한 뒤 첫 레슨으로 데려간다. */
let O = null, typing = 0;
const goalOf = () => P.goal || 50;
const STEPS = ['hello', 'course', 'why', 'know', 'goal', 'bell', 'ready'];
const WHY = () => [['people', t('여러 나라 사람과 이야기하려고', 'To talk with people'), t('사람을 잇는 일이네요. 멋져요!', 'Connecting with people. Lovely!')], ['trip', t('여행 가려고', 'To travel'), t('여행 가방은 제가 챙길게요!', 'I will pack the bags!')], ['school', t('학교 공부에 도움이 되려고', 'To do better at school'), t('시험도 걱정 없게 도와줄게요!', 'We will be ready for every test!')], ['work', t('일에 쓰려고', 'For my work'), t('실력이 쑥쑥 자랄 거예요!', 'Your skills will grow fast!')], ['brain', t('머리를 쓰는 게 좋아서', 'To keep my mind sharp'), t('부엉이도 공부를 아주 좋아해요!', 'Owls love learning too!')], ['fun', t('그냥 재미있어서', 'Just for fun'), t('재미가 최고예요!', 'Fun is the best reason!')]];
const KNOW = () => [[0, t('처음 배워요', 'I am new to this'), t('좋아요, 첫걸음부터 천천히 가요!', 'Great, we will start from the very beginning!')], [3, t('조금 알아요', 'I know a little'), t('오, 벌써 시작했군요!', 'Oh, you have already started!')], [9, t('꽤 알아요', 'I know quite a lot'), t('대단해요! 실력을 보여 주세요.', 'Impressive! Show me what you can do.')]];
const GOAL = () => [[10, t('가볍게', 'Casual'), t('하루에 한 레슨이면 충분해요!', 'One lesson a day is a fine start!')], [30, t('꾸준히', 'Regular'), t('꾸준함이 가장 힘이 세요!', 'Steady wins!')], [50, t('열심히', 'Serious'), t('좋은 자세예요!', 'I like your spirit!')], [100, t('아주 열심히', 'Intense'), t('우아! 저도 날개를 걷어붙일게요!', 'Wow! I will roll up my wings!')]];
const says_ = () => {
  const name = nameOfCourse(O.course || C.id);
  return { hello: t('HI IM LEO! 저는 부엉이 리오예요.', 'HI IM LEO! I am LEO the owl.'), course: t('무엇을 배우고 싶어요?', 'What would you like to learn?'), why: t(`${name}, 왜 배우고 싶어요?`, `Why are you learning ${name}?`), know: t(`${name}, 얼마나 알아요?`, `How much ${name} do you know?`), goal: t('하루에 얼마나 공부할까요?', 'What is your daily goal?'), bell: t('잊지 않게 제가 알려 줄까요?', 'Shall I remind you to practise?'), ready: O.know ? t('준비됐어요! 어디에서 시작할까요?', 'All set! Where shall we start?') : t('준비됐어요! 첫 레슨을 같이 해요!', 'All set! Let us do your first lesson together!') }[O.step];
};
function openStart() { O = { step: 'hello', course: C.id, picked: false, why: P.why || '', know: null, goal: P.goal || 0, reply: '' }; drawStart(true); }
const optRow = (k, v, on, main, sub = '', ic = '') => `<button class="choice" data-pick="${k}" data-v="${v}" aria-pressed="${on}">${ic}<b>${esc(main)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
function drawStart(talk) {
  const box = $('begin'); box.hidden = !O; document.body.classList.toggle('starting', !!O); if (!O) return;
  const s = O.step, n = STEPS.indexOf(s), line = O.reply || says_(), had = doneList().length > 0 || P.xp > 0, cur_ = O.course;
  const body = {
    hello: `<p class="sub">${t('몇 가지만 물어보고 바로 첫 레슨으로 갈게요.', 'I will ask a few quick questions, then we start your first lesson.')}</p>${baseSwitch()}`,
    course: `<div class="courses">${LISTS[P.base].map(id => `<button data-pick="course" data-v="${id}" aria-pressed="${O.picked && cur_ === id}">${badge(id)}<b>${esc(nameOfCourse(id))}</b></button>`).join('')}</div>`,
    why: `<div class="choices">${WHY().map(x => optRow('why', x[0], O.why === x[0], x[1])).join('')}</div>`,
    know: `<div class="choices one">${KNOW().map((x, i) => optRow('know', x[0], O.know === x[0], x[1], '', `<span class="lvl" aria-hidden="true">${[1, 2, 3].map(j => `<i class="${j <= i + 1 ? 'on' : ''}"></i>`).join('')}</span>`)).join('')}</div>`,
    goal: `<div class="choices one">${GOAL().map(x => optRow('goal', x[0], O.goal === x[0], x[1], t(`하루 ${x[0]} XP, 레슨 ${x[0] / 10}개`, `${x[0]} XP a day, ${x[0] / 10} lesson${x[0] > 10 ? 's' : ''}`))).join('')}</div>`,
    bell: bellHtml(),
    ready: `<div class="choices one">${optRow('from', 'first', false, t('처음부터 배우기', 'Start from the beginning'), t('가장 쉬운 레슨부터 해요', 'Take the easiest lesson first'))}${O.know ? optRow('from', 'test', false, t('실력 확인하기', 'Find my level'), t('짧은 시험을 통과하면 앞부분을 건너뛰어요', 'Pass a short test to jump ahead')) : ''}</div>`,
  }[s];
  const ok = s === 'hello' || s === 'bell' || (s === 'course' ? O.picked : s === 'why' ? O.why : s === 'know' ? O.know !== null : O.goal);
  box.innerHTML = `<div class="begin-in s-${s}"><header>${n ? `<button data-go="back" aria-label="${t('뒤로', 'Back')}">${ico('back')}</button><div class="bar"><i style="width:${100 * n / (STEPS.length - 1)}%"></i></div>` : `<b class="logo">LEO LEARNING</b>`}</header>
    <div class="host ${talk ? 'talk' : ''}">${leo(O.reply || s === 'ready' ? 'joy' : 'hi')}<p class="bubble" aria-live="polite" aria-label="${esc(line)}"><span aria-hidden="true">${esc(line)}</span></p></div><div class="begin-body">${body}</div>
    ${s === 'ready' ? '' : `<footer>${s === 'hello' ? `<button class="ghost" data-go="skip">${had ? t('이어서 배우기', 'Continue where I left off') : t('먼저 둘러보기', 'Look around first')}</button>` : '<span></span>'}<button class="big" data-go="next" ${ok ? '' : 'disabled'}>${s === 'hello' ? t('시작하기', 'Get started') : s === 'bell' && !bell.on ? t('나중에 하기', 'Maybe later') : t('계속하기', 'Continue')}</button></footer>`}</div>`;
  clearInterval(typing);
  if (talk && !matchMedia('(prefers-reduced-motion:reduce)').matches) {   // 리오가 말하듯 글자가 하나씩 나온다
    const el = box.querySelector('.bubble span'), chars = [...line]; let i = 0; el.innerHTML = `<u>${esc(line)}</u>`;
    typing = setInterval(() => { i++; el.innerHTML = esc(chars.slice(0, i).join('')) + `<u>${esc(chars.slice(i).join(''))}</u>`; if (i >= chars.length) { clearInterval(typing); box.querySelector('.host')?.classList.remove('talk'); } }, 32);
  }
}
async function leaveStart(then) {
  P.intro = true; if (O.goal) P.goal = O.goal; if (O.why) P.why = O.why; clearInterval(typing);
  O = null; drawStart(); saveP(); if (then !== undefined) { location.hash = 'learn'; go('learn'); begin(then); } else { route(); toNext(); }
}
$('begin').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || !O) return; const d = b.dataset, move = k => { O.step = STEPS[STEPS.indexOf(O.step) + k]; O.reply = ''; bellNote = ''; drawStart(true); $('begin').scrollTop = 0; };
  if (d.go === 'back') return move(-1);
  if (d.go === 'skip') return leaveStart();
  if (d.go === 'next') { if (O.step === 'course' && C.id !== O.course) { b.disabled = true; if (!await change(O.course)) { drawStart(); return; } } return move(1); }
  if (!d.pick) return;
  if (d.pick === 'from') return leaveStart(d.v === 'test' ? -O.know : Math.max(0, nextId()));
  if (d.pick === 'course') { O.course = d.v; O.picked = true; O.reply = t(`${nameOfCourse(d.v)}! 같이 배워요!`, `${nameOfCourse(d.v)}! Let us learn it together!`); }
  else { const v = d.pick === 'why' ? d.v : +d.v; O[d.pick] = v; O.reply = { why: WHY, know: KNOW, goal: GOAL }[d.pick]().find(x => x[0] === v)[2]; }
  const y = $('begin').scrollTop; drawStart(true); $('begin').scrollTop = y;
});
