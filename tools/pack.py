import cv2,numpy as np,sys,json,os
from PIL import Image
def gf(I,p,r,e):
    b=lambda x:cv2.boxFilter(x,-1,(r,r));mI,mp=b(I),b(p);a=(b(I*p)-mI*mp)/(b(I*I)-mI*mI+e);return b(a)*I+b(mp-a*mI)
def fill(img,w,sig=(3,9,27,81,243)):
    out=img*w[...,None];have=w.copy();res=img.copy();done=w.copy()
    for s in sig:
        n=cv2.GaussianBlur(w,(0,0),s);c=cv2.GaussianBlur(img*w[...,None],(0,0),s)/np.maximum(n,1e-6)[...,None]
        k=np.clip((n-.02)*30,0,1)*(1-done);res=res*(1-k[...,None])+c*k[...,None] if s==sig[0] else np.where((done<.5)[...,None],c,res);done=np.maximum(done,(n>.02).astype(np.float32))
    return res*(1-w[...,None])+img*w[...,None]
info={}
def one(k):
    W=1900 if k in('machu','petra') else 2400
    im=cv2.imread(f'raw/photo/{k}.jpg');h=round(im.shape[0]*W/im.shape[1]);im=cv2.resize(im,(W,h),interpolation=cv2.INTER_AREA)
    f=im.astype(np.float32)/255
    if os.path.exists(f'raw/photo/{k}_s.png'):
        w=1200;hh=round(h*w/W);sm=cv2.resize(im,(w,hh),interpolation=cv2.INTER_AREA)
        s=cv2.resize(cv2.imread(f'raw/photo/{k}_s.png',0),(w,hh),interpolation=cv2.INTER_LINEAR)>127;s=s.astype(np.uint8)
        if k=='taj': s[int(hh*.56):]=0
        r=np.ones((3,3),np.uint8);band=26 if k in('taj','rio','chichen') else 14
        fg=cv2.dilate(s,r,iterations=band)==0;bg=cv2.erode(s,r,iterations=band)==1
        m=np.where(s==1,cv2.GC_PR_BGD,cv2.GC_PR_FGD).astype(np.uint8);m[fg]=cv2.GC_FGD;m[bg]=cv2.GC_BGD
        cv2.grabCut(sm,m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
        a=((m==1)|(m==3)).astype(np.uint8)
        n,l,st,_=cv2.connectedComponentsWithStats(a);
        for i in range(1,n):
            if st[i,4]<400:a[l==i]=0
        a=cv2.resize(a.astype(np.float32),(W,h),interpolation=cv2.INTER_LINEAR)
        g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY);a=np.clip((gf(g,a,9,1e-4)-.15)/.7,0,1)
    else: a=np.ones((h,W),np.float32)
    solid=cv2.erode((a>.985).astype(np.uint8),np.ones((3,3)),iterations=2).astype(np.float32)
    fgc=fill(f,solid) if a.min()<.5 else f
    rgba=np.dstack([fgc[...,::-1],a]);Image.fromarray((np.clip(rgba,0,1)*255).round().astype(np.uint8),'RGBA').save(f'public/w/{k}.webp',quality=80,method=5,exact=True,alpha_quality=90)
    if a.min()<.5:
        sk=cv2.resize(f,(1000,round(h*1000/W)),interpolation=cv2.INTER_AREA);sa=cv2.erode((cv2.resize(a,(1000,sk.shape[0]))<.02).astype(np.uint8),np.ones((3,3)),iterations=3).astype(np.float32)
        S=fill(sk,sa);Image.fromarray((np.clip(S[...,::-1],0,1)*255).astype(np.uint8)).save(f'public/w/{k}_sky.webp',quality=78);top=S[:12].mean((0,1))[::-1]
    else: top=np.array([.02,.015,.012])
    d=cv2.imread(f'raw/photo/{k}_d.png',-1).astype(np.float32)/65535;w=1000;hh=round(h*w/W)
    d=cv2.resize(d,(w,hh),interpolation=cv2.INTER_CUBIC);al=cv2.resize(a,(w,hh))
    solid=(al>.9).astype(np.float32);d=fill(np.dstack([d]*3),solid)[...,0] if a.min()<.5 else d
    g=cv2.resize(cv2.cvtColor(fgc,cv2.COLOR_BGR2GRAY),(w,hh),interpolation=cv2.INTER_AREA);det=g-cv2.GaussianBlur(g,(0,0),5)
    z=1/(d*.85+.15);z=cv2.bilateralFilter(z.astype(np.float32),9,.25,4)
    H=-z*110+det*7;gx=cv2.Sobel(H,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(H,cv2.CV_32F,0,1,ksize=3)/8
    n=np.dstack([-gx,gy,np.ones_like(gx)*1.0]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    Image.fromarray(((n*.5+.5)*255).round().astype(np.uint8)).save(f'public/w/{k}_n.webp',quality=86)
    Image.fromarray((np.clip(cv2.GaussianBlur(d,(0,0),1.2),0,1)*255).round().astype(np.uint8)).resize((640,round(640*h/W))).save(f'public/w/{k}_d.webp',quality=90)
    json.dump(dict(w=W,h=h,top=[round(float(x),3) for x in top]),open(f'raw/photo/{k}_i.json','w'))
    chk=fgc*a[...,None]+np.array([.5,0,.5],np.float32)*(1-a[...,None]);t=np.hstack([cv2.resize(x,(700,round(700*h/W))) for x in(chk,n[...,::-1]*.5+.5)]);cv2.imwrite(f'raw/photo/{k}_chk.jpg',t*255)
one(sys.argv[1])
