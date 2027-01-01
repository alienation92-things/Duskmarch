from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    for name,vp,touch in [('desk',{'width':1280,'height':800},False),('phone',{'width':390,'height':780},True)]:
        pg=b.new_page(viewport=vp,has_touch=touch)
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        pg.goto('file:///home/claude/duskmarch/duskmarch.html'); pg.wait_for_timeout(500)
        pg.screenshot(path=f'{name}_hub.png')
        pg.click('[data-a=talents]'); pg.click('[data-a=learn][data-v=a1]'); pg.screenshot(path=f'{name}_tal.png'); pg.click('[data-a=hub]')
        pg.click('[data-a=start]'); pg.wait_for_timeout(5000)
        pg.screenshot(path=f'{name}_run.png')
        pg.evaluate("G.pending=1"); pg.wait_for_timeout(500); pg.screenshot(path=f'{name}_cards.png')
    # simulate full runs for every class, with ascension and every ability/evolution
    r=pg.evaluate("""()=>{SAVE.sandbox=false;const out=[];screen='x';const bot=()=>{let x=0,y=0;const es=nearest(G.p.x,G.p.y,130,8);for(const e of es){const dx=G.p.x-e.x,dy=G.p.y-e.y,d=dx*dx+dy*dy+1;x+=dx/d;y+=dy/d}
      let bg,bd=1e9;for(const g of G.gems){const d=(g.x-G.p.x)**2+(g.y-G.p.y)**2;if(d<bd){bd=d;bg=g}}
      let n=Math.hypot(x,y);if(n){x/=n;y/=n}if(bg&&(!es[0]||Math.hypot(es[0].x-G.p.x,es[0].y-G.p.y)>70)){const d=Math.sqrt(bd)||1;x=x*.6+(bg.x-G.p.x)/d;y=y*.6+(bg.y-G.p.y)/d}
      n=Math.hypot(x,y)||1;return [x/n,y/n]};
    for(const c in CLASSES)for(const god of [1,0]){newRun(c);resize();const marks=[];
      for(let i=0;i<20*720&&!G.over&&!G.won;i++){update(.05,...bot());
        while(G.pending>0){const k=drawCards();const e=k.find(q=>q.kind==='EVOLUTION')||k.find(q=>q.key[0]==='a')||k[0];e.do();recalc();G.pending--}
        G.chest=0;if(!G.p.hero&&G.level>=12&&meta(c).hero)ascend();if(god)G.p.hp=G.p.max;if(i%1200===0)marks.push(G.level)}
      out.push([c,god?'god':'mortal',Math.round(G.t),G.level,G.kills,G.bossDown,G.won,G.enemies.length,marks.join(',')]);meta(c).hero=false}
    SAVE.sandbox=true;
    for(const c in CLASSES){newRun(c);resize();G.p.hero=true;for(const k in ABILITIES)if(ABILITIES[k].cls===c)G.abil[k]={rank:5,cd:0,evo:!!ABILITIES[k].evo};recalc();G.t=400;
      for(let i=0;i<600;i++){update(.05,1,0);G.p.hp=G.p.max}}
    return out}""")
    for row in r: print(row)
    pg.evaluate("""()=>{hud.hidden=false;hide();newRun('warlock');resize();screen='run';G.p.hero=true;for(const k of ['shadowbolt','blight','imp','scythe','wisps'])G.abil[k]={rank:3,cd:0};recalc();G.t=185;for(let i=0;i<120;i++){update(.05,.3,0);G.p.hp=G.p.max}G.pending=0}""")
    pg.wait_for_timeout(300); pg.screenshot(path='late.png')
    print('errors',errs[:10]); b.close()
