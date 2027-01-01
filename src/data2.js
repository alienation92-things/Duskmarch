'use strict';
/* ===== Expansion data: six more classes, bigger trees, more skills. Extends data.js ===== */
Object.assign(TAG_COLORS,{Holy:'#ffe9a0',Nature:'#7ddc6a',Poison:'#b6e03c',Trap:'#d9a066',Ward:'#8ad4ff'});
Object.assign(SYNERGIES,{
  Holy:[[2,'Holy hits sometimes heal you',{f_holyHeal:1}],[4,'+30% Holy damage, +30% healing',{dmg_Holy:.3,healing:.3}]],
  Nature:[[2,'+1 health per second',{regen:1}],[4,'+30% Nature damage',{dmg_Nature:.3}]],
  Poison:[[2,'Poisons spread on death',{f_poisonSpread:1}],[4,'+50% Poison damage',{dmg_Poison:.5}]],
  Trap:[[2,'+35% Trap damage',{dmg_Trap:.35}],[3,'+25% area',{area:.25}]],
  Ward:[[2,'Gain a barrier that recharges',{barrier:20}],[3,'Barrier holds much more',{barrier:30}]],
});
Object.assign(RELICS,{
  sigil:{name:'Dawn Sigil',icon:'🔆',tags:['Holy'],max:5,stats:{dmg_Holy:.14}},
  acorn:{name:'Elder Acorn',icon:'🌰',tags:['Nature'],max:5,stats:{dmg_Nature:.12,regen:.3}},
  venom:{name:'Venom Gland',icon:'🐍',tags:['Poison'],max:5,stats:{dmg_Poison:.16}},
  spring:{name:'Coiled Spring',icon:'⚙️',tags:['Trap'],max:5,stats:{dmg_Trap:.15,haste:.03}},
  aegis:{name:'Aegis Charm',icon:'💠',tags:['Ward'],max:3,stats:{barrier:12,armor:1}},
});
Object.assign(VAULT,{scholar:{name:'Scholar',desc:'+6% class experience',max:5,cost:90,stats:{classXp:.06}},
  mender:{name:'Mender',desc:'+8% healing',max:5,cost:60,stats:{healing:.08}}});

