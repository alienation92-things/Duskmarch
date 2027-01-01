'use strict';
/* ===== Class balance: [damage multiplier, toughness (damage taken is divided by it)]. Monsters are never touched. Tuned with bot runs. ===== */
const BAL={warrior:[0.965,0.935],mage:[1.11,1.22],warlock:[0.8,0.63],paladin:[0.75,0.545],hunter:[1.075,1.15],rogue:[0.855,0.735],priest:[0.87,0.76],shaman:[0.975,0.96],druid:[0.675,0.465]};
/* extra monster strength to answer ultimates, quests and the merchant; it grows over the first five minutes */
const PRESSURE={hp:2.4,dmg:1.65};
const pressure=k=>1+(PRESSURE[k]-1)*Math.min(1,(G?G.t:0)/300);
