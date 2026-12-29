/* 웹사이트의 리더보드 저장소(Firebase Firestore). 아티팩트에서는 쓰지 않는다.
   아래 두 값은 어느 프로젝트인지 알리는 공개 값이고 비밀번호가 아니다. 무엇을 쓸 수 있는지는 firebase/firestore.rules가 정한다.
   - names/<아이디>: 아이디의 주인
   - seats/<주>_<리그>: 이번 주에 들어온 사람 수
   - rows/<주>_<이용자>: 한 사람의 한 주. 아이디, 아바타, XP만 담는다. 이름과 생년월일은 보내지 않는다. */
const FIRE = { key: '', project: '' };
const LIVE = !window.claude, OPEN = LIVE && !!FIRE.key && !!FIRE.project, SITE_URL = 'https://huisungahn.github.io/LEO-School/';
let fire = LIVE && local('fire') || {};   // { uid, id, refresh, exp, name 차지한 아이디, sent 마지막으로 보낸 줄 }
const keepFire = o => { fire = { ...fire, ...o }; local('fire', fire); };
async function call(url, opt) {
  const r = await fetch(url, opt), o = await r.json().catch(() => ({})), e = Array.isArray(o) ? o[0]?.error : o.error;
  if (!r.ok) throw Object.assign(Error(e?.message || r.status), { status: r.status });
  return o;
}
// 가입 화면이 없는 익명 로그인. 이 브라우저만의 번호를 받는다.
let signing = null;
const token = () => fire.id && fire.exp > Date.now() + 6e4 ? Promise.resolve(fire.id) : signing ||= sign().finally(() => { signing = null; });
async function sign() {
  if (fire.refresh) {
    try {
      const o = await call(`https://securetoken.googleapis.com/v1/token?key=${FIRE.key}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: fire.refresh }) });
      keepFire({ uid: o.user_id, id: o.id_token, refresh: o.refresh_token, exp: Date.now() + o.expires_in * 1000 }); return fire.id;
    } catch (e) { if (!/TOKEN|USER/.test(e.message)) throw e; keepFire({ uid: '', id: '', refresh: '', name: '', sent: '' }); }
  }
  const o = await call(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIRE.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
  keepFire({ uid: o.localId, id: o.idToken, refresh: o.refreshToken, exp: Date.now() + o.expiresIn * 1000 }); return fire.id;
}
const ROOT = `projects/${FIRE.project}/databases/(default)/documents`;
const packDoc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) }]));
const unpackDoc = d => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, 'integerValue' in v ? +v.integerValue : v.stringValue]));
const store_ = async (path, body, method = body ? 'POST' : 'GET') => { const id = await token(); return call(`https://firestore.googleapis.com/v1/${ROOT}${path}`, { method, headers: { Authorization: `Bearer ${id}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); };
const readDoc = path => store_(`/${path}`).then(d => ({ ...unpackDoc(d), time: d.updateTime }), e => { if (e.status === 404) return null; throw e; });
const commit = writes => store_(':commit', { writes });
const write = (path, o, currentDocument) => ({ update: { name: `${ROOT}/${path}`, fields: packDoc(o) }, currentDocument });
const refused = e => [400, 403, 409].includes(e.status);   // 남이 먼저 썼거나 규칙에 어긋난 때

const nameId = h => docId(h.normalize('NFC').toLowerCase());
// 아이디를 차지한다. 다른 사람이 쓰고 있으면 false
async function claimName(h) {
  await token(); if (fire.name === h) return true;
  const id = nameId(h), old = fire.name && nameId(fire.name);
  if (id !== old) {
    try { await commit([write(`names/${id}`, { uid: fire.uid }, { exists: false }), ...(old ? [{ delete: `${ROOT}/names/${old}` }] : [])]); }
    catch (e) { if (!refused(e)) throw e; const d = await readDoc(`names/${id}`); if (!d) throw e; if (d.uid !== fire.uid) return false; }
  }
  keepFire({ name: h }); return true;
}
// 이번 주 자리를 하나 받는다. 자리 번호 s를 25로 나눈 몫이 무리다. 여럿이 한꺼번에 들어오면 다시 해 본다.
async function takeSeat(w, lg, face) {
  await token();
  for (let i = 0; ; i++) {
    const seat = await readDoc(`seats/${w}_${lg}`), s = seat?.n || 0;
    try {
      await commit([write(`seats/${w}_${lg}`, { n: s + 1 }, seat ? { updateTime: seat.time } : { exists: false }), write(`rows/${w}_${fire.uid}`, { w, lg, s, k: `${w}_${lg}_${Math.floor(s / ROOM)}`, ...face }, { exists: false })]);
      return s;
    } catch (e) {
      if (!refused(e)) throw e;
      const had = await readDoc(`rows/${w}_${fire.uid}`); if (had?.lg === lg) return had.s;   // 이미 들어와 있다
      if (i > 7) throw e; await new Promise(r => setTimeout(r, 200 + Math.random() * 600 * (i + 1)));
    }
  }
}
const sendRow = (w, face) => store_(`/rows/${w}_${fire.uid}?currentDocument.exists=true&${['h', 'av', 'x'].map(k => `updateMask.fieldPaths=${k}`).join('&')}`, { fields: packDoc(face) }, 'PATCH');
const readRows = async (w, lg, g) => (await store_(':runQuery', { structuredQuery: { from: [{ collectionId: 'rows' }], where: { fieldFilter: { field: { fieldPath: 'k' }, op: 'EQUAL', value: { stringValue: `${w}_${lg}_${g}` } } }, limit: ROOM } }))
  .filter(x => x.document).map(x => { const v = unpackDoc(x.document); return { id: x.document.name.split('_').at(-1), h: String(v.h || '').slice(0, 12), av: v.av, x: v.x || 0, s: v.s || 0 }; }).sort((a, b) => b.x - a.x || a.s - b.s);
