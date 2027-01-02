'use strict';
/* ===== Maps, random events and stronger class starts (monster stats are untouched) ===== */
const MAPS={
  march:{name:'Duskmarch Fields',desc:'Misty meadows. The Lord of Dusk waits.',ground:'ground',bosses:BOSSES,weights:{},music:{root:110,scale:[0,2,3,5,7,8,10],bpm:84}},
  waste:{name:'The Ashen Waste',desc:'Burnt earth, more burrowers, three new bosses.',ground:'ground2',weights:{imp:8,bat:7,brute:3,hexer:3,tick:4,knight:3},music:{root:98,scale:[0,1,3,5,7,8,10],bpm:100},
    bosses:[
      {at:180,name:'Cinderjaw',hp:2600,r:44,spd:55,dmg:28,color:'#d6602f',style:'cinder'},
      {at:390,name:'The Bone Regent',hp:9000,r:48,spd:62,dmg:34,color:'#3fb0a8',style:'regent'},
      {at:600,name:'Sythra the Glass Widow',hp:26000,r:58,spd:66,dmg:42,color:'#5ab0e0',style:'widow',final:1}]}
};
const DIFFS={normal:{name:'Normal',hp:1.12,dmg:1.15,reward:1},hard:{name:'Hard',hp:2.5,dmg:1.7,reward:1.6},nightmare:{name:'Nightmare',hp:3.2,dmg:2,reward:2.2}};
const curDiff=()=>DIFFS[G&&G.diff]||DIFFS.normal;
/* minutes past the first boss: monsters keep pace with a grown build */
const ramp=()=>Math.max(0,G.t-180)/60;
const curMap=()=>MAPS[G&&G.map]||MAPS.march;

/* ---- stronger starts for the classes that struggled early ---- */
(function(){
  const buff=(id,dmg)=>{ABILITIES[id].dmg=Math.round(ABILITIES[id].dmg*dmg)};
  buff('shot',1.35);buff('bolt',1.1);buff('wrath',1.35);buff('firebolt',1.2);
  CLASSES.hunter.hp=118;CLASSES.shaman.hp=122;CLASSES.druid.hp=135;CLASSES.mage.hp+=15;
  CLASSES.hunter.also=['wolf'];
})();

/* ---- random events ---- */
const EVENTS={
  bloodmoon:{name:'Blood Moon: more foes, double experience',time:25},
  stars:{name:'Falling stars! They burn everyone',time:16},
  shrine:{name:'A shrine has risen. Stand in it',time:30},
  hoarder:{name:'A Coin Hoarder! Catch it',time:22},
  gemrain:{name:'Crystal rain',time:10}
};
function startEvent(type){
  const P=G.p,E=EVENTS[type],ev=G.event={type,t:E.time,tick:0,hold:0};
  G.banner={s:E.name,t:3};snd('event');
  const a=rand(0,TAU);
  if(type==='shrine'){ev.x=P.x+Math.cos(a)*230;ev.y=P.y+Math.sin(a)*230}
  if(type==='hoarder'){const hp=140*(1+G.t/60);G.enemies.push({key:'imp',hoarder:1,flee:1,x:P.x+Math.cos(a)*200,y:P.y+Math.sin(a)*200,hp,max:hp,spd:105,dmg:0,r:17,xp:30,color:'#ffd24a',dot:{},chill:0,freeze:0,flash:0,cd:9,elite:1,shield:0})}
}
function updateEvents(dt){
  const P=G.p,ev=G.event;
  if(!ev){if(G.t>=G.nextEvent){const list=Object.keys(EVENTS).filter(k=>k!==G.lastEvent);startEvent(G.lastEvent=pick(list))}return}
  ev.t-=dt;ev.tick-=dt;
  if(ev.type==='bloodmoon'&&ev.tick<=0){ev.tick=1.4;spawnEnemy(G.t>90?'bat':'imp')}
  else if(ev.type==='stars'&&ev.tick<=0){ev.tick=.55;const x=P.x+rand(-220,220),y=P.y+rand(-300,300);
    G.zones.push({hostile:1,x,y,r:70,t:1,max:1,dmg:10+G.t/30,c:'#ffb347'});G.zones.push({strike:1,x,y,r:70,t:1,max:1,dmg:60+G.t,tags:['Area'],status:{burn:12},c:'#ffb347'})}
  else if(ev.type==='shrine'){
    if(Math.hypot(P.x-ev.x,P.y-ev.y)<60){ev.hold+=dt;if(ev.hold>=3){const bless=pick(['power','life','wisdom']);
      if(bless==='power'){add(G.boons,{dmg:.12});G.banner={s:'Shrine of Power: +12% damage',t:3}}
      else if(bless==='life'){add(G.boons,{hpPct:.12});G.banner={s:'Shrine of Life: more health',t:3}}
      else{G.pending++;G.banner={s:'Shrine of Wisdom: a free card',t:3}}
      recalc();if(bless==='life')heal(P.max);ring(P.x,P.y,180,'#ffe9a0');snd('level');ev.t=0}}
    else ev.hold=Math.max(0,ev.hold-dt)}
  else if(ev.type==='gemrain'&&ev.tick<=0){ev.tick=.18;G.gems.push({x:P.x+rand(-200,200),y:P.y+rand(-260,260),v:1+G.t/120|0})}
  if(ev.t<=0){if(ev.type==='hoarder')for(const e of G.enemies)if(e.hoarder)e.dead=true;G.event=null;G.nextEvent=G.t+rand(35,55)}
}
