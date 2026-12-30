# Jumps to the last wonder and saves the postcard. save.py <baseurl> WxH out.jpg
import sys,io
from playwright.sync_api import sync_playwright
base,vp,out=sys.argv[1:4];w,h=map(int,vp.split('x'))
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']);pg=b.new_page(viewport=dict(width=w,height=h),has_touch=w<700)
    pg.on('console',lambda m:print('LOG',m.text[:300]) if m.type=='error' else None);pg.on('pageerror',lambda e:print('ERR',e));pg.goto(base)
    pg.evaluate('localStorage.eightMidnights=JSON.stringify({done:"wall taj petra giza colosseum rio machu".split(" "),notes:{taj:"On the roof, after the rain",petra:"A longer note that runs past the edge of the picture to see"},shots:{}})');pg.add_init_script('if(navigator.canShare){const c=navigator.canShare;window.__c=[];navigator.share=async d=>{__c.push(d.files[0].size);window.__f=d.files[0]}}');pg.reload();pg.wait_for_function('!document.querySelector("#start").disabled',timeout=60000);pg.click('#start');cur=lambda:pg.locator('#ui section:not(.bye)')
    cur().locator('.btn').first.wait_for(timeout=60000);pg.wait_for_timeout(500);cur().locator('.btn').first.click();pg.get_by_text('Skip this one').click();pg.wait_for_timeout(1500);cur().locator('.btn').wait_for(timeout=40000);cur().locator('.btn').click()
    pg.get_by_text('Yes, I’m ready').click(timeout=15000);pg.get_by_text('Keep our postcard').click(timeout=60000);pg.wait_for_timeout(1500);pg.screenshot(path=out);dl=[];pg.on('download',lambda d:dl.append(d));pg.get_by_text('Save the picture').click();pg.wait_for_timeout(4000)
    print(w,'downloads',len(dl),'shared',pg.evaluate('window.__c'))
    if dl: dl[0].save_as(out.replace('.jpg','-card.jpg'))
    b.close()
