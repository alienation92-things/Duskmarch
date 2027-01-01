'use strict';
/* ===== Ultimates, combos, elites, sets, legacy, class mechanics, merchant, quests, story, modes, resume ===== */

/* ---- run state ---- */
const _newRun=newRun;
newRun=function(cls){
  _newRun(cls);
  Object.assign(G,{heroAt:undefined,ult:0,buffs:[],gearRoll:{},locked:null,mastery:{},cp:0,soul:0,soulK:0,gold:0,story:[],shopOpen:0,shopT:110,quest:null,questT:45,ruins:0,secret:0,secretT:0,combos:0,hurtT:0,
    endless:SAVE.mode==='endless',mods:Object.keys(MODS).filter(k=>(SAVE.mods||{})[k]),saveT:8});
  const C=CLASSES[cls],sec=secondPick(cls);
  if(sec){for(const id of C.also||[])delete G.abil[id];G.abil[sec]={rank:1,cd:.6}}
  recalc();G.p.hp=G.p.max;
};

/* ---- relic sets ---- */
const SETS={
  elements:['Elementalist',['ember','shard'],'+20% damage',{dmg:.2}],
  bulwark:['Bulwark',['plate','aegis'],'+8 armor and a barrier',{armor:8,barrier:20}],
  head:['Headhunter',['tally','coin'],'Execute below 8%, +10% experience',{execute:.08,xp:.1}],
  wind:['Windrunner',['boots','quill'],'+10% speed, +8% haste',{speed:.1,haste:.08}],
  plague:['Plaguebearer',['vial','venom'],'+20% DoT damage, longer effects',{dmg_DoT:.2,dur:.25}],
  blood:['Bloodletter',['fang','whetstone'],'Life leech, +25% Bleed damage',{leech:.015,dmg_Bleed:.25}],
  archive:['Archivist',['hourglass','lens'],'+15% area, +8% haste',{area:.15,haste:.08}],
  grove:['Grovekeeper',['acorn','sigil'],'+2 regen, +25% healing',{regen:2,healing:.25}]
};
const hasSet=k=>SETS[k][1].every(r=>G.relics[r]);
function setsBox(){
  const rows=Object.keys(SETS).filter(k=>SETS[k][1].some(r=>G.relics[r])).map(k=>{const [n,ids,d]=SETS[k];return `<span class="${hasSet(k)?'':'dim'}">${hasSet(k)?'✅':'▫️'} <b>${n}</b>: ${ids.map(r=>RELICS[r].icon+' '+RELICS[r].name).join(' + ')} · ${d}</span>`});
  return rows.length?`<div class="box"><b>Relic sets</b><br>${rows.join('<br>')}</div>`:'';
}

/* ---- legacy perks: master two classes, then carry one class's perk into another ---- */
const LEGACY={warrior:['Iron Will',{armor:4}],mage:['Wide Mind',{area:.1}],warlock:['Soul Thirst',{leech:.008}],paladin:['Grace',{healing:.2,armor:2}],hunter:['Keen Shot',{pierce:1}],
  rogue:['Cutthroat',{crit:.06}],priest:['Vigil',{regen:1.5}],shaman:['Ancestors',{dur:.2}],druid:['Wild Heart',{hpPct:.1}]};
const mastered=()=>Object.keys(LEGACY).filter(k=>meta(k).level>=10);
const legacyFor=cls=>{const k=SAVE.legacy;return k&&k!==cls&&mastered().length>=2&&meta(k).level>=10?k:null};

/* ---- difficulty modifiers ---- */
const MODS={noheal:['Thin Blood','Healing halved',.25,{healing:-.5}],frail:['Frail','30% less health',.2,{hpPct:-.3}],tough:['Thick Hides','Foes have 40% more health',.25,{foeHp:.4}],
  horde:['The Horde','Far more foes',.25,{}],nododge:['Rooted','No dodging',.15,{}]};
const hasMod=k=>G&&G.mods&&G.mods.includes(k);
const modMult=()=>1+(G.mods||[]).reduce((s,k)=>s+MODS[k][2],0);

