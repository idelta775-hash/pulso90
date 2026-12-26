(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;root.PulsoPoolEngine=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
const R=11.5,W=1000,H=500,POCKETS=[[22,22],[500,17],[978,22],[22,478],[500,483],[978,478]];
function rack(){const balls=[{id:0,kind:"cue",x:230,y:250,vx:0,vy:0}];const order=[1,9,2,3,8,10,11,4,12,5,6,13,14,7,15];let k=0;for(let row=0;row<5;row++)for(let col=0;col<=row;col++){const id=order[k++];balls.push({id,kind:id===8?"eight":id<8?"solid":"stripe",x:700+row*20,y:250+(col-row/2)*24,vx:0,vy:0})}return balls}
function speed(b){return Math.hypot(b.vx,b.vy)}
function step(balls,dt,events){dt=Math.min(Math.max(dt,0),0.03);const potted=[];for(const b of balls){if(b.potted)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;const damp=Math.pow(0.987,dt*60);b.vx*=damp;b.vy*=damp;if(speed(b)<4){b.vx=0;b.vy=0}for(const [px,py] of POCKETS){if(Math.hypot(b.x-px,b.y-py)<25){b.potted=true;b.vx=0;b.vy=0;potted.push(b.id);if(events){events.pocketed=events.pocketed||[];events.pocketed.push({ballId:b.id,pocketId:POCKETS.findIndex(([px,py])=>Math.hypot(b.x-px,b.y-py)<25)})}break}}if(b.potted)continue;if(b.x<R+12){if(events&&events.firstContactId!==undefined){events.railContacts=events.railContacts||[];events.railContacts.push(b.id)}b.x=R+12;b.vx=Math.abs(b.vx)*0.88}if(b.x>W-R-12){if(events){events.railContacts=events.railContacts||[];events.railContacts.push(b.id)}b.x=W-R-12;b.vx=-Math.abs(b.vx)*0.88}if(b.y<R+12){if(events){events.railContacts=events.railContacts||[];events.railContacts.push(b.id)}b.y=R+12;b.vy=Math.abs(b.vy)*0.88}if(b.y>H-R-12){if(events){events.railContacts=events.railContacts||[];events.railContacts.push(b.id)}b.y=H-R-12;b.vy=-Math.abs(b.vy)*0.88}}
for(let i=0;i<balls.length;i++){const a=balls[i];if(a.potted)continue;for(let j=i+1;j<balls.length;j++){const b=balls[j];if(b.potted)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d===0){dx=.001;d=.001}const min=R*2;if(d>=min)continue;const nx=dx/d,ny=dy/d,overlap=min-d;a.x-=nx*overlap/2;a.y-=ny*overlap/2;b.x+=nx*overlap/2;b.y+=ny*overlap/2;const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rel<0){if(events&&events.firstContactId===undefined&&(a.id===0||b.id===0))events.firstContactId=a.id===0?b.id:a.id;const impulse=-rel*0.96/2;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny}}}return potted}
function allStopped(balls){return balls.every(b=>b.potted||speed(b)<4)}
function shoot(balls,angle,power){const cue=balls.find(b=>b.id===0&&!b.potted);if(!cue||!allStopped(balls))return false;const p=Math.max(0,Math.min(100,power));const force=250+ p*13;cue.vx=Math.cos(angle)*force;cue.vy=Math.sin(angle)*force;return true}
function respawnCue(balls){const cue=balls.find(b=>b.id===0);if(!cue)return false;const spots=[[230,250],[170,250],[230,180],[230,320],[120,250]];let spot=spots.find(([x,y])=>balls.every(b=>b.id===0||b.potted||Math.hypot(b.x-x,b.y-y)>R*2+3));if(!spot)spot=spots[1];cue.x=spot[0];cue.y=spot[1];cue.vx=0;cue.vy=0;cue.potted=false;return true}
function spotEight(balls){const b=balls.find(x=>x.id===8);if(!b)return false;const candidates=[[700,250],[700,220],[700,280],[670,250],[730,250],[670,220],[730,280],[670,280],[730,220]];const spot=candidates.find(([x,y])=>balls.every(o=>o.id===8||o.potted||Math.hypot(o.x-x,o.y-y)>R*2+3));if(!spot)return false;b.x=spot[0];b.y=spot[1];b.vx=0;b.vy=0;b.potted=false;return true}
function remaining(balls,group){return balls.filter(b=>!b.potted&&(group==="solid"?b.kind==="solid":b.kind==="stripe")).length}
function resolveShot(state,potted,shooter){const s={...state};const object=potted.filter(id=>id!==0);if(potted.includes(0)){s.turn=1-shooter;s.message="Falta: a branca caiu. A vez passa ao adversário.";return s}if(object.includes(8)){const group=s.groups[shooter];const won=group&&remaining(s.balls,group)===0;s.winner=won?shooter:1-shooter;s.over=true;s.message=won?"Vitória! A bola 8 foi encaçapada na hora certa.":"A bola 8 caiu antes de limpar seu grupo. Fim de jogo.";return s}if(!s.groups[shooter]){const first=object.map(id=>s.balls.find(b=>b.id===id)).find(b=>b&&["solid","stripe"].includes(b.kind));if(first){s.groups[shooter]=first.kind;s.groups[1-shooter]=first.kind==="solid"?"stripe":"solid"}}const own=object.some(id=>{const b=s.balls.find(x=>x.id===id);return b&&b.kind===s.groups[shooter]});s.turn=own?shooter:1-shooter;s.message=object.length?(own?"Boa! Você encaçapou uma bola do seu grupo.":"Sem bola do seu grupo. A vez passa."):"Nenhuma bola encaçapada. A vez passa.";return s}
function adjudicateShot(state,shot){
const shooter=Number.isInteger(shot.shooter)?shot.shooter:state.turn,opponent=1-shooter;
const s={...state,groups:[...(state.groups||[null,null])],turn:shooter,ballInHand:null,over:false,winner:null,options:[],fouls:[],breakPending:false};
const pocketed=(shot.pocketed||[]).map(x=>typeof x==='number'?{ballId:x,pocketId:null}:x);
const ids=new Set(pocketed.map(x=>x.ballId));const eight=ids.has(8);const cueScratch=ids.has(0);const off=(shot.offTable||[]).map(Number);const offEight=off.includes(8);
const ownGroup=s.groups[shooter];const groupCleared=!!ownGroup&&remaining(s.balls,ownGroup)===0;
const foul=(code)=>{if(!s.fouls.includes(code))s.fouls.push(code)};
if(shot.isBreak){
 if(cueScratch)foul('cue_ball_scratch');
 if(off.length)foul('ball_off_table');
 const objectPotted=pocketed.some(x=>x.ballId!==0);
 const railCount=new Set((shot.railContacts||[]).filter(id=>id!==0&&id!==8)).size;
 const legal=objectPotted||railCount>=4;
 if(!legal)foul('illegal_break');
 if(eight||offEight){s.eightOnBreak=true;if(s.fouls.length){s.turn=opponent;s.ballInHand=opponent;s.ballInHandArea='head';s.options=['spot_eight_and_ball_in_hand_above_head','rerack'];s.message='Bola 8 na abertura com falta: advers?rio recebe a escolha de reposi??o com bola na m?o ou nova abertura.';s.breakPending=false}else{s.options=['spot_eight_and_continue_open','rerack'];s.message='Bola 8 na abertura legal: recolocada no ponto; mesa permanece aberta.';s.turn=shooter;s.breakPending=false}return s}
 if(s.fouls.length){s.turn=opponent;s.ballInHand=opponent;s.ballInHandArea='head';s.options=legal?['accept_table','cue_ball_in_hand_above_head_string']:['accept_table','rerack_and_opponent_break','rerack_and_offender_break','cue_ball_in_hand_above_head_string'];s.breakPending=false;s.message='Falta na abertura. O advers?rio escolhe aceitar a mesa ou bola na m?o na ?rea de sa?da.';return s}
 s.breakPending=false;s.turn=objectPotted?shooter:opponent;s.message=objectPotted?'Abertura v?lida. Mesa permanece aberta; grupos ainda n?o definidos.':'Abertura v?lida. Nenhuma bola enca?apada; vez do advers?rio.';return s;
}
if(offEight){s.over=true;s.winner=opponent;s.message='Derrota: a bola 8 foi impulsionada para fora da mesa.';return s}
if(cueScratch)foul('cue_ball_scratch');
if(off.length)foul('ball_off_table');
const first=shot.firstContactId;
if(first===undefined||first===null)foul('no_first_contact');
else if(ownGroup){const b=s.balls.find(x=>x.id===first);const legalTarget=groupCleared?first===8:b&&b.kind===ownGroup;if(!legalTarget)foul('wrong_ball_first')}
else if(first===8)foul('eight_first_on_open_table');
const anyPocket=ids.size>0;
if(first!==undefined&&first!==null&&!anyPocket&&!(shot.railContacts||[]).length)foul('no_rail_after_contact');
if(!shot.safety&&(shot.calledBallId===undefined||shot.calledPocketId===undefined))foul('shot_not_called');
const called=pocketed.find(x=>x.ballId===shot.calledBallId&&x.pocketId===shot.calledPocketId);
if(eight){if(s.fouls.length||!groupCleared||shot.calledBallId!==8||!called){s.over=true;s.winner=opponent;s.message='Derrota: a bola 8 foi enca?apada ilegalmente.';return s}s.over=true;s.winner=shooter;s.message='Vit?ria: bola 8 enca?apada legalmente.';return s}
if(s.fouls.length){s.turn=opponent;s.ballInHand=opponent;s.ballInHandArea='anywhere';s.message='Falta: '+s.fouls.join(', ')+'. Advers?rio recebe bola na m?o.';return s}
if(!ownGroup&&called){const b=s.balls.find(x=>x.id===called.ballId);if(b&&['solid','stripe'].includes(b.kind)){s.groups[shooter]=b.kind;s.groups[opponent]=b.kind==='solid'?'stripe':'solid'}}
if(shot.safety){s.turn=opponent;s.message='Seguran?a declarada. A vez passa ao advers?rio.';return s}
const calledLegal=!!called;s.turn=calledLegal?shooter:opponent;s.message=calledLegal?'Tacada chamada convertida. O jogador continua.':'Bola e ca?apa chamadas n?o convertidas. A vez passa.';return s;
}
return {R,W,H,POCKETS,rack,step,allStopped,shoot,remaining,resolveShot,adjudicateShot,respawnCue,spotEight,speed};});
