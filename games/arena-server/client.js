(function(){
 'use strict';
 const $=id=>document.getElementById(id),KEY='pulso90.arena.session.v1';
 let session=null,match=null,prefix=[],pending=null,busy=false,epoch=0,timer=null,online=true;
 const buttons=[];
 const errors={invalid_name:'Nome inválido.',duplicate_name:'Escolha outro nome.',invalid_invite:'Código inválido.',invite_not_found:'Convite não encontrado ou já utilizado.',capacity:'Limite de salas alcançado.',unauthorized:'A vaga não está mais disponível.',match_not_found:'A partida expirou ou o servidor reiniciou.',wrong_turn:'Não é sua vez.',stale_revision:'O estado mudou. Atualizando.',illegal_move:'Jogada rejeitada pelo servidor.',command_conflict:'Comando conflitante.',not_playing:'Partida não está em andamento.',storage_conflict:'Outro processo alterou o registro. Reinicie esta instância do LAB.',storage_unavailable:'Armazenamento indisponível. Se enviou uma jogada, reenvie o mesmo comando.'};
 const note=text=>{$('notice').textContent=text;};
 class ApiError extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
 async function request(path,body,token){
  const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(token)headers.Authorization='Bearer '+token;
  const res=await fetch(path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(6000)});
  const payload=await res.json();if(!res.ok)throw new ApiError(res.status,payload.error);return payload;
 }
 function save(){
  try{if(session)sessionStorage.setItem(KEY,JSON.stringify({...session,pending}));else sessionStorage.removeItem(KEY);}
  catch(e){note('Não foi possível guardar a vaga para recarregamento nesta janela.');}
 }
 function clear(){clearTimeout(timer);epoch++;session=null;match=null;pending=null;prefix=[];busy=false;online=true;save();render();}
 function applySnapshot(next){
  if(match&&(next.revision<match.revision||next.revision===match.revision&&match.phase!=='waiting'&&next.phase==='waiting'))return;
  if(!match||next.revision!==match.revision||next.phase!==match.phase)prefix=[];
  const recovered=!online;match=next;online=true;if(recovered)note('Conexão restabelecida.');render();
 }
 function displayError(e){
  if(e instanceof ApiError){if(e.status>=500)online=false;note(errors[e.code]||'Solicitação rejeitada.');if(e.status===401||e.status===404&&session)clear();}
  else{online=false;note('Conexão indisponível. Tentando atualizar a partida.');}
 }
 function schedule(){
  clearTimeout(timer);if(!session)return;
  const generation=epoch;timer=setTimeout(async()=>{
   if(!session||epoch!==generation)return;
   try{const snapshot=await request('/api/matches/'+session.id,undefined,session.token);if(epoch===generation)applySnapshot(snapshot);}
   catch(e){if(epoch===generation){displayError(e);render();}}
   finally{if(epoch===generation)schedule();}
  },700);
 }
 function updateButtons(){
  const blocked=busy||!online||!!pending||!match||match.phase!=='playing'||match.turn!==match.seat;
  const moves=blocked?[]:match.legalMoves;
  const matching=moves.filter(p=>prefix.every((v,j)=>p[j]===v));
  const starts=new Set(prefix.length<2?moves.map(p=>p[0]):[]),targets=new Set(prefix.length?matching.map(p=>p[prefix.length]).filter(Number.isInteger):[]);
  const board=match?match.board.slice():Array(64).fill(0);
  if(prefix.length>1){const p=board[prefix[0]];board[prefix[0]]=0;board[prefix.at(-1)]=p;}
  buttons.forEach((b,i)=>{
   const p=board[i];b.className='sq '+((Math.floor(i/8)+i%8)%2?'dark':'light')+(starts.has(i)?' pick':'')+(targets.has(i)?' target':'')+(prefix.at(-1)===i?' selected':'');
   b.disabled=!starts.has(i)&&!targets.has(i);b.replaceChildren();
   b.setAttribute('aria-label',String.fromCharCode(97+i%8)+(8-Math.floor(i/8))+(p?(p>0?' clara':' escura')+(Math.abs(p)===2?' dama':''):' vazia')+(targets.has(i)?' destino possível':''));
   if(p){const piece=document.createElement('span');piece.className='piece '+(p>0?'white':'black');piece.textContent=Math.abs(p)===2?'D':'';b.append(piece);}
  });
 }
 function render(){
  $('setup').hidden=!!session;$('room').hidden=!session;
  for(const b of document.querySelectorAll('#setup button'))b.disabled=busy;
  if(!session)return;
  $('invitation').hidden=!session.invite||match?.phase!=='waiting';$('invite').value=session.invite||'';
  $('retry').hidden=!pending;$('retry').disabled=busy;$('cancel').disabled=!prefix.length||busy||!!pending;
  if(!match){$('status').textContent='Recuperando partida…';updateButtons();return;}
  $('matchTitle').textContent=match.white+' × '+(match.black||'aguardando');
  $('seat').textContent=match.seat===1?'Você joga com as claras.':'Você joga com as escuras.';
  $('ply').textContent='Jogadas: '+match.revision;
  let message;
  if(match.phase==='waiting')message='Aguardando adversário.';
  else if(match.phase==='finished')message=match.winner===0?'Empate.':(match.winner===1?match.white:match.black)+' venceu!';
  else if(match.phase==='limit')message='Limite de laboratório atingido. Sem resultado.';
  else if(pending)message=busy?'Enviando jogada…':'Confirmação pendente. Reenvie a mesma jogada.';
  else if(!online)message='Conexão indisponível.';
  else if(match.turn!==match.seat)message='Vez do adversário.';
  else if(prefix.length>1)message='Continue a sequência de captura.';
  else message=prefix.length?'Escolha um destino.':'Sua vez. Escolha uma peça.';
  $('status').textContent=message;updateButtons();
 }
 function pick(i){
  if(!match||busy||pending||!online||match.phase!=='playing'||match.seat!==match.turn)return;
  const moves=match.legalMoves,next=[...prefix,i],compatible=p=>next.every((v,j)=>p[j]===v);
  if(prefix.length&&moves.some(compatible)){
   prefix=next;const exact=moves.find(p=>p.length===prefix.length&&compatible(p));
   if(exact){pending={commandId:crypto.randomUUID(),expectedRevision:match.revision,path:prefix.slice()};prefix=[];save();sendPending();return;}
  }else if(prefix.length<2&&moves.some(p=>p[0]===i))prefix=[i];
  render();
 }
 async function sendPending(){
  if(!session||!pending||busy)return;
  const generation=epoch;busy=true;render();
  try{
   const response=await request('/api/matches/'+session.id+'/moves',pending,session.token);
   if(generation!==epoch)return;
   pending=null;save();note('');applySnapshot(response.match);
  }catch(e){
   if(generation!==epoch)return;
   if(e instanceof ApiError&&e.status>=400&&e.status<500){pending=null;save();}
   displayError(e);
  }finally{if(generation===epoch){busy=false;render();schedule();}}
 }
 async function start(path,body){
  if(busy||session)return;
  const generation=epoch;busy=true;note('');render();
  try{
   const data=await request(path,body);
   if(generation!==epoch)return;
   session={id:data.match.id,token:data.token,invite:data.invite||null};pending=null;save();applySnapshot(data.match);schedule();
  }catch(e){if(generation===epoch)displayError(e);}
  finally{if(generation===epoch){busy=false;render();}}
 }
 for(let i=0;i<64;i++){const b=document.createElement('button');b.type='button';b.dataset.square=String(i);b.addEventListener('click',()=>pick(i));$('board').append(b);buttons.push(b);}
 $('create').addEventListener('submit',e=>{e.preventDefault();start('/api/matches',{name:$('hostName').value});});
 $('join').addEventListener('submit',e=>{e.preventDefault();start('/api/matches/join',{name:$('guestName').value,invite:$('joinCode').value.trim().toLowerCase()});});
 $('cancel').addEventListener('click',()=>{prefix=[];render();});
 $('retry').addEventListener('click',sendPending);
 $('leave').addEventListener('click',()=>{if(confirm('Sair e perder a vaga desta janela?')){clear();note('Sessão encerrada nesta janela.');}});
 $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('invite').value);note('Convite copiado.');}catch(e){$('invite').select();note('Selecione e copie o código.');}});
 try{
  const raw=sessionStorage.getItem(KEY);
  if(raw){const data=JSON.parse(raw);if(typeof data.id==='string'&&/^[0-9a-f-]{36}$/.test(data.id)&&typeof data.token==='string'&&/^[0-9a-f]{64}$/.test(data.token)){session={id:data.id,token:data.token,invite:data.invite||null};pending=data.pending||null;schedule();}}
 }catch(e){note('Não foi possível recuperar a sessão local.');}
 render();
})();
