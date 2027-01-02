'use strict';
/* ===== Living world, nemesis, bargains, hero powers, runes, Boss Rush, Tower, masteries, history ===== */
const heroKey=()=>G.p.cls+(G.p.hero?G.heroPath||0:'');
const dealt=mul=>(30+G.level*8)*mul;

const _newRun3=newRun;
newRun=function(cls){
  _newRun3(cls);
  const m=SAVE.mode==='rush'||SAVE.mode==='tower'?SAVE.mode:null;
  Object.assign(G,{mode3:m,night:0,dayT:80,props:[],propT:8,visit:null,visitT:55,say:null,sayCd:0,lowSaid:0,streak:0,
    tagDmg:{},nemDone:0,bargainQ:0,bargainT:70,runes:{},runeQ:[],pcd:0,pz:[],spirits:[],charges:3,chargeT:0,traps:[],rew:[],rewT:0,rewound:0,powers:0,
    floor:0,floorT:0,rule:null,rushT:3,rushI:0});
  if(m==='rush'){G.pending+=8;G.visitT=1e9}
};
const _setupDaily3=setupDaily;
setupDaily=function(d){_setupDaily3(d);if(G.mode3==='rush'){G.pending-=8;G.visitT=55}G.mode3=null};

/* ---- voices ---- */
const LINES={
  start:{warrior:'Come and try me.',mage:'Let us be quick about this.',warlock:'So many souls.',paladin:'Dawn holds.',hunter:'Quiet now.',rogue:'Nobody saw me.',priest:'I have seen this end.',shaman:'The sky is listening.',druid:'The wild wakes.'},
  boss:['That one is mine.','Big. Good.','I have felled worse.','Stand your ground.'],
  low:['Not like this.','I can still stand.','Too close.','Breathe.'],
  streak:['They keep coming!','Is that all?','The march thins.','More!'],
  nem:['You again.','I remember you.','This ends now.'],
  night:['Night falls.','Stay in the light.']
};
const TAUNTS=['Kneel.','Your march ends here.','I have eaten heroes.','The dusk is mine.','Run, little light.','You are late to die.'];
function say(s,force){if(!G||!G.say&&G.sayCd>G.t&&!force)return;G.say={s,t:2.4};G.sayCd=G.t+9}

/* ---- night, breakables, visitors ---- */
const PROPS={barrel:['#ff8a3a','🛢️'],ice:['#9fe4ff','🧊'],fire:['#ffb020','🔥']};
const VISITORS={
  goblin:'A treasure goblin! Catch it',
  traveler:'A wounded traveler needs help',
  knight:'A cursed knight offers a duel'
};
function explode(x,y){
  ring(x,y,120,'#ff8a3a');G.shake=.5;snd('boss');
  G.cur='world';for(const e of near(x,y,120))hit(e,dealt(3)+G.t*.5,['Fire','Area'],{knock:80});G.cur=null;
  if(Math.hypot(G.p.x-x,G.p.y-y)<75)G.hitFrom={x,y},hurt(18+G.t/20,null,'an exploding barrel');
}
function world(dt){
  const P=G.p;
  if((G.dayT-=dt)<=0){G.night=!G.night;G.dayT=G.night?45:80;G.banner={s:G.night?'Night falls. Foes are faster and worth more':'Dawn breaks',t:2.5};if(G.night)say(pick(LINES.night))}
  if((G.propT-=dt)<=0){G.propT=13;if(G.props.length<5){const a=rand(0,TAU),d=rand(150,320);G.props.push({type:pick(Object.keys(PROPS)),x:P.x+Math.cos(a)*d,y:P.y+Math.sin(a)*d,lit:0,t:0})}}
  for(const o of G.props){
    const d=Math.hypot(P.x-o.x,P.y-o.y);
    if(!o.lit&&d<30){
      if(o.type==='barrel'){o.lit=1;o.t=1.1;text(o.x,o.y-30,'RUN!','#ff8a3a',1)}
      else if(o.type==='ice'){o.gone=1;ring(o.x,o.y,140,'#9fe4ff');snd('shift');G.cur='world';for(const e of near(o.x,o.y,140))hit(e,dealt(1),['Frost'],{freeze:3});G.cur=null}
      else{o.lit=1;o.t=8;o.tick=0;snd('event')}
    }
    if(o.lit){o.t-=dt;
      if(o.type==='fire'&&(o.tick-=dt)<=0){o.tick=.5;G.cur='world';for(const e of near(o.x,o.y,90))hit(e,dealt(.6),['Fire','Area']);G.cur=null}
      if(o.t<=0){o.gone=1;if(o.type==='barrel')explode(o.x,o.y)}}
    if(d>900)o.gone=1;
  }
  G.props=G.props.filter(o=>!o.gone);
  visitors(dt);
}
function visitors(dt){
  const P=G.p;
  if(!G.visit&&(G.visitT-=dt)<=0){
    G.visitT=100;const type=pick(Object.keys(VISITORS)),a=rand(0,TAU);G.banner={s:VISITORS[type],t:3};snd('event');
    if(type==='goblin'){spawnEnemy('imp',true);const e=G.enemies[G.enemies.length-1];Object.assign(e,{affix:null,flee:1,hoarder:1,goblin:1,spd:150,color:'#ffd76a'});e.x=P.x+Math.cos(a)*220;e.y=P.y+Math.sin(a)*220;e.hp=e.max=e.max*.7;G.visit={type,t:20,x:e.x,y:e.y}}
    else G.visit={type,t:35,hold:0,x:P.x+Math.cos(a)*230,y:P.y+Math.sin(a)*230};
    return;
  }
  const v=G.visit;if(!v)return;
  if((v.t-=dt)<=0){G.visit=null;return}
  if(v.type==='goblin'){const g=G.enemies.find(e=>e.goblin&&!e.dead);if(!g){G.visit=null;return}v.x=g.x;v.y=g.y;return}
  if(Math.hypot(P.x-v.x,P.y-v.y)>55){v.hold=0;return}
  if((v.hold+=dt)<(v.type==='traveler'?2.5:1))return;
  G.visit=null;snd('level');
  if(v.type==='traveler'){
    const gift=pick(['gold','heal','rune','chest']);
    if(gift==='gold')G.gold+=150;else if(gift==='heal'){add(G.boons,{hpPct:.08});recalc();heal(P.max)}else if(gift==='rune')offerRune();else G.chest=(G.chest||0)+1;
    G.banner={s:'The traveler repays you: '+{gold:'150 gold',heal:'vigor',rune:'a rune',chest:'a chest'}[gift],t:3};
  }else{
    startDuel(v);const e=G.enemies[G.enemies.length-1];e.hp=e.max=e.max*1.8;e.dmg*=1.2;e.r*=1.2;G.banner={s:'The duel begins',t:2.5};
  }
}

