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
  for(const k in CLASSES)for(const n of [k,k+'+'])SPR[n]=ART[n].map(u=>load(u,80,104));
  for(const k of ['wolf','totem','treant','totemstorm','totemstone','totemspring','bear','cat','stag'])SPR[k]=ART[k].map(u=>load(u,72,90));
  for(const k in ENEMIES)SPR[k]=ART[k].map(u=>load(u,72,90));
  for(const B of BOSSES)SPR[B.name]=ART[B.name].map(u=>load(u,140,170));
  SPR.props=ART.props.map(u=>load(u,100,124));
  SPR.ground=load(ART.ground[0],640,640);
  return Promise.all(Object.values(SPR).flat().map(v=>v.s.decode().catch(()=>{})));
}
let ground;
function buildGround(){ground=cx.createPattern(SPR.ground.s,'repeat')}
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
  cx.globalCompositeOperation='lighter';cx.globalAlpha=a;cx.drawImage(g,x-r,y-r,r*2,r*2);cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
}
function shadow(x,y,r){cx.fillStyle='#0006';cx.beginPath();cx.ellipse(x,y,r,r*.38,0,0,TAU);cx.fill()}
function put(sp,x,y,scale=1,flip=1,squash=0){
  cx.save();cx.translate(x,y);cx.scale(flip*scale*(1+squash),scale*(1-squash));
  cx.imageSmoothingEnabled=false;
  if(sp.s.naturalWidth===88)cx.drawImage(sp.s,-33,-79,66,84);
  else cx.drawImage(sp.s,-sp.w/2,-sp.h*.72,sp.w,sp.h);
  cx.restore();
}
function disc(x,y,r,c,a=1){cx.globalAlpha=a;cx.fillStyle=c;cx.beginPath();cx.arc(x,y,r,0,TAU);cx.fill();cx.globalAlpha=1}
function circle(x,y,r,c,w,a=1){cx.globalAlpha=a;cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.arc(x,y,r,0,TAU);cx.stroke();cx.globalAlpha=1}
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
function render(){
  const P=G.p;
  cx.setTransform(DPR,0,0,DPR,0,0);
  const sk=G.shake>0?G.shake*10:0;
  const ox=W/2/ZOOM-P.x+rand(-sk,sk),oy=H/2/ZOOM-P.y+rand(-sk,sk);
  cx.scale(ZOOM,ZOOM);cx.translate(ox,oy);
  cx.fillStyle=ground;cx.fillRect(-ox-20,-oy-20,W/ZOOM+40,H/ZOOM+40);
  for(const z of G.zones){
    if(z.trap||z.totem)continue;
    if(z.style==='holy'){glow(z.x,z.y,z.r*1.3,z.c,.35);disc(z.x,z.y,z.r,z.c,.14);circle(z.x,z.y,z.r,z.c,3,.8);circle(z.x,z.y,z.r*.6,z.c,1.5,.6);continue}
    if(z.strike||z.hostile){const k=1-z.t/z.max;disc(z.x,z.y,z.r,z.c,.1);disc(z.x,z.y,z.r*k,z.c,z.hostile?.35:.2);circle(z.x,z.y,z.r,z.c,2,.8);
      if(z.strike&&z.max>.3){disc(z.x,z.y-(1-k)*260,12+k*10,z.c);disc(z.x,z.y-(1-k)*260,6,'#fff')}}
    else if(z.style==='fire'){glow(z.x,z.y,z.r*1.5,z.c,.45);disc(z.x,z.y,z.r,z.c,.22);for(let i=0;i<7;i++){const a=i*2.4+G.t,rr=z.r*(.25+(i%3)*.25),fx=z.x+Math.cos(a)*rr,fy=z.y+Math.sin(a)*rr*.8,h=10+Math.sin(G.t*9+i)*5;cx.fillStyle='#ffb347';cx.globalAlpha=.75;cx.beginPath();cx.moveTo(fx-5,fy);cx.lineTo(fx,fy-h);cx.lineTo(fx+5,fy);cx.fill();cx.globalAlpha=1}}
    else{disc(z.x,z.y,z.r,z.c,.09);cx.lineCap='round';for(let i=0;i<3;i++){const a=G.t*12+i*TAU/3;cx.strokeStyle=z.c;cx.lineWidth=7;cx.globalAlpha=.6;cx.beginPath();cx.arc(z.x,z.y,z.r*.85,a,a+1.3);cx.stroke()}cx.globalAlpha=1}
  }
  for(const z of G.zones){
    if(z.trap){glow(z.x,z.y,20,z.c,.5+.3*Math.sin(G.t*6));circle(z.x,z.y,10,z.c,3,.9);disc(z.x,z.y,4,'#fff',.8)}
    else if(z.totem){shadow(z.x,z.y+4,14);put(SPR[z.totem==='slam'?'treant':z.art][(G.t*6|0)%4],z.x,z.y+6);glow(z.x,z.y-30,26,z.c,.6);circle(z.x,z.y,z.totem==='slam'||z.totem==='stone'||z.totem==='spring'?z.sr*(z.totem==='slam'?1:1.4):18,z.c,1,.16)}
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
      glow(P.x,P.y-6,130,'#ffd9a0',.3);shadow(P.x,P.y+14,18);cx.save();cx.translate(P.x,P.y+14);cx.scale(1,.4);circle(0,0,24,'#ffd76a',4,.9);cx.restore();cx.globalAlpha=P.inv>0&&(G.t*20|0)%2?.4:1;
      put(SPR[P.form?FORMS[P.form].art:P.cls+(P.hero?'+':'')][P.walk?(P.walk*.8|0)%4:0],P.x,P.y+14-Math.abs(Math.sin(P.walk*.8*Math.PI/2))*2,P.form?FORMS[P.form].scale:1,P.face);cx.globalAlpha=1;continue;
    }
    if(e.m){const m=e.m,col=ABILITIES[m.id].color;shadow(m.x,m.y+8,9);
      const pet=ABILITIES[m.id].pet;
      if(pet==='wolf'){put(SPR.wolf[(G.t*8+m.i|0)%4],m.x,m.y+12,.9,P.face)}
      else if(m.id==='mirror'||pet==='mirror'){cx.globalAlpha=.55;put(SPR[P.cls+'+'][(G.t*8+m.i|0)%4],m.x,m.y+12,.75,P.face);cx.globalAlpha=1}else{put(SPR.imp[(G.t*8+m.i|0)%4],m.x,m.y+12,.8);circle(m.x,m.y,13,col,2,.8)}
      continue}
    if(Math.abs(e.x-P.x)>vw||Math.abs(e.y-P.y)>vh)continue;
    shadow(e.x,e.y+e.r,e.r*1.1);
    if(e.elite)circle(e.x,e.y,e.r+5,'#ffb020',3,.8);
    const sp=SPR[e.boss?e.name:e.key][e.freeze>0?0:(G.t*(e.key==='bat'?13:7)+e.max|0)%4],sc=e.boss?e.r/46:e.elite?1.55:1;
    const bob=e.freeze>0?0:Math.sin(G.t*9+e.max)*.05;
    put(sp,e.x,e.y+e.r,sc,P.x<e.x?-1:1,bob);
    if(e.flash>0)glow(e.x,e.y-e.r*.5,e.r*1.8,'#ffffff',.8);
    if(e.freeze>0)disc(e.x,e.y-2,e.r+3,'#9fe4ff',.4);else if(e.chill>0)circle(e.x,e.y+e.r*.6,e.r*.7,'#9fe4ff',2,.8);
    let i=0;for(const k in e.dot)disc(e.x-8+i++*8,e.y-e.r-14,3,k==='burn'?'#ff8a3d':k==='bleed'?'#e0455a':k==='poison'?'#d4ff3c':'#b27bff');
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
