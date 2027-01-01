'use strict';
/* ===== Engine: state, stats, combat, spawning ===== */
const TAU=Math.PI*2, rand=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v, pick=a=>a[Math.random()*a.length|0];
let G=null;

const SAVE_KEY='duskmarch_v1';
const SAVE=Object.assign({embers:0,vault:{},cls:{},sandbox:false,mute:false},(()=>{try{return JSON.parse(localStorage.getItem(SAVE_KEY))||{}}catch(e){return {}}})());
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE))}catch(e){}}
function meta(c){const m=SAVE.cls[c]||(SAVE.cls[c]={points:3,talents:{},hero:false,best:0,bossKills:0});return m}
const heroUnlocked=c=>SAVE.sandbox||meta(c).hero;

/* ---- talents ---- */
function treesFor(c,withHero){const t=Object.assign({},CLASSES[c].trees);if(withHero)t[CLASSES[c].prestige.name]=CLASSES[c].prestige.tree;return t}
const rankOf=(c,id,temp)=>(meta(c).talents[id]||0)+((temp&&temp[id])||0);
function canLearn(c,tree,node,temp){
  const [id,tier,,max,,req]=node;
  if(rankOf(c,id,temp)>=max)return false;
  const below=tree.filter(n=>n[1]<tier).reduce((s,n)=>s+rankOf(c,n[0],temp),0);
  if(below<(tier-1)*2)return false;
  if(req&&!rankOf(c,req,temp))return false;
  return true;
}

/* ---- stats ---- */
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
  const tc=tagCounts();G.syn=[];
  for(const t in SYNERGIES)for(const [n,d,s] of SYNERGIES[t])if((tc[t]||0)>=n){add(S,s);G.syn.push([t,n,d])}
  if(P.hero)add(S,C.prestige.stats);
  G.S=S;
  const max=Math.round(C.hp*(1+(S.hpPct||0))+(S.hp||0));
  if(max>P.max)P.hp+=max-P.max;
  P.max=max;P.hp=Math.min(P.hp,max);
}
const st=k=>G.S[k]||0;

/* ---- run setup ---- */
function newRun(cls){
  const C=CLASSES[cls];
  G={t:0,p:{cls,x:0,y:0,hp:C.hp,max:C.hp,r:13,face:1,inv:0,hero:false,walk:0},abil:{},relics:{},boons:{},temp:{},tempPoints:0,
     level:1,xp:0,need:6,pending:0,enemies:[],shots:[],foe:[],zones:[],fx:[],texts:[],gems:[],minions:[],kills:0,bossDown:0,bossIdx:0,
     spawnT:0,eliteT:75,shards:0,rerolls:3,banishes:2,banned:{},over:false,paused:false,shake:0,wind:false,offeredAscend:0,won:false};
  G.abil[C.start]={rank:1,cd:.2};
  recalc();G.p.hp=G.p.max;
}

/* ---- ability numbers ---- */
function params(id){
  const A=ABILITIES[id],a=G.abil[id],n=a.rank-1,o={count:1,targets:1,jumps:0,pierce:0,time:0,r:0,...A};
  for(const k in A.per)o[k]=(o[k]||0)+A.per[k]*n;
  if(a.evo)Object.assign(o,A.evo.set);
  o.dmg*=1+(a.bonus||0);
  if(G.p.hero){ // prestige-modified versions
    if(id==='axe')o.bleed*=1.5;
    if(id==='headsman')o.count+=1;
    if(id==='firebolt')o.boom=Math.max(o.boom||0,55);
    if(id==='nova')o.cd*=.65;
    if(id==='arc')o.jumps+=3;
    if(id==='shadowbolt')o.homing=1;
    if(id==='blight')o.targets+=3;
    if(id==='doom')o.delay*=.5;
  }
  o.count=Math.floor(o.count);o.targets=Math.floor(o.targets);o.jumps=Math.floor(o.jumps);
  if(o.type==='bolt'||o.type==='summon')o.count+=st('proj')|0;
  o.r*=1+st('area');
  o.pierce=Math.floor(o.pierce)+(st('pierce')|0);
  return o;
}
function power(tags){
  let m=1+st('dmg');
  for(const t of tags)m+=st('dmg_'+t);
  if(st('f_rage'))m+=st('f_rage')*(1-G.p.hp/G.p.max);
  if(st('f_shards'))m+=Math.min(G.shards,200)*.002*st('f_shards');
  return m;
}