/* ---- adaptive bosses ---- */
const _spawnBoss3=spawnBoss;
spawnBoss=function(B){
  _spawnBoss3(B);const e=G.enemies[G.enemies.length-1],top=Object.entries(G.tagDmg).sort((a,b)=>b[1]-a[1])[0];
  if(top&&G.bossDown>0){e.ward=top[0];G.banner={s:B.name+' has adapted: warded against '+top[0],t:3.5}}
  e.tauntT=3;say(pick(LINES.boss),1);
};

/* ---- runes: they change what a skill does ---- */
const RUNES={
  leech:['🩸','Hungering Rune','Hits from this skill heal you'],
  chain:['⛓️','Linking Rune','Hits jump to a second foe'],
  gravity:['🌀','Gravity Rune','Hits drag nearby foes together'],
  frost:['❄️','Stilling Rune','Hits may freeze'],
  echo:['🔁','Echo Rune','Hits may land a second time'],
  burst:['💥','Volatile Rune','Kills by this skill explode']
};
function offerRune(){const free=Object.keys(RUNES);G.runeQ.push([...free].sort(()=>Math.random()-.5).slice(0,3))}
let runeDepth=0;
const _hit3=hit;
hit=function(e,base,tags,o){
  if(e.dead)return;
  o=o||{};const src=G.cur,dot=o.dot;
  if(e.ward&&tags[0]===e.ward)base*=.65;
  const before=e.hp;
  _hit3(e,base,tags,o);
  if(!dot)G.tagDmg[tags[0]]=(G.tagDmg[tags[0]]||0)+Math.max(0,before-Math.max(0,e.hp));
  const r=G.runes[src];if(!r||dot||runeDepth)return;
  runeDepth=1;
  if(r==='leech'&&(G.leechT||0)<G.t){G.leechT=G.t+.25;heal(2)}
  else if(r==='chain'){const v=near(e.x,e.y,130,4).find(q=>q!==e&&!q.dead);if(v){G.fx.push({type:'bolt',pts:[[e.x,e.y],[v.x,v.y]],c:'#d0b0ff',t:.15,max:.15});hit(v,base*.5,tags)}}
  else if(r==='gravity'){for(const v of near(e.x,e.y,90,8))if(v!==e&&!v.boss){v.x+=(e.x-v.x)*.3;v.y+=(e.y-v.y)*.3}}
  else if(r==='frost'&&!e.boss&&Math.random()<.12)e.freeze=Math.max(e.freeze||0,1.2);
  else if(r==='echo'&&Math.random()<.2&&!e.dead)hit(e,base*.8,tags);
  else if(r==='burst'&&before>0&&e.hp<=0){ring(e.x,e.y,70,'#ff9a4a');for(const v of near(e.x,e.y,70,8))if(v!==e)hit(v,base*.6,['Area'])}
  runeDepth=0;
};
function runeScreen(){
  screen='rune';openedAt=performance.now();
  const ids=G.runeQ[0],skills=Object.keys(G.abil);
  if(G.runePick){const [i,n,d]=RUNES[G.runePick];
    show(`<h2>${i} ${n}</h2><p class="sub">${d}. Which skill takes it?</p><div class="cards">${skills.map(k=>`<button class="card" data-a="x3sock" data-v="${k}"><span class="ico">${ABILITIES[k].icon}</span><span><b>${ABILITIES[k].name}</b><span>${G.runes[k]?'Replaces '+RUNES[G.runes[k]][1]:'Empty socket'}</span></span></button>`).join('')}</div><button data-a="x3skip">Discard</button>`);return}
  show(`<h2>A rune</h2><p class="sub">Socket one into a skill.</p><div class="cards">${ids.map(k=>`<button class="card" data-a="x3rune" data-v="${k}" style="--c:#d0a0ff"><span class="ico">${RUNES[k][0]}</span><span><b>${RUNES[k][1]}</b><span>${RUNES[k][2]}</span></span></button>`).join('')}</div><button data-a="x3skip">Leave it</button>`);
}

/* ---- risk bargains: power now, a curse for the rest of the run ---- */
const BARGAINS=[
  ['🗡️','Blood edge','+30% damage','-20% max health',{dmg:.3,hpPct:-.2}],
  ['⏱️','Borrowed time','+25% haste','Foes gain 25% health',{haste:.25,foeHp:.25}],
  ['🏹','Splintered aim','+2 projectiles','-12% move speed',{proj:2,speed:-.12}],
  ['👁️','Cruel sight','+20% crit, +50% crit damage','Healing is 40% weaker',{crit:.2,critDmg:.5,healing:-.4}],
  ['📜','Forbidden study','+40% experience','-10 armor',{xp:.4,armor:-10}],
  ['🌑','Hollow heart','+4% life leech, +20% area','No regeneration, -15% health',{leech:.04,area:.2,regen:-6,hpPct:-.15}]
];
function bargainScreen(){
  screen='bargain';openedAt=performance.now();
  G.offer=G.offer||[...BARGAINS.keys()].sort(()=>Math.random()-.5).slice(0,2);
  show(`<h2>A dark bargain</h2><p class="sub">Power now. The price lasts all run.</p><div class="cards">${G.offer.map(i=>{const [ic,n,good,bad]=BARGAINS[i];return `<button class="card" data-a="x3deal" data-v="${i}" style="--c:#c0485a"><span class="ico">${ic}</span><span><b>${n}</b><span style="color:#8dff9a">${good}</span><span style="color:#ff8a7a">${bad}</span></span></button>`}).join('')}</div><button data-a="x3no">Refuse</button>`);
}
function takeBargain(i){add(G.boons,BARGAINS[i][4]);recalc();G.p.hp=Math.min(G.p.hp,G.p.max);G.bargainQ=0;G.offer=null}
const _pending3=pendingScreen;
pendingScreen=function(){
  if(_pending3())return true;
  if(G.runeQ.length){runeScreen();return true}
  if(G.bargainQ){bargainScreen();return true}
  return false;
};
const _auto3=autoChoose;
autoChoose=function(){
  _auto3();
  while(G.runeQ.length){const r=G.runeQ.shift();G.runes[pick(Object.keys(G.abil))]=r[0]}
  if(G.bargainQ){if(Math.random()<.5)takeBargain(pick([...BARGAINS.keys()]));G.bargainQ=0;G.offer=null}
};

