'use strict';
/* ===== Branches, fusions, hero choice, gear slots, crafting, altars, routes, weaknesses, camp, companions, quest lines, ranks, bestiary ===== */

/* ---- skill branches: at rank 3 a skill takes one of two paths ---- */
const BRANCH={
  many:[['Volley','+2 projectiles, each 15% weaker',o=>{o.count=(o.count||1)+2;o.dmg*=.85}],['Impact','+45% damage and pierces 2 more',o=>{o.dmg*=1.45;o.pierce=(o.pierce||0)+2}]],
  area:[['Wide','35% larger',o=>{o.r=(o.r||60)*1.35;o.dmg*=1.05}],['Dense','+40% damage',o=>{o.dmg*=1.4}]],
  fast:[['Rapid','30% more often',o=>{o.cd*=.7}],['Heavy','+50% damage',o=>{o.dmg*=1.5}]],
  pack:[['Horde','+2 more',o=>{o.count=(o.count||1)+2;o.dmg*=.85}],['Alpha','+50% damage',o=>{o.dmg*=1.5}]],
  curse:[['Spreading','Reaches twice as many',o=>{o.targets=(o.targets||1)*2}],['Deep','+60% damage',o=>{o.dmg*=1.6}]],
  ward:[['Thick','+60% barrier',o=>{o.shield*=1.6}],['Quick','40% more often',o=>{o.cd*=.6}]]
};
const branchKind=t=>({bolt:'many',chain:'fast',arc:'area',nova:'area',spin:'area',aura:'area',zone:'area',consecrate:'area',strike:'many',trap:'pack',summon:'pack',totem:'pack',orbit:'pack',curse:'curse',drain:'curse',shield:'ward'})[t];
const _params=params;
params=function(id){
  const o=_params(id),a=G.abil[id];
  if(a&&a.path!==undefined){BRANCH[branchKind(ABILITIES[id].type)][a.path][2](o);o.count=Math.floor(o.count);if(o.type==='strike')o.count=Math.min(o.count,8)}
  return o;
};
const needsBranch=()=>Object.keys(G.abil).find(k=>G.abil[k].rank>=3&&G.abil[k].path===undefined&&!ABILITIES[k].hero&&k[0]!=='x'&&branchKind(ABILITIES[k].type));
function pickBranch(id,i){if(G.abil[id])G.abil[id].path=i}

/* ---- the run ---- */
const _newRun2=newRun;
newRun=function(cls){
  setPrestige(cls,0);
  _newRun2(cls);
  Object.assign(G,{heroPath:0,gearQ:[],scrap:campLevel('smith')*3,altarT:75,altars:{},routeQ:0,ally:null,qline:{},beast:{},atkBuff:0});
  G.tempPoints+=campLevel('trainer');
  if(ALLIES[SAVE.ally]&&(SAVE.allies||{})[SAVE.ally])G.ally={id:SAVE.ally,x:40,y:10,cd:1,face:1};
  recalc();G.p.hp=G.p.max;
};
const _extra=extraStats;
extraStats=function(S){
  _extra(S);if(!G.gearQ)return;
  add(S,{classXp:.08*campLevel('library')});
  for(const [,ids,,stats] of GEAR_SETS)if(ids.every(k=>G.gear[k]))add(S,stats);
  for(const k in G.altars)add(S,ALTARS[k].stats);
  if(G.ally)add(S,{dmg:.03*allyRank('bond'),xp:.08*allyRank('spoils')});
};

/* ---- quest lines unlock one unique skill per class ---- */
const QLINE=[['kills',600,'Slay 600 foes'],['bosses',4,'Slay 4 bosses'],['level',25,'Reach level 25 in one run']];
const qstate=c=>{SAVE.qline=SAVE.qline||{};return SAVE.qline[c]||(SAVE.qline[c]={step:0,n:0})};
const questDone=c=>SAVE.sandbox||qstate(c).step>=QLINE.length;
function qProgress(type,n,best){
  const c=G.p.cls,q=qstate(c);if(q.step>=QLINE.length||QLINE[q.step][0]!==type)return;
  q.n=best?Math.max(q.n,n):q.n+n;
  if(q.n>=QLINE[q.step][1]){q.step++;q.n=0;persist();G.banner={s:q.step>=QLINE.length?`Quest line done: ${ABILITIES['q_'+c].name} unlocked`:'Quest step complete',t:3};snd('level')}
}

