'use strict';
/* ===== Fusions, second hero classes, quest skills, gear slots and legendaries, camp, companions, factions ===== */

/* ---- quest skills: one per class, earned by its quest line ---- */
AB('warrior','q_warrior','Ancestral Banner','🎌','consecrate','Physical Area Ward',{dmg:30,cd:6,r:130,time:4,shield:20},{dmg:10,shield:5},null,'Plant a banner that batters and shields.');
AB('mage','q_mage','Time Rift','🕳️','zone','Arcane Frost Area',{dmg:16,cd:4,r:100,time:4,chill:2},{dmg:6,r:6},null,'Tears that slow and grind.');
AB('warlock','q_warlock','Void Maw','👄','spin','Shadow Area',{dmg:22,cd:5,r:140,time:2},{dmg:8,r:8},null,'A hungry dark around you.');
AB('paladin','q_paladin','Judgment Chain','⛓️','chain','Holy Storm',{dmg:40,cd:1.6,jumps:3},{dmg:13,jumps:.5},null,'Light leaps from sinner to sinner.');
AB('hunter','q_hunter','Piercing Volley','🎯','bolt','Physical Projectile',{dmg:24,cd:1.6,speed:600,count:5,pierce:4,shape:'arrow'},{dmg:8},null,'A fan of heavy arrows.');
AB('rogue','q_rogue','Death Mark','☠️','strike','Shadow Execute',{dmg:70,cd:2.4,count:2,r:50,pick:'low'},{dmg:22,count:.3},null,'Finish the weak from nowhere.');
AB('priest','q_priest','Hymn of Mercy','🎶','aura','Holy Ward Area',{dmg:16,cd:1,r:140,heal:.8},{dmg:5,r:7},null,'Song that harms foes and mends you.');
AB('shaman','q_shaman','Lava Burst','🌋','strike','Fire Area',{dmg:70,cd:2.6,count:2,r:75,delay:.5,burn:12},{dmg:22},null,'The ground erupts.');
AB('druid','q_druid','Ancient Grove','🌲','zone','Nature Area',{dmg:18,cd:4.5,r:110,time:4},{dmg:6,r:7},null,'Old roots lash whatever stands there.');
for(const c in CLASSES)ABILITIES['q_'+c].quest=1;

/* ---- fusions: two rank-5 skills become one and free a slot ---- */
const FUSIONS=[
  // [class, skill a, skill b, name, icon, type, tags, stats]
  ['warrior','cleave','whirlwind','Bladestorm','🌪️','spin','Physical Melee Area',{dmg:62,cd:2.2,r:140,time:2}],
  ['warrior','quake','axe','Skullsplitter','🪓','nova','Physical Bleed Area',{dmg:190,cd:3,r:230,stun:1.2,bleed:30}],
  ['mage','firebolt','nova','Frostfire Orb','🔮','bolt','Fire Frost Projectile',{dmg:120,cd:.9,speed:460,count:3,pierce:3,boom:80,burn:24,chill:2,shape:'fire'}],
  ['mage','arc','orbs','Arcane Tempest','✨','chain','Arcane Storm',{dmg:95,cd:.8,jumps:8,count:2}],
  ['warlock','shadowbolt','doom','Chaos Bolt','☄️','bolt','Shadow Fire Projectile',{dmg:210,cd:1.4,speed:420,count:2,pierce:4,boom:90,shape:'fire'}],
  ['warlock','imp','drain','Demon Lord','👿','summon','Summon Shadow',{dmg:75,cd:.5,count:3,ranged:1}],
  ['paladin','hammer','hallow','Divine Storm','🔱','consecrate','Holy Area',{dmg:70,cd:3,r:180,time:4}],
  ['paladin','zeal','flash','Crusader Strike','⚔️','arc','Holy Physical Melee',{dmg:170,cd:.8,r:150,arc:6.28}],
  ['hunter','shot','volley','Rain of Arrows','🌧️','strike','Physical Area Projectile',{dmg:115,cd:1.4,count:5,r:75,delay:.3}],
  ['hunter','wolf','snare','War Pack','🐺','summon','Summon Physical',{dmg:70,cd:.5,count:5,pet:'wolf',bleed:14}],
  ['rogue','stab','knives','Fan of Blades','🗡️','bolt','Physical Projectile Poison',{dmg:55,cd:.7,speed:520,count:10,ring:1,pierce:3,poison:18,shape:'sword'}],
  ['rogue','vial','mine','Plague Bomb','💣','zone','Poison Area',{dmg:70,cd:2.4,r:130,time:4,count:2}],
  ['priest','smite','holynova','Dawnfire','🌞','bolt','Holy Fire Projectile',{dmg:140,cd:.9,speed:500,count:3,pierce:2,boom:80,burn:18,shape:'holy'}],
  ['priest','pain','penance','Torment Ray','🔆','drain','Shadow Holy DoT',{dmg:50,cd:.25,targets:6,r:300,heal:.05}],
  ['shaman','bolt','spear','Frozen Lightning','🧊','chain','Storm Frost',{dmg:105,cd:1,jumps:7,count:2,chill:2}],
  ['shaman','quakes','tide','Earth and Tide','🌊','nova','Nature Frost Area',{dmg:150,cd:2.6,r:240,stun:1,heal:10,chill:2}],
  ['druid','wrath','moon','Stellar Flare','🌟','strike','Arcane Nature Area',{dmg:130,cd:1.5,count:4,r:85,delay:.3}],
  ['druid','swarm','roots','Nature’s Wrath','🍃','consecrate','Nature Poison Area',{dmg:55,cd:3,r:180,time:4,poison:24}]
].map(([cls,a,b,name,icon,type,tags,stats],i)=>{const id='x'+i;AB(null,id,name,icon,type,tags,stats,{},null,'A fusion of two mastered skills.');return{cls,a,b,id}});