/* ---- nemesis ---- */
const NEM_NAMES=['Grask','Vexa','Morrow','Skarn','Ilse','Drogan','Nyx','Harrow'],NEM_TITLES=['the Unforgiven','Hero-Eater','the Patient','of the Red Hand','the Twice-Risen'];
function spawnNemesis(){
  const N=SAVE.nemesis;G.nemDone=1;
  spawnEnemy(ENEMIES[N.key]?N.key:'brute',true);const e=G.enemies[G.enemies.length-1];
  Object.assign(e,{nem:1,label:N.name,affix:null});e.hp=e.max=e.max*(1.5+N.level);e.dmg*=1+.15*N.level;e.r*=1.25;e.spd*=1.1;
  G.banner={s:`Your nemesis returns: ${N.name} (rank ${N.level})`,t:4};snd('boss');say(pick(LINES.nem),1);
}
const _hurt3=hurt;
hurt=function(v,src,by){
  const was=G.over,before=G.p.hp;
  _hurt3(v,src,by);
  const P=G.p;
  if(G.over&&!was){
    if(P.hero&&P.cls==='mage'&&G.heroPath===3&&!G.rewound&&G.rew.length){
      const s=G.rew[0];G.rewound=1;G.over=false;P.x=s[0];P.y=s[1];P.hp=Math.max(s[2],P.max*.5);P.inv=2.5;G.foe=[];ring(P.x,P.y,220,'#6fffe8');G.banner={s:'Time rewinds',t:2.5};return}
    G.killer=src?{key:src.key,nem:src.nem}:{key:null};
  }else if(P.hp<before&&P.hp<P.max*.3&&(G.lowSaid||0)<G.t){G.lowSaid=G.t+25;say(pick(LINES.low),1)}
};

const _kill3=kill;
kill=function(e){
  if(e.dead)return;
  _kill3(e);
  G.streak++;if(G.streak%150===0)say(pick(LINES.streak));
  if(e.boss&&G.mode3)G.routeQ=0;
  if(e.nem){const N=SAVE.nemesis,lv=N?N.level:1;SAVE.nemesis=null;SAVE.embers+=100*lv;persist();G.chest=(G.chest||0)+1;dropGear(e.x,e.y);offerRune();G.banner={s:`Nemesis slain: +${100*lv} embers and a rune`,t:3.5}}
  if(e.duel){G.chest=(G.chest||0)+1;dropGear(e.x,e.y);offerRune();G.banner={s:'Duel won',t:2.5}}
  if(e.goblin){dropGear(e.x,e.y);G.gold+=100}
  if(e.elite&&!e.nem&&!e.duel&&!e.goblin&&Math.random()<.08)offerRune();
};

