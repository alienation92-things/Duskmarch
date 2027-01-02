'use strict';
/* ===== Engine: state, stats, combat, spawning ===== */
const TAU=Math.PI*2, rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v, pick=a=>a[Math.random()*a.length|0];
let G=null;

const SAVE_KEY='duskmarch_v1';
const SAVE=Object.assign({embers:0,vault:{},cls:{},sandbox:false,mute:false,ach:{}},(()=>{try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch(e){return {}}})());
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE))}catch(e){}}
const MAX_CL=60, clNeed=l=>120+l*55;
function meta(c){const m=SAVE.cls[c]||(SAVE.cls[c]={points:3,talents:{},hero:false,best:0,bossKills:0});if(!m.level){m.level=1;m.xp=0}return m}
const PERKS=[[3,'Fifth skill joins the card pool'],[5,'+1 reroll each run'],[6,'Sixth skill joins the pool'],[8,'Hero class can be unlocked (with a boss kill)'],[10,'Remaining skills join the pool'],[12,'+1 banish each run'],[20,'Start each run with a random relic'],[30,'+1 more reroll'],[40,'Start with a free upgrade card']];
const nextPerk=l=>PERKS.find(p=>p[0]>l);
if(!SAVE.v2){for(const c of['shaman','druid']){const t=SAVE.cls&&SAVE.cls[c]&&SAVE.cls[c].talents;if(t)for(const k in t)if(/^f\d+$/.test(k))delete t[k]}SAVE.v2=1}
const skillGate=(cls,id)=>{const base=Object.keys(ABILITIES).filter(k=>ABILITIES[k].cls===cls&&!ABILITIES[k].hero);const i=base.indexOf(id);return i<4?1:i===4?3:i===5?6:10};
function gainClassXp(c,amount){const m=meta(c);let ups=0;m.xp+=amount;while(m.level<MAX_CL&&m.xp>=clNeed(m.level)){m.xp-=clNeed(m.level);m.level++;m.points++;ups++}if(m.level>=MAX_CL)m.xp=0;return ups}
function heroCheck(c){const m=meta(c);if(!m.hero&&m.level>=8&&m.bossKills>0){m.hero=true;return true}return false}
const heroUnlocked=c=>SAVE.sandbox||meta(c).hero;

/* ---- talents ---- */
function treesFor(c,withHero){const t=Object.assign({},CLASSES[c].trees);if(withHero)t[CLASSES[c].prestige.name]=CLASSES[c].prestige.tree;return t}
const rankOf=(c,id,temp)=>(meta(c).talents[id]||0)+((temp&&temp[id])||0);
function canLearn(c,tree,node,temp){
  const [id,tier,,max,,req]=node;
  if(rankOf(c,id,temp)>=max)return false;
  const below=tree.filter(n=>n[1]<tier).reduce((s,n)=>s+rankOf(c,n[0],temp),0);
  if(below<(tier-1)*3)return false;
  if(req&&!rankOf(c,req,temp))return false;
  return true;
}

/* ---- stats ---- */
const taken=()=>{const out=[],t=treesFor(G.p.cls,G.p.hero);for(const n in t)for(const node of t[n])if(node[7]&&rankOf(G.p.cls,node[0],G.temp))out.push(node[7]);return out};
function applyMods(o,str){for(const part of str.split(',')){const [,k,op,v]=part.match(/^(\w+)([*+=])([\d.]+)$/);o[k]=op==='*'?(o[k]||0)*v:op==='+'?(o[k]||(k==='count'||k==='targets'?1:0))+ +v:+v}}
function add(o,s,m=1){for(const k in s)o[k]=(o[k]||0)+s[k]*m}
function tagCounts(){
  const c={};
  for(const id in G.abil)for(const t of ABILITIES[id].tags)c[t]=(c[t]||0)+1;
  for(const id in G.relics)for(const t of RELICS[id].tags)c[t]=(c[t]||0)+1;
  return c;
}
function recalc(){
  const P=G.p,C=CLASSES[P.cls],S={};
  add(S,C.sig);
  for(const k in VAULT)if(SAVE.vault[k])add(S,VAULT[k].stats,SAVE.vault[k]);
  const trees=treesFor(P.cls,P.hero);
  for(const tn in trees)for(const n of trees[tn]){const r=rankOf(P.cls,n[0],G.temp);if(r)add(S,n[4],r)}
  for(const id in G.relics)add(S,RELICS[id].stats,G.relics[id]);
  add(S,G.boons);
  for(const k in G.bossRelics)add(S,BOSS_RELICS[k].stats);
  extraStats(S);
  const tc=tagCounts();G.syn=[];
  for(const t in SYNERGIES)for(const [n,d,s] of SYNERGIES[t])if((tc[t]||0)>=n){add(S,s);G.syn.push([t,n,d])}
  if(P.hero)add(S,C.prestige.stats);
  if(P.form){add(S,FORMS[P.form].stats);if(P.form==='bear'&&S.f_dire){S.armor+=12;S.thorns=(S.thorns||0)+60}}
  G.S=S;
  G.keys=taken();
  for(const key of G.keys)if(key.grant&&!G.abil[key.grant])G.abil[key.grant]={rank:1,cd:.4};
  const max=Math.round(C.hp*(1+(S.hpPct||0))+(S.hp||0));
  if(max>P.max)P.hp+=max-P.max;
  P.max=max;P.hp=Math.min(P.hp,max);
}
const st=k=>G.S[k]||0;

/* ---- run setup ---- */
function newRun(cls){
  const C=CLASSES[cls];
  G={sites:[],siteT:12,magnetT:35,boon:0,bossRelics:{},daily:null,pet:null,gear:{},dmg:{},cur:null,lastHit:null,dash:{t:0,cd:0,x:1,y:0},diff:DIFFS[SAVE.diff]?SAVE.diff:'normal',map:MAPS[SAVE.map]?SAVE.map:'march',nextEvent:55,event:null,keys:[],t:0,p:{cls,x:0,y:0,hp:C.hp,max:C.hp,r:13,face:1,inv:0,hero:false,walk:0},abil:{},relics:{},boons:{},temp:{},tempPoints:0,
     level:1,xp:0,need:6,pending:0,enemies:[],shots:[],foe:[],zones:[],fx:[],texts:[],gems:[],minions:[],kills:0,bossDown:0,bossIdx:0,
     spawnT:0,eliteT:75,barrier:0,barT:0,frenzy:0,shards:0,rerolls:3,banishes:2,banned:{},over:false,paused:false,shake:0,wind:false,offeredAscend:0,won:false};
  G.abil[C.start]={rank:1,cd:.2};
  const L=meta(cls).level;G.rerolls+=(L>=5)+(L>=30);G.banishes+=L>=12;
  if(L>=20)G.relics[pick(Object.keys(RELICS).filter(k=>!RELICS[k].lock||SAVE.ach[RELICS[k].lock]))]=1;
  if(L>=40)G.pending=1;
  for(const id of C.also||[])G.abil[id]={rank:1,cd:.6};
  G.formAb={};G.shiftCd=0;G.linkT=0;
  if(PETS[SAVE.pet])G.pet={id:SAVE.pet,x:-40,y:10,cd:1};
  recalc();G.p.hp=G.p.max;
}
function shift(f){
  const P=G.p;if(P.cls!=='druid'||G.over||G.shiftCd>0||(P.form||null)===f)return false;
  P.form=f;recalc();
  const fluid=st('f_fluid');G.shiftCd=fluid?.25:1.5;
  if(f)G.formAb[FORMS[f].attack]=G.formAb[FORMS[f].attack]||{rank:1,cd:.1};
  const rad=fluid?210:110,c=f?ABILITIES[FORMS[f].attack].color:CLASSES.druid.color;
  ring(P.x,P.y,rad,c);snd('shift');for(const e of near(P.x,P.y,rad))hit(e,(fluid?60:18)+G.level*(fluid?7:2),['Area'],{knock:fluid?90:40});
  if(fluid)heal(P.max*.05);
  return true;
}
const castList=()=>{const f=G.p.form&&FORMS[G.p.form],ids=Object.keys(G.abil);return f?ids.filter(i=>i!==CLASSES[G.p.cls].start||st('f_twofold')).concat(f.attack):ids};