/* ---- cards: fusions, quest skills, hero skills of the chosen path ---- */
const fusionsFor=()=>FUSIONS.filter(f=>f.cls===G.p.cls&&!G.abil[f.id]&&[f.a,f.b].every(k=>G.abil[k]&&G.abil[k].rank>=5));
function fuse(f){
  delete G.abil[f.a];delete G.abil[f.b];G.minions=G.minions.filter(m=>m.id!==f.a&&m.id!==f.b);
  G.abil[f.id]={rank:5,cd:.3};ring(G.p.x,G.p.y,220,'#fff0a0');snd('boss');
}
const _cardPool=cardPool;
cardPool=function(){
  const P=G.p;
  let out=_cardPool().filter(c=>{
    const m=/^a:(.+)$/.exec(c.key);if(!m||G.abil[m[1]])return true;const A=ABILITIES[m[1]];
    if(A.quest&&!questDone(P.cls))return false;
    if(A.hero&&!CLASSES[P.cls].prestige.pool.includes(m[1]))return false;
    return true;
  });
  /* an earned quest skill does not wait on class level */
  const q='q_'+P.cls,Q=ABILITIES[q];
  if(!G.abil[q]&&questDone(P.cls)&&!out.some(c=>c.key==='a:'+q)&&Object.keys(G.abil).filter(k=>!ABILITIES[k].hero).length<6)
    out.push({key:'a:'+q,w:8,kind:'Quest Ability',icon:Q.icon,title:Q.name,desc:Q.desc,tags:Q.tags,do(){G.abil[q]={rank:1,cd:.2}}});
  /* a skill that went into a fusion does not come back */
  const used=FUSIONS.filter(f=>G.abil[f.id]).flatMap(f=>[f.a,f.b]);
  out=out.filter(c=>!used.includes(c.key.slice(2))||!c.key.startsWith('a:'));
  for(const f of fusionsFor()){const A=ABILITIES[f.id];
    out.push({key:'x:'+f.id,w:500,kind:'EVOLUTION',icon:A.icon,title:A.name,desc:`Fuse ${ABILITIES[f.a].name} and ${ABILITIES[f.b].name}, freeing a skill slot.`,tags:A.tags,rar:['Fusion',1,'#ff5ad0'],do(){fuse(f)}})}
  return out;
};

/* ---- choosing a hero class ---- */
offerAscend=function(){
  screen='ascend';G.offeredAscend=G.level;const c=G.p.cls;
  show(`<h2>Ascension</h2><p class="sub">Choose a path. <b style="color:#ff8a7a">The march answers: foes grow much stronger.</b></p>
  <div class="cards">${HEROES[c].map((H,i)=>H.myth&&!mythUnlocked(c)?`<div class="card" style="--c:${H.color};opacity:.6"><canvas class="skin locked" width="88" height="112" data-spr="${heroSkin(c,i)}"></canvas><span><b>Legendary: ${H.name}</b><span>${MYTH_HOW}</span></span></div>`:`<button class="card" data-a="path" data-v="${i}" style="--c:${H.color}"><canvas class="skin" width="88" height="112" data-spr="${heroSkin(c,i)}"></canvas><span><b>${H.name}</b><span>${H.desc}</span><span>${describe(H.stats)}. Gain ${ABILITIES[H.grant].name}.</span></span></button>`).join('')}</div><button data-a="later">Not yet</button>`);
  openedAt=performance.now();
};
function choosePath(i){if(HEROES[G.p.cls][i].myth&&!mythUnlocked(G.p.cls))return;G.heroPath=i;setPrestige(G.p.cls,i);ascend()}

