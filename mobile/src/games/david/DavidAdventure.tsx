import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../../components/ui';
import { PlayerStats } from '../../components/PlayerStats';
import { tap } from '../../lib/feedback';
import { initial, step, STAGES, WIDTH, HEIGHT, WORLD, GROUND, THROW_DURATION, THROW_WINDUP, retryFromMilestone, restAtRefuge, starY, sheepPosition, type Controls, type Stage } from './engine';
const cover = require('../../../assets/david/cover.jpg');
const sprites = { david: require('../../../assets/david/david.png'), lion: require('../../../assets/david/lion.png'), bear: require('../../../assets/david/bear.png'), sheep: require('../../../assets/david/sheep.png') };
const runFrames = [require('../../../assets/david/run1.png'), require('../../../assets/david/run2.png'), require('../../../assets/david/run3.png'), require('../../../assets/david/run2.png')];
const jumpFrame = require('../../../assets/david/jump.png');
const animalFrames = {
  lion: [require('../../../assets/david/lion1.png'),require('../../../assets/david/lion2.png'),require('../../../assets/david/lion3.png')],
  bear: [require('../../../assets/david/bear1.png'),require('../../../assets/david/bear2.png'),require('../../../assets/david/bear3.png')],
  sheep: [require('../../../assets/david/sheep1.png'),require('../../../assets/david/sheep2.png'),require('../../../assets/david/sheep3.png')],
};
const throwFrames = [require('../../../assets/david/throw1.png'),require('../../../assets/david/throw2.png'),require('../../../assets/david/throw3.png')];
const davidFrames = [sprites.david, ...new Set(runFrames), jumpFrame, ...throwFrames];
const refugeArt = [
  [require('../../../assets/david/refuge-camp.png'),require('../../../assets/david/refuge-olives.png')],
  [require('../../../assets/david/refuge-forest.png'),require('../../../assets/david/refuge-cave.png')],
];
const blank = (): Controls => ({left:false,right:false,jump:false,fire:false});
export function DavidAdventure({onExit,onRequestExit}:{onExit:()=>void;onRequestExit:()=>void}) {
  const {colors}=useTheme();
  const [focused,setFocused]=useState(false);
  useFocusEffect(useCallback(()=>{setFocused(true);return()=>{setFocused(false);};},[]));
  const [stage,setStage]=useState<Stage>(0);
  const [started,setStarted]=useState(false);
  const [paused,setPaused]=useState(false);
  const [refugeDialog,setRefugeDialog]=useState<number|null>(null);
  const [foreground,setForeground]=useState(true);
  const [state,setState]=useState(()=>initial(0));
  const controls=useRef(blank());
  const pulses=useRef(blank());
  const current=useRef(state);
  const {width,height}=useWindowDimensions();
  const [available,setAvailable]=useState({width:0,height:0});
  const landscape=width>height;
  const areaWidth=available.width||Math.min(width,760);
  const areaHeight=available.height||height-100;
  const scale=landscape?Math.max(.35,Math.min(areaWidth/WIDTH,(areaHeight-38)/HEIGHT)):Math.min(areaWidth/WIDTH,Math.max(.45,(areaHeight-150)/HEIGHT),1.65);
  const viewport=landscape?Math.max(WIDTH,Math.min(WORLD,areaWidth/scale)):WIDTH;
  const camera=Math.max(0,Math.min(WORLD-viewport,state.x-viewport*.36));
  const level=STAGES[stage];
  const zone=level.checkpoints.filter(point=>state.x>=point).length;
  const visible=(x:number,w=0)=>x+w>=camera-100&&x<=camera+viewport+100;
  const activeMission=level.refuges.find((r,i)=>state.milestone>=level.checkpoints[i]&&!r.supplies.every(x=>state.supplies.includes(x)));
  const dialog=refugeDialog===null?null:level.refuges[refugeDialog];
  function leaveRefuge(){
    if(refugeDialog===null)return;
    const fresh=restAtRefuge(current.current,stage,refugeDialog);
    current.current=fresh;setState(fresh);setRefugeDialog(null);setPaused(false);
    controls.current=blank();pulses.current=blank();tap('success');
  }
  const progress=Math.min(100,Math.round(state.x/(WORLD-80)*100));
  function retry(){
    controls.current=blank();pulses.current=blank();
    const fresh=retryFromMilestone(current.current);
    current.current=fresh;setState(fresh);setRefugeDialog(null);setPaused(false);
  }
  function reset(next:Stage){controls.current=blank();pulses.current=blank();const fresh=initial(next);current.current=fresh;setState(fresh);setStage(next);setRefugeDialog(null);setPaused(false);setStarted(true);}
  useEffect(()=>{const sub=AppState.addEventListener('change',v=>{controls.current=blank();pulses.current=blank();setForeground(v==='active');});return()=>sub.remove();},[]);
  useEffect(()=>{
    if(!started||paused||refugeDialog!==null||!focused||!foreground||state.status!=='playing'){controls.current=blank();pulses.current=blank();return;}
    let id=0, last=0;
    const frame=(now:number)=>{
      if(!last)last=now;
      if(now-last>=25){
        const old=current.current;
        const next=step(old,{...controls.current,jump:controls.current.jump||pulses.current.jump,fire:controls.current.fire||pulses.current.fire},stage,(now-last)/1000);
        pulses.current=blank();
        last=now;current.current=next;setState(next);
        if(next.hearts<old.hearts)tap('error');
        if(next.supplies.length>old.supplies.length||next.sheep.length>old.sheep.length||next.enemyHP<old.enemyHP||next.milestone>old.milestone||next.status==='won')tap('success');
        if(next.status!=='playing')return;
        if(next.milestone>old.milestone){
          const index=(STAGES[stage].checkpoints as readonly number[]).indexOf(next.milestone);
          if(index>=0&&!next.resting.includes(index)){setRefugeDialog(index);return;}
        }
      }
      id=requestAnimationFrame(frame);
    };
    id=requestAnimationFrame(frame);
    return()=>{cancelAnimationFrame(id);controls.current=blank();pulses.current=blank();};
  },[started,paused,refugeDialog,focused,foreground,stage,state.status]);
  const textColor=colors.ink;
  const moving=controls.current.left!==controls.current.right;
  const throwElapsed=THROW_DURATION-state.throwTime;
  const davidFrame=state.throwTime>0?throwFrames[throwElapsed<THROW_WINDUP/2?0:throwElapsed<THROW_WINDUP?1:2]:!state.grounded?jumpFrame:moving?runFrames[Math.floor(state.elapsed*10)%runFrames.length]:sprites.david;
  if(!started)return <View style={{flex:1,padding:16,gap:12,justifyContent:'center',flexDirection:landscape?'row':'column',alignItems:landscape?'center':'stretch'}}>
    <StatusBar hidden={landscape}/><Image source={cover} style={{width:landscape?'48%':'100%',aspectRatio:16/9,borderRadius:18}} contentFit="cover"/>
    <View style={{flex:landscape?1:undefined,gap:landscape?5:12}}><Text style={{color:'#85b84b',fontSize:12,fontWeight:'800',letterSpacing:2}}>AVENTURE BIBLIQUE · BÊTA</Text>
    <Text style={{color:textColor,fontSize:landscape?20:27,fontWeight:'800'}}>David — L’aventure du berger</Text>
    <Text style={{color:colors.muted,fontSize:landscape?12:15,lineHeight:landscape?17:22}}>Explore six régions, retrouve les brebis perdues, franchis les ravins et repousse le lion puis l’ours avec ta fronde. Inspiré de 1 Samuel 17:34–37.</Text>
    <Button title="Commencer l’aventure" onPress={()=>reset(0)}/>
    <Button title="Retour aux jeux" variant="ghost" onPress={onExit}/>
    </View>
  </View>;
  return <View style={{flex:1,paddingHorizontal:landscape?0:9,paddingBottom:landscape?0:10,gap:landscape?0:8,justifyContent:landscape?'flex-start':'center'}} onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;setAvailable(old=>old.width===w-(landscape?0:18)&&old.height===h-(landscape?0:10)?old:{width:w-(landscape?0:18),height:h-(landscape?0:10)});}}>
    <StatusBar hidden={landscape}/><View style={{flexDirection:landscape?'row':'column',gap:6,justifyContent:'space-between',height:landscape?38:undefined,paddingHorizontal:landscape?8:0,alignItems:landscape?'center':'stretch'}}><View style={[s.top,landscape&&{flex:1}]}>{landscape&&<Pressable accessibilityRole="button" accessibilityLabel="Quitter le jeu" onPress={()=>{setPaused(true);onRequestExit();}} style={s.pause}><Text style={s.white}>‹</Text></Pressable>}<Text style={{color:textColor,fontWeight:'800',flex:1,fontSize:landscape?12:14}} numberOfLines={1}>{stage+1}/2 · {level.zones[zone]} · {progress}%</Text><Pressable accessibilityRole="button" onPress={()=>{controls.current=blank();pulses.current=blank();setPaused(p=>!p);}} style={s.pause}><Text style={s.white}>{paused?'▶':'Ⅱ'}</Text></Pressable></View>
    <View style={s.top}><Text style={{color:landscape?'#263b2b':textColor,fontSize:17,backgroundColor:landscape?'#ffffffc9':'transparent',borderRadius:8}}>{'❤️'.repeat(Math.max(0,state.hearts))}{'♡'.repeat(3-Math.max(0,state.hearts))}</Text><Text style={{color:landscape?'#263b2b':textColor,fontWeight:'700',backgroundColor:landscape?'#ffffffc9':'transparent',borderRadius:8}}>⭐ {state.stars.length}/{level.stars.length}    🐑 {state.sheep.length}/{level.sheep.length}</Text>{landscape&&<PlayerStats compact/>}</View></View>
    <View style={{width:viewport*scale,height:HEIGHT*scale,alignSelf:'center',overflow:'hidden',borderRadius:landscape?0:18,backgroundColor:'#83cef0'}}>
      <View pointerEvents="none" style={{width:viewport,height:HEIGHT,position:'absolute',left:(viewport*scale-viewport)/2,top:(HEIGHT*scale-HEIGHT)/2,transform:[{scale}]}}>
        <Scene camera={camera} viewport={viewport} stage={stage} zone={zone}/>
        {level.platforms.filter(([x,w])=>visible(x,w)).map(([x,w])=><View key={x} style={{position:'absolute',left:x-camera,top:GROUND,width:w,height:HEIGHT-GROUND+12,backgroundColor:stage===1?'#8f7657':zone===1?'#b18b5f':'#b77e45',borderTopWidth:9,borderTopColor:stage===1?'#638b56':'#7cb345',borderBottomColor:'#855b39',borderBottomWidth:10,borderRadius:5}}/>)}
        {level.checkpoints.map((x,index)=>visible(x)&&<View key={x} style={{position:'absolute',left:x-camera-72,top:GROUND-105,width:144,height:105,alignItems:'center'}}>
          <Image source={refugeArt[stage][index]} contentFit="contain" style={{width:144,height:105,position:'absolute',bottom:0}}/>
          <Text style={{position:'absolute',top:-20,color:'#fff',fontSize:10,fontWeight:'800',backgroundColor:'#243823',padding:4,borderRadius:6}}>{state.milestone>=x?'✓ ':''}{level.refuges[index].name}</Text>
        </View>)}
        {level.stars.filter(x=>!state.stars.includes(x)&&visible(x)).map(x=><Text key={x} style={{position:'absolute',left:x-camera-11,top:starY(x,stage)-13,fontSize:23}}>⭐</Text>)}
        {level.sheep.filter(x=>!state.sheep.includes(x)&&visible(x)).map(x=>{
          const sheep=sheepPosition(x,state.elapsed);
          return <Animal key={x} kind="sheep" x={sheep.x-camera} direction={sheep.direction} elapsed={state.elapsed+x*.012} />;
        })}
        {state.enemyHP>0&&visible(state.enemyX)&&<><Animal kind={level.animal} x={state.enemyX-camera} direction={state.enemyDir} elapsed={state.elapsed}/><View style={{position:'absolute',left:state.enemyX-camera-26,top:GROUND-79,width:52,height:6,borderRadius:4,backgroundColor:'#654432'}}><View style={{height:6,width:52*state.enemyHP/(stage===0?2:3),backgroundColor:'#e35f45',borderRadius:4}}/></View>{Math.abs(state.x-state.enemyX)<155&&<View style={{position:'absolute',left:state.enemyX-camera-10,top:GROUND-103,width:20,height:20,borderRadius:10,backgroundColor:'#b9342b',borderWidth:1,borderColor:'#ffe4a3',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#fff',fontSize:14,fontWeight:'900'}}>!</Text></View>}</>}

        {level.refuges.flatMap((refuge,index)=>state.milestone>=level.checkpoints[index]?refuge.supplies.filter(x=>!state.supplies.includes(x)&&visible(x)).map(x=><View key={x} style={{position:'absolute',left:x-camera-13,top:GROUND-32,width:26,height:28,borderRadius:9,backgroundColor:'#fff1abdc',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#b18a33'}}><Text style={{fontSize:19}}>{refuge.item}</Text></View>):[])}
        {visible(WORLD-65)&&<Text style={{position:'absolute',left:WORLD-65-camera,top:GROUND-59,fontSize:36}}>🏁</Text>}
        {state.shots.map((p,i)=><View key={i} style={{position:'absolute',left:p.x-camera-(p.vx>0?20:4),top:p.y-4,width:25,height:8,flexDirection:p.vx>0?'row':'row-reverse',alignItems:'center'}}><View style={{width:16,height:3,borderRadius:2,backgroundColor:'#ffedb9',opacity:.8}}/><View style={{width:8,height:8,borderRadius:4,backgroundColor:'#715540',borderWidth:1,borderColor:'#efcf9b'}}/></View>)}
        <View style={{position:'absolute',left:state.x-camera-24,top:state.y-58+(state.grounded&&moving?Math.sin(state.elapsed*20)*1.5:0),width:48,height:58,opacity:state.shield>0&&Math.floor(state.elapsed*10)%2===0?.45:1,transform:[{scaleX:state.direction}]}}>
          {davidFrames.map((frame,i)=><Image key={i} source={frame} contentFit="contain" style={{position:'absolute',width:throwFrames.includes(frame)?96:48,height:throwFrames.includes(frame)?72:58,left:throwFrames.includes(frame)?-24:0,top:throwFrames.includes(frame)?-14:0,opacity:frame===davidFrame?1:0}}/>)}
        </View>
      </View>
      {activeMission&&refugeDialog===null&&!paused&&state.status==='playing'&&<View pointerEvents="none" style={{position:'absolute',top:7,alignSelf:'center',backgroundColor:'#243823e8',paddingHorizontal:10,paddingVertical:5,borderRadius:12}}><Text style={{color:'#fff5cc',fontSize:12,fontWeight:'800'}}>{activeMission.item} {activeMission.goal} · {activeMission.supplies.filter(x=>state.supplies.includes(x)).length}/3 · +1 ❤️</Text></View>}
      {dialog&&refugeDialog!==null&&<View style={[s.overlay,{flexDirection:landscape?'row':'column',padding:landscape?12:8}]}>
        <Image source={refugeArt[stage][refugeDialog]} contentFit="contain" style={{width:landscape?'28%':'42%',height:landscape?'80%':65}}/>
        <View style={{flex:landscape?1:undefined,alignItems:'center',gap:7,paddingHorizontal:6}}>
          <Text style={{color:'#d6f4a8',fontSize:11,fontWeight:'800',letterSpacing:1}}>REFUGE {refugeDialog+1} · POINT DE REPRISE</Text>
          <Text style={s.result}>{dialog.name}</Text>
          <Text style={{color:'#f9e9c2',textAlign:'center',fontSize:12}}>{dialog.story}</Text>
          <Text style={{color:'#fff',fontSize:12}}>Repos : +1 ❤️ · Mission : +1 ❤️</Text>
          <Pressable accessibilityRole="button" onPress={leaveRefuge} style={s.action}><Text style={s.actionText}>Se reposer et partir →</Text></Pressable>
        </View>
      </View>}
      {refugeDialog===null&&(paused||state.status!=='playing')&&<View style={s.overlay}><Text style={s.result}>{paused?'Pause':state.status==='lost'?'Réessaie, David !':stage===0?'Le lion est repoussé !':'Bravo, courageux berger !'}</Text><Text style={{color:'#f9e9c2',textAlign:'center'}}>{paused?'Prêt à reprendre ?':state.status==='won'?'Toutes les brebis sont en sécurité.':state.milestone>55?'Reprends depuis le dernier refuge, sans perdre tes brebis ni tes étoiles.':'Tu peux recommencer le chapitre.'}</Text><Pressable style={s.action} onPress={()=>paused?setPaused(false):state.status==='lost'?retry():reset(stage===0?1:stage)}><Text style={s.actionText}>{paused?'Reprendre':state.status==='won'&&stage===0?'Chapitre 2 →':state.status==='lost'&&state.milestone>55?'Reprendre au refuge':'Rejouer'}</Text></Pressable>{state.status==='won'&&stage===1&&<Pressable onPress={onExit}><Text style={s.white}>Retour aux jeux</Text></Pressable>}</View>}
    </View>
    {!landscape&&<Text style={{color:colors.muted,textAlign:'center',fontSize:12}}>{state.enemyHP>0?'Sauve les brebis et repousse '+(stage===0?'le lion':'l’ours')+'.':state.sheep.length<level.sheep.length?'Retrouve les brebis restantes.':'Rejoins le drapeau !'}</Text>}
    <View style={[s.controls,landscape&&{position:'absolute',left:18,right:18,bottom:13},(paused||refugeDialog!==null||state.status!=='playing')&&{opacity:.35}]} key={`${stage}-${paused}-${refugeDialog}-${focused}-${foreground}-${state.status}`} pointerEvents={paused||refugeDialog!==null||state.status!=='playing'?'none':'box-none'}>
      <View style={s.controlGroup} pointerEvents="box-none"><Control label="←" name="Gauche" field="left" input={controls} pulses={pulses}/><Control label="→" name="Droite" field="right" input={controls} pulses={pulses}/></View>
      <View style={s.controlGroup} pointerEvents="box-none"><Control label="◎" name="Fronde" field="fire" input={controls} pulses={pulses}/><Control label="↑" name="Saut" field="jump" input={controls} pulses={pulses}/></View>
    </View>
  </View>;
}
// Keep each finger independent. Pressable's single responder can cancel a
// held direction when another finger starts a jump or shot.
function Control({label,name,field,input,pulses}:{label:string;name:string;field:keyof Controls;input:{current:Controls};pulses:{current:Controls}}){
  const fingers=useRef(new Set<number>());
  const [pressed,setPressed]=useState(false);
  const start=(event:GestureResponderEvent)=>{
    for(const touch of event.nativeEvent.changedTouches)fingers.current.add(touch.identifier);
    input.current[field]=true;
    if(field==='jump'||field==='fire')pulses.current[field]=true;
    setPressed(true);
  };
  const end=(event:GestureResponderEvent)=>{
    for(const touch of event.nativeEvent.changedTouches)fingers.current.delete(touch.identifier);
    input.current[field]=fingers.current.size>0;
    setPressed(input.current[field]);
  };
  const cancel=()=>{
    fingers.current.clear();input.current[field]=false;setPressed(false);
  };
  return <View accessible accessibilityRole="button" accessibilityLabel={name}
    onTouchStart={start} onTouchEnd={end} onTouchCancel={cancel}
    onAccessibilityTap={()=>{if(field==='jump'||field==='fire')pulses.current[field]=true;else {input.current[field]=true;setTimeout(()=>{input.current[field]=false;},180);}}}
    style={[s.control,pressed&&{backgroundColor:'#bce78b',transform:[{scale:.95}]}]}>
    <View pointerEvents="none" style={{alignItems:'center'}}><Text style={s.controlGlyph}>{label}</Text><Text style={s.controlLabel}>{name}</Text></View>
  </View>;
}
function Animal({kind,x,direction,elapsed}:{kind:keyof typeof animalFrames;x:number;direction:number;elapsed:number}){
  const small=kind==='sheep', width=small?50:90, height=small?42:67;
  const frames=animalFrames[kind];
  const cycle=[0,1,2,1];
  const selected=cycle[Math.floor(elapsed*(kind==='bear'?5:kind==='lion'?8:6))%cycle.length];
  const facing=small?direction:-direction;
  return <View style={{position:'absolute',left:x-width/2,top:GROUND-height,width,height,transform:[{scaleX:facing}]}}>
    {frames.map((source,i)=><Image key={i} source={source} contentFit="contain" style={{position:'absolute',width,height,opacity:i===selected?1:0}}/>)}
  </View>;
}
function Scene({camera,viewport,stage,zone}:{camera:number;viewport:number;stage:Stage;zone:number}){
 const tiles=(spacing:number,factor:number)=>Array.from({length:Math.ceil(viewport/spacing)+3},(_,i)=>Math.floor(camera*factor/spacing)+i-1);
 const distant=stage===1?['#789d9b','#9db8a8']:['#91b9b1','#a7c7bd'];
 const near=zone===1?['#a8a06a','#baba7b']:stage===1?['#6c956d','#8aa57b']:['#83ae68','#a6bd6d'];
 return <><View style={{position:'absolute',left:viewport*.7,top:17,width:53,height:53,borderRadius:30,backgroundColor:'#ffe8a0'}}/>
 {tiles(145,.12).map(i=><View key={'cloud'+i} style={{position:'absolute',left:i*145-camera*.12,top:23+Math.abs(i%3)*15,width:78,height:22,borderRadius:22,backgroundColor:'#eaf8ff',opacity:.8}}/>)}
 {tiles(155,.25).map(i=><View key={'hill'+i} style={{position:'absolute',left:i*155-camera*.25-60,top:100-Math.abs(i%3)*18,width:230,height:190,borderTopLeftRadius:150,borderTopRightRadius:150,backgroundColor:distant[Math.abs(i%2)]}}/>)}
 {tiles(130,.45).map(i=><View key={'near'+i} style={{position:'absolute',left:i*130-camera*.45-50,top:166-Math.abs(i%3)*9,width:190,height:120,borderTopLeftRadius:100,borderTopRightRadius:100,backgroundColor:near[Math.abs(i%2)]}}/>)}
 {tiles(230,1).map(i=>i*230+110).filter(x=>STAGES[stage].platforms.some(([a,w])=>x>a+28&&x<a+w-55)).map((x,i)=><View key={x} style={{position:'absolute',left:x-camera,top:GROUND-83,width:50,height:83}}><View style={{position:'absolute',left:22,top:30,width:8,height:53,backgroundColor:'#8b6038',borderRadius:4}}/><View style={{position:'absolute',left:0,top:0,width:50,height:43,borderRadius:22,backgroundColor:stage===1?'#43683f':i%2?'#638c43':'#527c43'}}/><View style={{position:'absolute',left:9,top:5,width:30,height:27,borderRadius:15,backgroundColor:'#7aa64b'}}/></View>)}
 </>;
}
const s=StyleSheet.create({top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},pause:{backgroundColor:'#263b2b',borderRadius:12,paddingHorizontal:15,paddingVertical:7},white:{color:'#fff',fontWeight:'800',fontSize:17},controls:{flexDirection:'row',justifyContent:'space-between',gap:8},controlGroup:{flexDirection:'row',gap:8},control:{width:64,height:66,borderRadius:20,backgroundColor:'#d8ebbae8',alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:'#78934d'},controlGlyph:{fontSize:28,fontWeight:'900',color:'#263b2b'},controlLabel:{fontSize:10,fontWeight:'700',color:'#263b2b'},overlay:{position:"absolute",top:0,bottom:0,left:0,right:0,backgroundColor:'#182920e8',alignItems:'center',justifyContent:'center',padding:12,gap:8},result:{color:'#fff',fontSize:19,fontWeight:'800',textAlign:'center'},action:{backgroundColor:'#d6f4a8',borderRadius:20,paddingHorizontal:18,paddingVertical:8},actionText:{color:'#263b2b',fontWeight:'800'}});
