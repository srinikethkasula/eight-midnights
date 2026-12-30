import urllib.error,json,urllib.request,urllib.parse,sys,io,re,time,concurrent.futures as cf
from PIL import Image,ImageDraw
UA={'User-Agent':'photo-research-script/1.0'}
Q={'wall':['Great Wall Jinshanling'],'taj':['Taj Mahal Agra'],'petra':['Khazneh Petra Jordan Siq','Al Khazneh Petra edit','The Treasury Petra BW'],'giza':['Pyramids Giza'],'colosseum':['Colosseum Rome'],'rio':['Cristo Redentor Corcovado'],'machu':['Machu Picchu'],'chichen':['Chichen Itza Castillo']}
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
        except urllib.error.HTTPError as e: time.sleep(min(30,int(e.headers.get('Retry-After') or 5)+1)); err=e
        except Exception as e: time.sleep(3); err=e
    raise err
def api(q,extra):
    p=dict(action='query',format='json',generator='search',gsrsearch=q+' '+extra,gsrnamespace=6,gsrlimit=25,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=500)
    for a in range(5):
        r=json.loads(get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)))
        if 'error' not in r: break
        time.sleep(4)
    return sorted(r.get('query',{}).get('pages',{}).values(),key=lambda x:x['index'])
meta={}
for k in (sys.argv[1:] or Q):
    seen={}
    for q in Q[k]:
        for ex in ['']:
            for p in api(q,ex):
                i=p['imageinfo'][0]
                if i['width']>=1900 and i['height']>=1700 and i['width']/i['height']>.6: seen[p['title']]=i
    L=[];sheet=[]
    for t,i in list(seen.items())[:28]:
        m=i['extmetadata'];g=lambda x:re.sub('<[^>]+>','',m.get(x,{}).get('value','')).strip()
        L.append(dict(t=t,w=i['width'],h=i['height'],lic=g('LicenseShortName'),by=g('Artist')[:80],date=g('DateTimeOriginal')[:20],lat=g('GPSLatitude'),lon=g('GPSLongitude'),thumb=i['thumburl'],url=i['url'],page=i['descriptionurl']))
    S=Image.new('RGB',(7*300,4*225),'black');d=ImageDraw.Draw(S)
    for n,c in enumerate(L):
        try: im=Image.open(io.BytesIO(get(c['thumb']))).convert('RGB');im.thumbnail((296,210));S.paste(im,(n%7*300,n//7*225));d.text((n%7*300+4,n//7*225+4),f"{n} {c['w']}x{c['h']}",fill='yellow',stroke_width=2,stroke_fill='black')
        except Exception as e: print(k,n,e)
        time.sleep(.3)
    S.save('raw/cand/petra.jpg');meta[k]=L;print(k,len(L))
json.dump(meta,open(f'raw/cand/meta_petra.json','w'),indent=1)
