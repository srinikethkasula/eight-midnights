export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2
export const out=t=>1-(1-t)**3
export const lin=t=>t
export const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const T=new Set
// Tweens run on the render clock so they pause with the tab.
export const tween=(sec,fn,e=ease)=>new Promise(r=>T.add({t:0,sec,fn,e,r}))
export const wait=s=>tween(s,()=>{},lin)
export function tick(dt){for(const a of [...T]){a.t+=dt;const k=clamp(a.t/a.sec);a.fn(a.e(k));if(k>=1){T.delete(a);a.r()}}}
export const $=(s,r=document)=>r.querySelector(s)
export const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(Boolean));return e}
