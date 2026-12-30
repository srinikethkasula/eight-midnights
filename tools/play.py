# Plays the real page. play.py WxH stopIndex mode(win|skip) out.jpg
import sys,io,time
from playwright.sync_api import sync_playwright
from PIL import Image
vp,idx,mode,out=sys.argv[1:5];w,h=map(int,vp.split('x'));idx=int(idx);ims=[]
IDS='wall taj petra giza colosseum rio machu chichen'.split();me=IDS[idx]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page(viewport=dict(width=w,height=h),has_touch=w<700)
    pg.on('console',lambda m:print('LOG',m.type,m.text[:300]) if m.type=='error' else None);pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://localhost:5199/');pg.evaluate(f"localStorage.eightMidnights=JSON.stringify({{done:{IDS[:idx]!r},notes:{{}},shots:{{}}}})".replace("'",'"'));pg.reload()
    pg.wait_for_function('window.__&&!document.querySelector("#start").disabled',timeout=30000);shot=lambda:ims.append(pg.screenshot())
    T0=time.time();log=lambda s:print(f'{time.time()-T0:5.1f}',s)
    pg.click('#start');pg.wait_for_timeout(2600);shot();pg.wait_for_timeout(2600);shot();pg.evaluate('window.__speed=4')
    go=pg.locator('#ui section:not(.bye) .btn').first;go.wait_for(timeout=40000);pg.evaluate('window.__speed=1');pg.wait_for_timeout(900);shot();log('arrived '+go.inner_text());pg.evaluate("window.__seq=[];window.__ob=new MutationObserver(r=>r.forEach(x=>{if(x.target.className==='spot on'&&x.oldValue==='spot')__seq.push([...document.querySelectorAll('.spot')].indexOf(x.target))}));__ob.observe(document.querySelector('#hot'),{subtree:true,attributes:true,attributeOldValue:true})")
    go.click()
    txt=lambda:pg.locator('#ui section:not(.bye)').inner_text().replace('\n',' | ')
    pg.wait_for_timeout(900)
    if mode=='skip': pg.evaluate('window.__speed=3');pg.get_by_text('Skip this one').click()
    else:
        if me=='wall':
            for n in (3,5):
                pg.wait_for_function("n=>window.__seq.length>=n&&!document.querySelector('.spot').disabled",arg=n,timeout=15000);seq=pg.evaluate('__seq.splice(0)')
                if n==5: shot()
                for i in seq: q=pg.evaluate('i=>{const m=document.querySelectorAll(".spot")[i].style.transform.match(/-?[\\d.]+/g);return[+m[0],+m[1]]}',i);pg.mouse.click(*q);pg.wait_for_timeout(150)
        if me=='taj':
            b1=pg.locator('.hold').bounding_box();pg.mouse.move(b1['x']+20,b1['y']+20);pg.wait_for_timeout(600);shot();pg.mouse.down();pg.wait_for_timeout(6300);shot();pg.wait_for_timeout(700);pg.mouse.up()
        if me=='petra':
            for n in range(7):
                q=pg.evaluate('i=>{const m=document.querySelectorAll(".spot")[i].style.transform.match(/-?[\\d.]+/g);return[+m[0],+m[1]]}',n);print('candle',q);pg.mouse.move(*q,steps=6);pg.wait_for_timeout(900)
                if n==3: shot()
        if me=='giza':
            pg.wait_for_timeout(5000);shot()
            for n in range(7):
                q=pg.evaluate('i=>{const m=document.querySelectorAll(".spot")[i].style.transform.match(/-?[\\d.]+/g);return[+m[0],+m[1]]}',n);pg.mouse.click(*q);pg.wait_for_timeout(200)
            print([pg.evaluate('i=>document.querySelectorAll(".spot")[i].style.transform',n) for n in range(7)]);shot()
        if me=='colosseum':
            shot()
            for c in 'MMXXVII': pg.locator('.tile:not(:disabled)',has_text=c).filter(has_text=c).first.click()
        if me=='rio':
            pg.wait_for_timeout(500);g=pg.locator('.grip').nth(1).bounding_box();x,y=g['x']+32,g['y']+32;pg.mouse.move(x,y);pg.mouse.down();shot()
            for _ in range(400):
                x+=1.5;pg.mouse.move(x,y);v=float(pg.locator('.meter').inner_text().split()[0])
                if v>=27.6:break
            print('m',v);shot();pg.mouse.up()
        if me=='machu':
            pg.wait_for_timeout(600);shot();pg.mouse.move(5,60);pg.mouse.down()
            for r in range(9):
                yy=60+r*h*.085;pg.mouse.move(w-5 if r%2==0 else 5,yy,steps=14)
                if r==4: shot()
                pg.mouse.move(w-5 if r%2==0 else 5,yy+h*.085,steps=2)
            pg.mouse.up();log(txt()[:120])
            for _ in range(4):
                if pg.get_by_text('Blow it away').count() and pg.locator('.meter').count(): 
                    try: pg.get_by_text('Blow it away').click(timeout=800)
                    except Exception: pass
                pg.wait_for_timeout(500)
        if me=='chichen':
            b1=pg.locator('.hold').bounding_box();pg.mouse.move(b1['x']+20,b1['y']+20);pg.mouse.down();pg.wait_for_timeout(9000);shot();log(txt()[:140]);pg.wait_for_timeout(7000);pg.mouse.up()
        pg.wait_for_function(f"__.S.done.includes('{me}')",timeout=20000);log('won')
    pg.wait_for_function(f"__.S.done.includes('{me}')",timeout=30000);pg.evaluate('window.__speed=1');pg.wait_for_timeout(2900);shot();print('BIG',pg.locator('#big').inner_text().replace('\n',' | '))
    pg.locator('#ui section:not(.bye) .btn').wait_for(timeout=25000);pg.wait_for_timeout(1500);shot();log(txt()[:300])
    if me=='chichen':
        pg.locator('#ui section:not(.bye) .btn').click();pg.get_by_text('Yes, I’m ready').wait_for(timeout=9000);pg.wait_for_timeout(1000);shot();pg.get_by_text('Yes, I’m ready').click()
        for t in(3400,4600): pg.wait_for_timeout(t);shot()
        pg.get_by_text('Send me your answer').wait_for(timeout=20000);pg.wait_for_timeout(1000);shot();log(txt());pg.get_by_text('Send me your answer').click();pg.wait_for_timeout(900);shot();pg.get_by_text('Back').click();pg.wait_for_timeout(600);pg.get_by_text('Keep our postcard').click();pg.wait_for_timeout(1200);shot()
    b.close()
I=[Image.open(io.BytesIO(x)).convert('RGB') for x in ims];c=min(len(I),3 if w>h else 6);k=min(1,2000/(c*w));I=[i.resize((round(w*k),round(h*k))) for i in I];W,H=I[0].size
S=Image.new('RGB',(c*W,-(-len(I)//c)*H));[S.paste(i,(n%c*W,n//c*H)) for n,i in enumerate(I)];S.save(out,quality=88)
