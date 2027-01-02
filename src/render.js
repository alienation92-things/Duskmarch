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

/* Sprites and ground are pre-rendered images (src/assets.js, built by art/render_sprites.py) */
const SPR={}, PROP_COUNT=6;
const OUT='#140e1a';
/* small flat shapes for weapons and projectiles drawn live */
function poly(c,fill,p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.lineWidth=2;c.strokeStyle=OUT;c.stroke();c.fillStyle=fill;c.fill()}
function load(src,w,h){const s=new Image();s.src=src;return {s,w,h}}
function buildSprites(){
  for(const k in CLASSES)for(const n of [k,k+'+',k+'+1',k+'+2',k+'+3'])SPR[n]=ART[n].map(u=>load(u,80,104));
  for(const k of Object.keys(PETS))SPR['pet_'+k]=ART['pet_'+k].map(u=>load(u,72,90));
  for(const k of ['wolf','totem','treant','totemstorm','totemstone','totemspring','bear','cat','stag'])SPR[k]=ART[k].map(u=>load(u,72,90));
  for(const k in ENEMIES)SPR[k]=ART[k].map(u=>load(u,72,90));
  for(const B of Object.values(MAPS).flatMap(m=>m.bosses))SPR[B.name]=ART[B.name].map(u=>load(u,140,170));
  SPR.props=ART.props.map(u=>load(u,100,124));
  SPR.ground=load(ART.ground[0],640,640);SPR.ground2=load(ART.ground2[0],640,640);SPR.ground3=load(ART.ground3[0],640,640);SPR[SECRET.name]=ART[SECRET.name].map(u=>load(u,140,170));
  return Promise.all(Object.values(SPR).flat().map(v=>v.s.decode().catch(()=>{})));
}
let ground;
function buildGround(){}
const PATTERNS={};
function groundFor(){const k=curMap().ground;return PATTERNS[k]||(PATTERNS[k]=cx.createPattern(SPR[k].s,'repeat'))}
/* flat-colour copy of a sprite, used for the hero outline and hit flashes */
function silhouette(sp,col){
  const m=sp.sil||(sp.sil={});let c=m[col];
  if(!c){c=m[col]=document.createElement('canvas');c.width=sp.s.naturalWidth;c.height=sp.s.naturalHeight;const x=c.getContext('2d');x.drawImage(sp.s,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height)}
  return c;
}
let FXA=1;
/* props are placed by a fixed hash of the world cell, so the map is stable */
function scenery(x0,y0,x1,y1){
  const out=[],S=230;
  for(let i=Math.floor(x0/S);i<=x1/S;i++)for(let j=Math.floor(y0/S);j<=y1/S;j++){
    const h=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0;
    if(h%100<55&&(i||j))out.push({prop:(h>>>7)%PROP_COUNT,x:i*S+(h>>>11)%170,y:j*S+(h>>>19)%170});
  }
  return out;
}
const GLOW={};
function glow(x,y,r,col,a=1){
  let g=GLOW[col];
  if(!g){g=GLOW[col]=document.createElement('canvas');g.width=g.height=64;const c=g.getContext('2d'),q=c.createRadialGradient(32,32,0,32,32,32);
    q.addColorStop(0,col);q.addColorStop(1,'#0000');c.fillStyle=q;c.fillRect(0,0,64,64)}
  cx.globalCompositeOperation='lighter';cx.globalAlpha=a*FXA;cx.drawImage(g,x-r,y-r,r*2,r*2);cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
}
function shadow(x,y,r){cx.fillStyle='#0006';cx.beginPath();cx.ellipse(x,y,r,r*.38,0,0,TAU);cx.fill()}
function put(sp,x,y,scale=1,flip=1,squash=0,img=sp.s){
  cx.save();cx.translate(x,y);cx.scale(flip*scale*(1+squash),scale*(1-squash));
  cx.imageSmoothingEnabled=false;
  if(sp.s.naturalWidth===88)cx.drawImage(img,-33,-79,66,84);
  else cx.drawImage(img,-sp.w/2,-sp.h*.72,sp.w,sp.h);
  cx.restore();
}
function disc(x,y,r,c,a=1){cx.globalAlpha=a*FXA;cx.fillStyle=c;cx.beginPath();cx.arc(x,y,r,0,TAU);cx.fill();cx.globalAlpha=1}
function circle(x,y,r,c,w,a=1){cx.globalAlpha=a*FXA;cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.arc(x,y,r,0,TAU);cx.stroke();cx.globalAlpha=1}
function drawShot(s){
  if(['arrow','knife','thorn','hammer'].includes(s.shape)){
    glow(s.x,s.y,16,s.c,.6);cx.save();cx.translate(s.x,s.y);cx.rotate(s.shape==='hammer'?s.age*16:Math.atan2(s.vy,s.vx));
    if(s.shape==='hammer'){poly(cx,'#7a5230',[-2,-2,2,-2,2,15,-2,15]);poly(cx,'#ffe9a0',[-11,-12,11,-12,11,-2,-11,-2])}
    else if(s.shape==='knife')poly(cx,'#dfe6ee',[12,0,-2,-4,-8,0,-2,4]);
    else{poly(cx,s.shape==='thorn'?'#5a8a2a':'#a5773f',[-14,-1.5,8,-1.5,8,1.5,-14,1.5]);poly(cx,s.shape==='thorn'?'#b6e03c':'#dfe6ee',[16,0,6,-5,6,5])}
    cx.restore();return}
  if(s.shape!=='axe')glow(s.x,s.y,s.shape==='orb'?30:22,s.c,.75);
  cx.save();cx.translate(s.x,s.y);cx.rotate(s.shape==='axe'?s.age*18:Math.atan2(s.vy,s.vx));
  if(s.shape==='axe'){poly(cx,'#7a5230',[-2,-13,2,-13,2,13,-2,13]);poly(cx,'#dfe6ee',[2,-13,14,-9,14,1,2,-3])}
  else if(s.shape==='ice'){poly(cx,'#c8f2ff',[14,0,-4,-5,-12,0,-4,5])}
  else{disc(-9,0,6,s.c,.35);disc(-4,0,8,s.c,.6);disc(0,0,s.shape==='orb'?9:6,s.c);disc(1,0,3,'#fff')}
  cx.restore();
}
/* one mark per class, drawn when a bigger skill goes off */
function sigil(f,k){
  const R=(1-k)*26+30,c=f.c,g=1-k;cx.save();cx.translate(f.x,f.y+8);cx.scale(1,.62);cx.globalAlpha=k;cx.strokeStyle=c;cx.fillStyle=c;cx.lineWidth=3;
  const star=(n,step,r)=>{cx.beginPath();for(let i=0;i<=n;i++){const a=i*step*TAU/n-1.57;i?cx.lineTo(Math.cos(a)*r,Math.sin(a)*r):cx.moveTo(Math.cos(a)*r,Math.sin(a)*r)}cx.stroke()};
  const ringAt=r=>{cx.beginPath();cx.arc(0,0,r,0,TAU);cx.stroke()};
  const spokes=(n,fn)=>{for(let i=0;i<n;i++){cx.save();cx.rotate(i*TAU/n+g);fn(i);cx.restore()}};
  const path=p=>{cx.beginPath();p.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.closePath();cx.fill()};
  if(f.cls==='warrior')spokes(4,()=>path([[R-14,-5],[R+14,0],[R-14,5]]));
  else if(f.cls==='mage'){ringAt(R);star(3,1,R);cx.rotate(3.14);star(3,1,R)}
  else if(f.cls==='warlock'){ringAt(R);cx.rotate(g);star(5,2,R)}
  else if(f.cls==='paladin'){ringAt(R);cx.fillRect(-4,-R,8,R*2);cx.fillRect(-R*.7,-R*.45,R*1.4,8)}
  else if(f.cls==='hunter')spokes(6,()=>path([[R,-9],[R+14,0],[R,9],[R+5,0]]));
  else if(f.cls==='rogue')spokes(7,i=>{cx.globalAlpha=k*.6;cx.beginPath();cx.arc(R,0,6+i%3*3,0,TAU);cx.fill()});
  else if(f.cls==='priest')spokes(12,i=>path([[10,-2],[i%2?R+6:R+18,0],[10,2]]));
  else if(f.cls==='shaman'){cx.beginPath();for(let i=0;i<=24;i++){const a=i*TAU/24+g,r=R+(i%2?9:-5);cx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}cx.stroke()}
  else spokes(6,()=>{cx.beginPath();cx.ellipse(R,0,11,5,.6,0,TAU);cx.fill()});
  cx.restore();
}
function render(){
  const P=G.p;
  cx.setTransform(DPR,0,0,DPR,0,0);
  const sk=G.shake>0&&!SAVE.noShake?G.shake*10:0;
  const ox=W/2/ZOOM-P.x+rand(-sk,sk),oy=H/2/ZOOM-P.y+rand(-sk,sk);
  cx.scale(ZOOM,ZOOM);cx.translate(ox,oy);
  cx.fillStyle=groundFor();cx.fillRect(-ox-20,-oy-20,W/ZOOM+40,H/ZOOM+40);
  for(const z of G.zones){
    if(z.trap||z.totem)continue;
    FXA=z.hostile?1:.55;
    if(z.style==='holy'){glow(z.x,z.y,z.r*1.3,z.c,.35);disc(z.x,z.y,z.r,z.c,.14);circle(z.x,z.y,z.r,z.c,3,.8);circle(z.x,z.y,z.r*.6,z.c,1.5,.6);continue}
    if(z.strike||z.hostile){const k=1-z.t/z.max;disc(z.x,z.y,z.r,z.c,.1);disc(z.x,z.y,z.r*k,z.c,z.hostile?.35:.2);circle(z.x,z.y,z.r,z.c,2,.8);
      if(z.strike&&z.max>.3){disc(z.x,z.y-(1-k)*260,12+k*10,z.c);disc(z.x,z.y-(1-k)*260,6,'#fff')}}
    else if(z.style==='fire'){glow(z.x,z.y,z.r*1.5,z.c,.45);disc(z.x,z.y,z.r,z.c,.22);for(let i=0;i<7;i++){const a=i*2.4+G.t,rr=z.r*(.25+(i%3)*.25),fx=z.x+Math.cos(a)*rr,fy=z.y+Math.sin(a)*rr*.8,h=10+Math.sin(G.t*9+i)*5;cx.fillStyle='#ffb347';cx.globalAlpha=.75;cx.beginPath();cx.moveTo(fx-5,fy);cx.lineTo(fx,fy-h);cx.lineTo(fx+5,fy);cx.fill();cx.globalAlpha=1}}
    else{disc(z.x,z.y,z.r,z.c,.09);cx.lineCap='round';for(let i=0;i<3;i++){const a=G.t*12+i*TAU/3;cx.strokeStyle=z.c;cx.lineWidth=7;cx.globalAlpha=.6;cx.beginPath();cx.arc(z.x,z.y,z.r*.85,a,a+1.3);cx.stroke()}cx.globalAlpha=1}
  }
  FXA=1;
  const ev=G.event;
  for(const s of G.sites){const c=SITES[s.type].color,R=SITES[s.type].r;
    if(s.type==='chest'){shadow(s.x,s.y+10,18);glow(s.x,s.y,50,c,.7);poly(cx,'#6a4220',[s.x-18,s.y-10,s.x+18,s.y-10,s.x+18,s.y+12,s.x-18,s.y+12]);poly(cx,'#c8923a',[s.x-18,s.y-10,s.x-12,s.y-19,s.x+12,s.y-19,s.x+18,s.y-10]);poly(cx,c,[s.x-4,s.y-9,s.x+4,s.y-9,s.x+4,s.y+3,s.x-4,s.y+3])}
    else if(s.type==='ruin'){disc(s.x,s.y,R,c,.1);circle(s.x,s.y,R,c,2,.7);for(const [dx,h] of[[-30,34],[0,50],[30,26]]){shadow(s.x+dx,s.y+6,12);poly(cx,'#7d8796',[s.x+dx-8,s.y+6,s.x+dx-7,s.y+6-h,s.x+dx+3,s.y-h,s.x+dx+8,s.y+6])}
      if(s.hold){cx.strokeStyle='#fff';cx.lineWidth=5;cx.beginPath();cx.arc(s.x,s.y,R-8,-1.57,-1.57+TAU*s.hold/SITES.ruin.time);cx.stroke()}}
    else if(s.type==='altar'){shadow(s.x,s.y+14,26);glow(s.x,s.y-10,75,'#b060ff',.55+.2*Math.sin(G.t*4));circle(s.x,s.y,34,'#b060ff',2,.7);poly(cx,'#4a3a5a',[s.x-22,s.y+14,s.x-16,s.y-6,s.x+16,s.y-6,s.x+22,s.y+14]);poly(cx,'#6a5a7a',[s.x-20,s.y-6,s.x-20,s.y-13,s.x+20,s.y-13,s.x+20,s.y-6]);disc(s.x,s.y-24+Math.sin(G.t*3)*3,7,'#d08bff')}
    else if(s.type==='merchant'){shadow(s.x,s.y+14,30);glow(s.x,s.y,70,c,.5);poly(cx,'#5a3a1a',[s.x-26,s.y-4,s.x+26,s.y-4,s.x+26,s.y+16,s.x-26,s.y+16]);poly(cx,'#8a2a3a',[s.x-34,s.y-4,s.x,s.y-36,s.x+34,s.y-4]);poly(cx,'#e8c060',[s.x-12,s.y-4,s.x,s.y-36,s.x+12,s.y-4]);disc(s.x-14,s.y+5,4,'#ffd76a');disc(s.x,s.y+7,5,'#7fd8ff');disc(s.x+14,s.y+5,4,'#ff6a8a')}
    else{disc(s.x,s.y,R,'#3a1420',.55);circle(s.x,s.y,R,c,2,.6);for(let i=0;i<22;i++){const a=i*2.4,q=R*Math.sqrt((i+.5)/22)*.92,x=s.x+Math.cos(a)*q,y=s.y+Math.sin(a)*q;poly(cx,i%3?'#6a2a34':'#8a3a48',[x-7,y+4,x,y-11,x+3,y+1,x+9,y-5,x+5,y+5])}}
  }
  if(ev&&ev.type==='shrine'){disc(ev.x,ev.y,60,'#ffe9a0',.18);circle(ev.x,ev.y,60,'#ffe9a0',3,.9);cx.strokeStyle='#fff';cx.lineWidth=6;cx.beginPath();cx.arc(ev.x,ev.y,48,-1.57,-1.57+TAU*Math.min(1,ev.hold/3));cx.stroke();glow(ev.x,ev.y-20,70,'#ffe9a0',.7);poly(cx,'#cfc6b0',[ev.x-9,ev.y+8,ev.x-5,ev.y-30,ev.x,ev.y-42,ev.x+5,ev.y-30,ev.x+9,ev.y+8])}
  for(const z of G.zones){
    if(z.trap){glow(z.x,z.y,20,z.c,.5+.3*Math.sin(G.t*6));circle(z.x,z.y,10,z.c,3,.9);disc(z.x,z.y,4,'#fff',.8)}
    else if(z.totem){shadow(z.x,z.y+4,14);put(SPR[z.totem==='slam'?'treant':z.art][(G.t*6|0)%4],z.x,z.y+6);glow(z.x,z.y-30,26,z.c,.6);circle(z.x,z.y,z.totem==='slam'||z.totem==='stone'||z.totem==='spring'?z.sr*(z.totem==='slam'?1:1.4):18,z.c,1,.16)}
  }
  for(const g of G.gems){
    if(g.magnet){glow(g.x,g.y,32,'#7fd8ff',.9);cx.font='24px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText('🧲',g.x,g.y+Math.sin(G.t*5)*3)}
    else if(g.gear){glow(g.x,g.y,34,'#7dffcf',.9);circle(g.x,g.y,16+Math.sin(G.t*5)*3,'#7dffcf',2,.9);cx.font='22px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(GEAR[g.gear].icon,g.x,g.y)}
    else if(g.chest){shadow(g.x,g.y+8,12);cx.fillStyle='#8a5a2a';cx.fillRect(g.x-12,g.y-9,24,18);cx.fillStyle='#ffcf4a';cx.fillRect(g.x-12,g.y-3,24,4);cx.fillRect(g.x-3,g.y-5,6,9);circle(g.x,g.y,18+Math.sin(G.t*5)*3,'#ffcf4a',2,.6)}
    else if(g.food){disc(g.x,g.y,7,'#c96a4a');disc(g.x+5,g.y-5,3,'#f0ead8')}
    else{const s=g.v>=5?7:4.5;cx.fillStyle=g.v>=20?'#ff5fa2':g.v>=5?'#5affb0':'#52b7ff';cx.beginPath();cx.moveTo(g.x,g.y-s);cx.lineTo(g.x+s*.7,g.y);cx.lineTo(g.x,g.y+s);cx.lineTo(g.x-s*.7,g.y);cx.fill()}
  }
  const decor=scenery(-ox-100,-oy-100,-ox+W/ZOOM+100,-oy+H/ZOOM+140);
  for(const d of decor)if(d.prop===4)glow(d.x,d.y-20,90,'#ff8a2a',.28+Math.sin(G.t*11+d.x)*.05);else if(d.prop===3)glow(d.x,d.y-8,48,'#2fd8c8',.25);
  const list=[...G.enemies,...decor,...G.minions.map(m=>({m,y:m.y})),{pl:1,y:P.y}].sort((a,b)=>a.y-b.y);
  const vw=W/2/ZOOM+90,vh=H/2/ZOOM+110;
  for(const e of list){
    if(e.prop!==undefined){shadow(e.x,e.y,e.prop===0?30:18);cx.globalAlpha=e.y>P.y&&e.y-P.y<90&&Math.abs(e.x-P.x)<40?.45:1;put(SPR.props[e.prop],e.x,e.y);cx.globalAlpha=1;continue}
    if(e.pl)continue;
    if(e.m){const m=e.m,col=ABILITIES[m.id].color;shadow(m.x,m.y+8,9);
      const pet=ABILITIES[m.id].pet;
      if(pet==='wolf'){put(SPR.wolf[(G.t*16+m.i|0)%SPR.wolf.length],m.x,m.y+12,.9,P.face)}
      else if(m.id==='mirror'||pet==='mirror'){cx.globalAlpha=.55;put(SPR[heroSkin()][(G.t*16+m.i|0)%SPR[heroSkin()].length],m.x,m.y+12,.75,P.face);cx.globalAlpha=1}else{put(SPR.imp[(G.t*16+m.i|0)%SPR.imp.length],m.x,m.y+12,.8);circle(m.x,m.y,13,col,2,.8)}
      continue}
    if(Math.abs(e.x-P.x)>vw||Math.abs(e.y-P.y)>vh)continue;
    shadow(e.x,e.y+e.r,e.r*1.1);
    if(e.elite)circle(e.x,e.y,e.r+5,e.affix==='Splitting'?'#8dff9a':e.affix==='Warding'?'#7fd8ff':e.affix==='Blinking'?'#d08bff':'#ffb020',3,.8);
    if(e.elite&&e.affix){cx.globalAlpha=.95;cx.fillStyle='#fff';cx.font='bold 10px sans-serif';cx.textAlign='center';cx.fillText(e.affix,e.x,e.y-e.r-14);cx.globalAlpha=1}
    if(e.wind>0||e.dwind>0)circle(e.x,e.y,e.r+10+(e.wind||e.dwind)*30,'#ff3b3b',3,.9);
    const sp=SPR[e.boss?e.name:e.key][e.freeze>0?0:(G.t*(e.key==='bat'?26:14)+e.max|0)%SPR[e.boss?e.name:e.key].length],sc=e.boss?e.r/46:e.elite?1.55:1;
    const bob=e.freeze>0?0:Math.sin(G.t*9+e.max)*.05;
    put(sp,e.x,e.y+e.r,sc,P.x<e.x?-1:1,bob);
    if(e.flash>0){cx.globalAlpha=.7;put(sp,e.x,e.y+e.r,sc,P.x<e.x?-1:1,bob,silhouette(sp,'#fff'));cx.globalAlpha=1}
    if(e.hoarder)glow(e.x,e.y,45,'#ffd24a',.9);
    if(e.freeze>0)disc(e.x,e.y-2,e.r+3,'#9fe4ff',.4);else if(e.chill>0)circle(e.x,e.y+e.r*.6,e.r*.7,'#9fe4ff',2,.8);
    let i=0;for(const k in e.dot)disc(e.x-8+i++*8,e.y-e.r-14,3,k==='burn'?'#ff8a3d':k==='bleed'?'#e0455a':k==='poison'?'#d4ff3c':'#b27bff');
    if(e.shield>0)circle(e.x,e.y-3,e.r+2,'#cfe8ff',2,.9);
    if(e.boss){if(e.phase)circle(e.x,e.y+e.r*.6,e.r*1.15+Math.sin(G.t*9)*4,'#ff3b3b',3,.8);
      if(e.cd<.9){const k=1-Math.max(0,e.cd)/.9;circle(e.x,e.y,e.r*(2.2-k),'#ff5a5a',3+k*3,.9);cx.font='900 30px sans-serif';cx.textAlign='center';cx.fillStyle='#ffdd55';cx.fillText('!',e.x,e.y-e.r*2)}}
    if(e.elite||e.boss){const w=e.r*2;cx.fillStyle='#000a';cx.fillRect(e.x-w/2,e.y+e.r+4,w,5);cx.fillStyle='#e0455a';cx.fillRect(e.x-w/2,e.y+e.r+4,w*Math.max(0,e.hp/e.max),5)}
  }
  for(const id in G.abil){const a=G.abil[id],A=ABILITIES[id];if(A.type!=='orbit'||!a.pts)continue;
    for(const [x,y,q] of a.pts){if(A.shape==='sword'){cx.save();cx.translate(x,y);cx.rotate(q+Math.PI/2);poly(cx,A.color,[0,-16,4,-9,3,8,-3,8,-4,-9]);poly(cx,'#8a6a2a',[-8,8,8,8,8,11,-8,11]);cx.restore()}else{glow(x,y,26,A.color,.8);disc(x,y,8,A.color);disc(x,y,3,'#fff')}}}
  FXA=.6;
  for(const s of G.shots)drawShot(s);
  FXA=1;
  for(const s of G.foe){glow(s.x,s.y,18,'#ff2d55',.8);disc(s.x,s.y,8,'#ff2d55',.45);disc(s.x,s.y,5,'#ff5a7a');disc(s.x,s.y,2,'#fff')}
  FXA=.55;
  for(const f of G.fx){
    const k=f.max?f.t/f.max:1;
    if(drawFx(f,k,P))continue;
    if(f.type==='puff')disc(f.x,f.y,f.r*(1.2-k),f.c,k*.7),circle(f.x,f.y,f.r*(1.6-k),'#fff',2,k);
    else if(f.type==='ring')glow(f.x,f.y,f.r*1.1,f.c,k*.35),circle(f.x,f.y,f.r*(1-k*.6),f.c,2+5*k,k);
    else if(f.type==='flash'){disc(f.x,f.y,f.r,f.c,k*.35);glow(f.x,f.y,f.r*1.7,f.c,k)}
    else if(f.type==='slash'){cx.globalAlpha=k*.75;cx.fillStyle=f.c;cx.beginPath();cx.arc(f.x,f.y,f.r,f.a-f.arc/2,f.a+f.arc/2);cx.arc(f.x,f.y,f.r*.6,f.a+f.arc/2,f.a-f.arc/2,true);cx.fill();cx.globalAlpha=1}
    else if(f.type==='sigil')sigil(f,k);
    else if(f.type==='bit'){glow(f.x,f.y,9,f.c,f.t*2);cx.fillStyle=f.c;cx.fillRect(f.x-2.5,f.y-2.5,5,5)}
    else if(f.type==='bolt'){cx.strokeStyle=f.c;for(const [w,a] of[[7,.3],[2.5,1]]){cx.lineWidth=w;cx.globalAlpha=a*k;cx.beginPath();f.pts.forEach(([x,y],i)=>{if(!i)return cx.moveTo(x,y);const p=f.pts[i-1];cx.lineTo((p[0]+x)/2+rand(-12,12),(p[1]+y)/2+rand(-12,12));cx.lineTo(x,y)});cx.stroke()}cx.globalAlpha=1}
    else if(f.type==='beam'){cx.strokeStyle=f.c;cx.lineWidth=2+3*k;cx.globalAlpha=.8;cx.beginPath();cx.moveTo(P.x,P.y-10);cx.quadraticCurveTo((P.x+f.e.x)/2+Math.sin(G.t*14)*18,(P.y+f.e.y)/2-18,f.e.x,f.e.y);cx.stroke();cx.globalAlpha=1}
  }
  if(G.pet){const m=G.pet;shadow(m.x,m.y+10,11);glow(m.x,m.y-8,30,PETS[m.id].color,.5);put(SPR['pet_'+m.id][(G.t*14|0)%SPR['pet_'+m.id].length],m.x,m.y+12-(m.id==='hound'?0:10+Math.sin(G.t*4)*4),.62,P.x<m.x?-1:1)}
  if(G.ally){const m=G.ally,set=SPR[ALLIES[m.id].sprite];shadow(m.x,m.y+14,13);circle(m.x,m.y+10,15,'#7dff8a',2,.6);put(set[(G.t*12|0)%set.length],m.x,m.y+12,.72,m.face)}
  FXA=1;
  { // the hero goes on top of the crowd and effects
    if(P.hero){const H=CLASSES[P.cls].prestige;circle(P.x,P.y+6,28,H.color,2,.7);if(H.myth){circle(P.x,P.y+6,36+Math.sin(G.t*4)*3,H.color,3,.8);circle(P.x,P.y+6,45,H.color,1,.4)}}
    shadow(P.x,P.y+14,18);cx.save();cx.translate(P.x,P.y+14);cx.scale(1,.4);circle(0,0,26,'#ffd76a',5,1);cx.restore();
    const set=SPR[P.form?FORMS[P.form].art:P.hero?heroSkin():P.cls],sp=set[P.walk?(P.walk*1.6|0)%set.length:0],sc=P.form?FORMS[P.form].scale:1,y=P.y+14-Math.abs(Math.sin(P.walk*.8*Math.PI/2))*2;
    const lunge=Math.max(0,P.atk||0)/.18,lx=P.x+P.face*Math.sin(lunge*Math.PI)*7;
    const o=silhouette(sp,P.inv>0&&(G.t*20|0)%2?'#ff5a5a':'#fff2b0');for(const [dx,dy] of[[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]])put(sp,lx+dx,y+dy,sc,P.face,-.06*lunge,o);
put(sp,lx,y,sc,P.face,-.06*lunge);const L=curLook();if(L){cx.globalAlpha=.5;put(sp,lx,y,sc,P.face,-.06*lunge,silhouette(sp,L.color));cx.globalAlpha=1}
  }
  if(ev&&(ev.type==='shrine'||ev.type==='hoarder')){const h=ev.type==='hoarder'?G.enemies.find(e=>e.hoarder):ev;if(h){const a=Math.atan2(h.y-P.y,h.x-P.x);if(Math.hypot(h.x-P.x,h.y-P.y)>150){cx.save();cx.translate(P.x+Math.cos(a)*80,P.y+Math.sin(a)*80);cx.rotate(a);poly(cx,'#ffd24a',[14,0,-8,-9,-3,0,-8,9]);cx.restore()}}}
  for(const s of G.sites)if((s.type==='chest'||s.type==='merchant'||s.type==='altar')&&Math.hypot(s.x-P.x,s.y-P.y)>170){const a=Math.atan2(s.y-P.y,s.x-P.x);disc(P.x+Math.cos(a)*90,P.y+Math.sin(a)*90,5,'#ffcf4a',.9)}
  for(const e of G.enemies)if((e.boss||(e.elite&&!e.hoarder))&&(Math.abs(e.x-P.x)>W/2/ZOOM||Math.abs(e.y-P.y)>H/2/ZOOM)){const a=Math.atan2(e.y-P.y,e.x-P.x);cx.save();cx.translate(P.x+Math.cos(a)*105,P.y+Math.sin(a)*105);cx.rotate(a);poly(cx,e.boss?'#ff4a4a':'#ffb020',[15,0,-8,-10,-3,0,-8,10]);cx.restore()}
  if(ev&&ev.type==='bloodmoon'){cx.fillStyle='#a0101830';cx.fillRect(-ox-20,-oy-20,W/ZOOM+40,H/ZOOM+40)}
  for(let i=0;i<22;i++){const fx=((i*197.3+G.t*(8+i%5)-P.x*.9)%(W/ZOOM)+W/ZOOM)%(W/ZOOM)-ox,fy=((i*131.7+Math.sin(G.t*.7+i)*30-P.y*.9)%(H/ZOOM)+H/ZOOM)%(H/ZOOM)-oy;glow(fx,fy,7,'#d8ff8a',.35+.35*Math.sin(G.t*3+i*2))}
  cx.textAlign='center';
  for(const t of G.texts){if(SAVE.noNumbers&&/^-?\d+$/.test(t.s))continue;cx.font=`800 ${t.big?17:12}px system-ui`;cx.globalAlpha=Math.min(1,t.t*3);cx.lineWidth=3;cx.strokeStyle='#000c';cx.strokeText(t.s,t.x,t.y);cx.fillStyle=t.c;cx.fillText(t.s,t.x,t.y)}
  cx.globalAlpha=1;
  cx.setTransform(DPR,0,0,DPR,0,0);
  const g=cx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)*.6);
  g.addColorStop(0,'#0000');g.addColorStop(1,'#0a0612cc');cx.fillStyle=g;cx.fillRect(0,0,W,H);
}
