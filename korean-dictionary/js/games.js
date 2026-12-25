/* 대결: 체스, 체커스, 럼미를 AI와 겨룬다. 규칙과 AI는 engines.js에 있다. */
const GAMES = ['chess', 'checkers', 'rummy'];
const setting = { chess: { level: 1, side: 'w' }, checkers: { level: 1, side: 'w' }, rummy: { level: 1, side: 'w' }, ...(local('games') || {}) };
let G = null, turnNo = 0;   // G는 지금 하는 판, turnNo는 늦게 끝난 AI의 생각을 버리기 위한 번호
const LEVELS = () => [t('쉬움', 'Easy'), t('보통', 'Medium'), t('어려움', 'Hard'), t('고수', 'Expert')];
const other = s => s === 'w' ? 'b' : 'w';
const RULES = {
  chess: () => t('상대 왕을 피할 곳 없이 공격하면(체크메이트) 이깁니다. 말을 누르면 갈 수 있는 칸이 점으로 보입니다.', 'Attack the enemy king so that it cannot escape (checkmate). Tap a piece to see where it can go.'),
  checkers: () => t('대각선 앞으로 한 칸씩 움직이고, 상대 말을 뛰어넘어 잡습니다. 잡을 수 있으면 꼭 잡아야 합니다. 끝줄에 닿으면 킹이 됩니다. 상대의 말이나 둘 수가 없어지면 이깁니다.', 'Move one square diagonally forward and jump over enemy pieces to capture them. If you can jump, you must. Reach the far row to become a king. You win when your opponent has no pieces or no moves.'),
  rummy: () => t('차례마다 카드를 한 장 가져오고, 묶음을 내려놓고, 한 장을 버립니다. 같은 숫자 3~4장이나 같은 무늬로 이어지는 3장 이상이 묶음입니다. 손을 먼저 비우면 이깁니다. 에이스는 1로만 씁니다.', 'Each turn: draw a card, lay down melds if you can, then discard one card. A meld is 3 or 4 cards of one rank, or 3 or more in order in one suit. Empty your hand first to win. The ace is always low.'),
};
function startGame(g) {
  turnNo++; const s = setting[g];
  G = g === 'chess' ? { g, p: Chess.parse(Chess.START), seen: [], past: [], log: [], me: s.side, sel: '', last: [] } : g === 'checkers' ? { g, b: Checkers.start(), turn: 1, me: s.side === 'w' ? 1 : -1, sel: '', last: [], quiet: 0, past: [], log: [] } : { g, r: Rummy.deal(), sel: [], log: [] };
  G.level = s.level; G.over = null; G.ask = null;
  if (g === 'chess') G.seen = [Chess.posKey(G.p)];
  if (g === 'rummy' && s.side === 'b') G.r.turn = 2;
  drawPlay(); aiTurn();
}
const myTurn = () => G && !G.over && (G.g === 'chess' ? G.p.turn === G.me : G.g === 'checkers' ? G.turn === G.me : G.r.turn === 1);
// 체커스 AI와 규칙은 위로 가는 쪽이 1이다. 검은 말을 고르면 판을 돌려서 보여 준다.
function endGame(who, why) {
  G.over = { who, why }; const r = P.play[G.g] || [0, 0, 0]; r[who === 'me' ? 0 : who === 'ai' ? 1 : 2]++; P.play = { ...P.play, [G.g]: r };
  P.log = [...P.log, { at: Date.now(), game: G.g, who, level: G.level, xp: 0 }].slice(-200); saveP();
}
function chessMove(m) {
  G.past.push({ p: G.p, seen: G.seen, last: G.last, n: G.log.length }); G.log = [...G.log, Chess.san(G.p, m)]; G.p = Chess.play(G.p, m); G.seen = [...G.seen, Chess.posKey(G.p)]; G.last = [sqName(m.from), sqName(m.to)]; G.sel = ''; G.ask = null;
  const st = Chess.status(G.p, G.seen), W = { mate: t('체크메이트', 'Checkmate'), stalemate: t('둘 수가 없어 비김', 'Stalemate'), material: t('메이트할 말이 부족해 비김', 'Not enough pieces to win'), fifty: t('50수 규칙으로 비김', 'Draw by the fifty-move rule'), repeat: t('같은 모양이 세 번 나와 비김', 'Draw by repetition') };
  if (W[st]) endGame(st === 'mate' ? (G.p.turn === G.me ? 'ai' : 'me') : 'draw', W[st]);
}
function discMove(m) {
  const man = Math.abs(G.b[m.from]) === 1;
  G.past.push({ b: G.b, turn: G.turn, last: G.last, quiet: G.quiet, n: G.log.length }); G.log = [...G.log, names([m.from, ...m.path]).join(m.took.length ? ' × ' : ' – ')]; G.b = Checkers.play(G.b, m); G.last = names([m.from, m.path.at(-1)]); G.turn = -G.turn; G.sel = ''; G.quiet = m.took.length || man ? 0 : G.quiet + 1;
  if (!Checkers.moves(G.b, G.turn).length) endGame(G.turn === G.me ? 'ai' : 'me', G.b.some(v => v * G.turn > 0) ? t('더 둘 수가 없음', 'No legal moves') : t('말을 모두 잡음', 'All pieces captured'));
  else if (G.quiet >= 80) endGame('draw', t('오래 잡은 말이 없어 비김', 'Draw: no captures for a long time'));
}
const rummyEnd = () => { const r = G.r; if (r.win == null || G.over) return; endGame(r.win === 1 ? 'me' : r.win === 2 ? 'ai' : 'draw', r.dry ? t(`카드 더미가 떨어짐. 남은 점수는 나 ${Rummy.dead(r.hand[1])}, AI ${Rummy.dead(r.hand[2])}`, `The stock ran out. Points left: you ${Rummy.dead(r.hand[1])}, AI ${Rummy.dead(r.hand[2])}`) : t('손을 모두 비움', 'Hand is empty')); };
function aiTurn() {
  if (!G || G.over || myTurn()) return; const no = ++turnNo;
  setTimeout(() => {   // 화면을 먼저 그린 뒤에 생각한다
    if (no !== turnNo || !G) return;
    if (G.g === 'chess') chessMove(Chess.best(G.p, G.level, G.seen));
    else if (G.g === 'checkers') discMove(Checkers.best(G.b, G.turn, G.level));
    else {
      const n = G.r.melds.length, top = G.r.pile.at(-1), said = Rummy.ai(G.r, G.level), W = { pile: t(`버린 ${top ? cName(top) : ''} 가져옴`, `took ${top ? cName(top) : ''} from the discards`), stock: t('더미에서 가져옴', 'drew from the stock'), meld: t('묶음을 내려놓음', 'laid a meld'), add: t('카드를 붙임', 'added a card'), toss: t(`${cName(G.r.pile.at(-1) || top || '1S')} 버림`, `discarded ${cName(G.r.pile.at(-1) || top || '1S')}`) };
      G.log = [...G.log, 'AI: ' + said.map(x => W[x]).join(', ')]; G.newMelds = n; rummyEnd();
    }
    drawPlay();
  }, G.g === 'rummy' ? 700 : 350);
}
function status_() {
  if (G.over) return { me: t('이겼어요!', 'You win!'), ai: t('AI가 이겼어요.', 'The AI wins.'), draw: t('비겼어요.', 'It is a draw.') }[G.over.who] + ` ${G.over.why}.`;
  if (!myTurn()) return t('AI가 생각하는 중이에요', 'The AI is thinking');
  if (G.g === 'chess') return Chess.inCheck(G.p) ? t('체크! 왕을 지키세요', 'Check! Save your king') : t('내 차례예요', 'Your turn');
  if (G.g === 'checkers') return Checkers.moves(G.b, G.turn)[0].took.length ? t('내 차례예요. 꼭 잡아야 해요', 'Your turn. You must jump') : t('내 차례예요', 'Your turn');
  return G.r.phase === 'draw' ? t('더미나 버린 카드에서 한 장 가져오세요', 'Draw from the stock or the discard pile') : t('묶음을 내려놓거나, 한 장을 골라 버리세요', 'Lay down melds, or choose one card to discard');
}
function boardOf() {
  const chess = G.g === 'chess', flip = chess ? G.me === 'b' : G.me === -1, mine_ = myTurn();
  const ms = mine_ ? chess ? Chess.moves(G.p) : Checkers.moves(G.b, G.turn) : [], to = m => chess ? m.to : m.path.at(-1), from = G.sel ? ms.filter(m => sqName(m.from) === G.sel) : [];
  const spots = new Set(from.map(to)), can = new Set(ms.map(m => m.from)), base = chess ? chessCell(G.p.b) : discCell(G.b), check_ = chess && Chess.inCheck(G.p) ? G.p.b.indexOf(G.p.turn === 'w' ? 'K' : 'k') : -1;
  const cell = i => { const [h, l] = base(i); return [h + (spots.has(i) ? `<em class="${h ? 'ring' : 'dot'}"></em>` : '') + (!chess && can.has(i) && !G.sel ? '<em class="may"></em>' : '') + (i === check_ ? '<em class="chk"></em>' : ''), l + (spots.has(i) ? t(', 갈 수 있음', ', can move here') : '')]; };
  return boardHtml(cell, { sel: G.sel, tap: true, hl: G.last, flip });
}
function rummyHtml() {
  const r = G.r, mine_ = myTurn(), draw_ = mine_ && r.phase === 'draw', play_ = mine_ && r.phase === 'play', top = r.pile.at(-1), sel = G.sel, meld = Rummy.isMeld(sel);
  return `<div class="table"><div class="foe"><span>AI</span><p>${r.hand[2].map(() => '<span class="card-p back"></span>').join('')}</p><small>${t(`${r.hand[2].length}장`, `${r.hand[2].length} cards`)}</small></div>
  <div class="piles"><button data-draw="stock" ${draw_ ? '' : 'disabled'}><span class="card-p back"></span><small>${t(`더미 ${r.stock.length}장`, `Stock (${r.stock.length})`)}</small></button><button data-draw="pile" ${draw_ && top ? '' : 'disabled'}>${top ? cardHtml(top) : '<span class="card-p none"></span>'}<small>${t('버린 카드', 'Discards')}</small></button></div>
  <div class="melds">${r.melds.map((m, i) => { const ok = play_ && sel.length === 1 && Rummy.fits(m.c, sel[0]); return `<button data-meld="${i}" class="${ok ? 'fit' : ''}" ${ok ? '' : 'disabled'} aria-label="${m.c.map(cName).join(' ')}">${m.c.map(c => cardHtml(c)).join('')}<small>${m.by === 1 ? t('나', 'You') : 'AI'}</small></button>`; }).join('') || `<p class="empty">${t('내려놓은 묶음이 여기에 놓입니다.', 'Melds appear here.')}</p>`}</div>
  <div class="hand">${r.hand[1].map(c => cardHtml(c, { act: 'card', on: sel.includes(c) })).join('')}</div>
  <div class="acts"><button class="big" data-g="lay" ${play_ && meld ? '' : 'disabled'}>${t('묶음 내려놓기', 'Lay down meld')}</button><button class="big red" data-g="toss" ${play_ && sel.length === 1 && !(sel[0] === r.from && r.hand[1].length > 1) ? '' : 'disabled'}>${t('버리기', 'Discard')}</button></div>
  ${play_ && sel.length === 1 && sel[0] === r.from && r.hand[1].length > 1 ? `<p class="near">${t('방금 버린 더미에서 가져온 카드는 바로 버릴 수 없어요.', 'You cannot discard the card you just took from the discard pile.')}</p>` : ''}</div>`;
}
const record = g => { const [w, l, d] = P.play[g] || [0, 0, 0]; return t(`${w}승 ${l}패 ${d}무`, `${w} won, ${l} lost, ${d} drawn`); };
function options(g) {
  const s = setting[g], sides = g === 'chess' ? [t('백 (먼저)', 'White (first)'), t('흑', 'Black')] : g === 'checkers' ? [t('빨강 (먼저)', 'Red (first)'), t('검정', 'Black')] : [t('내가 먼저', 'I go first'), t('AI 먼저', 'AI goes first')];
  return `<div class="pickrow" role="group" aria-label="${t('난이도', 'Difficulty')}">${LEVELS().map((x, i) => `<button data-level="${i}" data-for="${g}" aria-pressed="${s.level === i}">${x}</button>`).join('')}</div><div class="pickrow" role="group" aria-label="${t('먼저 두기', 'Side')}">${sides.map((x, i) => `<button data-side="${'wb'[i]}" data-for="${g}" aria-pressed="${s.side === 'wb'[i]}">${x}</button>`).join('')}</div>`;
}
function drawPlay() {
  if (!G) {
    $('play').innerHTML = `<h2 class="title">${t('AI와 대결', 'Play against the AI')}</h2><div class="games">${GAMES.map((g, i) => `<article class="game c${i + 1}"><header><i>${LANG[g][2]}</i><div><h3>${esc(nameOfCourse(g))}</h3><small>${record(g)}</small></div></header><p>${RULES[g]()}</p>${options(g)}<button class="big" data-start="${g}">${t('대결 시작', 'Play')}</button></article>`).join('')}</div>`;
    return;
  }
  const g = G.g, turn2 = [...Array(Math.ceil(G.log.length / 2)).keys()];
  $('play').innerHTML = `<div class="match-top"><button class="ghost" data-g="back">${t('게임 고르기', 'All games')}</button><h2>${esc(nameOfCourse(g))} <small>${LEVELS()[G.level]}</small></h2></div><p class="turn ${G.over ? G.over.who : myTurn() ? 'mine' : ''}" role="status">${esc(status_())}</p>
  <div class="ring ${g}"><div class="arena">${g === 'rummy' ? rummyHtml() : boardOf()}${G.ask ? `<div class="promo" role="group" aria-label="${t('무엇으로 바꿀까요', 'Promote to')}">${[...'qrbn'].map(k => `<button data-promo="${k}" aria-label="${PIECE[k]}"><b class="man ${G.me === 'w' ? 'w' : 'k'}">${GLYPH[k]}</b></button>`).join('')}</div>` : ''}</div>
  <div class="side"><div class="acts"><button class="big" data-start="${g}">${t('새 게임', 'New game')}</button>${g !== 'rummy' ? `<button class="ghost" data-g="undo" ${G.past.length > (G.me === 'w' || G.me === 1 ? 0 : 1) && (myTurn() || G.over) ? '' : 'disabled'}>${t('무르기', 'Undo')}</button>` : ''}</div><p class="rec">${record(g)}</p><details><summary>${t('난이도와 순서 바꾸기', 'Difficulty and side')}</summary>${options(g)}<small>${t('새 게임부터 적용됩니다.', 'Applies from the next game.')}</small></details><details><summary>${t('규칙', 'Rules')}</summary><p>${RULES[g]()}</p></details>
  <h3>${t('기록', 'Moves')}</h3>${G.log.length ? g === 'rummy' ? `<ol class="log one">${G.log.slice(-6).reverse().map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<ol class="log" start="${Math.max(1, turn2.length - 11)}">${turn2.slice(-12).map(i => `<li>${esc(G.log[i * 2])}<span>${esc(G.log[i * 2 + 1] || '')}</span></li>`).join('')}</ol>` : `<p class="empty">${t('아직 없어요.', 'None yet.')}</p>`}</div></div>`;
}
$('play').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.for) { const s = setting[d.for]; if (d.level) s.level = +d.level; else s.side = d.side; local('games', setting); const open = !!b.closest('details'); drawPlay(); if (open) document.querySelector('#play details').open = true; return; }
  if (d.start) { startGame(d.start); $('main').scrollTop = 0; return; }
  if (d.g === 'back') { turnNo++; G = null; return drawPlay(); }
  if (!G) return;
  if (d.g === 'undo') {   // 내 차례가 돌아올 때까지 물린다
    if (G.over) { const r = P.play[G.g]; r[G.over.who === 'me' ? 0 : G.over.who === 'ai' ? 1 : 2]--; saveP(); G.over = null; }
    do { const o = G.past.pop(); G.log = G.log.slice(0, o.n); delete o.n; Object.assign(G, o); } while (!myTurn() && G.past.length); G.sel = ''; G.ask = null; return drawPlay();
  }
  if (!myTurn()) return;
  if (d.sq) {
    const chess = G.g === 'chess', ms = chess ? Chess.moves(G.p) : Checkers.moves(G.b, G.turn), hit = ms.filter(m => sqName(m.from) === G.sel && sqName(chess ? m.to : m.path.at(-1)) === d.sq); G.ask = null;
    if (hit.length > 1 && hit[0].q) { G.ask = hit; return drawPlay(); }
    if (hit.length) { chess ? chessMove(hit[0]) : discMove(hit.sort((x, y) => y.took.length - x.took.length)[0]); drawPlay(); return aiTurn(); }
    G.sel = G.sel !== d.sq && ms.some(m => sqName(m.from) === d.sq) ? d.sq : ''; return drawPlay();
  }
  if (d.promo) { chessMove(G.ask.find(m => m.q.toLowerCase() === d.promo)); drawPlay(); return aiTurn(); }
  const r = G.r; if (!r) return;
  if (d.draw) { Rummy.draw(r, d.draw); G.sel = r.from ? [r.from] : []; rummyEnd(); return drawPlay(); }
  if (d.card) { G.sel = G.sel.includes(d.card) ? G.sel.filter(c => c !== d.card) : [...G.sel, d.card]; return drawPlay(); }
  if (d.g === 'lay' && Rummy.lay(r, G.sel) || d.meld && Rummy.add(r, +d.meld, G.sel[0])) { G.sel = []; rummyEnd(); return drawPlay(); }
  if (d.g === 'toss' && Rummy.toss(r, G.sel[0])) { G.log = [...G.log, t('나: ', 'You: ') + t(`${cName(G.sel[0])} 버림`, `discarded ${cName(G.sel[0])}`)]; G.sel = []; rummyEnd(); drawPlay(); aiTurn(); }
});
