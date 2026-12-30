import * as THREE from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import '@fontsource/gloock';import '@fontsource-variable/albert-sans';import '@fontsource/nothing-you-could-do';import './style.css'
import {$,el,clamp,lerp,ease,tween,wait,tick,reduced} from './util.js'
import {STOPS,midnight} from './stops.js'
import {Globe} from './globe.js';import {Wonder} from './scene.js';import {loadStars} from './stars.js'
import {GAMES} from './games.js';import * as A from './audio.js';import {load as loadGift} from './gift.js'
import {keepsake,textPoints,heartPoints} from './keepsake.js'

const ui=$('#ui'),hot=$('#hot'),big=$('#big'),Y27=Date.UTC(2027,0,1)
const store={get(){try{return JSON.parse(localStorage.eightMidnights||'{}')}catch{return{}}},set(){try{localStorage.eightMidnights=JSON.stringify(S)}catch{}}}
const S=Object.assign({done:[],notes:{},shots:{}},store.get())
let gift={to:'',from:'',letter:'',stops:{}},cur=-1,busy=false,mode='globe',free=false,token=0,frames=[],hd={},shotQ=[]
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760

// ---------- renderer
let R;try{R=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:false,powerPreference:'high-performance'})}catch{$('#lead').textContent='This needs a browser with 3D graphics turned on. Please open the link in an up-to-date Chrome or Safari.';$('#start').remove();throw new Error('WebGL unavailable')}
R.toneMapping=THREE.NoToneMapping;let dpr=Math.min(devicePixelRatio||1,mobile?1.75:2)
const comp=new EffectComposer(R,new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:mobile?0:4})),rp=new RenderPass(new THREE.Scene,new THREE.Camera),bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.42,.82)
const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},veil:{value:0},t:{value:0},asp:{value:1},tint:{value:new THREE.Vector3(.75,.8,.9)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D tDiffuse;uniform float veil,t,asp;uniform vec3 tint;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .5*n(p)+.25*n(p*2.1+3.)+.125*n(p*4.3+9.)+.0625*n(p*8.7);}
void main(){vec3 c=texture2D(tDiffuse,v).rgb;vec2 q=(v-.5)*vec2(asp,1.);
if(veil>.001){vec2 z=q*(2.6-veil*1.4);float a=fb(z*2.2+t*.12+fb(z*3.+7.)*1.4);float k=smoothstep(0.,.5,veil*1.55-(1.-a)*.62);c=mix(c,tint*(.35+a*.95),k);}
c*=1.-.32*dot(v-.5,v-.5)*1.6;vec3 s=.72+.28*(1.-exp(-(max(c,.72)-.72)/.28));c=mix(c,s,step(.72,c));
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*917.+fract(t))-.5)*.018;gl_FragColor=vec4(c,1.);}`})
comp.addPass(rp);comp.addPass(bloom);comp.addPass(fin)
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);comp.setPixelRatio(dpr);comp.setSize(w,h);bloom.setSize(w*dpr*.5,h*dpr*.5);fin.uniforms.asp.value=w/h}
addEventListener('resize',size)
const veil=(to,s)=>{const f=fin.uniforms.veil.value;return tween(s,k=>fin.uniforms.veil.value=lerp(f,to,k))}

// ---------- input
const P={x:0,y:0,sx:0,pan0:0,drag:false,moved:0}
const cv=$('#gl')
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}P.drag=true;P.moved=0;P.sx=e.clientX;P.pan0=W?.panT||0;P.lx=e.clientX;P.ly=e.clientY;hd.down?.(e)})
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){P.x=e.clientX/innerWidth*2-1;P.y=1-e.clientY/innerHeight*2}
 if(e.target!==cv)return;hd.move?.(e);if(P.drag){const dx=e.clientX-P.lx;P.moved+=Math.abs(dx)+Math.abs(e.clientY-P.ly);P.lx=e.clientX;P.ly=e.clientY
  if(mode==='globe'&&!busy){G.v.lo-=dx*.18;G.v.la=clamp(G.v.la+(e.clientY-(P.gy??e.clientY))*.12,-55,60);P.gy=e.clientY}
  else if(mode==='wonder'&&!hd.noPan&&W.panLim)W.panT=clamp(P.pan0-(e.clientX-P.sx)/innerHeight*3,...W.panLim)}})
addEventListener('pointerup',e=>{if(P.drag&&free&&P.moved<12&&e.target===cv)launchAt(e.clientX,e.clientY);P.drag=false;P.gy=undefined;hd.up?.(e)})
addEventListener('pointercancel',()=>{P.drag=false;hd.up?.()})
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;P.x=clamp(e.gamma/28,-1,1);P.y=clamp((e.beta-45)/35,-1,1)})
function launchAt(x,y){const f=W.u.fr.value,X=lerp(f.x,f.z,x/innerWidth),Y=lerp(f.w,f.y,y/innerHeight);fire({x:X,y:Math.max(Y,.12)})}
function fire(o){const d=W.burst(o);A.boom(d+.12,o.v??.8,Math.random()<.4)}

// ---------- panel helpers
let panel
function clear(){if(panel){const p=panel;p.classList.add('bye');setTimeout(()=>p.remove(),360);panel=null}hot.replaceChildren();document.body.classList.remove('lit')}
function show(cls,...kids){clear();panel=el('section',{className:cls||''},...kids);ui.append(panel);document.body.classList.add('lit');return panel}
const btn=(t,f,c='btn')=>{const b=el('button',{className:c,textContent:t});b.onclick=f;return b},row=(...k)=>el('div',{className:'row'},...k),p=(t,c='')=>el('p',{textContent:t,className:c})
const press=(...items)=>new Promise(r=>items.forEach(b=>b.addEventListener('click',()=>r(b),{once:true})))
async function shout(html,sec){big.className=sec?'low':'';document.body.classList.toggle('lit',!!sec);big.replaceChildren(...html);if(sec){await wait(sec);big.classList.add('out');await wait(.8);if(big.classList.contains('out')){big.replaceChildren();big.classList.remove('out')}}}
const fmt=(ms,o)=>new Intl.DateTimeFormat('en-GB',{hour:'numeric',minute:'2-digit',hour12:true,...o}).format(ms)
function setClock(h,s){const ms=midnight(s)+Math.floor((h-24)*60+1e-6)*6e4;$('#time').textContent=fmt(ms,{timeZone:s.tz});$('#date').textContent=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:s.tz}).format(ms)}
function dots(){$('#dots').replaceChildren(...STOPS.map((s,i)=>{const b=el('button',{ariaLabel:s.name+(S.done.includes(s.id)?', visited':'')},el('i'));b.className=(S.done.includes(s.id)?'done ':'')+(i===cur?'now':'');b.disabled=!S.done.includes(s.id)||i===cur;b.onclick=()=>{if(!busy)go(i)};return b}))}
const span=ms=>{const m=Math.max(0,Math.ceil(ms/6e4)),h=m/60|0;return h?`${h} h ${m%60} min`:`${m} min`}

// ---------- the tour
async function go(i){
 const me=++token,s=STOPS[i],prev=cur>=0?STOPS[cur]:null;busy=true;free=false;hd={};clear();dots();$('#time').textContent='';$('#date').textContent=''
 const ready=W.load(s);A.drone(null)
 if(mode==='wonder'){await veil(1,.9);mode='globe';W.look.k=0;G.v={la:prev.ll[0],lo:prev.ll[1],alt:.0021,tilt:.55,sx:0,sy:0};G.time=midnight(prev);frames=[];veil(0,1.2)}
 cur=i;dots();A.whoosh(7,.07)
 const km=prev?Math.round(6371*Math.acos(clamp(Math.sin(prev.ll[0]*Math.PI/180)*Math.sin(s.ll[0]*Math.PI/180)+Math.cos(prev.ll[0]*Math.PI/180)*Math.cos(s.ll[0]*Math.PI/180)*Math.cos((prev.ll[1]-s.ll[1])*Math.PI/180),-1,1))/10)*10:0
 show('',el('h2',{textContent:s.where.split(', ').pop()}),p(prev?`${km.toLocaleString('en-GB')} km from ${prev.city}, chasing midnight.`:i?'Picking up where we left off.':'The first of our eight midnights.','place'))
 const fl=G.fly(prev,s,midnight(s)-6e5,prev?8.4:7);await wait((prev?8.4:7)*(reduced?.6:1)-.9);const v=veil(1,.95);await Promise.all([fl,v,ready])
 clear();G.hide(s);if(prev)G.hide(prev);await W.enter(s);mode='wonder';setClock(s.nightPhoto?17:15,s);W.setHour(s.nightPhoto?17:15);A.drone([41,43,38,36,41,34,45,41][i])
 for(const q of STOPS)if(q!==s&&q!==STOPS[i+1])W.drop(q);if(STOPS[i+1]){W.load(STOPS[i+1]);G.loadPatches(STOPS[i+1])}
 await veil(0,1.6);if(me!==token)return
 show('',el('h2',{textContent:s.name}),p(s.where,'place'));await wait(1.5)
 const h0=s.nightPhoto?17:15;await tween(5.2,k=>{const h=lerp(h0,23+59/60,k);W.setHour(h);setClock(h,s)},x=>x<.5?2*x*x:1-(-2*x+2)**2/2)
 busy=false;const b=btn(s.go,()=>{});const again=S.done.includes(s.id)?btn('Go straight to midnight',()=>{},'link'):null
 show('',el('h2',{textContent:s.name}),p(s.fact),row(b,again));const c=await press(...[b,again].filter(Boolean));if(me!==token)return
 busy=true;if(c===b)await play(s,me);if(me!==token)return;await strike(s,i,me)
}
async function play(s,me){
 frames=[];W.extra=[];const line=p(s.ask),skip=btn('Skip this one',()=>{},'link');const pn=show('',line,row(skip));let over=false
 hd={noPan:['taj','petra','machu','giza'].includes(s.id)}
 const api={w:W,say:t=>{if(!over)line.textContent=t},body:pn,frame:f=>frames.push(f),down:f=>hd.down=f,move:f=>hd.move=f,up:f=>hd.up=f,dead:()=>over||me!==token}
 // meters read better above the buttons
 new MutationObserver((_,o)=>{const r=$('.row',pn);if(r&&r!==pn.lastElementChild)pn.append(r)}).observe(pn,{childList:true})
 const r=await Promise.race([GAMES[s.id](api).then(()=>'won'),press(skip).then(()=>'skip')]);over=true;frames=[];hd={};hot.replaceChildren()
 if(W.look.k>0)await tween(1.2,k=>W.look.k*=1-k);if(W.fog.visible){await tween(1,k=>W.fog.material.uniforms.o.value=Math.min(W.fog.material.uniforms.o.value,1-k));W.fog.visible=false}
 const b0=W.u.base.value,r0=W.u.rip.value;tween(1,k=>{W.u.base.value=lerp(b0,1,k);W.u.rip.value=lerp(r0,s.water?.03:0,k)});if(s.id==='petra'||s.id==='chichen')W.flame(s.id==='petra'?15:0,.5,.5,0,0)
 if(s.id==='petra')W.extra=W.extra.filter(e=>e.i!==1.9)
 if(r==='won'){A.bell(77,0,.12);A.bell(81,.14,.12);show('',el('h2',{textContent:s.won}));await wait(2.8)}
}
async function strike(s,i,me){
 clear();for(const n of[3,2,1]){shout([el('span',{className:'d',textContent:n})]);A.bell(n===1?60:53,0,.16,1);await wait(1)}
 if(me!==token)return;W.setHour(24);setClock(24,s);free=true
 const L=A.line(i,.3),m=midnight(s)
 const sm=el('small',{textContent:m===+new Date(2027,0,1)?'That’s your midnight too.':`That’s ${fmt(m)} on ${new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long'}).format(m)} by your clock.`})
 shout([el('span',{textContent:`Happy New Year, ${s.city}`}),sm],5)
 for(let k=0;k<7;k++)fire({delay:k*.62+Math.random()*.25,v:.7});setTimeout(()=>shotQ.push(s.id),2650)
 if(!S.done.includes(s.id))S.done.push(s.id);dots();store.set();await wait(Math.max(6.4,L*.75));if(me!==token)return;busy=false
 let alive=true;(async()=>{while(alive&&me===token&&mode==='wonder'){fire({v:.4});await wait(1.6+Math.random()*2.2)}})()
 const mine=gift.stops[s.id]||{},last=i===STOPS.length-1,kids=[]
 if(mine.photo)kids.push(el('img',{className:'snap',src:mine.photo,alt:'A photo of ours'}))
 if(mine.note)kids.push(p(mine.note,'hand'))
 let ta;if(s.q){kids.push(p(s.q));ta=el('textarea',{id:'note',ariaLabel:s.q,placeholder:'Write it here if you like. It stays on this device until you share it.',value:S.notes[s.id]||'',maxLength:240});ta.oninput=()=>{S.notes[s.id]=ta.value;store.set()};kids.push(ta)}
 const nx=btn(last?'Stay up here a minute':`Fly west to ${STOPS[i+1].city}`,()=>{});if(!mine.note&&!s.q)kids.push(p('Eight midnights, and this was the last one. There’s something I came all this way to ask.'))
 if(i===0)kids.push(p('Tap the sky for more fireworks. Every midnight also gives you one line of a song.','small'))
 show('tall',...kids,row(nx));await press(nx);alive=false;if(me!==token)return
 if(!last)return go(i+1);ask(me)
}