/* ---- second hero classes ---- */
const ALT=[
  ['warrior','Warlord','#ffcf5a','Command the field: armour, shouts and banners.',{armor:8,hpPct:.2,thorns:30},'a_warrior','Iron Legion','🛡️','summon','Summon Physical',{dmg:30,cd:.8,count:3},{dmg:10,count:.3}],
  ['mage','Frost Lich','#9fe8ff','Cold that never ends.',{dmg_Frost:.4,barrier:30,f_chillAll:1},'a_mage','Glacial Spike','❄️','strike','Frost Area',{dmg:75,cd:3,count:2,r:80,delay:.4,chill:3},{dmg:24,count:.4}],
  ['warlock','Demon Binder','#ff5a8a','An army from the pit.',{dmg_Summon:.45,leech:.01},'a_warlock','Infernal','👹','summon','Summon Fire',{dmg:44,cd:.9,count:2,burn:10},{dmg:14,count:.3}],
  ['paladin','Crusader','#ff9a5a','The light that strikes first.',{dmg:.25,haste:.12},'a_paladin','Wake of Ash','🔥','nova','Holy Fire Area',{dmg:90,cd:3.5,r:190,burn:18},{dmg:28,r:8}],
  ['hunter','Sharpshooter','#8ad8ff','One arrow, one foe.',{crit:.15,critDmg:.4,pierce:2},'a_hunter','Kill Shot','🏹','strike','Physical Execute',{dmg:120,cd:2,count:2,r:40,pick:'low'},{dmg:38}],
  ['rogue','Duelist','#ffd24a','Speed and steel.',{haste:.2,speed:.12,f_block:.15},'a_rogue','Blade Dance','💃','spin','Physical Melee Area',{dmg:28,cd:2.8,r:110,time:1.8,bleed:8},{dmg:9,r:6}],
  ['priest','Shadow Priest','#b27bff','Faith turned inward.',{dmg_Shadow:.4,dur:.25,leech:.015},'a_priest','Mind Flay','🧠','drain','Shadow DoT',{dmg:30,cd:.25,targets:4,r:280,heal:.08},{dmg:10,targets:.4}],
  ['shaman','Tidecaller','#5ae8c8','The healing shaman: waters that mend and crush.',{healing:.4,regen:4,barrier:25},'a_shaman','Healing Tide','💧','aura','Nature Frost Area',{dmg:38,cd:.9,r:150,heal:1.6,chill:1.5},{dmg:12,r:8}],
  ['druid','Wildheart','#c8e05a','Tooth, claw and fury.',{dmg:.2,formDmg:.4,armor:4},'a_druid','Stampeding Herd','🦬','summon','Summon Physical Nature',{dmg:34,cd:.7,count:3,pet:'wolf'},{dmg:11,count:.3}]
];
const THIRD=[
  ['warrior','Juggernaut','#c0a080','Nothing moves you. The ground moves instead.',{hpPct:.25,armor:4,area:.15},'b_warrior','Seismic Slam','🌋','nova','Physical Area',{dmg:125,cd:3.4,r:190,stun:.8},{dmg:38,r:9}],
  ['mage','Pyromancer','#ff7a30','Everything burns, and keeps burning.',{dmg_Fire:.35,dmg_DoT:.3,dur:.2},'b_mage','Phoenix Flame','🐦‍🔥','bolt','Fire Projectile',{dmg:70,cd:1.5,speed:430,count:2,pierce:3,boom:70,burn:18,shape:'fire'},{dmg:22,count:.25}],
  ['warlock','Hexlord','#9bff5a','Curses that outlive their victims.',{dmg_DoT:.4,dur:.35,exDmg:.15},'b_warlock','Soul Rot','🦠','curse','Shadow DoT',{dmg:34,cd:3,targets:6,time:6},{dmg:11,targets:.6}],
  ['paladin','Guardian','#8ad8c8','The wall between the march and its prey.',{barrier:40,armor:10,thorns:40},'b_paladin','Sacred Bulwark','🔰','consecrate','Holy Area Ward',{dmg:36,cd:5,r:140,time:4,shield:24},{dmg:12,shield:5}],
  ['hunter','Trapper','#c8b060','Let them come to you.',{area:.25,dur:.3,exDmg:.2},'b_hunter','Blast Trap','💥','trap','Physical Fire Trap',{dmg:80,cd:2.4,r:85,count:3,burn:12},{dmg:26,count:.35}],
  ['rogue','Venomancer','#7ae040','One scratch is enough.',{dmg_Poison:.5,dmg_DoT:.25,dur:.25},'b_rogue','Venom Rain','🌧️','zone','Poison Area',{dmg:32,cd:2.8,r:115,time:4,poison:19},{dmg:10,r:6}],
  ['priest','Inquisitor','#ffb040','Judge, and burn what is found wanting.',{dmg:.2,crit:.12,execute:.07},'b_priest','Pyre','🕯️','strike','Holy Fire',{dmg:90,cd:2.2,count:2,r:65,delay:.4,burn:14},{dmg:28,count:.3}],
  ['shaman','Spiritwalker','#c0a8ff','Never walk alone: the ancestors hunt beside you.',{dmg_Summon:.4,speed:.15,dur:.2},'b_shaman','Ancestral Pack','👻','summon','Summon Storm',{dmg:30,cd:.7,count:3,pet:'wolf'},{dmg:10,count:.3}],
  ['druid','Stargazer','#a8b8ff','The night sky answers.',{dmg_Arcane:.35,haste:.1,area:.15},'b_druid','Lunar Lance','🌠','chain','Arcane Nature',{dmg:52,cd:1.2,jumps:4,count:2},{dmg:16,jumps:.5}]
];
const HEROES={};
for(const [c,name,color,desc,stats,id,sname,icon,type,tags,s,per] of [...ALT,...THIRD]){
  AB(c,id,sname,icon,type,tags,s,per,null,'Hero skill of the '+name+'.',1);
  const main=HEROES[c]?HEROES[c][0]:CLASSES[c].prestige,tree=main.tree.map(n=>[...n]);
  const cap=tree[tree.length-1];cap[7]={grant:id,mods:[[id,'dmg*1.4']],text:`Gain ${sname}, 40% stronger`};
  (HEROES[c]=HEROES[c]||[main]).push({name,color,desc,stats,grant:id,tree,pool:[id],asc:{}});
  if(HEROES[c].length>1)CLASSES[c].prestige=main;
}
/* legendary heroes: fourth path, earned by killing the Hollow King on Nightmare or Torment */
const MYTHS=[
  ['warrior','Worldbreaker','The march breaks on you.',{dmg:.35,area:.3,hpPct:.35,armor:8},'m_warrior','Cataclysm','☄️','nova','Physical Fire Area',{dmg:420,cd:2.2,r:250,stun:.8,burn:80},{dmg:120,r:10}],
  ['mage','Chronomancer','You stop the clock. They do not.',{dmg:.35,haste:.25,area:.2},'m_mage','Time Fracture','⏳','zone','Arcane Frost Area',{dmg:130,cd:2,r:165,time:5,chill:2.5},{dmg:38,r:7}],
  ['warlock','Voidcaller','Something answers from the other side.',{dmg:.4,area:.25,leech:.03},'m_warlock','Abyssal Rift','🕳️','strike','Shadow Area',{dmg:140,cd:2.1,count:4,r:95,delay:.45},{dmg:42,count:.3}],
  ['paladin','Seraph','Dawn walks beside you.',{dmg:.35,barrier:60,armor:8,regen:3},'m_paladin','Wings of Dawn','🪽','orbit','Holy Area',{dmg:300,cd:.3,count:8,r:110},{dmg:85,count:.3}],
  ['hunter','Starfall Ranger','No arrow misses.',{dmg:.35,crit:.15,critDmg:.4,proj:2},'m_hunter','Heartseeker Volley','🌟','bolt','Physical Arcane Projectile',{dmg:105,cd:.9,speed:520,count:5,pierce:4,shape:'arrow'},{dmg:30,count:.35}],
  ['rogue','Deathless Shade','Already dead. Still cutting.',{dmg:.35,crit:.15,speed:.2,leech:.03},'m_rogue','Thousand Cuts','🗡️','chain','Physical Shadow Bleed',{dmg:90,cd:.7,jumps:8,count:2},{dmg:28,jumps:.6}],
  ['priest','Archon','Your word is the last one.',{dmg:.35,execute:.1,barrier:50,haste:.15},'m_priest','Judgment Ray','🔆','chain','Holy Fire',{dmg:125,cd:1,jumps:6,count:2},{dmg:38,jumps:.5}],
  ['shaman','Tempest Ascendant','You are the storm.',{dmg:.35,haste:.2,speed:.15},'m_shaman','Worldstorm','🌩️','strike','Storm Nature',{dmg:105,cd:1.3,count:4,r:80,delay:.3},{dmg:32,count:.35}],
  ['druid','Worldtree','The forest remembers, and it is angry.',{dmg:.3,hpPct:.4,regen:5,area:.25},'m_druid','Verdant Wrath','🌲','consecrate','Nature Holy Area Ward',{dmg:105,cd:3.5,r:200,time:4,shield:45},{dmg:32,shield:8}]
];
const MYTH_HOW='Kill the Hollow King with this class on Nightmare or Torment. Search 3 ruins, beat the final boss, then survive him.';
for(const [c,name,desc,stats,id,sname,icon,type,tags,s,per] of MYTHS){
  AB(c,id,sname,icon,type,tags,s,per,null,'Legendary skill of the '+name+'.',1);
  const tree=HEROES[c][0].tree.map(n=>[...n]),cap=tree[tree.length-1];
  cap[7]={grant:id,mods:[[id,'dmg*1.4']],text:`Gain ${sname}, 40% stronger`};
  HEROES[c].push({name,color:'#ffb020',desc,stats:{...stats,f_secondWind:1},grant:id,tree,pool:[id],asc:{},myth:1});
}
const mythUnlocked=c=>!!(SAVE.sandbox||meta(c).myth);
const heroSkin=(c=G.p.cls,i=G.heroPath||0)=>c+'+'+(i||'');
const setPrestige=(c,i)=>{if(HEROES[c])CLASSES[c].prestige=HEROES[c][i||0]};