function extraStats(S){
  if(!G.buffs)return;
  for(const b of G.buffs)add(S,b.stats);
  for(const k in SETS)if(hasSet(k))add(S,SETS[k][3]);
  for(const k in G.gearRoll)add(S,G.gearRoll[k].stats);
  for(const k of G.mods)add(S,MODS[k][3]);
  const L=legacyFor(G.p.cls);if(L)add(S,LEGACY[L][1]);
  if(G.p.form&&G.mastery[G.p.form])S.formDmg=(S.formDmg||0)+.15*G.mastery[G.p.form];
}

/* ---- status combos ---- */
function combo(e,d,tags){
  if(e.freeze>0&&(tags.includes('Physical')||tags.includes('Bleed'))){e.freeze=0;e.chill=0;d*=1.8;G.combos++;ring(e.x,e.y,50,'#bff0ff');text(e.x,e.y-26,'SHATTER','#bff0ff',1)}
  if(e.dot.burn&&e.dot.poison&&chainDepth<2){const b=(e.dot.burn.dps+e.dot.poison.dps)*3;delete e.dot.poison;G.combos++;chainDepth++;
    ring(e.x,e.y,75,'#b8ff3a');text(e.x,e.y-26,'BLIGHTFIRE','#b8ff3a',1);for(const v of near(e.x,e.y,75,10))if(v!==e)hit(v,b,['Fire','Area']);chainDepth--;d+=b}
  if(tags.includes('Storm')&&e.chill>0&&chainDepth<1&&Math.random()<.3){chainDepth++;G.combos++;for(const v of near(e.x,e.y,130,3))if(v!==e){G.fx.push({type:'bolt',pts:[[e.x,e.y],[v.x,v.y]],c:'#9fe4ff',t:.15,max:.15});hit(v,d*.25,['Storm'])}chainDepth--}
  return d;
}

/* ---- ultimates ---- */
const power_=()=>60+G.level*12;
const all=()=>near(G.p.x,G.p.y,G.viewR+80);
const buff=(t,stats)=>{G.buffs.push({t,stats});recalc()};
const blast=(mul,tags,o)=>{G.cur='ult';for(const e of all())hit(e,power_()*mul,tags,o);G.cur=null;ring(G.p.x,G.p.y,G.viewR*.8,TAG_COLORS[tags[0]]||'#fff');G.shake=.6};
const ULTS={
  warrior:['Warcry','📢',()=>{blast(2.2,['Physical'],{stun:2,knock:40});buff(8,{haste:.4,dmg:.25})}],
  mage:['Blizzard','🌨️',()=>{blast(2,['Frost'],{freeze:3});buff(5,{area:.2})}],
  warlock:['Soul Storm','🌪️',()=>{G.cur='ult';for(const e of all())curse(e,{kind:'blight',dps:power_()*.7,tags:['Shadow','DoT'],time:6});G.cur=null;ring(G.p.x,G.p.y,G.viewR*.8,'#b27bff');heal(G.p.max*.35)}],
  paladin:['Aegis of Dawn','🛡️',()=>{G.p.inv=6;blast(2.2,['Holy'],{knock:80});heal(G.p.max*.2)}],
  hunter:['Arrow Rain','🏹',()=>{const es=all();for(let i=0;i<36;i++){const e=es.length&&i%3?pick(es):{x:G.p.x+rand(-230,230),y:G.p.y+rand(-300,300)};G.zones.push({strike:1,x:e.x,y:e.y,r:60,t:.15+i*.06,max:.15+i*.06,dmg:power_(),tags:['Physical','Projectile'],status:{bleed:10},c:'#d9f0a0',src:'ult'})}}],
  rogue:['Shadow Dance','🌘',()=>{G.p.inv=3;buff(9,{haste:.8,crit:.35,speed:.2});ring(G.p.x,G.p.y,120,'#b27bff')}],
  priest:['Miracle','🌟',()=>{heal(G.p.max);G.barrier=Math.max(G.barrier,G.p.max*.5);blast(2.4,['Holy'],{})}],
  shaman:['Elemental Fury','⚡',()=>{for(let w=0;w<3;w++)for(const e of all().slice(0,14))G.zones.push({strike:1,x:e.x,y:e.y,r:55,t:.1+w*.6,max:.1+w*.6,dmg:power_()*.9,tags:['Storm'],status:{},c:'#fff06a',src:'ult'})}],
  druid:['Wild Growth','🌿',()=>{blast(1.8,['Nature'],{stun:2.5,poison:power_()*.2});buff(8,{regen:8,armor:8})}]
};
function ultimate(){
  if(G.over||G.ult<100)return false;G.ult=0;const [name,,fn]=ULTS[G.p.cls];snd('boss');G.banner={s:name+'!',t:1.8};fn();return true;
}

