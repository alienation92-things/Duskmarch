'use strict';
/* ===== New enemies, the Frozen Marsh and the secret boss ===== */
Object.assign(ENEMIES,{
  charger:{hp:90,spd:52,dmg:20,r:17,xp:5,color:'#8a6a92',from:120,w:1.2,charge:1},
  mender:{hp:70,spd:46,dmg:8,r:13,xp:6,color:'#7ac860',from:240,w:.7,healer:1},
  caller:{hp:130,spd:40,dmg:10,r:14,xp:8,color:'#c04870',from:300,w:.6,summoner:1}
});
MAPS.marsh={name:'Frozen Marsh',desc:'Black ice and three drowned tyrants.',ground:'ground3',weights:{imp:9,bat:6,brute:2,hexer:4,tick:2,knight:3,charger:2},music:{root:92,scale:[0,2,3,5,7,8,11],bpm:90},
  bosses:[
    {at:180,name:'Mirefang',hp:2600,r:44,spd:55,dmg:28,color:'#3fb0a0',style:'cinder'},
    {at:390,name:'The Drowned Bride',hp:9000,r:48,spd:62,dmg:34,color:'#8ac8e0',style:'widow'},
    {at:600,name:'Hrimgar the Frost Tyrant',hp:26000,r:58,spd:66,dmg:42,color:'#60c0ff',style:'regent',final:1}]};
/* hero skills of the slower-killing prestige classes */
for(const [id,k] of [['mirror',1.3],['tempest',1.3],['angel',1.4],['pillar',1.3],['revelation',1.4],['starfire',1.3]])if(ABILITIES[id]){const A=ABILITIES[id];A.dmg=Math.round(A.dmg*k);if(A.per.dmg)A.per.dmg=Math.round(A.per.dmg*k)}
const SECRET={name:'The Hollow King',hp:30000,r:58,spd:70,dmg:44,color:'#b060ff',style:'widow',secret:1};
