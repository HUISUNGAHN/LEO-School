// 체스 문제은행 만들기: node scripts/build_chess.js 종류(best, win, n, p, b, r, q) 개수 출력파일. data/games/chess.json은 이 출력들을 종류별로 모은 것이다.
const fs = require('fs'), [, , kind, n, out] = process.argv; process.chdir(__dirname + '/..');
const files=['core','courses','learn','engines','subjects','gamelessons'];
const {Q,Chess}=new Function(`const localStorage={getItem(){return null},setItem(){}},document={getElementById:()=>({addEventListener(){}}),querySelectorAll:()=>[],querySelector:()=>null},window={},addEventListener=()=>{};`+files.map(f=>fs.readFileSync('js/'+f+'.js','utf8')).join('\n')+`;const BB=()=>{};return {Q:CHESS_Q,Chess}`)();
const set=new Map(),end=Date.now()+100000;let i=0;const los=[6,14,24,34,46];
while(set.size<+n&&Date.now()<end){const lo=los[i++%5];const q=kind==='best'?Q.best([lo]):kind==='win'?Q.win():Q.mate([kind]);
 const want={best:/is best/,win:/wins the most/}[kind]||/checkmate in one/;if(!want.test(q.q))continue;
 if(kind.length===1&&!new RegExp('^'+(kind==='p'?'[a-h]':kind.toUpperCase())).test(q.a))continue;
 const full=+q.fig.fen.split(' ')[5];
 if(kind==='best'){const p=Chess.parse(q.fig.fen),s=Chess.think(p,{depth:4,ms:900,slack:100});if(Chess.san(p,s[0][0])!==q.a||s[0][1]-s[1][1]<90)continue;}
 set.set(q.fig.fen,[q.fig.fen,q.a,...q.o]);}
fs.writeFileSync(out,JSON.stringify([...set.values()]));console.log(kind,set.size);