/* ability: id, class, name, icon, type, tags, stats, growth per rank, [relic, evolved name, evolved stats], hero */
function AB(cls,id,name,icon,type,tags,stats,per,evo,desc,hero){
  ABILITIES[id]={cls,name,icon,type,tags:tags.split(' '),color:stats.color||TAG_COLORS[tags.split(' ')[0]],per,desc,hero,...stats};
  if(evo)ABILITIES[id].evo={relic:evo[0],name:evo[1],desc:'Evolved form: far stronger.',set:evo[2]};
}
/* extra skills for the first three classes */
AB('warrior','warcry','War Shout','📣','nova','Physical Area Ward',{dmg:14,cd:7,r:170,stun:.5,shield:14},{dmg:5,shield:4},['aegis','Victory Roar',{shield:60,r:260,dmg:50}],'A shout that staggers foes and shields you.');
AB('warrior','caltrop','Spike Ring','🕸️','trap','Physical Trap Bleed',{dmg:28,cd:3,r:60,count:2,bleed:6},{dmg:9,count:.4},['spring','Killing Field',{count:6,dmg:70,r:90}],'Drop spikes that burst underfoot.');
AB('mage','comet','Frost Comet','🌠','strike','Frost Area',{dmg:40,cd:3.6,count:1,r:80,delay:.6,chill:2},{dmg:14,count:.4},['shard','Hailstorm',{count:6,dmg:60,cd:3}],'Comets of ice fall on crowds.');
AB('mage','rune','Blast Rune','🔶','trap','Fire Arcane Trap',{dmg:45,cd:3.4,r:75,count:1,burn:5},{dmg:15,count:.4},['spring','Minefield',{count:5,dmg:90,r:110}],'Runes that detonate when stepped on.');
AB('warlock','wither','Wither Aura','🌫️','aura','Shadow DoT Area',{dmg:7,cd:.7,r:95,heal:.25},{dmg:2.5,r:6},['fang','Devouring Dark',{r:180,dmg:20,heal:.6}],'A draining mist surrounds you.');
AB('warlock','hound','Dread Hound','🐕','summon','Summon Shadow Bleed',{dmg:20,cd:.9,count:1,bleed:5,pet:'wolf'},{dmg:7,count:.34},['fang','Hound Pack',{count:4,dmg:38}],'A shadow hound mauls nearby foes.');
/* Paladin */
AB('paladin','hammer','Judging Hammer','🔨','bolt','Holy Projectile',{dmg:30,cd:1.2,speed:400,boomerang:1,pierce:99,shape:'hammer'},{dmg:10},['sigil','Hammer of Dawn',{count:5,ring:1,dmg:60}],'A returning hammer of light.');
AB('paladin','hallow','Hallowed Ground','☀️','consecrate','Holy Area',{dmg:11,cd:4,r:105,time:3},{dmg:4,r:7},['lens','Sanctuary',{r:180,time:5,dmg:24}],'Sanctify the ground beneath you.');
AB('paladin','zeal','Zealous Sweep','🗡️','arc','Holy Physical Melee',{dmg:30,cd:1.1,r:105,arc:2.4},{dmg:10,r:6},['whetstone','Crusade',{arc:6.28,r:140,dmg:66}],'A blazing melee sweep.');
AB('paladin','ward','Radiant Ward','🛡️','shield','Holy Ward',{dmg:0,cd:9,shield:28},{shield:10},['aegis','Divine Bastion',{shield:110,cd:7}],'Raise a barrier of light.');
AB('paladin','halo','Circling Vows','⭕','orbit','Holy Area',{dmg:14,cd:.4,count:3,r:85},{dmg:4,count:.6},['hourglass','Choir of Blades',{count:9,r:125,dmg:32}],'Sacred discs circle you.');
AB('paladin','verdict','Verdict','⚖️','strike','Holy Execute',{dmg:50,cd:3,count:1,r:45,pick:'low'},{dmg:17,count:.4},['coin','Final Judgment',{count:5,dmg:140}],'Light strikes down the wounded.');
AB('paladin','flash','Dawnburst','✨','nova','Holy Area',{dmg:28,cd:5,r:160,heal:6},{dmg:10,r:9},['tally','Daybreak',{r:300,dmg:95,heal:20}],'A burst of light that mends you.');
AB('paladin','angel','Dawn Guardian','👼','summon','Holy Summon',{dmg:24,cd:.9,count:1,ranged:1},{dmg:9,count:.4},null,'A spirit guardian fights with you.',1);
AB('paladin','pillar','Pillar of Dawn','🌅','strike','Holy Area Fire',{dmg:85,cd:3.4,count:2,r:90,delay:.6,burn:10},{dmg:30,count:.4},null,'Columns of sunfire.',1);
/* Hunter */
AB('hunter','shot','Quick Shot','🏹','bolt','Physical Projectile',{dmg:22,cd:.65,speed:620,pierce:1,shape:'arrow'},{dmg:7},['quill','Arrow Storm',{count:5,dmg:34,pierce:4}],'Rapid arrows.');
AB('hunter','volley','Rain of Arrows','🌧️','zone','Physical Projectile Area',{dmg:10,cd:3.4,r:85,time:2.4},{dmg:4,r:7},['lens','Black Sky',{count:3,r:140,dmg:28}],'Arrows fall over an area.');
AB('hunter','wolf','Wolf Companion','🐺','summon','Summon Physical',{dmg:22,cd:.8,count:1,pet:'wolf'},{dmg:8,count:.34},['tally','The Great Hunt',{count:4,dmg:42}],'A loyal wolf hunts beside you.');
AB('hunter','snare','Blast Snare','🪤','trap','Fire Trap Area',{dmg:38,cd:2.8,r:75,count:1,burn:6},{dmg:13,count:.4},['spring','Field of Fire',{count:5,dmg:90,r:105}],'Traps that explode in flame.');
AB('hunter','sting','Viper Sting','🦂','curse','Nature Poison DoT',{dmg:9,cd:2,targets:3,time:5,kind:'poison'},{dmg:3,targets:.75},['venom','Plague Arrows',{targets:20,dmg:22}],'Poisoned darts that fester.');
AB('hunter','fan','Splinter Shot','🎯','bolt','Physical Projectile Bleed',{dmg:15,cd:1.9,speed:480,count:5,bleed:4,shape:'arrow'},{dmg:5,count:.5},['fang','Widowing Fan',{count:14,ring:1,dmg:34,bleed:12}],'A spread of barbed arrows.');
AB('hunter','mark','Last Arrow','💀','strike','Physical Execute OnKill',{dmg:60,cd:2.6,count:1,r:30,pick:'low'},{dmg:22},['coin','Perfect Aim',{count:4,dmg:170}],'Finish off weakened prey.');
AB('hunter','hawks','Hawk Flight','🦅','orbit','Summon Nature',{dmg:15,cd:.35,count:2,r:115},{dmg:5,count:.5},null,'Hawks wheel around you.',1);
AB('hunter','stampede','Stampede','🦬','summon','Summon Physical Area',{dmg:32,cd:.7,count:3,pet:'wolf'},{dmg:12,count:.6},null,'A pack charges your enemies.',1);
/* Rogue */
AB('rogue','stab','Twin Fangs','🔪','arc','Physical Melee Bleed',{dmg:20,cd:.55,r:88,arc:1.8,bleed:3},{dmg:6,bleed:1},['fang','Thousand Cuts',{arc:6.28,r:115,dmg:36,bleed:10}],'Lightning-fast stabs.');
AB('rogue','knives','Knife Burst','🔱','bolt','Physical Projectile',{dmg:14,cd:1.7,speed:520,count:6,ring:1,shape:'knife'},{dmg:5,count:1},['quill','Blade Cyclone',{count:18,dmg:32,pierce:3}],'Knives in every direction.');
AB('rogue','vial','Toxic Flask','⚗️','zone','Poison Nature Area DoT',{dmg:7,cd:3,r:75,time:3,poison:5},{dmg:2.5,poison:2},['venom','Miasma',{count:3,r:125,poison:18}],'A cloud of poison.');
AB('rogue','shadowstep','Umbral Cut','🌑','strike','Shadow Physical Execute',{dmg:55,cd:2.2,count:1,r:40,pick:'low'},{dmg:20,count:.4},['coin','Death Mark',{count:5,dmg:140}],'Appear where foes are weakest.');
AB('rogue','mine','Smoke Bomb','💣','trap','Shadow Trap Area',{dmg:24,cd:3.2,r:80,count:1,stun:1.2},{dmg:9,count:.4},['spring','Blackout',{count:4,r:125,stun:2,dmg:70}],'Bombs that stun.');
AB('rogue','shuriken','Razor Wheel','✴️','orbit','Physical Bleed',{dmg:10,cd:.3,count:2,r:70,bleed:3},{dmg:3,count:.5},['whetstone','Razor Storm',{count:8,r:110,dmg:24}],'Blades whirl close.');
AB('rogue','flurry','Blade Dance','💃','spin','Physical Melee OnKill',{dmg:11,cd:3.8,r:90,time:1.5},{dmg:4,time:.15},['boots','Endless Dance',{time:3.9,r:130,dmg:27}],'A spinning flurry.');
AB('rogue','clone','Night Twin','🥷','summon','Summon Shadow',{dmg:28,cd:.6,count:2,pet:'mirror'},{dmg:10,count:.4},null,'Shadow copies strike with you.',1);
AB('rogue','eclipse','Eclipse','🌘','nova','Shadow Area Execute',{dmg:60,cd:4.5,r:200},{dmg:22,r:12},null,'Darkness cuts everything nearby.',1);
/* Priest */
AB('priest','smite','Smite','🕯️','bolt','Holy Projectile',{dmg:32,cd:1,speed:470,pierce:1,shape:'holy'},{dmg:11},['sigil','Holy Fire',{count:3,boom:70,dmg:68}],'A lance of light.');
AB('priest','pain','Word of Ruin','📖','curse','Shadow DoT',{dmg:10,cd:2,targets:3,time:5},{dmg:3.5,targets:.75},['vial','Endless Agony',{targets:24,dmg:25}],'Inflict lingering agony.');
AB('priest','holynova','Sacred Pulse','💫','aura','Holy Area',{dmg:10,cd:.9,r:90,heal:.35},{dmg:3.5,r:7},['lens','Radiance',{r:175,dmg:27,heal:.7}],'Pulses that harm foes and heal you.');
AB('priest','barrier','Faith Barrier','🔵','shield','Holy Ward',{dmg:0,cd:8,shield:22},{shield:9},['aegis','Unbroken Faith',{shield:90,cd:6}],'A protective shell.');
AB('priest','penance','Atonement Ray','🔦','drain','Holy Shadow',{dmg:11,cd:.25,targets:1,r:250,heal:.05},{dmg:3.5,targets:.5},['hourglass','Twin Atonement',{targets:5,dmg:26}],'A searing beam that restores.');
AB('priest','mindbolt','Thought Lash','🧠','chain','Shadow Arcane',{dmg:22,cd:1.9,jumps:3},{dmg:8,jumps:.75},['voideye','Madness',{count:3,jumps:9,dmg:46}],'Torment leaps between minds.');
AB('priest','spirit','Guiding Lights','🌟','orbit','Holy Summon',{dmg:12,cd:.4,count:2,r:80},{dmg:4,count:.6},['tally','Constellation',{count:9,r:130,dmg:28}],'Motes that defend you.');
AB('priest','seraph','Seraph','🪽','summon','Holy Summon',{dmg:30,cd:.8,count:1,ranged:1},{dmg:11,count:.4},null,'A radiant seraph.',1);
AB('priest','revelation','Revelation','👁‍🗨','strike','Holy Shadow Area',{dmg:90,cd:3.6,count:2,r:100,delay:.5},{dmg:32,count:.5},null,'Foresight made violent.',1);
/* Shaman */
AB('shaman','bolt','Storm Bolt','🌩️','chain','Storm Nature',{dmg:25,cd:1.15,jumps:2},{dmg:9,jumps:.75},['hourglass','Tempest Chain',{count:2,jumps:9,dmg:55}],'Lightning that jumps.');
AB('shaman','totemfire','Ember Totem','🗿','totem','Fire Summon',{dmg:18,cd:5,time:8,rate:.8,burn:4,mode:'bolt'},{dmg:6,time:.6},['ember','Volcano Totem',{dmg:48,rate:.35,burn:14}],'A totem that spits fire.');
AB('shaman','totemstorm','Storm Totem','🪧','totem','Storm Summon',{dmg:14,cd:6,time:8,rate:1,mode:'zap'},{dmg:5,time:.6},['tally','Thunder Pillar',{dmg:40,rate:.4}],'A totem that shocks all nearby.');
AB('shaman','quakes','Stone Surge','⛰️','nova','Nature Area',{dmg:30,cd:4.2,r:140,stun:.6},{dmg:11,r:9},['acorn','Landslide',{r:270,dmg:105,stun:1.4}],'The earth heaves around you.');
AB('shaman','tide','Mending Waters','🌊','aura','Nature Frost Area',{dmg:8,cd:1,r:105,heal:.45,chill:1},{dmg:3,r:7},['shard','Maelstrom',{r:190,dmg:24,heal:.8}],'Cold waters mend and slow.');
AB('shaman','spear','Rime Javelin','🧿','bolt','Frost Projectile',{dmg:26,cd:1.5,speed:520,chill:2.5,pierce:3,shape:'ice'},{dmg:9},['quill','Glacier Spears',{count:6,dmg:52,pierce:8}],'Shards that freeze the blood.');
AB('shaman','spirits','Spirit Wolves','🐾','summon','Summon Nature',{dmg:18,cd:.8,count:2,pet:'wolf'},{dmg:6,count:.4},['fang','Alpha Spirits',{count:5,dmg:36}],'Ghost wolves run with you.');
AB('shaman','thunder','Skyfall Strike','⚡','strike','Storm Area',{dmg:55,cd:3.4,count:2,r:70,delay:.4},{dmg:14,count:.25},null,'Call the sky down.',1);
AB('shaman','eye','Eye of the Storm','🌪️','spin','Storm Area',{dmg:18,cd:4,r:130,time:2.4},{dmg:7,r:10},null,'A storm surrounds you.',1);
/* Druid */
AB('druid','wrath','Thorn Dart','🌿','bolt','Nature Projectile',{dmg:28,cd:.95,speed:450,pierce:1,poison:3,shape:'thorn'},{dmg:9,poison:1},['acorn','Bramble Storm',{count:5,dmg:50,poison:12}],'Venomous thorns.');
AB('druid','swarm','Stinging Swarm','🐝','curse','Nature Poison DoT',{dmg:8,cd:2.2,targets:3,time:5,kind:'poison'},{dmg:3,targets:1},['venom','Locust Cloud',{targets:30,dmg:20}],'Insects torment your foes.');
AB('druid','moon','Moonlance','🌙','strike','Arcane Nature',{dmg:45,cd:2.4,count:1,r:60,delay:.35},{dmg:16,count:.5},['hourglass','Moonfall',{count:7,dmg:80,r:85}],'Beams of moonlight.');
AB('druid','maul','Bear Maul','🐻','arc','Physical Nature Melee',{dmg:36,cd:1.25,r:100,arc:2.5,stun:.25},{dmg:12,r:5},['plate','Ursine Wrath',{arc:6.28,r:145,dmg:80}],'Crushing claws.');
AB('druid','roots','Grasping Roots','🌱','zone','Nature Area DoT',{dmg:8,cd:4,r:80,time:3,chill:1},{dmg:3,r:7},['lens','Wild Overgrowth',{count:3,r:135,dmg:24}],'Roots slow and crush.');
AB('druid','bloom','Blossom Ring','🌸','aura','Nature Area',{dmg:7,cd:1.1,r:85,heal:.6},{dmg:2.5,r:6},['aegis','World Tree',{r:170,dmg:20,heal:1.2}],'Blossoms that restore you.');
AB('druid','treant','Grove Warden','🌳','totem','Nature Summon',{dmg:20,cd:6,time:9,rate:.9,mode:'slam'},{dmg:7,time:.6},['acorn','Ancient Grove',{dmg:60,rate:.5}],'A rooted guardian pounds foes.');
AB('druid','starfire','Astral Rain','🌌','strike','Arcane Area',{dmg:55,cd:3,count:3,r:70,delay:.5},{dmg:20,count:.8},null,'The heavens answer.',1);
AB('druid','pack','Primal Pack','🦊','summon','Summon Nature Bleed',{dmg:26,cd:.7,count:3,bleed:6,pet:'wolf'},{dmg:9,count:.6},null,'The wild fights for you.',1);

