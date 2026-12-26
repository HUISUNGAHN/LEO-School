/* 아바타: 얼굴, 머리, 옷을 골라 만든다. 그림은 모두 여기에서 직접 그린다.
   값은 '피부-머리 모양-머리 색-눈-입-안경-모자-옷-옷 색-바탕'처럼 번호를 이은 글이다. */
const SKIN = ['#ffe0c7', '#f5c9a0', '#dfa676', '#bd7f54', '#8f5838', '#623d29'], HAIRC = ['#2b2320', '#5a3825', '#8d5a34', '#d9a441', '#c4562c', '#9aa0a6', '#3f7fd1', '#e07aa8'];
const CLOTHC = ['#43a000', '#1480c4', '#d0396b', '#f0a500', '#7a4fd0', '#e8434f', '#3b4652', '#f4f4f4'], BACK = ['#ddf4ff', '#d7ffb8', '#ffe9b8', '#ffdfe9', '#e6defc', '#dfe5ea'];
const AV = [['피부', 'Skin', 6], ['머리', 'Hair', 9], ['머리 색', 'Hair colour', 8], ['눈', 'Eyes', 5], ['입', 'Mouth', 5], ['안경', 'Glasses', 4], ['모자', 'Hat', 6], ['옷', 'Clothes', 6], ['옷 색', 'Clothes colour', 8], ['바탕', 'Background', 6]];
const AV0 = '1-1-0-0-0-0-0-0-1-0';
const avParts = s => { const a = String(s || AV0).split('-'); return AV.map(([, , n], i) => { const v = parseInt(a[i], 10); return v >= 0 && v < n ? v : 0; }); };
const avRandom = () => AV.map(([, , n], i) => i === 5 || i === 6 ? (Math.random() < .6 ? 0 : Math.floor(Math.random() * n)) : Math.floor(Math.random() * n)).join('-');
const HAIR = [   // [머리 뒤쪽, 앞쪽]
  c => ['', ''],
  c => ['', `<path d="M33 53c-3-22 9-34 27-34s31 11 27 34c-3-9-7-14-12-16-9 4-23 4-31-1-5 3-8 9-11 17z" fill="${c}"/>`],
  c => [`<path d="M29 52c0-24 13-35 31-35s31 11 31 35v23q-1 6-7 6H36q-6 0-7-6z" fill="${c}"/>`, `<path d="M34 54c-1-19 9-32 26-32s27 13 26 32c-6-4-9-9-11-15-9 6-21 8-30 5-4 3-8 6-11 10z" fill="${c}"/>`],
  c => [`<path d="M28 52c0-24 13-35 32-35s32 11 32 35c0 18 5 30 3 45H25c-2-15 3-27 3-45z" fill="${c}"/>`, `<path d="M33 56c-2-21 9-34 27-34s29 13 27 34c-3-12-12-20-27-25-14 5-23 13-27 25z" fill="${c}"/>`],
  c => [`<g fill="${c}"><circle cx="35" cy="46" r="13"/><circle cx="85" cy="46" r="13"/><circle cx="31" cy="60" r="10"/><circle cx="89" cy="60" r="10"/></g>`, `<g fill="${c}"><circle cx="40" cy="33" r="12"/><circle cx="53" cy="26" r="12"/><circle cx="67" cy="26" r="12"/><circle cx="80" cy="33" r="12"/></g>`],
  c => [`<circle cx="60" cy="13" r="12" fill="${c}"/>`, `<path d="M33 53c-3-22 9-33 27-33s30 11 27 33c-4-13-13-19-27-19s-23 6-27 19z" fill="${c}"/>`],
  c => ['', `<path d="M33 52L29 34l10 2-3-15 13 8 5-16 10 13 11-11 2 15 13-4-6 13 9 2-7 11c-3-7-7-11-12-13H44c-5 2-9 6-11 13z" fill="${c}"/>`],
  c => [`<g fill="${c}"><path d="M32 40C14 38 10 56 15 78q3 8 9 1c4-9 4-18 12-24z"/><path d="M88 40c18-2 22 16 17 38q-3 8-9 1c-4-9-4-18-12-24z"/></g>`, `<path d="M33 53c-3-22 9-34 27-34s30 12 27 34c-5-6-9-13-10-20-10 5-24 5-34 0-1 7-5 14-10 20z" fill="${c}"/><g fill="#ff7a8a"><circle cx="32" cy="45" r="4"/><circle cx="88" cy="45" r="4"/></g>`],
  c => ['', `<path d="M33 52c-3-21 9-34 28-33 17 0 29 11 26 33-2-8-5-13-8-15-15 1-28-3-36-9-1 9-6 14-10 24z" fill="${c}"/>`],
];
const EYE = [
  x => `<circle cx="${x}" cy="56" r="3.600" fill="#2b2320"/>`,
  x => `<circle cx="${x}" cy="56" r="5.600" fill="#2b2320"/><circle cx="${x + 1.8}" cy="53.800" r="1.900" fill="#fff"/>`,
  x => `<path d="M${x - 5} 57.500q5-6.500 10 0" fill="none" stroke="#2b2320" stroke-width="2.800" stroke-linecap="round"/>`,
  x => x < 60 ? `<circle cx="${x}" cy="56" r="3.800" fill="#2b2320"/>` : `<path d="M${x - 5} 56h10" stroke="#2b2320" stroke-width="2.800" stroke-linecap="round"/>`,
  x => `<ellipse cx="${x}" cy="56" rx="6" ry="5" fill="#fff"/><circle cx="${x}" cy="56" r="3.200" fill="#3a6b35"/><path d="M${x - 6} 52.500q6-4 12 0" fill="none" stroke="#2b2320" stroke-width="2.200" stroke-linecap="round"/>`,
];
const MOUTH = ['<path d="M51 69q9 8 18 0" fill="none" stroke="#7a3022" stroke-width="2.800" stroke-linecap="round"/>', '<path d="M50 67.500h20q-1 11-10 11t-10-11z" fill="#8c2f2a"/><path d="M52.500 67.500h15v3h-15z" fill="#fff"/>', '<path d="M55 71h10" stroke="#7a3022" stroke-width="2.800" stroke-linecap="round"/>', '<path d="M52 70q9 5 16-3" fill="none" stroke="#7a3022" stroke-width="2.800" stroke-linecap="round"/>', '<path d="M51 68q9 7 18 0" fill="none" stroke="#7a3022" stroke-width="2.600" stroke-linecap="round"/><path d="M57 71.500h7v4q-3.500 4-7 0z" fill="#f2788a"/>'];
const GLASS = ['', '<g fill="#ffffff40" stroke="#33404a" stroke-width="2.400"><circle cx="48" cy="56" r="9"/><circle cx="72" cy="56" r="9"/><path d="M57 55q3-2 6 0M39 54l-6-2M81 54l6-2" fill="none"/></g>', '<g fill="#ffffff40" stroke="#c0392b" stroke-width="2.600"><rect x="38" y="49" width="19" height="14" rx="3"/><rect x="63" y="49" width="19" height="14" rx="3"/><path d="M57 54h6M38 54l-5-2M82 54l5-2" fill="none"/></g>', '<path d="M36 50h48v5q-1 9-11 9-9 0-11-8h-4q-2 8-11 8-10 0-11-9z" fill="#20262c"/><path d="M41 53l5 0-4 6z" fill="#fff" opacity=".45"/>'];
const HAT = (c) => ['', `<path d="M31 41c0-17 12-26 29-26s29 9 29 26z" fill="${c}"/><path d="M60 41h42q-3-8-17-8z" fill="${c}"/><path d="M60 41h42q-3-8-17-8z" fill="#0003"/>`, `<path d="M31 40c0-18 12-28 29-28s29 10 29 28z" fill="${c}"/><rect x="28" y="35" width="64" height="11" rx="5.500" fill="${c}"/><rect x="28" y="35" width="64" height="11" rx="5.500" fill="#fff" opacity=".35"/><circle cx="60" cy="10" r="6" fill="#fff"/>`, `<path d="M31 56c-3-27 10-40 29-40s32 13 29 40" fill="none" stroke="#33404a" stroke-width="5"/><rect x="25" y="49" width="10" height="18" rx="5" fill="${c}"/><rect x="85" y="49" width="10" height="18" rx="5" fill="${c}"/>`, `<path d="M42 27l-3-17 12 7 9-11 9 11 12-7-3 17z" fill="#ffc800" stroke="#d79d00" stroke-width="1.500" stroke-linejoin="round"/>`, `<path d="M26 97c-3-18 1-32 3-46C31 27 43 15 60 15s29 12 31 36c2 14 6 28 3 46zM60 29c-15 0-23 11-23 27s9 26.500 23 26.500 23-10.500 23-26.500-8-27-23-27z" fill="${c}" fill-rule="evenodd"/>`];
const CLOTH = c => { const dark = '#0000002b', body = `<path d="M16 122c0-21 14-31 31-33h26c17 2 31 12 31 33z" fill="${c}"/>`; return [
  body + `<path d="M47 89q13 12 26 0" fill="none" stroke="${dark}" stroke-width="3"/>`,
  body + `<path d="M42 88c2 14 34 14 36 0l6 4c-5 18-43 18-48 0z" fill="${dark}"/><path d="M52 104v10M68 104v10" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>`,
  body + '<path d="M22 104h76M17 114h86" stroke="#ffffffb0" stroke-width="4.500"/>',
  `<path d="M16 122c0-21 14-31 31-33h26c17 2 31 12 31 33z" fill="#f3efe6"/><path d="M40 122v-20h40v20zM41 90l4 14M79 90l-4 14" fill="${c}" stroke="${c}" stroke-width="7"/><circle cx="44" cy="104" r="2.500" fill="#ffc800"/><circle cx="76" cy="104" r="2.500" fill="#ffc800"/>`,
  body + `<path d="M48 88l12 20 12-20 4 3-10 31H54L44 91z" fill="${dark}"/><path d="M50 89l10 16 10-16z" fill="#fff"/><path d="M57 97h6l2 14-5 6-5-6z" fill="#c0392b"/>`,
  body + '<path d="M60 96l3.200 6.500 7.200 1-5.200 5 1.200 7.200-6.400-3.400-6.400 3.400 1.200-7.200-5.200-5 7.200-1z" fill="#ffd13b"/>',
]; };
function avatar(s, cls = '') {
  const [sk, hs, hc, ey, mo, gl, ha, cl, cc, bg] = avParts(s), skin = SKIN[sk], [behind, front] = HAIR[hs](HAIRC[hc]), covered = ha === 5, low = ha === 1 || ha === 2;
  return `<svg class="av ${cls}" viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="${BACK[bg]}"/>${covered || (low && hs === 5) ? '' : behind}<path d="M50 74h20v17q-10 9-20 0z" fill="${skin}"/><path d="M50 82q10 7 20 0v5q-10 8-20 1z" fill="#0002"/>${CLOTH(CLOTHC[cc])[cl]}${covered ? '' : `<circle cx="34" cy="58" r="6" fill="${skin}"/><circle cx="86" cy="58" r="6" fill="${skin}"/>`}<path d="M35 50c0-18 11-26 25-26s25 8 25 26c0 21-10 33-25 33S35 71 35 50z" fill="${skin}"/><ellipse cx="43" cy="66" rx="4.500" ry="3" fill="#ff7f7f" opacity=".45"/><ellipse cx="77" cy="66" rx="4.500" ry="3" fill="#ff7f7f" opacity=".45"/>${EYE[ey](48)}${EYE[ey](72)}<path d="M58.500 62q1.500 1.500 3 0" fill="none" stroke="#0004" stroke-width="2" stroke-linecap="round"/>${MOUTH[mo]}${covered ? '' : low ? `<g clip-path="inset(38px 0 0 0)">${front}</g>` : front}${GLASS[gl]}${HAT(CLOTHC[(cc + 5) % 7])[ha]}</svg>`;
}
/* 꾸미기: 부분마다 고른 모습을 그대로 보여 주는 칸이 나온다 */
let avTab = 1;
const avEditor = s => { const p = avParts(s); return `<div class="avedit"><div class="avnow">${avatar(s, 'huge')}<button type="button" class="ghost" data-av="rand">${ico('swap')}${t('아무거나', 'Surprise me')}</button></div><div><div class="avtabs" role="group" aria-label="${t('꾸밀 곳', 'Part')}">${AV.map((x, i) => `<button type="button" data-av="t${i}" aria-pressed="${i === avTab}">${x[EN() ? 1 : 0]}</button>`).join('')}</div><div class="avopts">${Array.from({ length: AV[avTab][2] }, (_, v) => { const q = [...p]; q[avTab] = v; return `<button type="button" data-av="${avTab}:${v}" aria-pressed="${p[avTab] === v}" aria-label="${AV[avTab][EN() ? 1 : 0]} ${v + 1}">${avatar(q.join('-'))}</button>`; }).join('')}</div></div></div>`; };
// 누른 단추에 따라 바뀐 값을 돌려준다
function avPress(k, s) {
  if (k === 'rand') return avRandom();
  if (k[0] === 't') { avTab = +k.slice(1); return s; }
  const [i, v] = k.split(':').map(Number), p = avParts(s); p[i] = v; return p.join('-');
}
