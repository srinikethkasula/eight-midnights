const pts=(draw,W=360,H=140,n=900)=>{const c=Object.assign(document.createElement('canvas'),{width:W,height:H}),x=c.getContext('2d',{willReadFrequently:true});draw(x);const d=x.getImageData(0,0,W,H).data,o=[];for(let j=0;j<H;j+=2)for(let i=0;i<W;i+=2)if(d[(j*W+i)*4+3]>120)o.push([i,j]);for(let i=o.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}return o.slice(0,n).map(([a,b])=>[(a-W/2)/(W/2),-(b-H/2)/(W/2)])}
export const textPoints=t=>pts(x=>{let s=130;x.textAlign='center';x.textBaseline='middle';do x.font=`${s-=4}px Gloock,serif`;while(x.measureText(t).width>340&&s>20);x.fillText(t,180,74)})
export const heartPoints=()=>Array.from({length:420},(_,i)=>{const a=i/420*6.2832,k=i%3?1:.8;return[16*Math.sin(a)**3/17*k,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)/17*k]})
export async function keepsake(STOPS,S,gift){
 await Promise.all(['64px Gloock','30px "Nothing You Could Do"','24px "Albert Sans Variable"'].map(f=>document.fonts.load(f)))
 const W=1080,H=1920,c=Object.assign(document.createElement('canvas'),{width:W,height:H}),x=c.getContext('2d');x.fillStyle='#f8eee3';x.fillRect(0,0,W,H);x.fillStyle='#1d1216';x.font='92px Gloock';x.fillText('Eight midnights',56,140)
 x.font='30px "Albert Sans Variable"';x.fillText([gift.to,gift.from].filter(Boolean).join(' and ')||'31 December 2026 to 1 January 2027',58,192)
 const w=476,h=318,wrap=(t,px,py,mw,lh,max)=>{let l='',n=0;for(const q of t.replace(/\s+/g,' ').split(' ')){if(x.measureText(l+q).width>mw&&l){if(++n>=max){x.fillText(l.trim()+'…',px,py);return}x.fillText(l,px,py);py+=lh;l=''}l+=q+' '}x.fillText(l,px,py)}
 for(let i=0;i<8;i++){const s=STOPS[i],px=56+(i%2)*(w+16),py=240+(i/2|0)*410;if(S.shots[s.id]){const m=new Image;m.src=S.shots[s.id];await m.decode();const r=Math.min(m.width/w,m.height/h);x.drawImage(m,(m.width-w*r)/2,Math.max(0,(m.height-h*r)*(innerWidth<innerHeight?.8:.4)),w*r,h*r,px,py,w,h)}else{x.fillStyle='#e4d3c2';x.fillRect(px,py,w,h)}
  x.fillStyle='#1d1216';x.font='30px Gloock';x.fillText(s.name,px,py+h+36);const n=S.notes[s.id]?.trim();let z=n?32:21;const f=()=>x.font=n?`${z}px "Nothing You Could Do"`:'21px "Albert Sans Variable"';f();while(n&&z>23&&x.measureText(n).width>w-6){z--;f()}wrap(n||'00:00, 1 January 2027',px,py+h+(n?72:66),w-6,24,1)}
 return new Promise(r=>c.toBlob(r,'image/jpeg',.9))
}