/* ---- talent trees ----
   New classes: each branch is ten "Name=stats" entries laid out on a fixed shape. */
const pt=s=>Object.fromEntries(s.split(',').map(x=>{const [k,v]=x.split(':');return[k,+v]}));
const SHAPE=[[1,5],[2,3],[2,3],[3,1,1],[3,3],[4,3],[4,3],[5,1,4],[6,3],[7,1,7]]; // tier, max rank, required index
function branch(p,list){return list.map((s,i)=>{const [name,stats]=s.split('=');const [tier,max,req]=SHAPE[i];return[p+(i+1),tier,name,max,pt(stats),req!==undefined?p+(req+1):null]})}
function C(id,o,trees,hero){
  let i=0;const t={};for(const n in trees)t[n]=branch('afp'[i++],trees[n]);
  o.prestige.tree=branch('h',hero);CLASSES[id]={...o,trees:t};
}
C('paladin',{name:'Paladin',color:'#d8a838',hp:135,speed:146,start:'zeal',sig:{armor:2,healing:.1},blurb:'Armoured champion of the light. Shields, smites and survives.',
  prestige:{name:'Lightwarden',color:'#ffe27a',desc:'An unbreakable beacon.',stats:{dmg_Holy:.2,barrier:20,armor:4},grant:'angel',pool:['angel','pillar'],asc:{hammer:'Two more hammers',ward:'Barrier 50% stronger',hallow:'Larger ground'}}},
 {Retribution:['Righteous Might=dmg_Holy:.06','Heavy Blows=dmg_Physical:.08','Keen Faith=crit:.03','Smiting Strikes=smite:.1','Wrathful=critDmg:.15','Swift Justice=haste:.05','Condemn=exDmg:.12','Burning Light=smite:.15','Avenger=dmg:.07','Sword of Dawn=dmg:.25,smite:.15'],
  Protection:['Stalwart=hpPct:.06','Plated=armor:2','Guarded=barrier:12','Deflection=f_block:.15','Thorned Mail=thorns:20','Vigour=regen:.7','Bastion=barrier:14','Reprisal=thorns:60','Iron Will=armor:3','Undying=f_secondWind:1,hpPct:.15'],
  Devotion:['Grace=healing:.08','Wide Blessing=area:.05','Devout=haste:.03','Holy Touch=f_holyHeal:1','Mending=regen:.6','Lasting Light=dur:.12','Insight=xp:.07','Overflowing Grace=f_overheal:1','Zeal=speed:.04','Avatar of Light=area:.2,haste:.15']},
 ['Warden Oath=dmg_Holy:.12','Radiant Shell=barrier:18','Dawnfire=dmg_Fire:.15','Beacon=area:.15','Sunlit=healing:.12','Judicator=exDmg:.15','Host of Light=dmg_Summon:.25','Twin Dawn=f_echo:.2','Eternal Vigil=armor:4','Living Sun=dmg:.3,proj:1']);