/* ---- class mechanics ---- */
function onCast(id,o){
  const P=G.p;
  if(o.cd>=1.4&&G.fx.length<200)G.fx.push({type:'sigil',cls:P.cls,x:P.x,y:P.y,c:o.color,t:.35,max:.35});
  if(P.cls==='rogue'&&++G.cp>=8){
    const es=nearest(P.x,P.y,170,3);
    if(es.length){G.cp=0;const was=G.cur;G.cur='ult';for(const e of es){G.fx.push({type:'slash',x:e.x,y:e.y,a:rand(0,TAU),arc:4,r:44,c:'#ffd24a',t:.25,max:.25});hit(e,50+G.level*9,['Physical','Execute'],{bleed:8+G.level})}G.cur=was;text(P.x,P.y-44,'EVISCERATE','#ffd24a',1);heal(3)}
    else G.cp=8;
  }
}
const SOUL=[['fire',2,'🔥 Soulfire',()=>{const es=nearest(G.p.x,G.p.y,420,12);if(!es.length)return false;G.cur='ult';for(const e of es){G.fx.push({type:'beam',e,c:'#3fe0bd',t:.3,max:.3});hit(e,90+G.level*14,['Shadow','Fire'],{burn:20+G.level})}G.cur=null;return true}],
  ['heal',1,'💚 Drain',()=>{if(G.p.hp>=G.p.max)return false;heal(G.p.max*.22);ring(G.p.x,G.p.y,70,'#3fe0bd');return true}]];
function spend(k){const s=SOUL.find(x=>x[0]===k);if(G.p.cls!=='warlock'||G.over||G.soul<s[1]||!s[3]())return false;G.soul-=s[1];snd('shift');return true}
function classCards(out){
  const P=G.p;if(P.cls!=='druid'||G.level<4)return;
  for(const f in FORMS){const n=G.mastery[f]||0;if(n<5)out.push({key:'f:'+f,w:1.5,kind:`${FORMS[f].name} Mastery ${n+1}`,icon:FORMS[f].icon,title:`Take ${FORMS[f].name} form`,desc:`Shift now. +15% damage in this form for the run.`,tags:[],rar:['Form',1,'#ff9f43'],do(){G.mastery[f]=n+1;G.shiftCd=0;if(P.form!==f)shift(f);else recalc()}})}
}
/* second starting skill */
const secondOptions=cls=>Object.keys(ABILITIES).filter(k=>ABILITIES[k].cls===cls&&!ABILITIES[k].hero&&k!==CLASSES[cls].start).filter(k=>SAVE.sandbox||meta(cls).level>=skillGate(cls,k)).slice(0,4);
const secondPick=cls=>{const k=(SAVE.second||{})[cls];return k&&secondOptions(cls).includes(k)?k:null};

