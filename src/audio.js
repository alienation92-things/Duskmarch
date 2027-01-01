'use strict';
/* ===== Synth sounds and procedural music (no audio files) ===== */
let ac=null,noiseBuf=null,gain=1;const lastSnd={};
function audio(){try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume()}catch(e){}return ac}
function tone(f,d,type='triangle',vol=.04,when=0,slide=0){
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);
  vol=Math.max(.0002,vol*gain);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02);
}
function noise(d,vol,freq,when=0){
  if(!noiseBuf){noiseBuf=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+when;s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=freq;
  g.gain.setValueAtTime(Math.max(.0002,vol*gain),t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(ac.destination);s.start(t);s.stop(t+d);
}
const SOUNDS={
  hit:[70,()=>noise(.05,.035,1800)], crit:[90,()=>{noise(.08,.06,2600);tone(520,.08,'square',.018,0,.5)}],
  kill:[60,()=>{noise(.1,.05,500);tone(150,.1,'sine',.05,0,.5)}], gem:[45,()=>tone(880+Math.random()*440,.07,'sine',.02)],
  hurt:[150,()=>{tone(180,.2,'sawtooth',.05,0,.4);noise(.12,.06,300)}], level:[200,()=>[0,4,7,12].forEach((n,i)=>tone(523*2**(n/12),.18,'triangle',.05,i*.07))],
  boss:[500,()=>{tone(70,1.2,'sawtooth',.09,0,.6);tone(104,1.2,'sawtooth',.06,.1,.6);noise(.8,.07,200)}],
  bossdie:[500,()=>{noise(.9,.15,250);[0,3,7,12,15].forEach((n,i)=>tone(220*2**(n/12),.5,'triangle',.06,.2+i*.1))}],
  shift:[120,()=>{tone(260,.25,'sine',.06,0,2.5);noise(.2,.03,1200)}], event:[300,()=>{tone(392,.3,'triangle',.05);tone(587,.4,'triangle',.05,.15)}],
  ui:[30,()=>tone(440,.04)]
};
function snd(k){
  if(SAVE.mute)return;const now=performance.now(),S=SOUNDS[k];if(now-(lastSnd[k]||0)<S[0])return;lastSnd[k]=now;
  gain=SAVE.vol===undefined?1:SAVE.vol;if(gain>0&&audio())try{S[1]()}catch(e){}
}
/* music: bass, soft chord pad and a wandering arpeggio; drums join for boss fights */
let beat=0,nextBeat=0;
setInterval(()=>{
  if(!ac||SAVE.noMusic||screen!=='run'||!G){nextBeat=0;return}
  const M=curMap().music,step=30/M.bpm,boss=G.enemies.some(e=>e.boss);
  if(nextBeat<ac.currentTime)nextBeat=ac.currentTime+.05;
  gain=SAVE.mvol===undefined?1:SAVE.mvol;if(gain<=0)return;
  while(nextBeat<ac.currentTime+.25){
    const w=nextBeat-ac.currentTime,bar=(beat>>4)%4,deg=[0,5,3,4][bar],hz=(d,oct)=>M.root*2**(oct+(M.scale[d%7]+12*Math.floor(d/7))/12);
    if(beat%16===0)for(const k of[0,2,4])tone(hz(deg+k,1),step*15,'sine',.018,w);
    if(beat%4===0)tone(hz(deg,0),step*3,'triangle',.045,w);
    if(beat%2===0&&(boss||(beat*7+bar)%5<3))tone(hz(deg+[0,2,4,7,4,2,5,4][(beat>>1)%8],2),step*1.6,'triangle',.014,w);
    if(boss){if(beat%4===0)tone(90,.15,'sine',.09,w,.4);if(beat%4===2)noise(.08,.04,3000,w)}
    beat++;nextBeat+=step;
  }
},100);
addEventListener('pointerdown',audio);addEventListener('keydown',audio);
