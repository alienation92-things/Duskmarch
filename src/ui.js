'use strict';
/* ===== UI, input, main loop ===== */
const $=id=>document.getElementById(id), menu=$('menu'), hud=$('hud');
let screen='hub', sel='warrior', tab=null, last=0;
const fmt=s=>`${s/60|0}:${String(s%60|0).padStart(2,'0')}`;
const tags=t=>t.map(x=>`<i class="tag" style="--c:${TAG_COLORS[x]}">${x}</i>`).join('');
function show(html,cls=''){menu.innerHTML=`<div class="panel ${cls}">${html}</div>`;menu.hidden=false;for(const el of menu.querySelectorAll('[data-spr]')){const s=SPR[el.dataset.spr][0],c=el.getContext('2d');c.clearRect(0,0,el.width,el.height);c.imageSmoothingEnabled=false;c.drawImage(s.s,0,0,el.width,el.height)}}
const hide=()=>{menu.hidden=true};

function hub(){
  screen='hub';G=null;hud.hidden=true;
  const C=CLASSES[sel],m=meta(sel),h=heroUnlocked(sel);
  show(`<h1>DUSKMARCH</h1><p class="sub">Hold the march until the Lord of Dusk falls.</p>
  <div class="classes">${Object.entries(CLASSES).map(([k,c])=>`<button class="cls ${k===sel?'on':''}" data-a="sel" data-v="${k}" style="--c:${c.color}"><canvas width="160" height="208" data-spr="${k}${heroUnlocked(k)?'+':''}"></canvas><b>${c.name}</b><small>Lv ${meta(k).level}${heroUnlocked(k)?' ★':''}</small></button>`).join('')}</div>
  <div class="box"><b style="color:${C.color}">${C.name}</b> ${C.blurb}<br><span class="dim">Starts with ${ABILITIES[C.start].name}.</span>
  <div class="cbar"><div style="width:${m.level>=MAX_CL?100:100*m.xp/clNeed(m.level)}%"></div></div>
  <small>Class level ${m.level} · ${m.level>=MAX_CL?'max':Math.floor(m.xp)+' / '+clNeed(m.level)+' XP'}${nextPerk(m.level)?`<br>Level ${nextPerk(m.level)[0]}: ${nextPerk(m.level)[1]}`:''}</small><br>
  <b style="color:${C.prestige.color}">Hero class: ${C.prestige.name}</b> ${h?'Unlocked. Ascend at run level 12.':'Reach class level 8 and slay a boss to unlock.'}<br><span class="dim">${C.prestige.desc}</span></div>
  <button class="big" data-a="start">Begin the March</button>
  <div class="row"><button data-a="talents">Talents (${m.points} pts)</button><button data-a="vault">Vault (${SAVE.embers} 🔥)</button></div>
  <div class="row"><button data-a="help">How to play</button><button data-a="sandbox">Sandbox: ${SAVE.sandbox?'ON':'off'}</button><button data-a="mute">Sound: ${SAVE.mute?'off':'on'}</button></div>`);
}
function talents(inRun){
  screen=inRun?'runTalents':'talents';
  const cls=inRun?G.p.cls:sel,m=meta(cls),temp=inRun?G.temp:null;
  const trees=treesFor(cls,inRun?G.p.hero:heroUnlocked(cls));
  if(!trees[tab])tab=Object.keys(trees)[0];
  const tree=trees[tab];
  const pts=inRun?G.tempPoints:m.points;
  show(`<h2>${CLASSES[cls].name} talents</h2><p class="sub">${pts} ${inRun?'run-only':'permanent'} point${pts===1?'':'s'}. 1 point per class level. Each tier needs 3 more points above it.</p>
  <div class="tabs">${Object.keys(trees).map(n=>`<button class="${n===tab?'on':''}" data-a="tab" data-v="${n}">${n} <small>${trees[n].reduce((s,x)=>s+rankOf(cls,x[0],temp),0)}</small></button>`).join('')}</div>
  <div class="tree">${[1,2,3,4,5,6,7].map(t=>{const ns=tree.filter(n=>n[1]===t);return ns.length?`<div class="tier">${ns.map(n=>{const [id,,name,max,stats,req,desc]=n,r=rankOf(cls,id,temp),ok=pts>0&&canLearn(cls,tree,n,temp);
    const key=n[7];return `<button class="node ${key?'key':''} ${r?'has':''} ${ok?'ok':''}" data-a="learn" data-v="${id}" ${ok?'':'aria-disabled="true"'}>${key?'<i>KEYSTONE</i>':''}<b>${name}</b><em>${r}/${max}</em>${key?`<strong>${key.text}</strong>`:''}<span>${desc||describe(stats)+(max>1?' per rank':'')}</span>${req?`<small>Requires ${tree.find(x=>x[0]===req)[2]}</small>`:''}</button>`}).join('')}</div>`:''}).join('')}</div>
  <div class="row">${inRun?'<button class="big" data-a="resume">Back to battle</button>':'<button data-a="respec">Reset (free)</button><button class="big" data-a="hub">Done</button>'}</div>`,'wide');
}
function vault(){
  screen='vault';
  show(`<h2>The Vault</h2><p class="sub">${SAVE.embers} embers. Upgrades apply to every class.</p><div class="tier col">${Object.entries(VAULT).map(([k,v])=>{const n=SAVE.vault[k]||0,cost=v.cost*(n+1);
  return `<button class="node ${n?'has':''} ${n<v.max&&SAVE.embers>=cost?'ok':''}" data-a="buy" data-v="${k}"><b>${v.name}</b><em>${n}/${v.max}</em><span>${v.desc} per rank</span><small>${n<v.max?cost+' embers':'Maxed'}</small></button>`}).join('')}</div><button class="big" data-a="hub">Done</button>`);
}
function help(){show(`<h2>How to play</h2><ul><li><b>Move</b> with WASD or arrows. On touch screens, drag anywhere.</li><li>Abilities <b>cast themselves</b>. Collect gems to level.</li><li>Max an ability (rank 5) while holding its partner relic to <b>evolve</b> it.</li><li>Tags on abilities and relics add up to <b>synergies</b>.</li><li>Every run earns <b>class XP</b>. Each class level gives a talent point and unlocks perks and skills.</li><li>Class level 8 plus a boss kill unlocks your <b>hero class</b>.</li><li><b>Sandbox</b> unlocks hero classes for testing.</li><li>Esc or ⏸ pauses. Keys 1–3 pick cards.</li></ul><button class="big" data-a="hub">Back</button>`)}