/* ---- gear: three slots, sets, and legendaries that only bosses drop ---- */
const SLOTS={weapon:'Weapon',armor:'Armor',charm:'Charm'};
for(const [k,s] of Object.entries({seeker:'weapon',burst:'weapon',circle:'weapon',storm:'weapon',boots:'armor',cloak:'armor',twin:'charm',fang:'charm'}))GEAR[k].slot=s;
const LEGENDS={
  dawnbreaker:['weapon','Dawnbreaker','🌅','The blade that ended the first night',{dmg:.25,area:.15}],
  reaver:['weapon','Soulreaver','🔪','It drinks what it cuts',{leech:.02,exDmg:.3,execute:.08}],
  worldheart:['armor','Worldheart Plate','💎','A slow, strong pulse',{hpPct:.3,regen:4,armor:6}],
  stormcoat:['armor','Stormcoat','🧥','Nothing touches you twice',{speed:.15,barrier:40,thorns:40}],
  hourcrown:['charm','Crown of Hours','👑','Time owes you',{haste:.2,crit:.1,f_echo:.08}],
  kingseye:['charm',"King's Eye",'👁️','It sees every coin and corner',{xp:.2,pickup:.5,proj:1}]
};
for(const k in LEGENDS){const [slot,name,icon,desc,stats]=LEGENDS[k];GEAR[k]={slot,name,icon,desc,legend:stats}}
const GEAR_SETS=[['Stormwarden',['storm','cloak'],'+30% Storm and Frost damage',{dmg_Storm:.3,dmg_Frost:.3}],['Reaver',['circle','fang'],'+3% life leech',{leech:.03}],
  ['Siege Engineer',['burst','twin'],'+25% area',{area:.25}],['Pathfinder',['seeker','boots'],'+12% speed and haste',{speed:.12,haste:.12}]];