/* ---- gear: slots, comparing, crafting ---- */
const inSlot=s=>Object.keys(G.gear).find(k=>GEAR[k].slot===s);
const gearText=(id,roll)=>GEAR[id].legend?`${GEAR[id].desc}. ${describe(roll.stats)}`:`${GEAR[id].desc}. ${describe(roll.stats)}`;
const salvageValue=roll=>[0,1,3,5,8][roll.tier];
const _rollGear=rollGear;
dropGear=function(x,y){
  const pool=Object.keys(GEAR).filter(k=>!GEAR[k].legend&&!G.gear[k]&&!G.gems.some(g=>g.gear===k));
  if(pool.length)G.gems.push({x,y,gear:pick(pool)});
};
function dropLegend(x,y){const pool=Object.keys(LEGENDS).filter(k=>!G.gear[k]&&!G.gems.some(g=>g.gear===k));if(pool.length)G.gems.push({x,y,gear:pick(pool)})}
function equip(id,roll){
  const old=inSlot(GEAR[id].slot);
  if(old){G.scrap+=salvageValue(G.gearRoll[old]);delete G.gear[old];delete G.gearRoll[old]}
  G.gear[id]=roll.tier;G.gearRoll[id]=roll;recalc();
}
takeGear=function(id){
  const roll=GEAR[id].legend?{tier:4,stats:{...GEAR[id].legend}}:_rollGear();
  if(!inSlot(GEAR[id].slot)){equip(id,roll);G.banner={s:`${GEAR_RARITY[roll.tier][0]} ${GEAR[id].name}: ${GEAR[id].desc}`,t:3.5};snd('level')}
  else{G.gearQ.push({id,roll});snd('level')}
};
GEAR_RARITY[4]=['Mythic','#ff5ad0'];
const rerollCost=()=>4-Math.min(2,campLevel('smith'));
const upgradeCost=roll=>roll.tier*4;
function reroll(id){
  const roll=G.gearRoll[id];if(!roll||roll.tier>3||G.scrap<rerollCost())return false;G.scrap-=rerollCost();
  const keys=Object.keys(GEAR_ROLLS).sort(()=>Math.random()-.5).slice(0,roll.tier);roll.stats={};for(const k of keys)roll.stats[k]=+(GEAR_ROLLS[k]*(1+(roll.tier-1)*.4)).toFixed(3);recalc();return true;
}
function upgrade(id){
  const roll=G.gearRoll[id];if(!roll||roll.tier>=3||G.scrap<upgradeCost(roll))return false;G.scrap-=upgradeCost(roll);
  for(const k in roll.stats)roll.stats[k]=+(roll.stats[k]*1.3).toFixed(3);
  const k=pick(Object.keys(GEAR_ROLLS).filter(x=>!roll.stats[x]));roll.stats[k]=GEAR_ROLLS[k];roll.tier++;G.gear[id]=roll.tier;recalc();return true;
}
function forge(){
  screen='forge';
  const rows=Object.keys(SLOTS).map(s=>{const id=inSlot(s);if(!id)return `<div class="box dim">${SLOTS[s]}: empty</div>`;const r=G.gearRoll[id]||{tier:1,stats:{}};
    return `<div class="box">${GEAR[id].icon} <b style="color:${GEAR_RARITY[r.tier][1]}">${GEAR_RARITY[r.tier][0]} ${GEAR[id].name}</b> <small>${SLOTS[s]}</small><br>${gearText(id,r)}
    ${r.tier<4?`<div class="row"><button data-a="reforge" data-v="${id}" ${G.scrap<rerollCost()?'disabled':''}>Reroll (${rerollCost()} scrap)</button>${r.tier<3?`<button data-a="upgrade" data-v="${id}" ${G.scrap<upgradeCost(r)?'disabled':''}>Upgrade (${upgradeCost(r)})</button>`:''}</div>`:''}</div>`}).join('');
  const sets=GEAR_SETS.map(([n,ids,d])=>`<span class="${ids.every(k=>G.gear[k])?'':'dim'}"><b>${n}</b>: ${ids.map(k=>GEAR[k].name).join(' + ')} · ${d}</span>`).join('<br>');
  show(`<h2>Forge</h2><p class="sub">${G.scrap} scrap</p>${rows}<div class="box"><b>Gear sets</b><br>${sets}</div><button class="big" data-a="pauseBack">Back</button>`);
}
function gearChoice(){
  screen='gear';const {id,roll}=G.gearQ[0],old=inSlot(GEAR[id].slot),oroll=old&&G.gearRoll[old]||{tier:1,stats:{}};openedAt=performance.now();
  const card=(g,r,a,label)=>`<button class="card" data-a="${a}" style="--c:${GEAR_RARITY[r.tier][1]}"><span class="ico">${GEAR[g].icon}</span><span><small>${label} · ${GEAR_RARITY[r.tier][0]}</small><b>${GEAR[g].name}</b><span>${gearText(g,r)}</span></span></button>`;
  show(`<h2>${SLOTS[GEAR[id].slot]} found</h2><p class="sub">Tap the one to keep. The other becomes scrap.</p><div class="cards">${card(id,roll,'gearNew','New')}${old?card(old,oroll,'gearOld','Equipped'):''}</div>`);
}

