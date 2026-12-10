export const WIDTH = 420, HEIGHT = 270, GROUND = 220, WORLD = 6000;
export type Controls = { left: boolean; right: boolean; jump: boolean; fire: boolean };
export type Stage = 0 | 1 | 2 | 3;
type Level = {title:string; animal:"lion"|"bear"|"none"|"goliath"; platforms:readonly (readonly [number,number])[]; sheep:readonly number[]; stars:readonly number[]; enemy:number; gate:number; elevated:readonly number[]; checkpoints:readonly number[]; zones:readonly string[]; refuges:readonly {name:string;story:string;item:string;goal:string;supplies:readonly number[]}[]};
export const STAGES: readonly Level[] = [
  {
    title: 'Le lion des collines', animal: 'lion',
    platforms: [[0,410],[480,450],[1000,510],[1590,550],[2210,420],[2710,490],[3270,330],[3680,520],[4275,370],[4725,420],[5225,775]],
    sheep: [270,760,1260,1880,2460,3040,3890,4500,5680],
    stars: [155,340,455,590,840,965,1170,1430,1550,1740,2070,2175,2350,2580,2670,2850,3130,3240,3460,3640,4050,4235,4610,4690,4880,5100,5180,5530,5800],
    enemy: 5450, gate:5090, elevated:[270,1260,2460,3890], checkpoints:[1900,3900],
    zones:['Les pâturages','Le chemin des rochers','La colline du lion'],
    refuges:[
      {name:'Le camp du berger', story:'Le troupeau a soif. Retrouve trois cruches d’eau près du chemin avant de poursuivre.', item:'💧', goal:'Cruches d’eau', supplies:[2020,2320,2510]},
      {name:'La maison des oliviers', story:'Le soir approche. Rassemble trois fagots pour préparer un feu et protéger le troupeau.', item:'🪵', goal:'Fagots de bois', supplies:[4080,4400,4550]},
    ],
  },
  {
    title: 'L’ours de la vallée', animal: 'bear',
    platforms: [[0,350],[430,360],[870,340],[1290,540],[1910,510],[2500,340],[2920,440],[3440,350],[3870,380],[4330,420],[4830,340],[5250,750]],
    sheep: [240,680,1030,1530,2110,2700,3150,4030,5770],
    stars: [120,310,390,550,750,830,1030,1250,1430,1760,1870,2070,2350,2460,2660,2800,2880,3110,3310,3400,3620,3830,4060,4290,4510,4790,5000,5210,5680,5900],
    enemy: 5500, gate:5120, elevated:[240,1030,2700,4030], checkpoints:[2100,4020],
    zones:['La vallée verdoyante','Le passage des ravins','Le refuge de l’ours'],
    refuges:[
      {name:'L’abri de la forêt', story:'Les brebis sont affamées. Retrouve trois sacs de nourriture sur le sentier.', item:'🌾', goal:'Sacs de nourriture', supplies:[2200,2580,2770]},
      {name:'La grotte du voyageur', story:'Il fait sombre près de la grotte. Rassemble trois lampes pour éclairer le chemin.', item:'🏺', goal:'Lampes à huile', supplies:[4140,4450,4630]},
    ],
  },
  {title:'La route vers Éla',animal:'none',platforms:[[0,390],[470,430],[980,490],[1550,500],[2130,430],[2640,470],[3190,450],[3720,480],[4280,430],[4790,420],[5290,710]],sheep:[280,780,1300,1840,2410,3000],stars:[140,360,450,700,1100,1500,1750,2100,2350,2600,2850,3150,3500,4100,4700,5200,5600],enemy:6000,gate:5990,elevated:[280,1300,2410],checkpoints:[1800,3900],zones:['Le chemin de Jessé','Les ravins','Le camp d’Israël'],refuges:[{name:'Halte du voyageur',story:'Jessé a demandé à David de porter des provisions à ses frères.',item:'🍞',goal:'Pains',supplies:[2000,2300,2500]},{name:'Camp d’Israël',story:'David arrive au camp. Continue avec courage.',item:'🧀',goal:'Fromages',supplies:[4100,4500,4900]}]},
  {title:'David contre Goliath',animal:'goliath',platforms:[[0,420],[500,450],[1030,550],[1660,550],[2290,500],[2870,500],[3450,530],[4060,500],[4640,1360]],sheep:[320,1270,2000,3100,4380],stars:[150,410,590,990,1450,1610,1850,2250,2540,2800,3200,3400,3800,4040,4500,4800,5800],enemy:5550,gate:4780,elevated:[320,1270,3100,4380],checkpoints:[1900,4200],zones:['La vallée d’Éla','Le torrent','Face au géant'],refuges:[{name:'Le torrent',story:'David choisit cinq pierres lisses et garde sa fronde.',item:'💧',goal:'Eau',supplies:[2110,2500,2700]},{name:'Avant le combat',story:'David refuse de compter sur une armure trop lourde. Il avance avec confiance.',item:'⭐',goal:'Étoiles',supplies:[4300,4500,4700]}]},
];
export const THROW_WINDUP = .16, THROW_DURATION = .36;
export type Shot = { x: number; y: number; vx: number };
export type State = { x: number; y: number; vy: number; direction: 1|-1; grounded: boolean; hearts: number; stars: number[]; sheep: number[]; shots: Shot[]; enemyX: number; enemyHP: number; enemyDir: number; cooldown: number; throwTime: number; shield: number; elapsed: number; checkpoint: number; milestone: number; supplies: number[]; resting: number[]; blessed: boolean; status: 'playing'|'won'|'lost' };
export function initial(stage: Stage): State {
  return {x: 55, y: GROUND, vy: 0, direction: 1, grounded: true, hearts: 3, stars: [], sheep: [], shots: [], enemyX: STAGES[stage].enemy, enemyHP: stage === 0 ? 2 : stage===1?3:stage===2?0:1, enemyDir: -1, cooldown: 0, throwTime: 0, shield: 0, elapsed: 0, checkpoint: 55, milestone: 55, supplies: [], resting: [], blessed: false, status: 'playing'};
}
const near = (a: number,b: number,d: number) => Math.abs(a-b)<d;
export function step(previous: State, input: Controls, stage: Stage, dt: number): State {
  if(previous.status !== 'playing') return previous;
  dt = Math.min(dt, .05);
  const level = STAGES[stage];
  const s: State = {...previous, elapsed: previous.elapsed+dt, cooldown: Math.max(0,previous.cooldown-dt), throwTime: Math.max(0,previous.throwTime-dt), shield: Math.max(0,previous.shield-dt)};
  const dx = Number(input.right)-Number(input.left);
  if(dx) s.direction=dx>0?1:-1;
  s.x=Math.max(18,Math.min(s.blessed||stage===2?WORLD-18:level.gate,s.x+dx*180*dt));
  if(input.jump && s.grounded){s.vy=-355; s.grounded=false;}
  s.vy+=850*dt;
  s.y+=s.vy*dt;
  const land=level.platforms.some(([x,w])=>s.x>=x+6&&s.x<=x+w-6);
  s.grounded=false;
  const surfaces=[...level.elevated.filter(x=>Math.abs(s.x-x)<=43).map(()=>GROUND-48),...(land?[GROUND]:[])];
  const landing=surfaces.sort((a,b)=>a-b).find(y=>previous.y<=y+1&&s.y>=y&&s.vy>=0);
  if(landing!==undefined){s.y=landing;s.vy=0;s.grounded=true;if(landing===GROUND)s.checkpoint=s.x; for(const point of level.checkpoints)if(s.x>=point)s.milestone=Math.max(s.milestone,point);}
  if(s.y>HEIGHT+50){
    s.hearts--; s.x=s.checkpoint; s.y=GROUND; s.vy=0; s.grounded=true;s.shield=1.5;
  }
  s.stars=level.stars.filter(x=>previous.stars.includes(x)||(near(s.x,x,22)&&near(s.y-22,starY(x,stage),36)));
  const enemyAlive=s.enemyHP>0&&s.blessed;
  const phase=goliathPhase(s);
  if(enemyAlive){
    const limit=level.enemy;
    s.enemyX+=s.enemyDir*(stage===0?48:stage===1?38:phase==="attack"?85:15)*dt;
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
      if(s.enemyHP>0&&near(p.x,s.enemyX,34)&&(stage===3?phase==="open"&&near(p.y,GROUND-107,24):near(p.y,GROUND-28,32))){s.enemyHP--;return false;}return true;
    });
    if(s.enemyHP>0&&s.shield===0&&near(s.x,s.enemyX,stage===3&&phase==="attack"?135:39)&&near(s.y,GROUND,stage===3?28:40)){s.hearts--;s.shield=1.5;s.x=Math.max(18,s.x-45*s.direction);}
  }
  s.sheep=level.sheep.filter(x=>previous.sheep.includes(x)||(near(s.x,stage>=2?x:sheepPosition(x,s.elapsed).x,25)&&near(s.y,sheepGround(x,stage),25)&& (x<level.enemy-100||s.enemyHP===0)));
  // Each refuge offers a one-time field mission and one heart on completion.
  s.supplies=level.refuges.flatMap((refuge,index)=>s.milestone>=level.checkpoints[index]
    ?refuge.supplies.filter(x=>previous.supplies.includes(x)||(near(s.x,x,22)&&near(s.y,GROUND,40))):[]);
  for(const refuge of level.refuges){
    if(refuge.supplies.every(x=>s.supplies.includes(x))&&!refuge.supplies.every(x=>previous.supplies.includes(x))){
      s.hearts=Math.min(3,s.hearts+1);
    }
  }
  if(s.hearts<=0)s.status='lost';
  else if(s.x>=WORLD-80&&s.enemyHP===0&&s.sheep.length===level.sheep.length)s.status='won';
  return s;
}
export function starY(x:number, stage:Stage){return STAGES[stage].platforms.some(([a,w])=>x>=a&&x<=a+w)?GROUND-47:GROUND-85;}

