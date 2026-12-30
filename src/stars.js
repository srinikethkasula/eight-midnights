import * as THREE from 'three'
import SKY from './sky.json'
export {SKY}
const D=Math.PI/180
const ci=c=>{const t=Math.min(1.8,Math.max(-.3,c));return t<.4?[.72+.4*(t+.3),.82+.24*(t+.3),1]:[1,.98-.24*(t-.4),.98-.5*(t-.4)]}
export async function loadStars(){
 const a=new Int16Array(await(await fetch('e/stars.bin')).arrayBuffer()),n=a.length/4,pos=new Float32Array(n*3),mag=new Float32Array(n),col=new Float32Array(n*3)
 for(let i=0;i<n;i++){const ra=(a[i*4]+32768)/65535*360*D,de=a[i*4+1]/32767*90*D;pos.set([Math.cos(de)*Math.sin(ra),Math.sin(de),Math.cos(de)*Math.cos(ra)],i*3);mag[i]=a[i*4+2]/1000;col.set(ci(a[i*4+3]/1000),i*3)}
 const mk=()=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('mag',new THREE.BufferAttribute(mag,1));g.setAttribute('col',new THREE.BufferAttribute(col,3));g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e4);return g}
 return{globe:mk(),dome:mk()}
}
/* Matrix taking the star frame above (y = celestial north, z = RA 0h) to a local camera frame
   whose -z axis points at compass bearing az and whose y axis is the zenith. lst in hours. */
export function skyMatrix(lst,lat,az){
 const f=(ra,de)=>{const H=(lst*15-ra)*D,d=de*D,p=lat*D,E=-Math.cos(d)*Math.sin(H),N=Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.cos(H)*Math.sin(p),U=Math.sin(d)*Math.sin(p)+Math.cos(d)*Math.cos(H)*Math.cos(p),a=az*D
  return new THREE.Vector3(E*Math.cos(a)-N*Math.sin(a),U,-(E*Math.sin(a)+N*Math.cos(a)))}
 return new THREE.Matrix4().makeBasis(f(90,0),f(0,90),f(0,0))
}
export const starVec=(raH,de)=>new THREE.Vector3(Math.cos(de*D)*Math.sin(raH*15*D),Math.sin(de*D),Math.cos(de*D)*Math.cos(raH*15*D))
