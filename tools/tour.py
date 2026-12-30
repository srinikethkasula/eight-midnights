# Plays the whole built site at real speed, skipping the challenges. tour.py <baseurl> WxH out.jpg [photo]
import sys,io,time
from playwright.sync_api import sync_playwright
from PIL import Image
base,vp,out=sys.argv[1:4];ph=len(sys.argv)>4;w,h=map(int,vp.split('x'));ims=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    mk=b.new_page();mk.goto(base+'make.html');mk.fill('#to','Test');mk.fill('#from','Me');mk.fill('#n_wall','A test note for the wall.');body=None
    if ph:
        mk.set_input_files('#p_wall','raw/photo/taj.jpg');mk.wait_for_selector('.pic img');mk.click('#go');mk.wait_for_selector('#out ol')
        with mk.expect_download() as d: mk.locator('#out a.b').first.click()
        body=open(d.value.path(),'rb').read()
    else: mk.click('#go')
    link=mk.input_value('#out textarea');mk.close()
    pg=b.new_page(viewport=dict(width=w,height=h),has_touch=w<700);T0=time.time();log=lambda s:print(f'{time.time()-T0:5.1f}',s,flush=True)
    pg.on('console',lambda m:log('LOG '+m.text[:300]) if m.type=='error' else None);pg.on('pageerror',lambda e:log(f'ERR {e}'));pg.on('response',lambda r:log(f'HTTP {r.status} {r.url}') if r.status>=400 else None)
    if body: pg.route('**/gift/*.bin',lambda r:r.fulfill(body=body,headers={'access-control-allow-origin':'*'}))
    shot=lambda:ims.append(pg.screenshot());cur=lambda:pg.locator('#ui section:not(.bye)')
    pg.add_init_script('Navigator.prototype.canShare=undefined');pg.goto(link);pg.wait_for_function('!document.querySelector("#start").disabled',timeout=60000);log('ready');shot();pg.click('#start')
    for n in range(8):
        cur().locator('.btn').first.wait_for(timeout=60000);pg.wait_for_timeout(900);log('at '+cur().inner_text().split('\n')[0]);shot()
        cur().locator('.btn').first.click();pg.get_by_text('Skip this one').click(timeout=15000);pg.wait_for_timeout(1500)
        cur().locator('.btn').wait_for(timeout=40000);pg.wait_for_timeout(1400);log('card '+cur().inner_text().replace('\n',' | ')[:160]);shot()
        cur().locator('.btn').click()
    pg.get_by_text('Yes, I’m ready').wait_for(timeout=15000);pg.wait_for_timeout(900)
    pg.get_by_text('Give me a second').click();pg.wait_for_timeout(1500);log('second: '+cur().inner_text().replace('\n',' | ')[:250]);shot()
    pg.get_by_text('Yes, I’m ready').click();pg.get_by_text('Send me your answer').wait_for(timeout=60000);pg.wait_for_timeout(900);log(cur().inner_text().replace('\n',' | '));shot()
    pg.get_by_text('Keep our postcard').click();pg.wait_for_timeout(1500)
    with pg.expect_download() as d: pg.get_by_text('Save the picture').click()
    d.value.save_as(out.replace('.jpg','-card.jpg'));log('saved');b.close()
I=[Image.open(io.BytesIO(x)).convert('RGB') for x in ims];c=4 if w>h else 7;k=min(1,1900/(c*w));I=[i.resize((round(w*k),round(h*k))) for i in I];W,H=I[0].size
S=Image.new('RGB',(c*W,-(-len(I)//c)*H));[S.paste(i,(n%c*W,n//c*H)) for n,i in enumerate(I)];S.save(out,quality=86)
