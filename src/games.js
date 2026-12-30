import {$,el,clamp,lerp,wait,tween,out} from './util.js'
import * as A from './audio.js'
import {SKY,starVec} from './stars.js'
const hot=$('#hot')
// Each game gets {w: Wonder, say(text), body: element, frame(fn): run every frame, down/move/up handlers} and resolves when won.
const place=(b,p)=>{b.style.transform=`translate(${p.x}px,${p.y}px)`;b.style.display=p.on?'':'none'}
export const GAMES={
async wall({w,say,frame,dead}){
 const T=[[.205,.298],[.305,.343],[.589,.412],[.782,.275],[.42,.735]],S=[.035,.028,.026,.075,.11],N=[60,62,65,67,69]
 const lit=(i,k)=>{w.flame(i,T[i][0],T[i][1],S[i],k);w.extra=w.extra.filter(e=>e.id!==i);if(k>.1){const p=w.ray(T[i][0],T[i][1],.95);w.extra.push({id:i,p,r:-p.z*.2,c:[1,.5,.2],i:1.5*k})}}
 const bs=T.map((_,i)=>{const b=el('button',{className:'spot',ariaLabel:`Beacon ${i+1}`});hot.append(b);return b});frame(()=>bs.forEach((b,i)=>place(b,w.uv(...T[i]))))
 const blink=async i=>{A.bell(N[i]+12,0,.2,1.4);bs[i].classList.add('on');await tween(.5,k=>lit(i,k<.5?1:2-2*k),x=>x);bs[i].classList.remove('on');lit(i,0)}
 for(const len of[3,5]){const order=[0,1,2,3,4].sort(()=>Math.random()-.5).slice(0,len);let ok=false
  while(!ok){if(dead())return;bs.forEach(b=>b.disabled=true);say('Watch the ridge.');await wait(.6);for(const i of order){await blink(i);await wait(.12)}
   say(len===3?'Your turn. Same order.':'Again, all five this time.');bs.forEach(b=>b.disabled=false);ok=true
   for(const want of order){const got=await new Promise(r=>bs.forEach((b,i)=>b.onclick=()=>r(i)));if(dead())return
    if(got===want){A.bell(N[got]+12);tween(.4,k=>lit(got,k),out)}else{bs[got].classList.add('bad');A.bell(43,0,.12,.6);setTimeout(()=>bs[got].classList.remove('bad'),400);say('Not that one. The wind takes the flames, so watch again.');for(let i=0;i<5;i++)lit(i,0);await wait(1);ok=false;break}}}
  if(len===3){await wait(.7);for(let i=0;i<5;i++)lit(i,0)}}
 },
taj({w,say,body,down,move,up,frame}){return new Promise(res=>{
 let h=0,st=null,won=false;w.u.rip.value=1;const m=el('p',{className:'meter',textContent:'0%'});body.append(m)
 const btn=el('button',{className:'btn hold',textContent:'Hold still'});$('.row',body).prepend(btn)
 const go=e=>{st={x:e?.clientX??0,y:e?.clientY??0};if(e?.clientY){const p=w.pick(e.clientX,e.clientY);if(p.v>.58)w.u.wake.value.set(p.u,p.v,w.t,0)}},end=()=>{if(st&&!won){say('Almost. Press again and let it settle.')}st=null}
 down(go);move(e=>{if(st&&Math.hypot(e.clientX-st.x,e.clientY-st.y)>14){h*=.45;st={x:e.clientX,y:e.clientY};const p=w.pick(e.clientX,e.clientY);w.u.wake.value.set(p.u,Math.max(p.v,.6),w.t,0);say('You moved, and the river noticed. Stay with it.')}});up(end)
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);go(e)};btn.onpointerup=btn.onpointercancel=end;btn.onkeydown=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat)go()};btn.onkeyup=end
 frame(dt=>{if(won)return;h=clamp(h+(st?dt/6.5:-dt/5));w.u.rip.value=1-h*h*.985;m.textContent=Math.round(h*100)+'%';if(h>=1){won=true;navigator.vibrate?.(20);res()}})})},
