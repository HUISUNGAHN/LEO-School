/* 공부 알림. 리오가 정한 시각에 알려 준다.
   - Claude 데스크톱 앱에 설치한 LEO LEARNING: Windows와 Mac의 알림. 창을 닫거나 줄여도 알림 영역(트레이)에 남아 알려 준다.
   - 브라우저(GitHub Pages): 브라우저 알림. 탭이 열려 있는 동안만 온다.
   - 캘린더 파일: 휴대전화나 컴퓨터의 캘린더가 매일 알려 준다. 이 사이트를 닫아도 온다.
   시각과 켜짐은 기기마다 다를 수 있어 이 기기에만 적는다. */
let bell = { on: false, time: '19:00', last: '', full: true, ...(local('remind') || {}) }, desk = null, install = null, wasFull = true, bellNote = '';
const saveBell = () => local('remind', bell);
const canWeb = () => !window.claude && 'Notification' in window && isSecureContext;
const canPush = () => !!desk?.notification || canWeb();
const bellText = () => {
  const s = streak(), who = C ? nameOfCourse(C.id) : '';
  return one([...(s > 1 ? [t(`${s}일 연속 기록을 지켜요! 레슨 하나면 돼요.`, `Keep your ${s}-day streak alive! One lesson is enough.`)] : []), t(`리오예요! 오늘의 ${who} 레슨이 기다리고 있어요.`, `It is LEO! Your ${who} lesson is waiting.`), t('부엉부엉! 5분만 같이 공부해요.', 'Hoo hoo! Let us study together for 5 minutes.'), t('오늘 목표까지 조금 남았어요. 리오랑 같이 채워요!', 'You are close to your daily goal. Let us finish it!')]);
};
async function push(body) {
  if (desk?.notification) return desk.notification.show({ body });
  if (!canWeb() || Notification.permission !== 'granted') throw Error('off');
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => null), o = { body, tag: 'leo', icon: 'icon.png' };
  if (reg) return reg.showNotification('LEO LEARNING', o); new Notification('LEO LEARNING', o);
}
// 버튼을 눌렀을 때만 부른다: 그래야 허락을 물을 수 있다
async function bellOn() {
  if (desk?.notification) { const r = await desk.permissions.request(['notifications', 'menu-bar']).catch(() => ({})); if (r.notifications !== 'granted') return bellFail(); tray(); }
  else if (canWeb()) { if (await Notification.requestPermission() !== 'granted') return bellFail(); await navigator.serviceWorker?.register('sw.js').catch(() => {}); }
  else return false;
  bell.on = true; bellNote = ''; saveBell(); return true;
}
function bellFail() { bell.on = false; saveBell(); bellNote = t('알림이 막혀 있어요. 앱이나 브라우저의 설정에서 LEO LEARNING의 알림을 허용해 주세요.', 'Notifications are blocked. Allow them for LEO LEARNING in your app or browser settings.'); return false; }
const icon = () => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#43a000'; x.beginPath(); x.roundRect(0, 0, 256, 256, 56); x.fill(); x.drawImage(i, 18, 18, 220, 220); ok(c.toDataURL('image/png')); }; i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(leo('hi').replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"')); });
async function tray() { try { if (await desk.permissions.state('menu-bar') !== 'granted') return; await desk.tray.set({ icon: await icon(), iconIsTemplate: false, toolTip: t(`매일 ${bell.time}에 알림`, `Reminder every day at ${bell.time}`), click: () => desk.window.show() }); } catch { /* 트레이가 없으면 창이 열려 있을 때만 알린다 */ } }
function tick() {
  const now = new Date(), today = day(now), full = points().n >= MAX;
  if (bell.on && C) {
    const due = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` >= bell.time;
    if (due && bell.last !== today) { bell.last = today; saveBell(); if ((P.days[today] || 0) < goalOf()) push(bellText()).catch(() => {}); }
    else if (bell.full && full && !wasFull && document.hidden) push(t('포인트가 가득 찼어요! 다시 레슨을 할 수 있어요.', 'Your points are full again!')).catch(() => {});
  }
  wasFull = full;
}
setInterval(tick, 20000);
/* 매일 되풀이되는 캘린더 일정 */
async function calendar() {
  const d = new Date(), z = n => String(n).padStart(2, '0'), at_ = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}T${bell.time.replace(':', '')}00`, page = window.claude ? 'https://claude.ai/artifact/S3Xp3BadGv3qn99112XCkR' : location.href.split('#')[0], name = t('LEO LEARNING 공부할 시간', 'Time for LEO LEARNING'), body = t('리오가 기다리고 있어요. 레슨 하나만 해 봐요!', 'LEO is waiting. Just one lesson!');
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LEO LEARNING//KO', 'BEGIN:VEVENT', `UID:leo-daily-${Date.now()}@leo-learning`, `DTSTAMP:${d.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${at_}`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${name}`, `DESCRIPTION:${body}`, `URL:${page}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${body}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  const ok = () => { bellNote = t('캘린더 파일을 받았어요. 파일을 열어 일정을 추가하면 매일 그 시각에 알려 줘요.', 'Open the downloaded file and add the event. Your calendar will remind you every day.'); };
  if (window.claude) { const s = await use('downloads'); if (!s) { bellNote = t('이 화면에서는 파일을 받을 수 없어요.', 'Downloads are not available here.'); return; } try { await s.save({ filename: 'leo-learning.ics', data: new Blob([text], { type: 'text/calendar' }) }); ok(); } catch { bellNote = t('파일을 받지 않았어요.', 'The file was not saved.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = 'leo-learning.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); ok();
}
/* 알림 고르기 칸. 시작 화면과 알림 창이 함께 쓴다. */
const bellHtml = () => `<div class="bell"><label>${t('매일 알려 줄 시각', 'Remind me every day at')} <input type="time" data-bell-time value="${bell.time}" required></label>
  ${canPush() ? `<button class="big" data-bell="${bell.on ? 'off' : 'on'}">${bell.on ? t('알림 끄기', 'Turn off') : t('알림 켜기', 'Turn on reminders')}</button>${bell.on ? `<button class="ghost" data-bell="test">${t('지금 한번 보내 보기', 'Send a test')}</button>` : ''}<small>${desk?.notification ? t('리오가 이 컴퓨터의 알림으로 알려 줘요. 앱을 켜 두어야 와요.', 'LEO uses this computer\'s notifications. Keep the app running.') : t('브라우저 알림은 이 탭이 열려 있을 때만 와요.', 'Browser notifications arrive only while this tab is open.')}</small>` : install ? `<button class="big" data-bell="${install === 'installed' ? 'open' : 'install'}">${install === 'installed' ? t('앱에서 알림 켜기', 'Open the app') : t('컴퓨터 앱으로 설치하고 알림 받기', 'Install the app for reminders')}</button><small>${t('설치한 앱에서 알림을 켜면 Windows나 Mac의 알림으로 와요.', 'Turn reminders on inside the installed app to get system notifications.')}</small>` : `<small>${t('이 화면에서는 바로 알림을 보낼 수 없어요. 캘린더에 넣거나, Claude 데스크톱 앱에서 이 페이지를 앱으로 설치해 주세요.', 'This view cannot send notifications. Use your calendar, or install this page as an app from the Claude desktop app.')}</small>`}
  <button class="ghost" data-bell="cal">${t('캘린더에 매일 알림 넣기', 'Add a daily calendar reminder')}</button>${bellNote ? `<p class="near" role="status">${esc(bellNote)}</p>` : ''}</div>`;
function bellBox() {
  $('bell').innerHTML = `<form method="dialog"><header><h2>${t('공부 알림', 'Reminders')}</h2><button aria-label="${t('닫기', 'Close')}">${ico('x')}</button></header><div class="term">${leo('hi')}<div><p>${t('시간이 되면 제가 알려 줄게요!', 'I will remind you when it is time!')}</p></div></div>${bellHtml()}</form>`;
  if (!$('bell').open) $('bell').showModal();
}
const bellPaint = () => { if ($('bell').open) bellBox(); else if (O) drawStart(); if (C) rail(); };
document.addEventListener('change', e => { if ('bellTime' in e.target.dataset && e.target.value) { bell.time = e.target.value; const n = new Date(); bell.last = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}` >= bell.time ? day(n) : ''; saveBell(); if (desk?.tray && bell.on) tray(); if (C) rail(); } });
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-bell]'); if (!b) return; e.preventDefault();
  const k = b.dataset.bell;
  if (k === 'box') return bellBox();
  if (k === 'on') await bellOn();
  if (k === 'off') { bell.on = false; bellNote = ''; saveBell(); desk?.tray?.remove().catch(() => {}); }
  if (k === 'test') { try { await push(bellText()); bellNote = t('보냈어요. 안 보이면 컴퓨터의 알림 설정과 방해 금지를 확인해 주세요.', 'Sent. If you do not see it, check your notification settings.'); } catch { bellFail(); } }
  if (k === 'cal') await calendar();
  if (k === 'install' || k === 'open') { const r = await (k === 'open' ? desk.install.open?.() : desk.install.request())?.catch?.(() => 'failed'); if (r === 'installed') { install = 'installed'; bellNote = t('설치하고 있어요. 새 앱을 열어 알림을 켜 주세요.', 'Installing. Open the new app and turn reminders on.'); } else if (r === 'failed' || r === 'unavailable') bellNote = t('설치하지 못했어요. 캘린더 알림을 써 보세요.', 'It could not be installed. Try the calendar reminder.'); }
  bellPaint();
});
use('desktop').then(async d => {
  if (!d) return; desk = d;
  if (d.notification) { icon().then(x => d.app.dock.setIcon(x)).catch(() => {}); if (bell.on) tray(); }
  else { const s = await d.install?.state().catch(() => ''); if (s === 'available' || s === 'installed') install = s; }
  if (O?.step === 'bell' || $('bell').open) bellPaint();
});
