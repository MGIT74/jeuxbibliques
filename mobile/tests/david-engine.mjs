import assert from 'node:assert/strict';
import {initial,step,STAGES,readyForBoss,receiveCourage} from '../src/games/david/engine.ts';
const idle={left:false,right:false,jump:false,fire:false};
for(const stage of [0,1]){
 let s=initial(stage);
 for(let i=0;i<6000&&s.status==='playing';i++){
  const p=STAGES[stage].platforms.find(([x,w])=>s.x>=x&&s.x<x+w);
  const close= p&&p[0]+p[1]-s.x<32&&p[0]+p[1]<6000;
  const wait=s.x>STAGES[stage].platforms.at(-1)[0]+25&&s.blessed&&s.enemyHP>0&&Math.abs(s.enemyX-s.x)<205;
  const elevated=STAGES[stage].elevated.some(x=>!s.sheep.includes(x)&&s.x>=x-85&&s.x<x+10);
  s=step(s,{...idle,right:!wait,jump:!!close||elevated,fire:wait},stage,1/40);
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
  const wait=stage===3&&s.blessed&&s.enemyHP>0&&s.enemyX-s.x<240;
  const elevated=STAGES[stage].elevated.some(x=>!s.sheep.includes(x)&&s.x>=x-85&&s.x<x+10);
  s=step(s,{...idle,right:!wait,jump:!!close||elevated||wait,fire:wait&&!s.grounded&&s.y<180},stage,.025);
  if(readyForBoss(s,stage))s=receiveCourage(s,stage);
 }
 assert.equal(s.status,'won',JSON.stringify({stage,x:s.x,hearts:s.hearts,items:s.sheep,enemy:s.enemyHP}));
 assert.equal(s.sheep.length,STAGES[stage].sheep.length);
}
console.log('Provision journey and five-stone Goliath finale verified.');
