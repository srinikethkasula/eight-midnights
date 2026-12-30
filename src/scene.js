import * as THREE from 'three'
import {clamp,lerp,reduced} from './util.js'
import {SKY,skyMatrix} from './stars.js'
const TP=Math.tan(22.5*Math.PI/180),Z=10,NL=16,D=Math.PI/180
const B=8
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}`
export class Wonder{
 constructor(tl,stars,mobile){
  this.tl=tl;this.mobile=mobile;this.scene=new THREE.Scene;this.cam=new THREE.PerspectiveCamera;this.cam.matrixAutoUpdate=true
  this.cache={};this.t=0;this.pan=0;this.par={x:0,y:0};this.look={yaw:0,pitch:0,k:0,T:.42};this.night=0;this.hour=0;this.floods=1
  const u=this.u={tA:{value:null},tN:{value:null},tD:{value:null},tS:{value:null},tR:{value:null},hz:{value:.5},P:{value:1.5},night:{value:0},dusk:{value:0},top:{value:new THREE.Vector3},glow:{value:new THREE.Vector3},
   lp:{value:Array.from({length:NL},()=>new THREE.Vector4(0,0,0,1))},lc:{value:Array.from({length:NL},()=>new THREE.Vector3)},water:{value:2},rip:{value:0},t:{value:0},np:{value:0},base:{value:1},fr:{value:new THREE.Vector4},rock:{value:0},fade:{value:.06},box:{value:new THREE.Vector4(9,9,9,9)},hasSky:{value:1},gal:{value:new THREE.Matrix3},cr:{value:new THREE.Matrix3},wake:{value:new THREE.Vector4(0,0,-9,0)}}
  const quad=new THREE.PlaneGeometry(2,2)
  this.sky=new THREE.Mesh(quad,new THREE.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,vertexShader:`uniform vec4 fr;varying vec2 q;void main(){q=mix(fr.xy,fr.zw,position.xy*.5+.5);gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:NOISE+`
   uniform sampler2D tS;uniform float hz,P,night,dusk,rock,hasSky,t;uniform vec3 top,glow;uniform mat3 gal,cr;varying vec2 q;
   void main(){vec3 d=normalize(cr*vec3(q,-1.));vec3 col=vec3(0.);
    if(rock<.5){
     vec2 r=vec2(d.x,d.y)/max(-d.z,.05);vec2 uv=vec2(r.x/(2.*${TP}*P)+.5,hz-r.y/(2.*${TP}));float inside=step(0.,-d.z);
     vec3 day=mix(top*mix(vec3(1.),vec3(.5,.66,.9),clamp(-uv.y*1.1,0.,1.)),texture2D(tS,clamp(uv,.002,.998)).rgb,smoothstep(0.,.17,uv.y)*inside);
     float e=clamp(d.y,0.,1.);
     vec3 du=mix(vec3(1.,.42,.17),vec3(.33,.2,.33),smoothstep(0.,.26,e));du=mix(du,vec3(.05,.08,.21),smoothstep(.12,.75,e));float L=dot(day,vec3(.3,.5,.2));du*=.4+1.0*L;
     vec3 ni=mix(vec3(.010,.016,.036),vec3(.0022,.0042,.0125),smoothstep(0.,.65,e))+glow*exp(-e*8.)*.3;
     vec3 g=gal*d;float b=g.y;float w=fbm(g.xz*5.+g.y*3.)*fbm(g.xz*11.+4.);ni+=vec3(.5,.55,.72)*exp(-b*b*26.)*w*.06*smoothstep(.02,.3,e);
     col=mix(mix(day,du,dusk),ni,night);
    }
    float bot=(hz-1.)*2.*${TP};col=mix(col,vec3(.0015,.002,.0045),step(d.y/max(-d.z,.05),bot+.05)*step(0.,-d.z));gl_FragColor=vec4(col,1.);}`}));this.sky.renderOrder=0;this.sky.frustumCulled=false;this.scene.add(this.sky)
  this.starU={o:{value:0},px:{value:1},t:{value:0}}
  const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:this.starU,vertexShader:`attribute float mag;attribute vec3 col;uniform float px,o,t;varying vec3 c;varying float s;void main(){vec4 w=modelMatrix*vec4(position*900.,1.);float e=normalize(w.xyz).y;float b=pow(10.,-.4*(mag-2.));float tw=1.+(.18+.5*exp(-max(e,0.)*4.))*sin(t*(3.+fract(position.x*91.)*6.)+position.y*400.)*.55;c=col*clamp(.24+b*1.25,.2,5.)*tw*o*smoothstep(-.005,.09,e);s=clamp(1.4+pow(b,.5)*2.1,1.6,8.);gl_PointSize=s*px;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec3 c;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);gl_FragColor=vec4(c*(smoothstep(.5,.05,d)),1.);}`})
  this.stars=new THREE.Points(stars.dome,sm);this.stars.renderOrder=1;this.stars.frustumCulled=false;this.scene.add(this.stars)
  const pg=new THREE.BufferGeometry;pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));pg.setAttribute('mag',new THREE.BufferAttribute(new Float32Array(4),1));pg.setAttribute('col',new THREE.BufferAttribute(new Float32Array([1,.98,.9,1,.97,.88,1,.55,.35,1,.92,.72]),3));this.planets=new THREE.Points(pg,sm);this.planets.renderOrder=1;this.planets.frustumCulled=false;this.scene.add(this.planets)
  this.initFireworks()
  // The photograph itself, pushed into depth and relit per pixel.
  this.photo=new THREE.Mesh(new THREE.BufferGeometry,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,vertexShader:`
    uniform sampler2D tD;uniform float hz,P;varying vec2 vU;varying vec3 vW;
    void main(){vU=uv;float d=texture2D(tD,uv).r;float z=${Z.toFixed(1)}/(d*.85+.15);vec3 p=vec3((uv.x-.5)*2.*${TP}*P,(hz-uv.y)*2.*${TP},-1.)*z;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:NOISE+`
    uniform sampler2D tA,tN,tD,tR;uniform float hz,P,night,dusk,np,base,water,rip,t,rock,fade;uniform vec4 box;uniform vec4 lp[${NL}];uniform vec3 lc[${NL}];uniform vec4 fr,wake;uniform vec3 glow;varying vec2 vU;varying vec3 vW;
    vec4 shade(vec2 uv,vec3 p){vec4 a=texture2D(tA,uv);vec3 N=normalize(texture2D(tN,uv).xyz*2.-1.);float l=dot(a.rgb,vec3(.25,.6,.15));
     vec3 day=a.rgb;vec3 du=mix(vec3(l),a.rgb,.8)*mix(vec3(.30,.21,.27),vec3(1.05,.55,.3),clamp(N.y*.3+.35,0.,1.))*.62;
     vec3 ni=np>.5?a.rgb*base:mix(vec3(l),a.rgb,.35)*(vec3(.034,.049,.088)*(1.+N.y*.6)+glow*.10)*base;
     vec3 s=vec3(0.);for(int i=0;i<${NL};i++){vec3 c=lc[i];if(c.r+c.g+c.b<.0005)continue;vec3 L=lp[i].xyz-p;float r=lp[i].w,d2=dot(L,L);float nl=max(dot(N,normalize(L)),0.);s+=c*(nl*.88+.12)*r*r/(d2+r*r*.3)*exp(-d2/(r*r*9.));}
     s*=2.3;s/=1.+max(s.r,max(s.g,s.b))*.95;vec3 alb=mix(vec3(l),a.rgb,.85);vec2 bq=smoothstep(box.xy-.012,box.xy+.012,uv)*smoothstep(box.zw+.012,box.zw-.012,uv);alb=mix(alb,vec3(.95,.93,.86)*(.05+l*13.),bq.x*bq.y*smoothstep(.16,.05,l));ni+=alb*s;return vec4(mix(np>.5?mix(day*1.5,day,dusk):mix(day,du,dusk),ni,night),a.a);}
    void main(){vec4 c=shade(vU,vW);
     if(vU.y>water){float dp=(vU.y-hz)/(1.-hz);float amp=(.0011+.017*rip)*(.25+dp);
      vec2 w=vec2(ns(vec2(vU.x*70.*P,vU.y*330.-t*1.4))-.5,ns(vec2(vU.x*46.*P+9.,vU.y*250.+t*1.1))-.5);
      vec2 dl=(vU-wake.xy)*vec2(P,3.2);float wd=length(dl),wa=t-wake.z;float ring=sin(wd*95.-wa*11.)*exp(-wa*.9)*smoothstep(wa*.17+.02,wa*.17-.05,wd)*exp(-wd*4.);
      vec2 o=w*amp*vec2(1.6,2.4)+normalize(dl+1e-4)*ring*.007;
      vec4 dayc=texture2D(tA,clamp(vU+o,vec2(0.,water+.002),vec2(1.)));
      vec2 m=vec2(vU.x+o.x,2.*hz-vU.y+o.y);vec4 f=shade(clamp(m,0.,1.),vec3((m.x-.5)*2.*${TP}*P,(hz-m.y)*2.*${TP},-1.)*${Z.toFixed(1)}/(texture2D(tD,m).r*.85+.15));
      vec2 ray=vec2(vW.x,-vW.y)/-vW.z+vec2(o.x,-o.y)*1.4;vec2 su=(ray-fr.xy)/(fr.zw-fr.xy);vec3 sk=texture2D(tR,clamp(su,.004,.996)).rgb;
      vec3 r=mix(sk,f.rgb,f.a)*(.86-.25*dp)*vec3(.88,.94,1.);vec3 d2=mix(dayc.rgb,dayc.rgb*vec3(1.,.62,.45)*.6,dusk);
      c=vec4(mix(d2,r,smoothstep(.0,.35,night)),1.);c.rgb=mix(shade(vU,vW).rgb,c.rgb,smoothstep(water,water+.012,vU.y));}
     float edge=smoothstep(.995,.995-fade,vU.y);c.rgb=mix(vec3(.0015,.002,.0045),c.rgb,edge);if(rock>.5)c.rgb*=smoothstep(0.,.22,vU.y);
     gl_FragColor=c;}`}));this.photo.renderOrder=20;this.photo.frustumCulled=false;this.scene.add(this.photo)
  // flames
  this.fl={n:16,pos:new Float32Array(48),k:new Float32Array(16),s:new Float32Array(16)}
  const fg=new THREE.BufferGeometry;fg.setAttribute('position',new THREE.BufferAttribute(this.fl.pos,3));fg.setAttribute('k',new THREE.BufferAttribute(this.fl.k,1));fg.setAttribute('s',new THREE.BufferAttribute(this.fl.s,1))
  this.flames=new THREE.Points(fg,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:u.t,h:{value:1}},vertexShader:`attribute float k,s;uniform float h;varying float K,S;void main(){K=k;S=position.x*3.7+position.z;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=k<.01?0.:s*h*(.6+.4*k);}`,fragmentShader:NOISE+`varying float K,S;uniform float t;void main(){vec2 p=(gl_PointCoord-vec2(.5,.62))*vec2(2.,-2.);float g=exp(-dot(p,p)*3.2)*.32;float w=(ns(vec2(S+p.y*2.2,t*3.2-p.y*2.6))-.5)*.34*clamp(p.y+.2,0.,1.);float y=p.y+.16;float b=.17*sqrt(max(0.,1.-pow(abs(y*1.55-.42),1.9)));float f=smoothstep(b,b*.25,abs(p.x+w))*step(.001,b);vec3 c=mix(vec3(1.,.28,.05),vec3(1.,.86,.5),f*smoothstep(.75,-.1,y));gl_FragColor=vec4((c*f*2.6+vec3(1.,.42,.14)*g)*K,1.);}`}));this.flames.renderOrder=30;this.flames.frustumCulled=false;this.scene.add(this.flames)
  // cloud to wipe away
  this.mask=Object.assign(document.createElement('canvas'),{width:128,height:128});this.mx=this.mask.getContext('2d',{willReadFrequently:true});this.mt=new THREE.CanvasTexture(this.mask);this.mt.colorSpace=THREE.NoColorSpace
  this.fog=new THREE.Mesh(quad,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{m:{value:this.mt},t:u.t,o:{value:0},fr:u.fr,night:u.night},vertexShader:`varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:NOISE+`uniform sampler2D m;uniform float t,o,night;uniform vec4 fr;varying vec2 q;void main(){vec2 p=mix(fr.xy,fr.zw,q)*3.2;vec2 w=vec2(fbm(p+t*.04),fbm(p*1.1-t*.03+7.));float n=fbm(p*1.3+w*1.7+vec2(t*.05,0.));float k=texture2D(m,q+(w-.5)*.09).r;float a=smoothstep(0.,.62,o*(1.15+.35*n)-k*(1.1+.5*(1.-n)));float l=.45+.75*fbm(p*2.+w*2.);gl_FragColor=vec4(mix(vec3(.85,.88,.93),vec3(.105,.125,.18),night)*l,a*.97);}`}));this.fog.renderOrder=40;this.fog.frustumCulled=false;this.fog.visible=false;this.scene.add(this.fog)
  // star lines
  this.lines=new THREE.LineSegments(new THREE.BufferGeometry,new THREE.LineBasicMaterial({color:new THREE.Color(1.4,.75,.55),transparent:true,opacity:.75,depthTest:false,blending:THREE.AdditiveBlending}));this.lines.renderOrder=3;this.lines.frustumCulled=false;this.scene.add(this.lines)
  this.rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType});u.tR.value=this.rt.texture
 }
 initFireworks(){
  const S=this.mobile?170:250,T=this.mobile?7:9,n=S*T;this.fw={S,T,n,next:0,list:[]}
  const g=new THREE.BufferGeometry,dir=new Float32Array(B*n*3),a=new Float32Array(B*n*4);for(let b=0;b<B;b++)for(let i=0;i<n;i++)a.set([b,(i/S|0)/T,Math.random(),(i%S)/S],(b*n+i)*4)
  g.setAttribute('position',new THREE.BufferAttribute(dir,3));g.setAttribute('a',new THREE.BufferAttribute(a,4))
  const v4=()=>Array.from({length:B},()=>new THREE.Vector4(0,0,0,-99)),v3=()=>Array.from({length:B},()=>new THREE.Vector3)
  this.fu={O:{value:v4()},A:{value:v3()},Q:{value:v3()},S:{value:v4()},t:{value:0},px:{value:1}}
  this.fire=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:this.fu,vertexShader:`
   attribute vec4 a;uniform vec4 O[${B}],S[${B}];uniform vec3 A[${B}],Q[${B}];uniform float t,px;varying vec3 c;
   void main(){int b=int(a.x+.5);vec4 o=O[b],s=S[b];float T=t-o.w;float text=step(1.5,s.w),wil=step(.5,s.w)*(1.-text);vec3 p;float sz=0.;c=vec3(0.);
    if(T<0.&&T>-1.25){float lag=a.y*.22+a.w*.05;float q=clamp(1.+(T-lag)/1.25,0.,1.);q=1.-(1.-q)*(1.-q);p=mix(vec3(o.x+sin(o.x)*2.,-6.,o.z),o.xyz,q);p.x+=sin(q*30.+a.z*6.)*.12;if(a.w<.035){c=vec3(1.,.72,.4)*(1.-a.y)*1.4;sz=2.2;}}
    else if(T>=0.&&T<s.y){float lag=a.y*mix(.30,.62,wil)*(1.-text)*smoothstep(0.,.5,T);float u=max(T-lag,0.);float e=1.-exp(-u*mix(2.5,1.7,wil)*(1.+text));p=o.xyz+position*s.x*e;p.y-=s.z*u*u*.5*(1.-text);
     float life=T/s.y;float f=pow(1.-life,mix(1.25,.8,wil))*(text>.5?1.:pow(1.-a.y,1.7));float tw=life>.45?.35+.95*step(.5,fract(a.z*17.+t*(7.+a.z*9.))):1.;
     c=mix(vec3(1.,.93,.82)*2.2,mix(A[b],Q[b],smoothstep(.3,.85,life+a.z*.12)),smoothstep(0.,.13,T))*f*tw*mix(2.3,1.6,wil);sz=mix(3.1,2.1,a.y)*(text>.5?1.15:1.);}
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=sz*px;}`,fragmentShader:`varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.0,d)*1.35,1.);}`}))
  this.fire.renderOrder=4;this.fire.frustumCulled=false;this.scene.add(this.fire)
 }
 async load(s){
  return this.cache[s.id]??=(async()=>{
   const L=async(u,srgb)=>{const t=await this.tl.loadAsync(u);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=4;return t}
   const[A,N,Dp,S]=await Promise.all([L(`w/${s.id}.webp`,1),L(`w/${s.id}_n.webp`),L(`w/${s.id}_d.webp`),s.rock?null:L(`w/${s.id}_sky.webp`,1)])
   const c=Object.assign(document.createElement('canvas'),{width:160,height:120}),x=c.getContext('2d');x.drawImage(Dp.image,0,0,160,120);const px=x.getImageData(0,0,160,120).data
   let top=[.02,.015,.012];if(S){c.width=c.height=8;x.drawImage(S.image,S.image.width*clamp(s.fx-.25,0,.5),S.image.height*.05,S.image.width*.5,S.image.height*.14,0,0,8,8);const q=x.getImageData(0,0,8,8).data;top=[0,1,2].map(i=>{let v=0;for(let j=0;j<64;j++)v+=(q[j*4+i]/255)**2.2;return v/64})}
   const nx=this.mobile?150:240,ny=Math.round(nx/s.p),p=[],uv=[],ix=[];for(let y=0;y<=ny;y++)for(let i=0;i<=nx;i++){p.push(0,0,0);uv.push(i/nx,y/ny)}
   for(let y=0;y<ny;y++)for(let i=0;i<nx;i++){const a=y*(nx+1)+i,b=a+nx+1;ix.push(a,b,a+1,b,b+1,a+1)}
   const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix)
   return{A,N,Dp,S,top,g,depth:(a,b)=>px[(clamp(Math.round(b*119),0,119)*160+clamp(Math.round(a*159),0,159))*4]/255}})()
 }
 drop(s){const c=this.cache[s.id];if(!c||s===this.s)return;delete this.cache[s.id];c.then(a=>{for(const k of['A','N','Dp','S'])a[k]?.dispose();a.g.dispose()})}
 async enter(s){
  const a=await this.load(s),u=this.u;this.s=s;this.a=a;u.tA.value=a.A;u.tN.value=a.N;u.tD.value=a.Dp;u.tS.value=a.S||a.A;u.top.value.set(...a.top);u.glow.value.set(...s.glow);u.hz.value=s.hz;u.P.value=s.p;u.water.value=s.water??2;u.rip.value=s.water?.25:0;u.np.value=s.nightPhoto?1:0;u.rock.value=s.rock?1:0;u.base.value=1;u.box.value.set(...(s.boost||[9,9,9,9]))
  this.photo.geometry=a.g;this.fire.visible=!s.rock;this.pan=0;this.panT=0;this.setHour(15);this.floods=1;this.extra=[];this.fog.visible=false;this.lines.visible=false;this.fl.k.fill(0);this.look={yaw:0,pitch:0,k:0,T:.36};this.fw.list=[];for(const o of this.fu.O.value)o.w=-99
  const P=SKY.P[s.id],pa=this.planets.geometry.attributes;['Venus','Jupiter','Mars','Saturn'].forEach((n,i)=>{const[r,d,,,m]=P[n],c=Math.cos(d*D);pa.position.setXYZ(i,c*Math.sin(r*15*D),Math.sin(d*D),c*Math.cos(r*15*D));pa.mag.setX(i,m)});pa.position.needsUpdate=pa.mag.needsUpdate=true
 }
 /* clock hour at the site, 15 = 3 pm on 31 December, 24 = midnight */
 setHour(h){this.hour=h;const n=this.s?.nightPhoto?1:0;this.u.dusk.value=clamp((h-15.6)/1.9);this.u.night.value=clamp((h-17.4)/2.2);this.starU.o.value=this.s?.rock?0:clamp((h-18.4)/1.8)}
 ray(u,v,k=1){const z=Z/(this.a.depth(u,v)*.85+.15)*k;return new THREE.Vector3((u-.5)*2*TP*this.s.p*z,(this.s.hz-v)*2*TP*z,-z)}
 toScreen(p){const v=p.clone().project(this.cam);return{x:(v.x*.5+.5)*innerWidth,y:(-v.y*.5+.5)*innerHeight,on:v.z<1&&p.clone().applyMatrix4(this.cam.matrixWorldInverse).z<0}}
 uv(u,v){return this.toScreen(this.ray(u,v))}
 /* screen point to photo coordinates */
 pick(x,y){const f=this.u.fr.value,s=this.s;const X=lerp(f.x,f.z,x/innerWidth),Y=lerp(f.w,f.y,y/innerHeight);return{u:X/(2*TP*s.p)+.5,v:s.hz-Y/(2*TP)}}
 starScreen(v){return this.toScreen(v.clone().applyMatrix4(this.stars.matrix).multiplyScalar(900))}
 setLines(pairs){this.lines.geometry.dispose();this.lines.geometry=new THREE.BufferGeometry().setFromPoints(pairs.flat().map(v=>v.clone().multiplyScalar(890)));this.lines.matrixAutoUpdate=false;this.lines.matrix.copy(this.stars.matrix);this.lines.visible=pairs.length>0}
 flame(i,u,v,size=.05,k=1){const p=this.ray(u,v,.985);this.fl.pos.set([p.x,p.y,p.z],i*3);this.fl.s[i]=size;this.fl.k[i]=k;for(const n of['position','k','s'])this.flames.geometry.attributes[n].needsUpdate=true}
 burst(o={}){
  const f=this.fw,T=this.u.fr.value,b=f.next;f.next=(b+1)%B;const cy=(T.y+T.w)/2,H=(T.w-T.y)/2,W=(T.z-T.x)/2,cx=(T.x+T.z)/2,z=60
  const X=(o.x??cx+(Math.random()*1.5-.75)*W)*z,Y=(o.y??Math.max(cy+H*(.25+Math.random()*.55),.16))*z,type=o.type??(Math.random()<.3?1:0),R=(o.r??(.26+Math.random()*.2))*Math.min(H,W*1.25)*z
  const pos=this.fire.geometry.attributes.position,off=b*f.n,shape=o.shape;for(let i=0;i<f.n;i++){let v;const j=i%f.S
   if(shape){const q=shape[i%shape.length];v=[q[0]+(Math.random()-.5)*.02,q[1]+(Math.random()-.5)*.02,0]}
   else if(i<f.S){const y=1-2*(j+.5)/f.S,r=Math.sqrt(1-y*y),a=j*2.39996+b,k=(o.ring?1:.86+Math.random()*.16);v=o.ring?[Math.cos(a),Math.sin(a)*.4+Math.cos(a)*.2,Math.sin(a)*.6]:[Math.cos(a)*r*k,y*k,Math.sin(a)*r*k]}
   else v=[pos.getX(off+j),pos.getY(off+j),pos.getZ(off+j)];pos.setXYZ(off+i,...v)}
  pos.addUpdateRange?.(off*3,f.n*3);pos.needsUpdate=true
  const PAL=[[[1,.22,.12],[1,.62,.2]],[[1,.75,.32],[1,.4,.1]],[[.25,.65,1],[.85,.9,1]],[[1,.25,.5],[1,.8,.6]],[[.35,1,.62],[1,.9,.5]],[[.75,.45,1],[1,.5,.6]],[[1,.95,.85],[1,.7,.3]]],[c1,c2]=o.c||(type==1?PAL[1]:PAL[Math.random()*PAL.length|0]),t0=this.t+(o.delay||0)+1.25
  this.fu.O.value[b].set(X,Y,-z,t0);this.fu.A.value[b].set(...c1);this.fu.Q.value[b].set(...c2);this.fu.S.value[b].set(R,shape?4.2:type==1?4.4:2.9,type==1?4.6:2.6,shape?2:type)
  f.list.push({x:X/z,y:Y/z,t0,c:c1,p:type});if(f.list.length>8)f.list.shift();return t0-this.t
 }
 fogErase(x,y,r=15){const c=this.mx,X=x/innerWidth*128,Y=y/innerHeight*128,k=innerHeight/innerWidth;c.save();c.translate(X,Y);c.scale(Math.max(1,k*.8),Math.max(1,1/k*.7));const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();this.mt.needsUpdate=true}
 fogReset(){this.mx.fillStyle='#000';this.mx.fillRect(0,0,128,128);this.mt.needsUpdate=true;this.fog.visible=true;this.fog.material.uniforms.o.value=1}
 fogCleared(){const d=this.mx.getImageData(0,32,128,64).data;let n=0;for(let i=0;i<d.length;i+=16)n+=d[i]>105;return n/(d.length/16)}
 update(dt,dpr){
  this.t+=dt;const t=this.t,s=this.s,u=this.u;if(!s)return;u.t.value=this.fu.t.value=this.starU.t.value=t
  const w=innerWidth,h=innerHeight,A=w/h,port=clamp((1.25-A)/(1.25-.5)),P=s.p
  let fw=lerp(.95,s.fw,port),T=TP*P*fw/A;const Yv=v=>(s.hz-v)*2*TP
  const mb=port*.4*T,bottom=Yv(.985)-mb;let cy=bottom+T;cy=Math.max(cy,Yv(s.box[0])+.27*T-T);if(s.rock)cy=lerp(Yv(.6),bottom+T,port)
  u.fade.value=lerp(.05,.2,port);const half=T*A,ph=TP*P*.965,fx=(s.fx-.5)*2*TP*P;const lim=Math.max(0,ph-half);this.pan+=((this.panT||0)-this.pan)*Math.min(1,dt*7);const cx=clamp(lerp(0,fx,port)+this.pan*TP,-lim,lim);this.panLim=[(-lim-lerp(0,fx,port))/TP,(lim-lerp(0,fx,port))/TP]
  const L=this.look,k=L.k,c=this.cam,T2=lerp(T,L.T*(A<1?1.35:1),k),X=lerp(cx,0,k),Yc=lerp(cy,0,k)
  const dr=reduced?0:1,ox=(this.par.x*.42+Math.sin(t*.23)*.16*dr)*(1-k),oy=(this.par.y*.2+Math.sin(t*.31)*.07*dr)*(1-k);c.position.set(ox,oy,0);const zf=1/26
  const l=X-T2*A-ox*zf,r=X+T2*A-ox*zf,b=Yc-T2-oy*zf,tp=Yc+T2-oy*zf,n=.1;c.projectionMatrix.makePerspective(l*n,r*n,tp*n,b*n,n,3000);c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  c.rotation.order='YXZ';c.rotation.set(L.pitch*k*D,-L.yaw*k*D,0);c.updateMatrixWorld();u.cr.value.setFromMatrix4(c.matrixWorld);u.fr.value.set(l,b,r,tp)
  const lst=SKY.P[s.id].gst+s.ll[1]/15+(Math.min(this.hour,24.6)-24)*1.00274;const M=this.stars.matrix.copy(skyMatrix(lst,s.ll[0],s.az));this.stars.matrixAutoUpdate=this.planets.matrixAutoUpdate=false;this.stars.matrixWorldNeedsUpdate=this.planets.matrixWorldNeedsUpdate=true;this.planets.matrix.copy(M)
  if(!this.G){const f=(ra,de)=>new THREE.Vector3(Math.cos(de*D)*Math.sin(ra*D),Math.sin(de*D),Math.cos(de*D)*Math.cos(ra*D)),y=f(192.859,27.128),z=f(266.405,-28.936),x=new THREE.Vector3().crossVectors(y,z);this.G=new THREE.Matrix4().makeBasis(x,y,z).transpose()}
  u.gal.value.setFromMatrix4(this.G.clone().multiply(M.clone().transpose()))
  this.starU.px.value=dpr*(A<1?.95:1.1);this.fu.px.value=dpr*(A<1?1.15:1.5);this.flames.material.uniforms.h.value=h*dpr*TP/T2
  // lights: fixed floods, game lights, then the newest bursts
  let i=0;const set=(p,rad,cl,I)=>{if(i<NL){u.lp.value[i].set(p.x,p.y,p.z,rad);u.lc.value[i].set(cl[0]*I,cl[1]*I,cl[2]*I);i++}},zm=this.a.zm??=this.ray(s.fx,.55).z
  for(const q of s.lights){q.p??=null;const z=Z/(this.a.depth(q.u,Math.min(q.v,.97))*.85+.15);set(new THREE.Vector3((q.u-.5)*2*TP*P*z*q.k,(s.hz-q.v)*2*TP*z*q.k,-z*q.k),q.r*z*.36,q.c,q.i*this.floods)}
  const fires=this.fw.list.slice(-5),room=Math.max(0,NL-i-fires.length);for(const e of (this.extra||[]).slice(-room))set(e.p,e.r,e.c,e.i*(e.still?1:.86+.14*Math.sin(t*9+e.p.x*5)*Math.sin(t*5.3+e.p.y)))
  for(const f of fires){const a=t-f.t0;if(a<0||a>3)continue;const I=Math.min(1,a*14)*Math.exp(-a*(f.p?1.1:1.9));set(new THREE.Vector3(f.x*-zm*.55,Math.max(f.y,.05)*-zm*.62,zm*.42),-zm*.62,f.c,I*(s.nightPhoto?1.5:1.15))}
  for(;i<NL;i++)u.lc.value[i].set(0,0,0)
 }
 pre(r){ // sky into a texture so the river can mirror it
  if(!this.s?.water||this.u.night.value<=0)return;const w=Math.round(innerWidth*.6),h=Math.round(innerHeight*.6);if(this.rt.width!==w||this.rt.height!==h)this.rt.setSize(w,h)
  const v=[this.photo,this.flames,this.fog],o=v.map(m=>m.visible);v.forEach(m=>m.visible=false);r.setRenderTarget(this.rt);r.render(this.scene,this.cam);r.setRenderTarget(null);v.forEach((m,i)=>m.visible=o[i])
 }
}