/* ---- kills, bosses, story ---- */
const STORY={
  march:['The Mire Warden sinks. In his satchel: a map of the march, every village struck through.','The Witch’s last words name a lord who “only wants the sun gone”. The road climbs toward his keep.','The Lord of Dusk falls, and for the first time in a year there is a dawn over the fields.'],
  waste:['Cinderjaw’s belly holds a crown of office. These beasts were once the Waste’s wardens.','The Regent crumbles. “She promised us we would never die,” the bones whisper. “She kept her word.”','Sythra shatters into a thousand mirrors. The ash stops falling.'],
  marsh:['Mirefang’s hide is scarred by chains. Something kept it here to guard the ice.','Under her veil the Bride was weeping. Hrimgar drowned a whole town to keep her.','The Frost Tyrant breaks. Beneath the ice, bells begin to ring.'],
  hollow:['The Hollow King was the shadow behind all three thrones. With him gone, the march is only a road again.']
};
function onKill(e){
  const P=G.p;
  if(G.ult<100)G.ult=Math.min(100,G.ult+(e.boss?25:e.elite?6:.7));
  G.gold+=e.boss?80:e.elite?12:Math.random()<.5?1:0;
  if(P.cls==='warlock'&&++G.soulK>=18){G.soulK=0;G.soul=Math.min(6,G.soul+1)}
  if(e.affix==='Splitting'&&G.enemies.length<360)for(let i=0;i<3;i++){spawnEnemy(e.key);const m=G.enemies[G.enemies.length-1];m.x=e.x+rand(-30,30);m.y=e.y+rand(-30,30);m.hp=m.max=e.max/14;m.xp=2}
  if(G.quest){if(G.quest.type==='slay')G.quest.n++;if(G.quest.type==='elite'&&e.elite&&!e.hoarder)G.quest.n++}
  if(e.boss){
    if(e.secret){const m=meta(P.cls);if(!m.myth&&(G.diff==='nightmare'||curDiff().torment)){m.myth=1;G.banner={s:'LEGENDARY UNLOCKED: '+HEROES[P.cls][3].name,t:5}}SAVE.ach.hollow=1;persist();G.story.push(['The Hollow King',STORY.hollow[0]])}
    else{const i=curMap().bosses.findIndex(b=>b.name===e.name);if(i>=0)G.story.push([e.name+' has fallen',STORY[G.map][i]])}
    if(e.final&&G.endless)e.final=0;
  }
}
function showStory(){
  screen='story';const [t,body]=G.story.shift();openedAt=performance.now();
  show(`<h2>${t}</h2><p>${body}</p><button class="big" data-a="storyOk">Continue</button>`);
}
function nextBoss(){
  const list=curMap().bosses,i=G.bossIdx;
  if(i<list.length)return list[i];
  if(!G.endless)return null;
  const n=i-list.length+1,B=list[(n-1)%list.length];
  return {...B,at:list[list.length-1].at+n*150,hp:list[list.length-1].hp*(1+n*.5),final:0};
}
function scoreEndless(){if(G.endless){const s=Math.round(G.kills+G.t*5+G.bossDown*500);SAVE.endlessBest=Math.max(SAVE.endlessBest||0,s)}}