/* ---- hero powers: one per hero class ---- */
const inView=()=>near(G.p.x,G.p.y,G.viewR+60);
const withCur=fn=>{G.cur='power';fn();G.cur=null};
const PX={
  nova:(r,mul,tags,o)=>withCur(()=>{ring(G.p.x,G.p.y,r,TAG_COLORS[tags[0]]||'#fff');for(const e of near(G.p.x,G.p.y,r))hit(e,dealt(mul),tags,o)}),
  strike:(n,r,mul,tags,o,delay=.18)=>{const es=nearest(G.p.x,G.p.y,460,40);for(let i=0;i<n;i++){const t=es.length?es[i*3%es.length]:null;G.pz.push({x:t?t.x:G.p.x+rand(-200,200),y:t?t.y:G.p.y+rand(-250,250),r,mul,tags,o,t:.25+i*delay,once:1,c:TAG_COLORS[tags[0]]||'#fff'})}},
  field:(r,mul,tags,time,o,follow)=>G.pz.push({x:G.p.x,y:G.p.y,r,mul,tags,o,t:0,life:time,follow,c:TAG_COLORS[tags[0]]||'#fff'}),
  spirits:(n,mul,time,tags,c)=>{for(let i=0;i<n;i++)G.spirits.push({x:G.p.x+rand(-40,40),y:G.p.y+rand(-40,40),mul,tags,c,t:time,cd:rand(0,.4)})},
  heal:f=>heal(G.p.max*f),
  ward:f=>{G.barrier=Math.max(G.barrier,G.p.max*f)},
  safe:s=>{G.p.inv=Math.max(G.p.inv,s)},
  freeze:s=>{for(const e of inView())if(!e.boss)e.freeze=Math.max(e.freeze||0,s)},
  pull:r=>{for(const e of near(G.p.x,G.p.y,r))if(!e.boss){e.x+=(G.p.x-e.x)*.7;e.y+=(G.p.y-e.y)*.7}},
  push:r=>{for(const e of near(G.p.x,G.p.y,r))if(!e.boss){const dx=e.x-G.p.x,dy=e.y-G.p.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*150;e.y+=dy/d*150}},
  charge:(len,mul,tags,o)=>withCur(()=>{const P=G.p,D=G.dash,dx=D.x||P.face,dy=D.y||0,seen=new Set;for(let s=0;s<=len;s+=40)for(const e of near(P.x+dx*s,P.y+dy*s,55))if(!seen.has(e)){seen.add(e);hit(e,dealt(mul),tags,o)}G.fx.push({type:'bolt',pts:[[P.x,P.y],[P.x+dx*len,P.y+dy*len]],c:'#fff',t:.2,max:.2});P.x+=dx*len;P.y+=dy*len;P.inv=Math.max(P.inv,.6)}),
  execute:th=>{for(const e of inView())if(!e.boss&&e.hp<e.max*th){e.hp=0;text(e.x,e.y-20,'EXECUTE','#ff5252',1);kill(e)}},
  curse:(mul,time,kind,tags)=>withCur(()=>{for(const e of inView())curse(e,{kind,dps:dealt(mul),tags,time})}),
  buff:(t,s)=>buff(t,s)
};
const PW=(name,icon,cd,desc,fn)=>({name,icon,cd,desc,fn});
const POWERS={
  warrior:[
    PW('Wind Step','🌬️',10,'Dash through foes, cutting them open',()=>PX.charge(260,3,['Physical'],{bleed:dealt(.5)})),
    PW('War Banner','🚩',30,'Rally: more damage and armor, and a barrier',()=>{PX.buff(10,{dmg:.35,armor:12});PX.ward(.25)}),
    PW('Earthshaker','⛰️',22,'Drag foes in and stun them',()=>{PX.pull(320);PX.freeze(2);PX.nova(240,3,['Physical','Area'])}),
    PW('World Breaking','🌋',35,'The ground erupts all around you',()=>{PX.strike(14,110,5,['Fire','Physical'],null,.08);PX.safe(2)})],
  mage:[
    PW('Arcane Barrage','✨',16,'A rain of arcane missiles',()=>PX.strike(12,60,2.2,['Arcane'],null,.1)),
    PW('Glacial Tomb','🧊',30,'Freeze everything and shield yourself',()=>{PX.freeze(4);PX.nova(320,2,['Frost','Area']);PX.ward(.4)}),
    PW('Living Flame','🔥',24,'A firestorm follows you',()=>PX.field(150,.7,['Fire','Area'],7,{burn:dealt(.3)},1)),
    PW('Time Stop','⏳',40,'Foes stop. You do not. Once per run, death rewinds',()=>{PX.freeze(5);PX.buff(5,{haste:.6})})],
  warlock:[
    PW('Soul Harvest','💀',20,'Finish off the weak and drink deep',()=>{PX.execute(.4);PX.heal(.2);PX.nova(250,2,['Shadow'])}),
    PW('Command Demons','👹',26,'Call a pack of demons to hunt',()=>PX.spirits(5,1.4,10,['Fire','Summon'],'#ff6a3a')),
    PW('Mass Hex','🪬',22,'Curse every foe in sight',()=>PX.curse(1.1,8,'blight',['Shadow','DoT'])),
    PW('Open the Void','🕳️',34,'A rift drags foes in and devours them',()=>{PX.pull(420);PX.field(190,1.8,['Shadow','Area'],5)})],
  paladin:[
    PW('Lay on Hands','🙌',32,'Heal most of your wounds',()=>{PX.heal(.6);PX.nova(220,2,['Holy'])}),
    PW('Righteous Charge','🐎',14,'Charge through the enemy line',()=>{PX.charge(300,3.5,['Holy'],{knock:90});PX.ward(.2)}),
    PW('Hold the Line','🛡️',28,'Push foes away and become untouchable',()=>{PX.push(220);PX.safe(3);PX.ward(.5)}),
    PW('Judgment Day','☀️',38,'Pillars of light strike the field',()=>{PX.strike(16,90,4.5,['Holy'],null,.07);PX.heal(.3)})],
  hunter:[
    PW('Call the Pack','🐺',24,'Wolves run with you',()=>PX.spirits(4,1.3,12,['Physical','Summon'],'#b48a52')),
    PW('Deadeye','🎯',22,'Perfect aim for a few seconds',()=>PX.buff(7,{crit:.5,critDmg:1,haste:.2})),
    PW('Set Trap','🪤',.6,'Place a trap at your feet. Holds 3 charges',()=>{G.charges--;G.traps.push({x:G.p.x,y:G.p.y,arm:.5,t:30})}),
    PW('Starfall','🌠',34,'The sky comes down',()=>PX.strike(22,80,3,['Arcane','Physical'],null,.07))],
  rogue:[
    PW('Vanish','🌫️',20,'Untouchable and quick',()=>{PX.safe(3.5);PX.buff(5,{speed:.35,crit:.3})}),
    PW('Riposte','🤺',14,'Lunge, then parry everything briefly',()=>{PX.charge(220,3,['Physical']);PX.safe(1.6);PX.nova(110,3,['Physical'])}),
    PW('Plague Cloud','☣️',24,'A poison cloud trails you',()=>PX.field(140,.5,['Poison','Area'],9,{poison:dealt(.5)},1)),
    PW('Death Walk','⚰️',26,'Step through the veil, slaying the weak',()=>{PX.charge(340,5,['Shadow']);PX.execute(.35);PX.safe(2)})],
  priest:[
    PW('Foresight','🔮',26,'See it coming: a barrier and haste',()=>{PX.ward(.5);PX.buff(8,{haste:.3})}),
    PW('Dread Scream','😱',22,'Terror hurls foes back and rots them',()=>{PX.push(260);PX.curse(.8,6,'blight',['Shadow','DoT'])}),
    PW('Purge','⚖️',24,'Burn the unworthy',()=>{PX.execute(.3);PX.nova(300,2.5,['Holy','Fire'],{burn:dealt(.5)})}),
    PW('Ascendance','👼',40,'Untouchable, healing and radiant',()=>{PX.safe(5);PX.heal(.4);PX.field(200,1.2,['Holy','Area'],5,null,1)})],
  shaman:[
    PW('Thunderhead','⛈️',20,'Call lightning on the pack',()=>PX.strike(10,75,3,['Storm'],null,.12)),
    PW('Tidal Wave','🌊',26,'Wash foes away and mend yourself',()=>{PX.push(280);PX.nova(280,2,['Nature','Area']);PX.heal(.35)}),
    PW('Ancestors','👻',28,'Spirits of the old join the fight',()=>PX.spirits(6,1.1,11,['Storm','Summon'],'#b8a0ff')),
    PW('Eye of the Storm','🌀',36,'The storm moves with you',()=>{PX.field(220,1.3,['Storm','Area'],8,null,1);PX.buff(8,{speed:.25})})],
  druid:[
    PW('Rejuvenate','🌿',28,'Bloom: heal and gain regeneration',()=>{PX.heal(.35);PX.buff(12,{regen:8})}),
    PW('Primal Roar','🦁',24,'Stun foes and hit harder',()=>{PX.freeze(2.5);PX.buff(8,{dmg:.4,formDmg:.3})}),
    PW('Moonfall','🌙',30,'Moonlight hammers the field',()=>PX.strike(14,85,3.2,['Arcane','Nature'],null,.09)),
    PW('Wrath of Roots','🌳',36,'Roots seize and crush everything near',()=>{PX.pull(300);PX.freeze(3);PX.field(230,1.4,['Nature','Area'],6);PX.ward(.4)})]
};
const heroPower=()=>G&&G.p.hero?POWERS[G.p.cls][G.heroPath||0]:null;
function usePower(){
  const H=heroPower();if(!H||G.over||screen!=='run')return false;
  const trap=G.p.cls==='hunter'&&G.heroPath===2;
  if(G.pcd>0||trap&&G.charges<1)return false;
  G.pcd=H.cd;G.powers++;snd('shift');text(G.p.x,G.p.y-48,H.name.toUpperCase(),'#ffd76a',1);H.fn();return true;
}
function powers(dt){
  const P=G.p;G.pcd=Math.max(0,G.pcd-dt);
  if(G.charges<3&&(G.chargeT+=dt)>=6){G.chargeT=0;G.charges++}
  for(const z of G.pz){
    if(z.follow){z.x=P.x;z.y=P.y}
    z.t-=dt;
    if(z.t<=0){withCur(()=>{for(const e of near(z.x,z.y,z.r))hit(e,dealt(z.mul),z.tags,z.o)});if(z.once){z.gone=1;ring(z.x,z.y,z.r,z.c)}else z.t=.5}
    if(!z.once&&(z.life-=dt)<=0)z.gone=1;
  }
  G.pz=G.pz.filter(z=>!z.gone);
  for(const s of G.spirits){
    s.t-=dt;s.cd-=dt;const f=nearest(s.x,s.y,420,1)[0],goal=f?[f.x,f.y]:[P.x,P.y],dx=goal[0]-s.x,dy=goal[1]-s.y,d=Math.hypot(dx,dy)||1;
    if(d>20){s.x+=dx/d*260*dt;s.y+=dy/d*260*dt}
    else if(f&&s.cd<=0){s.cd=.45;withCur(()=>hit(f,dealt(s.mul),s.tags))}
  }
  G.spirits=G.spirits.filter(s=>s.t>0);
  for(const t of G.traps){t.arm-=dt;t.t-=dt;if(t.arm<=0&&near(t.x,t.y,28,1).length){t.t=0;ring(t.x,t.y,110,'#ff8a3a');snd('crit');withCur(()=>{for(const e of near(t.x,t.y,110))hit(e,dealt(6),['Physical','Fire','Trap'],{burn:dealt(.5)})})}}
  G.traps=G.traps.filter(t=>t.t>0);
  if(P.hero&&P.cls==='mage'&&G.heroPath===3&&(G.rewT-=dt)<=0){G.rewT=.5;G.rew.push([P.x,P.y,P.hp]);if(G.rew.length>8)G.rew.shift()}
}

