(function(){
  'use strict';
  const E=CheckersEngine,$=id=>document.getElementById(id);
  let state=E.create(),prefix=[],moves=[],timer=null,mode='cpu',inputError='';
  const buttons=[];
  const human=()=>mode==='local'||state.turn===1;
  const matches=(m,p)=>p.every((v,j)=>m.path[j]===v);
  const label=i=>String.fromCharCode(97+i%8)+(8-Math.floor(i/8));
  for(let i=0;i<64;i++){
    const b=document.createElement('button');b.type='button';b.dataset.square=String(i);
    b.addEventListener('click',()=>pick(i));$('board').append(b);buttons.push(b);
  }
  function render(){
    moves=E.legalMoves(state);
    const canPlay=state.winner===null&&human(),allowed=prefix.length?moves.filter(m=>matches(m,prefix)):moves;
    const starts=new Set(canPlay&&prefix.length<2?moves.map(m=>m.path[0]):[]);
    const targets=new Set(canPlay&&prefix.length?allowed.map(m=>m.path[prefix.length]).filter(Number.isInteger):[]);
    const display=state.board.slice();
    if(prefix.length>1){const p=display[prefix[0]];display[prefix[0]]=0;display[prefix[prefix.length-1]]=p;}
    buttons.forEach((b,i)=>{
      const p=display[i],dark=E.playable(i),selected=prefix.at(-1)===i;
      b.className='sq '+(dark?'dark':'light')+(starts.has(i)?' selectable':'')+(targets.has(i)?' target':'')+(selected?' selected':'');
      b.disabled=!(starts.has(i)||targets.has(i));
      b.setAttribute('aria-label',label(i)+(p?(p>0?' peça clara':' peça escura')+(Math.abs(p)===2?' dama':''):' vazia')+(targets.has(i)?', destino possível':''));
      b.replaceChildren();
      if(p){const piece=document.createElement('span');piece.className='piece '+(p>0?'white':'black');piece.textContent=Math.abs(p)===2?'D':'';piece.setAttribute('aria-hidden','true');b.append(piece);}
    });
    $('count1').textContent=state.board.filter(p=>p>0).length;
    $('count2').textContent=state.board.filter(p=>p<0).length;
    $('p1').classList.toggle('active',state.winner===null&&state.turn===1);
    $('p2').classList.toggle('active',state.winner===null&&state.turn===-1);
    $('ply').textContent='Jogadas: '+state.ply;
    $('cancel').disabled=!prefix.length;
    $('depth').disabled=mode==='local';
    let status;
    if(state.winner===0)status='Empate: '+(state.reason==='repetition'?'repetição de posição':'limite sem progresso')+'.';
    else if(state.winner!==null)status=state.winner===1?'Claras venceram!':'Escuras venceram!';
    else if(inputError)status=inputError;
    else if(!human())status='CPU analisando a posição…';
    else if(prefix.length>1)status='Continue a sequência de captura.';
    else if(prefix.length)status='Escolha um destino destacado.';
    else status=(state.turn===1?'Claras':'Escuras')+(moves[0]?.captures.length?' — captura obrigatória ('+moves[0].captures.length+')':' — escolha uma peça.');
    $('status').textContent=status;
  }
  function pick(i){
    if(!human()||state.winner!==null)return;
    const candidate=[...prefix,i];
    if(prefix.length&&moves.some(m=>matches(m,candidate))){
      prefix=candidate;
      const exact=moves.find(m=>m.path.length===prefix.length&&matches(m,prefix));
      if(exact){state=E.apply(state,prefix);prefix=[];inputError='';render();scheduleCPU();return;}
    }else if(prefix.length<2&&moves.some(m=>m.path[0]===i))prefix=[i];
    render();
  }
  function scheduleCPU(){
    if(state.winner!==null||human())return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      timer=null;
      if(state.winner!==null||human())return;
      try{const path=E.chooseMove(state,Number($('depth').value));if(path)state=E.apply(state,path);else inputError='CPU sem jogada disponível.';}
      catch(e){inputError='Erro local da CPU. Inicie uma nova partida.';console.error(e);}
      render();
    },180);
  }
  function reset(){clearTimeout(timer);timer=null;state=E.create();prefix=[];inputError='';mode=$('mode').value;render();}
  $('new').addEventListener('click',reset);
  $('mode').addEventListener('change',reset);
  $('cancel').addEventListener('click',()=>{prefix=[];render();});
  render();
})();
