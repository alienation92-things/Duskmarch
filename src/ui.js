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
  show(`<h1>DUSKMARCH</h1><p class="sub">Hold the march until its last boss falls.</p>
  <div class="row maps">${Object.entries(MAPS).map(([k,v])=>`<button class="${(SAVE.map||'march')===k?'on':''}" data-a="map" data-v="${k}"><b>${v.name}</b><small>${v.desc}</small></button>`).join('')}</div>
  <div class="row">${Object.entries(DIFFS).filter(([k,v])=>!v.torment).map(([k,v])=>`<button class="${(SAVE.diff||'normal')===k?'on':''}" data-a="diff" data-v="${k}">${v.name}${v.reward>1?` <small>+${Math.round((v.reward-1)*100)}% rewards</small>`:''}</button>`).join('')}</div>
  <div class="classes">${Object.entries(CLASSES).map(([k,c])=>`<button class="cls ${k===sel?'on':''}" data-a="sel" data-v="${k}" style="--c:${c.color}"><canvas width="160" height="208" data-spr="${k}${heroUnlocked(k)?'+':''}"></canvas><b>${c.name}</b><small>Lv ${meta(k).level}${heroUnlocked(k)?' ★':''}</small></button>`).join('')}</div>
  <div class="box"><b style="color:${C.color}">${C.name}</b> ${C.blurb}<br><span class="dim">Starts with ${ABILITIES[C.start].name}.</span>
  <div class="cbar"><div style="width:${m.level>=MAX_CL?100:100*m.xp/clNeed(m.level)}%"></div></div>
  <small>Class level ${m.level} · ${m.level>=MAX_CL?'max':Math.floor(m.xp)+' / '+clNeed(m.level)+' XP'}${nextPerk(m.level)?`<br>Level ${nextPerk(m.level)[0]}: ${nextPerk(m.level)[1]}`:''}</small><br>
  <div class="skins">${HEROES[sel].map((H,i)=>`<div><canvas class="skin${(H.myth?mythUnlocked(sel):h)?'':' locked'}" width="88" height="112" data-spr="${heroSkin(sel,i)}"></canvas><small style="color:${H.color}">${H.name}</small></div>`).join('')}</div><b>Hero classes: ${HEROES[sel].filter(H=>!H.myth).map(H=>`<span style="color:${H.color}">${H.name}</span>`).join(', ')}</b> ${h?'Unlocked. Pick one at run level 12.':'Reach class level 8 and slay a boss to unlock.'}<br><b style="color:#ffb020">Legendary: ${HEROES[sel][3].name}</b> ${mythUnlocked(sel)?'Unlocked.':MYTH_HOW}</div>
  <div class="row pets">${[['','🚫','No pet'],...Object.entries(PETS).map(([k,v])=>[k,v.icon,v.name])].map(([k,i,n])=>`<button class="${(SAVE.pet||'')===k?'on':''}" data-a="pet" data-v="${k}">${i}<small>${n}${k?' '+petLevel(k):''}</small></button>`).join('')}</div>
  ${PETS[SAVE.pet]?`<p class="sub">${PETS[SAVE.pet].desc}. It levels up as you play.</p>`:''}
  ${extraHub()}
  <button class="big" data-a="start">Begin the March</button>
  ${(d=>`<button class="daily" data-a="daily"><b>Daily challenge: ${TWISTS[d.twist].name}</b><small>${CLASSES[d.cls].name} · ${MAPS[d.map].name} · ${TWISTS[d.twist].desc}${dailyBest()?' · Best '+dailyBest():''}</small></button>`)(daily())}
  <div class="row"><button data-a="talents">Talents (${m.points} pts)</button><button data-a="vault">Vault (${SAVE.embers} 🔥)</button></div>
  ${weeklyButton()}
  <div class="row"><button data-a="goals">Goals</button><button data-a="backup">Backup</button><button data-a="help">How to play</button><button data-a="sandbox">Sandbox: ${SAVE.sandbox?'ON':'off'}</button><button data-a="settings">Settings</button></div>`);
}
let picked=null;
function talents(inRun){
  const old=menu.scrollTop,same=screen===(inRun?'runTalents':'talents');
  screen=inRun?'runTalents':'talents';
  const cls=inRun?G.p.cls:sel,m=meta(cls),temp=inRun?G.temp:null;
  const trees=treesFor(cls,inRun?G.p.hero:heroUnlocked(cls));
  if(!trees[tab])tab=Object.keys(trees)[0];
  const tree=trees[tab];
  const pts=inRun?G.tempPoints:m.points;
  if(!tree.some(n=>n[0]===picked))picked=(tree.find(n=>pts>0&&canLearn(cls,tree,n,temp))||tree[0])[0];
  const text=n=>n[6]||describe(n[4])+(n[3]>1?' per rank':'');
  const [id,tier,name,max,,req]=tree.find(n=>n[0]===picked),node=tree.find(n=>n[0]===picked),r=rankOf(cls,id,temp),ok=pts>0&&canLearn(cls,tree,node,temp),key=node[7];
  const why=r>=max?'Maxed':!pts?'No points left':req&&!rankOf(cls,req,temp)?'Learn '+tree.find(x=>x[0]===req)[2]+' first':'Spend '+(tier-1)*3+' points in earlier tiers first';
  show(`<h2>${CLASSES[cls].name} talents</h2><p class="sub">${pts} ${inRun?'run-only':'permanent'} point${pts===1?'':'s'} · tap a talent</p>
  <div class="tabs">${Object.keys(trees).map(n=>`<button class="${n===tab?'on':''}" data-a="tab" data-v="${n}">${n} <small>${trees[n].reduce((s,x)=>s+rankOf(cls,x[0],temp),0)}</small></button>`).join('')}</div>
  <div class="graph"><svg></svg>${[1,2,3,4,5,6,7].map(t=>{const ns=tree.filter(n=>n[1]===t);return ns.length?`<div class="tier">${ns.map(n=>{const rr=rankOf(cls,n[0],temp),can=pts>0&&canLearn(cls,tree,n,temp);
    return `<button class="tal ${n[7]?'key':''} ${rr?'has':''} ${can?'ok':''} ${n[0]===picked?'sel':''}" data-a="pickTal" data-v="${n[0]}"><b>${n[2]}</b><em>${rr}/${n[3]}</em></button>`}).join('')}</div>`:''}).join('')}</div>
  <div class="dock"><div class="info">${key?'<i>KEYSTONE</i>':''}<b>${name} ${r}/${max}</b>${key?`<strong>${key.text}</strong>`:''}<span>${text(node)}</span></div>
  <button class="big" data-a="learn" data-v="${id}" ${ok?'':'disabled'}>${ok?'Learn':why}</button>
  <div class="row">${inRun?'<button data-a="resume">Back to battle</button>':'<button data-a="respec">Reset all (free)</button><button data-a="hub">Done</button>'}</div></div>`,'wide');
  if(!inRun)menu.querySelector('.panel').insertAdjacentHTML('beforeend',loadoutBar(cls));
  if(same)menu.scrollTop=old;
  // lines from each talent to the one it requires
  const box=menu.querySelector('.graph'),svg=box.querySelector('svg'),at=k=>box.querySelector(`[data-v="${k}"]`),B=box.getBoundingClientRect();
  svg.innerHTML=tree.filter(n=>n[5]).map(n=>{const a=at(n[5]).getBoundingClientRect(),b=at(n[0]).getBoundingClientRect();
    return `<line x1="${a.x+a.width/2-B.x}" y1="${a.bottom-B.y}" x2="${b.x+b.width/2-B.x}" y2="${b.y-B.y}" stroke="${rankOf(cls,n[5],temp)?'#ffd76a':'#5a4c74'}" stroke-width="3"/>`}).join('');
}
function vault(){
  screen='vault';
  show(`<h2>The Vault</h2><p class="sub">${SAVE.embers} embers. Upgrades apply to every class.</p><div class="tier col">${Object.entries(VAULT).map(([k,v])=>{const n=SAVE.vault[k]||0,cost=v.cost*(n+1);
  return `<button class="node ${n?'has':''} ${n<v.max&&SAVE.embers>=cost?'ok':''}" data-a="buy" data-v="${k}"><b>${v.name}</b><em>${n}/${v.max}</em><span>${v.desc} per rank</span><small>${n<v.max?cost+' embers':'Maxed'}</small></button>`}).join('')}</div><button class="big" data-a="hub">Done</button>`);
}
function help(){show(`<h2>How to play</h2><ul><li><b>Move</b> with WASD or arrows. On touch screens, drag anywhere.</li><li>Abilities <b>cast themselves</b>. Collect gems to level.</li><li>Max an ability (rank 5) while holding its partner relic to <b>evolve</b> it.</li><li>Tags on abilities and relics add up to <b>synergies</b>.</li><li>Every run earns <b>class XP</b>. Each class level gives a talent point and unlocks perks and skills.</li><li>Class level 8 plus a boss kill unlocks your <b>hero class</b>.</li><li><b>Sandbox</b> unlocks hero classes for testing.</li><li><b>Dodge</b> with Space or the 💨 button.</li><li>Elites and bosses drop <b>gear</b> that changes your skills.</li><li>Esc or ⏸ pauses. Keys 1–3 pick cards.</li></ul><button class="big" data-a="hub">Back</button>`)}

