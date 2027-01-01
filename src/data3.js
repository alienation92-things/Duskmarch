'use strict';
/* ===== Talent impact: stronger ranks, plus three keystones per branch =====
   KEY rows: class, branch, [starting-skill change, text], granted skill, [capstone change, text].
   Changes are "stat*mult", "stat+add" or "stat=value", comma separated. */
(function(){
  const K=(cls,branch,start,grant,cap)=>{
    const t=CLASSES[cls].trees[branch],mid=cls==='warrior'||cls==='mage'||cls==='warlock'?5:7;
    const base=CLASSES[cls].start;
    t[3][7]={mods:[[base,start[0]]],text:`${ABILITIES[base].name}: ${start[1]}`};
    t[mid][7]={grant,text:`Start every run with ${ABILITIES[grant].name}`};
    t[9][7]={mods:[[grant,cap[0]]],text:`${ABILITIES[grant].name}: ${cap[1]}`};
  };
  // boost ordinary ranks (keystones, flags and projectile counts stay as they are)
  for(const c in CLASSES){const C=CLASSES[c];for(const tree of [...Object.values(C.trees),C.prestige.tree])
    for(const n of tree)for(const k in n[4])if(!k.startsWith('f_')&&k!=='proj'){const v=n[4][k];n[4][k]=['armor','hp','regen','thorns','barrier'].includes(k)?Math.round(v*2*10)/10:+(v*(k==='pierce'?1.5:1.8)).toFixed(3)}}

  K('warrior','Arms',['dmg*1.4,r*1.25','40% harder and much longer reach'],'headsman',['count+3,cd*.7','3 more blades, far more often']);
  K('warrior','Fury',['cd*.6','swings 65% more often'],'whirlwind',['time+2,r*1.35,dmg*1.4','longer, wider, harder']);
  K('warrior','Bulwark',['stun+.6,arc=6.28','full circle that stuns'],'quake',['cd*.5,r*1.4','twice as often, far wider']);
  K('mage','Pyre',['boom=75,burn*2','explodes and burns twice as hard'],'flame',['count+3,r*1.3','three more fires, larger']);
  K('mage','Rime',['chill=2.5,pierce+4','pierces crowds and chills'],'nova',['cd*.45,dmg*1.8','recharges fast, hits far harder']);
  K('mage','Aether',['count+2','fires two extra bolts'],'arc',['jumps+8,count+1','8 more jumps and a second chain']);
  K('warlock','Affliction',['poison=14,pierce+3','pierces and leaves rot'],'blight',['targets+12,dmg*1.6','curses crowds, much harder']);
  K('warlock','Demonology',['count+1,homing=1','two seeking bolts'],'hound',['count+3,dmg*1.5','three more hounds']);
  K('warlock','Ruin',['boom=90,dmg*1.4','huge explosion, harder hit'],'doom',['count+3,cd*.65','three more sigils']);
  K('paladin','Retribution',['dmg*1.6,burn=10','searing, 60% harder'],'verdict',['count+3,dmg*1.4','three more strikes']);
  K('paladin','Protection',['arc=6.28,lifesteal=1','full circle that heals you'],'ward',['cd*.5,shield*2.5','enormous barrier, twice as often']);
  K('paladin','Devotion',['r*1.5,cd*.75','bigger and faster'],'hallow',['time+4,r*1.5,dmg*1.5','vast, lasting ground']);
  K('hunter','Marksmanship',['pierce+4,dmg*1.3','arrows tear through lines'],'mark',['count+3,cd*.65','three more arrows, faster']);
  K('hunter','Beasts',['count+2','two extra arrows'],'wolf',['count+3,dmg*1.6','a full pack of huge wolves']);
  K('hunter','Survival',['poison=12,chill=1','poisons and slows'],'snare',['count+4,r*1.35','four more traps, bigger']);
  K('rogue','Assassination',['poison=10,bleed*2.5','poison and deep bleeds'],'shadowstep',['count+4,cd*.7','five cuts at once']);
  K('rogue','Combat',['arc=6.28,cd*.75','strikes all around, faster'],'flurry',['time+2.5,dmg*1.5','near-endless dance']);
  K('rogue','Subtlety',['r*1.4,dmg*1.5','long-reaching heavy cuts'],'mine',['count+3,dmg*2,stun+1','four brutal bombs']);
  K('priest','Discipline',['count+2','three lances at once'],'barrier',['cd*.5,shield*2.5','huge shell, twice as often']);
  K('priest','Light',['boom=85,dmg*1.3','bursts into holy light'],'holynova',['r*1.5,dmg*2,heal*2','giant healing pulses']);
  K('priest','Shadow',['burn=16,pierce+3','pierces and sears'],'pain',['targets+15,dmg*1.7','ruins whole crowds']);
  K('shaman','Elements',['jumps+5,dmg*1.3','five more jumps'],'spear',['count+6,ring=1,freeze=1.2','freezing ring of seven']);
  K('shaman','Totems',['count+1','a second bolt'],'totemstorm',['cd*.45,time+6,dmg*1.5','several lasting pillars']);
  K('shaman','Spirit',['chill=2,cd*.7','faster and slowing'],'spirits',['count+4,dmg*1.5','a huge spirit pack']);
  K('druid','Balance',['count+3','four darts at once'],'moon',['count+5,r*1.3','a storm of moonlight']);
  K('druid','Feral',['boom=60,dmg*1.6','heavy bursting thorns'],'maul',['arc=6.28,cd*.6,dmg*1.6','constant full-circle mauling']);
  K('druid','Restoration',['poison*4,pierce+3','piercing, deadly venom'],'bloom',['r*1.7,dmg*2.5,heal*2','enormous healing blossom']);

  // hero capstones
  const HC={warrior:['tempest','count+5,r*1.3','5 more swords, wider'],mage:['meteor','count+3,r*1.3','a meteor shower'],warlock:['scythe','cd*.4,r*1.4','reaps almost constantly'],
    paladin:['pillar','count+4,r*1.3','six pillars'],hunter:['stampede','count+5','a true stampede'],rogue:['eclipse','cd*.4,dmg*1.6','constant darkness'],
    priest:['revelation','count+4,cd*.7','judgment everywhere'],shaman:['thunder','count+5,cd*.6','endless lightning'],druid:['starfire','count+6','the sky falls']};
  for(const c in HC){const [id,m,txt]=HC[c],n=CLASSES[c].prestige.tree.at(-1);n[7]={grant:id,mods:[[id,m]],text:`Gain ${ABILITIES[id].name}: ${txt}`}}
})();
