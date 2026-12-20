import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas=document.querySelector<HTMLCanvasElement>('#pitch')!;
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const roundEl=el<HTMLElement>('round'),youEl=el<HTMLElement>('you-score'),botEl=el<HTMLElement>('bot-score');
const turnEl=el<HTMLElement>('turn'),roleEl=el<HTMLElement>('role-label'),aimLabel=el<HTMLElement>('aim-label');
const aimValue=el<HTMLElement>('aim-value'),power=el<HTMLInputElement>('power'),powerValue=el<HTMLElement>('power-value');
const powerRow=el<HTMLElement>('power-row'),aimControls=el<HTMLElement>('aim-controls'),shotTypeControls=el<HTMLElement>('shot-types');
const action=el<HTMLButtonElement>('action'),left=el<HTMLButtonElement>('aim-left'),right=el<HTMLButtonElement>('aim-right');
const diveLeft=el<HTMLButtonElement>('dive-left'),diveCenter=el<HTMLButtonElement>('dive-center'),diveRight=el<HTMLButtonElement>('dive-right');
const hint=el<HTMLElement>('hint'),feedback=el<HTMLElement>('feedback'),result=el<HTMLElement>('result');
const resultTitle=el<HTMLElement>('result-title'),resultCopy=el<HTMLElement>('result-copy');
let round=1,you=0,bot=0,aim=0,phase:'player-shoot'|'player-keep'|'finished'='player-shoot',busy=false;
let keeperTarget=0,hasDived=false,shots=0,goals=0,saves=0,misses=0,streak=0,bestStreak=0;
const playerShotLanes=[0,0,0];
let difficulty='pro',gameMode='classic',roundLimit=5,feedbackUntil=0,shotAnimation:((t:number)=>void)|null=null,shotStart=0;
type ShotType='placed'|'power'|'chip'|'curve';
let selectedShotType:ShotType='placed';
const difficultyEl=el<HTMLSelectElement>('difficulty'),formatEl=el<HTMLSelectElement>('match-format'),modeEl=el<HTMLSelectElement>('match-mode'),stadiumEl=el<HTMLSelectElement>('stadium-preset'),statsEl=el<HTMLElement>('stats-line');
const statStore='kickers-local-stats-v1';
const soundToggle=el<HTMLButtonElement>('sound-toggle');
let soundEnabled=false,audioContext:AudioContext|null=null;
function getAudio(){if(!audioContext){const AudioCtor=window.AudioContext||(window as typeof window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(AudioCtor)audioContext=new AudioCtor();}if(audioContext?.state==='suspended')void audioContext.resume();return audioContext;}
function tone(frequency:number,endFrequency:number,duration:number,volume:number,type:OscillatorType='sine'){if(!soundEnabled)return;const ctx=getAudio();if(!ctx)return;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(frequency,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),ctx.currentTime+duration);gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(volume,ctx.currentTime+.018);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration+.03);}
function playKick(){tone(115,42,.22,.18,'triangle');tone(720,110,.075,.045,'square');}
function playOutcome(outcome:'goal'|'saved'|'wide'){if(outcome==='goal'){tone(440,660,.32,.1);setTimeout(()=>tone(554,830,.42,.09),110);tone(880,520,.6,.025,'sawtooth');}else if(outcome==='saved'){tone(310,180,.35,.08,'triangle');}else{tone(260,90,.42,.07,'sine');}}
soundToggle.addEventListener('click',()=>{soundEnabled=!soundEnabled;soundToggle.textContent=soundEnabled?'SOUND ON':'SOUND OFF';soundToggle.setAttribute('aria-pressed',String(soundEnabled));if(soundEnabled){getAudio();tone(520,720,.12,.045);}});
function saveStats(){try{const old=JSON.parse(localStorage.getItem(statStore)||'{}');localStorage.setItem(statStore,JSON.stringify({played:(old.played||0)+(gameMode==='classic'?1:0),wins:(old.wins||0)+(gameMode==='classic'&&you>bot?1:0),trainingSessions:(old.trainingSessions||0)+(gameMode==='training'?1:0),goals:(old.goals||0)+goals,bestStreak:Math.max(old.bestStreak||0,bestStreak)}));}catch{}}
function updateStats(){statsEl.textContent=`SHOTS ${shots}  ·  GOALS ${goals}  ·  SAVES ${saves}  ·  MISSES ${misses}  ·  STREAK ${streak}`;}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const aimName=()=>aim<-.3?'LEFT':aim>.3?'RIGHT':'CENTER';
function predictPlayerLane(lanes:number[]){
 const total=playerShotLanes.reduce((sum,count)=>sum+count,0);
 if(total===0)return lanes[Math.floor(Math.random()*lanes.length)];
 const weights=playerShotLanes.map((count)=>count+0.65);
 const roll=Math.random()*weights.reduce((sum,weight)=>sum+weight,0);
 let cursor=0;
 for(let i=0;i<weights.length;i++){cursor+=weights[i];if(roll<=cursor)return lanes[i];}
 return lanes[2];
}
function recordPlayerLane(target:number){const index=target<-.3?0:target>.3?2:1;playerShotLanes[index]++;}

