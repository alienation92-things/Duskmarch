'use strict';
/* ===== Shaman totems and Druid shapeshifting ===== */
const FORMS={
  bear:{name:'Bear',icon:'🐻',art:'bear',scale:1.15,stats:{armor:8,f_block:.15,speed:-.08},attack:'formBear'},
  cat:{name:'Cat',icon:'🐆',art:'cat',scale:.95,stats:{speed:.3,crit:.15},attack:'formCat'},
  stag:{name:'Moon Stag',icon:'🦌',art:'stag',scale:1.1,stats:{dmg_Arcane:.3,dmg_Nature:.15,area:.2},attack:'formStag'},
  grove:{name:'Grove',icon:'🌳',art:'treant',scale:1.1,stats:{regen:5,healing:.3,armor:3,speed:-.15},attack:'formGrove'}
};
(function(){
  const F=(id,name,icon,type,tags,stats,per)=>{ABILITIES[id]={cls:null,name,icon,type,tags:tags.split(' '),color:TAG_COLORS[tags.split(' ')[0]],per,desc:'Form attack',form:true,...stats}};
  F('formBear','Crushing Swipe','🐻','arc','Physical Melee',{dmg:55,cd:1,r:110,arc:3.4,stun:.35},{dmg:16,r:4});
  F('formCat','Raking Claws','🐆','arc','Bleed Physical Melee',{dmg:24,cd:.34,r:80,arc:2.2,bleed:8},{dmg:7,bleed:2});
  F('formStag','Falling Moon','🦌','strike','Arcane Nature',{dmg:55,cd:1.1,count:2,r:70,delay:.3},{dmg:17,count:.25});
  F('formGrove','Living Bough','🌳','aura','Nature Area',{dmg:18,cd:.9,r:125,heal:1,chill:1},{dmg:6,r:5});

  AB('shaman','totemstone','Stone Totem','🪨','totem','Nature Summon Area',{dmg:16,cd:7,time:8,rate:1.4,mode:'stone',art:'totemstone',color:'#c9a46a'},{dmg:6,time:.6},null,'Drags foes in and stuns them.');
  AB('shaman','totemspring','Spring Totem','💧','totem','Frost Summon Ward',{dmg:6,cd:8,time:9,rate:1,mode:'spring',art:'totemspring',heal:3,color:'#6fe8c8',chill:1},{dmg:2,time:.6},null,'Heals and shields you while you stay close.');
  ABILITIES.totemfire.art='totem';ABILITIES.totemstorm.art='totemstorm';
  CLASSES.shaman.also=['totemfire'];
  CLASSES.shaman.blurb='Plants totems that fight for you: fire, storm, stone and spring.';
  CLASSES.druid.blurb='Shapeshifter. Switch between Bear, Cat, Moon Stag and Grove at any time.';

  // [tier, name, max, stats, required id, keystone]
  const tree=(p,rows)=>rows.map(([tier,name,max,stats,req,key],i)=>[p+(i+1),tier,name,max,stats,req||null,null,key]);
  const T=CLASSES.shaman.trees;
  T.Totems=tree('f',[
    [1,'Totem Carving',5,{totemDmg:.12}],
    [2,'Deep Roots',3,{dur:.2}],
    [2,'Quick Pulse',3,{totemRate:.12}],
    [3,'Twin Totems',1,{totemCount:1},'f2',{text:'Every totem cast plants one more'}],
    [3,'Stoneshaper',1,{},null,{grant:'totemstone',text:'Start every run with Stone Totem'}],
    [4,'Wellspring',1,{},null,{grant:'totemspring',text:'Start every run with Spring Totem'}],
    [4,'Wide Circle',3,{area:.12}],
    [5,'Walking Totems',1,{f_totemFollow:1},'f5',{text:'Your totems float along with you'}],
    [6,'Resonance',1,{f_totemLink:1},null,{text:'Lightning links your totems and burns foes between them'}],
    [7,'Bursting Totems',1,{f_totemBurst:1,totemCount:1},'f8',{text:'Totems explode when they fade, and one more per cast'}]]);
  CLASSES.druid.trees.Feral=tree('f',[
    [1,'Wild Shape',5,{formDmg:.12}],
    [2,'Thick Pelt',3,{armor:3}],
    [2,'Keen Claws',3,{crit:.05}],
    [3,'Dire Bear',1,{f_dire:1},'f2',{text:'Bear swipes hit all around, with +12 armor and thorns',mods:[['formBear','arc=6.28,r*1.3']]}],
    [3,'Fleet Paws',3,{speed:.05}],
    [4,'Frenzied Cat',1,{},null,{text:'Cat claws strike far faster and bleed twice as hard',mods:[['formCat','cd*.65,bleed*2']]}],
    [4,'Blood Moon',3,{formDmg:.15}],
    [5,'Fluid Shape',1,{f_fluid:1},'f5',{text:'Shift almost instantly, with a huge shockwave that heals'}],
    [6,'Primal Might',3,{dmg:.1}],
    [7,'Twofold Nature',1,{f_twofold:1,formDmg:.3},'f8',{text:'Thorn Dart keeps firing in every form'}]]);
})();