/* ---- per-frame: buffs, new enemies, elite traits, boss third phase, quests, merchant, secret boss ---- */
const QUESTS={
  slay:{text:q=>`Slay ${q.goal} foes (${Math.min(q.n,q.goal)}/${q.goal})`,time:30},
  untouched:{text:()=>'Take no damage',time:18},
  elite:{text:()=>'Slay an elite',time:40},
  reach:{text:()=>'Reach the beacon',time:22}
};
function startQuest(){
  const type=pick(Object.keys(QUESTS)),q=G.quest={type,t:QUESTS[type].time,n:0,goal:30+Math.floor(G.t/10),start:G.t};
  if(type==='elite')spawnEnemy(pick(Object.keys(ENEMIES).filter(k=>ENEMIES[k].from<=G.t)),true);
  if(type==='reach'){const a=rand(0,TAU);q.x=G.p.x+Math.cos(a)*700;q.y=G.p.y+Math.sin(a)*700}
  snd('event');
}
function finishQuest(ok){
  if(ok){const g=40+Math.floor(G.t/8);G.gold+=g;G.chest=(G.chest||0)+1;G.banner={s:`Quest complete: +${g} gold and a chest`,t:2.5};snd('level')}
  else G.banner={s:'Quest failed',t:1.5};
  G.quest=null;G.questT=rand(45,70);
}
function updateExt(dt){
  const P=G.p;
  if(G.buffs.length){let gone=false;for(const b of G.buffs)if((b.t-=dt)<=0)gone=true;if(gone){G.buffs=G.buffs.filter(b=>b.t>0);recalc()}}
  if(hasMod('horde')&&G.enemies.length<300&&Math.random()<dt*(1+G.t/90))spawnEnemy(G.t>90?pick(['imp','bat']):'imp');
  const spawnBy=(e,key,n)=>{for(let i=0;i<n&&G.enemies.length<340;i++){spawnEnemy(key);const m=G.enemies[G.enemies.length-1];m.x=e.x+rand(-40,40);m.y=e.y+rand(-40,40)}};
  for(let i=0,L=G.enemies.length;i<L;i++){
    const e=G.enemies[i];if(e.dead||e.freeze>0)continue;
    const E=!e.boss&&ENEMIES[e.key],dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;e.act=(e.act===undefined?rand(1,4):e.act)-dt;
    if(E&&E.charge){
      if(e.wind>0){e.wind-=dt;e.spd=0;if(e.wind<=0){e.rush=.55;e.vx=dx/d*330;e.vy=dy/d*330}}
      else if(e.rush>0){e.rush-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.rush<=0){e.spd=e.base;e.act=3}}
      else if(e.act<=0&&d<300){e.base=e.base||e.spd;e.wind=.6}
    }
    if(E&&E.healer&&e.act<=0){e.act=3;const es=near(e.x,e.y,150,10).filter(v=>v!==e&&v.hp<v.max&&!v.boss);if(es.length){ring(e.x,e.y,150,'#7dff8a');for(const v of es)v.hp=Math.min(v.max,v.hp+v.max*.25)}}
    if(E&&E.summoner&&e.act<=0){e.act=6;if(d<600){ring(e.x,e.y,50,'#ff60a0');spawnBy(e,'imp',3)}}
    if(e.elite&&e.affix==='Warding'&&e.act<=0){e.act=4;ring(e.x,e.y,160,'#7fd8ff');for(const v of near(e.x,e.y,160,14))if(v!==e&&!v.boss)v.shield=Math.max(v.shield,v.max*.3)}
    if(e.elite&&e.affix==='Blinking'&&e.act<=0&&d>90){e.act=4;ring(e.x,e.y,30,'#d08bff');const a=rand(0,TAU);e.x=P.x+Math.cos(a)*110;e.y=P.y+Math.sin(a)*110;ring(e.x,e.y,30,'#d08bff')}
    if(e.boss&&(e.final||e.secret||e.name===curMap().bosses.at(-1).name)){
      if(!e.p3&&e.hp<e.max*.22){e.p3=1;e.act=.8;G.banner={s:e.name+': the last stand',t:2.5};G.shake=.8;snd('boss')}
      if(e.p3&&e.act<=0){e.act=2.6;e.turn=(e.turn||0)+1;
        for(let i2=0;i2<18;i2++)foeShot(e.x,e.y,i2*TAU/18+e.turn*.17,90+(i2%3)*35,e.dmg*.5,e.name+"'s last stand");
        const gap=rand(0,TAU);for(let i2=0;i2<10;i2++){const a=i2*TAU/10;if(Math.abs(Math.atan2(Math.sin(a-gap),Math.cos(a-gap)))<.7)continue;G.zones.push({hostile:1,x:P.x+Math.cos(a)*120,y:P.y+Math.sin(a)*120,r:55,t:1.4,max:1.4,dmg:e.dmg,from:e.name+"'s closing ring",c:e.color})}}
    }
  }
  /* quests */
  const q=G.quest;
  if(!q){if((G.questT-=dt)<=0)startQuest()}
  else{q.t-=dt;
    if(q.type==='slay'&&q.n>=q.goal||q.type==='elite'&&q.n>0||q.type==='reach'&&Math.hypot(P.x-q.x,P.y-q.y)<60)finishQuest(true);
    else if(q.type==='untouched'&&G.hurtT>q.start)finishQuest(false);
    else if(q.t<=0)finishQuest(q.type==='untouched');
  }
  /* travelling merchant */
  if((G.shopT-=dt)<=0){G.shopT=140;const a=rand(0,TAU);G.sites.push({type:'merchant',x:P.x+Math.cos(a)*260,y:P.y+Math.sin(a)*260,life:45});G.stock=null;G.banner={s:'A merchant has set up nearby',t:2.5}}
  /* the secret boss answers those who searched the ruins and won */
  if(G.won&&!G.secret&&G.ruins>=3){if((G.secretT+=dt)>8){G.secret=1;spawnBoss(SECRET);const b=G.enemies[G.enemies.length-1];b.secret=1;b.hp=b.max=SECRET.hp*curDiff().hp}}
  if((G.saveT-=dt)<=0){G.saveT=8;saveRun()}
}