C('hunter',{name:'Hunter',color:'#5f9a3a',hp:100,speed:162,start:'shot',sig:{crit:.05},blurb:'Fast marksman with beasts and traps.',
  prestige:{name:'Beastlord',color:'#c8e05a',desc:'Lead a true pack.',stats:{dmg_Summon:.35,speed:.08,crit:.05},grant:'stampede',pool:['stampede','hawks'],asc:{wolf:'One more wolf',shot:'Arrows pierce deeper',snare:'Two more traps'}}},
 {Marksmanship:['Steady Aim=dmg_Projectile:.06','Eagle Eye=crit:.03','Sharp Heads=pierce:.34','First Blood=dmgFull:.4','Deadly Aim=critDmg:.15','Rapid Fire=haste:.05','Finisher=exDmg:.12','Opening Volley=dmgFull:.6','Lethality=dmg:.07','Multishot=proj:1,crit:.1'],
  Beasts:['Bond=dmg_Summon:.08','Thick Fur=hpPct:.06','Pack Tactics=haste:.04','Wild Frenzy=frenzy:.01','Savage Fangs=dmg_Bleed:.15','Swift Paws=speed:.04','Rend=f_bleedCrit:1','Blood Scent=frenzy:.015','Feral Bond=dmg_Summon:.15','Apex Predator=dmg_Summon:.4,proj:1'],
  Survival:['Fieldcraft=dmg_Trap:.08','Fleet=speed:.03','Venom Craft=dmg_Poison:.12','Poisoned Land=f_poisonSpread:1','Wide Snares=area:.07','Toughness=armor:2','Lingering=dur:.12','Quick Setup=haste:.15','Scavenger=pickup:.3','Master Trapper=dmg_Trap:.4,area:.2']},
 ['Alpha=dmg_Summon:.15','Hide=hpPct:.08','Howl=haste:.05','Red Haze=frenzy:.02','Talons=critDmg:.15','Wind Runner=speed:.06','Gore=dmg_Bleed:.2','Double Fang=f_echo:.18','Endurance=regen:1','King of Beasts=dmg:.3,proj:1']);
