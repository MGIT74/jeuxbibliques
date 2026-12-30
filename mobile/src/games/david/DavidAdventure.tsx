import { trUI } from '../../lib/i18n';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { TouchInput, type TouchControl } from './touchInput';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../../components/ui';
import { PlayerStats } from '../../components/PlayerStats';
import { tap } from '../../lib/feedback';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../../contexts/AuthContext';
import { Confetti } from '../../components/Confetti';
import { initial, step, STAGES, WIDTH, HEIGHT, WORLD, GROUND, THROW_DURATION, THROW_WINDUP, retryFromMilestone, restAtRefuge, starY, sheepPosition, sheepGround, readyForBoss, receiveCourage, adventurePoints, goliathPhase, bossPhase, bossActive, bossMaxHP, arenaRight, goliathHead, goliathRocks, CHAPTERS, chapterNumber, nextChapter, mountainLedges, WOLF_GUARDS, wolfPosition, maxAdventurePoints, progressAfterWin, parseProgress, type DavidProgress, type Controls, type Stage } from './engine';
const cover = require('../../../assets/david/cover.jpg');
const sprites = { david: require('../../../assets/david/david.png'), lion: require('../../../assets/david/lion.png'), bear: require('../../../assets/david/bear.png'), sheep: require('../../../assets/david/sheep.png') };
const runFrames = [require('../../../assets/david/run1.png'), require('../../../assets/david/run2.png'), require('../../../assets/david/run3.png'), require('../../../assets/david/run2.png')];
const jumpFrame = require('../../../assets/david/jump.png');
const animalFrames = {
  wolf:[require("../../../assets/david/wolf1.webp"),require("../../../assets/david/wolf2.webp"),require("../../../assets/david/wolf3.webp")],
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
  const {user,saveScore}=useAuth();
  const progressKey=`david_progress_${String(user?.id??'guest').replace(/[^A-Za-z0-9._-]/g,'')}`;
  const [saved,setSaved]=useState<DavidProgress>({unlocked:1,completed:false});
  const savedRef=useRef(saved);
  const [scoreSave,setScoreSave]=useState<'idle'|'saving'|'ok'|'error'>('idle');
  const submitted=useRef(false);
  useEffect(()=>{let live=true;SecureStore.getItemAsync(progressKey).then(raw=>{if(!live)return;const p=parseProgress(raw);savedRef.current=p;setSaved(p);}).catch(()=>{});return()=>{live=false;};},[progressKey]);
  function chapterWon(won:ReturnType<typeof initial>,chapter:Stage){
    const next=progressAfterWin(savedRef.current,chapter);
    savedRef.current=next;setSaved(next);SecureStore.setItemAsync(progressKey,JSON.stringify(next)).catch(()=>{});
    if(submitted.current||!user)return;
    submitted.current=true;setScoreSave('saving');
    const max=maxAdventurePoints(chapter);
    saveScore({game_slug:'david',score:Math.min(max,adventurePoints(won)),max_score:max,difficulty:'medium',time_spent:Math.max(1,Math.round(won.elapsed))})
      .then(()=>setScoreSave('ok')).catch(()=>setScoreSave('error'));
  }
  const [focused,setFocused]=useState(false);
  useFocusEffect(useCallback(()=>{setFocused(true);return()=>{setFocused(false);};},[]));
  const [stage,setStage]=useState<Stage>(CHAPTERS[0]);
  const [started,setStarted]=useState(false);
  const [paused,setPaused]=useState(false);
  const [mapOpen,setMapOpen]=useState(false);
  const [faithScene,setFaithScene]=useState(false);
  const [lessonAnswer,setLessonAnswer]=useState<number|null>(null);
  const [refugeDialog,setRefugeDialog]=useState<number|null>(null);
  const [foreground,setForeground]=useState(true);
  const [state,setState]=useState(()=>initial(CHAPTERS[0]));
  const controls=useRef(blank());
  const pulses=useRef(blank());
  const touchBridge=useRef<((event:GestureResponderEvent,kind:'move'|'end'|'cancel')=>void)|null>(null);
  const current=useRef(state);
  const {width,height}=useWindowDimensions();
  const [available,setAvailable]=useState({width:0,height:0});
  const landscape=width>height;
  const insets=useSafeAreaInsets();
  const keyboard=useRef(new Set<string>());
  const [settings,setSettings]=useState(false);
  const blocked=!started||paused||mapOpen||faithScene||refugeDialog!==null||!focused||!foreground||state.status!=='playing';
  const compact=height<420;
  const hudTop=insets.top+8;
  const noticeTop=hudTop+(width<850?82:48);
  const areaWidth=available.width||width;
  const areaHeight=available.height||height;
  const scale=areaHeight/HEIGHT;
  const viewport=areaWidth/scale;
  const camera=Math.max(0,Math.min(WORLD-viewport,state.x-viewport*.36));
  const level=STAGES[stage];
  const fighting=bossActive(state);
  const phase=bossPhase(state,stage);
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
    const fresh=retryFromMilestone(current.current,stage);
    current.current=fresh;setState(fresh);setRefugeDialog(null);setPaused(false);setMapOpen(true);
  }
  function reset(next:Stage){submitted.current=false;setScoreSave('idle');controls.current=blank();pulses.current=blank();const fresh=initial(next);current.current=fresh;setState(fresh);setStage(next);setRefugeDialog(null);setPaused(false);setMapOpen(true);setFaithScene(false);setLessonAnswer(null);setStarted(true);}
  useEffect(()=>{const sub=AppState.addEventListener('change',v=>{controls.current=blank();pulses.current=blank();setForeground(v==='active');});return()=>sub.remove();},[]);
  useEffect(()=>{
    if(Platform.OS!=='web'||blocked)return;
    const keys:Record<string,'left'|'right'|'jump'|'fire'>={ArrowLeft:'left',a:'left',q:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',z:'jump',' ':'jump',f:'fire',x:'fire'};
    const down=(e:KeyboardEvent)=>{const field=keys[e.key];if(!field)return;e.preventDefault();keyboard.current.add(e.key);if(!e.repeat&&(field==='jump'||field==='fire'))pulses.current[field]=true;};
    const up=(e:KeyboardEvent)=>{if(keys[e.key]){e.preventDefault();keyboard.current.delete(e.key);}};
    const clear=()=>{keyboard.current.clear();controls.current=blank();pulses.current=blank();};
    const prevent=(e:Event)=>e.preventDefault();
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
    document.addEventListener('touchmove',prevent,{passive:false});
    document.addEventListener('gesturestart',prevent,{passive:false});
    return()=>{clear();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('touchmove',prevent);document.removeEventListener('gesturestart',prevent);};
  },[blocked]);
  useEffect(()=>{
    if(!started||paused||mapOpen||faithScene||refugeDialog!==null||!focused||!foreground||state.status!=='playing'){controls.current=blank();pulses.current=blank();return;}
    let id=0, last=0;
    const frame=(now:number)=>{
      if(!last)last=now;
      if(now>last){
        const old=current.current;
        const k=keyboard.current;
        const keyboardAxis=Number(k.has('ArrowRight')||k.has('d'))-Number(k.has('ArrowLeft')||k.has('a')||k.has('q'));
        const next=step(old,{axis:keyboardAxis||controls.current.axis,left:controls.current.left||k.has('ArrowLeft')||k.has('a')||k.has('q'),right:controls.current.right||k.has('ArrowRight')||k.has('d'),jump:controls.current.jump||pulses.current.jump||k.has('ArrowUp')||k.has('w')||k.has('z')||k.has(' '),fire:controls.current.fire||pulses.current.fire||k.has('f')||k.has('x')},stage,(now-last)/1000);
        pulses.current=blank();
        last=now;current.current=next;setState(next);
        if(next.hearts<old.hearts)tap('error');
        if(next.supplies.length>old.supplies.length||next.sheep.length>old.sheep.length||next.enemyHP<old.enemyHP||next.milestone>old.milestone||next.status==='won')tap('success');
        if(next.status==='won'&&old.status!=='won')chapterWon(next,stage);
        if(next.status!=='playing'){if(next.status==='won')setMapOpen(true);return;}
        if(readyForBoss(next,stage)){setFaithScene(true);setMapOpen(true);return;}
        if(next.milestone>old.milestone){
          const index=(STAGES[stage].checkpoints as readonly number[]).indexOf(next.milestone);
          if(index>=0&&!next.resting.includes(index)){setRefugeDialog(index);setMapOpen(true);return;}
        }
      }
      id=requestAnimationFrame(frame);
    };
    id=requestAnimationFrame(frame);
    return()=>{cancelAnimationFrame(id);controls.current=blank();pulses.current=blank();};
  },[started,paused,mapOpen,faithScene,refugeDialog,focused,foreground,stage,state.status]);
  const textColor=colors.ink;
  const moving=(controls.current.left||['ArrowLeft','a','q'].some(k=>keyboard.current.has(k)))!==(controls.current.right||['ArrowRight','d'].some(k=>keyboard.current.has(k)));
  const throwElapsed=THROW_DURATION-state.throwTime;
  const davidFrame=state.throwTime>0?throwFrames[throwElapsed<THROW_WINDUP/2?0:throwElapsed<THROW_WINDUP?1:2]:!state.grounded?jumpFrame:moving?runFrames[Math.floor(state.elapsed*10)%runFrames.length]:sprites.david;
  if(!started)return <View style={{flex:1,padding:16+Math.max(insets.top,insets.bottom,insets.left,insets.right),gap:12,justifyContent:'center',flexDirection:landscape?'row':'column',alignItems:landscape?'center':'stretch'}}>
    <StatusBar hidden={landscape}/><Image source={cover} style={{width:landscape?'48%':'100%',aspectRatio:16/9,borderRadius:18}} contentFit="cover"/>
    <View style={{flex:landscape?1:undefined,gap:landscape?5:12}}><Text style={{color:'#85b84b',fontSize:12,fontWeight:'800',letterSpacing:2}}>AVENTURE BIBLIQUE · {CHAPTERS.length} CHAPITRES</Text>
    <Text style={{color:textColor,fontSize:landscape?20:27,fontWeight:'800'}}>{trUI("David — L’aventure du berger")}</Text>
    <Text style={{color:colors.muted,fontSize:landscape?12:15,lineHeight:landscape?17:22}}>{trUI("Ton troupeau s’est dispersé ! Pars à la recherche des brebis, prends soin d’elles et apprends à faire confiance à Dieu. Aventure imaginée à partir de 1 Samuel 17.")}</Text>
    {saved.unlocked>1?<Button title={`Continuer · Chapitre ${saved.unlocked}`} onPress={()=>reset(CHAPTERS[saved.unlocked-1])}/>:<Button title={trUI("Voir la carte et commencer")} onPress={()=>reset(CHAPTERS[0])}/>}
    {saved.unlocked>1&&<View style={{gap:6}}><Text style={{color:colors.muted,fontSize:12,fontWeight:'700'}}>{saved.completed?'🏆 Aventure terminée · rejoue un chapitre':'Rejouer un chapitre débloqué'}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{CHAPTERS.map((chapter,i)=>{const open=i<saved.unlocked;return <Pressable key={chapter} accessibilityRole="button" accessibilityLabel={`Chapitre ${i+1} : ${STAGES[chapter].title}${open?'':' (verrouillé)'}`} disabled={!open} onPress={()=>reset(chapter)} style={{paddingHorizontal:12,paddingVertical:7,borderRadius:999,backgroundColor:open?'#2f6b3f':colors.surface,borderWidth:1,borderColor:open?'#2f6b3f':colors.border,opacity:open?1:.55}}><Text style={{color:open?'#fff':colors.muted,fontWeight:'800',fontSize:13}}>{open?'':'🔒 '}{i+1}</Text></Pressable>;})}</View></View>}
    <Button title={trUI("Retour aux jeux")} variant="ghost" onPress={onExit}/>
    </View>
  </View>;
  return <View style={{flex:1,overflow:'hidden',backgroundColor:'#83cef0'}} onTouchMoveCapture={e=>touchBridge.current?.(e,'move')} onTouchEndCapture={e=>touchBridge.current?.(e,'end')} onTouchCancelCapture={e=>touchBridge.current?.(e,'cancel')} onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;setAvailable(old=>old.width===w&&old.height===h?old:{width:w,height:h});}}>
    <StatusBar hidden/>
    <View style={{flex:1,overflow:'hidden',backgroundColor:'#83cef0'}}>
      <View pointerEvents="none" style={{width:viewport,height:HEIGHT,position:'absolute',left:(viewport*scale-viewport)/2,top:(HEIGHT*scale-HEIGHT)/2,transform:[{scale}]}}>
        <Scene camera={camera} viewport={viewport} stage={stage} zone={zone}/>
        {level.platforms.filter(([x,w])=>visible(x,w)).map(([x,w])=><View key={x} style={{position:'absolute',left:x-camera,top:GROUND,width:w,height:HEIGHT-GROUND+12,backgroundColor:stage===1?'#8f7657':zone===1?'#b18b5f':'#b77e45',borderTopWidth:9,borderTopColor:stage===1?'#638b56':'#7cb345',borderBottomColor:'#855b39',borderBottomWidth:10,borderRadius:5}}/>)}
        {state.blessed&&visible(level.gate,WORLD-level.gate)&&<View style={{position:'absolute',left:level.gate-camera,top:GROUND,width:WORLD-level.gate,height:HEIGHT-GROUND+12,backgroundColor:'#a57b50',borderTopWidth:9,borderTopColor:'#88a94e',borderBottomWidth:10,borderBottomColor:'#855b39'}}/>}
        {fighting&&[level.gate,arenaRight(stage)].filter(x=>visible(x)).map(x=><View key={'arena'+x} style={{position:'absolute',left:x-camera-6,top:GROUND-150,width:12,height:150,backgroundColor:'#775148',borderColor:'#ffce83',borderWidth:2,borderRadius:4}}><Text style={{position:'absolute',top:4,left:-29,width:70,textAlign:'center',fontSize:10,fontWeight:'900',color:'#fff',backgroundColor:'#8a312c'}}>{trUI("🔒 FERMÉ")}</Text></View>)}
        {fighting&&goliathRocks(stage).filter(p=>visible(p.x,p.w)).map(p=><View key={'rock'+p.x} style={{position:'absolute',left:p.x-camera-p.w/2,top:p.y,width:p.w,height:GROUND-p.y,backgroundColor:'#8d8176',borderTopColor:'#c6b99a',borderTopWidth:5,borderRightWidth:5,borderRightColor:'#63594d',borderRadius:9}}/>)}
        {fighting&&stage===3&&state.shockwaves.filter(w=>visible(w.x)).map((w,i)=><View key={i} style={{position:'absolute',left:w.x-camera-17,top:GROUND-23,width:34,height:23,alignItems:'center',justifyContent:'center'}}><View style={{position:'absolute',bottom:1,width:34,height:12,borderRadius:16,backgroundColor:'#ffb34a88'}}/><Text style={{color:'#fff5b0',fontSize:22,fontWeight:'900',transform:[{scaleX:w.vx>0?1:-1}]}}>»</Text></View>)}
        {level.platforms.filter(([x,w])=>visible(x,w)).flatMap(([x,w])=>Array.from({length:Math.floor(w/28)},(_,i)=>x+14+i*28).filter(x=>visible(x,20)).map((x,i)=><View key={'texture'+x} style={{position:'absolute',left:x-camera,top:GROUND+12+(i%3)*9,width:12+i%4*3,height:5,borderRadius:5,backgroundColor:i%2?'#96613c66':'#e0ad7066'}}/>))}
        {level.platforms.filter(([x,w])=>visible(x,w)).flatMap(([x,w])=>Array.from({length:Math.floor(w/36)},(_,i)=>x+12+i*36).filter(x=>visible(x,14)).map((x,i)=><View key={'grass'+x} style={{position:'absolute',left:x-camera,top:GROUND+2,width:14,height:5+i%3*3,borderBottomLeftRadius:7,borderBottomRightRadius:7,backgroundColor:stage===1?'#638b56':'#7cb345'}}/>))}
        {level.checkpoints.map((x,index)=>visible(x)&&<View key={x} style={{position:'absolute',left:x-camera-72,top:GROUND-105,width:144,height:105,alignItems:'center'}}>
          <Image source={refugeArt[stage%2][index]} contentFit="contain" style={{width:144,height:105,position:'absolute',bottom:0}}/>
          <Text style={{position:'absolute',top:-20,color:'#fff',fontSize:10,fontWeight:'800',backgroundColor:'#243823',padding:4,borderRadius:6}}>{state.milestone>=x?'✓ ':''}{level.refuges[index].name}</Text>
        </View>)}
        {mountainLedges(stage).filter(p=>visible(p.x,p.w)).map(p=><View key={p.x} style={{position:'absolute',left:p.x-camera-p.w/2,top:p.y,width:p.w,height:GROUND-p.y,backgroundColor:'#92765d',borderTopWidth:6,borderTopColor:'#8ba64c',borderRightWidth:5,borderRightColor:'#705c49',borderRadius:8}}/>)}
        {stage===4&&WOLF_GUARDS.filter(w=>!state.wolves.includes(w.anchor)&&visible(w.x,100)).map(w=>{const pos=wolfPosition(w.x,state.elapsed);return <Animal key={w.anchor} kind="wolf" x={pos.x-camera} direction={pos.direction} elapsed={state.elapsed}/>})}
        {level.elevated.filter(x=>visible(x,86)).map(x=><View key={'ledge'+x} style={{position:'absolute',left:x-camera-43,top:GROUND-48,width:86,height:18,borderTopWidth:5,borderTopColor:'#8db747',backgroundColor:'#ae8050',borderRadius:5,borderBottomWidth:4,borderBottomColor:'#875d35'}}/>)}
        {level.stars.filter(x=>!state.stars.includes(x)&&visible(x)).map(x=><Text key={x} style={{position:'absolute',left:x-camera-11,top:starY(x,stage)-13,fontSize:23}}>⭐</Text>)}
        {level.sheep.filter(x=>!state.sheep.includes(x)&&visible(x)).map(x=>{
          if(stage===2||stage===3)return <Text key={x} style={{position:"absolute",left:x-camera-12,top:sheepGround(x,stage)-29,fontSize:26}}>{stage===3?"🪨":"🍞"}</Text>;
          const sheep=sheepPosition(x,state.elapsed);
          return <Fragment key={x}><Animal kind="sheep" x={sheep.x-camera} direction={sheep.direction} elapsed={state.elapsed+x*.012} ground={sheepGround(x,stage)} />{stage===4&&WOLF_GUARDS.some(w=>w.anchor===x)&&!state.wolves.includes(x)&&<Text style={{position:'absolute',left:sheep.x-camera-8,top:sheepGround(x,stage)-55,fontSize:14}}>⚠️</Text>}</Fragment>;
        })}
        {state.enemyHP>0&&visible(state.enemyX)&&<>{level.animal==="goliath"?<Goliath x={state.enemyX-camera} state={state}/>:level.animal!=="none"?<Animal kind={level.animal} x={state.enemyX-camera} direction={state.enemyDir} elapsed={state.elapsed*(phase==='attack'?2:phase==='open'?0.35:1)}/>:null}<View style={{position:'absolute',left:state.enemyX-camera-26,top:GROUND-(stage===3?150:79),width:52,height:6,borderRadius:4,backgroundColor:'#654432'}}><View style={{height:6,width:52*state.enemyHP/bossMaxHP(stage),backgroundColor:'#e35f45',borderRadius:4}}/></View>{stage<2&&fighting&&Math.abs(state.x-state.enemyX)<155&&<View style={{position:'absolute',left:state.enemyX-camera-10,top:GROUND-103,width:20,height:20,borderRadius:10,backgroundColor:'#b9342b',borderWidth:1,borderColor:'#ffe4a3',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#fff',fontSize:14,fontWeight:'900'}}>{phase==='open'?'✓':'!'}</Text></View>}</>}

        {level.refuges.flatMap((refuge,index)=>state.milestone>=level.checkpoints[index]?refuge.supplies.filter(x=>!state.supplies.includes(x)&&visible(x)).map(x=><View key={x} style={{position:'absolute',left:x-camera-13,top:GROUND-32,width:26,height:28,borderRadius:9,backgroundColor:'#fff1abdc',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#b18a33'}}><Text style={{fontSize:19}}>{refuge.item}</Text></View>):[])}
        {level.animal!=="none"&&!state.blessed&&visible(level.gate)&&<View style={{position:'absolute',left:level.gate-camera-4,top:GROUND-80,width:8,height:80,backgroundColor:'#d8ad4c',borderRadius:4}}><Text style={{position:'absolute',left:-32,top:-22,width:80,fontSize:10,color:'#fff',fontWeight:'800',backgroundColor:'#243823',textAlign:'center'}}>{trUI("PASSAGE")}</Text></View>}
        {state.blessed&&state.shield>0&&<View style={{position:'absolute',left:state.x-camera-31,top:state.y-65,width:62,height:65,borderWidth:3,borderColor:'#ffe28b',borderRadius:31,backgroundColor:'#ffe28b30'}}/>}
        {visible(WORLD-65)&&<Text style={{position:'absolute',left:WORLD-65-camera,top:GROUND-59,fontSize:36}}>🏁</Text>}
        {state.shots.map((p,i)=><View key={i} style={{position:'absolute',left:p.x-camera-(p.vx>0?20:4),top:p.y-4,width:25,height:8,flexDirection:p.vx>0?'row':'row-reverse',alignItems:'center'}}><View style={{width:16,height:3,borderRadius:2,backgroundColor:'#ffedb9',opacity:.8}}/><View style={{width:8,height:8,borderRadius:4,backgroundColor:'#715540',borderWidth:1,borderColor:'#efcf9b'}}/></View>)}
        <View style={{position:'absolute',left:state.x-camera-24,top:state.y-58+(state.grounded&&moving?Math.sin(state.elapsed*20)*1.5:0),width:48,height:58,opacity:state.shield>0&&Math.floor(state.elapsed*10)%2===0?.45:1,transform:[{scaleX:state.direction}]}}>
          {davidFrames.map((frame,i)=><Image key={i} source={frame} contentFit="contain" style={{position:'absolute',width:throwFrames.includes(frame)?96:48,height:throwFrames.includes(frame)?72:58,left:throwFrames.includes(frame)?-24:0,top:throwFrames.includes(frame)?-14:0,opacity:frame===davidFrame?1:0}}/>)}
        </View>
      </View>
      {!mapOpen&&!faithScene&&refugeDialog===null&&state.status==='playing'&&<View pointerEvents="box-none" style={[s.hud,{top:hudTop,left:insets.left+10,right:insets.right+10,flexWrap:'wrap'}]}>
        <View style={s.top}><HudButton name="arrow-back" label={trUI("Retour")} action={()=>{setPaused(true);onRequestExit();}}/><View style={{maxWidth:width<850?width*.48:width*.3}}><Text numberOfLines={1} style={s.hudText}>{chapterNumber(stage)}/{CHAPTERS.length} · {trUI(level.title)}</Text><Text numberOfLines={1} style={s.hudSmall}>{trUI(level.zones[zone])} · {progress}%</Text><View style={{height:3,backgroundColor:'#ffffff55',borderRadius:3}}><View style={{height:3,width:`${progress}%`,backgroundColor:'#e7f7a5',borderRadius:3}}/></View></View></View>
        <View style={s.top}><HudButton name={paused?'play':'pause'} label={trUI("Pause")} action={()=>{setSettings(false);setPaused(p=>!p);}}/><HudButton name="map-outline" label={trUI("Carte")} action={()=>{setMapOpen(true);}}/><Text style={s.hudText}>{'❤️'.repeat(Math.max(0,state.hearts))}{'♡'.repeat(3-Math.max(0,state.hearts))}</Text><Text style={s.hudText}>🏆 {adventurePoints(state)} · {stage===3?'🪨':stage===2?'🍞':'🐑'} {state.sheep.length}/{level.sheep.length}{stage<2?` · 💪 ${Math.min(8,state.sheep.length)}/8`:''}</Text><PlayerStats compact immersive/><HudButton name="settings-outline" label={trUI("Paramètres")} action={()=>{setSettings(true);setPaused(true);}}/></View>
      </View>}
      {level.animal!=="none"&&state.x>=level.gate-2&&!state.blessed&&!faithScene&&!mapOpen&&<View pointerEvents="none" style={{position:'absolute',top:noticeTop,alignSelf:'center',backgroundColor:'#4b3024ee',padding:8,borderRadius:8}}><Text style={{color:'#fff',fontSize:12,fontWeight:'800'}}>{stage===3?"Trouve les cinq pierres lisses. Consulte la carte.":"Retrouve les 8 brebis avant d’affronter le danger. Consulte la carte."}</Text></View>}
      {mapOpen&&<AdventureMap stage={stage} state={state} onClose={()=>{setMapOpen(false);setPaused(false);}}/>}
      {faithScene&&!mapOpen&&<CourageScene animal={level.animal} onContinue={()=>{const fresh=receiveCourage(current.current,stage);current.current=fresh;setState(fresh);setFaithScene(false);controls.current=blank();pulses.current=blank();tap('success');}}/>}
      {fighting&&!mapOpen&&!faithScene&&!paused&&state.status==='playing'&&<View pointerEvents="none" style={{position:'absolute',top:noticeTop,alignSelf:'center',paddingHorizontal:12,paddingVertical:5,borderRadius:10,backgroundColor:phase==='open'?'#27633bea':'#752d29ee',minWidth:190}}>
        <Text style={{color:'#fff',textAlign:'center',fontWeight:'900',fontSize:12}}>{level.animal==='lion'?trUI('LE LION'):level.animal==='bear'?trUI('L’OURS'):trUI('GOLIATH')} · {state.enemyHP}/{bossMaxHP(stage)}</Text>
        <View style={{height:5,backgroundColor:'#ffffff44',borderRadius:3,marginVertical:4}}><View style={{height:5,width:`${state.enemyHP/bossMaxHP(stage)*100}%`,borderRadius:3,backgroundColor:'#ffe29a'}}/></View>
        {stage===3&&state.bossFeedbackTime>0&&<Text style={{color:state.bossFeedback==='FRONT TOUCHÉ !'?'#d7fb9c':'#ffdf9e',fontSize:11,textAlign:'center',fontWeight:'900'}}>{trUI(state.bossFeedback)}</Text>}
        <Text style={{color:'#fff',fontSize:11,textAlign:'center',fontWeight:'800'}}>{phase==='warning'?'Attention, il se prépare !':phase==='attack'?(stage===3?'SAUTE PAR-DESSUS L’ONDE !':'SAUTE POUR ESQUIVER !'):stage===3?'VISE LE FRONT DE FACE !':'À TOI ! Utilise ta fronde.'}</Text>
      </View>}
      {stage===3&&state.blessed&&state.enemyHP===0&&state.bossFeedbackTime>0&&!mapOpen&&!paused&&<View pointerEvents="none" style={{position:'absolute',top:noticeTop,alignSelf:'center',backgroundColor:'#27633bee',paddingHorizontal:16,paddingVertical:10,borderRadius:12}}><Text style={{color:'#f5ffca',fontWeight:'900',textAlign:'center'}}>{trUI("GOLIATH EST VAINCU !")}</Text><Text style={{color:'#fff',fontSize:11,textAlign:'center'}}>{trUI("Un seul tir précis au front !")}</Text></View>}
      {activeMission&&!fighting&&!mapOpen&&!faithScene&&refugeDialog===null&&!paused&&state.status==='playing'&&<View pointerEvents="none" style={{position:'absolute',top:noticeTop,alignSelf:'center',backgroundColor:'#243823e8',paddingHorizontal:10,paddingVertical:5,borderRadius:12}}><Text style={{color:'#fff5cc',fontSize:12,fontWeight:'800'}}>{activeMission.item} {activeMission.goal} · {activeMission.supplies.filter(x=>state.supplies.includes(x)).length}/3 · +1 ❤️</Text></View>}
      {!mapOpen&&!faithScene&&dialog&&refugeDialog!==null&&<View style={[s.overlay,{flexDirection:landscape?'row':'column',padding:landscape?12:8}]}>
        <Image source={refugeArt[stage%2][refugeDialog]} contentFit="contain" style={{width:landscape?'28%':'42%',height:landscape?'80%':65}}/>
        <View style={{flex:landscape?1:undefined,alignItems:'center',gap:7,paddingHorizontal:6}}>
          <Text style={{color:'#d6f4a8',fontSize:11,fontWeight:'800',letterSpacing:1}}>REFUGE {refugeDialog+1} · POINT DE REPRISE</Text>
          <Text style={s.result}>{trUI(dialog.name)}</Text>
          <Text style={{color:'#f9e9c2',textAlign:'center',fontSize:12}}>{dialog.story}</Text>
          <Text style={{color:'#fff',fontSize:12}}>Repos : +1 ❤️ · Mission : +1 ❤️</Text>
          <Pressable accessibilityRole="button" onPress={leaveRefuge} style={s.action}><Text style={s.actionText}>{trUI("Se reposer et partir →")}</Text></Pressable>
        </View>
      </View>}
      {!mapOpen&&!faithScene&&refugeDialog===null&&(paused||state.status!=='playing')&&<View style={s.overlay}><Text style={s.result}>{paused?(settings?trUI('Paramètres'):trUI('Pause')):state.status==='lost'?'Réessaie, David !':stage===4?"Le troupeau est retrouvé !":stage===0?"Le lion est repoussé !":stage===1?"Bravo, courageux berger !":stage===2?"Les provisions sont livrées !":"Goliath est vaincu !"}</Text><Text style={{color:'#f9e9c2',textAlign:'center'}}>{paused?(settings?'Clavier : ← → ou A / D · Espace : saut · F : fronde. Sur mobile, utilise le joystick et les boutons.':'Prêt à reprendre ?'):state.status==='won'?stage===3?'David a fait face au géant avec foi.':stage===2?'David a accompli sa mission.':'Toutes les brebis sont en sécurité.':fighting?'Reprends le combat avec trois cœurs. Tes brebis et tes étoiles sont conservées.':state.milestone>55?'Reprends depuis le dernier refuge, sans perdre tes brebis ni tes étoiles.':'Tu peux recommencer le chapitre.'}</Text>{state.status==='won'&&!paused&&lessonAnswer===null&&<View style={{gap:5,alignItems:'center'}}><Text style={{color:'#fff5cc',fontSize:12,fontWeight:'800'}}>{trUI("Que nous apprend David ?")}</Text>{(stage===2?['Obéir et servir sa famille','Ignorer les demandes de sa famille']:stage===3?['Faire confiance à Dieu malgré la peur','Compter uniquement sur sa taille et sa force']:['Aider les autres et faire confiance à Dieu','Être le plus fort pour impressionner les autres']).map((answer,i)=><Pressable key={answer} style={[s.action,{paddingVertical:5}]} onPress={()=>setLessonAnswer(i)}><Text style={s.actionText}>{answer}</Text></Pressable>)}</View>}
      {state.status==='won'&&!paused&&scoreSave!=='idle'&&<Text style={{color:scoreSave==='error'?'#ffd2b8':'#fff5cc',fontSize:11,fontWeight:'700'}}>{scoreSave==='saving'?'Enregistrement du score…':scoreSave==='ok'?`🏆 ${adventurePoints(state)} points d’aventure enregistrés dans ton profil`:'Score non enregistré (connexion ?)'}</Text>}
      {state.status==='won'&&!paused&&lessonAnswer!==null&&stage===CHAPTERS[CHAPTERS.length-1]&&<Text style={{color:'#ffe9a8',textAlign:'center',fontSize:15,fontWeight:'900'}}>🎉 Aventure terminée ! Tu as vécu les {CHAPTERS.length} chapitres de David.</Text>}
      {state.status==='won'&&!paused&&lessonAnswer!==null&&<Text style={{color:'#d6f4a8',textAlign:'center',fontSize:12}}>{lessonAnswer===0?'Bravo ! ':'Souviens-toi : '}{stage===3?"David a reconnu que la victoire vient de Dieu. (1 Samuel 17:45–47)":stage===2?"David a obéi à son père et servi ses frères. (1 Samuel 17:17–20)":"David a protégé les brebis et reconnu l’aide de Dieu. (1 Samuel 17:34–37)"}</Text>}
      {(state.status!=='won'||paused||lessonAnswer!==null)&&<Pressable style={s.action} onPress={()=>paused?(setSettings(false),setPaused(false)):state.status==='lost'?retry():reset(nextChapter(stage))}><Text style={s.actionText}>{paused?trUI('Reprendre'):state.status==='won'&&stage!==3?`Chapitre ${chapterNumber(stage)+1} →`:state.status==='won'?'Rejouer l’aventure':state.status==='lost'&&fighting?'Réessayer le combat':state.status==='lost'&&state.milestone>55?'Reprendre au refuge':'Rejouer'}</Text></Pressable>}{state.status==='won'&&stage===3&&lessonAnswer!==null&&<Pressable onPress={onExit}><Text style={s.white}>{trUI("Retour aux jeux")}</Text></Pressable>}</View>}
      {state.status==='won'&&!mapOpen&&!paused&&<Confetti count={stage===3?60:32}/>}
    </View>
    {!blocked&&<TouchControls key={`${stage}-${width}-${height}`} input={controls} pulses={pulses} bridge={touchBridge} compact={compact} left={insets.left+16} right={insets.right+16} bottom={insets.bottom+12}/>}
  </View>;
}
function AdventureMap({stage,state,onClose}:{stage:Stage;state:ReturnType<typeof initial>;onClose:()=>void}){
  const level=STAGES[stage];
  const [mapSize,setMapSize]=useState({w:0,h:0});
  const route=Array.from({length:13},(_,i)=>({x:.04+i*.0767,y:[.70,.47,.29,.48,.72,.53,.26,.38,.72,.61,.32,.45,.69][i]}));
  const point=(x:number)=>{const t=Math.max(0,Math.min(12,x/WORLD*12)),i=Math.min(11,Math.floor(t)),f=t-i;return {x:(route[i].x+(route[i+1].x-route[i].x)*f)*mapSize.w,y:(route[i].y+(route[i+1].y-route[i].y)*f)*mapSize.h}};
  const progress=Math.min(100,Math.round(state.x/(WORLD-80)*100));
  const marker=(x:number,offset=0)=>{const p=point(x);return {position:'absolute' as const,left:p.x-12,top:p.y-12+offset,width:24,alignItems:'center' as const}};
  return <View style={[s.overlay,{backgroundColor:'#172a20f5',gap:6}]}>
    <Text style={{color:'#d6f4a8',fontSize:12,fontWeight:'800',letterSpacing:1}}>MISSION · CHAPITRE {chapterNumber(stage)}</Text>
    <Text style={s.result}>{level.title}</Text>
    <Text style={{color:'#fff5cc',fontSize:12,textAlign:'center'}}>{stage===4?"Retrouve les 12 brebis, escalade les montagnes et repousse les loups.":stage===3?"Trouve les cinq pierres. Esquive les ondes et vise le front de Goliath quand sa garde baisse. Un seul tir précis suffit.":stage===2?"Rassemble les six provisions et rejoins le camp d’Israël.":"Retrouve les 8 brebis du chemin, puis délivre la dernière auprès de l’animal."}</Text>
    <View onLayout={e=>setMapSize({w:e.nativeEvent.layout.width,h:e.nativeEvent.layout.height})} style={{width:'95%',height:112,backgroundColor:'#b9ca80',borderRadius:15,borderWidth:2,borderColor:'#9d814c',overflow:'hidden'}}>
      {mapSize.w>0&&<>
      {Array.from({length:18},(_,i)=><View key={'land'+i} style={{position:'absolute',left:(i%7)*mapSize.w/7-15,top:((i*37)%95)-15,width:mapSize.w/6,height:38+ i%3*12,borderRadius:40,backgroundColor:i%3===0?'#99ad68':'#a3b675',opacity:.8}}/>)}
      {[.19,.51,.68,.78].map((x,i)=><View key={'mount'+i} style={{position:'absolute',left:x*mapSize.w-18,top:(i%2?.63:.04)*mapSize.h,width:47,height:33,alignItems:'center'}}><Text style={{fontSize:27}}>⛰️</Text></View>)}
      {[.09,.34,.44,.89].map((x,i)=><Text key={'forest'+i} style={{position:'absolute',left:x*mapSize.w,top:(i%2?.08:.72)*mapSize.h,fontSize:19}}>🌲🌲</Text>)}
      {route.slice(0,-1).map((a,i)=>{const b=route[i+1],dx=(b.x-a.x)*mapSize.w,dy=(b.y-a.y)*mapSize.h,w=Math.hypot(dx,dy);return <View key={i} style={{position:'absolute',left:(a.x+b.x)*mapSize.w/2-w/2,top:(a.y+b.y)*mapSize.h/2-4,width:w+2,height:8,backgroundColor:'#d8ba83',borderRadius:4,transform:[{rotate:`${Math.atan2(dy,dx)}rad`}]}}/>})}
      {route.slice(0,-1).map((a,i)=>{const end=Math.min(state.x,(i+1)*WORLD/12);if(end<=i*WORLD/12)return null;const p=point(i*WORLD/12),q=point(end),dx=q.x-p.x,dy=q.y-p.y,w=Math.hypot(dx,dy);return <View key={'done'+i} style={{position:'absolute',left:(p.x+q.x)/2-w/2,top:(p.y+q.y)/2-3,width:w+1,height:6,backgroundColor:'#287d45',borderRadius:3,transform:[{rotate:`${Math.atan2(dy,dx)}rad`}]}}/>})}
      {level.sheep.map((x,i)=><View key={x} style={marker(x,i%2?7:-13)}><Text style={{fontSize:15,backgroundColor:'#faf2d5',borderRadius:8,opacity:state.sheep.includes(x)?.55:1}}>{state.sheep.includes(x)?'✓':stage===3?'🪨':stage===2?'🍞':'🐑'}</Text></View>)}
      {level.checkpoints.map((x,i)=><View key={x} style={marker(x,15)}><Text style={{fontSize:16}}>⛺{i+1}</Text></View>)}
      {stage===4&&WOLF_GUARDS.filter(w=>!state.wolves.includes(w.anchor)).map(w=><View key={w.anchor} style={marker(w.x,9)}><Text style={{fontSize:12}}>🐺</Text></View>)}
      <View style={marker(level.enemy,-15)}><Text style={{fontSize:17}}>{stage===0?'🦁':stage===1?'🐻':stage===3?'🛡️':'🏁'}</Text></View>
      <View style={[marker(state.x,0),{zIndex:5}]}><View style={{width:28,height:28,borderRadius:14,backgroundColor:'#fff5cc',borderWidth:2,borderColor:'#276d3b',alignItems:'center',justifyContent:'center'}}><Image source={sprites.david} contentFit="contain" style={{width:21,height:23}}/></View></View>
      <Text style={{position:'absolute',right:5,top:3,fontSize:10,color:'#435338',fontWeight:'900'}}>↑ N</Text>
      </>}
    </View>
    <Text style={{color:'#fff5cc',fontSize:11}}>{stage===3?"🪨 Pierres":stage===2?"🍞 Provisions":"🐑 Brebis"} · ⛺ Refuge · 🏆 {adventurePoints(state)} points</Text>
    <Text style={{color:'#d6f4a8',fontSize:12,fontWeight:'800'}}>📍 Tu es ici · {progress}% · {state.sheep.length}/{level.sheep.length} {stage===3?'pierres':stage===2?'provisions':'brebis'}</Text>
    <Pressable style={s.action} onPress={onClose}><Text style={s.actionText}>{state.status==='won'?'Voir la suite →':state.x<60?'Partir à la recherche →':'Reprendre l’aventure →'}</Text></Pressable>
  </View>;
}
function CourageScene({animal,onContinue}:{animal:'lion'|'bear'|'none'|'goliath';onContinue:()=>void}){
  const light=useRef(new Animated.Value(0)).current;
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const animation=Animated.timing(light,{toValue:1,duration:1100,useNativeDriver:true});
    animation.start(({finished})=>{if(finished)setReady(true);});
    return()=>animation.stop();
  },[light]);
  return <View style={[s.overlay,{backgroundColor:'#172824eb',overflow:'hidden'}]}>
    <Animated.View pointerEvents="none" style={{position:'absolute',top:0,width:115,height:'100%',backgroundColor:'#fff1ad55',borderRadius:60,opacity:light,transform:[{translateY:light.interpolate({inputRange:[0,1],outputRange:[-220,0]})}]}}/>
    <Animated.View style={{width:80,height:80,borderRadius:40,backgroundColor:'#f6ce6866',borderWidth:2,borderColor:'#ffe8a0',alignItems:'center',justifyContent:'center',opacity:light,transform:[{scale:light.interpolate({inputRange:[0,1],outputRange:[.3,1]})}]}}><Image source={sprites.david} contentFit="contain" style={{width:62,height:72}}/></Animated.View>
    <Text style={s.result}>{trUI("Courage et confiance")}</Text>
    <Text style={{color:'#fff5cc',textAlign:'center',fontSize:12,maxWidth:420}}>{animal==="goliath"?"David avance au nom du Seigneur, sans compter sur les armes du géant. (1 Samuel 17:45–47)":"David se souvient que Dieu l’aide et il prend courage pour protéger la dernière brebis. (Inspiré de 1 Samuel 17:37)"}</Text>
    <Pressable disabled={!ready} style={[s.action,!ready&&{opacity:.5}]} onPress={onContinue}><Text style={s.actionText}>{ready?'Faire face '+(animal==='lion'?'au lion':animal==='goliath'?'à Goliath':'à l’ours')+' →':'David prend courage…'}</Text></Pressable>
  </View>;
}
// One shared ledger for all controls. Root capture receives releases even
// when a finger has moved off its original button or another finger remains.
function TouchControls({input,pulses,bridge,compact,left,right,bottom}:{input:{current:Controls};pulses:{current:Controls};bridge:{current:((event:GestureResponderEvent,kind:'move'|'end'|'cancel')=>void)|null};compact:boolean;left:number;right:number;bottom:number}){
 const tracker=useRef(new TouchInput()).current;
 const size=compact?90:116;
 const [visual,setVisual]=useState({x:0,y:0,jump:false,fire:false});
 const sync=useCallback(()=>{
  const {axis,offset}=tracker;
  const jump=tracker.held('jump'),fire=tracker.held('fire');
  input.current.axis=axis;input.current.left=axis<0;input.current.right=axis>0;
  input.current.jump=jump;input.current.fire=fire;
  setVisual(old=>old.x===offset.x&&old.y===offset.y&&old.jump===jump&&old.fire===fire?old:{...offset,jump,fire});
 },[tracker,input]);
 useEffect(()=>{
  const clear=()=>{tracker.clear();sync();pulses.current=blank();};
  bridge.current=(event,kind)=>{
   const {touches,changedTouches}=event.nativeEvent;
   if(kind==='cancel'&&!touches){clear();return;}
   tracker.reconcile(touches??[],kind==='move'?[]:changedTouches);
   sync();
  };
  const sub=AppState.addEventListener('change',status=>{if(status!=='active')clear();});
  if(Platform.OS==='web'){window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);}
  return()=>{bridge.current=null;tracker.clear();input.current=blank();pulses.current=blank();sub.remove();if(Platform.OS==='web'){window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);}};
 },[bridge,tracker,input,pulses,sync]);
 const start=(kind:TouchControl,e:GestureResponderEvent)=>{
  // The event's own identifier belongs to this target. changedTouches may
  // also include a simultaneous joystick or another action button.
  const t=e.nativeEvent;
  tracker.reconcile(t.touches??[t]);
  const center=kind==='joystick'?{x:t.pageX-t.locationX+size/2,y:t.pageY-t.locationY+size/2,travel:size*.28}:undefined;
  if(tracker.begin(kind,t,center)&&kind!=='joystick')pulses.current[kind]=true;
  sync();
 };
 const action=(kind:'jump'|'fire',diameter:number)=><View accessible accessibilityRole="button" accessibilityLabel={kind==='jump'?'Saut':'Fronde'} onTouchStart={e=>start(kind,e)} onAccessibilityTap={()=>{pulses.current[kind]=true;}} style={[s.control,{width:diameter,height:diameter,borderRadius:diameter/2},visual[kind]&&{backgroundColor:'#ffffff66'}]}>
  <View pointerEvents="none" style={{transform:[{scale:visual[kind] ? .92 : 1}]}}><Icon name={kind==='fire'?'locate-outline':'arrow-up'} size={diameter*.48} color="#fff"/></View>
 </View>;
 return <View style={[s.controls,{position:'absolute',left,right,bottom}]} pointerEvents="box-none">
  <View accessible accessibilityLabel={trUI("Joystick de déplacement")} onTouchStart={e=>start('joystick',e)} style={[s.control,{width:size,height:size,borderRadius:size/2}]}>
   <View pointerEvents="none" style={{position:'absolute',width:size*.84,height:size*.84,borderRadius:size,borderWidth:1,borderColor:'#ffffff55'}}/>
   <View pointerEvents="none" style={{width:size*.43,height:size*.43,borderRadius:size,backgroundColor:'#ffffff82',borderColor:'#fff',borderWidth:1.5,transform:[{translateX:visual.x},{translateY:visual.y}]}}/>
  </View>
  <View style={s.controlGroup} pointerEvents="box-none">{action('fire',compact?54:68)}{action('jump',compact?68:86)}</View>
 </View>;
}
function HudButton({name,label,action}:{name:React.ComponentProps<typeof Icon>['name'];label:string;action:()=>void}){
 return <Pressable accessibilityRole="button" accessibilityLabel={trUI(label)} onPress={action} style={s.pause}><Icon name={name} size={19} color="#fff"/></Pressable>;
}
function Animal({kind,x,direction,elapsed,ground=GROUND}:{kind:keyof typeof animalFrames;x:number;direction:number;elapsed:number;ground?:number}){
  const small=kind==='sheep', width=small?50:kind==="wolf"?75:90, height=small?42:kind==="wolf"?46:67;
  const frames=animalFrames[kind];
  // Wolf frames have different transparent padding below the paws (46px render height).
  const wolfFootOffsets=[11.8,13.2,11.5];
  const cycle=[0,1,2,1];
  const selected=cycle[Math.floor(elapsed*(kind==='bear'?5:kind==='lion'?8:6))%cycle.length];
  const facing=small?direction:-direction;
  return <View style={{position:'absolute',left:x-width/2,top:ground-height,width,height,transform:[{scaleX:facing}]}}>
    {frames.map((source,i)=><Image key={i} source={source} contentFit="contain" style={{position:'absolute',width,height,top:kind==='wolf'?wolfFootOffsets[i]:0,opacity:i===selected?1:0}}/>)}
  </View>;
}
function Scene({camera,viewport,stage,zone}:{camera:number;viewport:number;stage:Stage;zone:number}){
 const tiles=(spacing:number,factor:number)=>Array.from({length:Math.ceil(viewport/spacing)+3},(_,i)=>Math.floor(camera*factor/spacing)+i-1);
 const distant=stage===1?['#789d9b','#9db8a8']:['#91b9b1','#a7c7bd'];
 const near=zone===1?['#a8a06a','#baba7b']:stage===1?['#6c956d','#8aa57b']:['#83ae68','#a6bd6d'];
 return <><View style={{position:'absolute',left:viewport*.7,top:17,width:53,height:53,borderRadius:30,backgroundColor:'#ffe8a0'}}/>
 {tiles(145,.12).map(i=><View key={'cloud'+i} style={{position:'absolute',left:i*145-camera*.12,top:23+Math.abs(i%3)*15,width:78,height:22,borderRadius:22,backgroundColor:'#eaf8ff',opacity:.8}}/>)}
 {tiles(210,.16).map(i=><View key={'ridge'+i} style={{position:'absolute',left:i*210-camera*.16-25,top:66+Math.abs(i%3)*16,width:240,height:200,borderTopLeftRadius:100,borderTopRightRadius:100,backgroundColor:'#adcbd2'}}/>)}
 {tiles(155,.25).map(i=><View key={'hill'+i} style={{position:'absolute',left:i*155-camera*.25-60,top:100-Math.abs(i%3)*18,width:230,height:190,borderTopLeftRadius:150,borderTopRightRadius:150,backgroundColor:distant[Math.abs(i%2)]}}/>)}
 {tiles(130,.45).map(i=><View key={'near'+i} style={{position:'absolute',left:i*130-camera*.45-50,top:166-Math.abs(i%3)*9,width:190,height:120,borderTopLeftRadius:100,borderTopRightRadius:100,backgroundColor:near[Math.abs(i%2)]}}/>)}
 {tiles(230,1).map(i=>i*230+110).filter(x=>STAGES[stage].platforms.some(([a,w])=>x>a+28&&x<a+w-55)).map((x,i)=><View key={x} style={{position:'absolute',left:x-camera,top:GROUND-83,width:50,height:83}}><View style={{position:'absolute',left:22,top:30,width:8,height:53,backgroundColor:'#8b6038',borderRadius:4}}/><View style={{position:'absolute',left:0,top:0,width:50,height:43,borderRadius:22,backgroundColor:stage===1?'#43683f':i%2?'#638c43':'#527c43'}}/><View style={{position:'absolute',left:9,top:5,width:30,height:27,borderRadius:15,backgroundColor:'#7aa64b'}}/></View>)}
 </>;
}
const s=StyleSheet.create({hud:{position:'absolute',flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:6,zIndex:1},hudText:{color:'#fff',fontWeight:'800',fontSize:13,textShadowColor:'#172a20',textShadowRadius:5,textShadowOffset:{width:0,height:1}},hudSmall:{color:'#fff',fontSize:11,textShadowColor:'#172a20',textShadowRadius:5,textShadowOffset:{width:0,height:1}},top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},pause:{backgroundColor:'#192d3b55',borderRadius:20,padding:8,borderWidth:1,borderColor:'#ffffff99'},white:{color:'#fff',fontWeight:'800',fontSize:17},controls:{flexDirection:'row',justifyContent:'space-between',gap:8},controlGroup:{flexDirection:'row',gap:12,alignItems:'flex-end'},control:{width:64,height:66,borderRadius:20,backgroundColor:'#243c4d55',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#ffffffcc',shadowColor:'#fff',shadowOpacity:.45,shadowRadius:8,shadowOffset:{width:0,height:0}},controlGlyph:{fontSize:28,fontWeight:'900',color:'#263b2b'},controlLabel:{fontSize:10,fontWeight:'700',color:'#263b2b'},overlay:{position:"absolute",top:0,bottom:0,left:0,right:0,backgroundColor:'#182920e8',zIndex:2,alignItems:'center',justifyContent:'center',padding:12,gap:8},result:{color:'#fff',fontSize:19,fontWeight:'800',textAlign:'center'},action:{backgroundColor:'#d6f4a8',borderRadius:20,paddingHorizontal:18,paddingVertical:8},actionText:{color:'#263b2b',fontWeight:'800'}});

function Goliath({x,state}:{x:number;state:ReturnType<typeof initial>}){
 const phase=goliathPhase(state),attack=phase==="attack";
 const head=goliathHead(state);
 return <View style={{position:"absolute",left:x-48,top:GROUND-136,width:96,height:136}}>
 {attack&&<View style={{position:"absolute",left:-86,bottom:0,width:268,height:12,borderRadius:8,backgroundColor:"#e99a5c99"}}/>}
 {[
 {phase:"warning",source:require('../../../assets/david/goliath-guard.webp'),width:110,left:-10,footOffset:6.3},
 {phase:"attack",source:require('../../../assets/david/goliath-attack.webp'),width:192,left:-87,footOffset:6.2},
 {phase:"open",source:require('../../../assets/david/goliath-open.webp'),width:115,left:-8,footOffset:6},
 ].map(frame=><Image key={frame.phase} source={frame.source} contentFit="contain" contentPosition="bottom" style={{position:"absolute",bottom:-frame.footOffset,left:state.enemyDir<0?frame.left:96-frame.left-frame.width,width:frame.width,height:136,opacity:phase===frame.phase?1:0,transform:[{scaleX:state.enemyDir<0?1:-1}]}}/> )}
 {phase==='open'&&<View style={{position:'absolute',left:48+head.x-state.enemyX-10,top:136+head.y-GROUND-10,width:20,height:20,borderWidth:2,borderColor:'#fff1a5',borderRadius:10,backgroundColor:'#ffe06b35'}}/>}
 <Text style={{position:"absolute",top:-37,left:-45,width:186,textAlign:"center",fontSize:11,fontWeight:"900",color:"#fff",backgroundColor:phase==="open"?"#387345":"#a83c31",borderRadius:8,padding:4}}>{phase==="open"?trUI("VISE SON FRONT !"):phase==="attack"?trUI("SAUTE !"):trUI("ATTENTION !")}</Text>
 </View>;
}
