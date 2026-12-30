import * as THREE from 'three'
import {clamp,lerp,ease,tween,reduced} from './util.js'
const D=Math.PI/180
export const ll=(la,lo,r=1,t=new THREE.Vector3)=>t.set(Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D),Math.cos(la*D)*Math.cos(lo*D)).multiplyScalar(r)
// Low-precision solar position (Astronomical Almanac), good to about 0.01 degrees.
export function sun(ms){const d=ms/864e5-10957.5,g=(357.529+.98560028*d)*D,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=23.439*D
 const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/D,dec=Math.asin(Math.sin(e)*Math.sin(L))/D,gst=(280.46062+360.98564737*d)%360;return{lat:dec,lon:((ra-gst)%360+540)%360-180,gst}}
function patchGeo(la,lo,span,n,r){
 const p=[],uv=[],ix=[],dx=span/Math.cos(la*D),v=new THREE.Vector3
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){ll(clamp(la+(y/n-.5)*span,-90,90),lo+(x/n-.5)*dx,r,v);p.push(v.x,v.y,v.z);uv.push(x/n,y/n)}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=y*(n+1)+x,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g
}
function sphere(){const nx=256,ny=128,p=[],uv=[],ix=[],v=new THREE.Vector3
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){ll(y/ny*180-90,x/nx*360-180,1,v);p.push(v.x,v.y,v.z);uv.push(x/nx,y/ny)}
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+nx+1;ix.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
const VS=`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export class Globe{
 constructor(tl,stars){
  this.tl=tl;this.scene=new THREE.Scene;this.cam=new THREE.PerspectiveCamera(38,1,.01,60)
  this.v={la:18,lo:100,alt:2.6,tilt:0,sx:0,sy:0};this.time=Date.now();this.spin=0
  const U=this.U={day:{},night:{},clouds:{},tz:{},sun:{value:new THREE.Vector3},cam:{value:new THREE.Vector3},hr:{value:0},t:{value:0},near:{value:0},cl:{value:0}}
  this.earth=new THREE.Mesh(sphere(),new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:`
   uniform sampler2D day,night,clouds,tz;uniform vec3 sun,cam;uniform float hr,t,near,cl;varying vec2 vUv;varying vec3 vP;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float local(vec2 u){return hr+texture2D(tz,u).r*255./9.-12.;}
   void main(){vec3 N=normalize(vP),V=normalize(cam-vP);float s=dot(N,sun);
    vec3 d=texture2D(day,vUv).rgb;float n=dot(texture2D(night,vUv).rgb,vec3(.4,.4,.2));n=max(0.,n-.012);
    vec2 cu=vUv+vec2(cl,0.);float c=texture2D(clouds,cu).r;c*=c;
    float lit=smoothstep(-.08,.22,s),oc=smoothstep(.0,.05,d.b-d.r*1.15);
    float L=local(vUv),is27=step(0.,L);
    vec3 col=d*1.05*lit*mix(vec3(1.,.55,.32),vec3(1.),smoothstep(0.,.35,s));
    vec3 H=normalize(sun+V);col+=oc*lit*pow(max(dot(N,H),0.),60.)*vec3(.9,.8,.6)*.7*(1.-c);
    float sh=texture2D(clouds,cu+vec2(.0012,.0008)).r;col*=1.-.45*sh*sh*lit*(1.-near);
    col=mix(col,vec3(.92,.95,1.)*lit*(.35+.75*clamp(s,0.,1.)),c*.85*(1.-near));
    float dark=1.-smoothstep(-.12,.1,s);
    col+=d*vec3(.035,.055,.11)*dark+vec3(.0015,.003,.008)*dark;
    vec3 cool=vec3(1.,.72,.42)*.9,warm=vec3(1.,.5,.2)*2.3;
    col+=n*mix(cool,warm,is27)*3.2*dark*(1.-c*.6*(1.-near));
    /* zones that already have 2027 carry a faint ember wash; the border between years glows */
    col+=is27*vec3(.10,.026,.012)*(.35+.65*dark)*(1.-near);
    float e=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 o=vec2(cos(a)*.5,sin(a))*.0021;e+=abs(step(0.,local(vUv+o))-is27);}
    col+=vec3(1.,.33,.17)*e*.17*(1.-near);
    /* cities where midnight has just struck sparkle */
    vec2 g=vUv*vec2(900.,450.),gi=floor(g);float r=h(gi),ph=fract(t*.55+r*7.);vec2 f=fract(g)-.5-(vec2(h(gi+3.),h(gi+9.))-.5)*.5;
    float fresh=step(0.,L)*exp(-L*.55);col+=step(.75,r)*smoothstep(.03,.18,n)*fresh*exp(-dot(f,f)*(20.+120.*ph))*(1.-ph)*mix(vec3(1.,.75,.4),vec3(1.,.3,.45),h(gi+5.))*5.*(1.-near);
    float fr=pow(1.-max(dot(N,V),0.),3.2);col+=vec3(.22,.48,1.)*fr*(.05+.95*smoothstep(-.25,.35,s))*.8*(1.-near);
    gl_FragColor=vec4(col,1.);}`}));this.scene.add(this.earth)
  this.halo=new THREE.Mesh(new THREE.SphereGeometry(1.16,96,64),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS,fragmentShader:`
   uniform vec3 sun,cam;uniform float near;varying vec3 vP;void main(){vec3 d=normalize(vP-cam);float b=dot(-cam,d);vec3 q=cam+d*b;float r=length(q);float a=exp(-max(r-1.,0.)*26.)*smoothstep(1.16,1.05,r);
   float s=dot(normalize(q),sun);gl_FragColor=vec4(mix(vec3(1.,.4,.2),vec3(.25,.52,1.),smoothstep(-.1,.3,s))*a*(smoothstep(-.3,.4,s)*.95+.035)*(1.-near),1.);}`}));this.scene.add(this.halo)
  this.stars=new THREE.Points(stars.globe,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{px:{value:1}},vertexShader:`attribute float mag;attribute vec3 col;uniform float px;varying vec3 c;void main(){float b=pow(10.,-.4*(mag-2.));c=col*clamp(b*.8,.06,3.);gl_PointSize=clamp(1.2+b*.7,1.3,5.)*px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*40.,1.);}`,fragmentShader:`varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.1,d),1.);}`}));this.scene.add(this.stars)
  this.arc=null;this.patches={}
 }
 async load(prog){
  const f=async(k,u,srgb,near)=>{const t=await this.tl.loadAsync(u);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;if(near){t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false}else t.anisotropy=8;this.U[k].value=t;prog()}
  await Promise.all([f('day','e/day.webp',1),f('night','e/night.webp',1),f('clouds','e/clouds.webp',0),f('tz','e/tz.png',0,1)])
 }
 loadPatches(s){
  return this.patches[s.id]??=Promise.all([24,6,1.5,.38,.1].map(async(sp,i)=>{
   const t=await this.tl.loadAsync(`s/${s.id}${i}.webp`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8
   const m=new THREE.Mesh(patchGeo(...s.ll,sp,i?16:40,1.00035+i*2e-5),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{m:{value:t},o:{value:0},w:{value:i?0:1},s:{value:0}},vertexShader:VS,fragmentShader:`uniform sampler2D m;uniform float o,s;varying vec2 vUv;void main(){vec3 c=texture2D(m,vUv).rgb;vec2 e=abs(vUv-.5)*2.;float r=length(max(e-.55,0.))/.45;gl_FragColor=vec4(c*.74/(1.+c*.35),(1.-smoothstep(.0,1.,r))*o);}`}))
   m.renderOrder=5+i;m.visible=false;this.scene.add(m);return m}))
 }
 drawArc(a,b){
  if(this.arc){this.scene.remove(this.arc);this.arc.geometry.dispose();this.arc=null}
  if(!a)return;const A=ll(...a.ll),B=ll(...b.ll),w=A.angleTo(B),pts=[];for(let i=0;i<=80;i++){const t=i/80,s=Math.sin(w);pts.push(A.clone().multiplyScalar(Math.sin((1-t)*w)/s).add(B.clone().multiplyScalar(Math.sin(t*w)/s)).normalize().multiplyScalar(1.002+Math.sin(t*Math.PI)*w*.11))}
  this.arc=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),160,.0026,6),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},o:{value:1}},vertexShader:VS,fragmentShader:`uniform float k,o;varying vec2 vUv;void main(){float x=vUv.x;if(x>k)discard;float head=exp(-(k-x)*26.);gl_FragColor=vec4((vec3(1.,.42,.26)*.55+vec3(1.,.8,.6)*head*3.)*o,1.);}`}));this.scene.add(this.arc)
 }
 update(dt,px){
  const v=this.v,U=this.U;U.t.value+=dt;U.cl.value=(this.time/864e5*.05)%1
  const s=sun(this.time);ll(s.lat,s.lon,1,U.sun.value);U.hr.value=(this.time-Date.UTC(2027,0,1))/36e5;this.stars.rotation.y=-s.gst*D;this.stars.material.uniforms.px.value=px
  const T=ll(v.la,v.lo,1),up=new THREE.Vector3(-Math.sin(v.la*D)*Math.sin(v.lo*D),Math.cos(v.la*D),-Math.sin(v.la*D)*Math.cos(v.lo*D)),c=this.cam
  c.position.copy(T).multiplyScalar(1+v.alt).addScaledVector(up,-v.alt*v.tilt);c.up.copy(up);c.lookAt(T.multiplyScalar(v.alt>1?lerp(1,.0,clamp((v.alt-1)/1.2)):1))
  c.near=Math.max(v.alt*.25,2e-4);c.far=60;const w=innerWidth,h=innerHeight;c.aspect=w/h;c.fov=w<h?lerp(38,52,clamp((1.1-w/h)/.6)):38;c.setViewOffset(w,h,v.sx*w,v.sy*h,w,h);c.updateProjectionMatrix()
  U.cam.value.copy(c.position);U.near.value=clamp(1-(v.alt-.02)/.35);this.halo.visible=v.alt>.05
 }
 /* a: from stop or null, b: destination */
 async fly(a,b,t1,sec=7.6){
  const ms=await this.loadPatches(b),v=this.v,s0={...v},t0=this.time;if(reduced)sec*=.6
  let dl=b.ll[1]-s0.lo;dl=((dl+540)%360+360)%360-180;if(a&&dl>0&&dl<180&&b.ll[1]<a.ll[1])dl-=0
  this.drawArc(a,b);const peak=a?1.75:s0.alt,la=Math.log(s0.alt),lp=Math.log(peak),lb=Math.log(.0021)
  const up=a?.3:0
  await tween(sec,k=>{
   const m=ease(clamp((k-up*.55)/(a?.5:.42)));v.la=lerp(s0.la,b.ll[0],m);v.lo=s0.lo+dl*m;v.sx=lerp(s0.sx,0,clamp(k*2.5));v.sy=lerp(s0.sy,0,clamp(k*2.5))
   if(k<up)v.alt=Math.exp(lerp(la,lp,ease(k/up)));else{const q=clamp((k-(a?.5:.3))/(a?.5:.7));v.alt=Math.exp(lerp(k<.5&&a?lp:Math.log(peak),lb,q*q*(3-2*q)))}
   v.tilt=.55*clamp(1-v.alt/.5);this.time=lerp(t0,t1,m)
   if(this.arc){this.arc.material.uniforms.k.value=clamp((k-up*.5)/.5);this.arc.material.uniforms.o.value=clamp((v.alt-.05)/.3)}
   ms.forEach((p,i)=>{const sp=[24,6,1.5,.38,.1][i]*D;const o=clamp((sp*3.4-v.alt)/(sp*2.2));p.visible=o>0;p.material.uniforms.o.value=o})
  },x=>x)
  this.drawArc()
 }
 hide(b){this.patches[b.id]?.then(m=>m.forEach(p=>p.visible=false))}
}