let cards=[],banishMode=false,openedAt=0;
function levelUp(chest){
  screen='cards';banishMode=false;G.fromChest=chest;cards=drawCards();openedAt=performance.now();sfx(660,.12);drawLevel();
}
function drawLevel(){
  show(`<h2>${G.fromChest?'Treasure!':'Level '+G.level}</h2><p class="sub">${banishMode?'Pick a card to banish for this run':'Choose one'}</p>
  <div class="cards">${cards.map((c,i)=>`<button class="card ${c.ascended?'asc':''}" data-a="card" data-v="${i}" style="--c:${c.rar?c.rar[2]:c.ascended?CLASSES[G.p.cls].prestige.color:'#c9c3b5'}"><span class="ico">${c.icon}</span><span><small>${c.kind}${c.rar&&c.rar[1]>1?' · '+c.rar[0]:''}</small><b>${c.title}</b><span>${c.desc}</span><span>${tags(c.tags)}</span></span></button>`).join('')}</div>
  <div class="row"><button data-a="reroll">Reroll (${G.rerolls})</button><button data-a="banish" class="${banishMode?'on':''}">Banish (${G.banishes})</button><button data-a="skip">Skip (+heal)</button></div>`);
}
function offerAscend(){
  screen='ascend';G.offeredAscend=G.level;const C=CLASSES[G.p.cls],Pr=C.prestige;
  show(`<h2 style="color:${Pr.color}">Ascension</h2><canvas class="portrait" width="160" height="208" data-spr="${G.p.cls}+"></canvas><p><b>Become a ${Pr.name}.</b> ${Pr.desc}</p><div class="box">${describe(Pr.stats)}<br>Gain <b>${ABILITIES[Pr.grant].name}</b> and new hero cards and talents.<br>${Object.values(Pr.asc).join(' · ')}</div><button class="big" data-a="ascend">Ascend</button><button data-a="later">Not yet</button>`);
}
function pause(){
  screen='pause';
  show(`<h2>Paused</h2><p class="sub">${G.p.hero?CLASSES[G.p.cls].prestige.name:CLASSES[G.p.cls].name} · Level ${G.level} · ${fmt(G.t)}</p>
  <div class="box"><b>Build</b><br>${Object.entries(G.abil).map(([k,a])=>`${ABILITIES[k].icon} ${a.evo?ABILITIES[k].evo.name:ABILITIES[k].name+' '+a.rank}`).join(' · ')}<br>${Object.entries(G.relics).map(([k,n])=>`${RELICS[k].icon} ${RELICS[k].name} ${n}`).join(' · ')}</div>
  <div class="box"><b>Synergies</b><br>${G.syn.map(([t,n,d])=>`<i class="tag" style="--c:${TAG_COLORS[t]}">${t} ${n}</i> ${d}`).join('<br>')||'<span class="dim">None yet. Stack matching tags.</span>'}<div>${Object.entries(tagCounts()).map(([t,n])=>`<i class="tag" style="--c:${TAG_COLORS[t]}">${t} ${n}</i>`).join('')}</div></div>
  <button class="big" data-a="resume">Resume</button><div class="row"><button data-a="runTalents">Talents (${G.tempPoints})</button><button data-a="quit">End run</button></div>`);
}
function over(){
  screen='over';const r=endRun();
  show(`<h2>${G.won?'Victory!':'You have fallen'}</h2><p class="sub">${fmt(G.t)} · Level ${G.level} · ${G.kills} slain · ${G.bossDown} boss${G.bossDown===1?'':'es'}</p><div class="box"><b>+${r.cxp} ${CLASSES[G.p.cls].name} XP</b><br>${r.pts?`Class level ${r.from} → ${meta(G.p.cls).level}: +${r.pts} talent point${r.pts>1?'s':''}<br>`:''}${r.hero?`<b>${CLASSES[G.p.cls].prestige.name} unlocked!</b><br>`:''}+${r.embers} embers</div><button class="big" data-a="start">March again</button><button data-a="hub">Return to camp</button>`);
}
function resume(){screen='run';hide();last=performance.now();resetInput()}