const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
const compactViewport=()=>window.matchMedia('(max-width: 650px)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,compactViewport()?1.15:1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene();scene.background=new THREE.Color('#10251b');scene.fog=new THREE.Fog('#10251b',24,58);
const camera=new THREE.PerspectiveCamera(48,1,.1,100);camera.position.set(0,7.1,17.8);camera.lookAt(0,2.1,-9.5);
const hemisphere=new THREE.HemisphereLight('#d9edff','#18321e',2.0);scene.add(hemisphere);
const keyLight=new THREE.DirectionalLight('#fff1d1',3.4);keyLight.position.set(-9,17,7);keyLight.castShadow=true;keyLight.shadow.mapSize.set(2048,2048);scene.add(keyLight);
const fill=new THREE.DirectionalLight('#b8d9ff',1.3);fill.position.set(10,10,-8);scene.add(fill);
function mat(color:string,roughness=.8,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(w:number,h:number,d:number,m:THREE.Material,x:number,y:number,z:number){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
const grass=mat('#236638'),stripeA=mat('#28713e'),stripeB=mat('#205b34'),white=mat('#e8eee4',.48),dark=mat('#0a1711'),standMat=mat('#172b25'),seatMats=['#b7e77e','#d7e7d6','#547b69','#d7ad75'].map(c=>mat(c));
const pitch=new THREE.Mesh(new THREE.PlaneGeometry(38,52),grass);pitch.rotation.x=-Math.PI/2;pitch.position.set(0,-.08,-5);pitch.receiveShadow=true;scene.add(pitch);
for(let i=0;i<12;i++){const stripe=new THREE.Mesh(new THREE.PlaneGeometry(38,52/12),i%2?stripeA:stripeB);stripe.rotation.x=-Math.PI/2;stripe.position.set(0,-.065,-5-26+(i+.5)*52/12);scene.add(stripe);}
const turfCanvas=document.createElement('canvas');turfCanvas.width=512;turfCanvas.height=512;
const turfCtx=turfCanvas.getContext('2d')!;turfCtx.fillStyle='#ffffff';turfCtx.fillRect(0,0,512,512);
let seed=19;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<9000;i++){const v=Math.floor(70+rand()*120);turfCtx.fillStyle='rgba('+v+','+(Math.min(255,v+28))+','+Math.floor(v*.7)+','+(0.025+rand()*.09)+')';turfCtx.fillRect(rand()*512,rand()*512,1+rand()*2,1+rand()*2);}
const turfTexture=new THREE.CanvasTexture(turfCanvas);turfTexture.wrapS=turfTexture.wrapT=THREE.RepeatWrapping;turfTexture.repeat.set(5,7);turfTexture.colorSpace=THREE.SRGBColorSpace;
grass.map=turfTexture;grass.color.set('#a9c7a7');stripeA.map=turfTexture;stripeA.color.set('#a6c8a5');stripeB.map=turfTexture;stripeB.color.set('#8fb391');
const penaltyMarkings=mat('#e4eee4',.55);
function fieldLine(x1:number,z1:number,x2:number,z2:number){const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2-x1)||.055,.018,Math.abs(z2-z1)||.055),penaltyMarkings);m.position.set((x1+x2)/2,.025,(z1+z2)/2);scene.add(m);}
fieldLine(-8,-13,8,-13);fieldLine(-8,-13,-8,-6.5);fieldLine(8,-13,8,-6.5);
const penaltySpot=new THREE.Mesh(new THREE.CircleGeometry(.11,20),penaltyMarkings);penaltySpot.rotation.x=-Math.PI/2;penaltySpot.position.set(0,.035,-5.1);scene.add(penaltySpot);
const arcPoints=[];for(let i=0;i<=32;i++){const a=Math.PI*.12+Math.PI*.76*i/32;arcPoints.push(new THREE.Vector3(Math.cos(a)*2.1,.03,-5.1+Math.sin(a)*2.1));}line(arcPoints);
function line(points:THREE.Vector3[],color='#dfe9df',radius=.035){const curve=new THREE.CatmullRomCurve3(points);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*8),radius,6,false),mat(color,.65));scene.add(mesh);return mesh;}
line([new THREE.Vector3(-19,.02,8),new THREE.Vector3(19,.02,8)]);line([new THREE.Vector3(-19,.02,-20),new THREE.Vector3(19,.02,-20)]);
line([new THREE.Vector3(-19,.02,8),new THREE.Vector3(-19,.02,-20)]);line([new THREE.Vector3(19,.02,8),new THREE.Vector3(19,.02,-20)]);
const goalZ=-13,goalW=11,goalH=4.2;
box(goalW,.13,.15,white,0,goalH,goalZ);box(.14,goalH,.15,white,-goalW/2,goalH/2,goalZ);box(.14,goalH,.15,white,goalW/2,goalH/2,goalZ);
const netMat=new THREE.MeshStandardMaterial({color:'#d8e8d8',wireframe:true,transparent:true,opacity:.22});
const net=new THREE.Mesh(new THREE.BoxGeometry(goalW,goalH,2.4,24,12,6),netMat);net.position.set(0,goalH/2,goalZ-1.1);scene.add(net);
const netCord=mat('#dce9dc',.9);
for(let x=-goalW/2;x<=goalW/2+.01;x+=.5){const cord=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,goalH,5),netCord);cord.position.set(x,goalH/2,goalZ-2.28);scene.add(cord);}
for(let y=.25;y<goalH;y+=.5){const cord=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,goalW,5),netCord);cord.rotation.z=Math.PI/2;cord.position.set(0,y,goalZ-2.28);scene.add(cord);}
box(goalW,.12,2.4,dark,0,.05,goalZ-1.1);
// Stands, crowd blocks, floodlights
for(let side of [-1,1]){const stand=box(7,6,34,standMat,side*22,3,-6);stand.rotation.z=side*.11;for(let row=0;row<5;row++)for(let i=0;i<22;i++){const x=side*(18+row*.7),z=-21+i*1.45+(row%2)*.5;const person=new THREE.Mesh(new THREE.BoxGeometry(.22,.36,.22),seatMats[(i*7+row*3)%seatMats.length]);person.position.set(x,1.2+row*.8,z);scene.add(person);}} 
for(const x of [-15,15]){const pole=box(.18,11,.18,white,x,8,-17);const lamp=new THREE.PointLight('#e4f2ff',32,24,2);lamp.position.set(x,13,-15);scene.add(lamp);const bulb=new THREE.Mesh(new THREE.BoxGeometry(2.5,.25,.7),new THREE.MeshBasicMaterial({color:'#fff3d4'}));bulb.position.copy(lamp.position);scene.add(bulb);}
const keeper=new THREE.Group();scene.add(keeper);keeper.position.set(0,0,goalZ+.45);
const kit=mat('#c8f18a'),skin=mat('#bd8a68'),glove=mat('#f2f0d9'),shorts=mat('#172b42'),boots=mat('#101512');
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.8,5,10),kit);torso.position.y=1.45;torso.castShadow=true;keeper.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.29,18,14),skin);head.position.y=2.28;keeper.add(head);
function makeKeeperArm(side:number){
 const pivot=new THREE.Group();pivot.position.set(side*.43,1.94,0);pivot.rotation.z=side*.72;keeper.add(pivot);
 const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.135,.52,5,10),kit);upper.position.y=-.28;pivot.add(upper);
 const elbow=new THREE.Group();elbow.position.y=-.55;pivot.add(elbow);
 const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,5,10),kit);forearm.position.y=-.25;elbow.add(forearm);
 const hand=new THREE.Mesh(new THREE.BoxGeometry(.3,.24,.13),glove);hand.position.set(0,-.57,.015);hand.rotation.z=-side*.08;elbow.add(hand);
 return {pivot,elbow};
}
const keeperArmL=makeKeeperArm(-1),keeperArmR=makeKeeperArm(1);
const armL=keeperArmL.pivot,armR=keeperArmR.pivot;
function makeKeeperLeg(side:number){
 const pivot=new THREE.Group();pivot.position.set(side*.22,.88,0);keeper.add(pivot);
 const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.48,5,10),shorts);thigh.position.y=-.28;pivot.add(thigh);
 const knee=new THREE.Group();knee.position.y=-.54;pivot.add(knee);
 const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.125,.48,5,10),kit);shin.position.y=-.25;knee.add(shin);
 const boot=new THREE.Mesh(new THREE.BoxGeometry(.22,.14,.38),boots);boot.position.set(0,-.53,.1);knee.add(boot);
 return {pivot,knee};
}
const keeperLegL=makeKeeperLeg(-1),keeperLegR=makeKeeperLeg(1);
const legL=keeperLegL.pivot,legR=keeperLegR.pivot;
const keeperFallbackParts=[...keeper.children];

