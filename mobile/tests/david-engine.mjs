import assert from 'node:assert/strict';
import {initial,step,STAGES,readyForBoss,receiveCourage,bossPhase,bossActive,bossMaxHP,arenaRight,goliathHead,goliathRocks} from '../src/games/david/engine.ts';
const idle={left:false,right:false,jump:false,fire:false};
function fight(s,stage){
 const phase=bossPhase(s,stage),dx=s.enemyX-s.x,dist=Math.abs(dx),dir=Math.sign(dx)||1;
 let move=0,jump=false,fire=false;
 if(phase==='warning'){
   if(dist<90)move=-dir;
   else if(dist>205)move=dir;
 }else if(phase==='attack'){
   if(dist<(stage===3?100:125)&&s.grounded)jump=true;
   if(dist<180)move=stage===3?-dir:-s.enemyDir;
 }else{
   if(dist>145)move=dir;
   else if(dist<55)move=-dir;
   if(dist>=40&&dist<250){
     if(stage===3){jump=s.grounded;fire=!s.grounded&&s.y<190&&s.vy<0;}
     else fire=true;
     if(s.direction!==dir)move=dir;
   }
 }
 return {...idle,right:move>0,left:move<0,jump,fire};
}
for(const stage of [0,1]){
 let s=initial(stage);
 for(let i=0;i<6000&&s.status==='playing';i++){
  const p=STAGES[stage].platforms.find(([x,w])=>s.x>=x&&s.x<x+w);
  const close= p&&p[0]+p[1]-s.x<32&&p[0]+p[1]<6000;
  const elevated=STAGES[stage].elevated.some(x=>!s.sheep.includes(x)&&s.x>=x-85&&s.x<x+10);
  s=step(s,bossActive(s)?fight(s,stage):{...idle,right:true,jump:!!close||elevated},stage,1/40);
  if(readyForBoss(s,stage))s=receiveCourage(s,stage);
 }
 assert.equal(s.status,'won'); assert.equal(s.hearts,3); assert.equal(s.sheep.length,STAGES[stage].sheep.length); assert.equal(s.enemyHP,0);
}
let s=initial(0);
for(let i=0;i<300;i++)s=step(s,{...idle,right:true},0,1/40);
assert.equal(s.status,'lost');
assert.equal(s.hearts,0);
assert.equal(step(s,idle,0,1/40),s);
console.log('David: two chapters winnable, fall damage and terminal state verified.');
let jump=initial(0);
const before=jump.x;
jump=step(jump,{...idle,right:true,jump:true,fire:true},0,1/40);
assert.ok(jump.x>before);
assert.ok(jump.y<220);
assert.equal(jump.grounded,false);
assert.equal(jump.shots.length,0); // windup before stone release
for(let i=0;i<8;i++)jump=step(jump,{...idle,right:true},0,1/40);
assert.ok(jump.x>before+30);
assert.equal(jump.shots.length,1); // exactly one release during the animation
console.log('Simultaneous movement, jump and shot verified.');
const {sheepPosition}=await import('../src/games/david/engine.ts');
for(const stage of [0,1]){
 for(const anchor of STAGES[stage].sheep){
  for(let t=0;t<20;t+=.1){
   const sheep=sheepPosition(anchor,t);
   assert.ok(Math.abs(sheep.x-anchor)<=18);
   assert.ok(STAGES[stage].platforms.some(([x,w])=>sheep.x>x&&sheep.x<x+w));
  }
 }
}
console.log('Sheep patrol stays on safe terrain.');

