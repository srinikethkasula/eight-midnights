import {Worker,isMainThread,workerData,parentPort} from 'worker_threads';import sharp from 'sharp'
const W=2048,H=1024,N=10
if(isMainThread){const buf=new SharedArrayBuffer(W*H),b=new Uint8Array(buf),t=Date.now();await Promise.all(Array.from({length:N},(_,i)=>new Promise((r,j)=>{const w=new Worker(new URL(import.meta.url),{workerData:{i,buf}});w.on('exit',r);w.on('error',j)})))
 await sharp(Buffer.from(b),{raw:{width:W,height:H,channels:1}}).png({compressionLevel:9}).toFile('public/e/tz.png');console.log((Date.now()-t)/1e3,'s');await sharp(Buffer.from(b),{raw:{width:W,height:H,channels:1}}).resize(1400).normalise().png().toFile('raw/tz.png')
}else{const {default:g}=await import('geo-tz/now').catch(async()=>({default:await import('geo-tz/now')}));const find=g.find||g.default.find,b=new Uint8Array(workerData.buf),c={},T=new Date('2027-01-01T00:00:00Z')
 const off=z=>c[z]??=(()=>{const s=new Intl.DateTimeFormat('en',{timeZone:z,timeZoneName:'longOffset'}).formatToParts(T).pop().value;const m=s.match(/([+-])(\d+):(\d+)/);return m?(m[1]=='-'?-1:1)*(+m[2]+m[3]/60):0})()
 for(let y=workerData.i;y<H;y+=N)for(let x=0;x<W;x++)b[y*W+x]=Math.round((off(find(90-(y+.5)*180/H,(x+.5)*360/W-180)[0])+12)*9)}