// Detailed penalty taker, placed behind the ball and facing the goal.
const striker=new THREE.Group();striker.position.set(0,0,9.65);scene.add(striker);
const strikerSkin=mat('#b77d5c'),shirt=mat('#f4f2e8'),shirtTrim=mat('#b8e77e'),navy=mat('#14243a'),sock=mat('#e9eee8'),boot=mat('#111820',.38),hair=mat('#211b18');
const pelvis=new THREE.Mesh(new THREE.BoxGeometry(.72,.38,.38),navy);pelvis.position.y=1.02;striker.add(pelvis);
const chest=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.82,8,16),shirt);chest.position.y=1.72;striker.add(chest);
const collar=new THREE.Mesh(new THREE.TorusGeometry(.19,.045,8,20),shirtTrim);collar.position.set(0,2.13,.01);striker.add(collar);
const headPlayer=new THREE.Mesh(new THREE.SphereGeometry(.3,24,18),strikerSkin);headPlayer.position.y=2.48;striker.add(headPlayer);
const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.305,20,12,0,Math.PI*2,0,Math.PI*.55),hair);hairCap.position.y=2.56;striker.add(hairCap);
const armPivots:THREE.Group[]=[];
for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.48,2.02,0);striker.add(arm);const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.48,6,10),shirt);upper.position.y=-.28;upper.rotation.z=side*.18;arm.add(upper);const fore=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.42,6,10),strikerSkin);fore.position.set(side*.04,-.72,.01);fore.rotation.z=side*.12;arm.add(fore);const hand=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),strikerSkin);hand.position.set(side*.07,-.98,.02);arm.add(hand);armPivots.push(arm);}
function makeLeg(side:number){const hip=new THREE.Group();hip.position.set(side*.22,1.02,0);striker.add(hip);const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.55,6,12),navy);thigh.position.y=-.35;hip.add(thigh);const knee=new THREE.Group();knee.position.y=-.7;hip.add(knee);const kneecap=new THREE.Mesh(new THREE.SphereGeometry(.17,14,12),strikerSkin);kneecap.position.y=0;knee.add(kneecap);const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.135,.58,6,12),sock);shin.position.y=-.34;knee.add(shin);const shoe=new THREE.Mesh(new THREE.BoxGeometry(.27,.16,.48),boot);shoe.position.set(0,-.68,-.16);shoe.castShadow=true;knee.add(shoe);return {hip,knee};}
const supportLeg=makeLeg(-1),kickLeg=makeLeg(1);
const shirtNumber=new THREE.Mesh(new THREE.BoxGeometry(.22,.34,.025),shirtTrim);shirtNumber.position.set(0,1.75,.405);striker.add(shirtNumber);
const strikerFallbackParts=[...striker.children];

// Load a rigged footballer first; retain the proven CC0 static model as a safe fallback.
const modelLoader=new GLTFLoader();
let strikerModel:THREE.Group|null=null;
let strikerMixer:THREE.AnimationMixer|null=null;
let strikerIdleAction:THREE.AnimationAction|null=null;
let strikerRunAction:THREE.AnimationAction|null=null;
const animationClock=new THREE.Clock();
function prepareCharacter(root:THREE.Group,height:number,faceGoal:boolean){
 const bounds=new THREE.Box3().setFromObject(root);const size=bounds.getSize(new THREE.Vector3());
 const scale=height/Math.max(.01,size.y);root.scale.setScalar(scale);
 root.position.y=-bounds.min.y*scale;
 if(faceGoal)root.rotation.y=Math.PI;
 root.traverse((node)=>{if(node instanceof THREE.Mesh){node.castShadow=true;node.receiveShadow=true;node.frustumCulled=true;}});
}
function playStrikerIdle(){
 if(!strikerIdleAction)return;
 strikerIdleAction.reset();strikerIdleAction.setLoop(THREE.LoopRepeat,Infinity);strikerIdleAction.fadeIn(.14).play();
 strikerRunAction?.fadeOut(.1);
}
function playStrikerRun(){
 if(!strikerRunAction)return;
 strikerRunAction.reset();strikerRunAction.setLoop(THREE.LoopOnce,1);strikerRunAction.clampWhenFinished=true;strikerRunAction.fadeIn(.12).play();
 strikerIdleAction?.fadeOut(.12);
}
function loadStaticStriker(){
 modelLoader.load('https://cdn.mint.gg/owned-artifacts/97c7675426b0ce816c1d765f52471dc2794e4121867de06f6d932cf68023d166',(gltf)=>{
  strikerModel=gltf.scene;prepareCharacter(strikerModel,2.55,true);striker.add(strikerModel);
  strikerFallbackParts.forEach((part)=>part.visible=false);
 },undefined,(error)=>console.warn('KICKERS striker model unavailable; using procedural fallback.',error));
}
modelLoader.load('https://vinish-models.pages.dev/athletes/footballer.glb',(gltf)=>{
 let hasSkin=false;gltf.scene.traverse((node)=>{if(node instanceof THREE.SkinnedMesh)hasSkin=true;});
 const idleClip=gltf.animations.find((clip)=>/idle/i.test(clip.name))||gltf.animations[0];
 const runClip=gltf.animations.find((clip)=>/run|walk/i.test(clip.name))||gltf.animations.find((clip)=>clip!==idleClip);
 if(!hasSkin||!idleClip||!runClip){console.warn('KICKERS rigged footballer did not contain the expected skeleton and motion clips; using CC0 fallback.');loadStaticStriker();return;}
 strikerModel=gltf.scene;prepareCharacter(strikerModel,2.55,true);striker.add(strikerModel);
 strikerMixer=new THREE.AnimationMixer(strikerModel);
 strikerIdleAction=strikerMixer.clipAction(idleClip);strikerRunAction=strikerMixer.clipAction(runClip);
 playStrikerIdle();
 strikerFallbackParts.forEach((part)=>part.visible=false);
},undefined,(error)=>{console.warn('KICKERS rigged footballer unavailable; using CC0 fallback.',error);loadStaticStriker();});
// Keep the articulated procedural goalkeeper active so every dive animates the arms, elbows, knees and boots.