/* ---- ability numbers ---- */
function params(id){
  const A=ABILITIES[id],a=G.abil[id]||G.formAb[id];if(A.form){a.rank=1+Math.floor(G.level/3);a.aug=a.aug||{}}const n=a.rank-1,o={count:1,targets:1,jumps:0,pierce:0,time:0,r:0,...A};
  for(const k in A.per)o[k]=(o[k]||0)+A.per[k]*n;
  if(a.evo===true)Object.assign(o,A.evo.set);else if(a.evo==='b')applyAlt(o,id);
  o.dmg*=1+(a.bonus||0);
  for(const k in a.aug)AUGMENTS[k].apply(o);
  for(const key of G.keys)for(const [skill,m] of key.mods||[])if(skill===id)applyMods(o,m);
  if(G.p.hero){ // prestige-modified versions
    if(id==='axe')o.bleed*=1.5;
    if(id==='headsman')o.count+=1;
    if(id==='firebolt')o.boom=Math.max(o.boom||0,55);
    if(id==='nova')o.cd*=.65;
    if(id==='arc')o.jumps+=3;
    if(id==='shadowbolt')o.homing=1;
    if(id==='blight')o.targets+=3;
    if(id==='doom')o.delay*=.5;
    if(id==='hammer')o.count+=2;
    if(id==='ward')o.shield*=1.5;
    if(id==='hallow')o.r*=1.35;
    if(id==='wolf'||id==='spirits')o.count+=1;
    if(id==='shot')o.pierce+=3;
    if(id==='snare')o.count+=2;
    if(id==='stab')o.lifesteal=1;
    if(id==='knives')o.pierce+=3;
    if(id==='shadowstep')o.count+=1;
    if(id==='smite')o.homing=1;
    if(id==='pain')o.targets+=3;
    if(id==='barrier')o.cd*=.65;
    if(id==='bolt')o.jumps+=3;
    if(id==='totemfire')o.time*=1.5;
    if(id==='wrath')o.count+=2;
    if(id==='moon')o.count+=2;
    if(id==='maul')o.lifesteal=1;
  }
  o.count=Math.floor(o.count);o.targets=Math.floor(o.targets);o.jumps=Math.floor(o.jumps);
  // extra projectiles add one more of anything fired, thrown, dropped, orbiting or summoned
  if(['bolt','summon','trap','strike','zone','chain','orbit'].includes(o.type))o.count=(o.count||1)+(st('proj')|0);
  if(id==='sting')o.targets+=st('proj')|0;
  o.r*=1+soft(st('area'),.35,.3);
  if(A.form)o.dmg*=1+st('formDmg');
  if(o.type==='totem'){o.count+=st('totemCount')|0;o.dmg*=1+st('totemDmg')}
  o.pierce=Math.floor(o.pierce)+(st('pierce')|0);
  gearMods(o,o.type);
  if(o.type==='strike')o.count=Math.min(o.count,7);
  return o;
}
const AUGMENTS={
  mighty:{name:'Mighty',desc:'+35% damage',ok:o=>o.dmg>0,apply:o=>{o.dmg*=1.35}},
  swift:{name:'Quickened',desc:'25% faster',ok:o=>o.type!=='orbit',apply:o=>{o.cd*=.75}},
  wide:{name:'Vast',desc:'35% larger',ok:o=>o.r>0,apply:o=>{o.r*=1.35}},
  twin:{name:'Twinned',desc:'+1 copy',ok:o=>['bolt','strike','trap','summon','orbit','zone','totem'].includes(o.type),apply:o=>{o.count=(o.count||1)+1}},
  boom:{name:'Explosive',desc:'Projectiles burst',ok:o=>o.type==='bolt'&&!o.boom&&!o.boomerang,apply:o=>{o.boom=55}},
  kindled:{name:'Kindled',desc:'Sets foes alight',ok:o=>o.dmg>0&&!o.burn&&o.type!=='curse',apply:o=>{o.burn=o.dmg*.3}},
  toxic:{name:'Toxic',desc:'Poisons foes',ok:o=>o.dmg>0&&!o.poison&&o.type!=='curse',apply:o=>{o.poison=o.dmg*.22}},
  icy:{name:'Icy',desc:'Chills foes',ok:o=>o.dmg>0&&!o.chill&&o.type!=='curse',apply:o=>{o.chill=1.5}},
};
/* bonuses past a threshold count for less, so late builds cannot grow without limit */
const soft=(v,knee,rate)=>v<=knee?v:knee+(v-knee)*rate;
function power(tags){
  let m=1+st('dmg');
  for(const t of tags)m+=st('dmg_'+t);
  if(st('f_rage'))m+=st('f_rage')*(1-G.p.hp/G.p.max);
  if(st('f_shards'))m+=Math.min(G.shards,200)*.002*st('f_shards');
  return 1+soft(m-1,1.5,.35);
}

