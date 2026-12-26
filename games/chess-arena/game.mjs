import * as Arena from '../game-core/arena-core.mjs';
const $=id=>document.getElementById(id),KEY='pulso90.chess.local.v1';
const symbols={K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟'};
const names={K:'rei',Q:'dama',R:'torre',B:'bispo',N:'cavalo',P:'peão'};
const reasons={'checkmate':'xeque-mate','stalemate':'afogamento','insufficient-material':'material insuficiente','repetition':'repetição de posição','fifty-move':'regra de 50 lances','lab-limit':'limite LAB'};
let state=Arena.create('chess'),selected=null,promotions=[];
const cells=[];
function note(s){$('notice').textContent=s;}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({ruleset:state.ruleset,commands:Arena.history(state)}));}
 catch(e){note('Não foi possível guardar a partida neste navegador.');}
}
function make(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
for(let i=0;i<64;i++){const b=make('button');b.type='button';b.dataset.square=String(i);b.addEventListener('click',()=>pick(i));$('board').append(b);cells.push(b);}
function render(){
 const legal=Arena.legalMoves(state),starts=new Set(legal.map(m=>m.path[0])),targets=new Set(legal.filter(m=>m.path[0]===selected).map(m=>m.path[1]));
 cells.forEach((b,i)=>{
  const p=state.board[i],dark=(Math.floor(i/8)+i%8)%2===1;
  b.className='sq '+(dark?'dark':'light')+(selected===i?' selected':'')+(starts.has(i)&&!promotions.length?' pick':'')+(targets.has(i)&&!promotions.length?' target':'');
  b.disabled=!!promotions.length||(!starts.has(i)&&!targets.has(i));b.replaceChildren();
  b.setAttribute('aria-label',Arena.coord(i)+(p?' '+names[p[1]]+(p[0]==='w'?' branco':' preto'):' vazia')+(targets.has(i)?', destino legal':''));
  if(p)b.append(make('span',symbols[p[1]],'piece '+(p[0]==='w'?'white':'black')));
  if(i%8===0||i>=56)b.append(make('span',Arena.coord(i),'square-label'));
 });
 $('whiteCount').textContent=state.board.filter(p=>p?.[0]==='w').length;$('blackCount').textContent=state.board.filter(p=>p?.[0]==='b').length;
 $('white').classList.toggle('current',state.phase==='playing'&&state.turn===1);$('black').classList.toggle('current',state.phase==='playing'&&state.turn===-1);
 let status=state.turn===1?'Brancas':'Pretas';
 if(state.phase==='finished')status=state.winner===0?'Empate — '+reasons[state.reason]:(state.winner===1?'Brancas':'Pretas')+' venceram por '+reasons[state.reason];
 else if(state.phase==='limit')status='Partida encerrada sem resultado — limite LAB.';
 else if(promotions.length)status='Escolha a peça de promoção.';
 else status+=' — '+(state.check?'em xeque. ':'')+(selected===null?'Escolha uma peça.':'Escolha o destino.');
 $('status').textContent=status;$('cancel').disabled=selected===null&&!promotions.length;
 $('promotion').hidden=!promotions.length;
 $('promotionChoices').replaceChildren(...promotions.map(m=>{const b=make('button',names[m.promotion.toUpperCase()]);b.type='button';b.dataset.promotion=m.promotion;b.addEventListener('click',()=>commit(m));return b;}));
 const moves=Arena.notation(state),rows=[];
 for(let i=0;i<moves.length;i+=2){const row=make('div',undefined,'move-row');row.append(make('span',String(i/2+1)+'.'),make('span',moves[i]),make('span',moves[i+1]||''));rows.push(row);}
 $('history').replaceChildren(...rows);$('history').scrollTop=$('history').scrollHeight;
}
function commit(move){
 try{state=Arena.apply(state,move);selected=null;promotions=[];note('');save();render();}
 catch(e){selected=null;promotions=[];note('Jogada rejeitada.');render();}
}
function pick(i){
 if(state.phase!=='playing'||promotions.length)return;
 const moves=Arena.legalMoves(state),options=moves.filter(m=>m.path[0]===selected&&m.path[1]===i);
 if(options.length===1){commit(options[0]);return;}
 if(options.length>1){promotions=options;render();return;}
 if(moves.some(m=>m.path[0]===i))selected=i;
 render();
}
$('cancel').addEventListener('click',()=>{selected=null;promotions=[];render();});
$('new').addEventListener('click',()=>{if(state.revision&&!confirm('Encerrar esta partida e iniciar outra?'))return;state=Arena.create('chess');selected=null;promotions=[];note('');save();render();});
try{
 const raw=localStorage.getItem(KEY);
 if(raw){const saved=JSON.parse(raw);state=Arena.replay('chess',saved.ruleset,saved.commands);note('Partida restaurada e jogadas revalidadas.');}
}catch(e){note('Partida salva inválida. Inicie uma nova para substituir.');}
render();