/* ---- Boss Rush and the Tower ---- */
const RULES={
  swift:['Foes are fast',1],volatile:['Foes explode when they die',1],nomend:['No healing this floor',1],elites:['Elites hunt you',1],
  dark:['The floor is dark',1],swarm:['A swarm',1],glass:['You and your foes hit 40% harder',1]
};
const rushList=()=>[0,1,2].flatMap(i=>Object.values(MAPS).map(m=>m.bosses[i]));
const _heal3=heal;
heal=function(v){if(G&&G.rule==='nomend')return;_heal3(v)};
const _spawnEnemy3=spawnEnemy;
spawnEnemy=function(key,elite){
  _spawnEnemy3(key,elite);const e=G.enemies[G.enemies.length-1];
  if(G.night){e.spd*=1.2;e.xp*=1.25}
  if(G.mode3==='tower'){e.hp*=1+G.floor*.05;e.max=e.hp;if(G.rule==='swift')e.spd*=1.35;if(G.rule==='glass')e.dmg*=1.4}
};
function nextFloor(){
  G.floor++;G.floorT=40;const boss=G.floor%5===0;G.rule=boss?null:pick(Object.keys(RULES));
  SAVE.towerBest=Math.max(SAVE.towerBest||0,G.floor);persist();
  if(G.floor>1){heal(G.p.max*.25);G.pending++;if(G.floor%3===0)G.chest=(G.chest||0)+1;if(G.floor%4===0)offerRune()}
  G.banner={s:`Floor ${G.floor}: ${boss?'a guardian':RULES[G.rule][0]}`,t:3};
  if(boss){const L=rushList(),i=G.floor/5-1,B=L[i%L.length];spawnBoss({...B,hp:B.hp*(1+Math.floor(i/L.length)),final:0})}
}
const _spawner3=spawner;
spawner=function(dt){
  if(G.mode3==='rush'){
    const L=rushList();
    if(!G.enemies.some(e=>e.boss&&!e.dead)){
      if(G.rushI<L.length&&(G.rushT-=dt)<=0){const B=L[G.rushI++];spawnBoss({...B,final:G.rushI===L.length?1:0});G.rushT=7;if(G.rushI>1){heal(G.p.max*.4);G.pending+=2;G.chest=(G.chest||0)+1;if(G.rushI%3===0)offerRune()}
        G.banner={s:`Boss ${G.rushI} of ${L.length}: ${B.name}`,t:3}}
    }
    if((G.spawnT-=dt)<=0){G.spawnT=2.5;spawnEnemy(pick(['imp','bat']))}
    return;
  }
  if(G.mode3==='tower'){
    G.bossIdx=999;
    const guarding=G.floor%5===0&&G.enemies.some(e=>e.boss&&!e.dead);
    if(!guarding&&(G.floorT-=dt)<=0)nextFloor();
    if(G.rule==='elites')G.eliteT-=dt*5;
    if(G.rule==='swarm')G.spawnT-=dt;
  }
  _spawner3(dt);
};
const _nextBoss3=nextBoss;
nextBoss=function(){return G.mode3?null:_nextBoss3()};

/* ---- per frame ---- */
const _update3=update;
update=function(dt,mx,my){
  _update3(dt,mx,my);
  if(G.over)return;
  if(G.mode3!=='rush'){
    world(dt);
    if(SAVE.nemesis&&!G.nemDone&&G.t>=75&&!G.mode3)spawnNemesis();
    if((G.bargainT-=dt)<=0){G.bargainT=160;G.bargainQ=1}
  }
  powers(dt);
  if(G.t<1&&!G.said){G.said=1;say(LINES.start[G.p.cls],1)}
  if(G.say&&(G.say.t-=dt)<=0)G.say=null;
  for(const e of G.enemies){if(e.boss&&(e.tauntT-=dt)<=0){e.tauntT=13;e.taunt={s:pick(TAUNTS),t:2.5}}if(e.taunt&&(e.taunt.t-=dt)<=0)e.taunt=null}
};
/* volatile floors: the fallen burst */
const _kill4=kill;
kill=function(e){const live=!e.dead;_kill4(e);if(live&&G.rule==='volatile'&&!e.boss){ring(e.x,e.y,45,'#ff7a3a');if(Math.hypot(G.p.x-e.x,G.p.y-e.y)<40)hurt(e.dmg*.6,null,'a bursting foe')}};