/* ---- cursed altars ---- */
const ALTARS={
  ruin:['Altar of Ruin','+35% damage','you take far more damage',{dmg:.35,armor:-10}],
  haste:['Altar of Frenzy','+30% haste','25% less health',{haste:.3,hpPct:-.25}],
  greed:['Altar of Greed','+50% experience and two chests','foes have 30% more health',{xp:.5,foeHp:.3},()=>{G.chest=(G.chest||0)+2}],
  bone:['Altar of Bone','a legendary item','healing is halved',{healing:-.5},()=>dropLegend(G.p.x,G.p.y)],
  swift:['Altar of Wind','+30% speed and +1 projectile','15% less damage',{speed:.3,proj:1,dmg:-.15}]
};
function altarScreen(){
  screen='altar';const k=G.altarOpen;G.altarOpen=0;const [n,gain,cost]=ALTARS[k];openedAt=performance.now();
  show(`<h2>${n}</h2><p>Gain <b>${gain}</b>.</p><p style="color:#ff8a7a">Price: ${cost}, for the rest of the run.</p><button class="big" data-a="altarYes" data-v="${k}">Accept the curse</button><button data-a="resume">Walk away</button>`);
}
function takeAltar(k){G.altars[k]=1;recalc();const fn=ALTARS[k][4];if(fn)fn()}

/* ---- route between bosses ---- */
const ROUTES={
  elite:['⚔️','Elite hunt','Three elites now; each is likely to drop gear',()=>{for(let i=0;i<3;i++)spawnEnemy(pick(Object.keys(ENEMIES).filter(k=>ENEMIES[k].from<=G.t)),true);dropGear(G.p.x+30,G.p.y)}],
  shop:['🛒','Trader’s road','A merchant sets up, and you get 120 gold',()=>{G.gold+=120;G.shopT=0}],
  rest:['🏕️','Rest','Heal fully and gain 10% more health',()=>{add(G.boons,{hpPct:.1});recalc();heal(G.p.max*2)}],
  treasure:['💰','Treasure path','Two chests, but foes gain 10% health',()=>{G.chest=(G.chest||0)+2;add(G.boons,{foeHp:.1});recalc()}]
};
function routeScreen(){
  screen='route';G.routeQ=0;openedAt=performance.now();
  const three=Object.keys(ROUTES).sort(()=>Math.random()-.5).slice(0,3);
  show(`<h2>The road forks</h2><p class="sub">Choose where to march next.</p><div class="cards">${three.map(k=>{const [i,n,d]=ROUTES[k];return `<button class="card" data-a="route" data-v="${k}" style="--c:#ffd76a"><span class="ico">${i}</span><span><b>${n}</b><span>${d}</span></span></button>`}).join('')}</div>`);
}

/* ---- weaknesses, factions and bestiary ---- */
const BEAST_MARKS=[100,1000,5000];
const beastCount=k=>(SAVE.beast&&SAVE.beast[k])||0;
const beastBonus=k=>.04*BEAST_MARKS.filter(m=>beastCount(k)>=m).length;
function matchup(e,tags){
  if(!e.boss){const f=FACTION_OF[e.key],F=f&&FACTIONS[f];let m=1+beastBonus(e.key);if(F){if(tags.includes(F[1]))m*=1.25;else if(tags.includes(F[2]))m*=.8}return m}
  const w=WEAK[e.name];return w?(tags.includes(w[0])?1.4:tags.includes(w[1])?.75:1):1;
}
const _hit=hit;
hit=function(e,base,tags,o){_hit(e,base*matchup(e,tags),tags,o)};
const _kill=kill;
kill=function(e){
  if(e.dead)return;
  const key=e.boss?e.name:e.key;
  G.beast[key]=(G.beast[key]||0)+1;
  _kill(e);
  qProgress('kills',1);
  if(e.boss){qProgress('bosses',1);dropLegend(e.x-50,e.y);if(!e.final&&!e.secret)G.routeQ=1}
};
const _spawnBoss=spawnBoss;
spawnBoss=function(B){
  _spawnBoss(B);const e=G.enemies[G.enemies.length-1];
  if(torment(1)){e.hp*=1.4;e.max*=1.4}
  if(torment(5)){e.phase=1;e.spd*=1.2}
};
const _foeShot=foeShot;
foeShot=function(x,y,a,s,d,from){_foeShot(x,y,a,torment(2)?s*1.35:s,d,from)};
const _heal=heal;
heal=function(v){_heal(torment(4)?v*.7:v)};