let throwState=initial(0);
throwState=step(throwState,{...idle,fire:true},0,.025);
assert.ok(throwState.throwTime>0);
for(let i=0;i<15;i++)throwState=step(throwState,idle,0,.025);
assert.equal(throwState.shots.length,1);
assert.equal(throwState.throwTime,0);
console.log('Sling windup, single projectile release and recovery verified.');
const {WORLD,retryFromMilestone}=await import('../src/games/david/engine.ts');
assert.ok(WORLD>=6000);
for(const stage of [0,1]){
 const level=STAGES[stage];
 assert.equal(level.zones.length,3);
 assert.equal(level.checkpoints.length,2);
 for(const point of level.checkpoints)assert.ok(level.platforms.some(([x,w])=>point>x+10&&point<x+w-10));
 const before={...initial(stage),x:level.checkpoints[0],milestone:level.checkpoints[0],hearts:0,status:'lost',sheep:[level.sheep[0]],stars:[level.stars[0]]};
 const after=retryFromMilestone(before);
 assert.equal(after.x,level.checkpoints[0]);
 assert.equal(after.hearts,3);
 assert.equal(after.status,'playing');
 assert.deepEqual(after.sheep,before.sheep);
 assert.deepEqual(after.stars,before.stars);
}
console.log('Extended chapters, safe refuges and checkpoint retry verified.');
const {restAtRefuge}=await import('../src/games/david/engine.ts');
for(const stage of [0,1]){
 const level=STAGES[stage];
 for(let index=0;index<2;index++){
  const point=level.checkpoints[index], mission=level.refuges[index];
  const base={...initial(stage),hearts:1,x:point,milestone:point};
  const rested=restAtRefuge(base,stage,index);
  assert.equal(rested.hearts,2);
  assert.equal(restAtRefuge(rested,stage,index),rested);
  let progress=rested;
  for(const x of mission.supplies){
   assert.ok(level.platforms.some(([a,w])=>x>a+6&&x<a+w-6));
   progress=step({...progress,x},idle,stage,.025);
  }
  assert.ok(mission.supplies.every(x=>progress.supplies.includes(x)));
  assert.equal(progress.hearts,3);
  assert.equal(step({...progress,hearts:2},idle,stage,.025).hearts,2);
  assert.deepEqual(retryFromMilestone({...progress,status:'lost',hearts:0}).supplies,progress.supplies);
 }
}
console.log('Four refuge missions, rest and one-time rewards verified.');
const {adventurePoints,sheepGround,GROUND}=await import('../src/games/david/engine.ts');
for(const stage of [0,1]){
 const level=STAGES[stage];
 const before={...initial(stage),x:level.gate,checkpoint:level.gate};
 assert.equal(step(before,{...idle,right:true},stage,.025).x,level.gate);
 assert.equal(readyForBoss(before,stage),false);
 assert.equal(receiveCourage(before,stage),before);
 const full={...before,sheep:level.sheep.slice(0,8),hearts:1};
 assert.equal(readyForBoss(full,stage),true);
 const brave=receiveCourage(full,stage);
 assert.equal(brave.hearts,3);
 assert.equal(brave.blessed,true);
 assert.equal(receiveCourage(brave,stage),brave);
 assert.equal(adventurePoints(full),800);
 const anchor=level.elevated[0];
 assert.equal(sheepGround(anchor,stage),GROUND-48);
 assert.equal(step({...initial(stage),x:anchor},idle,stage,.025).sheep.includes(anchor),false);
}
console.log('Rescue gate, elevated sheep, courage and points verified.');
for(const stage of [2,3]){
 let s=initial(stage);
 for(let i=0;i<10000&&s.status==='playing';i++){
  const p=STAGES[stage].platforms.find(([x,w])=>s.x>=x&&s.x<x+w);
  const close=p&&p[0]+p[1]-s.x<32&&p[0]+p[1]<6000;
  const elevated=STAGES[stage].elevated.some(x=>!s.sheep.includes(x)&&s.x>=x-85&&s.x<x+10);
  s=step(s,bossActive(s)?fight(s,stage):{...idle,right:true,jump:!!close||elevated},stage,.025);
  if(readyForBoss(s,stage))s=receiveCourage(s,stage);
 }
 assert.equal(s.status,'won',JSON.stringify({stage,x:s.x,hearts:s.hearts,items:s.sheep,enemy:s.enemyHP}));
 assert.equal(s.sheep.length,STAGES[stage].sheep.length);
}
console.log('Provision journey and five-stone Goliath finale verified.');
const {CHAPTERS,mountainLedges,WOLF_GUARDS,wolfPosition}=await import('../src/games/david/engine.ts');
assert.deepEqual(CHAPTERS,[4,0,1,2,3]);
const exploration=STAGES[4];
assert.equal(initial(4).enemyHP,0);
assert.equal(exploration.sheep.length,12);
assert.equal(readyForBoss(initial(4),4),false);
assert.equal(sheepGround(1380,4),GROUND-135);
assert.equal(step({...initial(4),x:1380},idle,4,.025).sheep.includes(1380),false);
for(const wolf of WOLF_GUARDS){
 const state={...initial(4),x:wolf.anchor};
 const locked=step(state,idle,4,.025);
 assert.equal(locked.sheep.includes(wolf.anchor),false);
 const pos=wolfPosition(wolf.x,.025);
 const saved=step({...state,shots:[{x:pos.x-10.5,y:GROUND-25,vx:420}]},idle,4,.025);
 assert.ok(saved.wolves.includes(wolf.anchor));
}
let climb={...initial(4),x:1210,checkpoint:1210};
for(const [target,y] of [[1235,GROUND-45],[1305,GROUND-90],[1380,GROUND-135]]){
 for(let i=0;i<180;i++){
  climb=step(climb,{...idle,right:climb.x<target-3,left:climb.x>target+3,jump:climb.y>y+1},4,.025);
  if(climb.grounded&&climb.y===y&&Math.abs(climb.x-target)<15)break;
 }
 assert.equal(climb.y,y,JSON.stringify({target,x:climb.x,y:climb.y}));
}
assert.ok(climb.sheep.includes(1380),JSON.stringify({x:climb.x,y:climb.y}));
assert.equal(mountainLedges(4).length,20);
console.log('Exploration, wolf rescue gates and three-tier mountain climb verified.');

