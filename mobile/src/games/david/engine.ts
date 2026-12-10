export const WIDTH = 420, HEIGHT = 270, GROUND = 220, WORLD = 1800;
export type Controls = { left: boolean; right: boolean; jump: boolean; fire: boolean };
export type Stage = 0 | 1;
export const STAGES = [
  { title: 'Le lion des collines', animal: 'lion', platforms: [[0, 410], [480, 450], [1000, 800]], sheep: [270, 760, 1440], stars: [155, 340, 455, 590, 840, 965, 1170, 1530], enemy: 1280 },
  { title: 'L’ours de la vallée', animal: 'bear', platforms: [[0, 350], [430, 360], [870, 340], [1290, 510]], sheep: [240, 680, 1530], stars: [120, 310, 390, 550, 830, 1030, 1250, 1660], enemy: 1450 },
] as const;
export const THROW_WINDUP = .16, THROW_DURATION = .36;
export type Shot = { x: number; y: number; vx: number };
export type State = { x: number; y: number; vy: number; direction: 1|-1; grounded: boolean; hearts: number; stars: number[]; sheep: number[]; shots: Shot[]; enemyX: number; enemyHP: number; enemyDir: number; cooldown: number; throwTime: number; shield: number; elapsed: number; checkpoint: number; status: 'playing'|'won'|'lost' };
export function initial(stage: Stage): State {
  return {x: 55, y: GROUND, vy: 0, direction: 1, grounded: true, hearts: 3, stars: [], sheep: [], shots: [], enemyX: STAGES[stage].enemy, enemyHP: stage === 0 ? 2 : 3, enemyDir: -1, cooldown: 0, throwTime: 0, shield: 0, elapsed: 0, checkpoint: 55, status: 'playing'};
}
const near = (a: number,b: number,d: number) => Math.abs(a-b)<d;
export function step(previous: State, input: Controls, stage: Stage, dt: number): State {
  if(previous.status !== 'playing') return previous;
  dt = Math.min(dt, .05);
  const level = STAGES[stage];
  const s: State = {...previous, elapsed: previous.elapsed+dt, cooldown: Math.max(0,previous.cooldown-dt), throwTime: Math.max(0,previous.throwTime-dt), shield: Math.max(0,previous.shield-dt)};
  const dx = Number(input.right)-Number(input.left);
  if(dx) s.direction=dx>0?1:-1;
  s.x=Math.max(18,Math.min(WORLD-18,s.x+dx*180*dt));
  if(input.jump && s.grounded){s.vy=-355; s.grounded=false;}
  s.vy+=850*dt;
  s.y+=s.vy*dt;
  const land=level.platforms.some(([x,w])=>s.x>=x+6&&s.x<=x+w-6);
  s.grounded=false;
  if(land&&previous.y<=GROUND+1&&s.y>=GROUND&&s.vy>=0){s.y=GROUND;s.vy=0;s.grounded=true;s.checkpoint=s.x;}
  if(s.y>HEIGHT+50){
    s.hearts--; s.x=s.checkpoint; s.y=GROUND; s.vy=0; s.grounded=true;s.shield=1.5;
  }
  s.stars=level.stars.filter(x=>previous.stars.includes(x)||(near(s.x,x,22)&&near(s.y-22,starY(x,stage),36)));
  const enemyAlive=s.enemyHP>0;
  if(enemyAlive){
    const limit=level.enemy;
    s.enemyX+=s.enemyDir*(stage===0?48:38)*dt;
    if(s.enemyX<limit-95){s.enemyX=limit-95;s.enemyDir=1;}
    if(s.enemyX>limit+95){s.enemyX=limit+95;s.enemyDir=-1;}
  }
  s.shots=previous.shots.map(p=>({...p,x:p.x+p.vx*dt})).filter(p=>p.x>0&&p.x<WORLD&&Math.abs(p.x-s.x)<390);
  // Start the animation once per press/cooldown; release exactly once at the end of windup.
  const releaseAt=THROW_DURATION-THROW_WINDUP;
  if(previous.throwTime>releaseAt&&s.throwTime<=releaseAt){
    s.shots.push({x:s.x+s.direction*25,y:s.y-32,vx:s.direction*420});
  }
  if(input.fire&&s.cooldown===0){s.throwTime=THROW_DURATION;s.cooldown=.42;}
  if(enemyAlive){
    s.shots=s.shots.filter(p=>{
      if(s.enemyHP>0&&near(p.x,s.enemyX,34)&&near(p.y,GROUND-28,32)){s.enemyHP--;return false;}return true;
    });
    if(s.enemyHP>0&&s.shield===0&&near(s.x,s.enemyX,39)&&near(s.y,GROUND,40)){s.hearts--;s.shield=1.5;s.x=Math.max(18,s.x-45*s.direction);}
  }
  s.sheep=level.sheep.filter(x=>previous.sheep.includes(x)||(near(s.x,sheepPosition(x,s.elapsed).x,25)&&near(s.y,GROUND,38)&& (x<level.enemy-100||s.enemyHP===0)));
  if(s.hearts<=0)s.status='lost';
  else if(s.x>=WORLD-80&&s.enemyHP===0&&s.sheep.length===3)s.status='won';
  return s;
}
export function starY(x:number, stage:Stage){return STAGES[stage].platforms.some(([a,w])=>x>=a&&x<=a+w)?GROUND-47:GROUND-85;}

/** Sheep wander around their spawn point; collision uses the identical position. */
export function sheepPosition(anchor:number, elapsed:number){
  const phase=elapsed*1.35+anchor*.013;
  return {x:anchor+Math.sin(phase)*18, direction:Math.cos(phase)>=0?1:-1};
}