let cards=[],banishMode=false,openedAt=0;
function levelUp(chest){
  screen='cards';banishMode=false;G.fromChest=chest;cards=drawCards();openedAt=performance.now();snd('event');drawLevel();
}
function drawLevelOld(){
  show(`<h2>${G.fromChest?'Treasure!':'Level '+G.level}</h2><p class="sub">${banishMode?'Pick a card to banish for this run':'Choose one'}</p>
  <div class="cards">${cards.map((c,i)=>`<button class="card ${c.ascended?'asc':''}" data-a="card" data-v="${i}" style="--c:${c.rar?c.rar[2]:c.ascended?CLASSES[G.p.cls].prestige.color:'#c9c3b5'}"><span class="ico">${c.icon}</span><span><small>${c.kind}${c.rar&&c.rar[1]>1?' · '+c.rar[0]:''}</small><b>${c.title}</b><span>${c.desc}</span><span>${tags(c.tags)}</span></span></button>`).join('')}</div>
  <div class="row"><button data-a="reroll">Reroll (${G.rerolls})</button><button data-a="banish" class="${banishMode?'on':''}">Banish (${G.banishes})</button><button data-a="skip">Skip (+heal)</button></div>`);
}
function offerAscend(){
  screen='ascend';G.offeredAscend=G.level;const C=CLASSES[G.p.cls],Pr=C.prestige;
  show(`<h2 style="color:${Pr.color}">Ascension</h2><canvas class="portrait" width="160" height="208" data-spr="${G.p.cls}+"></canvas><p><b>Become a ${Pr.name}.</b> ${Pr.desc}</p><div class="box">${describe(Pr.stats)}<br>Gain <b>${ABILITIES[Pr.grant].name}</b> and new hero cards and talents.<br><b style="color:#ff8a7a">The march answers: foes grow much stronger.</b><br>${Object.values(Pr.asc).join(' · ')}</div><button class="big" data-a="ascend">Ascend</button><button data-a="later">Not yet</button>`);
}
function pause(){
  screen='pause';
  show(`<h2>Paused</h2><p class="sub">${G.p.hero?CLASSES[G.p.cls].prestige.name:CLASSES[G.p.cls].name} · Level ${G.level} · ${fmt(G.t)}</p>
  <div class="box"><b>Build</b><br>${Object.entries(G.abil).map(([k,a])=>`${ABILITIES[k].icon} ${a.evo?evoName(k,a):ABILITIES[k].name+' '+a.rank}`).join(' · ')}<br>${Object.entries(G.relics).map(([k,n])=>`${RELICS[k].icon} ${RELICS[k].name} ${n}`).join(' · ')}</div>
  <div class="box"><b>Synergies</b><br>${G.syn.map(([t,n,d])=>`<i class="tag" style="--c:${TAG_COLORS[t]}">${t} ${n}</i> ${d}`).join('<br>')||'<span class="dim">None yet. Stack matching tags.</span>'}<div>${Object.entries(tagCounts()).map(([t,n])=>`<i class="tag" style="--c:${TAG_COLORS[t]}">${t} ${n}</i>`).join('')}</div></div>
  ${Object.keys(G.gear).length?`<div class="box"><b>Gear</b><br>${Object.keys(G.gear).map(k=>`${GEAR[k].icon} <b style="color:${GEAR_RARITY[G.gear[k]][1]}">${GEAR[k].name}</b>: ${GEAR[k].desc}${G.gearRoll[k]?'. '+describe(G.gearRoll[k].stats):''}`).join('<br>')}</div>`:''}
  ${Object.keys(G.bossRelics).length?`<div class="box"><b>Spoils</b><br>${Object.keys(G.bossRelics).map(k=>`${BOSS_RELICS[k].icon} <b>${BOSS_RELICS[k].name}</b>: ${BOSS_RELICS[k].desc}`).join('<br>')}</div>`:''}
  ${setsBox()}
  <button class="big" data-a="resume">Resume</button><div class="row"><button data-a="runTalents">Talents (${G.tempPoints})</button><button data-a="forge">Forge (${G.scrap})</button><button data-a="quit">End run</button></div>`);
}
function runSummary(){
  const rows=Object.entries(G.dmg).sort((a,b)=>b[1]-a[1]),total=rows.reduce((s,x)=>s+x[1],0)||1,top=rows[0]?rows[0][1]:1;
  const name=k=>ABILITIES[k]?ABILITIES[k].icon+' '+ABILITIES[k].name:k==='gear'?'🎒 Gear':k==='pet'?'🐾 Companion':k==='power'?'⚡ Hero power':k==='world'?'🌩️ The world':'✨ Other effects';
  return `<div class="box">${!G.won&&G.p.hp<=0&&G.lastHit?`<b>Felled by ${G.lastHit}</b><br>`:''}<b>Damage dealt</b>${rows.slice(0,7).map(([k,v])=>`<div class="dmg"><i style="width:${100*v/top}%"></i><span>${name(k)}</span><em>${Math.round(100*v/total)}%</em></div>`).join('')}</div>`;
}
function goals(){
  screen='goals';
  show(`<h2>Goals</h2>${Object.entries(GOALS).map(([k,g])=>`<div class="box">${SAVE.ach[k]?'🏆':'🔒'} <b>${g.name}</b><br>${g.desc}<br><span class="dim">Reward: ${g.reward}</span></div>`).join('')}
  <p class="sub">Hero look</p><div class="row">${Object.entries(LOOKS).map(([k,l])=>`<button class="${(SAVE.look||'none')===k?'on':''}" data-a="look" data-v="${k}" ${l.goal&&!SAVE.ach[l.goal]?'disabled':''}>${l.name}</button>`).join('')}</div><button class="big" data-a="hub">Done</button>`);
}
function backup(msg=''){
  screen='backup';
  show(`<h2>Save backup</h2><p class="sub">Copy this code and keep it. Paste it on another device to restore.</p>
  <textarea id="code" readonly rows="4">${exportSave()}</textarea><button data-a="copySave">Copy code</button>
  <textarea id="paste" rows="4" placeholder="Paste a save code here"></textarea><button data-a="loadSave">Load pasted code (replaces this save)</button><p class="sub">${msg}</p><button class="big" data-a="hub">Done</button>`);
}
function settings(){
  screen='settings';
  const level=(k,label)=>`<p class="sub">${label}</p><div class="row">${[[0,'Off'],[.5,'Low'],[1,'Normal'],[2,'Loud']].map(([n,t])=>`<button class="${(SAVE[k]===undefined?1:SAVE[k])===n?'on':''}" data-a="vol" data-v="${k}:${n}">${t}</button>`).join('')}</div>`;
  const flip=(k,label,on,off)=>`<button data-a="toggle" data-v="${k}">${label}: ${SAVE[k]?on:off}</button>`;
  SAVE.mute=false;SAVE.noMusic=false;
  show(`<h2>Settings</h2>${level('vol','Sound effects')}${level('mvol','Music')}${flip('noShake','Screen shake','off','on')}${flip('noNumbers','Damage numbers','off','on')}${flip('dashLeft','Dodge button','left','right')}<button class="big" data-a="hub">Done</button>`);
}
function over(){
  screen='over';const r=endRun();
  show(`<h2>${G.won?'Victory!':'You have fallen'}</h2><p class="sub">${fmt(G.t)} · Level ${G.level} · ${G.kills} slain · ${G.bossDown} boss${G.bossDown===1?'':'es'}</p><div class="box"><b>+${r.cxp} ${CLASSES[G.p.cls].name} XP</b><br>${r.pts?`Class level ${r.from} → ${meta(G.p.cls).level}: +${r.pts} talent point${r.pts>1?'s':''}<br>`:''}${r.hero?`<b>${CLASSES[G.p.cls].prestige.name} unlocked!</b><br>`:''}+${r.embers} embers${G.daily?`<br><b>Daily score ${r.score}</b> · best ${dailyBest()}`:''}</div>${runSummary()}${r.goals.length?`<div class="box">${r.goals.map(g=>`🏆 <b>${g.name}</b>: unlocked ${g.reward}`).join('<br>')}</div>`:''}<button class="big" data-a="start" ${G.daily?'data-daily="1"':''}>March again</button><button data-a="hub">Return to camp</button>`);
}
function resume(){screen='run';hide();last=performance.now();resetInput()}