/* ---- drawing ---- */
function label(s,x,y,c,size=12){cx.font=`700 ${size}px system-ui`;cx.textAlign='center';cx.lineWidth=3;cx.strokeStyle='#000c';cx.strokeText(s,x,y);cx.fillStyle=c;cx.fillText(s,x,y)}
function emoji(s,x,y,size){cx.font=`${size}px system-ui`;cx.textAlign='center';cx.fillStyle='#fff';cx.fillText(s,x,y)}
const _render3=render;
render=function(){
  _render3();
  const P=G.p;
  cx.save();cx.setTransform(DPR,0,0,DPR,0,0);cx.scale(ZOOM,ZOOM);cx.translate(W/2/ZOOM-P.x,H/2/ZOOM-P.y);cx.globalAlpha=1;
  for(const o of G.props){const [c,i]=PROPS[o.type];shadow(o.x,o.y+9,13);glow(o.x,o.y,o.lit?60:26,c,o.lit?.8:.4);emoji(i,o.x,o.y+8,26);
    if(o.lit&&o.type==='fire')circle(o.x,o.y,90,c,2,.6);if(o.lit&&o.type==='barrel')circle(o.x,o.y,120*(1-o.t/1.1),c,3,.9)}
  for(const z of G.pz)if(z.once){circle(z.x,z.y,z.r,z.c,2,.6)}else{disc(z.x,z.y,z.r,z.c,.1);circle(z.x,z.y,z.r,z.c,3,.7)}
  for(const s of G.spirits){glow(s.x,s.y,22,s.c,.8);disc(s.x,s.y,6,s.c,.95);disc(s.x,s.y,2.5,'#fff')}
  for(const t of G.traps){circle(t.x,t.y,12,'#ff8a3a',3,.9);emoji('🪤',t.x,t.y+6,18)}
  const v=G.visit;if(v&&v.type!=='goblin'){shadow(v.x,v.y+12,16);glow(v.x,v.y,60,v.type==='knight'?'#c0485a':'#8dff9a',.6);circle(v.x,v.y,55,'#fff',1.5,.5);emoji(v.type==='knight'?'⚔️':'🧎',v.x,v.y+9,30);label(v.type==='knight'?'Duel':'Help',v.x,v.y-26,'#fff')}
  for(const e of G.enemies){if(e.label)label(e.label,e.x,e.y-e.r-26,'#ff6a6a',13);if(e.ward)label('warded: '+e.ward,e.x,e.y-e.r-40,'#9fd0ff',11);if(e.taunt)label('“'+e.taunt.s+'”',e.x,e.y-e.r-56,'#ffb0a0',13)}
  if(G.say)label(G.say.s,P.x,P.y-56,'#fff',13);
  cx.restore();
  /* sky */
  cx.save();cx.setTransform(DPR,0,0,DPR,0,0);const w=W,h=H;
  const dim=(inner,col)=>{const g=cx.createRadialGradient(w/2,h/2,inner,w/2,h/2,inner*2.6);g.addColorStop(0,'#0000');g.addColorStop(1,col);cx.fillStyle=g;cx.fillRect(0,0,w,h)};
  const base=Math.min(w,h)*.3;
  if(G.night){cx.fillStyle='#0a1240';cx.globalAlpha=.18;cx.fillRect(0,0,w,h);cx.globalAlpha=1}
  if(G.rule==='dark')dim(base*.55,'#000000f0');
  cx.restore();
};

/* ---- the power button ---- */
const powerBtn=document.createElement('button');powerBtn.id='power';powerBtn.setAttribute('aria-label','Hero power');powerBtn.hidden=true;$('hud').appendChild(powerBtn);
powerBtn.addEventListener('pointerdown',e=>{e.preventDefault();usePower()});
addEventListener('keydown',e=>{if(e.code==='KeyE'&&screen==='run')usePower()});
const _hudUpdate3=hudUpdate;
hudUpdate=function(){
  _hudUpdate3();
  const H=heroPower();powerBtn.hidden=!H;if(!H)return;
  const trap=G.p.cls==='hunter'&&G.heroPath===2;
  powerBtn.innerHTML=`${H.icon}<small>${trap?G.charges+' left':G.pcd>0?Math.ceil(G.pcd)+'s':H.name}</small>`;
  powerBtn.classList.toggle('wait',trap?G.charges<1:G.pcd>0);powerBtn.classList.toggle('left',!!SAVE.dashLeft);
  if(G.floor)$('time').textContent+=` · F${G.floor}`;
};

/* ---- music swells with danger ---- */
let thump=0;
setInterval(()=>{
  if(!ac||SAVE.noMusic||SAVE.mute||screen!=='run'||!G)return;
  const low=G.p.hp<G.p.max*.35,crowd=near(G.p.x,G.p.y,200,20).length;
  if(!low&&crowd<10&&!G.night)return;
  gain=SAVE.mvol===undefined?1:SAVE.mvol;if(gain<=0)return;thump++;
  try{if(low){tone(62,.16,'sine',.1,0,.6);tone(58,.14,'sine',.07,.2,.6)}else if(crowd>=10){noise(.05,.025+Math.min(.03,crowd/600),5200);if(thump%2===0)tone(80,.12,'sine',.07,0,.5)}else if(thump%4===0)tone(880,.5,'sine',.012,0,.8)}catch(e){}
},420);