/* ---- merchant ---- */
const WARES={
  heal:['🍖','Hot meal','Restore 60% health',40,()=>heal(G.p.max*.6)],
  card:['🃏','Sealed card','Pick an upgrade now',90,()=>{G.pending++}],
  gear:['🎒','Gear crate','A random piece of gear at your feet',110,()=>dropGear(G.p.x,G.p.y)],
  talent:['✨','Old scroll','+1 talent point for this run',100,()=>{G.tempPoints++}],
  ult:['🔋','War horn','Ultimate fully charged',60,()=>{G.ult=100}],
  reroll:['🎲','Loaded dice','+2 rerolls and +1 banish',50,()=>{G.rerolls+=2;G.banishes++}]
};
function shop(){
  screen='shop';G.shopOpen=0;openedAt=performance.now();
  if(!G.stock)G.stock=Object.keys(WARES).sort(()=>Math.random()-.5).slice(0,4);
  drawShop();
}
function drawShop(){
  show(`<h2>The Merchant</h2><p class="sub">${Math.floor(G.gold)} gold</p><div class="cards">${G.stock.map(k=>{const [i,n,d,c]=WARES[k];return `<button class="card" data-a="ware" data-v="${k}" style="--c:#ffd76a" ${G.gold<c?'disabled':''}><span class="ico">${i}</span><span><small>${c} gold</small><b>${n}</b><span>${d}</span></span></button>`}).join('')}</div><button class="big" data-a="resume">Leave</button>`);
}

/* ---- level-up cards with a lock ---- */
function drawLevel(){
  show(`<h2>${G.fromChest?'Treasure!':'Level '+G.level}</h2><p class="sub">${banishMode?'Pick a card to banish for this run':'Choose one · 🔒 keeps a card for next time'}</p>
  <div class="cards">${cards.map((c,i)=>`<div class="cardwrap"><button class="card ${c.ascended?'asc':''}" data-a="card" data-v="${i}" style="--c:${c.rar?c.rar[2]:c.ascended?CLASSES[G.p.cls].prestige.color:'#c9c3b5'}"><span class="ico">${c.icon}</span><span><small>${c.kind}${c.rar&&c.rar[1]>1?' · '+c.rar[0]:''}</small><b>${c.title}</b><span>${c.desc}</span><span>${tags(c.tags)}${setHint(c.key)}</span></span></button><button class="lock ${G.locked===c.key?'on':''}" data-a="lock" data-v="${i}" aria-label="Lock this card">${G.locked===c.key?'🔒':'🔓'}</button></div>`).join('')}</div>
  <div class="row"><button data-a="reroll">Reroll (${G.rerolls})</button><button data-a="banish" class="${banishMode?'on':''}">Banish (${G.banishes})</button><button data-a="skip">Skip (+heal)</button></div>`);
}
const setHint=key=>{if(!key.startsWith('r:'))return '';const id=key.slice(2),k=Object.keys(SETS).find(s=>SETS[s][1].includes(id));return k?` <i class="tag" style="--c:#ffd76a">${SETS[k][0]} set</i>`:''};

/* ---- camp menu additions ---- */
function extraHub(){
  const chips=(a,list)=>`<div class="chips">${list.map(([v,label,on])=>`<button class="${on?'on':''}" data-a="${a}" data-v="${v}">${label}</button>`).join('')}</div>`;
  const opts=secondOptions(sel),two=mastered().length>=2;
  const inner=`${opts.length?`<p class="sub">Second starting skill</p>${chips('second',[['',CLASSES[sel].also?'Usual':'None',!secondPick(sel)],...opts.map(k=>[k,ABILITIES[k].icon+' '+ABILITIES[k].name,secondPick(sel)===k])])}`:''}
  <p class="sub">Legacy perk ${two?'':'(reach class level 10 with two classes)'}</p>${two?chips('legacy',[['','None',!legacyFor(sel)],...mastered().filter(k=>k!==sel).map(k=>[k,`${LEGACY[k][0]} <small>${CLASSES[k].name}</small>`,legacyFor(sel)===k])]):''}
  <p class="sub">Mode</p>${chips('mode',[['story','Story',!SAVE.mode||SAVE.mode==='story'],['endless',`Endless${SAVE.endlessBest?' · best '+SAVE.endlessBest:''}`,SAVE.mode==='endless'],['rush','Boss Rush',SAVE.mode==='rush'],['tower',`Tower${SAVE.towerBest?' · floor '+SAVE.towerBest:''}`,SAVE.mode==='tower']])}
  <p class="sub">Modifiers, for extra rewards</p>${chips('mod',Object.entries(MODS).map(([k,m])=>[k,`${m[0]} <small>${m[1]} · +${m[2]*100}%</small>`,(SAVE.mods||{})[k]]))}
`;
  const on=[secondPick(sel)&&'2nd skill',legacyFor(sel)&&'legacy',SAVE.mode==='endless'&&'endless',SAVE.mode==='rush'&&'boss rush',SAVE.mode==='tower'&&'tower',...Object.keys(MODS).filter(k=>(SAVE.mods||{})[k]).map(k=>MODS[k][0])].filter(Boolean);
  const r=savedRun();
  return `<details class="opts" ${optsOpen?'open':''} ontoggle="optsOpen=this.open"><summary>Run options${on.length?' · '+on.join(', '):''}</summary>${inner}</details>${r?`<button class="big" data-a="continue">Resume run · ${CLASSES[r.p.cls].name}, level ${r.level}, ${fmt(r.t)}</button>`:''}`;
}
var optsOpen=false;
function weeklyButton(){const w=weekly();return `<button class="daily" data-a="weekly"><b>Weekly challenge: ${w.twists.map(t=>TWISTS[t].name).join(' + ')}</b><small>${CLASSES[w.cls].name} · ${MAPS[w.map].name}${weeklyBest()?' · Best '+weeklyBest():''}</small></button>`}