const ball=new THREE.Mesh(new THREE.SphereGeometry(.34,32,24),new THREE.MeshStandardMaterial({color:'#f6f6ed',roughness:.38}));ball.position.set(0,.34,7.2);ball.castShadow=true;scene.add(ball);
const ballMark=new THREE.Mesh(new THREE.TorusGeometry(.19,.035,8,5),mat('#1c2922'));ballMark.position.copy(ball.position);scene.add(ballMark);
const ballShadow=new THREE.Mesh(new THREE.CircleGeometry(.55,24),new THREE.MeshBasicMaterial({color:'#020805',transparent:true,opacity:.35}));ballShadow.rotation.x=-Math.PI/2;ballShadow.position.set(0,.01,7.2);scene.add(ballShadow);

// One continuous LED videotron mounted above and behind the goal.
const sponsorData=[
 {handle:'kickerszone',label:'KICKERS'},
 {handle:'RobinhoodApp',label:'ROBINHOOD'},
 {handle:'longdotxyz',label:'LONG'},
 {handle:'ArtificiallyInu',label:'ARTIFICIALLY INU'}
];
const screen=new THREE.Group();screen.position.set(0,5.55,-16.05);scene.add(screen);
const ledFrame=mat('#101a16',.35,.42),ledSurface=new THREE.MeshBasicMaterial({color:'#07110d'});
const frame=new THREE.Mesh(new THREE.BoxGeometry(13.6,1.75,.24),ledFrame);frame.castShadow=true;screen.add(frame);
const display=new THREE.Mesh(new THREE.PlaneGeometry(13.42,1.57),ledSurface);display.position.z=.13;screen.add(display);
const accent=mat('#b9f27c',.35,.18);
const rail=new THREE.Mesh(new THREE.BoxGeometry(13.6,.055,.28),accent);rail.position.set(0,.9,0);screen.add(rail);
const lowerRail=rail.clone();lowerRail.position.y=-.9;screen.add(lowerRail);
sponsorData.forEach((sponsor,i)=>{
 const panel=new THREE.Group();panel.position.set(-5.1+i*3.4,0,.145);screen.add(panel);
 if(i>0){const divider=new THREE.Mesh(new THREE.BoxGeometry(.025,1.48,.025),accent);divider.position.x=-1.7;panel.add(divider);}
 const logoMat=new THREE.SpriteMaterial({color:'#ffffff',transparent:true,depthWrite:false});
 const logo=new THREE.Sprite(logoMat);logo.position.set(-.98,.12,.025);logo.scale.set(.82,.82,1);panel.add(logo);
 const loader=new THREE.TextureLoader();loader.setCrossOrigin('anonymous');
 loader.load('https://unavatar.io/twitter/'+sponsor.handle,(texture)=>{texture.colorSpace=THREE.SRGBColorSpace;logo.material.map=texture;logo.material.needsUpdate=true;},undefined,()=>{logo.material.color.set('#b9f27c');});
 const titleCanvas=document.createElement('canvas');titleCanvas.width=512;titleCanvas.height=160;
 const tc=titleCanvas.getContext('2d')!;tc.clearRect(0,0,512,160);tc.fillStyle='#f4f5ef';tc.font='700 48px Arial';tc.textAlign='left';tc.textBaseline='middle';tc.fillText(sponsor.label,12,75,490);
 const titleTex=new THREE.CanvasTexture(titleCanvas);titleTex.colorSpace=THREE.SRGBColorSpace;
 const title=new THREE.Mesh(new THREE.PlaneGeometry(1.95,.61),new THREE.MeshBasicMaterial({map:titleTex,transparent:true,depthWrite:false}));title.position.set(.43,.19,.03);panel.add(title);
 const handleCanvas=document.createElement('canvas');handleCanvas.width=512;handleCanvas.height=80;
 const hc=handleCanvas.getContext('2d')!;hc.clearRect(0,0,512,80);hc.fillStyle='#a8c4ad';hc.font='30px Arial';hc.textAlign='left';hc.textBaseline='middle';hc.fillText('@'+sponsor.handle,12,40);
 const handleTex=new THREE.CanvasTexture(handleCanvas);handleTex.colorSpace=THREE.SRGBColorSpace;
 const handleMesh=new THREE.Mesh(new THREE.PlaneGeometry(1.95,.3),new THREE.MeshBasicMaterial({map:handleTex,transparent:true,depthWrite:false}));handleMesh.position.set(.43,-.31,.03);panel.add(handleMesh);
});

