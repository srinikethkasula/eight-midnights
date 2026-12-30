// Photo files are uploaded to GitHub, so look there when this host has no copy of its own.
const bin=async n=>{for(const b of['gift/',import.meta.env.VITE_GIFTS])if(b){const r=await fetch(b+n+'.bin').catch(()=>0);if(r&&r.ok&&!/html/.test(r.headers.get('content-type')))return new Uint8Array(await r.arrayBuffer())}throw new Error('gift not found')}
// A "gift" is the personal part: names, notes and photos.
// Text travels inside the link after #, which browsers never send to the server.
// Photos live in an encrypted file under gift/, and the key also stays after the #.
const b64={enc:u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
 dec:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}
const pipe=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer())
export async function encodeText(g){return b64.enc(await pipe(new TextEncoder().encode(JSON.stringify(g)),new CompressionStream('deflate-raw')))}
export async function encrypt(g){
 const raw=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt'])
 const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(g))))
 const f=new Uint8Array(12+c.length);f.set(iv);f.set(c,12);return{file:f,key:b64.enc(raw)}
}
export async function load(){
 const h=location.hash.slice(1);let g={}
 try{
  if(h.startsWith('g='))g=JSON.parse(new TextDecoder().decode(await pipe(b64.dec(h.slice(2)),new DecompressionStream('deflate-raw'))))
  else if(h.startsWith('p=')){const[name,key]=h.slice(2).split('.');if(/^[\w-]+$/.test(name)){const f=await bin(name),k=await crypto.subtle.importKey('raw',b64.dec(key),'AES-GCM',false,['decrypt']);g=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:f.slice(0,12)},k,f.slice(12))))}}
 }catch(e){console.warn('Could not open the personal part of this link',e)}
 const s=(x,n)=>typeof x==='string'?x.slice(0,n):''
 const o={to:s(g.to,30),from:s(g.from,30),letter:s(g.letter,900),stops:{}}
 for(const k in g.stops||{}){const x=g.stops[k]||{};o.stops[k]={note:s(x.note,400),photo:/^data:image\/(webp|jpeg|png);base64,/.test(x.photo||'')?x.photo:''}}
 return o
}
