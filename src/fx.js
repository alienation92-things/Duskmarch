'use strict';
/* ===== skill effects: glowing, layered versions of slashes, blasts, bolts and shots ===== */
const fxRnd=(s,i)=>{const v=Math.sin(s*12.9898+i*78.233)*43758.5453;return v-Math.floor(v)};
function fxSpikes(x,y,r0,r1,n,seed,col,w,a){
  cx.strokeStyle=col;cx.lineWidth=w;cx.lineCap='round';cx.globalAlpha=a;cx.beginPath();
  for(let i=0;i<n;i++){const q=i*TAU/n+fxRnd(seed,i)*.8,l=.55+fxRnd(seed,i+40)*.7;
    cx.moveTo(x+Math.cos(q)*r0,y+Math.sin(q)*r0);cx.lineTo(x+Math.cos(q)*(r0+(r1-r0)*l),y+Math.sin(q)*(r0+(r1-r0)*l))}
  cx.stroke();
}
function fxCrescent(f,k){
  const p=1-k,sweep=Math.min(1,p*2.2),a0=f.a-f.arc/2,a1=a0+f.arc*sweep,fade=Math.min(1,k*1.8);
  if(f.claw){
    for(let i=0;i<3;i++){const r=f.r*(.55+i*.2);cx.globalAlpha=fade;cx.lineCap='round';
      cx.strokeStyle=f.c;cx.lineWidth=7;cx.beginPath();cx.arc(f.x,f.y,r,a0+i*.12,a1+i*.12);cx.stroke();
      cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.arc(f.x,f.y,r,a0+i*.12,a1+i*.12);cx.stroke()}
    return}
  const g=cx.createRadialGradient(f.x,f.y,f.r*.35,f.x,f.y,f.r);
  g.addColorStop(0,'#0000');g.addColorStop(.6,f.c);g.addColorStop(1,'#ffffff');
  cx.globalAlpha=fade*.85;cx.fillStyle=g;cx.beginPath();cx.arc(f.x,f.y,f.r,a0,a1);cx.arc(f.x,f.y,f.r*.45,a1,a0,true);cx.fill();
  cx.globalAlpha=fade;cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.arc(f.x,f.y,f.r,a0,a1);cx.stroke();
  for(let i=0;i<5;i++){const q=a1-fxRnd(f.a,i)*.5,r=f.r*(.75+fxRnd(f.a,i+9)*.4+p*.25);cx.globalAlpha=fade;cx.fillStyle=i%2?'#fff':f.c;cx.fillRect(f.x+Math.cos(q)*r-2,f.y+Math.sin(q)*r-2,4,4)}
}
function fxRing(f,k){
  const p=1-k,r=f.r*(.3+.7*(1-k*k)),g=cx.createRadialGradient(f.x,f.y,r*.4,f.x,f.y,r);
  g.addColorStop(0,'#0000');g.addColorStop(1,f.c);
  cx.globalAlpha=k*.55;cx.fillStyle=g;cx.beginPath();cx.arc(f.x,f.y,r,0,TAU);cx.fill();
  circle(f.x,f.y,r,f.c,3+9*k,k);circle(f.x,f.y,r,'#fff',1+2*k,k);
  if(f.r>=60){circle(f.x,f.y,r*.68,f.c,2,k*.7);fxSpikes(f.x,f.y,r*.75,r*1.12,14,f.r+f.x%7,f.c,3,k)}
}
function fxFlash(f,k){
  const p=1-k,g=cx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r*(1+p*.4));
  g.addColorStop(0,'#ffffff');g.addColorStop(.35,f.c);g.addColorStop(1,'#0000');
  cx.globalAlpha=k*.8;cx.fillStyle=g;cx.beginPath();cx.arc(f.x,f.y,f.r*(1+p*.4),0,TAU);cx.fill();
  fxSpikes(f.x,f.y,f.r*(.3+p*.7),f.r*(.8+p),11,f.x+f.y,'#fff',2.5,k);
  circle(f.x,f.y,f.r*(.5+p*.7),f.c,4*k+1,k);
}
function fxBolt(f,k){
  cx.lineCap='round';cx.lineJoin='round';
  for(let i=1;i<f.pts.length;i++){
    const [ax,ay]=f.pts[i-1],[bx,by]=f.pts[i],path=[[ax,ay]],n=4;
    for(let j=1;j<n;j++)path.push([ax+(bx-ax)*j/n+rand(-13,13),ay+(by-ay)*j/n+rand(-13,13)]);path.push([bx,by]);
    for(const [col,w,a] of[[f.c,11,.28],[f.c,5,.9],['#fff',2,1]]){cx.strokeStyle=col;cx.lineWidth=w;cx.globalAlpha=a*Math.min(1,k*2);cx.beginPath();path.forEach(([x,y],j)=>j?cx.lineTo(x,y):cx.moveTo(x,y));cx.stroke()}
    const m=path[2];cx.lineWidth=1.5;cx.strokeStyle=f.c;cx.beginPath();cx.moveTo(m[0],m[1]);cx.lineTo(m[0]+rand(-28,28),m[1]+rand(-28,28));cx.stroke();
    glow(bx,by,26,f.c,k);
  }
}
function fxBeam(f,k,P){
  const x0=P.x,y0=P.y-10,mx=(x0+f.e.x)/2+Math.sin(G.t*14)*18,my=(y0+f.e.y)/2-18;
  for(const [col,w,a] of[[f.c,9,.3],[f.c,4,.9],['#fff',1.5,.9]]){cx.strokeStyle=col;cx.lineWidth=w;cx.globalAlpha=a*Math.min(1,k*2);cx.beginPath();cx.moveTo(x0,y0);cx.quadraticCurveTo(mx,my,f.e.x,f.e.y);cx.stroke()}
  for(let i=0;i<3;i++){const t=1-((G.t*2.4+i/3)%1),u=1-t;glow(u*u*x0+2*u*t*mx+t*t*f.e.x,u*u*y0+2*u*t*my+t*t*f.e.y,11,f.c,1)}
}
/* returns true when it drew the effect */
function drawFx(f,k,P){
  if(!(f.type in FX_DRAW))return false;
  cx.save();if(f.type!=='slash')cx.globalCompositeOperation='lighter';FX_DRAW[f.type](f,k,P);cx.restore();return true;
}
const FX_DRAW={slash:fxCrescent,ring:fxRing,flash:fxFlash,bolt:fxBolt,beam:fxBeam};
/* projectiles leave a tail */
const _drawShot=drawShot;
drawShot=function(s){
  const v=Math.hypot(s.vx,s.vy)||1,ux=s.vx/v,uy=s.vy/v,len=Math.min(44,v*.11)*Math.min(1,(s.age||0)*8);
  if(len>4){cx.save();cx.globalCompositeOperation='lighter';cx.lineCap='round';
    for(const [w,a,l] of[[11,.18,1],[6,.35,.72],[2.5,.7,.5]]){cx.strokeStyle=s.c;cx.lineWidth=w;cx.globalAlpha=a*FXA;cx.beginPath();cx.moveTo(s.x-ux*len*l,s.y-uy*len*l);cx.lineTo(s.x,s.y);cx.stroke()}
    cx.restore()}
  _drawShot(s);
};
/* damaging hits spark in the element's colour */
const _hit8=hit;
let fxBudget=0,fxAt=0;
hit=function(e,d,tags,o){
  const r=_hit8.apply(this,arguments);
  if(G.t!==fxAt){fxAt=G.t;fxBudget=5}
  if(fxBudget>0&&!(o&&o.dot)&&G.fx.length<110&&e&&Math.random()<.45){
    fxBudget--;const c=(tags&&TAG_COLORS[tags[0]])||'#fff';
    for(let i=0;i<3;i++)G.fx.push({type:'bit',x:e.x,y:e.y-6,vx:rand(-130,130),vy:rand(-150,60),c,t:.22,max:.22});
  }
  return r;
};
/* shape shifting: a clear transformation, and a hint until you have used it */
const _shift8=shift;
shift=function(f){
  const ok=_shift8(f);if(!ok)return ok;
  G.shifted=1;const P=G.p,c=f?ABILITIES[FORMS[f].attack].color:CLASSES.druid.color;
  G.fx.push({type:'flash',x:P.x,y:P.y,r:95,c,t:.4,max:.4});ring(P.x,P.y,150,c);ring(P.x,P.y,90,'#ffffff');
  G.shake=Math.max(G.shake,.25);text(P.x,P.y-52,(f?FORMS[f].name:'Caster')+' form',c,1);
  return ok;
};
const _hud8=hudUpdate;
hudUpdate=function(){
  _hud8.apply(this,arguments);
  $('forms').classList.toggle('hint',!!G&&G.p.cls==='druid'&&!G.shifted);
};