/* ---- camp buildings, bought with embers ---- */
const CAMP={smith:['⚒️','Smith','Start each run with 3 scrap per level, and reroll gear cheaper',150],
  trainer:['🏋️','Trainer','+1 run talent point per level at the start',200],
  library:['📚','Library','+8% class experience per level',120]};
const campLevel=k=>(SAVE.camp&&SAVE.camp[k])||0;

/* ---- recruitable companions with their own talents ---- */
const ALLIES={
  bram:{name:'Bram the Sellsword',icon:'🛡️',sprite:'warrior',cost:250,desc:'Fights up close and takes the front',range:230,cd:.8,dmg:22,reach:55,tags:['Physical']},
  wren:{name:'Wren the Archer',icon:'🏹',sprite:'hunter',cost:250,desc:'Shoots from range',range:380,cd:1,dmg:20,shot:'arrow',tags:['Physical','Projectile']},
  sela:{name:'Sela the Acolyte',icon:'✨',sprite:'priest',cost:300,desc:'Smites and heals you',range:320,cd:1.4,dmg:16,shot:'holy',heal:1,tags:['Holy']}
};
const ALLY_TREE=[['might','Might','+20% damage',5],['speed','Quick','+10% attack speed',5],['cleave','Wide Reach','Hits one more foe',3],['mend','Field Medic','Heals you 0.6% each attack',3],['spoils','Forager','+8% gold and experience',3],['bond','Bond','You gain 3% damage',5]];