// ---------- the question
async function ask(me){
 busy=true;clear();free=false;await wait(1.2);A.drone(41)
 const yes=btn('Yes, I’m ready',()=>{},'btn hotc'),no=btn('Give me a second',()=>{},'link')
 const q=()=>show('',el('h2',{textContent:`${gift.to?gift.to+', a':'A'}re you ready for the new year with me?`}),row(yes,no))
 q();while(await press(yes,no)===no){show('',el('h2',{textContent:'Take all the time you need.'}),p('I’ll wait right here. It’s a good view.'));await wait(5);q()}
 S.yes=true;store.set();clear();const L=A.song()
 await wait(1.2);const a=mobile&&innerWidth<innerHeight,y=yAt(.72);fireShape(heartPoints(),{y,r:.62,c:[[1,.2,.3],[1,.55,.5]]});await wait(4.2)
 if(gift.to){fireShape(textPoints(gift.to),{y,r:.9,c:[[1,.85,.6],[1,.45,.3]]});await wait(4.6)}
 fireShape(textPoints('2027'),{y,r:.9,c:[[1,.8,.45],[1,.4,.2]]});await wait(4.4);show_(L-10);await wait(1);free=true;busy=false;finale(me)
}
const yAt=k=>lerp(W.u.fr.value.y,W.u.fr.value.w,k)
function fireShape(shape,o){fire({shape,x:(W.u.fr.value.x+W.u.fr.value.z)/2,v:1,...o})}
async function show_(L){const end=W.t+Math.max(L,24);while(W.t<end&&mode==='wonder'){fire({v:.45});await wait(.55+Math.random()*.8)}}
function finale(me){
 const y=new Date().getFullYear(),target=Date.now()<new Date(2027,0,1)?+new Date(2027,0,1):0
 const cd=p('');const letter=gift.letter||'Then it’s settled. Whatever 2027 turns out to be, I’d like to find out next to you.'
 const tell=btn('Send me your answer',()=>answer(me),'btn hotc'),keep=btn('Keep our postcard',()=>card(me)),re=btn('Fly it again',()=>{if(!busy)go(0)},'link')
 show('tall',el('h2',{textContent:'Happy New Year'}),p(letter,'hand'),gift.from?p(gift.from,'hand'):null,cd,row(tell,keep,re))
 let hit=!target;const f=()=>{if(!cd.isConnected)return;if(hit)return;const d=target-Date.now();if(d<=0){hit=true;cd.textContent='It’s midnight where you are. Happy New Year.';show_(A.song());fireShape(textPoints('2027'),{y:yAt(.72),r:.9,c:[[1,.8,.45],[1,.4,.2]]});return}
  const s=Math.ceil(d/1e3),t=[s/3600|0,(s/60|0)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');const x=`Your own midnight is in ${t}. Keep this open and it’ll go off with you.`;if(cd.textContent!==x)cd.textContent=x};frames.push(f)
}
function answer(me){
 const txt='Yes. I’m ready for 2027 with you.\n'+STOPS.filter(s=>S.notes[s.id]?.trim()).map(s=>`\n${s.q}\n${S.notes[s.id].trim()}\n`).join('')
 const ta=el('textarea',{className:'plain',value:txt,ariaLabel:'Your message'}),st=p('Read it over, change anything, then send it.','small')
 const send=btn('Share',async()=>{if(navigator.share){try{await navigator.share({text:ta.value});return}catch(e){if(e.name==='AbortError')return}}open('https://wa.me/?text='+encodeURIComponent(ta.value),'_blank','noopener')},'btn hotc')
 const copy=btn('Copy',async()=>{try{await navigator.clipboard.writeText(ta.value);st.textContent='Copied.'}catch{ta.select()}}),back=btn('Back',()=>finale(me),'link')
 show('tall',el('h2',{textContent:'Your answer'}),ta,st,row(send,copy,back))
}
async function card(me){
 const wrap=el('div',{className:'cards'},...STOPS.filter(s=>S.shots[s.id]).map(s=>el('img',{src:S.shots[s.id],alt:s.name+' at midnight'})))
 const save=btn('Save the picture',async()=>{save.disabled=true;const b=await keepsake(STOPS,S,gift);save.disabled=false;const f=new File([b],'eight-midnights.jpg',{type:'image/jpeg'});if(mobile&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}const a=el('a',{href:URL.createObjectURL(b),download:f.name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)})
 show('tall',el('h2',{textContent:'Eight midnights, one night'}),p('Your own frames from each place, with the notes you wrote.'),wrap,row(save,btn('Back',()=>finale(me),'link')),credits())
}
const credits=()=>{const c=p('','small');c.append('Photographs from Wikimedia Commons, relit for night. ',el('a',{href:'credits.html',target:'_blank',rel:'noopener',textContent:'Credits and licences'}));return c}

// ---------- frame loop
let G,W,last=0,slow=0,nfr=0
function frame(ts){
 requestAnimationFrame(frame);const dt=Math.min(.1,(ts-last)/1e3||.016);last=ts;tick(dt*(import.meta.env.DEV?window.__speed||1:1));for(const f of [...frames])f(dt)
 fin.uniforms.t.value=ts/1e3%100
 if(mode==='globe'){if(cur<0&&!P.drag&&!busy){G.time=Date.now();G.v.lo-=dt*1.6}G.update(dt,dpr);rp.scene=G.scene;rp.camera=G.cam;bloom.strength=.5;bloom.threshold=.75}
 else{if(W.par){W.par.x+=(P.x-W.par.x)*Math.min(1,dt*3);W.par.y+=(P.y-W.par.y)*Math.min(1,dt*3)}W.update(dt,dpr);W.pre(R);rp.scene=W.scene;rp.camera=W.cam;bloom.strength=lerp(.05,.3,W.u.night.value);bloom.threshold=lerp(1,.8,W.u.night.value)}
 comp.render()
 if(shotQ.length){const id=shotQ.pop(),c=el('canvas',{width:360,height:480}),w=cv.width,h=cv.height,q=Math.min(w/3,h/4),pt=W.uv(STOPS.find(s=>s.id===id).fx,.5),x=clamp(pt.x/innerWidth*w-q*1.5,0,w-q*3);c.getContext('2d').drawImage(cv,x,h-q*4<0?0:(w<h?h*.12:0),q*3,q*4,0,0,360,480);S.shots[id]=c.toDataURL('image/jpeg',.8);store.set()}
 // step the resolution down once if this device can't keep up
 if(nfr++>90&&document.visibilityState==='visible'){slow=slow*.97+dt*.03;if(slow>.034&&dpr>1){dpr=Math.max(1,dpr*.78);nfr=0;slow=0;size()}}
}

// ---------- start
async function boot(){
 size();gift=await loadGift();if(gift.to)$('#hello').textContent='For '+gift.to
 const tl=new THREE.TextureLoader;let n=0;const b=$('#start'),step=()=>{b.textContent=`Loading the world, ${Math.round(++n/6*100)}%`}
 const stars=await loadStars();step();G=new Globe(tl,stars);W=new Wonder(tl,stars,mobile);await G.load(step);await document.fonts.ready
 const now=Date.now();G.v=innerWidth<innerHeight?{la:22,lo:95,alt:3.1,tilt:0,sx:0,sy:.17}:{la:20,lo:92,alt:2.3,tilt:0,sx:-.2,sy:0};G.time=now
 requestAnimationFrame(frame)
 const done=STOPS.filter(s=>midnight(s)<=now).length,next=STOPS.find(s=>midnight(s)>now)
 $('#live').textContent=done===8?'All eight already have their new year. We can still go and see each one arrive.':`The glowing side of the world already has it. ${done?`It has reached ${done} of our eight. `:''}Next is ${next.city}, in ${span(midnight(next)-now)}.`
 if(now<Date.UTC(2026,11,31,10))$('#live').textContent=`It reaches the first of our eight, ${next.city}, in ${span(midnight(next)-now)}. We’re going early.`
 $('#lead').textContent=now<+new Date(2027,0,1,6)?$('#lead').textContent:'2027 arrived one time zone at a time. Come and chase it west with me, across eight wonders of the world.'
 W.load(STOPS[0]);G.loadPatches(STOPS[0])
 const at=S.done.length&&!S.yes?STOPS.findIndex(s=>!S.done.includes(s.id)):0
 b.disabled=false;b.textContent=at>0?`Carry on to ${STOPS[at].city}`:'Start in China';document.body.classList.add('lit');panel=$('#intro')
 b.onclick=()=>{A.init();$('#top').hidden=false;if(typeof DeviceOrientationEvent!=='undefined')DeviceOrientationEvent.requestPermission?.().catch(()=>{});go(Math.max(0,at))}
 const m=$('#mute');m.onclick=()=>{const on=m.getAttribute('aria-pressed')!=='true';m.setAttribute('aria-pressed',on);m.ariaLabel=on?'Turn sound on':'Mute sound';A.setMuted(on)}
 if(import.meta.env.DEV)window.__={G,W,S,go,strike,ask,finale,fire,get mode(){return mode},STOPS,set:(k)=>{mode=k},fin,setClock,card,heartPoints,textPoints,fireShape}
}
boot().catch(e=>{console.error(e);$('#start').textContent='Couldn’t load. Tap to try again';$('#start').disabled=false;$('#start').onclick=()=>location.reload()})
