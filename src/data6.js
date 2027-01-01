'use strict';
/* ===== Gear drops, goals, hero looks, locked relics and save backup ===== */
const GEAR={
  seeker:{name:'Seeker Charm',icon:'🧭',desc:'Your projectiles hunt foes down'},
  burst:{name:'Powder Horn',icon:'💥',desc:'Your projectiles explode'},
  circle:{name:'Wheel Blade',icon:'🌀',desc:'Melee swings hit all around you'},
  twin:{name:'Twin Idol',icon:'👯',desc:'+2 summons, totems and traps'},
  storm:{name:'Skycaller Rod',icon:'☄️',desc:'Strikes from above gain +2 hits and more size'},
  boots:{name:'Ember Boots',icon:'👢',desc:'Dodging leaves a burning patch'},
  cloak:{name:'Winter Cloak',icon:'🧥',desc:'Dodging freezes nearby foes'},
  fang:{name:'Blood Fang',icon:'🦷',desc:'Critical hits heal you'}
};
function gearMods(o,type){
  const g=G.gear;
  if(type==='bolt'){if(g.seeker){o.homing=1}if(g.burst&&!o.boomerang)o.boom=Math.max(o.boom||0,65)}
  if(type==='arc'&&g.circle)o.arc=6.28;
  if((type==='summon'||type==='totem'||type==='trap')&&g.twin)o.count+=2;
  if(type==='strike'&&g.storm){o.count+=2;o.r*=1.25}
}
function dropGear(x,y){const free=k=>!G.gems.some(g=>g.gear===k);let left=Object.keys(GEAR).filter(k=>!G.gear[k]&&free(k));if(!left.length)left=Object.keys(GEAR).filter(k=>G.gear[k]<3&&free(k));if(left.length)G.gems.push({x,y,gear:pick(left)})}
const GEAR_RARITY=[null,['Common','#c9c3b5'],['Rare','#5aa9ff'],['Legendary','#ffb020']];
const GEAR_ROLLS={dmg:.06,haste:.05,crit:.04,hp:20,armor:3,area:.07,speed:.04,leech:.008,xp:.08};
function rollGear(){
  const r=Math.random()/(1+st('luck'))*(G.t>360?.7:1),tier=r<.08?3:r<.35?2:1,stats={},keys=Object.keys(GEAR_ROLLS).sort(()=>Math.random()-.5).slice(0,tier);
  for(const k of keys)stats[k]=+(GEAR_ROLLS[k]*(1+(tier-1)*.4)).toFixed(3);
  return{tier,stats};
}
function takeGear(id){
  const roll=rollGear(),old=G.gearRoll[id];
  if(!old||roll.tier>old.tier)G.gearRoll[id]=roll;
  else{old.tier=Math.min(3,old.tier+1);for(const k in roll.stats)old.stats[k]=+((old.stats[k]||0)+roll.stats[k]).toFixed(3)}
  const q=G.gearRoll[id];G.gear[id]=q.tier;recalc();
  G.banner={s:`${GEAR_RARITY[q.tier][0]} ${GEAR[id].name}: ${GEAR[id].desc}. ${describe(q.stats)}`,t:3.5};snd('level')
}

/* ---- goals: each unlocks a relic or a hero look ---- */
Object.assign(RELICS,{
  lantern:{name:'Marsh Lantern',icon:'🏮',tags:['Area'],max:5,lock:'boss',stats:{area:.07,pickup:.15}},
  banner:{name:'War Banner',icon:'🚩',tags:['Physical'],max:5,lock:'slayer',stats:{dmg:.07,haste:.03}},
  crown:{name:'Dusk Crown',icon:'👑',tags:['Shadow'],max:5,lock:'hard',stats:{dmg:.09,crit:.03}}
});
const GOALS={
  boss:{name:'Giant Feller',desc:'Slay a boss',reward:'Marsh Lantern relic',ok:r=>r.bosses>=1},
  slayer:{name:'Thousand Cuts',desc:'Slay 1,000 foes in one run',reward:'War Banner relic',ok:r=>r.kills>=1000},
  veteran:{name:'Veteran',desc:'Reach level 25 in a run',reward:'Frost look',ok:r=>r.level>=25},
  march:{name:'Dusk Broken',desc:'Win on Duskmarch Fields',reward:'Gilded look',ok:r=>r.won&&r.map==='march'},
  waste:{name:'Glass Breaker',desc:'Win on the Ashen Waste',reward:'Shadow look',ok:r=>r.won&&r.map==='waste'},
  hard:{name:'No Quarter',desc:'Win on Hard or Nightmare',reward:'Dusk Crown relic',ok:r=>r.won&&r.diff!=='normal'}
};
const LOOKS={none:{name:'Original'},frost:{name:'Frost',color:'#5ac8ff',goal:'veteran'},gilded:{name:'Gilded',color:'#ffcc33',goal:'march'},shadow:{name:'Shadow',color:'#5a1890',goal:'waste'}};
const curLook=()=>{const l=LOOKS[SAVE.look];return l&&l.goal&&SAVE.ach[l.goal]?l:null};
function checkGoals(){
  const r={bosses:G.bossDown,kills:G.kills,level:G.level,won:G.won,map:G.map,diff:G.diff};
  return Object.entries(GOALS).filter(([k,g])=>!SAVE.ach[k]&&g.ok(r)).map(([k,g])=>{SAVE.ach[k]=1;return g});
}

/* ---- save backup: a text code; only plain numbers, flags and short words are accepted back ---- */
const SAVE_FIELDS=['embers','vault','cls','sandbox','mute','noMusic','map','diff','look','ach','v2','vol','mvol','noShake','noNumbers','dashLeft','pet','pets','daily'];
const exportSave=()=>btoa(JSON.stringify(Object.fromEntries(SAVE_FIELDS.filter(k=>k in SAVE).map(k=>[k,SAVE[k]]))));
function clean(v,depth=0){
  if(typeof v==='boolean'||(typeof v==='number'&&isFinite(v)&&v>=0))return v;
  if(typeof v==='string')return /^\w{0,24}$/.test(v)?v:undefined;
  if(v&&typeof v==='object'&&!Array.isArray(v)&&depth<5){const o={};for(const k in v)if(/^\w{1,24}$/.test(k)&&k!=='__proto__'){const c=clean(v[k],depth+1);if(c!==undefined)o[k]=c}return o}
}
function importSave(code){
  try{
    const d=clean(JSON.parse(atob(code.trim())));
    const obj=v=>v&&typeof v==='object';
    if(!d||!obj(d.cls)||!obj(d.vault)||typeof d.embers!=='number')return false;
    for(const c of Object.values(d.cls))if(!obj(c)||!obj(c.talents)||!['points','level','xp','best','bossKills'].every(k=>c[k]===undefined||typeof c[k]==='number'))return false;
    for(const k of SAVE_FIELDS)if(k in d)SAVE[k]=d[k];
    SAVE.ach=obj(SAVE.ach)?SAVE.ach:{};persist();return true;
  }catch(e){return false}
}
