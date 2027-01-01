'use strict';
/* ===== Magnet, daily challenge, second evolutions, boss relics, map sites, companions ===== */
/* the alternate evolution trades raw size for speed and numbers */
const altEvo=id=>{const t=ABILITIES[id].type,many=['bolt','strike','trap','summon','orbit','totem','zone'].includes(t);
  return many?{name:'Swarming '+ABILITIES[id].name,desc:'Many more copies, much faster, a little weaker each.'}:{name:'Relentless '+ABILITIES[id].name,desc:'Strikes more than twice as often.'}};
function applyAlt(o,id){
  const set=ABILITIES[id].evo.set;if(set.dmg)o.dmg=Math.max(o.dmg,set.dmg*.6);
  if(['bolt','strike','trap','summon','orbit','totem','zone'].includes(o.type)){o.count=(o.count||1)+3;o.cd*=.7;o.dmg*=.9}
  else{o.cd*=.45;if(o.r)o.r*=1.15}
}
const evoName=(id,a)=>a.evo==='b'?altEvo(id).name:ABILITIES[id].evo.name;

const BOSS_RELICS={
  glass:{name:'Glass Heart',icon:'💔',desc:'+40% damage, but 25% less health',stats:{dmg:.4,hpPct:-.25}},
  lead:{name:'Lead Boots',icon:'🥾',desc:'+12 armor, but 12% slower',stats:{armor:12,speed:-.12}},
  drum:{name:'War Drum',icon:'🥁',desc:'+30% haste, but armor drops by 5',stats:{haste:.3,armor:-5}},
  idol:{name:'Greed Idol',icon:'🗿',desc:'+60% experience, but foes have 25% more health',stats:{xp:.6,foeHp:.25}},
  belt:{name:"Giant's Belt",icon:'🎗️',desc:'+50% health, but 12% slower attacks',stats:{hpPct:.5,haste:-.12}},
  leech:{name:'Blood Price',icon:'🩸',desc:'Hits heal you, but other healing is halved',stats:{leech:.025,healing:-.5}},
  eye:{name:'Wild Eye',icon:'👁️',desc:'+35% area, but 8% less critical chance',stats:{area:.35,crit:-.08}}
};
function offerBossRelic(){
  screen='boon';G.boon--;
  const left=Object.keys(BOSS_RELICS).filter(k=>!G.bossRelics[k]).sort(()=>Math.random()-.5).slice(0,3);
  if(!left.length)return resume();
  show(`<h2>Spoils of the Fallen</h2><p class="sub">Each one has a price.</p><div class="cards">${left.map(k=>`<button class="card" data-a="boon" data-v="${k}" style="--c:#ff7a5a"><span class="ico">${BOSS_RELICS[k].icon}</span><span><b>${BOSS_RELICS[k].name}</b><span>${BOSS_RELICS[k].desc}</span></span></button>`).join('')}</div><button data-a="resume">Take nothing</button>`);
  openedAt=performance.now();
}

/* ---- daily challenge: same class, map and twist for everyone on a given date ---- */
const TWISTS={
  swift:{name:'Swift Foes',desc:'Foes move 30% faster'},
  glass:{name:'Glass Cannon',desc:'+60% damage, half health'},
  armory:{name:'Armory',desc:'Start with three pieces of gear'},
  hunted:{name:'Hunted',desc:'Elites arrive three times as often'},
  famine:{name:'Famine',desc:'Healing is 70% weaker'},
  bounty:{name:'Bounty',desc:'Double experience, foes have 50% more health'}
};
function daily(){
  const d=new Date(),date=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
  let h=date>>>0;const next=n=>{h=(Math.imul(h^(h>>>15),2246822519)+374761393)>>>0;return (h>>>7)%n};
  const pickFrom=o=>{const k=Object.keys(o);return k[next(k.length)]};
  next(1);return{date,cls:pickFrom(CLASSES),map:pickFrom(MAPS),twist:pickFrom(TWISTS)};
}
const dailyBest=()=>SAVE.daily&&SAVE.daily.date===daily().date?SAVE.daily.best:0;
function weekly(){
  const week=Math.floor((Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)+3)/7);
  let h=week>>>0;const next=n=>{h=(Math.imul(h^(h>>>15),2246822519)+374761393)>>>0;return (h>>>7)%n};
  const pickFrom=o=>{const k=Object.keys(o);return k[next(k.length)]};
  next(1);const cls=pickFrom(CLASSES),map=pickFrom(MAPS),a=pickFrom(TWISTS);let b=a;while(b===a)b=pickFrom(TWISTS);
  return{week,cls,map,twist:a,twists:[a,b]};
}
const weeklyBest=()=>SAVE.weekly&&SAVE.weekly.week===weekly().week?SAVE.weekly.best:0;
function setupDaily(d){
  G.daily=d;G.map=d.map;G.diff='normal';
  for(const t of d.twists||[d.twist]){
  if(t==='glass')add(G.boons,{dmg:.6,hpPct:-.5});
  if(t==='famine')add(G.boons,{healing:-.7});
  if(t==='bounty')add(G.boons,{xp:1,foeHp:.5});
  if(t==='armory')Object.keys(SLOTS).forEach(s=>takeGear(pick(Object.keys(GEAR).filter(k=>GEAR[k].slot===s&&!GEAR[k].legend))));
  }
  recalc();G.p.hp=G.p.max;
}
const twist=k=>G.daily&&(G.daily.twists||[G.daily.twist]).includes(k);
function scoreDaily(){
  if(!G.daily)return 0;const score=Math.round(G.kills+G.t*5+G.bossDown*500);
  if(G.daily.week){if(!SAVE.weekly||SAVE.weekly.week!==G.daily.week||score>SAVE.weekly.best)SAVE.weekly={week:G.daily.week,best:score};return score}
  if(!SAVE.daily||SAVE.daily.date!==G.daily.date||score>SAVE.daily.best)SAVE.daily={date:G.daily.date,best:score};
  return score;
}

