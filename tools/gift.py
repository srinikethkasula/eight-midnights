import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']);pg=b.new_page(viewport=dict(width=390,height=844));pg.on('pageerror',lambda e:print('ERR',e))
    base=sys.argv[1];pg.goto(base+'make.html');pg.fill('#to','Test');pg.fill('#from','Me');pg.fill('#n_wall','A test note ❤');pg.click('#go');l=pg.input_value('#out textarea');print(l)
    q=b.new_page(viewport=dict(width=390,height=844));q.goto(l);q.wait_for_function('!document.querySelector("#start").disabled',timeout=60000);print('hello:',q.inner_text('#hello'));q.close()
    pg.set_input_files('#p_wall','raw/photo/taj.jpg');pg.wait_for_selector('.pic img');pg.click('#go');pg.wait_for_selector('#out ol')
    with pg.expect_download() as dl: pg.locator('#out a.b').first.click()
    n=dl.value.suggested_filename;l=pg.input_value('#out textarea');body=open(dl.value.path(),'rb').read();print(n,len(body),l)
    q=b.new_page(viewport=dict(width=390,height=844));q.route('https://raw.githubusercontent.com/**/gift/*.bin',lambda r:r.fulfill(body=body,headers={'access-control-allow-origin':'*'}));q.goto(l);q.wait_for_function('!document.querySelector("#start").disabled',timeout=60000);print('photo hello:',q.inner_text('#hello'))
    pg.screenshot(path='raw/make.png');b.close()