const goalGlow=new THREE.PointLight('#c4f28d',0,10);goalGlow.position.set(0,2,-12);scene.add(goalGlow);
type CelebrationParticle={mesh:THREE.Mesh;velocity:THREE.Vector3;spin:THREE.Vector3;life:number};
const celebrationColors=['#b8f27d','#f7f5e9','#f4c76b','#79c8ff'];
const celebrationMaterials=celebrationColors.map((color)=>new THREE.MeshBasicMaterial({color}));
const celebrationGeometry=new THREE.BoxGeometry(.075,.13,.035);
const celebrationParticles:CelebrationParticle[]=Array.from({length:56},(_,index)=>{
 const mesh=new THREE.Mesh(celebrationGeometry,celebrationMaterials[index%celebrationMaterials.length]);
 mesh.visible=false;scene.add(mesh);
 return {mesh,velocity:new THREE.Vector3(),spin:new THREE.Vector3(),life:0};
});
let keeperReactionUntil=0;
function triggerGoalCelebration(){
 const now=performance.now();
 keeperReactionUntil=now+1450;
 goalGlow.intensity=8;
 celebrationParticles.forEach((particle,index)=>{
  const angle=(index/celebrationParticles.length)*Math.PI*2+(Math.random()-.5)*.45;
  particle.mesh.position.set((Math.random()-.5)*5,2.2+Math.random()*2.1,goalZ-1.7+(Math.random()-.5)*1.4);
  particle.velocity.set(Math.cos(angle)*(1.2+Math.random()*2.4),2.5+Math.random()*3.8,Math.sin(angle)*(.5+Math.random()*1.2));
  particle.spin.set((Math.random()-.5)*9,(Math.random()-.5)*9,(Math.random()-.5)*9);
  particle.life=1.35+Math.random()*.9;
  particle.mesh.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
  particle.mesh.visible=true;
 });
}
function updateCelebration(delta:number){
 celebrationParticles.forEach((particle)=>{
  if(particle.life<=0)return;
  particle.life-=delta;
  particle.velocity.y-=5.2*delta;
  particle.mesh.position.addScaledVector(particle.velocity,delta);
  particle.mesh.rotation.x+=particle.spin.x*delta;
  particle.mesh.rotation.y+=particle.spin.y*delta;
  particle.mesh.rotation.z+=particle.spin.z*delta;
  const fade=clamp(particle.life/.35,0,1);
  particle.mesh.scale.setScalar(fade);
  if(particle.life<=0)particle.mesh.visible=false;
 });
}
function setStadiumPreset(preset:string){if(preset==='day'){scene.background=new THREE.Color('#7da6b9');scene.fog=new THREE.Fog('#7da6b9',34,75);hemisphere.intensity=2.8;keyLight.intensity=4.3;fill.intensity=1.7;renderer.toneMappingExposure=1.22;}else if(preset==='dusk'){scene.background=new THREE.Color('#342b3d');scene.fog=new THREE.Fog('#342b3d',27,62);hemisphere.intensity=1.55;keyLight.intensity=2.6;fill.intensity=1.5;renderer.toneMappingExposure=1.08;}else{scene.background=new THREE.Color('#10251b');scene.fog=new THREE.Fog('#10251b',24,58);hemisphere.intensity=2.0;keyLight.intensity=3.4;fill.intensity=1.3;renderer.toneMappingExposure=1.12;}renderer.render(scene,camera);}
let lastCompactViewport=compactViewport();
function resize(){const r=canvas.getBoundingClientRect();const compact=compactViewport();if(compact!==lastCompactViewport){lastCompactViewport=compact;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,compact?1.15:1.5));keyLight.shadow.mapSize.set(compact?1024:2048,compact?1024:2048);keyLight.shadow.needsUpdate=true;}renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=Math.max(.1,r.width/Math.max(1,r.height));camera.updateProjectionMatrix();}
function sync(){youEl.textContent=String(you);botEl.textContent=String(bot);roundEl.textContent=gameMode==='training'?'SHOT '+round+' / '+roundLimit:round<=roundLimit?'ROUND '+round+' / '+roundLimit:'SUDDEN DEATH · '+(round-roundLimit);const shooting=phase==='player-shoot';striker.visible=shooting;roleEl.textContent=gameMode==='training'?'TRAINING MODE':shooting?'YOU ARE SHOOTING':'YOU ARE THE GOALKEEPER';turnEl.textContent=gameMode==='training'?'TRAINING · TAKE YOUR SHOT':shooting?'YOUR TURN · TAKE THE SHOT':'YOUR TURN · DEFEND THE GOAL';aimControls.hidden=!shooting;powerRow.hidden=!shooting;power.hidden=!shooting;shotTypeControls.hidden=!shooting;diveLeft.hidden=shooting||gameMode==='training';diveCenter.hidden=shooting||gameMode==='training';diveRight.hidden=shooting||gameMode==='training';action.textContent=shooting?'SHOOT ↗':'BOT SHOOTING…';action.disabled=busy;aimValue.textContent=aimName();aimLabel.textContent='AIM · '+aimName();powerValue.textContent=power.value+'%';hint.textContent=shooting?'Aim with the arrows, set power, then shoot.':gameMode==='training'?'':'Choose your dive direction before the bot takes its shot.';}
function announce(s:string){feedback.textContent=s;feedback.classList.add('show');feedbackUntil=performance.now()+1100;}
function resetBall(){ball.position.set(0,.34,7.2);ballMark.position.copy(ball.position);ballShadow.position.set(0,.012,7.2);ball.scale.setScalar(1);}
function animateShot(target:number,outcome:'goal'|'saved'|'wide',done:()=>void){
 busy=true;sync();playKick();const isPlayer=phase==='player-shoot';if(isPlayer)playStrikerRun();
 const shotPower=isPlayer?Number(power.value):72;
 const shotType:ShotType=isPlayer?selectedShotType:'placed';
 const duration=isPlayer?Math.round((1320-(shotPower-35)*3.7)*(shotType==='power'?.76:shotType==='chip'?1.18:1)):1120;
 const start=performance.now(),from=new THREE.Vector3(0,.34,7.2),totalDuration=duration+(outcome==='saved'?420:0);
 let previousFrame=start;
 const dive=keeperTarget,baseZ=striker.position.z,keeperBaseZ=keeper.position.z;
 const reboundSide=Math.sign(target||dive||1)*(target===0&&dive===0?(Math.random()<.5?-1:1):1);
 const endX=outcome==='wide'?Math.sign(target||1)*6.2:outcome==='saved'?clamp(dive*2.9,-3.2,3.2):target*4.6;
 const endY=outcome==='goal'?1.05+(shotPower/100)*.55+(shotType==='chip'?1.05:shotType==='power'?.12:0):outcome==='saved'?1.45+(shotType==='chip'?.3:0):2.7;
 const endZ=outcome==='saved'?goalZ+.72:goalZ-.18;
 const to=new THREE.Vector3(endX,endY,endZ);
 const bend=target*.42+(Math.random()-.5)*.12+(shotType==='curve'?Math.sign(target||1)*1.15:0);
 const controlHeight=Math.max(2.4,endY+2.3+shotPower/100*.7)+(shotType==='chip'?1.45:shotType==='power'?-0.35:0);
 const control=new THREE.Vector3(endX*.48+bend,controlHeight,2.5);
 const trajectory=new THREE.QuadraticBezierCurve3(from,control,to);
 const originalNetZ=net.position.z;
 function frame(now:number){
  const frameDelta=Math.min((now-previousFrame)/1000,.05);previousFrame=now;
  const elapsed=now-start,t=clamp(elapsed/duration,0,1),flightT=clamp((t-.24)/.76,0,1),e=1-Math.pow(1-flightT,2),rebound=outcome==='saved'?clamp((elapsed-duration)/420,0,1):0;
  const smooth=(v:number)=>{const q=clamp(v,0,1);return q*q*(3-2*q);};
  const contact=smooth((t-.34)/.065),impact=smooth((t-.355)/.025)*(1-smooth((t-.405)/.12));
  if(isPlayer){
   const approach=smooth(t/.34),plant=smooth((t-.24)/.2),swing=smooth((t-.34)/.24),follow=smooth((t-.56)/.3),recovery=smooth((t-.82)/.18);
   const runPhase=clamp(t/.34,0,1)*Math.PI*2;
   const stride=Math.sin(runPhase);
   const runLift=Math.max(0,stride)*.18*(1-plant);
   striker.position.z=baseZ-approach*.92+recovery*.12;striker.position.y=runLift+follow*.025;
   striker.position.x=Math.sin(runPhase)*-.035*(1-plant)+Math.sin(t*Math.PI)*-.025;
   striker.rotation.x=-.13*(1-plant)+.12*follow;striker.rotation.z=-.045*(1-plant)+.025*follow;
   chest.rotation.x=-.1*(1-plant)+.16*follow;pelvis.rotation.x=-.04+follow*.08;headPlayer.rotation.x=.045*(1-plant)-.06*follow;
   const legSwing=swing*(1-.18*recovery);
   const runLeg=Math.sin(runPhase)*.42*(1-plant);
   kickLeg.hip.rotation.x=runLeg-.18+legSwing*1.9-follow*.42;kickLeg.knee.rotation.x=Math.max(0,-stride)*.48*(1-plant)-legSwing*1.05+follow*.72;
   supportLeg.hip.rotation.x=-runLeg-.12*approach-.24*plant+.08*follow;supportLeg.knee.rotation.x=Math.max(0,stride)*.42*(1-plant)+.08*approach+.2*plant-.08*follow;
   kickLeg.hip.rotation.z=-.08*approach-impact*.12;
   chest.rotation.z=-.035*stride*(1-plant)-impact*.075;
   pelvis.rotation.z=.035*stride*(1-plant)-.025*follow;
   armPivots[0].rotation.z=-.16-.24*approach+.12*follow;
   armPivots[1].rotation.z=.16+.32*approach-.18*follow;
   armPivots[0].rotation.x=.24*approach-.28*follow-.28*stride*(1-plant);
   armPivots[1].rotation.x=-.24*approach+.34*follow+.28*stride*(1-plant);
   const reaction=clamp((t-.1)/.9,0,1),diveEase=1-Math.pow(1-reaction,2);
   keeper.position.x=THREE.MathUtils.lerp(0,dive*3.8,diveEase);keeper.position.y=Math.sin(reaction*Math.PI)*.48;
   keeper.rotation.z=THREE.MathUtils.lerp(0,-dive*.82,diveEase);
   armL.rotation.z=-.72-dive*.88*reaction;armR.rotation.z=.72-dive*.88*reaction;
   const saveReach=outcome==='saved'?smooth((t-.72)/.12):0;
   keeperArmL.elbow.rotation.z=-.5*reaction-saveReach*.48;keeperArmR.elbow.rotation.z=.5*reaction+saveReach*.48;
   keeperArmL.elbow.rotation.x=-saveReach*.28;keeperArmR.elbow.rotation.x=-saveReach*.28;
   legL.rotation.z=-dive*.28*reaction;legR.rotation.z=-dive*.28*reaction;
   keeperLegL.knee.rotation.x=.48*reaction;keeperLegR.knee.rotation.x=.48*reaction;
  }else{
   const reaction=clamp((t-.08)/.82,0,1),launch=1-Math.pow(1-reaction,2),flight=Math.sin(reaction*Math.PI/2);
   keeper.position.y=flight*.78;keeper.position.x=THREE.MathUtils.lerp(keeper.position.x,dive*4.0,launch);
   keeper.position.z=keeperBaseZ+flight*.34;
   const reach=outcome==='saved'?smooth((t-.66)/.18):smooth((t-.52)/.2);
   const bodyLean=-dive*.42*flight;
   keeper.rotation.z=THREE.MathUtils.lerp(0,-dive*1.02,launch)+bodyLean;
   keeper.rotation.x=THREE.MathUtils.lerp(0,-.24*flight,launch);
   keeper.scale.set(1+flight*.2,1-flight*.1,1+flight*.08);
   torso.rotation.z=-dive*.16*flight;torso.rotation.x=-.12*flight;
   armL.rotation.z=-.72-dive*1.02*flight-reach*.32;
   armR.rotation.z=.72-dive*1.02*flight-reach*.32;
   armL.rotation.x=-.5*flight-reach*.2;armR.rotation.x=-.5*flight-reach*.2;
   keeperArmL.elbow.rotation.z=-.72*flight-dive*reach*.42;
   keeperArmR.elbow.rotation.z=.72*flight-dive*reach*.42;
   keeperArmL.elbow.rotation.x=-.2*flight-reach*.32;
   keeperArmR.elbow.rotation.x=-.2*flight-reach*.32;
   legL.rotation.z=-dive*.48*flight+.12*flight;
   legR.rotation.z=-dive*.48*flight-.12*flight;
   legL.rotation.x=.22*flight;legR.rotation.x=-.18*flight;
   keeperLegL.knee.rotation.x=.82*flight+.24*reach;
   keeperLegR.knee.rotation.x=.82*flight+.24*reach;
  }
  const point=trajectory.getPoint(e);ball.position.copy(point);
  if(rebound>0){
   const bounce=Math.sin(rebound*Math.PI);
   const lateral=1-Math.pow(1-rebound,2);
   ball.position.x+=reboundSide*1.05*lateral;
   ball.position.y=Math.max(.34,to.y+bounce*.58-rebound*Math.max(0,to.y-.34));
   ball.position.z=to.z+rebound*2.25;
   ball.rotation.z+=frameDelta*reboundSide*5;
  }
  const spin=shotPower/100+(shotType==='curve'?.9:shotType==='power'?.25:0);
  const spinRate=5.2+spin*8;ball.rotation.x+=frameDelta*spinRate*(shotType==='chip'?.72:1);ball.rotation.z+=frameDelta*spinRate*(shotType==='curve'?1.45:.62);
  const contactPulse=1+Math.sin(Math.min(1,contact)*Math.PI)*.025;
  const impactScale=1-impact*.055;ball.scale.set(contactPulse*impactScale,contactPulse*impactScale,contactPulse*impactScale);
  ballMark.position.copy(ball.position);ballMark.position.y-=.25;ballShadow.position.x=ball.position.x;ballShadow.position.z=ball.position.z;ballShadow.scale.setScalar(Math.max(.22,1-t*.68));
  if(outcome==='goal'&&t>.86){const hitTime=(t-.86)/.14;const damping=Math.exp(-hitTime*4.8);const pulse=Math.sin(hitTime*17)*damping;net.scale.z=1+Math.max(0,pulse)*.62;net.position.z=originalNetZ-Math.max(0,pulse)*.24;}
  renderer.render(scene,camera);
  if(elapsed<totalDuration)requestAnimationFrame(frame);
  else{
   playOutcome(outcome);announce(outcome==='goal'?'GOAL!':outcome==='saved'?'SAVED!':'WIDE!');if(outcome==='goal')triggerGoalCelebration();else goalGlow.intensity=0;
   setTimeout(()=>{
    goalGlow.intensity=0;net.scale.z=1;net.position.z=originalNetZ;resetBall();keeper.position.set(0,0,keeperBaseZ);keeper.rotation.set(0,0,0);keeper.scale.set(1,1,1);torso.rotation.set(0,0,0);
    armL.rotation.set(0,0,-.72);armR.rotation.set(0,0,.72);keeperArmL.elbow.rotation.set(0,0,0);keeperArmR.elbow.rotation.set(0,0,0);
    legL.rotation.set(0,0,0);legR.rotation.set(0,0,0);keeperLegL.knee.rotation.set(0,0,0);keeperLegR.knee.rotation.set(0,0,0);
    striker.position.set(0,0,baseZ);striker.rotation.set(0,0,0);chest.rotation.set(0,0,0);pelvis.rotation.set(0,0,0);headPlayer.rotation.set(0,0,0);playStrikerIdle();
    kickLeg.hip.rotation.set(0,0,0);kickLeg.knee.rotation.set(0,0,0);supportLeg.hip.rotation.set(0,0,0);supportLeg.knee.rotation.set(0,0,0);armPivots.forEach(a=>a.rotation.set(0,0,0));
    busy=false;done();
   },750);
  }
 }
 requestAnimationFrame(frame);
}
function finishRound(){
  if(round<=roundLimit&&Math.abs(you-bot)>roundLimit-round){endMatch();return;}
  round++;
  if(round>roundLimit&&you!==bot){endMatch();return;}
  if(round>roundLimit&&you===bot)announce('SUDDEN DEATH');
  phase='player-shoot';aim=0;keeperTarget=0;sync();
}
function endMatch(){phase='finished';saveStats();resultTitle.textContent=gameMode==='training'?'SESSION COMPLETE':you>bot?'YOU WIN':'BOT WINS';resultCopy.textContent=gameMode==='training'?`${goals}/${shots} shots scored · ${shots?Math.round(goals/shots*100):0}% accuracy · best streak ${bestStreak}.`:`${you} – ${bot} · ${goals}/${shots} shots scored · best streak ${bestStreak}. ${you>bot?'Clinical finishing. The shootout is yours.':'The bot takes this one. Ready for a rematch?'}`;result.hidden=false;sync();}
function afterPlayerShot(){if(gameMode==='training'){round++;if(round>roundLimit){endMatch();return;}phase='player-shoot';aim=0;keeperTarget=0;sync();return;}phase='player-keep';keeperTarget=0;sync();setTimeout(botShoot,1250);}
function botShoot(){
  if(phase!=='player-keep'||busy)return;
  const lanes=[-.72,0,.72];
  const target=lanes[Math.floor(Math.random()*lanes.length)];
  const accuracy=difficulty==='rookie'?.62:difficulty==='world'?.91:.78;
  const committed=hasDived?keeperTarget:0;
  const beatKeeper=Math.abs(target-committed)>.48;
  const outcome: 'goal'|'saved'|'wide'=!beatKeeper?'saved':Math.random()<accuracy?'goal':'wide';
  animateShot(target,outcome,()=>{
    if(outcome==='goal')bot++;
    hasDived=false;finishRound();
  });
}
function playerShoot(){
  if(busy||phase!=='player-shoot')return;
  const target=aim;
  const lanes=[-.72,0,.72];
  const readChance=difficulty==='rookie'?.34:difficulty==='world'?.76:.55;
  const predictedLane=predictPlayerLane(lanes);
  const guess=Math.random()<readChance?target:predictedLane;
  recordPlayerLane(target);
  keeperTarget=guess;
  const shotPower=Number(power.value);
  const powerPenalty=(shotPower<48?.24:shotPower>91?.22:0)+(selectedShotType==='power'?.08:0);
  const keeperReads=Math.abs(target-guess)<=.48;
  const placementBonus=Math.abs(target)>.5?.08:0;
  const saveChance=selectedShotType==='curve'?.76:selectedShotType==='chip'?.84:.88;
  const outcome: 'goal'|'saved'|'wide'=keeperReads&&Math.random()<saveChance?'saved':Math.random()<(1-powerPenalty+placementBonus)?'goal':'wide';
  animateShot(target,outcome,()=>{
    shots++;if(outcome==='goal'){you++;goals++;streak++;bestStreak=Math.max(bestStreak,streak);}else{if(outcome==='saved')saves++;else misses++;streak=0;}
    updateStats();afterPlayerShot();
  });
}
function dive(d:number){if(busy||phase!=='player-keep')return;keeperTarget=d;hasDived=true;keeper.position.x=d*1.5;keeper.rotation.z=-d*.2;hint.textContent=d<-.1?'You commit left.':d>.1?'You commit right.':'You hold the center.';diveLeft.disabled=diveCenter.disabled=diveRight.disabled=true;setTimeout(()=>{diveLeft.disabled=diveCenter.disabled=diveRight.disabled=false;},450);}
shotTypeControls.addEventListener('click',(event)=>{const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-shot]');if(!button||phase!=='player-shoot'||busy)return;const type=button.dataset.shot as ShotType;if(!['placed','power','chip','curve'].includes(type))return;selectedShotType=type;shotTypeControls.querySelectorAll<HTMLButtonElement>('[data-shot]').forEach((item)=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});hint.textContent=type==='placed'?'Placed shot: balanced pace and accuracy.':type==='power'?'Power shot: faster and flatter, but harder to control.':type==='chip'?'Chip shot: lift the ball over the keeper.':'Curved shot: bend the ball away from the keeper.';});
left.addEventListener('click',()=>{if(phase!=='player-shoot'||busy)return;aim=clamp(aim-.72,-.72,.72);sync();});right.addEventListener('click',()=>{if(phase!=='player-shoot'||busy)return;aim=clamp(aim+.72,-.72,.72);sync();});power.addEventListener('input',()=>{powerValue.textContent=power.value+'%';});action.addEventListener('click',()=>{if(phase==='player-shoot')playerShoot();});diveLeft.addEventListener('click',()=>dive(-.72));diveCenter.addEventListener('click',()=>dive(0));diveRight.addEventListener('click',()=>dive(.72));
el<HTMLButtonElement>('restart').addEventListener('click',()=>{round=1;you=0;bot=0;aim=0;keeperTarget=0;hasDived=false;playerShotLanes.fill(0);shots=0;goals=0;saves=0;misses=0;streak=0;bestStreak=0;phase='player-shoot';busy=false;roundLimit=Number(formatEl.value);difficulty=difficultyEl.value;gameMode=modeEl.value;result.hidden=true;feedback.classList.remove('show');resetBall();keeper.position.x=0;updateStats();sync();});
difficultyEl.addEventListener('change',()=>{difficulty=difficultyEl.value;});
stadiumEl.addEventListener('change',()=>setStadiumPreset(stadiumEl.value));
modeEl.addEventListener('change',()=>{gameMode=modeEl.value;round=1;you=0;bot=0;playerShotLanes.fill(0);shots=0;goals=0;saves=0;misses=0;streak=0;bestStreak=0;phase='player-shoot';busy=false;hasDived=false;result.hidden=true;updateStats();sync();});
formatEl.addEventListener('change',()=>{roundLimit=Number(formatEl.value);round=1;you=0;bot=0;playerShotLanes.fill(0);shots=0;goals=0;saves=0;misses=0;streak=0;bestStreak=0;phase='player-shoot';busy=false;result.hidden=true;updateStats();sync();});
window.addEventListener('resize',resize);function loop(now:number){const delta=Math.min(animationClock.getDelta(),.05);strikerMixer?.update(delta);if(now>feedbackUntil)feedback.classList.remove('show');updateCelebration(delta);if(!busy){keeper.position.x=THREE.MathUtils.lerp(keeper.position.x,0,.035);keeper.position.y=THREE.MathUtils.lerp(keeper.position.y,0,.08);keeper.rotation.z=THREE.MathUtils.lerp(keeper.rotation.z,0,.035);keeper.rotation.x=THREE.MathUtils.lerp(keeper.rotation.x,0,.035);keeper.position.y=THREE.MathUtils.lerp(keeper.position.y,.018+Math.sin(now*.0022)*.018,.035);keeper.rotation.y=THREE.MathUtils.lerp(keeper.rotation.y,Math.sin(now*.0015)*.025,.035);keeper.rotation.x=THREE.MathUtils.lerp(keeper.rotation.x,Math.sin(now*.0031)*.018,.025);armL.rotation.z=THREE.MathUtils.lerp(armL.rotation.z,-.72+Math.sin(now*.0028)*.045,.035);armR.rotation.z=THREE.MathUtils.lerp(armR.rotation.z,.72-Math.sin(now*.0028)*.045,.035);legL.rotation.z=THREE.MathUtils.lerp(legL.rotation.z,Math.sin(now*.0024)*.025,.035);legR.rotation.z=THREE.MathUtils.lerp(legR.rotation.z,-Math.sin(now*.0024)*.025,.035);armL.rotation.x=THREE.MathUtils.lerp(armL.rotation.x,0,.035);armR.rotation.x=THREE.MathUtils.lerp(armR.rotation.x,0,.035);keeperArmL.elbow.rotation.z=THREE.MathUtils.lerp(keeperArmL.elbow.rotation.z,0,.04);keeperArmR.elbow.rotation.z=THREE.MathUtils.lerp(keeperArmR.elbow.rotation.z,0,.04);legL.rotation.z=THREE.MathUtils.lerp(legL.rotation.z,0,.035);legR.rotation.z=THREE.MathUtils.lerp(legR.rotation.z,0,.035);keeperLegL.knee.rotation.x=THREE.MathUtils.lerp(keeperLegL.knee.rotation.x,0,.04);keeperLegR.knee.rotation.x=THREE.MathUtils.lerp(keeperLegR.knee.rotation.x,0,.04);}if(now<keeperReactionUntil){keeper.rotation.x=THREE.MathUtils.lerp(keeper.rotation.x,.16,.08);keeper.scale.y=THREE.MathUtils.lerp(keeper.scale.y,.93,.08);}else{keeper.rotation.x=THREE.MathUtils.lerp(keeper.rotation.x,0,.045);keeper.scale.y=THREE.MathUtils.lerp(keeper.scale.y,1,.045);}renderer.render(scene,camera);requestAnimationFrame(loop);}
roundLimit=Number(formatEl.value);difficulty=difficultyEl.value;gameMode=modeEl.value;setStadiumPreset(stadiumEl.value);updateStats();resize();sync();requestAnimationFrame(loop);