/* ---- damage & statuses ---- */
function text(x,y,s,c,big){if(G.texts.length>70)G.texts.shift();G.texts.push({x:x+rand(-6,6),y,s,c,t:.65,big})}
function hit(e,base,tags,o={}){
  if(e.dead)return;
  let m=power(tags),chilled=e.chill>0||e.freeze>0;
  if(e.hp<e.max*.35)m+=st('exDmg');
  if(tags.includes('Frost')&&e.dot.burn&&st('f_thermal'))m*=1+st('f_thermal');
  let cc=.05+st('crit')+(chilled?st('f_shatter'):0);
  const isDot=o.dot, crit=(!isDot||st('f_dotCrit'))&&Math.random()<cc;
  let d=base*m*(crit?1.6+st('critDmg'):1)*rand(.9,1.1);
  if(e.shield>0){const s=Math.min(e.shield,d);e.shield-=s;d-=s}
  e.hp-=d;e.flash=.08;
  if(!e.boss&&st('execute')&&e.hp>0&&e.hp<e.max*st('execute')){e.hp=0;text(e.x,e.y-20,'EXECUTE','#ff5252',1)}
  if(d>=1&&(!isDot||crit||Math.random()<.35))text(e.x,e.y-e.r,Math.round(d),crit?'#ffe14a':(TAG_COLORS[tags[0]]||'#fff'),crit);
  if(st('leech')&&!isDot)heal(Math.min(2,d*st('leech')));
  if(!isDot){
    if(o.burn)dot(e,'burn',o.burn,['Fire','DoT'],3);
    if(o.bleed)dot(e,'bleed',o.bleed,['Physical','Bleed','DoT'],4);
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
  e.dot[kind]={dps:old?Math.max(old.dps,dps):dps,t:old?Math.max(old.t,t):t,tags,tick:old?old.tick:.5};
}
function heal(v){G.p.hp=Math.min(G.p.max,G.p.hp+v)}
let chainDepth=0;
function kill(e){
  if(e.dead)return;e.dead=true;G.kills++;
  if(st('f_shards'))G.shards++;
  if(st('f_killHeal'))heal(1);
  for(let i=0;i<5&&G.fx.length<250;i++)G.fx.push({type:'bit',x:e.x,y:e.y,vx:rand(-90,90),vy:rand(-120,20),t:.4,c:e.color});
  if(e.boss){G.bossDown++;G.shake=.6;for(let i=0;i<30;i++)G.gems.push({x:e.x+rand(-70,70),y:e.y+rand(-70,70),v:e.xp/30});
    G.gems.push({x:e.x,y:e.y,chest:1});meta(G.p.cls).bossKills++;checkUnlock();if(e.final)G.won=true;}
  else{
    if(G.gems.length>350){const g=G.gems[Math.random()*G.gems.length|0];if(!g.chest&&!g.food)g.v+=e.xp}else G.gems.push({x:e.x,y:e.y,v:e.xp});
    if(e.elite)G.gems.push({x:e.x+20,y:e.y,chest:1});
    if(Math.random()<.006)G.gems.push({x:e.x,y:e.y,food:1});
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
  const P=G.p,A=ABILITIES[id],tg=A.tags,status={burn:o.burn,bleed:o.bleed,chill:o.chill,freeze:o.freeze,stun:o.stun};
  switch(o.type){
    case 'arc':{const e=nearest(P.x,P.y,o.r+60)[0];if(!e)return false;const a=Math.atan2(e.y-P.y,e.x-P.x);
      const swing=(off)=>{G.fx.push({type:'slash',x:P.x,y:P.y,a:a+off,arc:o.arc,r:o.r,c:o.color,t:.18,max:.18});
        for(const v of near(P.x,P.y,o.r)){let d=Math.atan2(v.y-P.y,v.x-P.x)-a-off;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<=o.arc/2)hit(v,o.dmg,tg,{...status,knock:10})}};
      swing(0);if(P.hero&&id==='cleave')swing(Math.PI);return true}
    case 'spin':G.zones.push({follow:1,x:P.x,y:P.y,r:o.r,t:o.time,tick:0,every:.3,dmg:o.dmg,tags:tg,status,c:o.color,style:id});return true;
    case 'nova':{ring(P.x,P.y,o.r,o.color);ring(P.x,P.y,o.r*.7,o.color);G.shake=Math.max(G.shake,.15);
      for(const v of near(P.x,P.y,o.r))hit(v,o.dmg,tg,{...status,knock:24});return true}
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
      const kind=tg.includes('Bleed')?'bleed':'blight';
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
function updateAbilities(dt){
  const P=G.p;
  for(const id in G.abil){
    const a=G.abil[id],o=params(id);
    if(o.type==='orbit'){
      a.ang=(a.ang||0)+dt*2.6;a.cd-=dt;
      a.pts=[];for(let i=0;i<o.count;i++){const q=a.ang+i*TAU/o.count;a.pts.push([P.x+Math.cos(q)*o.r,P.y+Math.sin(q)*o.r*.85,q])}
      if(a.cd<=0){a.cd=o.cd/(1+st('haste'));const done=new Set;for(const [x,y] of a.pts)for(const e of near(x,y,16))if(!done.has(e)){done.add(e);hit(e,o.dmg,o.tags,{burn:o.burn,bleed:o.bleed})}}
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
          m.cd=o.cd/(1+st('haste'));
          if(o.ranged){const q=Math.atan2(e.y-m.y,e.x-m.x);G.shots.push({x:m.x,y:m.y-6,vx:Math.cos(q)*380,vy:Math.sin(q)*380,speed:380,life:1,age:0,dmg:o.dmg,tags:o.tags,status:{burn:o.burn},pierce:st('pierce')|0,shape:'fire',c:o.color,seen:new Set})}
          else{G.fx.push({type:'slash',x:m.x,y:m.y,a:Math.atan2(e.y-m.y,e.x-m.x),arc:2,r:38,c:o.color,t:.15,max:.15});for(const v of near(m.x,m.y,38))hit(v,o.dmg,o.tags)}
        }
      }
      continue;
    }
    a.cd-=dt;
    if(a.cd<=0){
      if(cast(id,o)){a.cd=o.cd/(1+st('haste'));if(st('f_echo')&&o.type!=='drain'&&Math.random()<st('f_echo'))a.cd=.18}
      else a.cd=.2;
    }
  }
}

/* ---- spawning ---- */
function spawnEnemy(key,elite){
  const E=ENEMIES[key],a=rand(0,TAU),d=G.viewR+rand(20,90),m=G.t/60;
  const hp=E.hp*(1+m*.28+m*m*.035)*(elite?9:1);
  const e={key,x:G.p.x+Math.cos(a)*d,y:G.p.y+Math.sin(a)*d,hp,max:hp,spd:E.spd*rand(.9,1.1),dmg:E.dmg*(1+m*.09),r:E.r*(elite?1.6:1),xp:E.xp*(elite?8:1),color:E.color,ranged:E.ranged,bomber:E.bomber,dot:{},chill:0,freeze:0,flash:0,cd:rand(1,3),elite,shield:0};
  if(elite){e.affix=pick(['Shielded','Swift','Vampiric']);if(e.affix==='Shielded')e.shield=hp*.5;if(e.affix==='Swift')e.spd*=1.5}
  G.enemies.push(e);
}
function spawnBoss(B){
  const a=rand(0,TAU);
  G.enemies.push({key:'boss',boss:1,final:B.final,name:B.name,x:G.p.x+Math.cos(a)*G.viewR,y:G.p.y+Math.sin(a)*G.viewR,hp:B.hp,max:B.hp,spd:B.spd,dmg:B.dmg,r:B.r,xp:B.hp/25,color:B.color,dot:{},chill:0,freeze:0,flash:0,cd:3,shield:0,pattern:0});
  G.banner={s:B.name+' approaches!',t:3};G.shake=.5;
}
function spawner(dt){
  const B=BOSSES[G.bossIdx];
  if(B&&G.t>=B.at){spawnBoss(B);G.bossIdx++}
  G.spawnT-=dt;G.eliteT-=dt;
  const avail=Object.keys(ENEMIES).filter(k=>ENEMIES[k].from<=G.t);
  if(G.spawnT<=0&&G.enemies.length<340){
    G.spawnT=Math.max(.35,1.2-G.t/600);
    const n=1+Math.floor(G.t/50)+(G.t>45&&G.t%60>50?3:0);
    const total=avail.reduce((s,k)=>s+ENEMIES[k].w,0);
    for(let i=0;i<n;i++){let r=Math.random()*total;for(const k of avail){r-=ENEMIES[k].w;if(r<=0){spawnEnemy(k);break}}}
  }
  if(G.eliteT<=0){G.eliteT=55;spawnEnemy(pick(avail),true);G.banner={s:'An elite hunts you',t:2}}
}
function hurt(v,src){
  const P=G.p;if(P.inv>0||G.over)return;
  P.inv=.45;
  if(st('f_block')&&Math.random()<st('f_block')){text(P.x,P.y-30,'BLOCK','#9fd0ff');return}
  const d=Math.max(1,v*(40/(40+st('armor')*2.5)));
  P.hp-=d;G.shake=Math.max(G.shake,.2);text(P.x,P.y-30,'-'+Math.round(d),'#ff6b6b',1);
  if(src){if(st('thorns'))hit(src,st('thorns'),['Physical']);if(src.affix==='Vampiric')src.hp=Math.min(src.max,src.hp+d*8)}
  if(P.hp<=0){
    if(st('f_secondWind')&&!G.wind){G.wind=true;P.hp=P.max/2;P.inv=2;ring(P.x,P.y,200,'#ffe14a');for(const e of near(P.x,P.y,200))hit(e,80,['Area'],{knock:90});G.banner={s:'Last Stand!',t:2}}
    else{P.hp=0;G.over=true}
  }
}
function foeShot(x,y,a,s,dmg){G.foe.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,dmg,t:4})}

