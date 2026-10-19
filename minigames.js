import { createArena } from './arena.js';
import { getMission, getDifficulty, missionDeadline } from './campaign.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Original side stories. Answers follow the displayed concern, never episode quotations.
const objections=[
 {concern:'Our doctors fear weapons hidden in the medical crates.',choices:['Allow neutral inspection of every shipment.','Demand immediate access without inspection.','Offer the delegates military ranks.'],answer:0},
 {concern:'We cannot afford to fund aid without knowing where it goes.',choices:['Keep every payment secret.','Publish an independently audited supply ledger.','Promise unlimited credits after the war.'],answer:1},
 {concern:'Local communities have no voice in how supplies are shared.',choices:['Let the largest army decide.','Send supplies only to the capital.','Give local relief councils seats on the board.'],answer:2},
 {concern:'Our pilots will not fly without a safe passage agreement.',choices:['Arrange a limited monitored relief corridor.','Ask them to fly through the battle unescorted.','Delay the shipment indefinitely.'],answer:0},
 {concern:'A single corrupt official could redirect the entire relief fund.',choices:['Give that official complete discretion.','Require two independent authorizations for spending.','Remove all spending records.'],answer:1},
 {concern:'Our civilians need medicine, not an expanded military presence.',choices:['Replace the clinics with garrisons.','Cancel the relief fund.','Ring-fence the fund for civilian medical supplies.'],answer:2},
];
export const gameControls={
 diplomacy:'A/D or ←/→ selects a response · Space or F confirms · Mouse/touch: select a response card, then confirm · P pauses',
 containment:'A/D or ←/→ adjusts the current · Hold Space to vent left (builds heat) · Keep the needle in the blue band · P pauses',
 speeder:'A/D or ←/→ changes lane · Space jumps low orange barriers · Avoid tall red containers · P pauses',
};
export function createMinigame(...args){const s=createArena(...args),m=getMission(s.chapterId);return Object.assign(s,{kind:'minigame',game:m.game,hp:100,maxHp:100,selection:0,round:0,feedback:'',feedbackTime:0,held:false,moveHeld:false,lane:1,jump:0,jumpCooldown:0,traffic:[],spawnClock:1.8,charge:.5,stable:0,heat:0,questionOffset:m.id==='padme-vote'?2:0,responseClock:getDifficulty(s.difficultyId).responseWindow});}
function lose(s,damage){s.hp=Math.max(0,s.hp-damage);s.events.push('hit');if(!s.hp){s.status='lost';s.failureReason='objective';}}
export function stepMinigame(s,input,elapsed){
 if(s.status!=='active')return s;
 const dt=clamp(elapsed,0,.05),m=getMission(s.chapterId),difficulty=getDifficulty(s.difficultyId);s.time+=dt;s.events=[];
 if(s.time>=missionDeadline(m,s.difficultyId)){s.status='lost';s.failureReason='deadline';return s;}
 const direction=Math.sign(input.x||0),pressed=!!(input.attack||input.interact);
 if(s.game==='diplomacy'){
  if(s.feedbackTime>0){s.feedbackTime-=dt;if(s.feedbackTime<=0&&s.round>=4)s.status='won';}
  else {
   s.responseClock-=dt;if(s.responseClock<=0){lose(s,Math.ceil(25*difficulty.incoming));s.feedback='The response window closed. Confidence damaged.';s.feedbackTime=1.2;s.responseClock=difficulty.responseWindow;s.held=pressed;s.moveHeld=!!direction;return s;}
   if(input.aim&&(input.aim.x!==s.lastAimX||input.aim.y!==s.lastAimY)){if(input.aim.y>=265&&input.aim.y<=420)s.selection=clamp(Math.floor((input.aim.x-45)/270),0,2);s.lastAimX=input.aim.x;s.lastAimY=input.aim.y;}
   if(direction&&!s.moveHeld)s.selection=(s.selection+direction+3)%3;
   if(pressed&&!s.held){const question=objections[(s.round+s.questionOffset)%objections.length];if(s.selection===question.answer){s.round++;s.feedback='Agreement secured.';s.events.push('parry');}else{lose(s,Math.ceil(25*difficulty.incoming));s.feedback='Trust damaged. Address the concern directly.';}s.feedbackTime=1.2;s.responseClock=difficulty.responseWindow;}
  }
 }else if(s.game==='containment'){
  const center=.5+Math.sin(s.time*difficulty.containmentSpeed*(m.containmentRate||1))*.24, half=difficulty.containmentWidth;
  s.heat=clamp(s.heat+(pressed?35:-28)*dt,0,100);
  s.charge=clamp(s.charge+(direction*.42+Math.sin(s.time*1.6)*.14+.07-(pressed&&s.heat<95?.32:0))*dt,0,1);
  if(Math.abs(s.charge-center)<half){s.stable+=dt;s.hp=Math.min(100,s.hp+dt*2);}else s.hp=Math.max(0,s.hp-dt*9*difficulty.incoming);
  s.force=Math.round(100-s.heat);if(s.hp<=0){s.status='lost';s.failureReason='objective';}else if(s.stable>=(m.containmentGoal||18))s.status='won';
 }else {
  if(direction&&!s.moveHeld)s.lane=clamp(s.lane+direction,0,2);
  s.jump=Math.max(0,s.jump-dt);s.jumpCooldown=Math.max(0,s.jumpCooldown-dt);
  if(pressed&&!s.held&&!s.jumpCooldown){s.jump=.8;s.jumpCooldown=1.15;s.events.push('dash');}
  s.spawnClock-=dt;if(s.spawnClock<=0){const n=s.spawned++;s.traffic.push({lane:(n*7+Math.floor(n/3))%3,y:-80,low:n%3!==0,hit:false});s.spawnClock=difficulty.trafficInterval;}
  for(const obstacle of s.traffic){const before=obstacle.y;obstacle.y+=dt*(200+s.time*2)*difficulty.trafficSpeed;if(!obstacle.hit&&before<430&&obstacle.y>=430){obstacle.hit=true;if(obstacle.lane===s.lane&&!(obstacle.low&&s.jump>0))lose(s,Math.ceil(28*difficulty.incoming));}}
  s.traffic=s.traffic.filter(o=>o.y<620);s.force=Math.round((1-s.jumpCooldown/1.15)*100);if(s.time>=40&&s.hp>0)s.status='won';
 }
 s.held=pressed;s.moveHeld=!!direction;return s;
}
export function minigameObjective(s){return s.game==='diplomacy'?`Diplomatic agreements ${Math.min(4,s.round)}/4 · Confidence ${Math.ceil(s.hp)}% · Response ${Math.ceil(s.responseClock)}s`:s.game==='containment'?`Stable containment ${s.stable.toFixed(1)}/${getMission(s.chapterId).containmentGoal||18}s · Vent heat ${Math.floor(s.heat)}%`:`Delivery run · ${Math.max(0,Math.ceil(40-s.time))}s remaining · Integrity ${Math.ceil(s.hp)}%`;}
function text(ctx,content,x,y,size=16,color='#d8e7ed'){ctx.font=`${size}px monospace`;ctx.fillStyle=color;ctx.fillText(content,x,y);}
function wrap(ctx,content,x,y,width){let line='',row=0;for(const word of content.split(' ')){if(ctx.measureText(line+word).width>width){ctx.fillText(line,x,y+row*23);line='';row++;}line+=word+' ';}ctx.fillText(line,x,y+row*23);}
export function drawMinigame(ctx,s){
 ctx.fillStyle='#09121e';ctx.fillRect(0,0,900,560);ctx.strokeStyle='#294557';ctx.lineWidth=1;for(let x=0;x<900;x+=45){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,560);ctx.stroke();}
 text(ctx,({diplomacy:'DIPLOMATIC CHANNEL / PADMÉ AMIDALA',containment:'EXPERIMENTAL CONTAINMENT / DARTH PLAGUEIS',speeder:'CORUSCANT SKYLANES / AHSOKA TANO'})[s.game],35,42,14,'#e7c795');
 if(s.game==='diplomacy'){
  const q=objections[(Math.min(s.round,3)+s.questionOffset)%objections.length];text(ctx,`COMMITMENTS ${Math.min(4,s.round)}/4`,35,83,13,'#8cd8ca');text(ctx,'DELEGATE CONCERN',45,143,12,'#8daec7');ctx.font='19px monospace';ctx.fillStyle='#edf1f4';wrap(ctx,q.concern,45,181,795);
  ctx.fillStyle='#203445';ctx.fillRect(45,233,790,4);ctx.fillStyle=s.responseClock<5?'#ed9b83':'#88c8d9';ctx.fillRect(45,233,790*s.responseClock/getDifficulty(s.difficultyId).responseWindow,4);
  q.choices.forEach((choice,i)=>{ctx.fillStyle=s.selection===i?'#243f50':'#101f2e';ctx.fillRect(45+i*270,265,250,155);ctx.strokeStyle=s.selection===i?'#ebc18a':'#385163';ctx.strokeRect(45+i*270,265,250,155);text(ctx,`RESPONSE ${i+1}`,60+i*270,292,11,'#ebc18a');ctx.font='14px monospace';ctx.fillStyle='#dfebf1';wrap(ctx,choice,60+i*270,323,215);});
  text(ctx,s.feedbackTime>0?s.feedback:'Select a response; press Space / F to confirm.',45,470,15,'#b4d9d1');
 }else if(s.game==='containment'){
  const m=getMission(s.chapterId),rules=getDifficulty(s.difficultyId),center=.5+Math.sin(s.time*rules.containmentSpeed*(m.containmentRate||1))*.24,half=rules.containmentWidth;
  ctx.fillStyle='#152b3d';ctx.fillRect(90,240,720,70);ctx.fillStyle='#419fbb';ctx.fillRect(90+(center-half)*720,240,half*1440,70);ctx.strokeStyle='#f2d3a0';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(90+s.charge*720,215);ctx.lineTo(90+s.charge*720,335);ctx.stroke();
  text(ctx,'KEEP THE GOLD NEEDLE INSIDE THE BLUE FIELD',110,175,17);text(ctx,`STABLE ${s.stable.toFixed(1)} / ${(m.containmentGoal||18).toFixed(1)} SECONDS`,110,390,22,'#b4d9d1');text(ctx,s.heat>=95?'VENT OVERHEATED — RELEASE SPACE':`VENT HEAT ${Math.floor(s.heat)}%`,110,435,16,s.heat>=95?'#ff9a86':'#e7c795');
 }else {
  for(let lane=0;lane<3;lane++){ctx.fillStyle=lane%2?'#203149':'#18283d';ctx.fillRect(190+lane*175,65,170,480);for(let i=0;i<7;i++){ctx.fillStyle='#7eabc44d';ctx.fillRect(270+lane*175,70+(i*80+s.time*210)%470,3,30);}}
  for(const o of s.traffic){ctx.fillStyle=o.low?'#dcaa70':'#d36f75';ctx.fillRect(211+o.lane*175,o.y-22,125,o.low?24:64);text(ctx,o.low?'JUMP':'AVOID',230+o.lane*175,o.y-4,11,'#18202c');}
  const x=275+s.lane*175,y=443-Math.sin(s.jump/.8*Math.PI)*48;ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(x,460,42,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#8bd6eb';ctx.beginPath();ctx.moveTo(x,y-36);ctx.lineTo(x+33,y+25);ctx.lineTo(x-33,y+25);ctx.closePath();ctx.fill();ctx.fillStyle='#eeaf87';ctx.fillRect(x-9,y-4,18,18);text(ctx,`${Math.max(0,Math.ceil(40-s.time))}s`,780,95,25,'#b4d9d1');
 }
 text(ctx,'A / D  ← →',35,535,12,'#8db5ce');text(ctx,s.game==='diplomacy'?'SPACE / F: CONFIRM':s.game==='containment'?'HOLD SPACE: VENT':'SPACE: JUMP',410,535,12,'#8db5ce');
}
