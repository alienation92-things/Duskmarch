'use strict';
/* ===== Class balance: [damage multiplier, toughness (damage taken is divided by it)]. Monsters are never touched. Tuned with bot runs. ===== */
const BAL={warrior:[0.821,0.844],mage:[1.768,1.02],warlock:[0.589,0.859],paladin:[0.66,0.827],hunter:[2.315,0.76],rogue:[0.602,1.08],priest:[0.644,0.915],shaman:[1.4,0.852],druid:[0.386,0.869]};
/* extra monster strength to answer ultimates, quests and the merchant; it grows over the first five minutes */
const PRESSURE={hp:2.4,dmg:1.65};
/* ascending makes the hero far stronger, so the march pushes back over the following minute */
const ASCENDED={hp:1.8,dmg:1.35};
const pressure=k=>(1+(PRESSURE[k]-1)*Math.min(1,(G?G.t:0)/300))*(G&&G.heroAt!==undefined?1+(ASCENDED[k]-1)*Math.min(1,(G.t-G.heroAt)/60):1);
/* extra [damage, toughness] that applies only after ascending, on top of BAL */
const HERO_BAL={warrior:[0.874,0.52],mage:[1.176,1.12],warlock:[1.456,1.42],paladin:[1.254,0.888],hunter:[1.104,1.45],rogue:[1.288,1.092],priest:[1.366,1.204],shaman:[0.986,0.88],druid:[1.21,1.15]};
const heroBal=i=>G&&G.p.hero?HERO_BAL[G.p.cls][i]:1;