menu.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;
  const a=b.dataset.a,v=b.dataset.v;
  sfx(440,.04);
  if(a==='sel'){sel=v;tab=null;hub()}
  else if(a==='start'){newRun(sel);resize();hud.hidden=false;resume();hudUpdate()}
  else if(a==='talents'){tab=null;talents(false)}
  else if(a==='runTalents'){talents(true)}
  else if(a==='tab'){tab=v;talents(screen==='runTalents')}
  else if(a==='learn'){
    const inRun=screen==='runTalents',cls=inRun?G.p.cls:sel,m=meta(cls),tree=treesFor(cls,inRun?G.p.hero:heroUnlocked(cls))[tab],n=tree.find(x=>x[0]===v);
    if((inRun?G.tempPoints:m.points)>0&&canLearn(cls,tree,n,inRun?G.temp:null)){
      if(inRun){G.temp[v]=(G.temp[v]||0)+1;G.tempPoints--;recalc()}else{m.talents[v]=(m.talents[v]||0)+1;m.points--;persist()}
      talents(inRun);
    }
  }
  else if(a==='respec'){const m=meta(sel);m.points+=Object.values(m.talents).reduce((s,x)=>s+x,0);m.talents={};persist();talents(false)}
  else if(a==='vault')vault();
  else if(a==='buy'){const u=VAULT[v],n=SAVE.vault[v]||0,cost=u.cost*(n+1);if(n<u.max&&SAVE.embers>=cost){SAVE.embers-=cost;SAVE.vault[v]=n+1;persist()}vault()}
  else if(a==='help')help();
  else if(a==='hub')hub();
  else if(a==='sandbox'){SAVE.sandbox=!SAVE.sandbox;persist();hub()}
  else if(a==='mute'){SAVE.mute=!SAVE.mute;persist();hub()}
  else if(a==='card'){
    if(performance.now()-openedAt<350)return; // guard against accidental taps
    const c=cards[v];
    if(banishMode){G.banned[c.key]=1;G.banishes--;banishMode=false;cards=drawCards();drawLevel();return}
    c.do();recalc();closeCards();
  }
  else if(a==='reroll'){if(G.rerolls>0){G.rerolls--;cards=drawCards();drawLevel()}}
  else if(a==='banish'){if(G.banishes>0){banishMode=!banishMode;drawLevel()}}
  else if(a==='skip'){heal(G.p.max*.15);closeCards()}
  else if(a==='ascend'){ascend();resume()}
  else if(a==='later')resume();
  else if(a==='resume')resume();
  else if(a==='quit'){G.over=true;over()}
});
function closeCards(){if(G.fromChest)G.chest--;else G.pending--;resume()}
$('pauseBtn').onclick=()=>{if(screen==='run')pause()};