/* ---- damage & statuses ---- */
function text(x,y,s,c,big){if(G.texts.length>70)G.texts.shift();G.texts.push({x:x+rand(-6,6),y,s,c,t:.65,big})}
function hit(e,base,tags,o={}){
  if(e.dead)return;
  let m=power(tags),chilled=e.chill>0||e.freeze>0;
  if(e.hp<e.max*.35)m+=st('exDmg');
  if(e.hp>=e.max*.98)m+=st('dmgFull');
  if(tags.includes('Frost')&&e.dot.burn&&st('f_thermal'))m*=1+st('f_thermal');
  let cc=.05+st('crit')+(chilled?st('f_shatter'):0);
  const isDot=o.dot, crit=(!isDot||st('f_dotCrit'))&&Math.random()<cc;
  let d=base*BAL[G.p.cls][0]*heroBal(0)*m*(crit?1.6+st('critDmg'):1)*rand(.9,1.1);
  if(!isDot)d=combo(e,d,tags);
  if(e.shield>0){const s=Math.min(e.shield,d);e.shield-=s;d-=s}
  {const k=G.cur||'other';G.dmg[k]=(G.dmg[k]||0)+Math.max(0,Math.min(d,e.hp))}
  e.hp-=d;e.flash=.08;if(!isDot)snd(crit?'crit':'hit');
  if(!e.boss&&st('execute')&&e.hp>0&&e.hp<e.max*st('execute')){e.hp=0;text(e.x,e.y-20,'EXECUTE','#ff5252',1)}
  if(d>=1&&(!isDot||crit||Math.random()<.35))text(e.x,e.y-e.r,Math.round(d),crit?'#ffe14a':(TAG_COLORS[tags[0]]||'#fff'),crit);
  if(st('leech')&&!isDot)heal(Math.min(2,d*st('leech')));
  if(!isDot){
    if(o.burn)dot(e,'burn',o.burn,['Fire','DoT'],3);
    if(o.bleed)dot(e,'bleed',o.bleed,['Physical','Bleed','DoT'],4);
    if(o.poison)dot(e,'poison',o.poison,['Nature','Poison','DoT'],4);
    if(st('zap')&&chainDepth<1&&Math.random()<Math.min(.3,st('zap'))){chainDepth++;const v=near(e.x,e.y,140,5).find(q=>q!==e);if(v){G.fx.push({type:'bolt',pts:[[e.x,e.y],[v.x,v.y]],c:'#fff06a',t:.15,max:.15});hit(v,12+G.level*3,['Storm'])}chainDepth--}
    if(st('smite')&&chainDepth<1&&crit&&Math.random()<st('smite')*3){chainDepth++;ring(e.x,e.y,65,'#ffe9a0');for(const v of near(e.x,e.y,65,8))hit(v,20+G.level*3,['Holy','Area']);chainDepth--}
    if(st('f_holyHeal')&&tags.includes('Holy')&&Math.random()<.08)heal(2);
    if(crit&&G.gear.fang)heal(1.5);
    if(crit&&st('f_bleedCrit'))dot(e,'bleed',d*.12,['Physical','Bleed','DoT'],4);
    if(o.chill||st('f_chillAll'))e.chill=Math.max(e.chill,o.chill||1.5);
    if(o.freeze){if(e.boss)e.chill=o.freeze;else e.freeze=o.freeze}
    if(o.stun&&!e.boss)e.freeze=Math.max(e.freeze,o.stun);
    if(o.knock&&!e.boss){const a=Math.atan2(e.y-G.p.y,e.x-G.p.x);e.x+=Math.cos(a)*o.knock;e.y+=Math.sin(a)*o.knock}
  }
  if(e.hp<=0)kill(e);
}
function dot(e,kind,dps,tags,time){
  const old=e.dot[kind];
  const t=time*(1+st('dur'));
  e.dot[kind]={dps:old?Math.max(old.dps,dps):dps,t:old?Math.max(old.t,t):t,tags,tick:old?old.tick:.5,src:G.cur};
}
function heal(v){v*=1+st('healing');const over=G.p.hp+v-G.p.max;G.p.hp=Math.min(G.p.max,G.p.hp+v);if(over>0&&st('f_overheal'))G.barrier=Math.min(G.p.max*.4,G.barrier+over)}
let chainDepth=0;
function kill(e){
  if(e.dead)return;e.dead=true;G.kills++;onKill(e);
  if(st('f_shards'))G.shards++;
  if(st('f_killHeal'))heal(1);
  if(st('frenzy'))G.frenzy=Math.min(20,G.frenzy+1);
  if(e.dot.poison&&st('f_poisonSpread'))for(const o of near(e.x,e.y,80,3))if(o!==e)dot(o,'poison',e.dot.poison.dps,['Nature','Poison','DoT'],4);
  snd(e.boss?'bossdie':'kill');if(G.fx.length<220)G.fx.push({type:'puff',x:e.x,y:e.y,r:e.r*(e.boss?4:1.6),c:e.color,t:.28,max:.28});
  for(let i=0;i<5&&G.fx.length<250;i++)G.fx.push({type:'bit',x:e.x,y:e.y,vx:rand(-90,90),vy:rand(-120,20),t:.4,c:e.color});
  if(e.boss){G.bossDown++;G.shake=.6;for(let i=0;i<30;i++)G.gems.push({x:e.x+rand(-70,70),y:e.y+rand(-70,70),v:e.xp/30});
    G.gems.push({x:e.x,y:e.y,chest:1});dropGear(e.x+40,e.y);meta(G.p.cls).bossKills++;checkUnlock();if(e.final)G.won=true;else G.boon++;}
  else{
    if(G.gems.length>350){const g=G.gems[Math.random()*G.gems.length|0];if(!g.chest&&!g.food&&!g.gear&&!g.magnet)g.v+=e.xp}else G.gems.push({x:e.x,y:e.y,v:e.xp});
    if(e.elite){if(Math.random()<.3)G.gems.push({x:e.x+20,y:e.y,chest:1});else{G.gold+=30;heal(G.p.max*.08);text(e.x,e.y-34,'+30 gold','#ffd76a')}if(Math.random()<.45)dropGear(e.x-24,e.y)}
    if(e.hoarder){for(let i=0;i<25;i++)G.gems.push({x:e.x+rand(-80,80),y:e.y+rand(-80,80),v:3});if(G.event)G.event.t=0;snd('level')}
    if(Math.random()<.006)G.gems.push({x:e.x,y:e.y,food:1});
    if(Math.random()<(e.elite?.25:.0025))G.gems.push({x:e.x,y:e.y+14,magnet:1});
  }
  if(chainDepth<3){
    chainDepth++;
    if(e.dot.burn&&st('f_burnSpread'))for(const o of near(e.x,e.y,75,4))dot(o,'burn',e.dot.burn.dps,['Fire','DoT'],3);
    if(e.curse&&st('f_curseSpread')){const o=near(e.x,e.y,160,12).find(v=>!v.curse);if(o)curse(o,e.curse)}
    if(st('f_killNova')&&Math.random()<st('f_killNova')){ring(e.x,e.y,60,'#ffcf4a');for(const o of near(e.x,e.y,60,8))hit(o,18+G.level*2,['OnKill','Area'])}
    chainDepth--;
  }
}
function curse(e,c){e.curse=c;dot(e,c.kind,c.dps,c.tags,c.time)}
function near(x,y,r,n=999){
  const out=[];
  for(const e of G.enemies){if(e.dead)continue;const dx=e.x-x,dy=e.y-y,rr=r+e.r;if(dx*dx+dy*dy<rr*rr){out.push(e);if(out.length>=n)break}}
  return out;
}
function nearest(x,y,max=520,n=1,skip){
  const l=[];
  for(const e of G.enemies){if(e.dead||(skip&&skip.has(e)))continue;const d=(e.x-x)**2+(e.y-y)**2;if(d<max*max)l.push([d,e])}
  l.sort((a,b)=>a[0]-b[0]);return l.slice(0,n).map(v=>v[1]);
}
function ring(x,y,r,c){G.fx.push({type:'ring',x,y,r,c,t:.35,max:.35})}