function update(dt,mx,my){
  const P=G.p;
  G.t+=dt;P.inv-=dt;G.shake=Math.max(0,G.shake-dt*1.5);
  if(G.banner&&(G.banner.t-=dt)<=0)G.banner=null;
  const spd=CLASSES[P.cls].speed*(1+st('speed'));
  P.x+=mx*spd*dt;P.y+=my*spd*dt;
  if(mx)P.face=mx>0?1:-1;
  P.walk=(mx||my)?P.walk+dt*10:0;
  if(st('regen'))heal(st('regen')*dt);
  spawner(dt);
  // enemies
  const grid=new Map();
  for(const e of G.enemies){
    e.flash-=dt;
    for(const k in e.dot){const d=e.dot[k];d.t-=dt;d.tick-=dt;
      if(d.tick<=0){d.tick+=.5;hit(e,d.dps*.5,d.tags,{dot:1})}
      if(d.t<=0){delete e.dot[k];if(e.curse&&e.curse.kind===k)e.curse=null}}
    if(e.dead)continue;
    const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;
    if(e.freeze>0)e.freeze-=dt;
    else{
      e.chill-=dt;const s=e.spd*(e.chill>0?.55:1);
      const hold=e.ranged&&d<230;
      if(!hold){e.x+=dx/d*s*dt;e.y+=dy/d*s*dt}
      e.cd-=dt;
      if(e.ranged&&e.cd<=0&&d<420){e.cd=2.6;foeShot(e.x,e.y,Math.atan2(dy,dx),170,e.dmg)}
      if(e.boss&&e.cd<=0){
        e.cd=3.4;e.pattern++;
        if(e.pattern%3===0){const n=14+G.bossDown*6;for(let i=0;i<n;i++)foeShot(e.x,e.y,i*TAU/n+e.pattern,150,e.dmg*.7)}
        else if(e.pattern%3===1)G.zones.push({hostile:1,x:P.x,y:P.y,r:105,t:1.1,max:1.1,dmg:e.dmg*1.4,c:'#ff3b3b'});
        else for(let i=0;i<6&&G.enemies.length<340;i++){spawnEnemy('imp');const m=G.enemies[G.enemies.length-1];m.x=e.x+rand(-60,60);m.y=e.y+rand(-60,60)}
      }
      if(d>G.viewR*2.2){e.x=P.x+dx/d*G.viewR*1.05;e.y=P.y+dy/d*G.viewR*1.05}
    }
    if(d<e.r+P.r){
      if(e.bomber){ring(e.x,e.y,55,'#ff7a2d');hurt(e.dmg,e);e.dead=true}
      else if(e.freeze<=0)hurt(e.dmg,e);
    }
    const key=((e.x/44)|0)+','+((e.y/44)|0);let c=grid.get(key);if(!c)grid.set(key,c=[]);c.push(e);
  }
  for(const c of grid.values())for(let i=0;i<c.length;i++)for(let j=i+1;j<Math.min(c.length,i+6);j++){
    const a=c[i],b=c[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,o=(a.r+b.r)*.85-d;
    if(o>0){const px=dx/d*o*.5,py=dy/d*o*.5;if(!a.boss){a.x-=px;a.y-=py}if(!b.boss){b.x+=px;b.y+=py}}
  }
  updateAbilities(dt);
  // projectiles
  for(const s of G.shots){
    s.age+=dt;s.life-=dt;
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
  for(const s of G.foe){s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(Math.hypot(s.x-P.x,s.y-P.y)<P.r+5){hurt(s.dmg);s.t=0}}
  for(const z of G.zones){
    z.t-=dt;
    if(z.follow){z.x=P.x;z.y=P.y}
    if(z.strike||z.hostile){
      if(z.t<=0){ring(z.x,z.y,z.r,z.c);G.fx.push({type:'flash',x:z.x,y:z.y,r:z.r,c:z.c,t:.2,max:.2});
        if(z.hostile){if(Math.hypot(P.x-z.x,P.y-z.y)<z.r+P.r*.5)hurt(z.dmg)}
        else for(const e of near(z.x,z.y,z.r))hit(e,z.dmg,z.tags,z.status)}
    }else{z.tick-=dt;if(z.tick<=0){z.tick=z.every/(1+st('haste')*.5);for(const e of near(z.x,z.y,z.r))hit(e,z.dmg,z.tags,z.status)}}
  }
  // pickups
  const pr=75*(1+st('pickup'));
  for(const g of G.gems){
    const d=Math.hypot(P.x-g.x,P.y-g.y);
    if(d<pr)g.pull=true;
    if(g.pull){const s=Math.min(d,(420)*dt);g.x+=(P.x-g.x)/(d||1)*s;g.y+=(P.y-g.y)/(d||1)*s}
    if(d<18){g.got=1;
      if(g.chest){G.chest=(G.chest||0)+1}
      else if(g.food){heal(P.max*.25);text(P.x,P.y-30,'+health','#7dff8a')}
      else{G.xp+=g.v*(1+st('xp'));while(G.xp>=G.need){G.xp-=G.need;G.level++;G.pending++;G.need=Math.floor(5+G.level*3.5+G.level*G.level*.3);if(G.level>=12)checkUnlock()}}
    }
  }
  for(const t of G.texts){t.t-=dt;t.y-=30*dt}
  for(const f of G.fx){f.t-=dt;if(f.type==='bit'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=300*dt}}
  const live=v=>v.t>0;
  G.enemies=G.enemies.filter(e=>!e.dead);G.gems=G.gems.filter(g=>!g.got);
  G.shots=G.shots.filter(s=>s.life>0);G.foe=G.foe.filter(live);G.zones=G.zones.filter(live);G.fx=G.fx.filter(live);G.texts=G.texts.filter(live);
}
function checkUnlock(){
  const m=meta(G.p.cls);
  if(!m.hero&&G.level>=12&&G.bossDown>=1){m.hero=true;persist();G.banner={s:CLASSES[G.p.cls].prestige.name+' unlocked!',t:4}}
}
function endRun(){
  if(G.banked)return G.banked;
  const m=meta(G.p.cls);
  const pts=Math.floor(G.level/4)+G.bossDown*2, embers=Math.floor(G.kills/15+G.t/10+G.bossDown*40+(G.won?200:0));
  m.points+=pts;m.best=Math.max(m.best,Math.floor(G.t));SAVE.embers+=embers;persist();
  return G.banked={pts,embers};
}

/* ---- level-up cards ---- */
const RARITY=[['Common',1,'#c9c3b5'],['Rare',1.6,'#5aa9ff'],['Epic',2.4,'#c27bff']];
function rarity(){const r=Math.random()/(1+st('luck'));return r<.06?RARITY[2]:r<.28?RARITY[1]:RARITY[0]}
function cardPool(){
  const P=G.p,C=CLASSES[P.cls],out=[];
  const ids=Object.keys(ABILITIES).filter(k=>ABILITIES[k].cls===P.cls&&(!ABILITIES[k].hero||P.hero));
  const slots=Object.keys(G.abil).filter(k=>!ABILITIES[k].hero).length;
  for(const id of ids){
    const A=ABILITIES[id],a=G.abil[id];
    if(!a){if(A.hero||slots<5)out.push({key:'a:'+id,w:A.hero?9:7,kind:A.hero?'Hero Ability':'New Ability',icon:A.icon,title:A.name,desc:A.desc,tags:A.tags,ascended:A.hero,do(){G.abil[id]={rank:1,cd:.2}}})}
    else if(a.rank<5){const r=rarity(),asc=P.hero&&C.prestige.asc[id];
      out.push({key:'a:'+id,w:9,kind:`Rank ${a.rank} → ${a.rank+1}`,icon:A.icon,title:A.name,desc:'Stronger'+(r[1]>1?`, plus ${Math.round((r[1]-1)*15)}% bonus damage`:'')+(asc?'. Ascended: '+asc:''),tags:A.tags,rar:r,ascended:!!asc,do(){a.rank++;a.bonus=(a.bonus||0)+(r[1]-1)*.15}})}
    else if(!a.evo&&A.evo&&G.relics[A.evo.relic])out.push({key:'e:'+id,w:60,kind:'EVOLUTION',icon:A.icon,title:A.evo.name,desc:A.evo.desc,tags:A.tags,rar:['Evolution',1,'#ffb020'],do(){a.evo=true}});
  }
  for(const id in RELICS){
    const R=RELICS[id],n=G.relics[id]||0;
    if(n>=R.max||(!n&&Object.keys(G.relics).length>=6))continue;
    const evoFor=Object.keys(G.abil).find(k=>ABILITIES[k].evo&&ABILITIES[k].evo.relic===id&&!G.abil[k].evo);
    out.push({key:'r:'+id,w:evoFor?4:2.4,kind:n?`Relic ${n} → ${n+1}`:'Relic',icon:R.icon,title:R.name,desc:describe(R.stats)+(evoFor&&!n?`. Evolves ${ABILITIES[evoFor].name} at rank 5`:''),tags:R.tags,do(){G.relics[id]=n+1}});
  }
  const r=rarity();
  out.push({key:'talent',w:4,kind:'Talent Insight',icon:'✨',title:`+${r[1]>2?3:r[1]>1?2:1} Talent Point`,desc:'Spend in your talent trees for this run only.',tags:[],rar:r,do(){G.tempPoints+=r[1]>2?3:r[1]>1?2:1}});
  return out;
}
function drawCards(){
  const pool=cardPool().filter(c=>!G.banned[c.key]),out=[];
  while(out.length<3&&pool.length){
    const total=pool.reduce((s,c)=>s+c.w,0);let r=Math.random()*total,i=0;
    for(;i<pool.length-1;i++){r-=pool[i].w;if(r<=0)break}
    out.push(pool.splice(i,1)[0]);
  }
  if(!out.length)out.push({key:'heal',kind:'Rest',icon:'🍖',title:'Feast',desc:'Restore 40% health',tags:[],do(){heal(G.p.max*.4)}});
  return out;
}
function ascend(){
  const C=CLASSES[G.p.cls];G.p.hero=true;G.abil[C.prestige.grant]={rank:1,cd:.2};recalc();G.p.hp=G.p.max;
  ring(G.p.x,G.p.y,260,C.prestige.color);for(const e of near(G.p.x,G.p.y,260))hit(e,150,['Area'],{knock:120});
  G.banner={s:'You are now a '+C.prestige.name,t:3};
}
const STAT_NAMES={dmg:'damage',haste:'haste',area:'area',crit:'crit chance',critDmg:'crit damage',hp:'health',hpPct:'max health',armor:'armor',speed:'move speed',pickup:'pickup range',xp:'experience',leech:'life leech',regen:'health/sec',proj:'projectile',dur:'effect duration',pierce:'pierce',execute:'execute threshold',exDmg:'damage to wounded foes',thorns:'thorns damage'};
function describe(s){
  return Object.entries(s).map(([k,v])=>{
    const n=k.startsWith('dmg_')?k.slice(4)+' damage':STAT_NAMES[k]||k;
    return '+'+(['armor','hp','regen','proj','pierce','thorns'].includes(k)?v:+(v*100).toFixed(1)+'%')+' '+n}).join(', ');
}