petra({w,say,body,move,down,frame}){return new Promise(res=>{
 const L=[[.44,.735],[.555,.60],[.735,.42],[.345,.47],[.80,.80],[.62,.84],[.47,.36]],found=new Set,m=el('p',{className:'meter',textContent:'0 of 7'});body.append(m)
 let x=innerWidth*.5,y=innerHeight*.45,tx=x,ty=y;const cur={p:w.ray(.5,.5),r:3,c:[1,.56,.24],i:1.9};w.extra.push(cur);tween(1.4,k=>w.u.base.value=lerp(1,.05,k))
 const at=e=>{tx=e.clientX;ty=e.clientY};move(at);down(at);const N=[65,67,69,72,74,77,81]
 const bs=L.map((q,i)=>{const b=el('button',{className:'spot quiet',ariaLabel:'Unlit candle '+(i+1)});b.onfocus=()=>{if(b.matches(':focus-visible')){const p=w.uv(...q);tx=p.x;ty=p.y}};b.onpointermove=at;b.onpointerdown=at;hot.append(b);return b})
 frame(dt=>{x+=(tx-x)*Math.min(1,dt*8);y+=(ty-y)*Math.min(1,dt*8);const q=w.pick(x,y-10),u=clamp(q.u,.01,.99),v=clamp(q.v,.01,.99),p=w.ray(u,v,.86);cur.p.lerp(p,Math.min(1,dt*9));cur.r=-cur.p.z*.17;w.flame(15,u,v,.075)
  L.forEach((q,i)=>{const s=w.uv(...q);place(bs[i],s);if(!found.has(i)&&Math.hypot(s.x-x,s.y-y)<Math.max(34,innerWidth*.028)){found.add(i);A.bell(N[found.size-1]);const p=w.ray(...q,.93);w.flame(i,q[0],q[1],.07);const e={p,r:-p.z*.17,c:[1,.55,.22],i:0};w.extra.unshift(e);tween(.9,k=>e.i=1.5*k,out);m.textContent=found.size+' of 7';if(found.size===4)say('Over halfway. Check the corners.');if(found.size===7)setTimeout(res,700)}})
  if(!found.size&&w.t%9<dt*1.5){const p=w.ray(...L[0],.94);w.flame(0,...L[0],.03,.35);setTimeout(()=>!found.has(0)&&w.flame(0,...L[0],.03,0),500)}})})},
async giza({w,say,body,frame,down}){
 w.setHour(23.98);say('Turning south.');await tween(4,k=>{w.look={yaw:174,pitch:49,k,T:.36}});say('Tap the seven bright stars of Orion. His belt is three in a row.')
 const O=SKY.orion,names=['Betelgeuse','Bellatrix','Alnitak','Alnilam','Mintaka','Saiph','Rigel'],V=Object.fromEntries(names.map(n=>[n,starVec(O[n][0],O[n][1])])),E=[['Betelgeuse','Bellatrix'],['Betelgeuse','Alnitak'],['Bellatrix','Mintaka'],['Alnitak','Alnilam'],['Alnilam','Mintaka'],['Alnitak','Saiph'],['Mintaka','Rigel'],['Saiph','Rigel']]
 const m=el('p',{className:'meter',textContent:'0 of 7'});body.append(m);const got=new Set
 await new Promise(res=>{let miss=0;const hit=n=>{if(got.has(n))return;got.add(n);A.bell([65,67,69,72,74,77,81][got.size-1]);bs[n].classList.add('on');bs[n].classList.remove('quiet');w.setLines(E.filter(e=>got.has(e[0])&&got.has(e[1])).map(e=>[V[e[0]],V[e[1]]]));m.textContent=got.size+' of 7';say({Betelgeuse:'Betelgeuse, the red shoulder.',Bellatrix:'Bellatrix, the other shoulder.',Alnitak:'Alnitak, in the belt.',Alnilam:'Alnilam, the middle of the belt.',Mintaka:'Mintaka, in the belt.',Saiph:'Saiph, one knee.',Rigel:'Rigel, the brightest of them.'}[n]);if(got.size===7)setTimeout(res,1500)}
  const bs=Object.fromEntries(names.map(n=>{const b=el('button',{className:'spot quiet',ariaLabel:'Star'});b.tabIndex=0;b.onclick=e=>{if(e.detail===0)hit(n)};b.style.pointerEvents='none';hot.append(b);return[n,b]}))
  down(e=>{let best=null,d=44;for(const n of names)if(!got.has(n)){const s=w.starScreen(V[n]),q=Math.hypot(s.x-e.clientX,s.y-e.clientY);if(q<d){d=q;best=n}}if(best)hit(best);else if(++miss>=3){miss=0;say('Close. I’ve circled one for you.');const n=names.find(n=>!got.has(n));bs[n].classList.remove('quiet')}})
  frame(()=>names.forEach(n=>place(bs[n],w.starScreen(V[n]))))})
 say('');await tween(3,k=>{w.look.k=1-k})
 },