for(const stage of [0,1,3]){
 const level=STAGES[stage];
 const start=receiveCourage({...initial(stage),x:level.gate,sheep:level.sheep.filter(x=>x<level.enemy-100)},stage);
 assert.equal(start.enemyHP,bossMaxHP(stage));
 assert.equal(step(start,{...idle,left:true},stage,.025).x,level.gate);
 assert.equal(step({...start,x:arenaRight(stage)},{...idle,right:true},stage,.025).x,arenaRight(stage));
 let fightState=start;
 for(let i=0;i<4000&&fightState.enemyHP>0&&fightState.status==='playing';i++)fightState=step(fightState,fight(fightState,stage),stage,.025);
 assert.equal(fightState.enemyHP,0);
 assert.ok(fightState.bossTime>=(stage===3?2.6:15));
 assert.equal(fightState.status,'playing');
 assert.ok(step({...fightState,x:level.gate},{...idle,left:true},stage,.025).x<level.gate);
 const retry=retryFromMilestone({...start,status:'lost',hearts:0,enemyHP:1},stage);
 assert.equal(retry.x,level.gate);assert.equal(retry.enemyHP,bossMaxHP(stage));assert.equal(retry.hearts,3);
 assert.deepEqual(retry.sheep,start.sheep);
}
console.log('All three boss encounters are winnable, locked until victory, and retry at arena.');

for(const stage of [0,1,3]){
 const level=STAGES[stage];
 const start=receiveCourage({...initial(stage),x:level.gate,sheep:level.sheep.filter(x=>x<level.enemy-100)},stage);
 const warning=stage===0?1.05:stage===1?1.35:1.5;
 const x=level.gate+200;
 const attack={...start,x,enemyX:x+10,bossTime:warning+.1,shield:0,enemyDir:-1};
 assert.equal(step(attack,idle,stage,.025).hearts,2);
 assert.equal(step({...attack,y:GROUND-60,grounded:false,vy:0},idle,stage,.025).hearts,3);
 const openTime=warning+(stage===0?.85:stage===1?1.05:1.1)+.1;
 const targetY=stage===3?goliathHead(start).y:GROUND-28;
 const stone=stage===3?{x:x+100-18-10.5,y:targetY,vx:420}:{x:x+100,y:targetY,vx:0};
 const target={...start,x,enemyX:x+100,bossTime:openTime,shots:[stone,{...stone}]};
 assert.equal(step(target,idle,stage,.025).enemyHP,start.enemyHP-1);
}
console.log('Jump dodges damage and a vulnerability window accepts at most one hit.');