C('rogue',{name:'Rogue',color:'#6b6f86',hp:92,speed:170,start:'stab',sig:{crit:.08,speed:.03},blurb:'Fragile and quick. Crits, poisons and assassinations.',
  prestige:{name:'Nightblade',color:'#9a6bff',desc:'Strike from the dark.',stats:{critDmg:.4,crit:.08,dmg_Shadow:.2},grant:'clone',pool:['clone','eclipse'],asc:{stab:'Cuts heal you',knives:'Knives pierce',shadowstep:'One more strike'}}},
 {Assassination:['Malice=crit:.02','Venom=dmg_Poison:.12','Cruelty=critDmg:.12','Sealed End=f_bleedCrit:1','Ruthless=exDmg:.14','Potent Toxins=dmg_DoT:.12','Ambush=dmgFull:.35','Still Heart=critDmg:.4','Vendetta=dmg:.07','From On High=execute:.18,crit:.08'],
  Combat:['Dexterity=haste:.04','Conditioning=hpPct:.06','Reach=area:.06','Riposte=f_block:.18','Blade Work=dmg_Physical:.08','Momentum=frenzy:.01','Leather=armor:2','Twin Rhythm=f_echo:.18','Quickblood=haste:.05','Reaping Rhythm=f_killNova:.2,haste:.15'],
  Subtlety:['Shadows=dmg_Shadow:.08','Fleet Foot=speed:.04','Evasion=f_block:.05','Vanish=f_secondWind:1','Thief=pickup:.25,xp:.04','Opportunity=dmgFull:.2','Drain=leech:.01','Cheap Shot=dmg_Trap:.5','Deepening=dur:.12','Night Waltz=dmg:.2,speed:.1']},
 ['Dark Edge=dmg_Shadow:.12','Phantom=dmg_Summon:.2','Keen Night=crit:.04','Echoing Cuts=f_echo:.15','Blood Moon=leech:.012','Silent=speed:.05','Reaver=execute:.04','Night Terror=f_killNova:.2','Umbral=dmg:.08','Midnight=proj:1,critDmg:.5']);