/* ---- casting ---- */
function cast(id,o){
  const P=G.p,A=ABILITIES[id],tg=A.tags,status={burn:o.burn,bleed:o.bleed,poison:o.poison,chill:o.chill,freeze:o.freeze,stun:o.stun};
  if(o.shield&&A.type!=='shield')G.barrier=Math.max(G.barrier,o.shield);
  switch(o.type){
    case 'arc':{const e=nearest(P.x,P.y,o.r+60)[0];if(!e)return false;const a=Math.atan2(e.y-P.y,e.x-P.x);
      const swing=(off)=>{G.fx.push({type:'slash',claw:id==='formCat',x:P.x,y:P.y,a:a+off,arc:o.arc,r:o.r,c:o.color,t:.18,max:.18});
        for(const v of near(P.x,P.y,o.r)){let d=Math.atan2(v.y-P.y,v.x-P.x)-a-off;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<=o.arc/2)hit(v,o.dmg,tg,{...status,knock:10});if(o.lifesteal)heal(.4)}};
      swing(0);if(P.hero&&id==='cleave')swing(Math.PI);return true}
    case 'shield':G.barrier=Math.max(G.barrier,o.shield*(1+st('healing')));ring(P.x,P.y,46,o.color);return true;
    case 'consecrate':G.zones.push({x:P.x,y:P.y,r:o.r,t:o.time*(1+st('dur')),tick:0,every:.4,dmg:o.dmg,tags:tg,status,c:o.color,style:'holy'});return true;
    case 'aura':{ring(P.x,P.y,o.r,o.color);const es=near(P.x,P.y,o.r);for(const v of es)hit(v,o.dmg,tg,status);heal((o.heal||0)*(1+Math.min(es.length,6)*.4));return true}
    case 'trap':for(let i=0;i<o.count;i++)G.zones.push({trap:1,x:P.x+(i?rand(-90,90):0),y:P.y+(i?rand(-90,90):0),r:o.r,t:12,arm:.4,dmg:o.dmg,tags:tg,status,c:o.color});return true;
    case 'totem':for(let i=0;i<o.count;i++){const q=rand(0,TAU);G.zones.push({totem:o.mode,art:o.art||'totem',x:P.x+Math.cos(q)*95,y:P.y+Math.sin(q)*70,off:q,r:240*(1+st('area')),sr:105*(1+st('area')),heal:o.heal,t:o.time*(1+st('dur')),tick:.2,every:o.rate,dmg:o.dmg,tags:tg,status,c:o.color,pierce:st('pierce')|0,extra:o.mode==='bolt'?st('proj')|0:0})}
      {const mine=G.zones.filter(z=>z.totem&&z.art===(o.art||'totem')&&z.t>0);for(const z of mine.slice(0,Math.max(0,mine.length-Math.min(4,o.count+1))))z.t=.001}return true;
    case 'spin':G.zones.push({follow:1,x:P.x,y:P.y,r:o.r,t:o.time,tick:0,every:.3,dmg:o.dmg,tags:tg,status,c:o.color,style:id});return true;
    case 'nova':{ring(P.x,P.y,o.r,o.color);ring(P.x,P.y,o.r*.7,o.color);G.shake=Math.max(G.shake,.15);
      for(const v of near(P.x,P.y,o.r))hit(v,o.dmg,tg,{...status,knock:24});if(o.heal)heal(o.heal);return true}
    case 'zone':{const es=nearest(P.x,P.y,420,12);if(!es.length)return false;
      for(let i=0;i<o.count;i++){const e=pick(es);G.zones.push({x:e.x,y:e.y,r:o.r,t:o.time*(1+st('dur')),tick:0,every:.5,dmg:o.dmg,tags:tg,status,c:o.color,style:'fire'})}return true}
    case 'bolt':{const es=nearest(P.x,P.y,520,o.count);if(!es.length)return false;
      const base=Math.atan2(es[0].y-P.y,es[0].x-P.x);
      for(let i=0;i<o.count;i++){const a=o.ring?base+i*TAU/o.count:base+(i-(o.count-1)/2)*.19;
        G.shots.push({x:P.x,y:P.y-8,vx:Math.cos(a)*o.speed,vy:Math.sin(a)*o.speed,speed:o.speed,life:o.boomerang?1.6:o.homing?2.2:1.4,age:0,dmg:o.dmg,tags:tg,status,pierce:o.pierce,boom:o.boom,homing:o.homing,boomerang:o.boomerang,shape:o.shape,c:o.color,seen:new Set})}return true}
    case 'chain':{if(!nearest(P.x,P.y,380).length)return false;
      for(let k=0;k<o.count;k++){const seen=new Set;let x=P.x,y=P.y-10;const pts=[[x,y]];
        for(let j=0;j<=o.jumps;j++){const l=nearest(x,y,j?200:380,k+1,seen);const e=l[l.length-1];if(!e)break;seen.add(e);x=e.x;y=e.y;pts.push([x,y]);hit(e,o.dmg,tg,status)}
        G.fx.push({type:'bolt',pts,c:o.color,t:.16,max:.16})}return true}
    case 'curse':{const es=nearest(P.x,P.y,380,60);if(!es.length)return false;
      const kind=o.kind||(tg.includes('Bleed')?'bleed':'blight');
      es.sort((a,b)=>(a.dot[kind]?1:0)-(b.dot[kind]?1:0));
      for(const e of es.slice(0,o.targets)){ring(e.x,e.y,e.r+8,o.color);curse(e,{kind,dps:o.dmg,tags:tg,time:o.time})}return true}
    case 'strike':{const es=nearest(P.x,P.y,440,40);if(!es.length)return false;
      let order;
      if(o.pick==='low')order=es.slice().sort((a,b)=>a.hp/a.max-b.hp/b.max);
      else{order=es.slice().sort(()=>Math.random()-.5);const b=es.find(e=>e.boss);if(b)order.unshift(b)}
      for(let i=0;i<o.count;i++){const e=order[i%order.length];
        G.zones.push({strike:1,x:e.x+(i?rand(-30,30):0),y:e.y,r:o.r,t:o.delay||.15,max:o.delay||.15,dmg:o.dmg,tags:tg,status,c:o.color})}return true}
    case 'drain':{const es=nearest(P.x,P.y,o.r,o.targets);if(!es.length)return false;
      for(const e of es){G.fx.push({type:'beam',e,c:o.color,t:.27,max:.27});hit(e,o.dmg,tg);heal(o.heal*o.dmg*.4)}return true}
  }
  return true;
}
const haste=()=>soft(st('haste')+G.frenzy*st('frenzy'),.6,.4);
function updateAbilities(dt){
  const P=G.p;
  G.shiftCd-=dt;
  for(const id of castList()){
    const a=G.abil[id]||G.formAb[id],o=params(id);G.cur=id;
    if(o.type==='orbit'){
      a.ang=(a.ang||0)+dt*2.6;a.cd-=dt;
      a.pts=[];for(let i=0;i<o.count;i++){const q=a.ang+i*TAU/o.count;a.pts.push([P.x+Math.cos(q)*o.r,P.y+Math.sin(q)*o.r*.85,q])}
      if(a.cd<=0){a.cd=o.cd/(1+haste());const done=new Set;for(const [x,y] of a.pts)for(const e of near(x,y,16))if(!done.has(e)){done.add(e);hit(e,o.dmg,o.tags,{burn:o.burn,bleed:o.bleed,poison:o.poison,chill:o.chill})}}
      continue;
    }
    if(o.type==='summon'){
      const mine=G.minions.filter(m=>m.id===id);
      for(let i=mine.length;i<o.count;i++)G.minions.push({id,i,x:P.x+rand(-40,40),y:P.y+rand(-40,40),cd:rand(0,1)});
      for(const m of mine){
        m.cd-=dt;const e=nearest(m.x,m.y,o.ranged?300:220)[0];
        const home=[P.x+Math.cos(m.i*2.4+G.t*.5)*55,P.y+Math.sin(m.i*2.4+G.t*.5)*45];
        const goal=e&&!o.ranged?[e.x,e.y]:home,dx=goal[0]-m.x,dy=goal[1]-m.y,d=Math.hypot(dx,dy);
        if(d>18){const s=Math.min(d,260*dt);m.x+=dx/d*s;m.y+=dy/d*s}
        if(e&&m.cd<=0&&(o.ranged||Math.hypot(e.x-m.x,e.y-m.y)<40+e.r)){
          m.cd=o.cd/(1+haste());
          if(o.ranged){const q=Math.atan2(e.y-m.y,e.x-m.x);G.shots.push({x:m.x,y:m.y-6,vx:Math.cos(q)*380,vy:Math.sin(q)*380,speed:380,life:1,age:0,dmg:o.dmg,tags:o.tags,status:{burn:o.burn,poison:o.poison,chill:o.chill},pierce:st('pierce')|0,shape:'fire',c:o.color,seen:new Set,src:id})}
          else{G.fx.push({type:'slash',x:m.x,y:m.y,a:Math.atan2(e.y-m.y,e.x-m.x),arc:2,r:38,c:o.color,t:.15,max:.15});for(const v of near(m.x,m.y,38))hit(v,o.dmg,o.tags,{bleed:o.bleed,burn:o.burn,poison:o.poison,chill:o.chill})}
        }
      }
      continue;
    }
    a.cd-=dt;
    if(a.cd<=0){
      const nz=G.zones.length,ns=G.shots.length,done=cast(id,o);
      for(let i=nz;i<G.zones.length;i++)G.zones[i].src=id;for(let i=ns;i<G.shots.length;i++)G.shots[i].src=id;
      if(done){P.atk=.18;onCast(id,o);a.cd=o.cd/(1+haste());if(st('f_echo')&&o.type!=='drain'&&Math.random()<Math.min(.25,st('f_echo')))a.cd*=.4}
      else a.cd=.2;
    }
  }
}