menu.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]');if(!b)return;
  const a=b.dataset.a,v=b.dataset.v;
  snd('ui');
  if(a==='sel'){sel=v;tab=null;hub()}
  else if(a==='start'||a==='daily'){const d=a==='daily'||b.dataset.daily?daily():null;if(d)sel=d.cls;newRun(sel);if(d)setupDaily(d);resize();hud.hidden=false;resume();hudUpdate()}
  else if(a==='talents'){tab=null;talents(false)}
  else if(a==='runTalents'){talents(true)}
  else if(a==='tab'){tab=v;talents(screen==='runTalents')}
  else if(a==='pickTal'){picked=v;talents(screen==='runTalents')}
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
  else if(a==='diff'){SAVE.diff=v;persist();hub()}
  else if(a==='goals')goals();
  else if(a==='pet'){SAVE.pet=v;persist();hub()}
  else if(a==='settings')settings();
  else if(a==='toggle'){SAVE[v]=!SAVE[v];persist();settings()}
  else if(a==='vol'){const [k,n]=v.split(':');SAVE[k]=+n;persist();settings();snd('level')}
  else if(a==='boon'){if(performance.now()-openedAt<350)return;G.bossRelics[v]=1;recalc();resume()}
  else if(a==='look'){SAVE.look=v;persist();goals()}
  else if(a==='backup')backup();
  else if(a==='copySave'){const t=$('code');t.select();const ok=()=>{b.textContent='Copied'};const manual=()=>{b.textContent='Select the code and copy it'};
    navigator.clipboard?navigator.clipboard.writeText(t.value).then(ok,manual):manual()}
  else if(a==='loadSave'){backup(importSave($('paste').value)?'Save restored.':'That code is not a valid save.')}
  else if(a==='map'){SAVE.map=v;persist();hub()}
  else if(a==='music'){SAVE.noMusic=!SAVE.noMusic;persist();hub()}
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
addEventListener('keydown',e=>{if(e.code==='Space'&&screen==='run'){e.preventDefault();dash(...axis())}});
$('dash').addEventListener('pointerdown',e=>{e.preventDefault();if(screen==='run')dash(...axis())});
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

/* ---- HUD & loop ---- */
let hudT=0;
function hudUpdate(){
  const P=G.p;
  const dr=P.cls==='druid';$('forms').hidden=!dr;$('hud').classList.toggle('shifter',dr);
  if(dr)for(const b of $('forms').children)b.classList.toggle('on',b.dataset.f===(P.form||''));
  $('dash').classList.toggle('left',!!SAVE.dashLeft);
  $('dash').classList.toggle('wait',G.dash.cd>0);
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
      else if(G.story.length){resetInput();showStory()}
      else if(pendingScreen()){resetInput()}
      else if(G.shopOpen){resetInput();shop()}
      else if(G.won&&!G.wonShown){G.wonShown=1;screen='won';show(`<h2>Victory!</h2><p>${curMap().bosses.at(-1).name} has fallen.</p><button class="big" data-a="resume">Keep fighting (endless)</button><button data-a="quit">Claim rewards</button>`)}
      else if(G.boon>0){resetInput();offerBossRelic()}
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