/* ---- hero masteries: three challenges per hero, then a gilded look ---- */
const goalsFor=(c,i)=>{const H=HEROES[c][i];return [['Survive 8 minutes',()=>G.t>=480],[`Deal 100k damage with ${ABILITIES[H.grant].name}`,()=>(G.dmg[H.grant]||0)>=1e5],[`Use ${POWERS[c][i].name} 12 times in a run`,()=>G.powers>=12]]};
const mastery=(c,i)=>(SAVE.mast&&SAVE.mast[c+i])||[0,0,0];
const heroMastered=(c,i)=>mastery(c,i).every(x=>x);
function checkMastery(){
  if(!G.p.hero)return;const c=G.p.cls,i=G.heroPath||0,m=mastery(c,i).slice();let got=0;
  goalsFor(c,i).forEach(([d,ok],k)=>{if(!m[k]&&ok()){m[k]=1;got=1;G.banner={s:'Mastery: '+d,t:3};snd('level')}});
  if(!got)return;(SAVE.mast=SAVE.mast||{})[c+i]=m;persist();
  if(heroMastered(c,i)){gild(c,i);G.banner={s:HEROES[c][i].name+' mastered: gilded look unlocked',t:4}}
}
function gild(c,i){
  const key=c+'+'+(i||''),out=key+'g';if(SPR[out]||!SPR[key])return;
  SPR[out]=SPR[key].map(sp=>{const o={s:new Image(),w:sp.w,h:sp.h};
    const make=()=>{const cv2=document.createElement('canvas');cv2.width=sp.s.naturalWidth;cv2.height=sp.s.naturalHeight;const x=cv2.getContext('2d');x.filter='sepia(1) saturate(2.6) brightness(1.15)';x.drawImage(sp.s,0,0);o.s.src=cv2.toDataURL()};
    sp.s.complete&&sp.s.naturalWidth?make():sp.s.addEventListener('load',make);return o});
}
const _heroSkin3=heroSkin;
heroSkin=function(c=G.p.cls,i=G.heroPath||0){const k=_heroSkin3(c,i);if(heroMastered(c,i)&&!SAVE.noGild){gild(c,i);const s=SPR[k+'g'];if(s&&s.every(o=>o.s.complete&&o.s.naturalWidth))return k+'g'}return k};
let mastT=0;
const _update4=update;
update=function(dt,mx,my){_update4(dt,mx,my);if((mastT+=dt)>=2){mastT=0;checkMastery()}};

/* ---- run history ---- */
const _endRun3=endRun;
endRun=function(){
  if(G.banked)return G.banked;
  checkMastery();
  const P=G.p,died=!G.won&&P.hp<=0;
  if(died&&!G.mode3){
    const k=G.killer||{},N=SAVE.nemesis;
    if(k.nem&&N)N.level++;
    else if(!N)SAVE.nemesis={key:ENEMIES[k.key]?k.key:'brute',name:pick(NEM_NAMES)+' '+pick(NEM_TITLES),level:1};
  }
  const top=Object.entries(G.dmg).sort((a,b)=>b[1]-a[1])[0];
  SAVE.hist=[{cls:P.cls,hero:P.hero?HEROES[P.cls][G.heroPath||0].name:'',t:Math.floor(G.t),lv:G.level,kills:G.kills,boss:G.bossDown,won:!!G.won,diff:G.diff,mode:G.mode3||(G.endless?'endless':'story'),floor:G.floor,
    top:top?top[0]:'',by:died?G.lastHit:''},...(SAVE.hist||[])].slice(0,25);
  return _endRun3();
};
function historyScreen(){
  screen='history';const src=k=>ABILITIES[k]?ABILITIES[k].name:k==='power'?'Hero power':k;
  show(`<h2>Run history</h2>${SAVE.nemesis?`<div class="box">😠 <b>Nemesis: ${SAVE.nemesis.name}</b> rank ${SAVE.nemesis.level}. Appears 75 seconds into your next run.</div>`:''}<p class="sub">Tower best: floor ${SAVE.towerBest||0}</p>
  ${(SAVE.hist||[]).map(r=>`<div class="box"><b style="color:${CLASSES[r.cls].color}">${r.hero||CLASSES[r.cls].name}</b> ${r.won?'🏆':'☠️'} ${fmt(r.t)} · Lv ${r.lv} · ${r.kills} slain<br><span class="dim">${r.mode}${r.floor?' floor '+r.floor:''} · ${DIFFS[r.diff]?DIFFS[r.diff].name:r.diff}${r.top?' · best skill: '+src(r.top):''}${r.by?' · felled by '+r.by:''}</span></div>`).join('')||'<p class="sub">No runs yet.</p>'}<button class="big" data-a="hub">Back</button>`);
}
function masteryScreen(){
  screen='mastery';const c=sel;
  show(`<h2>${CLASSES[c].name} mastery</h2><p class="sub">All three on a hero unlocks its gilded look.</p>${HEROES[c].map((H,i)=>{const m=mastery(c,i),P=POWERS[c][i];return `<div class="box"><b style="color:${H.color}">${H.name}</b>${heroMastered(c,i)?' ✨':''}<br>${P.icon} <b>${P.name}</b>: ${P.desc}<br>${goalsFor(c,i).map(([d],k)=>`${m[k]?'✅':'▫️'} ${d}`).join('<br>')}</div>`}).join('')}<button class="big" data-a="hub">Back</button>`);
}
const _extraHub3=extraHub;
extraHub=function(){return _extraHub3()+`<div class="row"><button data-a="x3mast">Hero powers and mastery</button><button data-a="x3hist">Run history${SAVE.nemesis?' 😠':''}</button></div>`};

menu.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
  if(a==='x3mast')masteryScreen();
  else if(a==='x3hist')historyScreen();
  else if(a.startsWith('x3')){
    if(performance.now()-openedAt<350)return;
    if(a==='x3rune'){G.runePick=v;runeScreen()}
    else if(a==='x3sock'){G.runes[v]=G.runePick;G.runePick=null;G.runeQ.shift();resume()}
    else if(a==='x3skip'){G.runePick=null;G.runeQ.shift();resume()}
    else if(a==='x3deal'){takeBargain(+v);resume()}
    else if(a==='x3no'){G.bargainQ=0;G.offer=null;resume()}
  }
});

/* ---- pacing: fewer stops, and after level 6 every pick counts double ---- */
const _drawCards3=drawCards;
drawCards=function(){
  const out=_drawCards3();if(G.level<=6)return out;
  return out.map(c=>{
    if(c.key==='heal')return c;
    const once=c.do,id=c.key.slice(2),boost=()=>{
      once();
      if(c.key.startsWith('a:')){const a=G.abil[id];if(a&&a.rank<5)a.rank++}
      else if(c.key.startsWith('r:')){const n=G.relics[id]||0;if(n<RELICS[id].max)G.relics[id]=n+1}
      else if(c.key==='talent'||/^b\d$/.test(c.key))once();
      else add(G.boons,{dmg:.05});
    };
    return {...c,desc:'×2 · '+c.desc,do:boost};
  });
};
/* banners are for things that matter; the rest stay quiet */
const MINOR=/^(An elite|Magnet|Quest (complete|failed)|A merchant|A cursed altar|Night falls|Dawn breaks|Shrine of|The traveler repays|The duel|Duel won|(Common|Rare|Epic|Legendary) )/;
const _update5=update;
update=function(dt,mx,my){
  _update5(dt,mx,my);
  if(G.banner&&MINOR.test(G.banner.s))G.banner=G.keepB&&G.keepB.t>0?G.keepB:null;else G.keepB=G.banner;
};