/* ---- things worth walking to ---- */
const SITES={chest:{r:26,color:'#ffcf4a'},ruin:{r:55,color:'#8ad4ff',time:2},bramble:{r:85,color:'#c0485a'},altar:{r:34,color:'#b060ff'},merchant:{r:40,color:'#ffd76a'}};
function updateSites(dt){
  const P=G.p;
  if((G.siteT-=dt)<=0){G.siteT=16;
    if(G.sites.length<5){const a=rand(0,TAU),d=rand(380,600),r=Math.random();G.sites.push({type:r<.3?'chest':r<.65?'ruin':'bramble',x:P.x+Math.cos(a)*d,y:P.y+Math.sin(a)*d,hold:0,tick:0})}}
  if((G.magnetT-=dt)<=0){G.magnetT=rand(55,80);const a=rand(0,TAU);G.gems.push({x:P.x+Math.cos(a)*rand(160,300),y:P.y+Math.sin(a)*rand(160,300),magnet:1})}
  for(const s of G.sites){
    const d=Math.hypot(P.x-s.x,P.y-s.y);
    if(d>1600)s.done=1;
    else if(s.type==='chest'){if(d<SITES.chest.r+P.r){s.done=1;G.chest=(G.chest||0)+1;snd('level')}}
    else if(s.type==='ruin'){if(d<SITES.ruin.r){s.hold+=dt;if(s.hold>=2){s.done=1;for(let i=0;i<10;i++)G.gems.push({x:s.x+rand(-60,60),y:s.y+rand(-60,60),v:1+Math.floor(G.t/120)});G.gems.push({x:s.x,y:s.y+30,food:1});ring(s.x,s.y,130,'#8ad4ff');snd('level');G.ruins++;text(s.x,s.y-40,'Ruins searched','#8ad4ff',1)}}else s.hold=Math.max(0,s.hold-dt)}
    else if(s.type==='merchant'){const near_=d<40;if(near_&&!s.inside)G.shopOpen=1;s.inside=near_;if((s.life-=dt)<=0)s.done=1}
    else if(s.type==='altar'){}
    else if((s.tick-=dt)<=0){s.tick=.6;if(d<SITES.bramble.r)hurt(4+G.t/60,null,'brambles');G.cur='other';for(const e of near(s.x,s.y,SITES.bramble.r))hit(e,8+G.t/20,['Nature']);G.cur=null}
  }
  G.sites=G.sites.filter(s=>!s.done);
}
function magnet(){for(const g of G.gems)if(!g.chest&&!g.food&&!g.gear&&!g.magnet)g.pull=g.vac=true;ring(G.p.x,G.p.y,320,'#7fd8ff');snd('shift');G.banner={s:'Magnet! Every gem flies to you',t:2}}

/* ---- companions ---- */
const PETS={
  hound:{name:'Ember Hound',icon:'🐕',desc:'Bites nearby foes and sets them alight',color:'#ff8a3d'},
  owl:{name:'Dusk Owl',icon:'🦉',desc:'Spits frost bolts from range',color:'#9fe4ff'},
  sprite:{name:'Bloom Sprite',icon:'🧚',desc:'Heals you and gathers gems',color:'#8dff9a'}
};
const petXp=id=>(SAVE.pets&&SAVE.pets[id])||0;
const petLevel=id=>Math.min(10,1+Math.floor(Math.sqrt(petXp(id)/200)));
function updatePet(dt){
  const m=G.pet;if(!m)return;const P=G.p,L=petLevel(m.id),foe=m.id==='sprite'?null:nearest(m.x,m.y,m.id==='owl'?320:230)[0];
  let goal=[P.x-P.face*48,P.y+6];
  if(m.id==='hound'&&foe)goal=[foe.x,foe.y];
  if(m.id==='sprite'){let best=null,bd=300;for(const g of G.gems){if(g.chest||g.gear||g.magnet||g.pull)continue;const d=Math.hypot(g.x-P.x,g.y-P.y);if(d<bd){bd=d;best=g}}
    if(best){goal=[best.x,best.y];if(Math.hypot(best.x-m.x,best.y-m.y)<24)best.pull=best.vac=true}}
  const dx=goal[0]-m.x,dy=goal[1]-m.y,d=Math.hypot(dx,dy);if(d>10){const s=Math.min(d,300*dt);m.x+=dx/d*s;m.y+=dy/d*s}
  if((m.cd-=dt)>0)return;
  G.cur='pet';const dmg=(14+G.level*2)*(1+L*.15);
  if(m.id==='sprite'){m.cd=5;heal(3+L);ring(P.x,P.y,40,PETS.sprite.color)}
  else if(foe&&m.id==='owl'){m.cd=1.2;const a=Math.atan2(foe.y-m.y,foe.x-m.x);G.shots.push({x:m.x,y:m.y-20,vx:Math.cos(a)*420,vy:Math.sin(a)*420,speed:420,life:1,age:0,dmg,tags:['Frost','Projectile'],status:{chill:1.5},pierce:1,shape:'ice',c:PETS.owl.color,seen:new Set,src:'pet'})}
  else if(foe&&Math.hypot(foe.x-m.x,foe.y-m.y)<40+foe.r){m.cd=.7;for(const v of near(m.x,m.y,42))hit(v,dmg,['Fire'],{burn:6+L})}
  else m.cd=.1;
  G.cur=null;
}