colosseum({w,say,body}){return new Promise(res=>{
 const want='MMXXVII',sl=el('div',{className:'slots',ariaLabel:'Numeral so far'});for(const _ of want)sl.append(el('b'));const box=el('div',{className:'tiles'});body.append(sl,box);let i=0
 const chars=[...'MMXXVIILCD'].sort(()=>Math.random()-.5);tween(1,k=>w.u.base.value=lerp(1,.34,k))
 for(const c of chars){const b=el('button',{className:'tile',textContent:c,ariaLabel:'Letter '+c});b.onclick=()=>{if(c===want[i]){sl.children[i].textContent=c;sl.children[i].className='in';b.disabled=true;i++;A.bell([65,67,69,72,74,77,81][i-1]);const b0=w.u.base.value;tween(.6,k=>w.u.base.value=lerp(b0,.34+i/7*.8,k));if(i===7)setTimeout(res,900)}
   else{A.bell(43,0,.12,.6);b.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:220});say({L:'L is fifty. We don’t need fifty of anything.',C:'C is a hundred. Too many.',D:'D is five hundred. Far too many.',M:'M is a thousand. Two of those, at the front.',X:'X is ten. It comes after the thousands.',V:'V is five. The tens go first.',I:'I is one. Leave the ones for last.'}[c])}};box.append(b)}
 say('M is a thousand, X is ten, V is five, I is one. Spell 2027.')})},
rio({w,say,body,frame}){return new Promise(res=>{
 const C=[.632,.335],m=el('p',{className:'meter',textContent:'2.0 m'});body.append(m);const bar=el('div',{className:'span'}),a=el('button',{className:'grip',textContent:'‹',ariaLabel:'Left hand'}),b=el('button',{className:'grip',textContent:'›',ariaLabel:'Right hand'});hot.append(bar,a,b)
 let half=null,done=false,drag=false;const unit=()=>Math.abs(w.uv(.688,C[1]).x-w.uv(.575,C[1]).x)/28*(innerWidth<700?1.9:1.9)
 // handles sit wider than the statue on screen so thumbs don't cover him; the read-out is to scale
 const check=()=>{const v=half*2/unit();if(done)return;if(Math.abs(v-28)<=1){done=true;m.textContent='28 m';a.style.cursor=b.style.cursor='default';A.bell(77);setTimeout(res,900)}else say(v<28?'Wider. He’s got more reach than that.':'Easy. That’s wider than he is.')}
 for(const g of[a,b]){g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);drag=true};g.onpointermove=e=>{if(!drag||done)return;half=clamp(Math.abs(e.clientX-w.uv(...C).x),unit(),innerWidth)};g.onpointerup=g.onpointercancel=()=>{drag=false;check()};g.onkeydown=e=>{const k={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(k&&!done){half=Math.max(unit(),half+k*unit()*.5);if(Math.abs(half*2/unit()-28)<=.6)check()}}}
 frame(()=>{const c=w.uv(...C),u=unit();half??=u*6.5;const y=c.y+6;place(a,{x:c.x-half,y,on:1});place(b,{x:c.x+half,y,on:1});bar.style.width=half*2+'px';bar.style.transform=`translate(${c.x-half}px,${y}px)`;if(!done)m.textContent=(half*2/u).toFixed(1)+' m'})})},
