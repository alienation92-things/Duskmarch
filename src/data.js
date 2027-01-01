'use strict';
/* ===== DUSKMARCH game data. Everything here is plain data: add entries to expand. =====
   Stat keys (all additive): dmg, dmg_<Tag>, haste, area, crit, critDmg, hp, hpPct, armor, speed,
   pickup, xp, leech, regen, proj, dur, pierce, execute, exDmg, thorns, luck
   Rule flags: f_burnSpread f_shatter f_thermal f_killNova f_dotCrit f_killHeal f_rage f_bleedCrit
   f_echo f_shards f_block f_secondWind f_chillAll f_curseSpread */

const TAG_COLORS = { Physical:'#d8c7a8', Fire:'#ff8a3d', Frost:'#7fd8ff', Shadow:'#b27bff', Arcane:'#ff7bd5',
  Storm:'#fff06a', Bleed:'#e0455a', DoT:'#9be35c', OnKill:'#ffcf4a', Execute:'#ff5252', Summon:'#6fe8b8',
  Area:'#9db4ff', Melee:'#c9a27a', Projectile:'#a9d18e' };

/* Synergies: count = number of owned abilities + relics carrying the tag */
const SYNERGIES = {
  Fire:    [[2,'Burning enemies spread their burn when they die',{f_burnSpread:1}],[4,'+30% Fire damage',{dmg_Fire:.3}]],
  Frost:   [[2,'Shatter: +25% crit against chilled or frozen foes',{f_shatter:.25}],[4,'Every hit chills',{f_chillAll:1}]],
  Shadow:  [[2,'+2% life leech',{leech:.02}],[4,'Curses leap to a new foe on death',{f_curseSpread:1}]],
  Physical:[[2,'+4 armor',{armor:4}],[4,'+25% Physical damage',{dmg_Physical:.25}]],
  Bleed:   [[2,'Critical hits open wounds',{f_bleedCrit:1}],[4,'+40% Bleed damage',{dmg_Bleed:.4}]],
  DoT:     [[2,'Damage over time can critically strike',{f_dotCrit:1}],[4,'DoTs last 40% longer',{dur:.4}]],
  OnKill:  [[2,'12% chance a slain foe bursts',{f_killNova:.12}],[4,'Kills heal 1 health',{f_killHeal:1}]],
  Execute: [[2,'+30% damage to foes below 35% health',{exDmg:.3}],[4,'Instantly slay non-bosses below 12%',{execute:.12}]],
  Arcane:  [[2,'12% chance to cast twice',{f_echo:.12}],[4,'+15% haste',{haste:.15}]],
  Summon:  [[2,'+25% summon damage',{dmg_Summon:.25}],[3,'+40% more summon damage',{dmg_Summon:.4}]],
  Area:    [[3,'+15% area',{area:.15}]],
  Projectile:[[3,'+1 pierce',{pierce:1}]],
};

/* Ability types: arc, spin, bolt, nova, zone, orbit, chain, curse, strike, summon, drain
   per = growth per rank. evo = evolution offered at rank 5 while holding the relic. */