/* ---- spawning ---- */
function spawnEnemy(key,elite){
  const E=ENEMIES[key],a=rand(0,TAU),d=G.viewR+rand(20,90),m=G.t/60;
  const hp=E.hp*(1+m*.28+m*m*.035)*(1+ramp()*.14)*curDiff().hp*(1+st('foeHp'))*pressure('hp')*(elite?9:1);
  const e={key,x:G.p.x+Math.cos(a)*d,y:G.p.y+Math.sin(a)*d,hp,max:hp,spd:E.spd*rand(.9,1.1)*(twist('swift')?1.3:1),dmg:E.dmg*(1+m*.09)*(1+ramp()*.06)*curDiff().dmg*pressure('dmg'),r:E.r*(elite?1.6:1),xp:E.xp*(elite?8:1),color:E.color,ranged:E.ranged,bomber:E.bomber,dot:{},chill:0,freeze:0,flash:0,cd:rand(1,3),elite,shield:0};
  if(elite){e.affix=pick(['Shielded','Swift','Vampiric','Splitting','Warding','Blinking']);if(e.affix==='Shielded')e.shield=hp*.5;if(e.affix==='Swift')e.spd*=1.5}
  G.enemies.push(e);
}
function spawnBoss(B){
  const a=rand(0,TAU);
  G.enemies.push({key:'boss',boss:1,final:B.final,name:B.name,x:G.p.x+Math.cos(a)*G.viewR,y:G.p.y+Math.sin(a)*G.viewR,hp:B.hp*curDiff().hp*(G.bossIdx?1.5:1.15)*pressure('hp'),max:B.hp*curDiff().hp*(G.bossIdx?1.5:1.15)*pressure('hp'),spd:B.spd,dmg:B.dmg*curDiff().dmg*pressure('dmg'),r:B.r,xp:B.hp/25,color:B.color,dot:{},chill:0,freeze:0,flash:0,cd:3,shield:0,pattern:0});
  G.banner={s:B.name+' approaches!',t:3};G.shake=.5;snd('boss');
  G.enemies[G.enemies.length-1].style=B.style;
}
function spawner(dt){
  const B=nextBoss();
  if(B&&G.t>=B.at){spawnBoss(B);G.bossIdx++}
  G.spawnT-=dt;G.eliteT-=dt;
  const avail=Object.keys(ENEMIES).filter(k=>ENEMIES[k].from<=G.t);
  if(G.spawnT<=0&&G.enemies.length<340){
    G.spawnT=Math.max(.35,1.2-G.t/600);
    const n=1+Math.floor(G.t/50)+Math.floor(ramp()/2)+(G.t>45&&G.t%60>50?3:0);
    const W8=k=>curMap().weights[k]||ENEMIES[k].w,total=avail.reduce((s,k)=>s+W8(k),0);
    for(let i=0;i<n;i++){let r=Math.random()*total;for(const k of avail){r-=W8(k);if(r<=0){spawnEnemy(k);break}}}
  }
  if(G.eliteT<=0){G.eliteT=twist('hunted')?18:55;spawnEnemy(pick(avail),true);G.banner={s:'An elite hunts you',t:2}}
}
function hurt(v,src,by){
  const P=G.p;if(P.inv>0||G.over)return;
  P.inv=.45;
  if(st('f_block')&&Math.random()<st('f_block')){text(P.x,P.y-30,'BLOCK','#9fd0ff');return}
  let d=Math.max(1,v*(40/(40+st('armor')*2.5))/BAL[P.cls][1]/heroBal(1));
  if(G.barrier>0){const a=Math.min(G.barrier,d);G.barrier-=a;d-=a;text(P.x,P.y-30,'ABSORB','#8ad4ff');if(d<=0)return}
  G.lastHit=by||(src?(src.boss?src.name:'a '+(FOE_NAMES[src.key]||src.key)):'a stray blow');
  snd('hurt');P.hp-=d;G.shake=Math.max(G.shake,.2);text(P.x,P.y-30,'-'+Math.round(d),'#ff6b6b',1);
  G.hurtT=G.t;
  if(src){if(st('thorns'))hit(src,st('thorns'),['Physical']);if(src.affix==='Vampiric')src.hp=Math.min(src.max,src.hp+d*8)}
  if(P.hp<=0){
    if(st('f_secondWind')&&!G.wind){G.wind=true;P.hp=P.max/2;P.inv=2;ring(P.x,P.y,200,'#ffe14a');for(const e of near(P.x,P.y,200))hit(e,80,['Area'],{knock:90});G.banner={s:'Last Stand!',t:2}}
    else{P.hp=0;G.over=true}
  }
}
/* the Ashen Waste bosses have their own attacks */
function bossAttack(e){
  const P=G.p,k=e.pattern%3,zone=(x,y,r,t)=>G.zones.push({hostile:1,x,y,r,t,max:t,dmg:e.dmg*1.3,from:e.name+"'s blast",c:e.color});
  const summon=(key,n)=>{for(let i=0;i<n&&G.enemies.length<340;i++){spawnEnemy(key);const m=G.enemies[G.enemies.length-1];m.x=e.x+rand(-70,70);m.y=e.y+rand(-70,70)}};
  if(e.style==='cinder'){
    if(k===0){for(let i=0;i<16;i++)foeShot(e.x,e.y,i*TAU/16+e.pattern,165,e.dmg*.7,e.name+"'s volley")}
    else if(k===1){for(let i=0;i<4;i++)zone(e.x+(P.x-e.x)*(i+1)/4,e.y+(P.y-e.y)*(i+1)/4,80,.8+i*.25)}
    else summon('tick',5)}
  else if(e.style==='regent'){
    if(k===0){for(let i=0;i<12;i++){foeShot(e.x,e.y,i*TAU/12,120,e.dmg*.7,e.name+"'s volley");foeShot(e.x,e.y,i*TAU/12+.26,175,e.dmg*.7,e.name+"'s volley")}}
    else if(k===1){zone(P.x,P.y,140,1.4)}
    else summon('knight',2)}
  else{
    if(k===0){const a=Math.atan2(P.y-e.y,P.x-e.x);for(let i=-4;i<=4;i++)foeShot(e.x,e.y,a+i*.16,200,e.dmg*.7,e.name+"'s volley")}
    else if(k===1){for(let i=0;i<5;i++){const a=i*TAU/5+e.pattern;zone(P.x+Math.cos(a)*110,P.y+Math.sin(a)*110,70,1.2)}zone(P.x,P.y,60,1.6)}
    else summon('bat',8)}
}
const FOE_NAMES={imp:'goblin',bat:'bat',brute:'brute',hexer:'hexer',tick:'burrower',knight:'dark knight'};
function foeShot(x,y,a,s,dmg,from='a hexer bolt'){G.foe.push({from,x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,dmg,t:4})}