/* ---- factions: each takes more from one element and less from another ---- */
const FACTIONS={beast:['Beasts','Fire','Nature'],undead:['Undead','Holy','Shadow'],demon:['Demons','Frost','Fire'],brute:['Brutes','Bleed','Physical']};
const FACTION_OF={bat:'beast',tick:'beast',charger:'beast',knight:'undead',mender:'undead',imp:'demon',hexer:'demon',caller:'demon',brute:'brute'};
/* bosses: [weak to, resists] */
const WEAK={'Mire Warden':['Fire','Nature'],'Cinderjaw':['Frost','Fire'],'The Bone Regent':['Holy','Shadow'],'Sythra the Glass Widow':['Storm','Arcane'],
  'Mirefang':['Storm','Nature'],'The Drowned Bride':['Fire','Frost'],'Hrimgar the Frost Tyrant':['Fire','Frost'],'The Hollow King':['Holy','Shadow']};
for(const [i,w] of [[1,['Shadow','Holy']],[2,['Holy','Shadow']]])if(BOSSES[i])WEAK[BOSSES[i].name]=WEAK[BOSSES[i].name]||w;
if(BOSSES[0])WEAK[BOSSES[0].name]=['Fire','Nature'];

/* ---- difficulty ranks above Nightmare; each keeps the rules of those below ---- */
const TORMENT=['Bosses have 40% more health','Foe shots fly faster','Elites arrive twice as often','Healing is 30% weaker','Bosses are enraged from the start'];
TORMENT.forEach((rule,i)=>DIFFS['torment'+(i+1)]={name:'Torment '+'I II III IV V'.split(' ')[i],hp:3.2+.4*(i+1),dmg:2+.15*(i+1),reward:2.2+.4*(i+1),torment:i+1});
const torment=n=>G&&(curDiff().torment||0)>=n;