C('priest',{name:'Priest',color:'#e4e0f0',hp:95,speed:148,start:'smite',sig:{healing:.2,barrier:10},blurb:'Healer and tormentor. Light and shadow.',
  prestige:{name:'Oracle',color:'#7fe9ff',desc:'See every blow before it lands.',stats:{haste:.15,barrier:30,xp:.15},grant:'seraph',pool:['seraph','revelation'],asc:{smite:'Smite seeks foes',pain:'Three more targets',barrier:'Recharges faster'}}},
 {Discipline:['Focus=haste:.03','Fortitude=hpPct:.07','Barrier Craft=barrier:10','Aegis of Will=f_overheal:1','Inner Fire=armor:2','Clarity=xp:.06','Potency=dmg:.06','Reflective Shell=thorns:50','Warding=barrier:14','Rapture=f_echo:.2,barrier:30'],
  Light:['Illumination=dmg_Holy:.06','Renewal=regen:.6','Blessed=healing:.08','Bright Surge=f_holyHeal:1','Radius=area:.06','Holy Fury=crit:.03','Serenity=dur:.12','Chastise=smite:.18','Devotion=dmg_Holy:.1','Apotheosis=dmg_Holy:.3,proj:1'],
  Shadow:['Darkness=dmg_Shadow:.07','Torment=dmg_DoT:.1','Misery=dur:.12','Twisted Faith=f_dotCrit:1','Devouring=leech:.01','Frayed Mind=critDmg:.15','Despair=exDmg:.12','Spreading Dread=f_curseSpread:1','Void=dmg:.07','Veil of Night=dmg:.2,armor:5']},
 ['Foresight=xp:.08','Seer Shield=barrier:18','Prophecy=haste:.05','Second Sight=f_block:.2','Host=dmg_Summon:.25','Omen=crit:.04','Fate=dmgFull:.2','Twin Visions=f_echo:.18','Serene=regen:1','All-Seeing=dmg:.3,proj:1']);