/** Sheep wander around their spawn point; collision uses the identical position. */
export function sheepPosition(anchor:number, elapsed:number){
  const phase=elapsed*1.35+anchor*.013;
  return {x:anchor+Math.sin(phase)*18, direction:Math.cos(phase)>=0?1:-1};
}

/** Retry from the last marked refuge; preserve rescued sheep and stars. */
export function retryFromMilestone(state:State):State {
  return {...state,x:state.milestone,y:GROUND,vy:0,grounded:true,hearts:3,shield:1.5,checkpoint:state.milestone,shots:[],throwTime:0,cooldown:0,status:'playing'};
}

/** A refuge is a one-time rest stop; it restores a heart and records the visit. */
export function restAtRefuge(state:State,stage:Stage,index:number):State {
  const point=STAGES[stage].checkpoints[index];
  if(point===undefined||state.status!=='playing'||state.milestone<point||state.resting.includes(index))return state;
  return {...state,hearts:Math.min(3,state.hearts+1),resting:[...state.resting,index]};
}

export function sheepGround(anchor:number,stage:Stage):number {
  return (STAGES[stage].elevated as readonly number[]).includes(anchor)?GROUND-48:GROUND;
}
export function readyForBoss(state:State,stage:Stage):boolean {
  const level=STAGES[stage];
  return stage!==2&&!state.blessed&&state.status==='playing'&&state.x>=level.gate-2&&state.grounded&&level.sheep.filter(x=>x<level.enemy-100).every(x=>state.sheep.includes(x));
}
export function receiveCourage(state:State,stage:Stage):State {
  return readyForBoss(state,stage)?{...state,blessed:true,hearts:3,shield:2,shots:[],throwTime:0,cooldown:0}:state;
}
export const adventurePoints=(state:State)=>state.sheep.length*100+state.stars.length*10+state.supplies.length*20;

export const goliathPhase=(state:State):"warning"|"attack"|"open"=>{const t=state.elapsed%4;return t<1.2?"warning":t<2.1?"attack":"open";};
