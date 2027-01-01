'use strict';
/* ===== Class balance: [damage multiplier, toughness (damage taken is divided by it)]. Monsters are never touched. Tuned with bot runs. ===== */
const BAL={warrior:[0.965,0.935],mage:[1.11,1.22],warlock:[0.8,0.63],paladin:[0.75,0.545],hunter:[1.075,1.15],rogue:[0.855,0.735],priest:[0.87,0.76],shaman:[0.975,0.96],druid:[0.675,0.465]};
/* extra monster strength to answer ultimates, quests and the merchant; it grows over the first five minutes */
const PRESSURE={hp:2.4,dmg:1.65};
/* ascending makes the hero far stronger, so the march pushes back over the following minute */
const ASCENDED={hp:1.8,dmg:1.35};
const pressure=k=>(1+(PRESSURE[k]-1)*Math.min(1,(G?G.t:0)/300))*(G&&G.heroAt!==undefined?1+(ASCENDED[k]-1)*Math.min(1,(G.t-G.heroAt)/60):1);
/* extra [damage, toughness] that applies only after ascending, on top of BAL */
const HERO_BAL={warrior:[0.72,0.48],mage:[0.95,1.05],warlock:[1.25,1.3],paladin:[1.3,0.95],hunter:[1.35,1.45],rogue:[1.15,0.95],priest:[1.35,1.28],shaman:[0.88,0.88],druid:[1.02,1.05]};
const heroBal=i=>G&&G.p.hero?HERO_BAL[G.p.cls][i]:1;