C('shaman',{name:'Shaman',color:'#2f8fa8',hp:115,speed:150,start:'bolt',sig:{armor:1,dmg_Storm:.08},blurb:'Storms, totems and spirit wolves.',
  prestige:{name:'Stormcaller',color:'#6ad8ff',desc:'The tempest obeys you.',stats:{dmg_Storm:.2,zap:.08,haste:.05},grant:'thunder',pool:['thunder','eye'],asc:{bolt:'Three more jumps',totemfire:'Totems last longer',spirits:'One more wolf'}}},
 {Elements:['Concussion=dmg_Storm:.07','Flame=dmg_Fire:.1','Frost=dmg_Frost:.1','Overload=f_echo:.14','Precision=crit:.03','Ferocity=critDmg:.15','Reach=area:.07','Lightning Web=zap:.12','Fury=dmg:.07','Elemental Lord=f_thermal:.5,proj:1'],
  Totems:['Carving=dmg_Summon:.08','Enduring=dur:.1','Quick Hands=haste:.04','Conduit=zap:.08','Earthen=armor:2','Ancestral=healing:.1','Wide Roots=area:.06','Resonance=dmg_Summon:.25','Wisdom=xp:.07','Great Totem=dur:.3,dmg_Summon:.3'],
  Spirit:['Vitality=hpPct:.06','Tides=regen:.6','Swiftness=speed:.04','Reincarnate=f_secondWind:1','Nature Ward=barrier:12','Wolf Spirit=dmg_Nature:.1','Siphon=leech:.01','Shock Shell=thorns:60','Ancestor Song=pickup:.25,xp:.05','Spirit Crown=dmg:.2,haste:.15']},
 ['Gathering Storm=dmg_Storm:.12','Static=zap:.05','Gale=speed:.05','Thunderhead=area:.15','Charged=crit:.04','Tempo=haste:.05','Downpour=dmg_Frost:.15','Forked=f_echo:.2','Stormshield=barrier:20','Sky Sovereign=zap:.15,dmg:.25']);