/* ---- companions ---- */
const allyData=id=>{SAVE.allies=SAVE.allies||{};return SAVE.allies[id]};
const allyLevel=a=>Math.min(20,1+Math.floor(Math.sqrt(a.xp/60)));
const allyFree=a=>allyLevel(a)-Object.values(a.t).reduce((s,x)=>s+x,0);
const allyRank=k=>{const a=G&&G.ally&&allyData(G.ally.id);return a&&a.t[k]||0};
function updateAlly(dt){
  const m=G.ally;if(!m)return;const A=ALLIES[m.id],P=G.p,foes=nearest(m.x,m.y,A.range,1+allyRank('cleave')),foe=foes[0];
  let goal=[P.x+55,P.y+10];
  if(foe&&!A.shot&&Math.hypot(foe.x-P.x,foe.y-P.y)<260)goal=[foe.x,foe.y];
  const dx=goal[0]-m.x,dy=goal[1]-m.y,d=Math.hypot(dx,dy);if(d>14){const s=Math.min(d,(d>400?900:230)*dt);m.x+=dx/d*s;m.y+=dy/d*s;m.face=dx>0?1:-1}
  if((m.cd-=dt)>0)return;
  if(!foe){m.cd=.15;return}
  const dmg=(A.dmg+G.level*3)*(1+.2*allyRank('might'));
  if(!A.shot&&Math.hypot(foe.x-m.x,foe.y-m.y)>A.reach+foe.r){m.cd=.1;return}
  m.cd=A.cd/(1+.1*allyRank('speed'));G.cur='ally';
  if(A.shot)for(const e of foes){const a=Math.atan2(e.y-m.y,e.x-m.x);G.shots.push({x:m.x,y:m.y-20,vx:Math.cos(a)*440,vy:Math.sin(a)*440,speed:440,life:1.1,age:0,dmg,tags:A.tags,status:{},pierce:0,shape:A.shot,c:'#ffe9a0',seen:new Set,src:'ally'})}
  else{G.fx.push({type:'slash',x:m.x,y:m.y,a:Math.atan2(foe.y-m.y,foe.x-m.x),arc:2.4,r:A.reach+10*allyRank('cleave'),c:'#e8e0d0',t:.15,max:.15});for(const e of near(m.x,m.y,A.reach+10*allyRank('cleave')))hit(e,dmg,A.tags,{knock:14})}
  G.cur=null;
  const mend=(A.heal?.006:0)+.006*allyRank('mend');if(mend)heal(P.max*mend);
}

/* ---- per frame ---- */
const _updateExt=updateExt;
updateExt=function(dt){
  _updateExt(dt);updateAlly(dt);
  const P=G.p;
  if((G.altarT-=dt)<=0){G.altarT=110;const left=Object.keys(ALTARS).filter(k=>!G.altars[k]);if(left.length){const a=rand(0,TAU);G.sites.push({type:'altar',k:pick(left),x:P.x+Math.cos(a)*300,y:P.y+Math.sin(a)*300,life:50});G.banner={s:'A cursed altar hums nearby',t:2.5}}}
  for(const s of G.sites)if(s.type==='altar'){if(Math.hypot(P.x-s.x,P.y-s.y)<34){G.altarOpen=s.k;s.done=1}if((s.life-=dt)<=0)s.done=1}
  if(torment(3)&&G.eliteT>27)G.eliteT=27;
  qProgress('level',G.level,true);
};