/* ---- input ---- */
const keys={};let stick=null;
function resetInput(){for(const k in keys)delete keys[k];stick=null;$('stick').hidden=true}
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(e.code==='Escape'||e.code==='KeyP'){if(screen==='run')pause();else if(screen==='pause')resume()}
  if(screen==='cards'&&/^Digit[123]$/.test(e.code)){const b=menu.querySelectorAll('.card')[e.code.slice(5)-1];if(b)b.click()}
  if(screen==='run'&&e.code.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keydown',e=>{const m=/^Digit([1-5])$/.exec(e.code);if(m&&screen==='run'&&shift([null,...Object.keys(FORMS)][m[1]-1]))hudUpdate()});
$('forms').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b&&screen==='run'&&shift(b.dataset.f||null))hudUpdate();e.preventDefault()});
$('forms').innerHTML=[['','🧝','Caster'],...Object.entries(FORMS).map(([k,f])=>[k,f.icon,f.name])].map(([k,i,n])=>`<button data-f="${k}">${i}<small>${n}</small></button>`).join('');
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{if(screen==='run')pause();resetInput()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='run')pause()});
cv.addEventListener('pointerdown',e=>{
  if(screen!=='run'||stick)return;
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';$('knob').style.transform='';
});
cv.addEventListener('pointermove',e=>{
  if(!stick||e.pointerId!==stick.id)return;
  let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const d=Math.hypot(dx,dy),max=48;
  if(d>max){stick.x+=dx/d*(d-max);stick.y+=dy/d*(d-max);dx=dx/d*max;dy=dy/d*max;const s=$('stick');s.style.left=stick.x+'px';s.style.top=stick.y+'px'}
  stick.dx=dx/max;stick.dy=dy/max;$('knob').style.transform=`translate(${dx}px,${dy}px)`;
});
for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,e=>{if(stick&&e.pointerId===stick.id){stick=null;$('stick').hidden=true}});

/* ---- tiny synth sounds ---- */
let ac=null;
function sfx(f,d){if(SAVE.mute)return;try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.value=.04;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}

/* ---- HUD & loop ---- */
let hudT=0;
function hudUpdate(){
  const P=G.p;
  const dr=P.cls==='druid';$('forms').hidden=!dr;$('hud').classList.toggle('shifter',dr);
  if(dr)for(const b of $('forms').children)b.classList.toggle('on',b.dataset.f===(P.form||''));
  $('xpfill').style.width=100*G.xp/G.need+'%';
  $('hpfill').style.width=100*P.hp/P.max+'%';
  $('hptext').textContent=`${Math.ceil(P.hp)} / ${P.max}`;
  $('lvl').textContent=`Lv ${G.level}`;$('hptext').textContent+=G.barrier>0?` (+${Math.ceil(G.barrier)})`:'';$('time').textContent=fmt(G.t);$('kills').textContent=`☠ ${G.kills}`;
  $('icons').innerHTML=Object.entries(G.abil).map(([k,a])=>`<span class="${a.evo?'evo':''}">${ABILITIES[k].icon}<b>${a.evo?'★':a.rank}</b></span>`).join('');
  $('synline').innerHTML=Object.entries(Object.fromEntries(G.syn.map(([t,n])=>[t,n]))).map(([t,n])=>`<i class="tag" style="--c:${TAG_COLORS[t]}">${t} ${n}</i>`).join('')+(P.hero&&st('f_shards')?` <i class="tag" style="--c:#3fe0bd">Souls ${Math.min(G.shards,200)}</i>`:'');
  const boss=G.enemies.find(e=>e.boss);
  $('boss').hidden=!boss;if(boss){$('bossname').textContent=boss.name;$('bossfill').style.width=Math.max(0,100*boss.hp/boss.max)+'%'}
  $('banner').textContent=G.banner?G.banner.s:'';
}
function axis(){
  let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  if(x||y){const d=Math.hypot(x,y);return[x/d,y/d]}
  if(stick){const d=Math.hypot(stick.dx,stick.dy);if(d<.12)return[0,0];return[stick.dx,stick.dy]}
  return[0,0];
}
function loop(now){
  const dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(G){
    if(screen==='run'){
      update(dt,...axis());
      if(G.over)over();
      else if(G.won&&!G.wonShown){G.wonShown=1;screen='won';show(`<h2>Victory!</h2><p>Vorlag has fallen.</p><button class="big" data-a="resume">Keep fighting (endless)</button><button data-a="quit">Claim rewards</button>`)}
      else if(G.chest>0){resetInput();levelUp(true)}
      else if(G.pending>0){resetInput();levelUp(false)}
      else if(!G.p.hero&&G.level>=12&&heroUnlocked(G.p.cls)&&G.level>=G.offeredAscend+(G.offeredAscend?3:0)){resetInput();offerAscend()}
      if((hudT-=dt)<=0){hudT=.1;hudUpdate()}
    }
    render();
  }
  requestAnimationFrame(loop);
}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({sel}));
function boot(d){if(d&&CLASSES[d.sel])sel=d.sel;buildSprites().then(()=>{buildGround();resize();hub();requestAnimationFrame(loop)})}
if(hot&&hot.ready)hot.ready(boot);else boot({});