const ABILITIES = {
  // Warrior
  cleave:{cls:'warrior',name:'Cleave',icon:'🪓',type:'arc',tags:['Physical','Melee','Area'],dmg:32,cd:1,r:105,arc:2.6,color:'#ffe2b0',desc:'A wide swing at the nearest foe.',per:{dmg:7,r:6},
    evo:{relic:'whetstone',name:'Titan Cleave',desc:'Full circle, far longer reach.',set:{arc:6.28,r:150,dmg:68}}},
  whirlwind:{cls:'warrior',name:'Whirlwind',icon:'🌀',type:'spin',tags:['Physical','Melee','Area'],dmg:10,cd:3.6,r:85,time:1.4,color:'#e8e0d0',desc:'Spin, striking all around you.',per:{dmg:3,r:6,time:.15},
    evo:{relic:'boots',name:'Endless Tempest',desc:'Never stops spinning.',set:{time:3.7,r:125,dmg:25}}},
  axe:{cls:'warrior',name:'Hurled Axe',icon:'🪃',type:'bolt',tags:['Physical','Projectile','Bleed'],dmg:20,cd:1.8,speed:420,boomerang:1,pierce:99,bleed:5,shape:'axe',color:'#d8c7a8',desc:'A returning axe that causes bleeding.',per:{dmg:6,bleed:2},
    evo:{relic:'quill',name:'Axe Storm',desc:'Throws a ring of six axes.',set:{count:6,ring:1,dmg:46,bleed:14}}},
  quake:{cls:'warrior',name:'Earthshaker',icon:'💥',type:'nova',tags:['Physical','Area'],dmg:30,cd:5,r:150,stun:.9,color:'#c99a5b',desc:'Slam the ground, stunning foes.',per:{dmg:11,r:10},
    evo:{relic:'plate',name:'Worldbreaker',desc:'Huge slam, long stun.',set:{r:300,stun:2,dmg:110}}},
  rend:{cls:'warrior',name:'Rend',icon:'🩸',type:'curse',tags:['Physical','Bleed','DoT'],dmg:9,cd:2.4,targets:2,time:4,color:'#e0455a',desc:'Wound nearby foes so they bleed.',per:{dmg:3,targets:.75},
    evo:{relic:'vial',name:'Hemorrhage',desc:'Bleeds everything around you.',set:{targets:14,dmg:22}}},
  headsman:{cls:'warrior',name:"Headsman's Drop",icon:'⚔️',type:'strike',pick:'low',tags:['Physical','Execute','OnKill'],dmg:45,cd:2.8,count:1,r:40,color:'#ff6a5c',desc:'Crush the weakest nearby foe.',per:{dmg:16,count:.5},
    evo:{relic:'coin',name:'Guillotine',desc:'Many blades, much harder.',set:{count:6,dmg:130,cd:2.2}}},
  // Blademaster (prestige)
  mirror:{cls:'warrior',hero:1,name:'Mirror Blades',icon:'👥',type:'summon',tags:['Summon','Physical','Melee'],dmg:18,cd:.8,count:2,color:'#ff9a5c',desc:'Phantom duelists fight beside you.',per:{dmg:7,count:.4}},
  tempest:{cls:'warrior',hero:1,name:'Blade Tempest',icon:'🗡️',type:'orbit',tags:['Physical','Bleed','Area'],dmg:16,cd:.35,count:4,r:105,bleed:4,shape:'sword',color:'#ffd2a0',desc:'Swords circle you without pause.',per:{dmg:5,count:.6}},
  // Mage
  firebolt:{cls:'mage',name:'Firebolt',icon:'🔥',type:'bolt',tags:['Fire','Projectile'],dmg:30,cd:.9,speed:440,pierce:1,burn:6,shape:'fire',color:'#ff8a3d',desc:'A bolt that sets its target ablaze.',per:{dmg:8,burn:2},
    evo:{relic:'ember',name:'Pyreblast',desc:'Bolts explode.',set:{boom:80,dmg:70,burn:18}}},
  nova:{cls:'mage',name:'Frost Nova',icon:'❄️',type:'nova',tags:['Frost','Area'],dmg:18,cd:4.5,r:140,freeze:1.3,color:'#9fe4ff',desc:'Freeze everything around you.',per:{dmg:7,r:10},
    evo:{relic:'shard',name:'Absolute Zero',desc:'Vast, deadly freeze.',set:{r:280,freeze:2.6,dmg:75}}},
  lance:{cls:'mage',name:'Ice Lance',icon:'🔹',type:'bolt',tags:['Frost','Projectile'],dmg:17,cd:1.3,speed:600,pierce:2,chill:2,shape:'ice',color:'#7fd8ff',desc:'Piercing shards that chill.',per:{dmg:6,pierce:.6},
    evo:{relic:'quill',name:'Glacial Volley',desc:'A fan of seven lances.',set:{count:7,pierce:8,dmg:40}}},
  flame:{cls:'mage',name:'Flame Patch',icon:'🌋',type:'zone',tags:['Fire','Area','DoT'],dmg:9,cd:3.2,r:70,time:3,burn:4,color:'#ff6b2d',desc:'Burning ground under your foes.',per:{dmg:3,r:6},
    evo:{relic:'lens',name:'Inferno',desc:'Several huge fires.',set:{count:3,r:130,dmg:22,burn:12}}},
  arc:{cls:'mage',name:'Arc Lightning',icon:'⚡',type:'chain',tags:['Storm','Arcane'],dmg:22,cd:2,jumps:4,color:'#fff06a',desc:'Lightning that leaps between foes.',per:{dmg:7,jumps:1},
    evo:{relic:'hourglass',name:'Thunderstorm',desc:'Three long chains at once.',set:{count:3,jumps:14,dmg:52,cd:1.4}}},
  orbs:{cls:'mage',name:'Arcane Orbs',icon:'🔮',type:'orbit',tags:['Arcane','Area'],dmg:13,cd:.4,count:2,r:80,color:'#ff7bd5',desc:'Orbs that circle and burn.',per:{dmg:4,count:.75},
    evo:{relic:'lens',name:'Astral Ring',desc:'A wide, dense ring.',set:{count:10,r:145,dmg:32}}},
  meteor:{cls:'mage',hero:1,name:'Meteor',icon:'☄️',type:'strike',pick:'dense',tags:['Fire','Area'],dmg:90,cd:3.5,count:1,r:110,burn:16,delay:.7,color:'#ff7a2d',desc:'Call fire from the sky.',per:{dmg:35,count:.5,r:8}},
  prism:{cls:'mage',hero:1,name:'Prismatic Cascade',icon:'🌈',type:'chain',tags:['Arcane','Frost','Fire'],dmg:35,cd:1.8,jumps:7,chill:2,burn:8,color:'#c9a6ff',desc:'A chain of fire, frost and arcane.',per:{dmg:12,jumps:1.5}},
  // Warlock
  shadowbolt:{cls:'warlock',name:'Shadow Bolt',icon:'🟣',type:'bolt',tags:['Shadow','Projectile'],dmg:40,cd:1.15,speed:380,pierce:2,shape:'orb',color:'#b27bff',desc:'A heavy bolt of darkness.',per:{dmg:12},
    evo:{relic:'voideye',name:'Void Barrage',desc:'Three exploding bolts.',set:{count:3,boom:70,dmg:85}}},
  blight:{cls:'warlock',name:'Blight',icon:'☠️',type:'curse',tags:['Shadow','DoT'],dmg:10,cd:1.8,targets:3,time:5,color:'#9be35c',desc:'A rotting curse on several foes.',per:{dmg:3,targets:1},
    evo:{relic:'vial',name:'Pandemic',desc:'Curses the whole battlefield.',set:{targets:30,dmg:24,time:7}}},
  imp:{cls:'warlock',name:'Bound Imp',icon:'👹',type:'summon',tags:['Summon','Fire'],dmg:14,cd:1,count:1,ranged:1,burn:3,color:'#ff8a6a',desc:'A small fiend that hurls fire.',per:{dmg:5,count:.5},
    evo:{relic:'tally',name:'Imp Legion',desc:'Six imps.',set:{count:6,dmg:30}}},
  hellring:{cls:'warlock',name:'Hellfire Ring',icon:'♨️',type:'spin',tags:['Fire','Area','DoT'],dmg:8,cd:4,r:100,time:2,burn:3,color:'#ff5a36',desc:'Fire pours out around you.',per:{dmg:3,r:8},
    evo:{relic:'ember',name:'Cataclysm',desc:'A near-constant inferno.',set:{time:4.2,r:170,dmg:24,burn:10}}},
  drain:{cls:'warlock',name:'Soul Tether',icon:'🪢',type:'drain',tags:['Shadow','DoT'],dmg:8,cd:.25,targets:1,r:220,heal:.06,color:'#d38bff',desc:'Drain life from nearby foes.',per:{dmg:2.5,targets:.5},
    evo:{relic:'fang',name:'Soul Harvest',desc:'Drains many at once.',set:{targets:7,dmg:20,heal:.06}}},
  doom:{cls:'warlock',name:'Doom Sigil',icon:'🔯',type:'strike',pick:'dense',tags:['Shadow','Area','Execute'],dmg:55,cd:4,count:1,r:90,delay:1,color:'#8a4bff',desc:'A sigil that detonates.',per:{dmg:20,r:8},
    evo:{relic:'coin',name:'Day of Ruin',desc:'Four great sigils.',set:{count:4,r:130,dmg:150}}},
  scythe:{cls:'warlock',hero:1,name:'Reaping Scythe',icon:'🌙',type:'spin',tags:['Shadow','Execute','OnKill','Melee'],dmg:24,cd:2.6,r:130,time:1,color:'#7ff0d8',desc:'A spectral scythe harvests all near you.',per:{dmg:9,r:10}},
  wisps:{cls:'warlock',hero:1,name:'Soul Swarm',icon:'👻',type:'bolt',tags:['Shadow','Summon','OnKill'],dmg:22,cd:.9,count:3,speed:300,homing:1,shape:'wisp',color:'#8fffe0',desc:'Seeking spirits hunt your foes.',per:{dmg:8,count:.6}},
};

