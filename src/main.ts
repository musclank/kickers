import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#pitch')!;
const ctx = canvas.getContext('2d')!;
const el = <T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const roundEl=el<HTMLElement>('round'), youEl=el<HTMLElement>('you-score'), botEl=el<HTMLElement>('bot-score');
const turnEl=el<HTMLElement>('turn'), roleEl=el<HTMLElement>('role-label'), aimLabel=el<HTMLElement>('aim-label');
const aimValue=el<HTMLElement>('aim-value'), power=el<HTMLInputElement>('power'), powerValue=el<HTMLElement>('power-value');
const powerRow=el<HTMLElement>('power-row'), aimControls=el<HTMLElement>('aim-controls');
const action=el<HTMLButtonElement>('action'), left=el<HTMLButtonElement>('aim-left'), right=el<HTMLButtonElement>('aim-right');
const diveLeft=el<HTMLButtonElement>('dive-left'), diveRight=el<HTMLButtonElement>('dive-right');
const hint=el<HTMLElement>('hint'), feedback=el<HTMLElement>('feedback'), result=el<HTMLElement>('result');
const resultTitle=el<HTMLElement>('result-title'), resultCopy=el<HTMLElement>('result-copy');
let round=1,you=0,bot=0,aim=0,phase:'player-shoot'|'player-keep'|'finished'='player-shoot',busy=false;
let ballFlight=0,ballX=0,ballY=0,keeperX=0,keeperTarget=0,shotText='',shotUntil=0,lastTime=0;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const aimName=()=>aim<-.3?'LEFT':aim>.3?'RIGHT':'CENTER';
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);draw();}
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 ctx.clearRect(0,0,w,h);
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#10291c');sky.addColorStop(.42,'#173a25');sky.addColorStop(1,'#0a1b12');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 // stadium lights and distant stands
 for(let i=0;i<12;i++){const x=(i+.5)*w/12;ctx.fillStyle='#d5efba';ctx.globalAlpha=.15;ctx.fillRect(x,18,2,Math.max(30,h*.12));ctx.globalAlpha=1;}
 ctx.fillStyle='#1e492d';ctx.fillRect(0,h*.19,w,h*.81);
 for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#245333':'#204b30';ctx.fillRect(0,h*.2+i*h*.1,w,h*.1);}
 // goal
 const gw=Math.min(w*.58,430),gx=(w-gw)/2,gy=h*.18,gh=h*.29;
 ctx.fillStyle='#0b2116';ctx.fillRect(gx,gy,gw,gh);
 ctx.strokeStyle='#e9eee4';ctx.lineWidth=Math.max(4,w*.007);ctx.strokeRect(gx,gy,gw,gh);
 ctx.save();ctx.beginPath();ctx.rect(gx,gy,gw,gh);ctx.clip();ctx.strokeStyle='#b9d1bc';ctx.globalAlpha=.32;ctx.lineWidth=1;
 for(let x=gx;x<=gx+gw;x+=18){ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x,gy+gh);ctx.stroke();}
 for(let y=gy;y<=gy+gh;y+=15){ctx.beginPath();ctx.moveTo(gx,y);ctx.lineTo(gx+gw,y);ctx.stroke();}ctx.restore();
 // pitch markings
 ctx.strokeStyle='#d8e7d4aa';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(w*.08,h*.72);ctx.lineTo(w*.92,h*.72);ctx.stroke();
 ctx.beginPath();ctx.ellipse(w/2,h*.72,w*.18,h*.07,0,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#e4e9d9';ctx.beginPath();ctx.arc(w/2,h*.72,3,0,Math.PI*2);ctx.fill();
 // goalkeeper
 const kx=w/2+keeperX*w*.16,ky=gy+gh*.58,scale=Math.max(.72,Math.min(1.2,w/430));
 ctx.save();ctx.translate(kx,ky);ctx.rotate(keeperTarget*.28);
 ctx.strokeStyle='#f3d59b';ctx.lineWidth=9*scale;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-10*scale,-20*scale);ctx.lineTo(-28*scale,-35*scale);ctx.moveTo(10*scale,-20*scale);ctx.lineTo(28*scale,-35*scale);ctx.stroke();
 ctx.fillStyle='#f1c99f';ctx.beginPath();ctx.arc(0,-31*scale,8*scale,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#e5f1d9';ctx.fillRect(-12*scale,-22*scale,24*scale,30*scale);
 ctx.fillStyle='#c4f28d';ctx.fillRect(-17*scale,-39*scale,10*scale,8*scale);ctx.fillRect(7*scale,-39*scale,10*scale,8*scale);
 ctx.strokeStyle='#d7d9ce';ctx.lineWidth=7*scale;ctx.beginPath();ctx.moveTo(-7*scale,7*scale);ctx.lineTo(-10*scale,24*scale);ctx.moveTo(7*scale,7*scale);ctx.lineTo(10*scale,24*scale);ctx.stroke();ctx.restore();
 // penalty spot and ball
 const bx=ballFlight?ballX:w/2,by=ballFlight?ballY:h*.79;
 ctx.fillStyle='#07110b88';ctx.beginPath();ctx.ellipse(bx,by+10,12,4,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#f5f5eb';ctx.beginPath();ctx.arc(bx,by,10,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#27352b';ctx.lineWidth=1.4;ctx.stroke();
 ctx.fillStyle='#1d2a21';ctx.beginPath();ctx.arc(bx,by,4,0,Math.PI*2);ctx.fill();
 // foreground subtle vignette
 const vg=ctx.createRadialGradient(w/2,h*.55,h*.1,w/2,h*.55,h*.8);vg.addColorStop(0,'transparent');vg.addColorStop(1,'#020a0677');ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
}
function sync(){
 youEl.textContent=String(you);botEl.textContent=String(bot);roundEl.textContent=round<=5?'ROUND '+round+' / 5':'SUDDEN DEATH · '+(round-5);
 const shooting=phase==='player-shoot';roleEl.textContent=shooting?'YOU ARE SHOOTING':'YOU ARE THE GOALKEEPER';
 turnEl.textContent=shooting?'YOUR TURN · TAKE THE SHOT':'YOUR TURN · DEFEND THE GOAL';
 aimControls.hidden=!shooting;powerRow.hidden=!shooting;power.hidden=!shooting;
 diveLeft.hidden=shooting;diveRight.hidden=shooting;
 action.textContent=shooting?'SHOOT ↗':'BOT SHOOTING…';action.disabled=busy;
 aimValue.textContent=aimName();aimLabel.textContent='AIM · '+aimName();powerValue.textContent=power.value+'%';
 hint.textContent=shooting?'Choose direction and power, then take your shot.':'Read the bot and dive left or right to save the shot.';
}
function announce(text:string){feedback.textContent=text;feedback.classList.add('show');shotUntil=performance.now()+1050;}
function animateShot(target:number,scored:boolean,done:()=>void){
 busy=true;sync();const start=performance.now(),duration=620;const w=canvas.clientWidth,h=canvas.clientHeight;
 const endX=w/2+target*w*.24,endY=h*.18+h*.29*.5;
 function frame(now:number){const t=clamp((now-start)/duration,0,1),e=1-Math.pow(1-t,2);ballFlight=1;ballX=w/2+(endX-w/2)*e;ballY=h*.79+(endY-h*.79)*e;keeperX=keeperTarget*e;draw();if(t<1)requestAnimationFrame(frame);else{ballFlight=0;announce(scored?'GOAL!':'SAVED!');setTimeout(()=>{busy=false;done();},850);}}
 requestAnimationFrame(frame);
}
function finishIfNeeded(){
 if(round>=5&&you!==bot){endMatch();return true;}
 if(round>=5&&you===bot){round++;phase='player-shoot';aim=0;sync();announce('SUDDEN DEATH');return false;}
 return false;
}
function endMatch(){phase='finished';resultTitle.textContent=you>bot?'YOU WIN':'BOT WINS';resultCopy.textContent=you>bot?'Clinical finishing. The shootout is yours.':'The bot takes this one. Ready for a rematch?';result.hidden=false;sync();}
function afterPlayerShot(){phase='player-keep';keeperTarget=0;aim=0;sync();setTimeout(botShoot,1600);}
function botShoot(){
 if(phase!=='player-keep'||busy)return;
 const target=[-.72,0,.72][Math.floor(Math.random()*3)],powerBot=.58+Math.random()*.4;
 const dive=keeperTarget;const scored=Math.abs(target-dive)>.48&&Math.random()<powerBot;
 animateShot(target,scored,()=>{if(scored)bot++;phase='player-shoot';if(finishIfNeeded())return;sync();draw();});
}
function playerShoot(){
 if(busy||phase!=='player-shoot')return;
 const target=aim,keeperGuess=[-.72,0,.72][Math.floor(Math.random()*3)];
 keeperTarget=keeperGuess;
 const scored=Math.abs(target-keeperGuess)>.48&&Number(power.value)>=48;
 animateShot(target,scored,()=>{if(scored)you++;if(round<5||you===bot){afterPlayerShot();}else if(finishIfNeeded())return;});
}
function dive(direction:number){if(busy||phase!=='player-keep')return;keeperTarget=direction;diveLeft.disabled=diveRight.disabled=true;hint.textContent=direction<0?'You commit left.':'You commit right.';setTimeout(()=>{diveLeft.disabled=diveRight.disabled=false;},500);}
left.addEventListener('click',()=>{if(phase!=='player-shoot'||busy)return;aim=clamp(aim-.72,-.72,.72);sync();draw();});
right.addEventListener('click',()=>{if(phase!=='player-shoot'||busy)return;aim=clamp(aim+.72,-.72,.72);sync();draw();});
power.addEventListener('input',()=>{powerValue.textContent=power.value+'%';});
action.addEventListener('click',()=>{if(phase==='player-shoot')playerShoot();});
diveLeft.addEventListener('click',()=>dive(-.72));diveRight.addEventListener('click',()=>dive(.72));
el<HTMLButtonElement>('restart').addEventListener('click',()=>{round=1;you=0;bot=0;aim=0;keeperTarget=0;phase='player-shoot';busy=false;result.hidden=true;feedback.classList.remove('show');sync();draw();});
window.addEventListener('resize',resize);
function loop(now:number){if(now-shotUntil>0&&feedback.classList.contains('show'))feedback.classList.remove('show');lastTime=now;requestAnimationFrame(loop);}
resize();sync();requestAnimationFrame(loop);