function dash(mx,my){
  const P=G.p,D=G.dash;if(D.cd>0||G.over)return false;
  const d=Math.hypot(mx,my);D.x=d?mx/d:P.face;D.y=d?my/d:0;D.t=.18;D.cd=3;P.inv=Math.max(P.inv,.45);snd('shift');
  if(G.gear.boots)G.zones.push({x:P.x,y:P.y,r:75,t:3.5,tick:0,every:.4,dmg:12+G.level*2,tags:['Fire','Area'],status:{burn:10},c:'#ff8a3d',style:'fire',src:'gear'});
  if(G.gear.cloak){ring(P.x,P.y,140,'#9fe4ff');G.cur='gear';for(const e of near(P.x,P.y,140))hit(e,15+G.level*2,['Frost'],{freeze:1.6});G.cur=null}
  return true;
}
function update(dt,mx,my){
  const P=G.p;
  G.t+=dt;P.inv-=dt;G.shake=Math.max(0,G.shake-dt*1.5);
  if(G.banner&&(G.banner.t-=dt)<=0)G.banner=null;
  const spd=CLASSES[P.cls].speed*(1+st('speed'));
  P.x+=mx*spd*dt;P.y+=my*spd*dt;
  const D=G.dash;D.cd-=dt;if(D.t>0){D.t-=dt;P.x+=D.x*640*dt;P.y+=D.y*640*dt;if(G.fx.length<250)G.fx.push({type:'puff',x:P.x,y:P.y,r:14,c:'#cfe8ff',t:.2,max:.2})}
  if(mx)P.face=mx>0?1:-1;
  P.walk=(mx||my)?P.walk+dt*10:0;
  if(st('regen'))heal(st('regen')*dt);
  if(st('barrier')&&(G.barT-=dt)<=0){G.barT=8;G.barrier=Math.max(G.barrier,st('barrier'))}
  G.frenzy=Math.max(0,G.frenzy-dt*2);P.atk=(P.atk||0)-dt;
  spawner(dt);updateEvents(dt);updateSites(dt);updatePet(dt);updateExt(dt);
  // enemies
  const grid=new Map();
  for(const e of G.enemies){
    e.flash-=dt;
    for(const k in e.dot){const d=e.dot[k];d.t-=dt;d.tick-=dt;
      if(d.tick<=0){d.tick+=.5;G.cur=d.src;hit(e,d.dps*.5,d.tags,{dot:1});G.cur=null}
      if(d.t<=0){delete e.dot[k];if(e.curse&&e.curse.kind===k)e.curse=null}}
    if(e.dead)continue;
    const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;
    if(e.freeze>0)e.freeze-=dt;
    else{
      if(e.boss&&!e.phase&&e.hp<e.max*.5){e.phase=1;e.cd=1.2;e.spd*=1.2;G.shake=.8;G.banner={s:e.name+' is enraged!',t:2.5};ring(e.x,e.y,260,e.color);snd('boss')}
      e.chill-=dt;const s=e.spd*(e.chill>0?.55:1);
      const hold=e.ranged&&d<230;
      if(e.flee){if(d<420){e.x-=dx/d*s*dt;e.y-=dy/d*s*dt}}
      else if(!hold){e.x+=dx/d*s*dt;e.y+=dy/d*s*dt}
      e.cd-=dt;
      if(e.ranged&&e.cd<=0&&d<420){e.cd=2.6;foeShot(e.x,e.y,Math.atan2(dy,dx),170,e.dmg)}
      if(e.boss&&e.cd<=0){
        e.cd=e.phase?2.4:3.4;e.pattern++;
        if(e.phase){for(let i=0;i<10;i++)foeShot(e.x,e.y,i*TAU/10+e.pattern*.3,120,e.dmg*.6,e.name+"'s fury");
          if(e.pattern%2===0)G.zones.push({hostile:1,x:P.x+mx*120,y:P.y+my*120,r:90,t:1.2,max:1.2,dmg:e.dmg,from:e.name+"'s fury",c:'#ff3b3b'})}
        if(e.style)bossAttack(e);else if(e.pattern%3===0){const n=14+G.bossDown*6;for(let i=0;i<n;i++)foeShot(e.x,e.y,i*TAU/n+e.pattern,150,e.dmg*.7,e.name+"'s volley")}
        else if(e.pattern%3===1)G.zones.push({hostile:1,x:P.x,y:P.y,r:105,t:1.1,max:1.1,dmg:e.dmg*1.4,from:e.name+"'s blast",c:'#ff3b3b'});
        else for(let i=0;i<6&&G.enemies.length<340;i++){spawnEnemy('imp');const m=G.enemies[G.enemies.length-1];m.x=e.x+rand(-60,60);m.y=e.y+rand(-60,60)}
      }
      if(d>G.viewR*2.2){e.x=P.x+dx/d*G.viewR*1.05;e.y=P.y+dy/d*G.viewR*1.05}
    }
    if(d<e.r+P.r){
      if(e.bomber){ring(e.x,e.y,55,'#ff7a2d');hurt(e.dmg,e);e.dead=true}
      else if(e.freeze<=0&&!e.flee)hurt(e.dmg,e);
    }
    const key=((e.x/44)|0)+','+((e.y/44)|0);let c=grid.get(key);if(!c)grid.set(key,c=[]);c.push(e);
  }
  for(const c of grid.values())for(let i=0;i<c.length;i++)for(let j=i+1;j<Math.min(c.length,i+6);j++){
    const a=c[i],b=c[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,o=(a.r+b.r)*.85-d;
    if(o>0){const px=dx/d*o*.5,py=dy/d*o*.5;if(!a.boss){a.x-=px;a.y-=py}if(!b.boss){b.x+=px;b.y+=py}}
  }
  updateAbilities(dt);
  // projectiles
  G.cur=null;
  for(const s of G.shots){
    G.cur=s.src;s.age+=dt;s.life-=dt;
    if(s.homing){const e=nearest(s.x,s.y,300,1,s.seen)[0];if(e){const a=Math.atan2(e.y-s.y,e.x-s.x);s.vx+=(Math.cos(a)*s.speed-s.vx)*dt*7;s.vy+=(Math.sin(a)*s.speed-s.vy)*dt*7}}
    if(s.boomerang&&s.age>.55){const a=Math.atan2(P.y-s.y,P.x-s.x);s.vx+=(Math.cos(a)*s.speed-s.vx)*dt*5;s.vy+=(Math.sin(a)*s.speed-s.vy)*dt*5;
      if(!s.back){s.back=1;s.seen.clear()}if(Math.hypot(P.x-s.x,P.y-s.y)<20)s.life=0}
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    for(const e of near(s.x,s.y,7)){
      if(s.seen.has(e))continue;s.seen.add(e);hit(e,s.dmg,s.tags,s.status);
      if(s.boom){const r=s.boom*(1+st('area'));ring(s.x,s.y,r,s.c);for(const v of near(s.x,s.y,r))if(v!==e)hit(v,s.dmg*.7,s.tags,s.status)}
      if(s.pierce--<=0){s.life=0;break}
    }
  }
  for(const s of G.foe){s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(Math.hypot(s.x-P.x,s.y-P.y)<P.r+5){G.hitFrom={x:s.x-s.vx,y:s.y-s.vy};hurt(s.dmg,null,s.from);s.t=0}}
  for(const z of G.zones){
    G.cur=z.src;z.t-=dt;
    if(z.follow){z.x=P.x;z.y=P.y}
    if(z.strike||z.hostile){
      if(z.t<=0){ring(z.x,z.y,z.r,z.c);G.fx.push({type:'flash',x:z.x,y:z.y,r:z.r,c:z.c,t:.2,max:.2});
        if(z.hostile){if(Math.hypot(P.x-z.x,P.y-z.y)<z.r+P.r*.5)G.hitFrom={x:z.x,y:z.y},hurt(z.dmg,null,z.from||'a blast from above')}
        else for(const e of near(z.x,z.y,z.r))hit(e,z.dmg,z.tags,z.status)}
    }else if(z.trap){
      if((z.arm-=dt)<=0&&near(z.x,z.y,24,1).length){z.t=0;ring(z.x,z.y,z.r,z.c);G.fx.push({type:'flash',x:z.x,y:z.y,r:z.r,c:z.c,t:.2,max:.2});for(const e of near(z.x,z.y,z.r))hit(e,z.dmg,z.tags,z.status)}
    }else if(z.totem){
      if(st('f_totemFollow')){const q=z.off+G.t*.8,k=Math.min(1,dt*3);z.x+=(P.x+Math.cos(q)*70-z.x)*k;z.y+=(P.y+Math.sin(q)*50-z.y)*k}
      if(z.t<=0&&st('f_totemBurst')){ring(z.x,z.y,150,z.c);G.fx.push({type:'flash',x:z.x,y:z.y,r:150,c:z.c,t:.25,max:.25});for(const e of near(z.x,z.y,150))hit(e,z.dmg*5,z.tags,{...z.status,knock:40})}
      else if((z.tick-=dt)<=0){z.tick=z.every/(1+haste()+st('totemRate'));
        if(z.totem==='spring'){if(Math.hypot(P.x-z.x,P.y-z.y)<z.sr*1.5){heal(z.heal);G.barrier=Math.max(G.barrier,Math.min(G.p.max*.15,G.barrier+1.5))}for(const e of near(z.x,z.y,z.sr*1.5))hit(e,z.dmg,z.tags,z.status)}
        else if(z.totem==='stone'){ring(z.x,z.y,46,z.c);for(const e of near(z.x,z.y,z.sr*1.4)){if(!e.boss){e.x+=(z.x-e.x)*.35;e.y+=(z.y-e.y)*.35}hit(e,z.dmg,z.tags,{stun:.5})}}
        else{const es=nearest(z.x,z.y,z.totem==='slam'?z.sr+10:z.r,z.totem==='zap'?4:1);
        if(es.length){if(z.totem==='bolt'){const a=Math.atan2(es[0].y-z.y,es[0].x-z.x);for(let k=0,m=1+(z.extra|0);k<m;k++){const q=a+(k-(m-1)/2)*.19;G.shots.push({x:z.x,y:z.y-24,vx:Math.cos(q)*400,vy:Math.sin(q)*400,speed:400,life:1,age:0,dmg:z.dmg,tags:z.tags,status:z.status,pierce:z.pierce,shape:'fire',c:z.c,seen:new Set,src:z.src})}}
          else if(z.totem==='zap')for(const e of es){G.fx.push({type:'bolt',pts:[[z.x,z.y-28],[e.x,e.y]],c:z.c,t:.15,max:.15});hit(e,z.dmg,z.tags,z.status)}
          else{ring(z.x,z.y,z.sr,z.c);for(const e of near(z.x,z.y,z.sr))hit(e,z.dmg,z.tags,{...z.status,knock:16})}}}}
    }else{z.tick-=dt;if(z.tick<=0){z.tick=z.every/(1+st('haste')*.5);for(const e of near(z.x,z.y,z.r))hit(e,z.dmg,z.tags,z.status)}}
  }
  G.cur='totemstorm';
  if(st('f_totemLink')&&(G.linkT-=dt)<=0){G.linkT=.4;const t=G.zones.filter(z=>z.totem&&z.t>0);
    if(t.length>1)for(let i=0;i<t.length;i++){const a=t[i],b=t[(i+1)%t.length],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
      if(len>500*500)continue;G.fx.push({type:'bolt',pts:[[a.x,a.y-28],[b.x,b.y-28]],c:'#9ae8ff',t:.2,max:.2});
      for(const e of G.enemies){if(e.dead)continue;const k=Math.max(0,Math.min(1,((e.x-a.x)*dx+(e.y-a.y)*dy)/len));if(Math.hypot(e.x-a.x-dx*k,e.y-a.y-dy*k)<e.r+20)hit(e,10+G.level*2.5,['Storm'])}
      if(t.length<3)break}}
  G.cur=null;
  // pickups
  const pr=75*(1+st('pickup'));
  for(const g of G.gems){
    const d=Math.hypot(P.x-g.x,P.y-g.y);
    if(d<pr)g.pull=true;
    if(g.pull){const s=Math.min(d,(g.vac?1300:420)*dt);g.x+=(P.x-g.x)/(d||1)*s;g.y+=(P.y-g.y)/(d||1)*s}
    if(d<18){g.got=1;
      if(g.magnet)magnet();
      else if(g.gear)takeGear(g.gear);
      else if(g.chest){G.chest=(G.chest||0)+1}
      else if(g.food){heal(P.max*.25);text(P.x,P.y-30,'+health','#7dff8a')}
      else{snd('gem');G.xp+=g.v*(1+st('xp'))*(G.event&&G.event.type==='bloodmoon'?2:1);while(G.xp>=G.need){G.xp-=G.need;G.level++;if(G.level<=6||G.level%2===0)G.pending++;else{add(G.boons,{dmg:.03,hpPct:.025});const was=G.p.max;recalc();G.p.hp+=Math.max(0,G.p.max-was);text(G.p.x,G.p.y-40,'Level '+G.level,'#ffe14a')}snd('level');ring(P.x,P.y,90,'#ffe14a');G.need=Math.floor(5+G.level*3.5+G.level*G.level*(G.level<15?.3:.3+(G.level-15)*.012));}}
    }
  }
  for(const t of G.texts){t.t-=dt;t.y-=30*dt}
  for(const f of G.fx){f.t-=dt;if(f.type==='bit'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=300*dt}}
  const live=v=>v.t>0;
  G.enemies=G.enemies.filter(e=>!e.dead);G.gems=G.gems.filter(g=>!g.got);
  G.shots=G.shots.filter(s=>s.life>0);G.foe=G.foe.filter(live);G.zones=G.zones.filter(live);G.fx=G.fx.filter(live);G.texts=G.texts.filter(live);
}
function checkUnlock(){
  if(heroCheck(G.p.cls)){persist();G.banner={s:CLASSES[G.p.cls].prestige.name+' unlocked!',t:4}}
}
function endRun(){
  if(G.banked)return G.banked;
  const m=meta(G.p.cls);
  const cxp=Math.round((G.kills*.5+G.t*1.5+G.bossDown*350+G.level*20+(G.won?1500:0))*(1+st('classXp'))*curDiff().reward*modMult()), embers=Math.floor((G.kills/15+G.t/10+G.bossDown*40+(G.won?200:0))*curDiff().reward*modMult());
  const from=m.level,pts=gainClassXp(G.p.cls,cxp),hero=heroCheck(G.p.cls);m.best=Math.max(m.best,Math.floor(G.t));SAVE.embers+=embers;persist();
  const score=scoreDaily();scoreEndless();clearRun();
  if(G.pet){SAVE.pets=SAVE.pets||{};SAVE.pets[G.pet.id]=petXp(G.pet.id)+Math.round(G.t)}
  const goals=checkGoals();persist();
  return G.banked={pts,embers,cxp,from,hero,goals,score};
}

/* ---- level-up cards ---- */
const RARITY=[['Common',1,'#c9c3b5'],['Rare',1.6,'#5aa9ff'],['Epic',2.4,'#c27bff']];
function rarity(){const r=Math.random()/(1+st('luck'));return r<.06?RARITY[2]:r<.28?RARITY[1]:RARITY[0]}
function cardPool(){
  const P=G.p,C=CLASSES[P.cls],out=[];
  const ids=Object.keys(ABILITIES).filter(k=>ABILITIES[k].cls===P.cls&&(!ABILITIES[k].hero||P.hero)&&(ABILITIES[k].hero||SAVE.sandbox||meta(P.cls).level>=skillGate(P.cls,k)));
  const slots=Object.keys(G.abil).filter(k=>!ABILITIES[k].hero).length;
  for(const id of ids){
    const A=ABILITIES[id],a=G.abil[id];
    if(!a){if(A.hero||slots<6)out.push({key:'a:'+id,w:A.hero?9:7,kind:A.hero?'Hero Ability':'New Ability',icon:A.icon,title:A.name,desc:A.desc,tags:A.tags,ascended:A.hero,do(){G.abil[id]={rank:1,cd:.2}}})}
    else if(a.rank<5){const r=rarity(),asc=P.hero&&C.prestige.asc[id];
      out.push({key:'a:'+id,w:9,kind:`Rank ${a.rank} → ${a.rank+1}`,icon:A.icon,title:A.name,desc:'Stronger'+(r[1]>1?`, plus ${Math.round((r[1]-1)*15)}% bonus damage`:'')+(asc?'. Ascended: '+asc:''),tags:A.tags,rar:r,ascended:!!asc,do(){a.rank++;a.bonus=(a.bonus||0)+(r[1]-1)*.15}})}
    else if(!a.evo&&A.evo&&G.relics[A.evo.relic])out.push({key:'e:'+id,w:400,kind:'EVOLUTION',icon:A.icon,title:A.evo.name,desc:A.evo.desc,tags:A.tags,rar:['Evolution',1,'#ffb020'],do(){a.evo=true}});
    if(a&&!a.evo&&a.rank>=5&&A.evo&&G.relics[A.evo.relic]){const B=altEvo(id);out.push({key:'e2:'+id,w:400,kind:'EVOLUTION',icon:A.icon,title:B.name,desc:B.desc,tags:A.tags,rar:['Evolution',1,'#4fe0ff'],do(){a.evo='b'}})}
  }
  for(const id in RELICS){
    const R=RELICS[id],n=G.relics[id]||0;
    if((R.lock&&!SAVE.ach[R.lock])||n>=R.max||(!n&&Object.keys(G.relics).length>=6))continue;
    const evoFor=Object.keys(G.abil).find(k=>ABILITIES[k].evo&&ABILITIES[k].evo.relic===id&&!G.abil[k].evo);
    out.push({key:'r:'+id,w:evoFor?4:2.4,kind:n?`Relic ${n} → ${n+1}`:'Relic',icon:R.icon,title:R.name,desc:describe(R.stats)+(evoFor&&!n?`. Evolves ${ABILITIES[evoFor].name} at rank 5`:''),tags:R.tags,do(){G.relics[id]=n+1}});
  }
  if(G.level>=5)for(const id in G.abil){
    const a=G.abil[id],A=ABILITIES[id],o=params(id);if(Object.keys(a.aug||{}).length>=(P.hero?3:2))continue;
    const opts=Object.keys(AUGMENTS).filter(k=>!(a.aug&&a.aug[k])&&AUGMENTS[k].ok(o));if(!opts.length)continue;
    const k=pick(opts);out.push({key:'g:'+id+k,w:1.6,kind:'Augment',icon:A.icon,title:AUGMENTS[k].name+' '+A.name,desc:AUGMENTS[k].desc+' for this run.',tags:A.tags,rar:['Augment',1,'#4fe0a0'],do(){(a.aug=a.aug||{})[k]=1}});
  }
  for(const [k,name,icon,s] of [['b1','Might','💪',{dmg:.08}],['b2','Celerity','💨',{haste:.06}],['b3','Fortitude','❤️',{hpPct:.1}],['b4','Ferocity','🎲',{crit:.04,critDmg:.08}]]){
    const q=rarity(),sc=Object.fromEntries(Object.entries(s).map(([n,v])=>[n,+(v*q[1]).toFixed(3)]));
    out.push({key:k,w:.7,kind:'Boon',icon,title:name,desc:describe(sc),tags:[],rar:q,do(){add(G.boons,sc)}});
  }
  classCards(out);
  const r=rarity();
  out.push({key:'talent',w:4,kind:'Talent Insight',icon:'✨',title:`+${r[1]>2?3:r[1]>1?2:1} Talent Point`,desc:'Spend in your talent trees for this run only.',tags:[],rar:r,do(){G.tempPoints+=r[1]>2?3:r[1]>1?2:1}});
  return out;
}
function drawCards(){
  const pool=cardPool().filter(c=>!G.banned[c.key]),out=[];
  if(G.locked){const i=pool.findIndex(c=>c.key===G.locked);if(i>=0)out.push(...pool.splice(i,1))}
  // evolutions are always offered, never left to chance
  for(let i=0;i<pool.length&&out.length<3;i++)if(pool[i].kind==='EVOLUTION')out.push(...pool.splice(i--,1));
  while(out.length<3&&pool.length){
    const total=pool.reduce((s,c)=>s+c.w,0);let r=Math.random()*total,i=0;
    for(;i<pool.length-1;i++){r-=pool[i].w;if(r<=0)break}
    out.push(pool.splice(i,1)[0]);
  }
  if(!out.length)out.push({key:'heal',kind:'Rest',icon:'🍖',title:'Feast',desc:'Restore 40% health',tags:[],do(){heal(G.p.max*.4)}});
  return out;
}
function ascend(){
  const C=CLASSES[G.p.cls];G.p.hero=true;G.heroAt=G.t;G.abil[C.prestige.grant]={rank:1,cd:.2};recalc();G.p.hp=G.p.max;
  ring(G.p.x,G.p.y,260,C.prestige.color);for(const e of near(G.p.x,G.p.y,260))hit(e,150,['Area'],{knock:120});
  G.banner={s:'You are now a '+C.prestige.name,t:3};
}
const FLAG_TEXT={f_totemFollow:'Totems move with you',f_totemLink:'Totems are linked by lightning',f_totemBurst:'Totems explode',f_dire:'Dire Bear',f_fluid:'Fluid shifting',f_twofold:'Thorn Dart in every form',f_burnSpread:'Burns spread on death',f_shatter:'More crit against chilled foes',f_thermal:'Frost hits burning foes much harder',f_killNova:'Slain foes may burst',f_dotCrit:'DoTs can crit',f_killHeal:'Kills heal you',f_rage:'More damage as health drops',f_bleedCrit:'Crits open wounds',f_echo:'Chance to cast twice',f_shards:'Kills gather soul shards',f_block:'Chance to block hits',f_secondWind:'Survive death once per run',f_chillAll:'Every hit chills',f_curseSpread:'Curses leap on death',f_holyHeal:'Holy hits sometimes heal',f_poisonSpread:'Poisons spread on death',f_overheal:'Excess healing becomes barrier'};
const STAT_NAMES={totemDmg:'totem damage',totemRate:'totem attack speed',totemCount:'totem per cast',formDmg:'form damage',dmgFull:'damage to healthy foes',healing:'healing',barrier:'barrier strength',zap:'chance to arc lightning',smite:'holy burst on crits',frenzy:'haste per recent kill',classXp:'class experience',dmg:'damage',haste:'haste',area:'area',crit:'crit chance',critDmg:'crit damage',hp:'health',hpPct:'max health',armor:'armor',speed:'move speed',pickup:'pickup range',xp:'experience',leech:'life leech',regen:'health/sec',proj:'projectile',dur:'effect duration',pierce:'pierce',execute:'execute threshold',exDmg:'damage to wounded foes',thorns:'thorns damage'};
function describe(s){
  return Object.entries(s).map(([k,v])=>{
    if(k.startsWith('f_'))return FLAG_TEXT[k];
    const n=k.startsWith('dmg_')?k.slice(4)+' damage':STAT_NAMES[k]||k;
    return '+'+(['armor','hp','regen','totemCount','proj','pierce','thorns','barrier'].includes(k)?v:+(v*100).toFixed(1)+'%')+' '+n}).join(', ');
}