/* ---- talent loadouts ---- */
function loadoutBar(cls){
  const L=((SAVE.loadouts||{})[cls])||[];
  return `<p class="sub">Loadouts</p>${[0,1,2].map(i=>`<div class="row"><button data-a="loSave" data-v="${i}">Save to ${i+1}</button><button data-a="loLoad" data-v="${i}" ${L[i]?'':'disabled'}>Load ${i+1}${L[i]?' · '+Object.values(L[i]).reduce((s,x)=>s+x,0)+' pts':''}</button></div>`).join('')}`;
}
function loadLoadout(cls,i){
  const m=meta(cls),set=((SAVE.loadouts||{})[cls]||[])[i];if(!set)return;
  const total=m.points+Object.values(m.talents).reduce((s,x)=>s+x,0),need=Object.values(set).reduce((s,x)=>s+x,0);
  if(need>total)return;m.talents={...set};m.points=total-need;persist();
}

/* ---- resume a run ---- */
const RUN_KEY='duskmarch_run';
const SKIP={shots:1,foe:1,zones:1,fx:1,texts:1,minions:1,keys:1,S:1,syn:1,cur:1,banner:1};
function saveRun(){
  if(!G||G.over||G.banked)return;
  try{localStorage.setItem(RUN_KEY,JSON.stringify(G,(k,v)=>SKIP[k]?undefined:v instanceof Set?undefined:v))}catch(e){}
}
function clearRun(){try{localStorage.removeItem(RUN_KEY)}catch(e){}}
function savedRun(){
  try{const r=JSON.parse(localStorage.getItem(RUN_KEY));return r&&r.p&&CLASSES[r.p.cls]&&MAPS[r.map]?r:null}catch(e){return null}
}
function loadRun(){
  const r=savedRun();if(!r)return false;
  sel=r.p.cls;newRun(sel);Object.assign(G,r,{shots:[],foe:[],zones:[],fx:[],texts:[],minions:[],keys:[],cur:null,banner:null,shopOpen:0});
  setPrestige(sel,r.heroPath||0);recalc();
  G.p.inv=2;return true;
}
addEventListener('pagehide',saveRun);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveRun()});