/* Relics: passive, stackable to max, count toward synergies */
const RELICS = {
  whetstone:{name:'Whetstone',icon:'🔪',tags:['Physical'],max:5,stats:{dmg_Physical:.1,crit:.02}},
  ember:{name:'Ember Heart',icon:'❤️‍🔥',tags:['Fire'],max:5,stats:{dmg_Fire:.14}},
  shard:{name:'Rime Shard',icon:'🧊',tags:['Frost'],max:5,stats:{dmg_Frost:.14}},
  voideye:{name:'Void Eye',icon:'👁️',tags:['Shadow'],max:5,stats:{dmg_Shadow:.14}},
  hourglass:{name:'Hourglass',icon:'⏳',tags:['Arcane'],max:5,stats:{haste:.08}},
  lens:{name:'Wide Lens',icon:'🔍',tags:['Area'],max:5,stats:{area:.1}},
  tally:{name:"Hunter's Tally",icon:'📜',tags:['OnKill'],max:5,stats:{dmg:.06,xp:.05}},
  coin:{name:"Headsman's Coin",icon:'🪙',tags:['Execute'],max:5,stats:{exDmg:.15,crit:.02}},
  fang:{name:'Leech Fang',icon:'🦷',tags:['Bleed'],max:5,stats:{leech:.012}},
  plate:{name:'Iron Plate',icon:'🛡️',tags:['Physical'],max:5,stats:{armor:3,hpPct:.05}},
  boots:{name:'Swift Boots',icon:'🥾',tags:['Melee'],max:5,stats:{speed:.08}},
  magnet:{name:'Lodestone',icon:'🧲',tags:[],max:3,stats:{pickup:.35,xp:.06}},
  quill:{name:'Twin Quill',icon:'🪶',tags:['Projectile'],max:2,stats:{proj:1}},
  vial:{name:'Bitter Vial',icon:'🧪',tags:['DoT'],max:5,stats:{dmg_DoT:.15,dur:.08}},
};