const giant=receiveCourage({...initial(3),x:STAGES[3].gate,sheep:[...STAGES[3].sheep]},3);
const open={...giant,enemyX:STAGES[3].gate+200,enemyDir:-1,bossTime:2.7,shield:0};
assert.equal(giant.enemyHP,1);
const head=goliathHead(open);
const hit=(state,x,y,vx)=>step({...state,shots:[{x,y,vx}]},idle,3,.025);
const defeated=hit(open,head.x-10.5,head.y,420);
assert.equal(defeated.enemyHP,0);
assert.equal(bossActive(defeated),false);
assert.deepEqual(defeated.shockwaves,[]);
assert.equal(hit(open,head.x-10.5,head.y+25,420).enemyHP,giant.enemyHP);
assert.equal(hit(open,head.x+10.5,head.y,-420).enemyHP,giant.enemyHP);
assert.equal(hit({...open,bossTime:.1},head.x-10.5,head.y,420).enemyHP,giant.enemyHP);
const mirrored={...open,enemyDir:1};const mirrorHead=goliathHead(mirrored);
assert.equal(hit(mirrored,mirrorHead.x+10.5,mirrorHead.y,-420).enemyHP,giant.enemyHP-1);
const wave={...open,shockwaves:[{x:open.x+12,vx:-225}]};
assert.equal(step(wave,idle,3,.025).hearts,2);
assert.equal(step({...wave,y:GROUND-60,grounded:false,vy:0},idle,3,.025).hearts,3);
assert.equal(goliathRocks(3).length,3);assert.equal(goliathRocks(0).length,0);
console.log('Goliath: forehead only, frontal shot, closed guard, mirrored hitbox and jump over shockwave verified.');

// Progress saving and chapter score bounds.
{
  const { progressAfterWin, parseProgress, maxAdventurePoints, adventurePoints, CHAPTERS: CH, STAGES: ST, WOLF_GUARDS: WG } = await import('../src/games/david/engine.ts');
  let p = parseProgress(null);
  assert.deepEqual(p, { unlocked: 1, completed: false });
  assert.deepEqual(parseProgress('{"unlocked":99,"completed":"yes"}'), { unlocked: 5, completed: false });
  assert.deepEqual(parseProgress('garbage'), { unlocked: 1, completed: false });
  for (const chapter of CH) p = progressAfterWin(p, chapter);
  assert.deepEqual(p, { unlocked: 5, completed: true });
  assert.deepEqual(progressAfterWin({ unlocked: 4, completed: false }, CH[0]), { unlocked: 4, completed: false });
  for (const chapter of CH) {
    const l = ST[chapter];
    const full = { sheep: [...l.sheep], stars: [...l.stars], supplies: l.refuges.flatMap(r => r.supplies), wolves: chapter === 4 ? WG.map(w => w.anchor) : [] };
    assert.equal(adventurePoints(full), maxAdventurePoints(chapter));
  }
  console.log('Progress saving and chapter score bounds verified.');
}
{
 const start=initial(4);
 const full=step(start,{...idle,right:true},4,1/60);
 const half=step(start,{...idle,axis:.5},4,1/60);
 assert.ok(Math.abs((half.x-start.x)*2-(full.x-start.x))<1e-8);
 assert.equal(step(start,{...idle,axis:0},4,1/60).x,start.x);
 assert.equal(step(start,{...idle,axis:2},4,1/60).x,full.x);
 const combo=step(start,{...idle,axis:1,jump:true,fire:true},4,1/60);
 assert.ok(combo.x>start.x && !combo.grounded && combo.throwTime>0);
 console.log('Analog joystick speed, dead zone, clamp and multitouch actions verified.');
}
