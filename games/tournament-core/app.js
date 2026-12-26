(function(){
 'use strict';
 const T=TournamentCore,E=CheckersEngine,$=id=>document.getElementById(id),KEY='pulso90.tournament.lab.v1';
 let tournament=null,active=null,job=null,prefix=[];
 const cells=[];
 const note=message=>{$('notice').textContent=message;};
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const name=id=>tournament.players.find(p=>p.id===id)?.name||'';
 const matchName=f=>name(f.white)+' × '+name(f.black);
 const samePrefix=(m,p)=>p.every((x,i)=>m.path[i]===x);
 function save(){
  try{localStorage.setItem(KEY,JSON.stringify(T.snapshot(tournament)));return true;}
  catch(e){note('Não foi possível salvar neste navegador. Os resultados continuam nesta sessão.');return false;}
 }
 function renderTournament(){
  $('setup').hidden=!!tournament;$('event').hidden=!tournament;
  if(!tournament)return;
  $('title').textContent=tournament.mode==='simulation'?'Torneio simulado':'Torneio local';
  const total=tournament.fixtures.length,completed=tournament.results.length;
  $('progress').textContent=completed+' de '+total+' partidas concluídas'+(completed===total?' • encerrado':'');
  $('reset').disabled=!!active;
  const rows=T.standings(tournament).map(p=>{const tr=make('tr');for(const value of [p.rank,p.name,p.played,p.wins,p.draws,p.losses,p.points])tr.append(make('td',String(value)));return tr;});
  $('standings').replaceChildren(...rows);
  const fixtures=[];
  let round=0;
  for(const f of tournament.fixtures){
   if(f.round!==round){round=f.round;fixtures.push(make('div','Rodada '+round,'round'));}
   const result=tournament.results.find(r=>r.matchId===f.id),row=make('div',undefined,'fixture'),info=make('div');
   info.append(make('span',matchName(f)),make('span',result?(result.winner===null?'Empate':name(result.winner)+' venceu')+' · '+result.plies+' jogadas':'Claras × Escuras','muted'));
   const button=make('button',result?'Ver replay':tournament.mode==='simulation'?'Simular':'Jogar');button.type='button';button.dataset.matchId=f.id;button.disabled=!!active;
   button.addEventListener('click',()=>result?openReplay(f,result):startMatch(f));
   row.append(info,button);fixtures.push(row);
  }
  $('fixtures').replaceChildren(...fixtures);
 }
 for(let i=0;i<64;i++){
  const b=make('button');b.type='button';b.dataset.square=String(i);b.addEventListener('click',()=>pick(i));$('board').append(b);cells.push(b);
 }
 function renderMatch(){
  $('match').hidden=!active;if(!active)return;
  const s=active.state,local=active.kind==='local'&&s.winner===null,moves=local?E.legalMoves(s):[],allowed=moves.filter(m=>samePrefix(m,prefix));
  const starts=new Set(local&&prefix.length<2?moves.map(m=>m.path[0]):[]),targets=new Set(local&&prefix.length?allowed.map(m=>m.path[prefix.length]).filter(Number.isInteger):[]);
  const displayed=s.board.slice();
  if(prefix.length>1){const p=displayed[prefix[0]];displayed[prefix[0]]=0;displayed[prefix.at(-1)]=p;}
  cells.forEach((b,i)=>{
    const p=displayed[i];b.className='sq '+(E.playable(i)?'dark':'light')+(starts.has(i)?' pick':'')+(targets.has(i)?' target':'')+(prefix.at(-1)===i?' selected':'');
    b.disabled=!starts.has(i)&&!targets.has(i);
    b.setAttribute('aria-label',String.fromCharCode(97+i%8)+(8-Math.floor(i/8))+(p?(p>0?' clara':' escura')+(Math.abs(p)===2?' dama':''):' vazia')+(targets.has(i)?' destino possível':''));
    b.replaceChildren();if(p)b.append(make('span',Math.abs(p)===2?'D':'','piece '+(p>0?'white':'black')));
  });
  $('matchTitle').textContent=matchName(active.fixture);
  $('matchPly').textContent='Jogada '+s.ply+(active.kind==='replay'?' de '+active.replay.length:'');
  const turnName=name(s.turn===1?active.fixture.white:active.fixture.black);
  let status=active.kind==='simulation'?'Simulação CPU — '+turnName:turnName+' — '+(prefix.length>1?'continue a captura':moves[0]?.captures.length?'captura obrigatória':'escolha uma peça');
  if(active.kind==='replay'&&s.winner===null)status='Replay — vez de '+turnName;
  if(s.winner!==null)status=s.winner===0?'Empate':name(s.winner===1?active.fixture.white:active.fixture.black)+' venceu';
  if(active.kind==='aborted')status='Partida interrompida sem resultado.';
  $('status').textContent=status;
  $('cancelSelection').hidden=active.kind!=='local';$('cancelSelection').disabled=!prefix.length;
  $('prev').hidden=$('next').hidden=active.kind!=='replay';
  $('prev').disabled=active.kind!=='replay'||active.cursor<=0;$('next').disabled=active.kind!=='replay'||active.cursor>=active.replay.length;
  $('closeMatch').textContent=active.kind==='replay'?'Fechar replay':'Fechar partida';
 }
 function close(){
  if(active&&(active.kind==='simulation'||active.kind==='local')&&active.state.ply&&!confirm('Descartar esta partida em andamento?'))return;
  clearTimeout(job);job=null;active=null;prefix=[];renderMatch();renderTournament();
 }
 function abort(msg){clearTimeout(job);job=null;active.kind='aborted';prefix=[];note(msg);renderMatch();}
 function startMatch(f){
  if(active)return;
  active={fixture:f,state:E.create(),replay:[],kind:tournament.mode};prefix=[];
  note('');renderTournament();renderMatch();$('match').scrollIntoView({block:'start'});
  if(active.kind==='simulation')job=setTimeout(simulate,20);
 }
 function apply(path){
  active.state=E.apply(active.state,path);active.replay.push(path.slice());prefix=[];
  if(active.state.winner!==null){
   try{
    tournament=T.submit(tournament,active.fixture.id,active.replay);
    active.kind='replay';active.cursor=active.replay.length;note('Resultado validado pelo replay.');
    save();renderTournament();renderMatch();
   }catch(e){abort('Resultado não registrado: '+e.message);}
  }else if(active.replay.length>=T.MAX_PLIES)abort('Limite de jogadas do LAB atingido; resultado não registrado.');
 }
 function simulate(){
  job=null;if(!active||active.kind!=='simulation')return;
  try{
   for(let i=0;i<3&&active.kind==='simulation';i++){
    const f=active.fixture,id=active.state.turn===1?f.white:f.black,depth=1+(Number(id.slice(1))-1)%3;
    const path=E.chooseMove(active.state,depth);if(!path)throw Error('CPU sem jogada');
    apply(path);
   }
   renderMatch();
   if(active.kind==='simulation')job=setTimeout(simulate,12);
  }catch(e){abort('Simulação interrompida: '+e.message);}
 }
 function pick(i){
  if(!active||active.kind!=='local'||active.state.winner!==null)return;
  const moves=E.legalMoves(active.state),candidate=[...prefix,i];
  if(prefix.length&&moves.some(m=>samePrefix(m,candidate))){
   prefix=candidate;const exact=moves.find(m=>m.path.length===prefix.length&&samePrefix(m,prefix));
   if(exact){try{apply(prefix);}catch(e){abort('Jogada inválida: '+e.message);}}
  }else if(prefix.length<2&&moves.some(m=>m.path[0]===i))prefix=[i];
  renderMatch();
 }
 function showReplayAt(cursor){
  if(!active||active.kind!=='replay'||cursor<0||cursor>active.replay.length)return;
  let state=E.create();for(let i=0;i<cursor;i++)state=E.apply(state,active.replay[i]);active.state=state;active.cursor=cursor;renderMatch();
 }
 function openReplay(f,r){
  if(active)return;active={fixture:f,state:E.create(),replay:r.replay,kind:'replay',cursor:0};prefix=[];note('');renderTournament();renderMatch();$('match').scrollIntoView({block:'start'});
 }
 $('entry').addEventListener('submit',ev=>{
  ev.preventDefault();if(tournament)return;
  try{tournament=T.create({names:$('names').value.split(/\r?\n/u).map(x=>x.trim()).filter(Boolean),mode:$('mode').value});
   note('Torneio criado. Escolha um confronto.');save();renderTournament();
  }catch(e){note('Não foi possível criar: '+e.message);}
 });
 $('reset').addEventListener('click',()=>{
  if(active||!confirm('Encerrar este torneio e apagar o registro local?'))return;
  try{localStorage.removeItem(KEY);}catch(e){note('Não foi possível apagar o registro local.');return;}
  tournament=null;note('');renderTournament();
 });
 $('closeMatch').addEventListener('click',close);
 $('cancelSelection').addEventListener('click',()=>{prefix=[];renderMatch();});
 $('prev').addEventListener('click',()=>showReplayAt(active.cursor-1));
 $('next').addEventListener('click',()=>showReplayAt(active.cursor+1));
 try{const saved=localStorage.getItem(KEY);if(saved){tournament=T.restore(JSON.parse(saved));note('Torneio local restaurado e replays revalidados.');}}
 catch(e){note('Registro local indisponível ou inválido. Crie outro torneio para substituir.');}
 renderTournament();renderMatch();
})();