/* the duel opens an arena: the knight steps in from a distance and waits before attacking */
const DUEL_GAP=260,DUEL_ARENA=320,DUEL_WIND=2;
function startDuel(v){
  const P=G.p,y=P.y+(Math.random()<.5?-DUEL_GAP:DUEL_GAP);
  for(const m of G.enemies){
    if(m.boss||m.nem||m.goblin||m.dead)continue;
    const dx=m.x-P.x,dy=m.y-P.y,d=Math.hypot(dx,dy)||1;
    if(d<DUEL_ARENA){m.x=P.x+dx/d*DUEL_ARENA;m.y=P.y+dy/d*DUEL_ARENA}
  }
  spawnEnemy('knight',true);const e=G.enemies[G.enemies.length-1];
  if(e.affix==='Blinking'||e.affix==='Swift'){if(e.affix==='Swift')e.spd/=1.5;e.affix='Shielded';e.shield=e.hp*.5}
  Object.assign(e,{duel:1,x:P.x,y,dwind:DUEL_WIND,dx0:P.x,dy0:y});
  ring(P.x,P.y,DUEL_ARENA,'#c0485a');ring(e.x,e.y,90,'#c0485a');
}
const _update6=update;
update=function(dt,mx,my){
  _update6(dt,mx,my);
  if(G)for(const e of G.enemies){
    if(e.dwind>0){e.dwind-=dt;e.x=e.dx0;e.y=e.dy0}
    // an enemy without a real position would be invisible and still able to hit: remove it
    if(!Number.isFinite(e.x+e.y))e.dead=true;
  }
};
const _hurt6=hurt;
hurt=function(d,src){if(src&&(src.dwind>0||!Number.isFinite(src.x+src.y)))return;return _hurt6.apply(this,arguments)};

/* ---- damage clarity: every hit says what and where; shots stay lit ---- */
const _hurt7=hurt;
hurt=function(d,src,by){
  const P=G.p,before=P.hp,from=src?{x:src.x,y:src.y,e:src}:G.hitFrom;G.hitFrom=null;
  _hurt7.apply(this,arguments);
  const lost=before-P.hp;if(lost<=0)return;
  const n=G.lastHit||'something',h=G.hits=G.hits||[],last=h[h.length-1];
  h.push({n,d:lost,t:G.t,frac:lost/P.max,x:from?from.x:null,y:from?from.y:null,sum:lost+(last&&last.n===n&&G.t-last.t<2.5?last.sum:0)});
  if(h.length>6)h.shift();
};
const _render7=render;
render=function(){
  _render7.apply(this,arguments);
  if(!G||!G.p)return;
  const P=G.p,sx=x=>(x-P.x)*ZOOM+W/2,sy=y=>(y-P.y)*ZOOM+H/2;
  cx.save();cx.setTransform(DPR,0,0,DPR,0,0);
  /* enemy attacks, drawn above darkness and effects */
  for(const z of G.zones)if(z.hostile&&z.t>0){circle(sx(z.x),sy(z.y),z.r*ZOOM,'#ff2d2d',3,.95)}
  for(const s of G.foe){
    const x=sx(s.x),y=sy(s.y);
    if(x>=0&&x<=W&&y>=0&&y<=H){const v=Math.hypot(s.vx,s.vy)||1;cx.strokeStyle='#ff5a7a';cx.globalAlpha=.7;cx.lineWidth=4;cx.beginPath();cx.moveTo(x-s.vx/v*18,y-s.vy/v*18);cx.lineTo(x,y);cx.stroke();cx.globalAlpha=1;disc(x,y,8*ZOOM,'#000');disc(x,y,6*ZOOM,'#ff2d55');disc(x,y,2.5*ZOOM,'#fff')}
    else if((s.x-P.x)*s.vx+(s.y-P.y)*s.vy<0){const ex=clamp(x,12,W-12),ey=clamp(y,12,H-12);disc(ex,ey,7,'#ff2d55');circle(ex,ey,10,'#fff',2,.9)}
  }
  const h=G.hits&&G.hits[G.hits.length-1],age=h?G.t-h.t:9;
  if(h&&age>=0&&age<2.5){
    const hx=W/2,hy=H/2;
    if(age<.45){cx.strokeStyle='#ff1f1f';cx.globalAlpha=(1-age/.45)*Math.min(.9,.35+h.frac*4);cx.lineWidth=22;cx.strokeRect(0,0,W,H)}
    if(h.x!=null&&age<1.2){
      const a=Math.atan2(h.y-P.y,h.x-P.x),r=46*ZOOM;
      cx.globalAlpha=1-age/1.2;cx.strokeStyle='#ff2d2d';cx.lineWidth=7;cx.beginPath();cx.arc(hx,hy,r,a-.45,a+.45);cx.stroke();
      cx.lineWidth=2;cx.setLineDash([6,6]);cx.beginPath();cx.moveTo(hx+Math.cos(a)*r,hy+Math.sin(a)*r);cx.lineTo(clamp(sx(h.x),8,W-8),clamp(sy(h.y),8,H-8));cx.stroke();cx.setLineDash([]);
    }
    const txt='Hit by '+h.n+'  -'+Math.max(1,Math.round(h.sum));
    cx.globalAlpha=age<2?1:(2.5-age)*2;cx.font='bold 15px sans-serif';cx.textAlign='center';cx.textBaseline='middle';
    const tw=cx.measureText(txt).width+22,ty=hy+70*ZOOM;
    cx.fillStyle='#2a0508e6';cx.fillRect(hx-tw/2,ty-14,tw,28);cx.strokeStyle='#ff4a4a';cx.lineWidth=2;cx.strokeRect(hx-tw/2,ty-14,tw,28);
    cx.fillStyle='#fff';cx.fillText(txt,hx,ty);
  }
  cx.restore();
};
const _runSummary7=runSummary;
runSummary=function(){
  const h=G.hits||[];
  const box=!G.won&&G.p.hp<=0&&h.length?`<div class="box"><b>What hit you last</b><br>${h.slice(-5).reverse().map(x=>`${x.n}: <b>-${Math.max(1,Math.round(x.d))}</b> <span class="dim">${(G.t-x.t)<.5?'final blow':Math.round(G.t-x.t)+'s before'}</span>`).join('<br>')}</div>`:'';
  return box+_runSummary7.apply(this,arguments);
};