/* ---- controls and HUD ---- */
menu.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v,guard=performance.now()-openedAt<350;
  const keep=fn=>{const y=menu.scrollTop;fn();persist();hub();menu.scrollTop=y};
  if(a==='second')keep(()=>{(SAVE.second=SAVE.second||{})[sel]=v});
  else if(a==='legacy')keep(()=>{SAVE.legacy=v});
  else if(a==='mode')keep(()=>{SAVE.mode=v});
  else if(a==='mod')keep(()=>{(SAVE.mods=SAVE.mods||{})[v]=!SAVE.mods[v]});
  else if(a==='weekly'){const w=weekly();sel=w.cls;newRun(sel);G.mods=[];G.endless=false;setupDaily(w);startScreen()}
  else if(a==='continue'){if(loadRun()){startScreen();pause()}}
  else if(a==='storyOk'){if(!guard)resume()}
  else if(a==='ware'){if(guard)return;const w=WARES[v];if(G.gold>=w[3]){G.gold-=w[3];w[4]();G.stock=G.stock.filter(k=>k!==v);drawShop()}}
  else if(a==='lock'){const c=cards[v];G.locked=G.locked===c.key?null:c.key;drawLevel()}
  else if(a==='loSave'){const L=(SAVE.loadouts=SAVE.loadouts||{});(L[sel]=L[sel]||[])[v]={...meta(sel).talents};persist();talents(false)}
  else if(a==='loLoad'){loadLoadout(sel,+v);talents(false)}
},false);
/* a locked card is spent once picked (runs before the card's own handler) */
menu.addEventListener('click',ev=>{const b=ev.target.closest('[data-a=card]');if(b&&G&&!banishMode&&performance.now()-openedAt>=350&&cards[b.dataset.v]&&cards[b.dataset.v].key===G.locked)G.locked=null},true);
function startScreen(){resize();hud.hidden=false;resume();hudUpdate()}
const _setupDaily=setupDaily;
setupDaily=function(d){G.mods=[];G.endless=false;_setupDaily(d)};
const _dash=dash;
dash=function(x,y){return hasMod('nododge')?false:_dash(x,y)};

$('ult').addEventListener('pointerdown',e=>{e.preventDefault();if(screen==='run')ultimate()&&hudUpdate()});
$('acts').addEventListener('pointerdown',e=>{e.preventDefault();const b=e.target.closest('button');if(b&&screen==='run'&&spend(b.dataset.s))hudUpdate()});
addEventListener('keydown',e=>{if(screen!=='run')return;if(e.code==='KeyQ'||e.code==='KeyE')ultimate();if(e.code==='KeyZ')spend('fire');if(e.code==='KeyX')spend('heal')});
const _hudUpdate=hudUpdate;
let actsHtml='';
hudUpdate=function(){
  _hudUpdate();
  const P=G.p,u=$('ult'),q=G.quest;
  u.textContent=ULTS[P.cls][1];u.style.setProperty('--p',G.ult+'%');u.classList.toggle('ready',G.ult>=100);u.classList.toggle('left',!!SAVE.dashLeft);
  $('dash').hidden=hasMod('nododge');
  $('kills').textContent+=` · 🪙 ${Math.floor(G.gold)}`;
  const html=P.cls==='warlock'?`<span class="pips">${'🟢'.repeat(G.soul)}${'⚫'.repeat(6-G.soul)}</span>${SOUL.map(s=>`<button data-s="${s[0]}" ${G.soul<s[1]?'disabled':''}>${s[2]} (${s[1]})</button>`).join('')}`:P.cls==='rogue'?`<span class="pips">${'🔶'.repeat(Math.min(8,G.cp))}${'▫️'.repeat(Math.max(0,8-G.cp))}</span>`:'';
  if(html!==actsHtml)$('acts').innerHTML=actsHtml=html;
  $('acts').classList.toggle('right',!!SAVE.dashLeft);
  const boss=G.enemies.find(e=>e.boss),w=boss&&WEAK[boss.name];if(w)$('bossname').textContent=boss.name+' · weak: '+w[0];
  $('quest').textContent=q?`📜 ${QUESTS[q.type].text(q)} · ${Math.ceil(q.t)}s`:'';
};
const _render=render;
render=function(){
  _render();
  const q=G.quest;if(!q||q.type!=='reach')return;
  const c=$('game').getContext('2d'),w=c.canvas.width/DPR,h=c.canvas.height/DPR,dx=q.x-G.p.x,dy=q.y-G.p.y,d=Math.hypot(dx,dy);
  c.save();c.setTransform(DPR,0,0,DPR,0,0);const m=Math.min(1,(Math.min(w,h)*.4)/(d*ZOOM||1)),x=w/2+dx*ZOOM*m,y=h/2+dy*ZOOM*m,p=14+Math.sin(G.t*6)*4;
  c.strokeStyle='#ffd76a';c.lineWidth=4;c.beginPath();c.arc(x,y,p,0,TAU);c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(x,y,4,0,TAU);c.fill();c.restore();
};
