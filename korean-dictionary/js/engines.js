/* 체스, 체커스, 럼미의 규칙과 AI. 화면과 떨어져 있어 따로 시험할 수 있다. */

/* 체스: 판은 64칸 줄이고 0이 a8, 63이 h1이다. 큰 글자가 흰 말, 작은 글자가 검은 말이다. */
const Chess = (() => {
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const sq = i => 'abcdefgh'[i & 7] + (8 - (i >> 3)), idx = s => (8 - s[1]) * 8 + 'abcdefgh'.indexOf(s[0]);
  const white = p => p !== '.' && p < 'a', side = p => p === '.' ? '' : p < 'a' ? 'w' : 'b', foe = c => c === 'w' ? 'b' : 'w';
  function parse(fen) {
    const [b, turn, castle, ep, half, full] = fen.split(' ');
    return { b: [...b.replace(/\d/g, n => '.'.repeat(n)).replaceAll('/', '')], turn, castle: castle === '-' ? '' : castle, ep: ep === '-' ? -1 : idx(ep), half: +half || 0, full: +full || 1 };
  }
  const fen = p => { let s = ''; for (let r = 0; r < 8; r++) s += (r ? '/' : '') + p.b.slice(r * 8, r * 8 + 8).join('').replace(/\.+/g, m => m.length); return `${s} ${p.turn} ${p.castle || '-'} ${p.ep < 0 ? '-' : sq(p.ep)} ${p.half} ${p.full}`; };
  const D = { n: [-17, -15, -10, -6, 6, 10, 15, 17], b: [-9, -7, 7, 9], r: [-8, -1, 1, 8] }; D.q = D.k = [...D.b, ...D.r];
  const near = (a, b) => Math.abs((a & 7) - (b & 7)) <= 2 && b >= 0 && b < 64;   // 판 끝에서 옆줄로 넘어가지 못하게 한다
  function attacked(b, i, by) {
    const P = by === 'w' ? 'P' : 'p', c = x => by === 'w' ? x.toUpperCase() : x, up = by === 'w' ? 8 : -8;
    for (const d of [up - 1, up + 1]) if (near(i, i + d) && Math.abs(((i + d) & 7) - (i & 7)) === 1 && b[i + d] === P) return true;
    for (const d of D.n) if (near(i, i + d) && b[i + d] === c('n')) return true;
    for (const d of D.k) if (near(i, i + d) && b[i + d] === c('k')) return true;
    for (const [k, ds] of [['b', D.b], ['r', D.r]]) for (const d of ds) for (let a = i, j = i + d; near(a, j) && Math.abs((a & 7) - (j & 7)) <= 1; a = j, j += d) { if (b[j] !== '.') { if (b[j] === c(k) || b[j] === c('q')) return true; break; } }
    return false;
  }
  const king = (b, c) => b.indexOf(c === 'w' ? 'K' : 'k');
  const inCheck = (p, c = p.turn) => attacked(p.b, king(p.b, c), foe(c));
  function pseudo(p, onlyTakes) {
    const out = [], { b, turn } = p, w = turn === 'w';
    for (let i = 0; i < 64; i++) {
      if (side(b[i]) !== turn) continue;
      const k = b[i].toLowerCase(), add = (to, extra) => out.push({ from: i, to, p: k, x: b[to] === '.' ? '' : b[to].toLowerCase(), ...extra });
      if (k === 'p') {
        const up = w ? -8 : 8, last = w ? 0 : 7, home = w ? 6 : 1, push = (to, e) => { if (to >> 3 === last) for (const q of 'qrbn') add(to, { ...e, q }); else add(to, e); };
        if (b[i + up] === '.' && (!onlyTakes || (i + up) >> 3 === last)) { push(i + up); if (!onlyTakes && i >> 3 === home && b[i + 2 * up] === '.') add(i + 2 * up, { dbl: 1 }); }
        for (const d of [up - 1, up + 1]) { const to = i + d; if (Math.abs((to & 7) - (i & 7)) !== 1) continue; if (side(b[to]) === foe(turn)) push(to); else if (to === p.ep) add(to, { ep: 1, x: 'p' }); }
        continue;
      }
      const slide = k !== 'n' && k !== 'k';
      for (const d of D[k]) for (let a = i, j = i + d; near(a, j) && (k === 'n' || Math.abs((a & 7) - (j & 7)) <= 1); a = j, j += d) {
        if (side(b[j]) === turn) break;
        if (b[j] !== '.' || !onlyTakes) add(j);
        if (b[j] !== '.' || !slide) break;
      }
      if (k === 'k' && !onlyTakes && !inCheck(p)) {
        const f = foe(turn);
        if (p.castle.includes(w ? 'K' : 'k') && b[i + 1] === '.' && b[i + 2] === '.' && !attacked(b, i + 1, f)) add(i + 2, { castle: 1 });
        if (p.castle.includes(w ? 'Q' : 'q') && b[i - 1] === '.' && b[i - 2] === '.' && b[i - 3] === '.' && !attacked(b, i - 1, f)) add(i - 2, { castle: -1 });
      }
    }
    return out;
  }
  const LOSE = { 0: 'q', 7: 'k', 4: 'kq', 56: 'Q', 63: 'K', 60: 'KQ' };
  function play(p, m) {
    const b = p.b.slice(), w = p.turn === 'w';
    b[m.to] = m.q ? (w ? m.q.toUpperCase() : m.q) : b[m.from]; b[m.from] = '.';
    if (m.ep) b[m.to + (w ? 8 : -8)] = '.';
    if (m.castle) { const r = m.castle > 0 ? m.from + 3 : m.from - 4; b[m.from + m.castle] = b[r]; b[r] = '.'; }
    let castle = p.castle; for (const s of [m.from, m.to]) if (LOSE[s]) castle = [...castle].filter(c => !LOSE[s].includes(c)).join('');
    return { b, turn: foe(p.turn), castle, ep: m.dbl ? (m.from + m.to) / 2 : -1, half: m.p === 'p' || m.x ? 0 : p.half + 1, full: p.full + (w ? 0 : 1) };
  }
  const moves = (p, takes) => pseudo(p, takes).filter(m => !inCheck(play(p, m), p.turn));
  function san(p, m) {
    const all = moves(p), n = play(p, m), end = inCheck(n) ? moves(n).length ? '+' : '#' : '';
    if (m.castle) return (m.castle > 0 ? 'O-O' : 'O-O-O') + end;
    if (m.p === 'p') return (m.x ? sq(m.from)[0] + 'x' : '') + sq(m.to) + (m.q ? '=' + m.q.toUpperCase() : '') + end;
    const twin = all.filter(x => x.p === m.p && x.to === m.to && x.from !== m.from), f = sq(m.from);
    const tell = !twin.length ? '' : !twin.some(x => (x.from & 7) === (m.from & 7)) ? f[0] : !twin.some(x => x.from >> 3 === m.from >> 3) ? f[1] : f;
    return m.p.toUpperCase() + tell + (m.x ? 'x' : '') + sq(m.to) + end;
  }
  const bareKings = p => { const r = p.b.filter(x => x !== '.' && x.toLowerCase() !== 'k').map(x => x.toLowerCase()); return !r.length || (r.length === 1 && 'nb'.includes(r[0])); };
  const posKey = p => p.b.join('') + p.turn + p.castle + p.ep;
  function status(p, seen = []) {
    if (!moves(p).length) return inCheck(p) ? 'mate' : 'stalemate';
    if (bareKings(p)) return 'material';
    if (p.half >= 100) return 'fifty';
    if (seen.filter(k => k === posKey(p)).length >= 3) return 'repeat';
    return inCheck(p) ? 'check' : '';
  }
  /* AI: 말의 값과 자리를 보고 알파베타로 읽는다. 잡는 수가 남으면 조용해질 때까지 더 읽는다. */
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const PST = {
    p: '00000000 88888888 22466422 11355311 00044000 10000001 12200221 00000000', n: '01222210 13444431 24566542 24677642 24677642 24566542 13455431 01222210',
    b: '12222221 24444442 24566542 25566552 24666642 26666662 25444452 12222221', r: '44444444 56666665 34444443 34444443 34444443 34444443 34444443 44455444',
    q: '12233221 24444442 24555542 34555543 34555543 24555542 24444442 12233221', k: '21100112 21100112 21100112 21100112 32211223 43333334 66444466 67533576',
  };
  for (const k in PST) PST[k] = [...PST[k].replaceAll(' ', '')].map(x => (x - (k === 'p' ? 0 : 4)) * 7);
  function evaluate(p) {
    let s = 0, big = 0;
    for (let i = 0; i < 64; i++) { const x = p.b[i]; if (x === '.') continue; const k = x.toLowerCase(), w = x < 'a'; if (k !== 'p' && k !== 'k') big += VAL[k]; if (k !== 'k') { const v = VAL[k] + PST[k][w ? i : i ^ 56]; s += w ? v : -v; } }
    for (const w of [true, false]) { const i = king(p.b, w ? 'w' : 'b'), r = i >> 3, c = i & 7, v = big < 2600 ? 30 - 8 * (Math.abs(r - 3.5) + Math.abs(c - 3.5)) : PST.k[w ? i : i ^ 56]; s += w ? v : -v; }
    if (big < 2600 && Math.abs(s) > 300) { const a = king(p.b, 'w'), b = king(p.b, 'b'), d = Math.abs((a >> 3) - (b >> 3)) + Math.abs((a & 7) - (b & 7)), l = s > 0 ? b : a; s += Math.sign(s) * (4 * (14 - d) + 10 * (Math.abs((l >> 3) - 3.5) + Math.abs((l & 7) - 3.5))); }   // 이긴 끝내기에서는 상대 왕을 구석으로 몬다
    return p.turn === 'w' ? s : -s;
  }
  const order = (ms, first) => ms.map(m => [first && m.from === first.from && m.to === first.to && m.q === first.q ? 1e6 : (m.x ? 1000 + 10 * VAL[m.x] - VAL[m.p] : 0) + (m.q ? VAL[m.q] : 0), m]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  function think(p, { depth, ms, slack = 0, seen = [] }) {
    const until = Date.now() + ms, line = seen.slice(); let nodes = 0;
    const late = () => { if (++nodes % 512 === 0 && Date.now() > until) throw 'time'; };
    const quiet = (q, a, b, d) => { late(); const e = evaluate(q); if (e >= b || d === 0) return e; if (e > a) a = e; for (const m of order(moves(q, true))) { const v = -quiet(play(q, m), -b, -a, d - 1); if (v >= b) return v; if (v > a) a = v; } return a; };
    const search = (q, d, a, b, ply) => {
      late(); if (q.half >= 100 || bareKings(q) || line.includes(posKey(q))) return 0;
      const chk = inCheck(q); if (d <= 0 && !chk) return quiet(q, a, b, 6);
      const ms = order(moves(q)); if (!ms.length) return chk ? ply - 1e5 : 0;
      line.push(posKey(q)); try { for (const m of ms) { const v = -search(play(q, m), chk && ply < 12 ? d : d - 1, -b, -a, ply + 1); if (v >= b) return v; if (v > a) a = v; } } finally { line.pop(); }
      return a;
    };
    let all = order(moves(p)), scored = all.map(m => [m, 0]);
    try {
      for (let d = 1; d <= depth; d++) {
        const now = []; let best = -1e9;
        for (const m of all) { const v = -search(play(p, m), d - 1, -1e9, -(best - slack - 1), 1); now.push([m, v]); if (v > best) best = v; }
        scored = now.sort((x, y) => y[1] - x[1]); all = scored.map(x => x[0]); if (best > 9e4) break;
      }
    } catch (e) { if (e !== 'time') throw e; }
    return scored;
  }
  const LEVEL = [{ depth: 1, ms: 300, slack: 220, wild: .35 }, { depth: 2, ms: 500, slack: 90, wild: .1 }, { depth: 3, ms: 900, slack: 25, wild: 0 }, { depth: 5, ms: 1800, slack: 0, wild: 0 }];
  function best(p, level, seen) {
    const o = LEVEL[level], ms = moves(p); if (!ms.length) return null;
    if (Math.random() < o.wild) return ms[Math.floor(Math.random() * ms.length)];
    const s = think(p, { ...o, seen }), good = s.filter(x => x[1] >= s[0][1] - o.slack && x[1] > -9e4); return (good.length ? good[Math.floor(Math.random() * good.length)] : s[0])[0];
  }
  return { START, parse, fen, moves, pseudo, play, san, status, inCheck, attacked, best, think, sq, idx, side, white, posKey, VAL };
})();

/* 체커스(영국식·미국식 8x8): 어두운 32칸만 쓴다. 1은 아래에서 올라가는 말, -1은 위에서 내려오는 말, ±2는 킹이다. */
const Checkers = (() => {
  const start = () => Array.from({ length: 64 }, (_, i) => ((i >> 3) + (i & 7)) % 2 === 0 ? 0 : i < 24 ? -1 : i > 39 ? 1 : 0);
  const dirs = v => Math.abs(v) === 2 ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : v > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  function jumps(b, i, v, got) {
    const out = [], r = i >> 3, c = i & 7;
    for (const [dr, dc] of dirs(v)) {
      const m = (r + dr) * 8 + c + dc, to = (r + 2 * dr) * 8 + c + 2 * dc;
      if (!on(r + 2 * dr, c + 2 * dc) || b[to] !== 0 || b[m] * v >= 0 || got.includes(m)) continue;
      const crown = Math.abs(v) === 1 && to >> 3 === (v > 0 ? 0 : 7);
      const more = crown ? [] : jumps(b, to, v, [...got, m]);   // 킹이 되면 그 차례는 거기서 끝난다
      if (more.length) more.forEach(x => out.push({ path: [to, ...x.path], took: [m, ...x.took] })); else out.push({ path: [to], took: [m] });
    }
    return out;
  }
  function moves(b, me) {
    const take = [], walk = [];
    b.forEach((v, i) => {
      if (v * me <= 0) return;
      const copy = b.slice(); copy[i] = 0;
      for (const j of jumps(copy, i, v, [])) take.push({ from: i, ...j });
      if (!take.length) for (const [dr, dc] of dirs(v)) { const r = (i >> 3) + dr, c = (i & 7) + dc; if (on(r, c) && b[r * 8 + c] === 0) walk.push({ from: i, path: [r * 8 + c], took: [] }); }
    });
    return take.length ? take : walk;
  }
  function play(b, m) {
    const n = b.slice(), to = m.path.at(-1); let v = n[m.from]; n[m.from] = 0; m.took.forEach(i => n[i] = 0);
    if (Math.abs(v) === 1 && to >> 3 === (v > 0 ? 0 : 7)) v *= 2;
    n[to] = v; return n;
  }
  function value(b) {
    let s = 0, n = 0;
    b.forEach((v, i) => { if (!v) return; n++; const r = i >> 3, c = i & 7, king = Math.abs(v) === 2, up = v > 0 ? 7 - r : r; s += Math.sign(v) * (king ? 160 + 3 * (3.5 - Math.abs(r - 3.5)) : 100 + 3 * up + (up === 0 ? 8 : 0) + (c > 1 && c < 6 ? 3 : 0)); });
    return s * (1 + (24 - n) / 60);   // 앞서면 바꾸는 편이 좋다
  }
  const LEVEL = [{ depth: 1, wild: .4 }, { depth: 3, wild: .1 }, { depth: 5, wild: 0 }, { depth: 12, wild: 0 }];
  function best(b, me, level) {
    const o = LEVEL[level], ms = moves(b, me), until = Date.now() + 1200; if (!ms.length) return null;
    if (ms.length === 1) return ms[0];
    if (Math.random() < o.wild) return ms[Math.floor(Math.random() * ms.length)];
    let nodes = 0;
    const search = (b, me, d, lo, hi, ply) => {
      if (++nodes % 512 === 0 && Date.now() > until) throw 'time';
      const ms = moves(b, me); if (!ms.length) return ply - 1e5;
      if (d <= 0 && !ms[0].took.length) return me * value(b);
      for (const m of ms) { const v = -search(play(b, m), -me, d - 1, -hi, -lo, ply + 1); if (v >= hi) return v; if (v > lo) lo = v; }
      return lo;
    };
    let all = ms.sort(() => Math.random() - .5);
    try { for (let d = 1; d <= o.depth; d++) { let top = -1e9; const now = []; for (const m of all) { const v = -search(play(b, m), -me, d - 1, -1e9, -top, 1); now.push([m, v]); if (v > top) top = v; } all = now.sort((x, y) => y[1] - x[1]).map(x => x[0]); } } catch (e) { if (e !== 'time') throw e; }
    return all[0];
  }
  return { start, moves, play, value, best };
})();

/* 럼미: 두 사람이 10장씩 받는다. 카드는 '10H'처럼 숫자(1~13)와 무늬를 이은 글자이다. */
const Rummy = (() => {
  const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣' }, rank = c => +c.slice(0, -1), suit = c => c.at(-1);
  const name = c => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[rank(c)] || rank(c)) + SUIT[suit(c)], worth = c => Math.min(10, rank(c));
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const deck = () => mix([...'SHDC'].flatMap(s => Array.from({ length: 13 }, (_, i) => i + 1 + s)));
  const sort = h => [...h].sort((a, b) => suit(a).localeCompare(suit(b)) || rank(a) - rank(b));
  const isSet = c => (c.length === 3 || c.length === 4) && new Set(c.map(rank)).size === 1 && new Set(c.map(suit)).size === c.length;
  const isRun = c => { const r = c.map(rank).sort((a, b) => a - b); return c.length > 2 && new Set(c.map(suit)).size === 1 && r.every((x, i) => !i || x === r[i - 1] + 1); };
  const isMeld = c => isSet(c) || isRun(c);
  const fits = (m, c) => !m.includes(c) && isMeld([...m, c]);
  const dead = h => h.reduce((s, c) => s + worth(c), 0);
  function groups(h) {   // 손에서 만들 수 있는 모든 묶음
    const out = [];
    for (let r = 1; r < 14; r++) { const s = h.filter(c => rank(c) === r); if (s.length > 2) out.push(s); if (s.length === 4) s.forEach(x => out.push(s.filter(y => y !== x))); }
    for (const u of 'SHDC') { const s = h.filter(c => suit(c) === u).sort((a, b) => rank(a) - rank(b)); for (let i = 0; i < s.length; i++) for (let j = i + 2; j < s.length && rank(s[j]) - rank(s[i]) === j - i; j++) out.push(s.slice(i, j + 1)); }
    return out;
  }
  function split(h) {   // 남는 점수가 가장 적은 나누기
    let best = { melds: [], rest: h, dead: dead(h) };
    const gs = groups(h), go = (k, melds, rest) => { const d = dead(rest); if (d < best.dead) best = { melds, rest, dead: d }; for (let i = k; i < gs.length; i++) if (gs[i].every(c => rest.includes(c))) go(i + 1, [...melds, gs[i]], rest.filter(c => !gs[i].includes(c))); };
    go(0, [], h); return best;
  }
  const deal = () => { const d = deck(); return { hand: { 1: sort(d.splice(0, 10)), 2: sort(d.splice(0, 10)) }, pile: [d.pop()], stock: d, melds: [], turn: 1, phase: 'draw', from: '', win: null }; };
  const over = g => { for (const p of [1, 2]) if (!g.hand[p].length) g.win = p; return g.win != null; };
  function draw(g, from) {
    if (g.phase !== 'draw' || g.win != null) return false;
    if (from === 'pile') { if (!g.pile.length) return false; g.from = g.pile.pop(); g.hand[g.turn] = sort([...g.hand[g.turn], g.from]); }
    else {
      if (!g.stock.length) { const top = g.pile.pop(); g.stock = mix(g.pile); g.pile = top ? [top] : []; g.turns = (g.turns || 0) + 1; }
      if (!g.stock.length || g.turns > 1) { const a = dead(g.hand[1]), b = dead(g.hand[2]); g.win = a === b ? 0 : a < b ? 1 : 2; g.dry = true; return true; }
      g.from = ''; g.hand[g.turn] = sort([...g.hand[g.turn], g.stock.pop()]);
    }
    g.phase = 'play'; return true;
  }
  const without = (h, c) => h.filter(x => !c.includes(x));
  const lay = (g, c) => { if (g.phase !== 'play' || !isMeld(c) || !c.every(x => g.hand[g.turn].includes(x))) return false; g.hand[g.turn] = without(g.hand[g.turn], c); g.melds.push({ by: g.turn, c: isRun(c) ? sort(c) : c }); over(g); return true; };
  const add = (g, i, c) => { if (g.phase !== 'play' || !g.melds[i] || !g.hand[g.turn].includes(c) || !fits(g.melds[i].c, c)) return false; g.hand[g.turn] = without(g.hand[g.turn], [c]); const m = [...g.melds[i].c, c]; g.melds[i].c = isRun(m) ? sort(m) : m; over(g); return true; };
  function toss(g, c) {
    if (g.phase !== 'play' || g.win != null || !g.hand[g.turn].includes(c) || (c === g.from && g.hand[g.turn].length > 1)) return false;   // 버린 더미에서 가져온 카드는 바로 다시 버릴 수 없다
    g.hand[g.turn] = without(g.hand[g.turn], [c]); g.pile.push(c); g.from = ''; if (!over(g)) { g.turn = 3 - g.turn; g.phase = 'draw'; } return true;
  }
  const WILD = [.4, .18, .05, 0];
  function keep(h, c) { const o = h.filter(x => x !== c); return 3 * o.filter(x => rank(x) === rank(c)).length + 3 * o.filter(x => suit(x) === suit(c) && Math.abs(rank(x) - rank(c)) === 1).length + 1.5 * o.filter(x => suit(x) === suit(c) && Math.abs(rank(x) - rank(c)) === 2).length - worth(c) / 6; }
  function worst(g, h) { const pool = h.length > 1 ? h.filter(c => c !== g.from) : h, danger = c => g.melds.some(m => fits(m.c, c)) ? 2 : 0; return [...pool].sort((a, b) => keep(h, a) + danger(a) - keep(h, b) - danger(b))[0]; }
  function ai(g, level) {   // 한 차례를 두고 한 일을 돌려준다
    const me = g.turn, wild = WILD[level], said = [], top = g.pile.at(-1), h = g.hand[me], slip = () => Math.random() < wild;
    const use = top && (split([...h, top]).rest.includes(top) ? g.melds.some(m => fits(m.c, top)) : true);
    const src = use && !slip() ? 'pile' : 'stock'; draw(g, src); said.push(src); if (g.win != null) return said;
    if (!slip()) for (const m of split(g.hand[me]).melds) { lay(g, m); said.push('meld'); if (g.win != null) return said; }
    if (!slip()) for (let more = true; more;) { more = false; for (const c of g.hand[me]) { const i = g.melds.findIndex(m => fits(m.c, c)); if (i >= 0) { add(g, i, c); said.push('add'); if (g.win != null) return said; more = true; break; } } }
    const hand = g.hand[me], can = hand.length > 1 ? hand.filter(c => c !== g.from) : hand; toss(g, slip() ? can[Math.floor(Math.random() * can.length)] : worst(g, hand)); said.push('toss'); return said;
  }
  return { SUIT, rank, suit, name, worth, deck, sort, isSet, isRun, isMeld, fits, dead, split, groups, deal, draw, lay, add, toss, ai, worst };
})();