C('druid',{name:'Druid',color:'#b5702a',hp:118,speed:150,start:'wrath',sig:{regen:.8},blurb:'Beasts, moonlight and living things.',
  prestige:{name:'Archdruid',color:'#7dffb0',desc:'All of nature at your side.',stats:{dmg_Nature:.25,regen:2,area:.12},grant:'starfire',pool:['starfire','pack'],asc:{wrath:'Two more thorns',moon:'Two more beams',maul:'Maul heals'}}},
 {Balance:['Starlight=dmg_Arcane:.08','Wrath=dmg_Nature:.06','Focus=crit:.03','Eclipsed=f_echo:.15','Celestial=area:.07','Moonfury=critDmg:.15','Alignment=haste:.05','Comet Heart=smite:.15','Astral Might=dmg:.07','Cosmos=proj:1,area:.15'],
  Feral:['Claws=dmg_Physical:.08','Pelt=hpPct:.07','Bark=armor:2','Primal Fury=f_rage:.5','Rip=dmg_Bleed:.15','Dash=speed:.04','Predator=exDmg:.12','Savage=f_bleedCrit:1','Ursine=hpPct:.08','Alpha Form=dmg:.25,armor:5'],
  Restoration:['Verdance=healing:.08','Regrowth=regen:.6','Deep Roots=dur:.12','Overgrowth=f_overheal:1','Toxins=dmg_Poison:.14','Blight Seeds=f_poisonSpread:1','Thorns=thorns:25','Grove Ward=barrier:30','Harmony=xp:.06,haste:.03','Life Bloom=healing:.3,dmg_Nature:.25']},
 ['Elder=dmg_Nature:.12','Moonkin=dmg_Arcane:.15','Wild Growth=area:.08','Pack Leader=dmg_Summon:.25','Evergreen=regen:1.2','Stride=speed:.05','Barkskin=armor:3','Nature Echo=f_echo:.18','Lunar=crit:.05','World Soul=dmg:.3,proj:1']);

/* ---- four deeper nodes per branch for the original three classes ---- */
function more(c,tree,list){
  const t=tree?CLASSES[c].trees[tree]:CLASSES[c].prestige.tree,p=t[0][0][0],n=t.length;
  const shape=tree?[[3,3],[4,3],[6,3],[7,1]]:[[3,3],[4,3],[6,3],[7,1],[7,1]];
  list.forEach((s,i)=>{const [name,stats]=s.split('=');t.push([p+(n+i+1),shape[i][0],name,shape[i][1],pt(stats),null])});
}
more('warrior','Arms',['Brutality=critDmg:.15','Opening Blow=dmgFull:.2','Weapon Master=dmg:.07','Colossus=dmg:.25,area:.15']);
more('warrior','Fury',['Momentum=frenzy:.01','Wild Swings=dmg_Melee:.08','Unbridled=haste:.06','Rampage=frenzy:.02,f_echo:.15']);
more('warrior','Bulwark',['Battle Shout=barrier:10','Spiked Armor=thorns:20','Juggernaut=hpPct:.1','Immortal=barrier:40,armor:6']);
more('mage','Pyre',['Scorch=dmg_DoT:.1','Ignition=dmgFull:.2','Phoenix=f_secondWind:1','Firestorm=dmg_Fire:.35,area:.2']);
more('mage','Rime',['Frostbite=exDmg:.12','Glacial Skin=barrier:10','Deep Freeze=critDmg:.2','Blizzard Heart=dmg_Frost:.35,proj:1']);
more('mage','Aether',['Static Charge=zap:.05','Leyline=area:.06','Brilliance=xp:.1','Time Warp=haste:.25']);
more('warlock','Affliction',['Virulence=dmg_Shadow:.08','Creeping Doom=dur:.12','Agony=critDmg:.2','Doombringer=dmg_DoT:.4,f_curseSpread:1']);
more('warlock','Demonology',['Legion=dmg_Summon:.12','Soul Link=barrier:10','Fel Might=dmg:.08','Demon Lord=dmg_Summon:.5,proj:1']);
more('warlock','Ruin',['Embers=dur:.1','Pyroclasm=area:.07','Backdraft=haste:.06','Cataclysmic=dmg:.25,smite:.1']);
more('warrior',null,['Riposte=f_block:.07','Gale Step=speed:.05','Blade Dance=area:.08','Flash Steel=haste:.15','Grandmaster=dmg:.25']);
more('mage',null,['Ley Mastery=dmg:.07','Arcane Ward=barrier:16','Overcharge=critDmg:.2','Singularity=area:.25','Eternity=haste:.2']);
more('warlock',null,['Soul Drink=leech:.008','Bone Armor=armor:3','Hunger=exDmg:.15','Legion of Souls=dmg_Summon:.5','Death Itself=execute:.08,dmg:.2']);
