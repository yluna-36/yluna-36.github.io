import * as T from './three.js'
import { parts } from './parts.js'
function lightIndex(p) {
 const n=p.w, rows=(p.v-(p.wrap?0:2))/n;
 if (!n||!Number.isInteger(rows)||rows<10||n<12||p.v<960)return null
 const ss=p.v>200000?4:p.v>12000?3:2;
 const mat=[],s=p.rev?(a,b,c)=>mat.push(a,c,b):(a,b,c)=>mat.push(a,b,c)
 for(let i=0;i<(p.wrap?rows:rows-1);i+=ss){
  let j=p.wrap?(i+ss>=rows?0:i+ss):Math.min(rows-1,i+ss)
  for(let c=0;c<n;c+=ss){
   const d=c+ss>=n?0:c+ss;
   s(i*n+c,i*n+d,j*n+d);s(i*n+c,j*n+d,j*n+c);
   if(!p.wrap && i===0){s(d,c,n*rows);s((rows-1)*n+c,(rows-1)*n+d,n*rows+1)}
  }
 }
 return new T.BufferAttribute(p.v>=65535?new Uint32Array(mat):new Uint16Array(mat),1)
}
const snow=new T.MeshStandardMaterial({color:0xd1d8e6,roughness:.71,metalness:0,vertexColors:true})
const mats={}
function colorMaterial(k){
 if(!mats[k]){
 const [r,m]=({satin:[.55,.015],hair:[.5,.015],cloth:[.72,.0],gold:[.24,.54],gem:[.27,.16],skin:[.71,0],pearl:[.38,.08],leather:[.36,.03]})[k]||[.6,0]
 mats[k]=new T.MeshStandardMaterial({color:0xffffff,roughness:r,metalness:m,vertexColors:true})}
 return mats[k]
}
export function style(m,gray,fast,plain){
 const d=m.userData;
 m.visible=!(plain&&(d.g===4||d.g===5));
 const col=gray?d.gray:d.color;
 if(m.geometry.attributes.color!==col)m.geometry.setAttribute('color',col);
 m.material=gray?snow:d.paint;
 const index=fast?d.lo:d.hi;
 if(index!==m.geometry.index)m.geometry.setIndex(index);
}
const split=11613450, length=24522444
export async function getPair(progress){
 const r=await fetch(new URL('./edition-03-04.bin',import.meta.url))
 if(!r.ok||!r.body)throw Error('无法读取模型')
 const reader=r.body.getReader(), chunks=[]
 let count=0, previous=0
 for(;;){
  const {value,done}=await reader.read()
  if(done)break
  count+=value.byteLength
  if(count>length)throw Error('模型数据错误')
  chunks.push(value)
  const pct=Math.floor(100*count/length)
  if(pct!==previous){progress(pct);previous=pct}
 }
 if(count!==length)throw Error('模型数据不完整')
 return new Blob(chunks)
}
export async function loadData(tag,bin){
 const h=parts[tag]
 const file=tag==='prev'?bin.slice(0,split):bin.slice(split)
 const raw=new Uint8Array(await new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
 let at=0;
 function dig(len,n,b){
  const a=b===4?new Uint32Array(n*len):b===2?new Uint16Array(n*len):new Uint8Array(n*len)
  const span=len*n;
  for(let j=0;j<n;j++){
   let accum=0;
   if(b===4)for(let k=0;k<len;k++,at++){
    accum+=raw[at]|raw[at+span]<<8|raw[at+2*span]<<16|raw[at+3*span]<<24;a[k*n+j]=accum
   }
   else if(b===2)for(let k=0;k<len;k++,at++){accum+=raw[at]|raw[at+span]<<8;a[k*n+j]=accum}
   else for(let k=0;k<len;k++,at++){accum+=raw[at];a[k*n+j]=accum}
  }
  at+=span*(b-1);return a
 }
 const root=new T.Group();root.name=tag
 for (const p of h){
  let geo=new T.BufferGeometry(),v=p.v
  const vp=dig(v,3,2),np=new Int16Array(dig(v,3,2).buffer),cp=dig(v,3,1),ao=dig(v,1,1),ix=dig(p.f,3,4);
  const pos=new Float32Array(3*v),normal=new Int16Array(3*v),col=new Uint16Array(3*v),clay=new Uint8Array(3*v)
  for(let i=0;i<v;i++){
   const o=Math.pow(ao[i]/255,1.22)
   for(let j=0;j<3;j++){
    const k=i*3+j;pos[k]=p.lo[j]+p.span[j]*(vp[k]/65535)
    normal[k]=np[k]*2;col[k]=Math.round(cp[k]**2*65535/65025)
    clay[k]=Math.round(j===2?34+221*o:23+232*o)
   }
  }
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  const hi=new T.BufferAttribute(v>=65535?ix:new Uint16Array(ix),1)
  const d={hi,lo:lightIndex(p)||hi,paint:colorMaterial(p.m),color:new T.BufferAttribute(col,3,true),gray:new T.BufferAttribute(clay,3,true),g:p.g}
  const m=new T.Mesh(geo,snow);m.userData=d;style(m,true,false,false);geo.computeBoundingSphere();root.add(m);
 }
 if(at!==raw.length)throw Error('数据长度不符')
 return root
}