/* ---- screens that wait their turn in the loop ---- */
function pendingScreen(){
  if(G.gearQ.length){gearChoice();return true}
  const id=needsBranch();if(id){branchScreen(id);return true}
  if(G.altarOpen){altarScreen();return true}
  if(G.routeQ&&!G.boon){routeScreen();return true}
  return false;
}
function branchScreen(id){
  screen='branch';const A=ABILITIES[id],list=BRANCH[branchKind(A.type)];openedAt=performance.now();
  show(`<h2>${A.icon} ${A.name}</h2><p class="sub">Rank 3: choose its path for this run.</p><div class="cards">${list.map(([n,d],i)=>`<button class="card" data-a="branch" data-v="${id}:${i}" style="--c:#7dff8a"><span class="ico">${A.icon}</span><span><b>${n}</b><span>${d}</span></span></button>`).join('')}</div>`);
}
/* bots and tests use this to answer every new choice */
function autoChoose(){
  while(G.gearQ.length){const q=G.gearQ.shift(),old=inSlot(GEAR[q.id].slot);if(!old||q.roll.tier>=G.gearRoll[old].tier)equip(q.id,q.roll);else G.scrap+=salvageValue(q.roll)}
  let id;while((id=needsBranch()))pickBranch(id,Math.random()<.5?0:1);
  G.altarOpen=0;
  if(G.routeQ&&!G.boon){G.routeQ=0;ROUTES[pick(Object.keys(ROUTES))][3]()}
  for(const k in G.gearRoll)if(G.gearRoll[k].tier<3)upgrade(k);
}

/* ---- camp, companions, bestiary and quest screens ---- */
function campScreen(){
  screen='camp';
  const b=Object.entries(CAMP).map(([k,[i,n,d,c]])=>{const L=campLevel(k),cost=c*(L+1);return `<div class="box">${i} <b>${n}</b> ${L}/3<br>${d}<button data-a="build" data-v="${k}" ${L>=3||SAVE.embers<cost?'disabled':''}>${L>=3?'Fully built':`Build · ${cost} embers`}</button></div>`}).join('');
  const al=Object.entries(ALLIES).map(([k,A])=>{const a=allyData(k);
    if(!a)return `<div class="box">${A.icon} <b>${A.name}</b><br>${A.desc}<button data-a="recruit" data-v="${k}" ${SAVE.embers<A.cost?'disabled':''}>Recruit · ${A.cost} embers</button></div>`;
    return `<div class="box">${A.icon} <b>${A.name}</b> level ${allyLevel(a)}<br>${A.desc}. ${allyFree(a)} point${allyFree(a)===1?'':'s'} free.
    <div class="chips">${ALLY_TREE.map(([t,n,d,max])=>`<button data-a="allyUp" data-v="${k}:${t}" ${allyFree(a)<1||(a.t[t]||0)>=max?'disabled':''}>${n} ${a.t[t]||0}/${max} <small>${d}</small></button>`).join('')}</div>
    <div class="row"><button class="${SAVE.ally===k?'on':''}" data-a="ally" data-v="${k}">${SAVE.ally===k?'Marching with you ✓':'Bring along'}</button><button data-a="allyReset" data-v="${k}">Reset talents</button></div></div>`}).join('');
  show(`<h2>Camp</h2><p class="sub">${SAVE.embers} embers</p>${b}<h2>Companions</h2>${al}<button class="big" data-a="hub">Done</button>`);
}
function bestiary(){
  screen='beast';
  const row=(k,name,info)=>{const n=beastCount(k),next=BEAST_MARKS.find(m=>n<m);return `<div class="box"><b>${name}</b> · ${n} slain<br><span class="dim">${info}</span><br>${beastBonus(k)?`+${Math.round(beastBonus(k)*100)}% damage against it. `:''}${next?`Next bonus at ${next}.`:'Mastered.'}</div>`};
  const foes=Object.keys(ENEMIES).map(k=>{const F=FACTIONS[FACTION_OF[k]];return row(k,(FOE_NAMES[k]||k).replace(/^./,c=>c.toUpperCase()),F?`${F[0]} · weak to ${F[1]}, resists ${F[2]}`:'')}).join('');
  const bosses=Object.entries(WEAK).map(([n,w])=>`<div class="box"><b>${n}</b> · ${beastCount(n)} slain<br><span class="dim">Weak to ${w[0]}, resists ${w[1]}</span></div>`).join('');
  show(`<h2>Bestiary</h2>${foes}<h2>Bosses</h2>${bosses}<button class="big" data-a="hub">Done</button>`);
}
function questScreen(){
  screen='quests';
  show(`<h2>Class quests</h2>${Object.entries(CLASSES).map(([c,C])=>{const q=qstate(c),A=ABILITIES['q_'+c],s=QLINE[q.step];return `<div class="box"><b style="color:${C.color}">${C.name}</b> · ${A.icon} ${A.name}<br><span class="dim">${A.desc}</span><br>${s?`Step ${q.step+1} of 3: ${s[2]} (${q.n}/${s[1]})`:'✅ Unlocked: it now appears on level-up cards'}</div>`}).join('')}<button class="big" data-a="hub">Done</button>`);
}

