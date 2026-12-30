# usage: look.py out.jpg WxH stop:hour[:fire] ...   contact sheet of scenes through the dev hook
import sys,io
from playwright.sync_api import sync_playwright
from PIL import Image
out,vp,*sh=sys.argv[1:];w,h=map(int,vp.split('x'));ims=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=1);pg.on('console',lambda m:print('LOG',m.type,m.text[:600]) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://localhost:5199/');pg.wait_for_function('window.__&&!document.querySelector("#start").disabled',timeout=30000);pg.wait_for_timeout(700)
    for s in sh:
        if s=='intro': ims.append(pg.screenshot());continue
        a=s.split(':');pg.evaluate('''async([id,hr,f])=>{const s=__.STOPS.find(x=>x.id===id);document.querySelector('#ui').style.display='none';document.body.classList.remove('lit');if(__.W.s!==s)await __.W.enter(s);__.set('wonder');__.W.setHour(+hr);if(f)for(let i=0;i<6;i++)__.fire({delay:i*.12})}''',[a[0],a[1],len(a)>2])
        pg.wait_for_timeout(2150 if len(a)>2 else 500);ims.append(pg.screenshot())
    print(pg.evaluate("(()=>{const g=document.createElement('canvas').getContext('webgl');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()"));b.close()
I=[Image.open(io.BytesIO(x)).convert('RGB') for x in ims];c=min(len(I),2 if w>h else 6);k=min(1,2000/(c*w));I=[i.resize((round(w*k),round(h*k))) for i in I];W,H=I[0].size
S=Image.new('RGB',(c*W,-(-len(I)//c)*H));[S.paste(i,(n%c*W,n//c*H)) for n,i in enumerate(I)];S.save(out,quality=88)