machu({w,say,body,down,move,frame}){return new Promise(res=>{
 w.fogReset();const m=el('p',{className:'meter',textContent:'0% clear'});body.append(m);let last=null,won=false,q=0
 const wipe=e=>{if(won)return;const x=e.clientX,y=e.clientY;if(last){const n=Math.ceil(Math.hypot(x-last.x,y-last.y)/16)||1;for(let i=1;i<=n;i++)w.fogErase(lerp(last.x,x,i/n),lerp(last.y,y,i/n))}else w.fogErase(x,y);last={x,y}}
 down(e=>{last=null;wipe(e)});move(e=>{if(e.pointerType==='mouse'||e.pressure>0||e.buttons)wipe(e)})
 const btn=el('button',{className:'link',textContent:'Blow it away'});btn.onclick=()=>{for(let i=0;i<14;i++)w.fogErase(Math.random()*innerWidth,Math.random()*innerHeight*.8,22)};$('.row',body).prepend(btn)
 frame(dt=>{if(won||(q+=dt)<.25)return;q=0;const c=clamp(w.fogCleared()/.72);m.textContent=Math.round(c*100)+'% clear';if(c>.45&&c<.6)say('There’s the city.');if(c>=1){won=true;tween(1.8,k=>w.fog.material.uniforms.o.value=1-k).then(()=>{w.fog.visible=false;res()})}})})},
chichen({w,say,body,frame}){return new Promise(res=>{
 const NOTE={1:'Day one. Good morning, you.',45:'Valentine’s Day. Obviously.',79:'The equinox. The late sun sends a serpent of light down the north staircase.',172:'The longest day of the year. More of it for us.',214:'A total solar eclipse over Egypt, more than six minutes of night in the middle of the day.',220:'An ordinary Sunday. My favourite kind.',300:'Late October. You’re still here, and so am I.',365:'Day 365. Look how far up you are.'}
 let n=0,on=false,won=false,beat=0,shown=0;const m=el('p',{className:'meter',textContent:'1 January'}),c=el('p',{textContent:'Step 0 of 365'});body.append(m,c)
 const btn=el('button',{className:'btn hold hotc',textContent:'Hold to climb'});$('.row',body).prepend(btn)
 const set=v=>e=>{e?.preventDefault?.();if(v&&e?.pointerId!=null)btn.setPointerCapture(e.pointerId);on=v};btn.onpointerdown=set(true);btn.onpointerup=btn.onpointercancel=set(false);btn.onkeydown=e=>{if(e.key===' '||e.key==='Enter')on=true};btn.onkeyup=()=>on=false;btn.oncontextmenu=e=>e.preventDefault()
 const L={p:w.ray(.5,.88,.9),r:4,c:[1,.6,.28],i:2.1};w.extra.push(L);say('One flame, all the way up.')
 frame(dt=>{if(won)return;if(on){n=Math.min(365,n+dt*24);if((beat+=dt)>.34){beat=0;A.bell(53+[0,2,4,7,9,12,14,16,19,21,24][Math.min(10,n/34|0)]+12,0,.07,.7)}}
  const d=Math.max(1,Math.floor(n));const k=n/365,v=lerp(.885,.505,k**.9);w.flame(0,.5,v,lerp(.12,.06,k));L.p.copy(w.ray(.5,v,.93));L.r=-L.p.z*lerp(.13,.09,k)
  m.textContent=new Date(Date.UTC(2027,0,d)).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});c.textContent=`Step ${Math.floor(n)} of 365`
  for(const q in NOTE)if(d>=+q&&+q>shown){shown=+q;say(NOTE[q])}
  if(n>=365){won=true;btn.disabled=true;setTimeout(res,1700)}})})}
}