/* Talent node: [id, tier, name, maxRank, statsPerRank, requires, description] */
const CLASSES = {
 warrior:{name:'Warrior',color:'#c8553d',hp:140,speed:150,start:'cleave',sig:{armor:3},blurb:'Durable melee fighter. Bleeds, slams and executions.',
  trees:{
   Arms:[['a1',1,'Honed Edge',5,{dmg_Physical:.05}],['a2',2,'Deep Wounds',3,{dmg_Bleed:.15}],['a3',2,'Precision',3,{crit:.03}],['a4',3,'Lacerate',1,{f_bleedCrit:1},'a2','Critical hits open wounds'],['a5',4,'Finisher',3,{exDmg:.12},'a3'],['a6',5,'Deathblow',1,{execute:.15},'a5','Slay non-bosses below 15% health']],
   Fury:[['f1',1,'Battle Tempo',5,{haste:.03}],['f2',2,'Bloodthirst',3,{leech:.01}],['f3',2,'Long Arms',3,{area:.06}],['f4',3,'Berserk',1,{f_rage:.6},'f1','Up to +60% damage as your health drops'],['f5',4,'Frenzy',3,{critDmg:.15}],['f6',5,'Red Reaping',1,{f_killNova:.15},'f4','Slain foes may burst']],
   Bulwark:[['p1',1,'Toughness',5,{hpPct:.06}],['p2',2,'Thick Hide',3,{armor:2}],['p3',2,'Recovery',3,{regen:.6}],['p4',3,'Shield Wall',1,{f_block:.18},'p2','18% chance to block a hit'],['p5',4,'Retaliation',3,{thorns:25}],['p6',5,'Last Stand',1,{f_secondWind:1},'p4','Once per run, survive death at half health']],
  },
  prestige:{name:'Blademaster',color:'#ff9a3d',desc:'Faster, deadlier, and never alone.',stats:{haste:.15,speed:.1,crit:.1},grant:'mirror',pool:['mirror','tempest'],
   asc:{cleave:'Cleave strikes twice',axe:'Axes +50% bleed',headsman:'Drops an extra blade'},
   tree:[['h1',1,'Way of the Blade',3,{critDmg:.2}],['h2',2,'Phantom Legion',3,{dmg_Summon:.2}],['h3',2,'Flowing Steel',3,{haste:.05}],['h4',3,'Thousand Cuts',1,{f_echo:.2},'h3','20% chance to attack twice'],['h5',4,'Sword Saint',1,{dmg:.3,proj:1},'h4','+30% damage, +1 projectile']]}},

 mage:{name:'Mage',color:'#4a8fe7',hp:90,speed:150,start:'firebolt',sig:{area:.05},blurb:'Fragile caster. Burn, freeze and chain reactions.',
  trees:{
   Pyre:[['a1',1,'Kindling',5,{dmg_Fire:.06}],['a2',2,'Wildfire',1,{f_burnSpread:1},null,'Burns spread when a burning foe dies'],['a3',2,'Critical Mass',3,{crit:.03}],['a4',3,'Lingering Flame',3,{dur:.12},'a1'],['a5',4,'Conflagrate',3,{critDmg:.18},'a3'],['a6',5,'Thermal Shock',1,{f_thermal:.6},'a4','Frost hits on burning foes deal +60%']],
   Rime:[['f1',1,'Cold Snap',5,{dmg_Frost:.06}],['f2',2,'Brittle',3,{f_shatter:.08},null,'+crit chance against chilled foes'],['f3',2,'Reach of Winter',3,{area:.07}],['f4',3,'Ice Barrier',1,{f_block:.15},'f1','15% chance to block a hit'],['f5',4,'Piercing Cold',2,{pierce:1}],['f6',5,'Eternal Winter',1,{f_chillAll:1},'f2','Every hit chills']],
   Aether:[['p1',1,'Clarity',5,{haste:.03}],['p2',2,'Insight',3,{xp:.06}],['p3',2,'Mana Shield',3,{hpPct:.08}],['p4',3,'Arcane Echo',1,{f_echo:.15},'p1','15% chance to cast twice'],['p5',4,'Potency',3,{dmg:.07}],['p6',5,'Multicast',1,{proj:1},'p4','+1 projectile']],
  },
  prestige:{name:'Archmage',color:'#b07cff',desc:'Master of every element.',stats:{dmg:.15,area:.15,haste:.08},grant:'meteor',pool:['meteor','prism'],
   asc:{firebolt:'Firebolt explodes',nova:'Frost Nova recharges 35% faster',arc:'Arc Lightning jumps 3 more times'},
   tree:[['h1',1,'Elemental Mastery',3,{dmg_Fire:.08,dmg_Frost:.08,dmg_Arcane:.08}],['h2',2,'Starfall',3,{area:.08}],['h3',2,'Temporal Flux',3,{haste:.05}],['h4',3,'Convergence',1,{f_thermal:.6,f_shatter:.2},'h1','Elemental reactions greatly empowered'],['h5',4,'Magus Supreme',1,{f_echo:.2,proj:1},'h4','+1 projectile, 20% double cast']]}},

 warlock:{name:'Warlock',color:'#8e52c9',hp:105,speed:148,start:'shadowbolt',sig:{leech:.005},blurb:'Curses, demons and stolen life.',
  trees:{
   Affliction:[['a1',1,'Malice',5,{dmg_DoT:.07}],['a2',2,'Contagion',1,{f_curseSpread:1},null,'Curses leap to a new foe on death'],['a3',2,'Long Suffering',3,{dur:.12}],['a4',3,'Cruel Timing',1,{f_dotCrit:1},'a1','DoTs can critically strike'],['a5',4,'Siphon',3,{leech:.01}],['a6',5,'Harvest Despair',1,{exDmg:.4},'a4','+40% damage to foes below 35%']],
   Demonology:[['f1',1,'Dark Pact',5,{dmg_Summon:.1}],['f2',2,'Fel Vigor',3,{hpPct:.08}],['f3',2,'Imp Mastery',3,{haste:.04}],['f4',3,'Demon Skin',3,{armor:2},'f2'],['f5',4,'Soul Feast',1,{f_killHeal:1},'f1','Kills heal 1 health'],['f6',5,'Overlord',1,{proj:1},'f3','+1 projectile and summon']],
   Ruin:[['p1',1,'Devastation',5,{dmg_Shadow:.06}],['p2',2,'Brimstone',3,{dmg_Fire:.1}],['p3',2,'Bane',3,{crit:.03}],['p4',3,'Shadowflame',1,{f_burnSpread:1},'p2','Burns spread on death'],['p5',4,'Ruination',3,{critDmg:.18},'p3'],['p6',5,'Chaos Surge',1,{f_echo:.18},'p5','18% chance to cast twice']],
  },
  prestige:{name:'Soul Reaper',color:'#3fe0bd',desc:'Every death feeds you.',stats:{leech:.015,exDmg:.25,f_shards:1},grant:'scythe',pool:['scythe','wisps'],
   asc:{shadowbolt:'Bolts seek their targets',blight:'Blight curses 3 more foes',doom:'Sigils detonate twice as fast'},
   tree:[['h1',1,'Soulbound',3,{dmg_Shadow:.1}],['h2',2,'Grim Harvest',3,{execute:.04}],['h3',2,'Wraith Step',3,{speed:.05}],['h4',3,'Death Knell',1,{f_killNova:.2},'h2','Slain foes may burst'],['h5',4,'Lord of Souls',1,{f_shards:1,dmg:.2},'h4','Soul shards grow twice as strong']]}},
};
const COMING_SOON=['Paladin','Hunter','Rogue','Priest','Shaman','Druid'];