/* ---- camp menu, run ends, resume ---- */
const tormentOpen=()=>SAVE.sandbox||!!SAVE.nightmareWon;
const _extraHub=extraHub;
extraHub=function(){
  const t=tormentOpen();
  if(!t&&(DIFFS[SAVE.diff]||{}).torment){SAVE.diff='nightmare';persist()}
  return `<div class="row"><button data-a="camp">Camp</button><button data-a="quests">Quests</button><button data-a="beast">Bestiary</button></div>
  ${t?`<p class="sub">Torment ranks</p><div class="chips">${TORMENT.map((r,i)=>`<button class="${SAVE.diff==='torment'+(i+1)?'on':''}" data-a="diff" data-v="torment${i+1}">${DIFFS['torment'+(i+1)].name} <small>${r}</small></button>`).join('')}</div>`:'<p class="sub">Win on Nightmare to open Torment ranks.</p>'}${_extraHub()}`;
};
const _endRun=endRun;
endRun=function(){
  if(G.banked)return G.banked;
  SAVE.beast=SAVE.beast||{};for(const k in G.beast)SAVE.beast[k]=(SAVE.beast[k]||0)+G.beast[k];
  if(G.ally){const a=allyData(G.ally.id);if(a)a.xp+=Math.round(G.t+G.kills/4)}
  if(G.won&&(G.diff==='nightmare'||curDiff().torment))SAVE.nightmareWon=1;
  return _endRun();
};
const _loadRun=loadRun;
loadRun=function(){if(!_loadRun())return false;setPrestige(G.p.cls,G.heroPath||0);recalc();return true};

menu.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v,guard=performance.now()-openedAt<350;
  const again=(fn,scr)=>{const y=menu.scrollTop;fn();persist();scr();menu.scrollTop=y};
  if(a==='camp')campScreen();
  else if(a==='quests')questScreen();
  else if(a==='beast')bestiary();
  else if(a==='build')again(()=>{const L=campLevel(v),cost=CAMP[v][3]*(L+1);if(L<3&&SAVE.embers>=cost){SAVE.embers-=cost;(SAVE.camp=SAVE.camp||{})[v]=L+1}},campScreen);
  else if(a==='recruit')again(()=>{const A=ALLIES[v];if(!allyData(v)&&SAVE.embers>=A.cost){SAVE.embers-=A.cost;SAVE.allies[v]={xp:0,t:{}};SAVE.ally=v}},campScreen);
  else if(a==='ally')again(()=>{SAVE.ally=SAVE.ally===v?'':v},campScreen);
  else if(a==='allyUp')again(()=>{const [k,t]=v.split(':'),x=allyData(k);if(allyFree(x)>0&&(x.t[t]||0)<ALLY_TREE.find(n=>n[0]===t)[3])x.t[t]=(x.t[t]||0)+1},campScreen);
  else if(a==='allyReset')again(()=>{allyData(v).t={}},campScreen);
  else if(a==='forge')forge();
  else if(a==='reforge'){reroll(v);forge()}
  else if(a==='upgrade'){upgrade(v);forge()}
  else if(a==='pauseBack')pause();
  else if(guard)return;
  else if(a==='path'){choosePath(+v);resume()}
  else if(a==='branch'){const [id,i]=v.split(':');pickBranch(id,+i);resume()}
  else if(a==='gearNew'){const q=G.gearQ.shift();equip(q.id,q.roll);resume()}
  else if(a==='gearOld'){const q=G.gearQ.shift();G.scrap+=salvageValue(q.roll);resume()}
  else if(a==='altarYes'){takeAltar(v);resume()}
  else if(a==='route'){ROUTES[v][3]();resume()}
});
