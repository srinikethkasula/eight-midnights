import sharp from 'sharp';import fs from 'fs'
await Promise.all([
 sharp('raw/earth/8k_earth_daymap.jpg').resize(4096,2048).webp({quality:80}).toFile('public/e/day.webp'),
 sharp('raw/earth/8k_earth_nightmap.jpg').resize(4096,2048).webp({quality:76}).toFile('public/e/night.webp'),
 sharp('raw/earth/8k_earth_clouds.jpg').greyscale().resize(3072,1536).webp({quality:70}).toFile('public/e/clouds.webp'),
 sharp('raw/earth/2k_moon.jpg').resize(1024,512).webp({quality:75}).toFile('public/e/moon.webp')])
const S={wall:[40.6767,117.2400],taj:[27.1751,78.0421],petra:[30.3222,35.4517],giza:[29.9765,31.1313],colosseum:[41.8902,12.4922],rio:[-22.9519,-43.2105],machu:[-13.1631,-72.5450],chichen:[20.6829,-88.5686]}
const sp=[24,6,1.5,.38,.1];const jobs=[]
for(const k in S)sp.forEach((s,i)=>jobs.push([k,i,s]))
let bad=0
async function run(){for(let j;j=jobs.shift();){const[k,i,s]=j,[la,lo]=S[k],f=`raw/sat/${k}${i}.jpg`;const dx=s/2/Math.cos(la*Math.PI/180)
 if(!fs.existsSync(f)){const u=`https://tiles.maps.eox.at/wms?service=wms&request=getmap&version=1.1.1&layers=s2cloudless&styles=&srs=EPSG:4326&bbox=${lo-dx},${la-s/2},${lo+dx},${la+s/2}&width=1024&height=1024&format=image/jpeg`
  const r=await fetch(u);const b=Buffer.from(await r.arrayBuffer());if(!r.ok||b.length<3000){bad++;console.log(k,i,r.status,b.toString().slice(0,200));continue}fs.writeFileSync(f,b)}
 await sharp(f).resize(i<1?640:800).webp({quality:72}).toFile(`public/s/${k}${i}.webp`)}}
await Promise.all([run(),run(),run()]);console.log('bad',bad)
