// All sound is synthesised here. The tune is "Auld Lang Syne" (traditional), one line per wonder.
let C,master,verb,muted=false,pad
export const LINES=[
 [[60,1],[65,1.5],[65,.5],[65,1],[69,1],[67,1.5],[65,.5],[67,1]],
 [[69,1],[65,1.5],[65,.5],[69,1],[72,1],[74,3]],
 [[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1]],
 [[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,3]],
 [[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1]],
 [[74,1],[72,1.5],[69,.5],[69,1],[72,1],[74,3]],
 [[74,1],[72,1.5],[69,.5],[69,1],[65,1],[67,1.5],[65,.5],[67,1]],
 [[69,1],[65,1.5],[62,.5],[62,1],[60,1],[65,4]]]
const ROOT=[[53,60,65],[53,58,65],[53,60,65],[50,57,65],[53,60,65],[58,62,65],[53,60,65],[53,57,65]]
const hz=m=>440*2**((m-69)/12)
export function init(){
 if(C){C.resume();return}
 try{C=new (window.AudioContext||window.webkitAudioContext)}catch{return}
 master=C.createGain();const lim=C.createDynamicsCompressor();master.connect(lim).connect(C.destination);master.gain.value=muted?0:.9
 verb=C.createConvolver();const n=C.sampleRate*3.2,b=C.createBuffer(2,n,C.sampleRate)
 for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3.2}
 verb.buffer=b;const w=C.createGain();w.gain.value=.32;verb.connect(w).connect(master);C.resume()
}
export const setMuted=m=>{muted=m;if(C)master.gain.setTargetAtTime(m?0:.9,C.currentTime,.08)}
export function bell(m,at=0,v=.2,len=2.4){
 if(!C)return;const t=C.currentTime+at,g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(1e-4,t+len)
 for(const[r,a]of[[1,1],[2,.32],[3.01,.16],[5.4,.07]]){const o=C.createOscillator(),h=C.createGain();o.frequency.value=hz(m)*r;h.gain.setValueAtTime(a,t);h.gain.exponentialRampToValueAtTime(1e-4,t+len/r**.7);o.connect(h).connect(g);o.start(t);o.stop(t+len)}
 g.connect(master);g.connect(verb)
}
const BEAT=.62
export function line(i,at=0){let t=at;for(const[m,b]of LINES[i]){bell(m+12,t,.17);t+=b*BEAT}chord(ROOT[i],at+BEAT,7*BEAT,.035);return t-at}
export function song(){let t=.2;for(let i=0;i<8;i++)t+=line(i,t);return t}
function chord(ns,at,len,v){if(!C)return;for(const m of ns){const t=C.currentTime+at,o=C.createOscillator(),f=C.createBiquadFilter(),g=C.createGain();o.type='triangle';o.frequency.value=hz(m);f.frequency.value=700;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+1);g.gain.linearRampToValueAtTime(0,t+len+1.4);o.connect(f).connect(g);g.connect(master);g.connect(verb);o.start(t);o.stop(t+len+1.5)}}
export function drone(m){
 if(!C)return;const t=C.currentTime;if(pad){const p=pad;p.g.gain.setTargetAtTime(0,t,1);p.o.forEach(o=>o.stop(t+6))}
 if(m==null){pad=null;return}
 const g=C.createGain(),f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=420;g.gain.value=0;g.gain.setTargetAtTime(.035,t,2.5)
 const o=[m,m+7,m+12,m+16].map((n,i)=>{const o=C.createOscillator();o.type=i%2?'triangle':'sawtooth';o.frequency.value=hz(n);o.detune.value=(i-1.5)*5;o.connect(f);o.start();return o});f.connect(g);g.connect(master);g.connect(verb);pad={g,o}
}
function noise(len){const n=C.sampleRate*len|0,b=C.createBuffer(1,n,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;const s=C.createBufferSource();s.buffer=b;return s}
export function boom(delay=0,v=1,crackle=false){
 if(!C)return;const t=C.currentTime+delay,s=noise(1.8),f=C.createBiquadFilter(),g=C.createGain();f.type='lowpass';f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(70,t+1.2)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.34*v,t+.012);g.gain.exponentialRampToValueAtTime(1e-4,t+1.7);s.connect(f).connect(g);g.connect(master);g.connect(verb);s.start(t)
 if(crackle)for(let i=0;i<26;i++){const u=t+.7+Math.random()*1.1,c=noise(.02),h=C.createBiquadFilter(),k=C.createGain();h.type='highpass';h.frequency.value=2800;k.gain.value=.05*v*Math.random();c.connect(h).connect(k);k.connect(master);k.connect(verb);c.start(u)}
}
export function whoosh(len=3,v=.1,up=true){
 if(!C)return;const t=C.currentTime,s=noise(len),f=C.createBiquadFilter(),g=C.createGain();f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(up?160:900,t);f.frequency.exponentialRampToValueAtTime(up?900:160,t+len)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+len*.5);g.gain.linearRampToValueAtTime(0,t+len);s.connect(f).connect(g);g.connect(master);s.start(t)
}
