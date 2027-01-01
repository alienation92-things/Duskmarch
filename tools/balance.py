"""Bot playtests for class balance.
  python3 tools/balance.py [runs per class and profile] [time budget in seconds]
Needs playwright with chromium. Build first: python3 build.py
Environment: DIFF=normal|hard|nightmare, PROFILES=fresh,trained,veteran (veteran: class level 30, ascends)
'low' is the average lowest health fraction in won runs: higher means the wins were easier."""
import sys,json,time,os,re
from multiprocessing import Process,Queue
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS="""([cls,prof,bal])=>{
  screen='x';Object.assign(BAL,bal);if(window.PR)Object.assign(PRESSURE,window.PR);SAVE.cls={};SAVE.vault={};SAVE.pets={};SAVE.ach={};SAVE.sandbox=false;SAVE.mute=true;SAVE.pet='';SAVE.map=Math.random()<.5?'march':'waste';SAVE.diff=window.DF||'normal';SAVE.mode='story';SAVE.mods={};SAVE.second={};SAVE.legacy='';SAVE.camp={};SAVE.allies={};SAVE.ally='';SAVE.beast={};SAVE.qline={};saveRun=()=>{};SAVE.map=['march','waste','marsh'][Math.random()*3|0];
  const m=meta(cls);
  if(prof==='veteran'){m.level=30;m.bossKills=3;m.hero=true;m.talents={};let pts=32,got=true;const t=treesFor(cls,true);
    while(pts&&got){got=false;for(const n of Object.keys(t).sort(()=>Math.random()-.5))for(const x of t[n])if(pts&&canLearn(cls,t[n],x,null)){m.talents[x[0]]=(m.talents[x[0]]||0)+1;pts--;got=true;break}}
    for(const k in VAULT)SAVE.vault[k]=Math.ceil(VAULT[k].max/2);}
  let low=1;
  if(prof==='trained'){m.level=14;let pts=14,got=true;const t=treesFor(cls,false);const names=Object.keys(t).sort(()=>Math.random()-.5);
    for(const n of names){got=true;while(pts&&got){got=false;for(const x of t[n])if(pts&&canLearn(cls,t[n],x,null)){m.talents[x[0]]=(m.talents[x[0]]||0)+1;pts--;got=true}}}}
  newRun(cls);resize();
  const bot=()=>{let x=0,y=0;const es=nearest(G.p.x,G.p.y,130,8);for(const e of es){const dx=G.p.x-e.x,dy=G.p.y-e.y,d=dx*dx+dy*dy+1;x+=dx/d;y+=dy/d}
    let bg,bd=1e9;for(const g of G.gems){const d=(g.x-G.p.x)**2+(g.y-G.p.y)**2;if(d<bd){bd=d;bg=g}}
    let n=Math.hypot(x,y);if(n){x/=n;y/=n}if(bg&&(!es[0]||Math.hypot(es[0].x-G.p.x,es[0].y-G.p.y)>70)){const d=Math.sqrt(bd)||1;x=x*.6+(bg.x-G.p.x)/d;y=y*.6+(bg.y-G.p.y)/d}
    for(const z of G.zones)if(z.hostile){const dx=G.p.x-z.x,dy=G.p.y-z.y,d=Math.hypot(dx,dy)||1;if(d<z.r+30){x+=dx/d*2;y+=dy/d*2}}
    if(es[0]&&Math.hypot(es[0].x-G.p.x,es[0].y-G.p.y)<35&&es.length>3)dash(x,y);
    n=Math.hypot(x,y)||1;return [x/n,y/n]};
  for(let i=0;i<20*720&&!G.over&&!G.won;i++){
    if(cls==='druid'&&i%40===0){const close=near(G.p.x,G.p.y,110,12).length,f=G.p.hp<G.p.max*.4?'grove':close>=6?'bear':G.enemies.some(e=>e.boss)?'stag':G.level<8?null:'stag';if((G.p.form||null)!==f)shift(f)}
    update(.05,...bot());
    if(G.t>180)low=Math.min(low,Math.max(0,G.p.hp/G.p.max));
    if(prof==='veteran'&&!G.p.hero&&G.level>=12)choosePath(window.HPATH!==undefined?window.HPATH:Math.random()*3|0);
    while(G.pending>0){const k=drawCards();(k.find(q=>q.kind==='EVOLUTION')||k.find(q=>q.key[0]==='a')||k[0]).do();recalc();G.pending--}G.chest=0;
    autoChoose();if(G.boon>0){G.boon--}G.story=[];G.shopOpen=0;
    if(G.ult>=100&&near(G.p.x,G.p.y,250).length>8)ultimate();if(G.p.hero&&near(G.p.x,G.p.y,220).length>6){screen='run';usePower();screen='x'}
    if(G.soul>=2)spend(G.p.hp<G.p.max*.5?'heal':'fire');
  }
  return [Math.round(G.won?720:G.t),G.won?1:0,+low.toFixed(2)];
}"""
PROFILES=os.environ.get('PROFILES','fresh,trained').split(',')
def worker(jobs,out,deadline):
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(); errs=[]
        pg.add_init_script('window.DF=%s;window.PR=%s'%(json.dumps(os.environ.get('DIFF','normal')),os.environ.get('PR','null')))
        pg.on('pageerror',lambda e:errs.append(e.message))
        pg.goto('file://'+os.path.join(ROOT,'duskmarch.html')); pg.wait_for_timeout(1500)
        while time.time()<deadline:
            j=jobs.get()
            if j is None: break
            out.put((j[0],j[1],pg.evaluate(JS,j)))
        out.put(('END',errs[:3],None)); b.close()
def measure(bal,runs,budget):
    classes=list(bal); jobs,out=Queue(),Queue()
    for r in range(runs):
        for c in classes:
            for prof in PROFILES: jobs.put([c,prof,bal])
    for _ in range(2): jobs.put(None)
    ps=[Process(target=worker,args=(jobs,out,time.time()+budget)) for _ in range(2)]
    [q.start() for q in ps]; res={c:[] for c in classes}; ends=0; errs=[]
    while ends<2:
        k,a,v=out.get()
        if k=='END': ends+=1; errs+=a
        else: res[k].append(v)
    [q.terminate() for q in ps]
    return res,errs
def summary(res):
    return {c:dict(n=len(v),score=round(sum(t/720+w*.25 for t,w,*_ in v)/max(1,len(v)),3),win=round(sum(w for t,w,*_ in v)/max(1,len(v)),2),early=round(sum(t<240 for t,w,*_ in v)/max(1,len(v)),2),
        low=round(sum(x[2] for x in v if x[1])/max(1,sum(x[1] for x in v)),2)) for c,v in res.items()}

if __name__=='__main__':
    src=open(os.path.join(ROOT,'src','data8.js')).read()
    bal=json.loads(re.sub(r'(\w+):',r'"\1":',src[src.index('BAL=')+4:src.index('};')+1]))
    res,errs=measure(bal,int(sys.argv[1]) if len(sys.argv)>1 else 6,int(sys.argv[2]) if len(sys.argv)>2 else 300)
    s=summary(res)
    for c,v in s.items(): print(f'{c:8} {v}')
    vals=[v['score'] for v in s.values()];print('spread',round(max(vals)-min(vals),3),'errors',errs)
