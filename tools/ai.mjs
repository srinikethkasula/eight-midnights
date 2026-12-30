import {pipeline,RawImage} from '@huggingface/transformers'
import sharp from 'sharp'
import fs from 'fs'
const only=process.argv[2]
const K=['wall','taj','petra','giza','colosseum','rio','machu','chichen'].filter(k=>fs.existsSync(`raw/photo/${k}.jpg`))
if(only==='depth'){
 const p=await pipeline('depth-estimation','onnx-community/depth-anything-v2-small',{dtype:'fp32'})
 p.processor.image_processor? p.processor.image_processor.size={width:924,height:924}: p.processor.size={width:924,height:924}
 for(const k of K){const b=await sharp(`raw/photo/${k}.jpg`).resize(1400).png().toBuffer();const r=await p(await RawImage.fromBlob(new Blob([b])));
  const t=r.predicted_depth;const d=t.data;let a=1e9,z=-1e9;for(const v of d){a=Math.min(a,v);z=Math.max(z,v)}
  const u=new Uint16Array(d.length);for(let i=0;i<d.length;i++)u[i]=(d[i]-a)/(z-a)*65535;const [h,w]=t.dims.slice(-2)
  await sharp(u,{raw:{width:w,height:h,channels:1}}).toColourspace('grey16').png().toFile(`raw/photo/${k}_d.png`);console.log(k,w,h)}
}else{
 const p=await pipeline('image-segmentation','Xenova/segformer-b2-finetuned-ade-512-512',{dtype:'fp32'})
 for(const k of K){const b=await sharp(`raw/photo/${k}.jpg`).resize(1400).png().toBuffer();const r=await p(await RawImage.fromBlob(new Blob([b])));
  console.log(k,r.map(x=>x.label).join(', '));const s=r.find(x=>x.label==='sky');if(s)await s.mask.save(`raw/photo/${k}_s.png`)}
}
