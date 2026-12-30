import json,urllib.request,time,re,os
P=dict(wall=2,taj=3,petra=0,giza=1,colosseum=3,rio=1,machu=4,chichen=4)
out={}
for k,n in P.items():
    c=json.load(open(f'raw/cand/meta_{k}.json'))[k][n]
    u=c['url'].split('?')[0]
    if c['w']>4200:
        t=c['thumb'].split('?')[0]; u=re.sub(r'/\d+px-','/3840px-',t)
    out[k]={x:c[x] for x in('t','lic','by','page','w','h')}
    f=f'raw/photo/{k}.jpg'
    if os.path.exists(f): continue
    for a in range(4):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'photo-research-script/1.0'}),timeout=60).read();open(f,'wb').write(b);print(k,len(b));break
        except Exception as e: print(k,u,e);time.sleep(6)
    time.sleep(1)
json.dump(out,open('raw/photo/credits.json','w'),indent=1)