/* Permanent upgrades bought with embers */
const VAULT={
  might:{name:'Might',desc:'+4% damage',max:10,cost:40,stats:{dmg:.04}},
  vigor:{name:'Vigor',desc:'+5% health',max:10,cost:30,stats:{hpPct:.05}},
  ward:{name:'Ward',desc:'+1 armor',max:5,cost:60,stats:{armor:1}},
  greed:{name:'Wisdom',desc:'+5% experience',max:5,cost:60,stats:{xp:.05}},
  fortune:{name:'Fortune',desc:'Better card rarity',max:5,cost:80,stats:{luck:.2}},
  stride:{name:'Stride',desc:'+3% speed',max:5,cost:50,stats:{speed:.03}},
};

/* Enemies. from = seconds into the run when they start appearing */
const ENEMIES={
  imp:{hp:22,spd:62,dmg:8,r:12,xp:1,color:'#7fa650',from:0,w:10},
  bat:{hp:12,spd:115,dmg:6,r:9,xp:1,color:'#6b5b8a',from:40,w:5},
  brute:{hp:110,spd:42,dmg:18,r:20,xp:5,color:'#8a6a4a',from:90,w:2},
  hexer:{hp:45,spd:50,dmg:9,r:13,xp:3,color:'#3f8f8a',from:150,w:2,ranged:1},
  tick:{hp:30,spd:90,dmg:24,r:11,xp:2,color:'#d6602f',from:210,w:2,bomber:1},
  knight:{hp:190,spd:55,dmg:20,r:16,xp:8,color:'#77808f',from:330,w:2},
};
const BOSSES=[
  {at:180,name:'Grubmaw the Hungry',hp:2600,r:44,spd:55,dmg:28,color:'#6d8f3a'},
  {at:390,name:'The Pale Matron',hp:9000,r:48,spd:62,dmg:34,color:'#9a6fb5'},
  {at:600,name:'Vorlag, Lord of Dusk',hp:26000,r:58,spd:66,dmg:42,color:'#a8323a',final:1},
];
