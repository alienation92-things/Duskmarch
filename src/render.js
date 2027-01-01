'use strict';
/* ===== Original procedural art: every sprite is drawn with canvas paths ===== */
const cv=document.getElementById('game'),cx=cv.getContext('2d');
let W=0,H=0,DPR=1,ZOOM=1;
function resize(){
  DPR=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;
  cv.width=W*DPR;cv.height=H*DPR;
  ZOOM=clamp(Math.min(W,H)/470,.85,1.6);
  if(G)G.viewR=Math.hypot(W,H)/2/ZOOM;
}
addEventListener('resize',resize);

const OUT='#140e1a';
function tone(hex,k){const n=parseInt(hex.length===4?hex.replace(/[^#]/g,'$&$&').slice(1):hex.slice(1),16);
  const f=v=>Math.round(k>0?v+(255-v)*k:v*(1+k));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
/* every solid shape gets top-left light, bottom-right shade and a bold outline */
function shape(c,fill,fn,box){
  c.beginPath();fn();
  if(box&&fill[0]==='#'){const [x,y,rx,ry]=box,g=c.createLinearGradient(x-rx*.7,y-ry,x+rx*.7,y+ry);
    g.addColorStop(0,tone(fill,.38));g.addColorStop(.45,fill);g.addColorStop(1,tone(fill,-.45));c.fillStyle=g}else c.fillStyle=fill;
  c.lineWidth=2.4;c.strokeStyle=OUT;c.stroke();c.fill();
}
const ell=(c,f,x,y,rx,ry=rx)=>shape(c,f,()=>c.ellipse(x,y,rx,ry,0,0,TAU),[x,y,rx,ry]);
function poly(c,f,p){const xs=p.filter((v,i)=>!(i&1)),ys=p.filter((v,i)=>i&1),a=Math.min(...xs),b=Math.max(...xs),d=Math.min(...ys),e=Math.max(...ys);
  shape(c,f,()=>{c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath()},[(a+b)/2,(d+e)/2,(b-a)/2||1,(e-d)/2||1])}
const line=(c,col,w,p)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()};
const spark=(c,x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.3,col);g.addColorStop(1,col.length===4?col+'0':col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
function sprite(w,h,fn){const s=document.createElement('canvas');s.width=w*3;s.height=h*3;const c=s.getContext('2d');c.scale(3,3);c.translate(w/2,h*.72);c.lineJoin='round';fn(c);return {s,w,h}}
const SPR={};
/* origin = between the feet. p = walk phase 0..3 */
function legs(c,p,col,gap=6){const s=[0,1,0,-1][p];for(const d of[-1,1]){const lift=Math.max(0,s*d)*4;
  poly(c,col,[d*gap-4,-13,d*gap+4,-13,d*gap+4,-lift-2,d*gap-4,-lift-2]);ell(c,'#3a2a20',d*gap+1,-lift-1,6,4)}}
function face(c,y){ell(c,'#eab790',0,y,9,9.5);c.fillStyle=OUT;for(const x of[-3,4]){c.beginPath();c.ellipse(x,y,1.4,2,0,0,TAU);c.fill()}}
function hero(c,cls,asc,p){
  const C=CLASSES[cls],main=asc?C.prestige.color:C.color,sway=[0,2,0,-2][p];
  if(cls==='warrior'){
    poly(c,asc?'#7a1f2b':'#5a2430',[-13,-36,13,-36,19+sway,-4,6+sway,-9,-5+sway,-3,-19+sway,-6]);
    legs(c,p,'#4b4d5c',7);
    poly(c,main,[-14,-36,14,-36,11,-13,-11,-13]);poly(c,'#aab3c4',[-10,-35,10,-35,6,-22,0,-19,-6,-22]);
    line(c,'#ffd76a',1.5,[0,-33,0,-23]);poly(c,'#5a3b22',[-12,-18,12,-18,11,-12,-11,-12]);ell(c,'#ffd76a',0,-15,3);
    face(c,-43);poly(c,'#b7572f',[-7,-40,-4,-32,0,-35,4,-31,7,-40,0,-37]);
    poly(c,'#9aa4b8',[-11,-45,-10,-54,0,-58,10,-54,11,-45,4,-49,0,-44,-4,-49]);
    const horn=asc?'#ffd04a':'#efe7d0';poly(c,horn,[-10,-51,-20,-56,-21,-66,-15,-58,-7,-55]);poly(c,horn,[10,-51,20,-56,21,-66,15,-58,7,-55]);
    for(const d of[-1,1]){ell(c,'#8c96aa',d*16,-33,9,8);poly(c,horn,[d*16-3,-39,d*21,-47,d*16+3,-39]);ell(c,'#eab790',d*19,-20,4.5)}
    poly(c,'#6b4a2a',[17,-22,21,-22,21,-10,17,-10]);poly(c,'#ffd76a',[12,-24,26,-24,26,-20,12,-20]);
    poly(c,asc?'#ffe2b0':'#dfe7f2',[15,-24,23,-24,25,-56,19,-66,14,-56]);line(c,'#fff',1.2,[19,-27,19,-60]);
    ell(c,'#7c869c',-19,-22,9,11);ell(c,'#ffd76a',-19,-22,3.5);
  }else if(cls==='mage'){
    legs(c,p,'#2c3760',5);
    poly(c,main,[-10,-35,10,-35,17+sway,-5,6,-2,-6,-5,-17+sway,-3]);
    poly(c,'#f3d578',[-3,-34,3,-34,6+sway,-4,-6+sway,-4]);poly(c,'#5a3b22',[-11,-21,11,-21,12,-16,-12,-16]);
    for(const d of[-1,1]){poly(c,main,[d*8,-34,d*19,-22,d*17,-16,d*8,-24]);ell(c,'#eab790',d*18,-17,4)}
    face(c,-42);poly(c,'#f4f2ec',[-8,-39,-3,-37,0,-39,3,-37,8,-39,6,-30,0,-20,-6,-30]);
    ell(c,main,0,-49,18,5.5);poly(c,main,[-11,-50,-4,-64,5,-73,19,-66,8,-64,11,-50]);poly(c,'#f3d578',[-10,-54,10,-54,11,-50,-11,-50]);
    ell(c,asc?'#ff9a3d':'#8fe8ff',0,-52,3);
    line(c,OUT,6,[19,2,19,-52]);line(c,'#8a5a32',3.4,[19,2,19,-52]);
    for(const d of[-1,1])poly(c,'#ffd76a',[19,-50,19+d*9,-58,19+d*6,-64,19+d*3,-57]);
    spark(c,19,-60,13,asc?'#ff9a3d':'#6fd8ff');ell(c,asc?'#ffb45a':'#a8ecff',19,-60,5);
  }else{
    const glow=asc?'#5fffd8':'#a8ff4a';
    legs(c,p,'#241a30',5);
    poly(c,main,[-12,-36,12,-36,18+sway,-2,10,-8,4,-1,-3,-8,-9,-1,-18+sway,-6]);
    poly(c,'#2a1d3a',[-4,-34,4,-34,7,-6,-7,-6]);line(c,glow,1.4,[0,-30,3,-24,-3,-18,0,-12]);
    for(const d of[-1,1]){poly(c,'#3b2a52',[d*6,-38,d*21,-40,d*18,-28,d*8,-30]);ell(c,'#e9e2cf',d*16,-37,4.5);ell(c,'#eab790',d*17,-17,4)}
    poly(c,'#3b2a52',[-13,-36,-13,-52,-6,-59,3,-66,13,-52,13,-36,0,-32]);
    ell(c,'#120b1a',0,-45,9,10);spark(c,-3.5,-46,5,glow);spark(c,4,-46,5,glow);
    line(c,OUT,6,[19,2,19,-50]);line(c,'#4a3424',3.4,[19,2,19,-50]);
    if(asc){poly(c,'#bffff0',[20,-56,4,-66,-16,-58,-22,-44,-8,-55,6,-58,18,-48]);ell(c,'#e9e2cf',19,-52,5)}
    else{ell(c,'#e9e2cf',19,-55,7,7.5);c.fillStyle=OUT;c.fillRect(15,-57,3,3);c.fillRect(21,-57,3,3);spark(c,19,-64,9,glow)}
    spark(c,-18,-18,10,glow);
  }
}
const eyes=(c,y,d,col='#ffe14a',s=2.4)=>{for(const x of[-d,d]){spark(c,x,y,s*2.6,col);ell(c,col,x,y,s,s*.8)}};
const teeth=(c,y,w)=>{for(let x=-w;x<w;x+=4)poly(c,'#f4efe0',[x,y,x+2,y+4,x+4,y])};
const FOES={
  imp(c,p){legs(c,p,'#4f6b34',5);ell(c,'#7fa650',0,-18,10,11);poly(c,'#6b4a2a',[-9,-14,9,-14,6,-8,0,-11,-6,-8]);
    for(const d of[-1,1]){ell(c,'#8fb85e',d*13,-18,4,7);poly(c,'#8fb85e',[d*8,-36,d*23,-42,d*14,-28,d*8,-27])}
    ell(c,'#96c064',0,-31,12,10);eyes(c,-33,5);poly(c,'#2a1418',[-7,-27,7,-27,3,-23,-3,-23]);teeth(c,-27,6)},
  bat(c,p){const f=[-10,0,9,0][p];for(const d of[-1,1]){poly(c,'#5d4d80',[d*5,-28,d*18,-40+f,d*29,-30+f,d*22,-27+f*.6,d*21,-18+f*.5,d*14,-23,d*10,-15,d*5,-19]);line(c,OUT,1.2,[d*6,-27,d*27,-30+f])}
    ell(c,'#86709f',0,-23,9,10);for(const d of[-1,1])poly(c,'#86709f',[d*2,-31,d*9,-41,d*9,-27]);eyes(c,-26,3.5,'#ff5a5a',1.8);teeth(c,-20,4)},
  brute(c,p){legs(c,p,'#5c452f',10);ell(c,'#8f6b48',0,-27,21,19);ell(c,'#b0895f',0,-22,12,11);poly(c,'#4a3524',[-16,-13,16,-13,12,-6,-12,-6]);
    for(const d of[-1,1]){ell(c,'#8f6b48',d*23,-26+d*[0,2,0,-2][p],9,14);ell(c,'#a67f57',d*25,-13,9,8);poly(c,'#cfc7b0',[d*13,-44,d*24,-54,d*21,-39])}
    ell(c,'#a67f57',0,-44,12,11);eyes(c,-46,4.5,'#ff9a3d');teeth(c,-40,8);for(const d of[-1,1])poly(c,'#f4efe0',[d*6,-36,d*9,-45,d*3,-38])},
  hexer(c,p){const s=[0,2,0,-2][p];poly(c,'#2f7a78',[-10,-34,10,-34,16+s,-1,5,-5,-6,-1,-15+s,-4]);line(c,'#e9c46a',1.6,[-9,-19,9,-19]);
    ell(c,'#e2dcc4',0,-40,9,10);eyes(c,-41,3.5,'#6fffe0');teeth(c,-34,5);poly(c,'#b8384e',[-12,-46,-6,-56,-3,-48,0,-62,4,-48,8,-56,12,-46]);
    line(c,'#6b4a2a',3.5,[16,0,16,-44]);ell(c,'#e2dcc4',16,-46,4);spark(c,16,-53,11,'#6fffe0')},
  tick(c,p){for(const d of[-1,1])for(let i=0;i<3;i++){const k=(i+p)%2*3;line(c,OUT,5,[d*7,-18+i*4,d*17,-22+i*7-k,d*20,-6+i*3-k]);line(c,'#7a3a26',2.6,[d*7,-18+i*4,d*17,-22+i*7-k,d*20,-6+i*3-k])}
    ell(c,'#d6602f',0,-17,13,12);spark(c,0,-16,12,'#ffc04a');line(c,OUT,1.5,[0,-28,-2,-18,3,-10]);eyes(c,-22,4,'#fff',1.8)},
  knight(c,p){legs(c,p,'#454c5c',7);poly(c,'#7d879a',[-14,-36,14,-36,10,-12,-10,-12]);poly(c,'#4b2a58',[-6,-32,6,-32,7,-6,0,-10,-7,-6]);
    for(const d of[-1,1])ell(c,'#949eb2',d*15,-34,8,7);ell(c,'#9ca6ba',0,-45,11,12);poly(c,'#140e1a',[-8,-47,8,-47,6,-43,1,-43,1,-36,-1,-36,-1,-43,-6,-43]);eyes(c,-45,3.5,'#7fd8ff',1.4);
    poly(c,'#5a6272',[-24,-32,-9,-32,-10,-15,-17,-7,-23,-15]);ell(c,'#b9c2cf',-16.5,-22,3);line(c,'#5a3b22',4,[18,-14,18,-22]);poly(c,'#c8d0de',[15,-22,21,-22,22,-50,18,-57,15,-50])},
};
function boss(c,B,i,p){
  const s=[0,2,0,-2][p];
  poly(c,'#2b1c30',[-34,-66,34,-66,58+s,-2,30,-16,10,0,-14,-14,-34,0,-58+s,-6]);
  legs(c,p,B.color,18);
  ell(c,B.color,0,-40,38,33);ell(c,'#c9b08a',0,-30,21,20);
  for(const d of[-1,1]){ell(c,B.color,d*42,-38+d*s,13,22);ell(c,B.color,d*46,-16+d*s,13,12);for(let k=-1;k<2;k++)poly(c,'#f4efe0',[d*46+k*7-3,-8+d*s,d*46+k*7,4+d*s,d*46+k*7+3,-8+d*s]);
    ell(c,'#4a3a55',d*30,-64,16,13);poly(c,'#e9dfc4',[d*26,-74,d*38,-92,d*37,-70])}
  ell(c,B.color,0,-72,23,21);for(const d of[-1,1])poly(c,'#e9dfc4',[d*14,-86,d*34,-92,d*42,-112,d*42,-86,d*21,-74]);
  eyes(c,-78,9,'#ffe14a',4.5);poly(c,'#2a1018',[-15,-67,15,-67,9,-55,-9,-55]);teeth(c,-67,13);
  if(i===2){poly(c,'#ffb020',[-18,-88,-15,-108,-7,-95,0,-116,7,-95,15,-108,18,-88]);spark(c,0,-98,14,'#ff5a7a')}
  if(i===1)spark(c,0,-34,20,'#d38bff');
}
/* ---- scenery ---- */
const PROPS=[
  c=>{line(c,OUT,11,[0,0,0,-34]);line(c,'#4a3427',7,[0,0,0,-34]);for(const [x,y,r] of[[0,-62,25],[-19,-45,20],[19,-46,20],[0,-40,22]])ell(c,'#2f5a45',x,y,r,r*.85);for(let i=0;i<14;i++){c.fillStyle='#5a9a6a88';c.fillRect(rand(-26,24),rand(-76,-42),3,3)}},
  c=>{poly(c,'#6c6f7c',[-22,0,-16,-18,-2,-24,14,-17,22,0]);poly(c,'#585b68',[6,0,13,-12,24,-9,29,0]);line(c,'#3f8a4a',4,[-15,-17,-2,-22,8,-19])},
  c=>{poly(c,'#7b7788',[-11,0,-11,-48,-4,-56,3,-46,11,-52,11,0]);poly(c,'#8e8a9c',[-15,0,-15,-9,15,-9,15,0]);line(c,OUT,1.5,[-3,-44,2,-30,-4,-16])},
  c=>{for(const [x,s] of[[-9,1],[5,1.4],[15,.8]]){line(c,'#d8d2bc',4*s,[x,0,x,-8*s]);spark(c,x,-9*s,13*s,'#4fd8c8');ell(c,'#5fc8c0',x,-9*s,7*s,4.5*s)}},
  c=>{line(c,OUT,9,[0,0,0,-26]);line(c,'#4b4d5c',5,[0,0,0,-26]);poly(c,'#5a5d6e',[-12,-36,12,-36,7,-26,-7,-26]);spark(c,0,-42,15,'#ff8a2a')},
  c=>{poly(c,'#8a8d99',[-11,0,-11,-22,-6,-29,6,-29,11,-22,11,0]);line(c,OUT,2.5,[0,-23,0,-9]);line(c,OUT,2.5,[-5,-18,5,-18])},
];
function buildSprites(){
  const frames=(w,h,fn)=>[0,1,2,3].map(p=>sprite(w,h,c=>fn(c,p)));
  for(const k in CLASSES){SPR[k]=frames(80,104,(c,p)=>hero(c,k,false,p));SPR[k+'+']=frames(80,104,(c,p)=>hero(c,k,true,p))}
  for(const k in FOES)SPR[k]=frames(72,90,FOES[k]);
  BOSSES.forEach((B,i)=>SPR[B.name]=frames(140,170,(c,p)=>boss(c,B,i,p)));
  SPR.props=PROPS.map(f=>sprite(100,124,f));
}
/* ground tile: seamless because every blot is drawn wrapped */
let ground;
function buildGround(){
  const S=768,s=document.createElement('canvas');s.width=s.height=S;const c=s.getContext('2d');
  c.fillStyle='#34452f';c.fillRect(0,0,S,S);
  const wrap=(x,y,fn)=>{for(const a of[-S,0,S])for(const b of[-S,0,S])fn(x+a,y+b)};
  const blot=(col,r,n)=>{for(let i=0;i<n;i++){const R=rand(r*.5,r);wrap(rand(0,S),rand(0,S),(x,y)=>{const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)})}};
  blot('#4d6a3acc',110,26);blot('#25331fcc',90,24);blot('#6b573acc',75,10);
  for(let i=0;i<1100;i++){const col=pick(['#5d7f45','#496a38','#6f9350','#2c3d25']);wrap(rand(0,S),rand(0,S),(x,y)=>{line(c,col,1.6,[x-3,y-5,x,y,x+1,y-8]);line(c,col,1.6,[x,y,x+4,y-5])})}
  for(let i=0;i<60;i++){const rx=rand(3,8);wrap(rand(0,S),rand(0,S),(x,y)=>{c.fillStyle='#0004';c.beginPath();c.ellipse(x+2,y+2,rx,rx*.6,0,0,TAU);c.fill();c.fillStyle='#727568';c.beginPath();c.ellipse(x,y,rx,rx*.6,0,0,TAU);c.fill()})}
  for(let i=0;i<70;i++){const col=pick(['#e8d86a','#d98ac8','#e8eef0']);wrap(rand(0,S),rand(0,S),(x,y)=>{c.fillStyle=col;for(const [a,b] of[[0,0],[5,2],[2,6]])c.fillRect(x+a,y+b,2.5,2.5)})}
  ground=cx.createPattern(s,'repeat');
}
/* props are placed by a fixed hash of the world cell, so the map is stable */
function scenery(x0,y0,x1,y1){
  const out=[],S=230;
  for(let i=Math.floor(x0/S);i<=x1/S;i++)for(let j=Math.floor(y0/S);j<=y1/S;j++){
    const h=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0;
    if(h%100<55&&(i||j))out.push({prop:(h>>>7)%PROPS.length,x:i*S+(h>>>11)%170,y:j*S+(h>>>19)%170});
  }
  return out;
}
const GLOW={};
function glow(x,y,r,col,a=1){
  let g=GLOW[col];
  if(!g){g=GLOW[col]=document.createElement('canvas');g.width=g.height=64;const c=g.getContext('2d'),q=c.createRadialGradient(32,32,0,32,32,32);
    q.addColorStop(0,col);q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,64,64)}
  cx.globalCompositeOperation='lighter';cx.globalAlpha=a;cx.drawImage(g,x-r,y-r,r*2,r*2);cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
}
function shadow(x,y,r){cx.fillStyle='#0006';cx.beginPath();cx.ellipse(x,y,r,r*.38,0,0,TAU);cx.fill()}
function put(sp,x,y,scale=1,flip=1,squash=0){
  cx.save();cx.translate(x,y);cx.scale(flip*scale*(1+squash),scale*(1-squash));
  cx.drawImage(sp.s,-sp.w/2,-sp.h*.72,sp.w,sp.h);cx.restore();
}
function disc(x,y,r,c,a=1){cx.globalAlpha=a;cx.fillStyle=c;cx.beginPath();cx.arc(x,y,r,0,TAU);cx.fill();cx.globalAlpha=1}
function circle(x,y,r,c,w,a=1){cx.globalAlpha=a;cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.arc(x,y,r,0,TAU);cx.stroke();cx.globalAlpha=1}
function drawShot(s){
  if(s.shape!=='axe')glow(s.x,s.y,s.shape==='orb'?30:22,s.c,.75);
  cx.save();cx.translate(s.x,s.y);cx.rotate(s.shape==='axe'?s.age*18:Math.atan2(s.vy,s.vx));
  if(s.shape==='axe'){poly(cx,'#7a5230',[-2,-13,2,-13,2,13,-2,13]);poly(cx,'#dfe6ee',[2,-13,14,-9,14,1,2,-3])}
  else if(s.shape==='ice'){poly(cx,'#c8f2ff',[14,0,-4,-5,-12,0,-4,5])}
  else{disc(-9,0,6,s.c,.35);disc(-4,0,8,s.c,.6);disc(0,0,s.shape==='orb'?9:6,s.c);disc(1,0,3,'#fff')}
  cx.restore();
}
function render(){
  const P=G.p;
  cx.setTransform(DPR,0,0,DPR,0,0);
  const sk=G.shake>0?G.shake*10:0;
  const ox=W/2/ZOOM-P.x+rand(-sk,sk),oy=H/2/ZOOM-P.y+rand(-sk,sk);
  cx.scale(ZOOM,ZOOM);cx.translate(ox,oy);
  cx.fillStyle=ground;cx.fillRect(-ox-20,-oy-20,W/ZOOM+40,H/ZOOM+40);
  for(const z of G.zones){
    if(z.strike||z.hostile){const k=1-z.t/z.max;disc(z.x,z.y,z.r,z.c,.1);disc(z.x,z.y,z.r*k,z.c,z.hostile?.35:.2);circle(z.x,z.y,z.r,z.c,2,.8);
      if(z.strike&&z.max>.3){disc(z.x,z.y-(1-k)*260,12+k*10,z.c);disc(z.x,z.y-(1-k)*260,6,'#fff')}}
    else if(z.style==='fire'){glow(z.x,z.y,z.r*1.5,z.c,.45);disc(z.x,z.y,z.r,z.c,.22);for(let i=0;i<7;i++){const a=i*2.4+G.t,rr=z.r*(.25+(i%3)*.25),fx=z.x+Math.cos(a)*rr,fy=z.y+Math.sin(a)*rr*.8,h=10+Math.sin(G.t*9+i)*5;cx.fillStyle='#ffb347';cx.globalAlpha=.75;cx.beginPath();cx.moveTo(fx-5,fy);cx.lineTo(fx,fy-h);cx.lineTo(fx+5,fy);cx.fill();cx.globalAlpha=1}}
    else{disc(z.x,z.y,z.r,z.c,.09);cx.lineCap='round';for(let i=0;i<3;i++){const a=G.t*12+i*TAU/3;cx.strokeStyle=z.c;cx.lineWidth=7;cx.globalAlpha=.6;cx.beginPath();cx.arc(z.x,z.y,z.r*.85,a,a+1.3);cx.stroke()}cx.globalAlpha=1}
  }
  for(const g of G.gems){
    if(g.chest){shadow(g.x,g.y+8,12);cx.fillStyle='#8a5a2a';cx.fillRect(g.x-12,g.y-9,24,18);cx.fillStyle='#ffcf4a';cx.fillRect(g.x-12,g.y-3,24,4);cx.fillRect(g.x-3,g.y-5,6,9);circle(g.x,g.y,18+Math.sin(G.t*5)*3,'#ffcf4a',2,.6)}
    else if(g.food){disc(g.x,g.y,7,'#c96a4a');disc(g.x+5,g.y-5,3,'#f0ead8')}
    else{const s=g.v>=5?7:4.5;cx.fillStyle=g.v>=20?'#ff5fa2':g.v>=5?'#5affb0':'#52b7ff';cx.beginPath();cx.moveTo(g.x,g.y-s);cx.lineTo(g.x+s*.7,g.y);cx.lineTo(g.x,g.y+s);cx.lineTo(g.x-s*.7,g.y);cx.fill()}
  }
  const decor=scenery(-ox-100,-oy-100,-ox+W/ZOOM+100,-oy+H/ZOOM+140);
  for(const d of decor)if(d.prop===4)glow(d.x,d.y-20,90,'#ff8a2a',.28+Math.sin(G.t*11+d.x)*.05);else if(d.prop===3)glow(d.x,d.y-8,48,'#2fd8c8',.25);
  const list=[...G.enemies,...decor,...G.minions.map(m=>({m,y:m.y})),{pl:1,y:P.y}].sort((a,b)=>a.y-b.y);
  const vw=W/2/ZOOM+90,vh=H/2/ZOOM+110;
  for(const e of list){
    if(e.prop!==undefined){shadow(e.x,e.y,e.prop===0?30:18);cx.globalAlpha=e.y>P.y&&e.y-P.y<90&&Math.abs(e.x-P.x)<40?.45:1;put(SPR.props[e.prop],e.x,e.y);cx.globalAlpha=1;continue}
    if(e.pl){
      if(P.hero){const c=CLASSES[P.cls].prestige.color;disc(P.x,P.y+6,30+Math.sin(G.t*4)*3,c,.16);circle(P.x,P.y+6,26,c,2,.6)}
      glow(P.x,P.y-6,130,'#ffd9a0',.13);shadow(P.x,P.y+14,18);cx.globalAlpha=P.inv>0&&(G.t*20|0)%2?.4:1;
      put(SPR[P.cls+(P.hero?'+':'')][P.walk?(P.walk*.8|0)%4:0],P.x,P.y+14-Math.abs(Math.sin(P.walk*.8*Math.PI/2))*2,1,P.face);cx.globalAlpha=1;continue;
    }
    if(e.m){const m=e.m,col=ABILITIES[m.id].color;shadow(m.x,m.y+8,9);
      if(m.id==='mirror'){cx.globalAlpha=.55;put(SPR[P.cls+'+'][(G.t*8+m.i|0)%4],m.x,m.y+12,.75,P.face);cx.globalAlpha=1}else{put(SPR.imp[(G.t*8+m.i|0)%4],m.x,m.y+12,.8);circle(m.x,m.y,13,col,2,.8)}
      continue}
    if(Math.abs(e.x-P.x)>vw||Math.abs(e.y-P.y)>vh)continue;
    shadow(e.x,e.y+e.r,e.r*1.1);
    if(e.elite)circle(e.x,e.y,e.r+5,'#ffb020',3,.8);
    const sp=SPR[e.boss?e.name:e.key][e.freeze>0?0:(G.t*(e.key==='bat'?13:7)+e.max|0)%4],sc=e.boss?e.r/46:e.elite?1.55:1;
    const bob=e.freeze>0?0:Math.sin(G.t*9+e.max)*.05;
    put(sp,e.x,e.y+e.r,sc,P.x<e.x?-1:1,bob);
    if(e.flash>0)glow(e.x,e.y-e.r*.5,e.r*1.8,'#ffffff',.8);
    if(e.freeze>0)disc(e.x,e.y-2,e.r+3,'#9fe4ff',.4);else if(e.chill>0)circle(e.x,e.y+e.r*.6,e.r*.7,'#9fe4ff',2,.8);
    let i=0;for(const k in e.dot)disc(e.x-8+i++*8,e.y-e.r-14,3,k==='burn'?'#ff8a3d':k==='bleed'?'#e0455a':'#9be35c');
    if(e.shield>0)circle(e.x,e.y-3,e.r+2,'#cfe8ff',2,.9);
    if(e.elite||e.boss){const w=e.r*2;cx.fillStyle='#000a';cx.fillRect(e.x-w/2,e.y+e.r+4,w,5);cx.fillStyle='#e0455a';cx.fillRect(e.x-w/2,e.y+e.r+4,w*Math.max(0,e.hp/e.max),5)}
  }
  for(const id in G.abil){const a=G.abil[id],A=ABILITIES[id];if(A.type!=='orbit'||!a.pts)continue;
    for(const [x,y,q] of a.pts){if(A.shape==='sword'){cx.save();cx.translate(x,y);cx.rotate(q+Math.PI/2);poly(cx,A.color,[0,-16,4,-9,3,8,-3,8,-4,-9]);poly(cx,'#8a6a2a',[-8,8,8,8,8,11,-8,11]);cx.restore()}else{glow(x,y,26,A.color,.8);disc(x,y,8,A.color);disc(x,y,3,'#fff')}}}
  for(const s of G.shots)drawShot(s);
  for(const s of G.foe){glow(s.x,s.y,18,'#ff2d55',.8);disc(s.x,s.y,8,'#ff2d55',.45);disc(s.x,s.y,5,'#ff5a7a');disc(s.x,s.y,2,'#fff')}
  for(const f of G.fx){
    const k=f.max?f.t/f.max:1;
    if(f.type==='ring')glow(f.x,f.y,f.r*1.1,f.c,k*.35),circle(f.x,f.y,f.r*(1-k*.6),f.c,2+5*k,k);
    else if(f.type==='flash'){disc(f.x,f.y,f.r,f.c,k*.35);glow(f.x,f.y,f.r*1.7,f.c,k)}
    else if(f.type==='slash'){cx.globalAlpha=k*.75;cx.fillStyle=f.c;cx.beginPath();cx.arc(f.x,f.y,f.r,f.a-f.arc/2,f.a+f.arc/2);cx.arc(f.x,f.y,f.r*.6,f.a+f.arc/2,f.a-f.arc/2,true);cx.fill();cx.globalAlpha=1}
    else if(f.type==='bit'){glow(f.x,f.y,9,f.c,f.t*2);cx.fillStyle=f.c;cx.fillRect(f.x-2.5,f.y-2.5,5,5)}
    else if(f.type==='bolt'){cx.strokeStyle=f.c;for(const [w,a] of[[7,.3],[2.5,1]]){cx.lineWidth=w;cx.globalAlpha=a*k;cx.beginPath();f.pts.forEach(([x,y],i)=>{if(!i)return cx.moveTo(x,y);const p=f.pts[i-1];cx.lineTo((p[0]+x)/2+rand(-12,12),(p[1]+y)/2+rand(-12,12));cx.lineTo(x,y)});cx.stroke()}cx.globalAlpha=1}
    else if(f.type==='beam'){cx.strokeStyle=f.c;cx.lineWidth=2+3*k;cx.globalAlpha=.8;cx.beginPath();cx.moveTo(P.x,P.y-10);cx.quadraticCurveTo((P.x+f.e.x)/2+Math.sin(G.t*14)*18,(P.y+f.e.y)/2-18,f.e.x,f.e.y);cx.stroke();cx.globalAlpha=1}
  }
  for(let i=0;i<22;i++){const fx=((i*197.3+G.t*(8+i%5)-P.x*.9)%(W/ZOOM)+W/ZOOM)%(W/ZOOM)-ox,fy=((i*131.7+Math.sin(G.t*.7+i)*30-P.y*.9)%(H/ZOOM)+H/ZOOM)%(H/ZOOM)-oy;glow(fx,fy,7,'#d8ff8a',.35+.35*Math.sin(G.t*3+i*2))}
  cx.textAlign='center';
  for(const t of G.texts){cx.font=`800 ${t.big?17:12}px system-ui`;cx.globalAlpha=Math.min(1,t.t*3);cx.lineWidth=3;cx.strokeStyle='#000c';cx.strokeText(t.s,t.x,t.y);cx.fillStyle=t.c;cx.fillText(t.s,t.x,t.y)}
  cx.globalAlpha=1;
  cx.setTransform(DPR,0,0,DPR,0,0);
  const g=cx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)*.6);
  g.addColorStop(0,'#0000');g.addColorStop(1,'#0a0612cc');cx.fillStyle=g;cx.fillRect(0,0,W,H);
}
