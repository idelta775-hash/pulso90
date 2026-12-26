const test=require('node:test');
const assert=require('node:assert/strict');
const E=require('./engine.js');
const i=(r,c)=>r*8+c;
const pos=(entries,turn=1)=>{const b=Array(64).fill(0);for(const [r,c,p] of entries)b[i(r,c)]=p;return E.create(b,turn);};
const has=(s,p)=>E.legalMoves(s).some(m=>JSON.stringify(m.path)===JSON.stringify(p));
test('opening has 12 pieces per side and seven moves',()=>{
 const s=E.create();assert.equal(s.board.filter(p=>p===1).length,12);assert.equal(s.board.filter(p=>p===-1).length,12);assert.equal(E.legalMoves(s).length,7);
});
test('legal forward move is immutable and alternates turn',()=>{
 const s=E.create(),before=JSON.stringify(s);const n=E.apply(s,[i(5,0),i(4,1)]);
 assert.equal(n.board[i(4,1)],1);assert.equal(n.turn,-1);assert.equal(n.ply,1);assert.equal(JSON.stringify(s),before);
});
test('wrong side and light square rejected',()=>{
 const s=E.create();assert.throws(()=>E.apply(s,[i(2,1),i(3,0)]));assert.throws(()=>E.apply(s,[40,41]));
});
test('invalid board rejected',()=>{assert.throws(()=>E.create(Array(63).fill(0)));const b=Array(64).fill(0);b[0]=1;assert.throws(()=>E.create(b));assert.throws(()=>E.create(undefined,0));});
test('man cannot move backwards without capture',()=>{const s=pos([[3,2,1],[0,1,-1]]);assert(!has(s,[i(3,2),i(4,3)]));});
test('man captures backwards',()=>{const s=pos([[3,2,1],[4,3,-1]]);assert(has(s,[i(3,2),i(5,4)]));});
test('mandatory capture suppresses ordinary moves',()=>{const s=pos([[5,0,1],[5,4,1],[4,1,-1],[0,1,-1]]);assert.equal(E.legalMoves(s).length,1);assert.throws(()=>E.apply(s,[i(5,4),i(4,5)]));});
test('maximum capture filters shorter alternatives',()=>{const s=pos([[5,0,1],[7,6,1],[4,1,-1],[2,3,-1],[6,5,-1]]);assert.equal(E.legalMoves(s).length,1);assert.deepEqual(E.legalMoves(s)[0].path,[i(5,0),i(3,2),i(1,4)]);});
test('partial chain rejected; complete chain removes both',()=>{const s=pos([[5,0,1],[4,1,-1],[2,3,-1],[0,7,-1]]);assert.throws(()=>E.apply(s,[i(5,0),i(3,2)]));const n=E.apply(s,[i(5,0),i(3,2),i(1,4)]);assert.equal(n.board[i(4,1)],0);assert.equal(n.board[i(2,3)],0);assert.equal(n.board[i(1,4)],1);});
test('equal length captures allow either route',()=>{const s=pos([[5,2,1],[4,1,-1],[4,3,-1]]);assert.equal(E.legalMoves(s).length,2);});
test('flying king travels multiple empty squares',()=>{const s=pos([[5,0,2],[0,1,-1]]);assert(has(s,[i(5,0),i(1,4)]));});
test('flying king can land beyond enemy on multiple squares',()=>{const s=pos([[5,0,2],[3,2,-1]]);assert.deepEqual(E.legalMoves(s).map(m=>m.path[1]),[i(2,3),i(1,4),i(0,5)]);});
test('same captured piece cannot be jumped again or crossed',()=>{const s=pos([[4,3,2],[3,2,-1],[5,4,-1]]);assert(E.legalMoves(s).every(m=>m.captures.length===1));});
test('king cannot jump allied piece',()=>{const s=pos([[5,0,2],[4,1,1],[2,3,-1]]);assert(!E.legalMoves(s).some(m=>m.path[0]===i(5,0)&&m.path[1]===i(3,2)));});
test('promotion on last row',()=>{const s=pos([[1,2,1],[6,1,-1]]);assert.equal(E.apply(s,[i(1,2),i(0,3)]).board[i(0,3)],2);});
test('no intermediate promotion when chain exits last row',()=>{const s=pos([[2,1,1],[1,2,-1],[1,4,-1],[6,1,-1]]);const n=E.apply(s,[i(2,1),i(0,3),i(2,5)]);assert.equal(n.board[i(2,5)],1);});
test('capture ending on last row promotes',()=>{const s=pos([[2,1,1],[1,2,-1],[6,1,-1]]);assert.equal(E.apply(s,[i(2,1),i(0,3)]).board[i(0,3)],2);});
test('no pieces means opponent wins and blocks further moves',()=>{const s=pos([[3,2,1],[4,3,-1]]);const n=E.apply(s,[i(3,2),i(5,4)]);assert.equal(n.winner,1);assert.deepEqual(E.legalMoves(n),[]);assert.throws(()=>E.apply(n,[i(5,4),i(4,3)]));});
test('immobile side loses',()=>{const s=pos([[0,1,1],[7,0,-1]]);assert.equal(s.winner,-1);});
test('repetition draw after third occurrence',()=>{let s=pos([[7,0,2],[0,1,-2]]);const cycle=[[i(7,0),i(6,1)],[i(0,1),i(1,0)],[i(6,1),i(7,0)],[i(1,0),i(0,1)]];for(let j=0;j<2;j++)for(const m of cycle)s=E.apply(s,m);assert.equal(s.winner,0);assert.equal(s.reason,'repetition');});
test('quiet limit draw for kings',()=>{const s=pos([[7,0,2],[0,1,-2]]);s.quiet=79;const n=E.apply(s,[i(7,0),i(6,1)]);assert.equal(n.winner,0);assert.equal(n.reason,'quiet-limit');});
test('quiet count resets on ordinary man movement',()=>{const s=E.create();s.quiet=79;assert.equal(E.apply(s,E.legalMoves(s)[0].path).quiet,0);});
test('CPU deterministic and chooses a legal complete path',()=>{const s=E.create();const m=E.chooseMove(s);assert(has(s,m));assert.deepEqual(m,E.chooseMove(s));assert.equal(s.ply,0);});
test('CPU selects mandatory winning capture',()=>{const s=pos([[3,2,1],[4,3,-1]]);assert.equal(E.apply(s,E.chooseMove(s)).winner,1);});
test('CPU returns null on ended game',()=>{assert.equal(E.chooseMove(pos([[0,1,1]])),null);});
test('self-play maintains material, turns and valid positions',()=>{let s=E.create();for(let p=0;p<160&&s.winner===null;p++){const before=s.board.filter(Boolean).length;const legal=E.legalMoves(s);assert(legal.length);const path=E.chooseMove(s,2);const m=legal.find(m=>JSON.stringify(m.path)===JSON.stringify(path));assert(m);const n=E.apply(s,path);assert.equal(n.board.filter(Boolean).length,before-m.captures.length);assert.equal(n.turn,-s.turn);assert.equal(n.ply,s.ply+1);assert(n.board.every((v,i)=>!v||E.playable(i)));s=n;}assert(s.ply>10);});
