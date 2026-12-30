import '@fontsource/gloock';import '@fontsource-variable/albert-sans'
import {STOPS} from './stops.js';import {encodeText,encrypt} from './gift.js';import {el,$} from './util.js'
const f=$('#f'),pics={},KEY='eightMidnightsDraft';let d={};try{d=JSON.parse(localStorage[KEY]||'{}')}catch{}
const field=(id,label,max,area,ph='')=>{const i=el(area?'textarea':'input',{id,maxLength:max,placeholder:ph,value:d[id]||''});i.oninput=()=>{d[id]=i.value;try{localStorage[KEY]=JSON.stringify(d)}catch{}};f.append(el('label',{htmlFor:id,textContent:label}),i)}
f.onsubmit=e=>e.preventDefault()
field('to','Her name',30);field('from','Your name',30);field('letter','What she reads after she says yes',900,true,'Then it’s settled. Whatever 2027 turns out to be, I’d like to find out next to you.')
for(const s of STOPS){f.append(el('h2',{textContent:s.name}));field('n_'+s.id,'A memory or a few words from you',400,true)
 const i=el('input',{type:'file',accept:'image/*',id:'p_'+s.id}),w=el('div',{className:'pic'});i.onchange=async()=>{w.replaceChildren();delete pics[s.id];if(!i.files[0])return;try{const b=await createImageBitmap(i.files[0]),k=Math.min(1,1000/Math.max(b.width,b.height)),c=el('canvas',{width:Math.round(b.width*k),height:Math.round(b.height*k)});c.getContext('2d').drawImage(b,0,0,c.width,c.height);pics[s.id]=c.toDataURL('image/jpeg',.82);w.append(el('img',{src:pics[s.id],alt:''}))}catch{w.textContent='That picture couldn’t be opened. Try a JPEG or PNG.'}}
 f.append(el('label',{htmlFor:i.id,textContent:'A photo'}),i,w)}
$('#go').onclick=async()=>{
 const v=id=>(d[id]||'').trim(),g={to:v('to'),from:v('from'),letter:v('letter'),stops:{}};for(const s of STOPS){const o={};if(v('n_'+s.id))o.note=v('n_'+s.id);if(pics[s.id])o.photo=pics[s.id];if(o.note||o.photo)g.stops[s.id]=o}
 const base=new URL('./',location.href).href.split('#')[0],o=$('#out');o.replaceChildren();o.hidden=false;let link
 if(Object.keys(pics).length){
  const{file,key}=await encrypt(g),name='g'+Date.now().toString(36);link=`${base}#p=${name}.${key}`;const a=el('a',{className:'b',href:URL.createObjectURL(new Blob([file])),download:name+'.bin',textContent:'1. Save the photo file'})
  const li=el('li');li.append('Open ',el('a',{href:import.meta.env.VITE_UPLOAD||'#',target:'_blank',rel:'noopener',textContent:'the upload page on GitHub'}),', drop that file in and press “Commit changes”.')
  o.append(el('p',{textContent:'Photos are locked in an encrypted file that only opens with your link.'}),a,el('ol',{start:2},li,el('li',{textContent:'Wait about two minutes, then open the link below to check it before you send it.'})))
 }else link=base+'#g='+await encodeText(g)
 const t=el('textarea',{value:link,readOnly:true,ariaLabel:'Your link'}),c=el('button',{type:'button',textContent:'Copy the link'});c.onclick=async()=>{try{await navigator.clipboard.writeText(link);c.textContent='Copied'}catch{t.select()}}
 o.append(el('label',{textContent:'Her link'}),t,c,el('a',{className:'b',href:link,target:'_blank',rel:'noopener',textContent:'See it as she will'}));o.scrollIntoView({behavior:'smooth',block:'nearest'})}
