export async function makeScene(mount,view,getModel){
'use strict';
const T=THREE,PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,pow,min,max,exp}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,u)=>a+(b-a)*u,sq=x=>x*x,S=(a,b,t)=>{let u=cl((t-a)/(b-a));return u*u*(3-2*u)},bump=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t)),bell=(t,c,w)=>exp(-sq((t-c)/w)),V=(...arg)=>new T.Vector3(...arg),C=x=>new T.Color(x);
let seed=4822;function rand(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const choose=a=>a[Math.floor(rand(0,a.length))],color=(a,b,c)=>'#'+C(a).lerp(C(b),c).getHexString();
const W=Math.min(1440,Math.max(672,8*Math.floor((mount.parentElement.clientWidth||840)*Math.min(2,devicePixelRatio)/8))),H=W*.75;
const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},out=canvas(W,H),stage=canvas(W,H),ctx=out.getContext('2d'),st=stage.getContext('2d'),D=W/1200;
out.setAttribute('aria-label','拖动调整机位，轻点暂停或继续');mount.replaceChildren(out);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,4/3,.15,95);
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
const hemi=new T.HemisphereLight(0xffe7f4,0xe7b9d3,1.54),sun=new T.DirectionalLight(0xffdfb0,2.27);
scene.add(hemi,sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,far:58,near:.5});sun.shadow.mapSize.set(W<960?1024:2048,W<960?1024:2048);sun.shadow.bias=-.00038;sun.shadow.normalBias=.018;sun.shadow.camera.updateProjectionMatrix();
const fog=scene.fog=new T.FogExp2(0x613859,.024);
const place=(o,p,x=0,y=0,z=0)=>{o.position.set(x,y,z);p.add(o);return o}, group=(p,...xyz)=>place(new T.Group(),p,...xyz);
const mats=new Map(), mat=(v)=>{if(v&&v.isMaterial)return v;if(!mats.has(v))mats.set(v,new T.MeshStandardMaterial({color:v,roughness:.84,metalness:.02}));return mats.get(v)},basic=(c)=>new T.MeshBasicMaterial({color:c}),metal=(color)=>new T.MeshStandardMaterial({color,metalness:.34,roughness:.38});
const brass=metal(0xf1ac45),rich=metal(0xbe6925),lightGold=metal(0xffdf8a),petrol=0x1c5456,navy=0x203843,deep=0x18323a,red=0xc73921,ivory=0xffedc4;
const object=(p,geo,m,x=0,y=0,z=0,sh=true)=>{let o=place(new T.Mesh(geo,mat(m)),p,x,y,z);o.castShadow=sh;o.receiveShadow=sh;return o};
const cube=new T.BoxGeometry(1,1,1),ballGeo=new T.SphereGeometry(1,18,12),pl=new T.PlaneGeometry(1,1),pipeGeo=new T.CylinderGeometry(1,1,1,20),discGeo=new T.CylinderGeometry(1,1,1,56);
function box(p,x,y,z,w,h,d,m,sh=true){let o=object(p,cube,m,x,y,z,sh);o.scale.set(w,h,d);return o}
function ball(p,x,y,z,w,h,d,m,sh=true){let o=object(p,ballGeo,m,x,y,z,sh);o.scale.set(w,h,d);return o}
function rod(p,x,y,z,rad,len,m,axis='y',high=false){let o=object(p,high?discGeo:pipeGeo,m,x,y,z);o.scale.set(rad,len,rad);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o}
function ring(p,x,y,z,r,t,m){return object(p,new T.TorusGeometry(r,t,10,54),m,x,y,z)}
function shape(pts){let s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s}
function ext(p,x,y,z,s,depth,m,b=.018){let geom=new T.ExtrudeGeometry(s,{depth,bevelEnabled:b>0,bevelSegments:3,bevelSize:b,bevelThickness:b,curveSegments:24});geom.translate(0,0,-depth/2);return object(p,geom,m,x,y,z)}
function roundRect(w,h,a){let s=new T.Shape(),x=w*.5,y=h*.5;a=min(x,y,a);s.moveTo(-x+a,-y);s.lineTo(x-a,-y);s.quadraticCurveTo(x,-y,x,-y+a);s.lineTo(x,y-a);s.quadraticCurveTo(x,y,x-a,y);s.lineTo(-x+a,y);s.quadraticCurveTo(-x,y,-x,y-a);s.lineTo(-x,-y+a);s.quadraticCurveTo(-x,-y,-x+a,-y);return s}
function rr(p,x,y,z,w,h,d,a,m,b=.018){return ext(p,x,y,z,roundRect(w-2*b,h-2*b,a),d-2*b,m,b)}
function strut(o,a,b){let dv=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),dv.clone().normalize());o.scale.y=dv.length()}
function beam(p,a,b,r,m){let o=rod(p,0,0,0,r,1,m);strut(o,V(...a),V(...b));return o}
function softTexture(rgb='255,244,163',a=1){let cv=canvas(128,128),c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);for(let [i,v] of [[0,1],[.18,.72],[.45,.25],[.8,.035],[1,0]])g.addColorStop(i,'rgba('+rgb+','+v*a+')');c.fillStyle=g;c.fillRect(0,0,128,128);let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex}
const soft=softTexture(),shade=softTexture('47,20,22',.93);
function shadow(p,x,y,z,w,d,op=.72){let m=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:op}),o=object(p,pl,m,x,y,z,false);o.scale.set(w,d,1);o.rotation.x=-PI/2;return o}
function glow(p,x,y,z,w,col,op){let o=place(new T.Sprite(new T.SpriteMaterial({map:soft,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:op})),p,x,y,z);o.scale.setScalar(w);return o}
function projected(node,x=0,y=0,z=0){const q=node.localToWorld(V(x,y,z)).project(cam);return [(q.x+1)*600,(1-q.y)*450]}
function cutStar(r,inner=.52){return shape(Array.from({length:10},(_,i)=>[sin(PI*i/5)*r*(i%2?inner:1),cos(PI*i/5)*r*(i%2?inner:1)]))}
const mod=(t,m)=>(t%m+m)%m,spin=(x,y,u)=>[x*cos(u)-y*sin(u),y*cos(u)+x*sin(u)];
function ramp(t,a,b,w){let u=cl(t-a,0,b-a),d=b-a;return (u<w?u*u/(2*w):u>d-w?d-w-(d-u)*(d-u)/(2*w):u-w/2)/(d-w)}
function hop(t,a,b){let u=cl((t-a)/(b-a));return 4*u*(1-u)}
function lathe(p,points,y,m,flat=.79,segments=44){let o=object(p,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),segments),m,0,y,0);o.scale.z=flat;return o}
function label(p,x,y,z,w,h,txt,bg,fg,fs=68){
 let k=canvas(Math.round(w/h*122),122),c=k.getContext('2d');c.fillStyle=bg;c.beginPath();c.roundRect(1,1,k.width-2,120,14);c.fill();
 c.font='800 '+fs+'px "PingFang SC","Heiti SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.fillText(txt,k.width/2,64,k.width-14);
 let m=new T.CanvasTexture(k);m.colorSpace=T.SRGBColorSpace;let a=object(p,pl,new T.MeshBasicMaterial({map:m,alphaTest:.31}),x,y,z,false);a.scale.set(w,h,1);return a
}
function tube(p,pts,rad,m){let path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return object(p,new T.TubeGeometry(path,36,rad,7,false),m)}
async function unpack(k){
 const buf=await getModel(k?'hina.glb':'ako.glb');
 const file=await new GLTFLoader().parseAsync(buf,'');
 const actor=file.scene;const mixer=new THREE.AnimationMixer(actor);let meshes=[],bones={},acts={};
 actor.traverse(o=>{if(o.isMesh){meshes.push(o);o.frustumCulled=false}bones[o.name]=o});
 for(const clip of file.animations)acts[clip.name]=mixer.clipAction(clip);
 return {k,file,actor,mixer,meshes,bones,acts}
}
function pose(d,name,t){
 let a=d.acts[name];d.mixer.stopAllAction();a.reset().play();a.time=t;d.mixer.update(0);d.actor.updateMatrixWorld(true)
}
function silhouette(o,tag,k) {
 let shell=o.clone(false);
 shell.name=o.name+'_ink';
 shell.castShadow=shell.receiveShadow=false;
 let m=shell.material=new T.MeshLambertMaterial({color:k?0x5c405e:0x3a4769,side:T.BackSide,depthWrite:false,transparent:true,opacity:.77});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec3 edgeN=normalize(transformedNormal);
    gl_Position.xy -= edgeN.xy * vec2(0.00132,0.00176)*gl_Position.w;
    gl_Position.z += .000076 * gl_Position.w;
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=diffuseColor.rgb;
    #include <opaque_fragment>
  `);
 };
 shell.renderOrder=-4; o.parent.add(shell)
}
// Stage coordinates are in miniature theatre units. All clips are evaluated
// at an absolute sample time, so both offline capture and scrubbing can seek.
function toonMaterial(m) {
 const detail=/Eye|Face|Halo|Mouth/.test(m.name), halo=/Halo/.test(m.name);
 if (halo) return new T.MeshBasicMaterial({map:m.map,color:0xffffff,side:T.DoubleSide,alphaTest:.12,fog:false});
 let a=new T.MeshLambertMaterial({map:m.map,side:m.side,alphaTest:m.alphaTest,flatShading:false});
 a.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
    vec3 L=normalize(vec3(-.53,.86,.47));
    float shade=dot(normal,L);
    float light=smoothstep(-.17,.03,shade);
    float topper=smoothstep(.5,.92,shade);
    float edge=pow(1.0-abs(dot(normal,normalize(vViewPosition))),3.2);
    vec3 tint=mix(vec3(.665,.674,.812),vec3(.985,.956,.975),light)+topper*vec3(.064,.053,.02);
    outgoingLight=diffuseColor.rgb * mix(vec3(1.),tint,${detail?'.29':'1.'});
    outgoingLight+=edge*vec3(.30,.21,.125)*${detail?'.08':'.6'}*smoothstep(-.32,.68,normal.y-.3*normal.x);
    outgoingLight=mix(outgoingLight,vec3(.089,.048,.136),${detail?'0.0':'.27'}*smoothstep(.90,1.0,edge));
    #include <opaque_fragment>
  `)
 };
 a.customProgramCacheKey=()=>detail?'ink-detail':'ink-toon';
 return a
}
// A miniature ballroom. Every dimension is in stage units.
const black=metal(0x191526),walnut=0x471f31,fig=0x65223e,violet=0x3f3150,gold=metal(0xebac58),glint=basic(0xffdc93),candle=basic(0xfff5cc),velvet=0x901b3b,glaze=0x315672,linen=0xffead0,stone=0xefe0c0;
const hall=group(scene),tableX=-10,lenses=[],keys=[],vapor=[],flags=[],watches=[],buds=[],dust=[],roses=[0xee5372,0xf98d81,0xe82555,0xffcaac];
let pno=group(hall,0,0,0),lid,table,light,laurel,masking,letter,loopTime=45;
pno.rotation.y=-.28;
const topRing=(p,x,y,z,r,d,m)=>{let o=ring(p,x,y,z,r,d,m);o.rotation.x=-PI/2;return o};
function paint(w,h,fn){let cv=canvas(w,h),c=cv.getContext('2d');fn(c,w,h);let m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m}
function decal(p,x,y,z,w,h,map,flat=false,lit=false){
 let m=lit?new T.MeshLambertMaterial({map,alphaTest:.15}):new T.MeshBasicMaterial({map,alphaTest:.15}),o=object(p,pl,m,x,y,z,false);o.scale.set(w,h,1);if(flat)o.rotation.x=-PI/2;o.receiveShadow=lit;return o
}
function radial(c,x,y,r,stops){let g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),a));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function star(c,x,y,w,h,fill){c.beginPath();c.moveTo(x,y-h);for(let [a,b,e,f] of [[.1,-.12,1,0],[.1,.12,0,1],[-.1,.12,-1,0],[-.1,-.12,0,-1]])c.quadraticCurveTo(x+a*w,y+b*h,x+e*w,y+f*h);c.fillStyle=fill;c.fill()}
function city(c,w,h,moon=true){
 const lg=c.createLinearGradient(0,0,0,h);['#1e1a45','#2f4381','#8470b2','#f3a89a'].forEach((v,i)=>lg.addColorStop(i/3,v));c.fillStyle=lg;c.fillRect(0,0,w,h);
 for(let i=0;i<170;i++)star(c,rand(0,w),rand(0,h*.77),rand(1,4),rand(2,7),'#fff9d6');
 if(moon){radial(c,312,336,215,['#ffefacac','#fabc8842','#ffcc8300']);c.fillStyle='#ffebc2';c.beginPath();c.arc(312,336,66,0,TAU);c.fill()}
 for(let i=0;i<8;i++){c.fillStyle='#efdaff14';c.beginPath();c.ellipse(rand(0,w),rand(240,680),rand(80,190),rand(4,12),-.07,0,TAU);c.fill()}
 for(let i=0;i<3;i++){
 for(let j=-10;j<w;){
 let a=rand(27,92),y=rand(495,660)+i*111,hh=rand(16,94);
 c.fillStyle=['#746298','#50467d','#332752'][i];c.beginPath();c.moveTo(j,h);c.lineTo(j,y);c.lineTo(j+a/2,y-hh);c.lineTo(j+a,y);c.lineTo(j+a,h);c.fill();if(hh>76)c.fillRect(j+a/2-1,y-hh-40,2,46);
 for(let sx=j+8;sx<j+a-7;sx+=14)for(let sy=y+10;sy<h;sy+=22){c.fillStyle=choose(['#ffc78d','#fff394','#8b799c','#f1b79b']);c.fillRect(sx,sy,5,11)}
 j+=a-1}}
 for(let j=0;j<75;j++)radial(c,rand(0,w),rand(610,1010),rand(10,32),['#ffbd7290','#ffbb6c00'])
}
function rug(c,w,h){
 let o=w/2;c.translate(o,o);c.beginPath();c.arc(0,0,o,0,TAU);c.clip();c.fillStyle='#76233d';c.fillRect(-o,-o,w,w);
 for(let i=0;i<120;i++){
 c.rotate(TAU/120); c.fillStyle=i%2?'#902745':'#842343';c.beginPath();c.moveTo(0,0);c.lineTo(-14,o);c.lineTo(14,o);c.fill();
 if(i%3===0){c.save();c.translate(0,435);c.rotate(PI/4);c.strokeStyle='#e3a767';c.lineWidth=3;c.strokeRect(-24,-24,48,48);c.restore();star(c,0,436,9,18,'#fec983');star(c,0,302,13,46,'#bc5c57')}
 else star(c,0,361,8,18,'#d98a69')
 }
 for(let [r,l] of [[506,9],[490,4],[393,6],[386,2],[330,1],[290,2],[238,5],[232,2],[108,3]]){c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle='#eaac69';c.lineWidth=l;c.stroke()}
}
function parquet(c,w,h){
 c.fillStyle='#57313d';c.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 c.save();c.translate(64+128*i,64+128*j);c.rotate((i+j)%2*PI/2);
 for(let k=0;k<4;k++){let x=k*32-63;c.fillStyle=choose(['#91493d','#824139','#9b5944','#8b4939','#b77456']);c.fillRect(x,-63,30,126);c.fillStyle='#ffdcba22';c.fillRect(x,-63,1,126);for(let t=0;t<14;t++){c.fillStyle='#48203b13';c.fillRect(x+rand(2,28),rand(-60,28),rand(.2,1.4),rand(4,40))}}
 c.restore()}
}
function wick(p,x,y,z,sz=1){
 let q=group(p,x,y,z);q.scale.setScalar(sz);rod(q,0,.02,0,.13,.054,gold);rod(q,0,.23,0,.064,.43,linen);ball(q,0,.533,0,.053,.13,.053,candle,false);
 const a=glow(q,0,.54,0,1.22,0xffaf4f,.72);lenses.push([a,rand(0,6)])
}
function lamp(p,x,y,z,sz){
 let q=group(p,x,y,z);q.scale.setScalar(sz);
 lathe(q,[[0,0],[.4,.01],[.4,.06],[.24,.1],[.17,.21],[.07,.45],[.052,1.33],[.17,1.47],[.09,1.56],[.05,1.8]],0,gold,1);
 wick(q,0,1.8,0);for(let s of [-1,1]){
 tube(q,[[0,1.45,0],[s*.22,1.22,0],[s*.46,1.31,0],[s*.49,1.52,0]],.036,gold);wick(q,s*.49,1.52,0);
 ball(q,s*.34,1.055,0,.056,.164,.055,glint)}
}
function blossom(p,x,y,z,s,b,rot=0){
 let g=group(p,x,y,z);g.rotation.x=rot;g.rotation.z=rand(-1,1);g.scale.setScalar(s);
 for(let i=0;i<5;i++){let a=i*TAU/5;ball(g,.51*sin(a),.51*cos(a),0,.66,.48,.42,b,false).rotation.z=-a}
 ball(g,0,0,.27,.52,.52,.4,b,false);ball(g,0,0,.66,.18,.18,.08,gold,false)
}
function vase(p,x,y,z,s){
 let q=group(p,x,y,z);q.scale.setScalar(s);lathe(q,[[0,0],[.37,.02],[.35,.08],[.2,.12],[.17,.3],[.33,.33],[.47,.6],[.51,.7],[.55,.745],[0,.764]],0,gold,1);
 for(let j=0;j<17;j++){
 let a=j*2.4,r=.64*sqrt(j/17),s=rand(.216,.31);blossom(q,r*cos(a),1.31-.92*r*r,r*sin(a),s,choose(roses),-1.4+sin(a)*1.22);
 ball(q,.72*cos(a),.89,.72*sin(a),.072,.174,.063,0x285453,false).rotation.z=cos(a)}
}
function tower(p,x,y,z){
 const q=group(p,x,y,z);rod(q,0,2.65,0,.222,5.3,0x5e3e48);
 for(let i=0;i<14;i++){let a=TAU*i/14;rod(q,.215*sin(a),2.74,.215*cos(a),.029,4.4,0x906554)}
 for(let t of [0,4.93]){box(q,0,t+.14,0,.78,.28,.78,walnut);for(let [a,b] of [[.27,.402],[.36,.29],[.55,.26]])rod(q,0,t+a,0,b,.073,gold)}
}
function curtain(p,x,z,side){
 let q=group(p,x,0,z),a=side;
 for(let i=0;i<8;i++){
 let f=i/7,w=(f-.5)*.79,yy=.16+.32*abs(f-.5),m=[0x78213b,0xa82d4c,0x9d1f40,0xbe3350][i%4];
 tube(q,[[w*1.4,yy,0],[w*.87,1.5,0],[w*.42,2.26,.05],[w*1.23-a*.15,3.65,0],[w*1.6-a*.55,6,0],[w*1.7-a*.6,7.55,0]],.153,m)
 }
 tube(q,[[-.28,2.4,.01],[0,2.23,.232],[.28,2.34,0]],.047,gold);ball(q,0,2.215,.25,.084,.09,.06,glint);rod(q,0,1.98,.25,.045,.32,gold);ball(q,0,1.77,.25,.094,.17,.09,gold)
}
function watch(x,z){
 let q=group(hall,x,3.28,z);
 box(q,0,.5,-.12,2.61,7.9,.48,walnut);for(let i of [-1,1]){box(q,i*1.12,0,.15,.043,6,.075,gold);box(q,i*.995,0,.15,.019,6,.055,gold)}
 rod(q,0,0,.26,1.02,.234,gold,'z',true);rod(q,0,0,.402,.935,.12,0x201e38,'z',true);ring(q,0,0,.48,.89,.024,glint);ring(q,0,0,.48,.672,.014,brass);
 for(let j=0;j<60;j++){let a=j*TAU/60;box(q,.795*sin(a),.795*cos(a),.486,.023,j%5?.036:.129,.027,j%5?brass:glint).rotation.z=-a}
 for(let i=0;i<3;i++){let g=group(scene,x,3.28,z+.531+i*.028);box(g,0,[.199,.293,.26][i],0,[.082,.045,.014][i],[.481,.786,1.108][i],.026,[gold,glint,0xf94857][i]);watches.push(g)}
 ball(q,0,0,.71,.076,.076,.076,gold);ext(q,0,1.252,.23,cutStar(.22),.06,gold);
}
function room(){
 let tex=paint(1024,1024,parquet);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(6,6);let ground=decal(hall,-4,-.019,-.2,39,39,tex,true,true);ground.rotation.z=PI/4;
 let carpet=paint(1024,1024,rug);
 for(let x of [0,tableX]){decal(hall,x,-.012,.15,8.35,8.35,carpet,true,true)}
 box(hall,-4,3.7,-5.72,36,11,.28,0x301933);
 let sky=paint(600,1024,city),sky2=paint(600,1024,(c,w,h)=>city(c,w,h,false));
 for(let x of [-20,-15,-10,-5,0,5,10]){
 let q=group(hall,x,0,-5.35);
 decal(q,0,3.33,.025,4.14,5.7,x%10===0?sky:sky2);
 box(q,0,.36,.17,5,.72,.44,walnut);box(q,0,.78,.34,5.1,.09,.53,gold);
 for(let i of [-1,1]){
 box(q,i*2.08,2.77,.16,.115,5.2,.29,gold);box(q,i*.84,2.7,.09,.05,4.65,.08,0x342746);
 tower(q,i*2.33,0,.27);curtain(q,i*2.13,.71,i)
 }
 for(let y of [1.8,3.56])box(q,0,y,.14,4.2,.043,.13,0x664058);
 for(let a=-2;a<=2;a++)beam(q,[0,3.58,.115],[2.04*sin(a*.58),3.58+2.04*cos(a*.58),.115],.026,0x543858);
 for(let r of [2.086,1.94,.58])tube(q,Array.from({length:25},(_,j)=>[r*cos(j*PI/24),3.58+r*sin(j*PI/24),.14]),r===2.086?.081:.032,gold);
 for(let i=0;i<19;i++){let y=5.21+.82*sq((i-9)/9);ball(q,0.242*(i-9),y,.59,.058,.058,.058,candle,false);if(i%2===0)glow(q,.242*(i-9),y,.59,.7,0xffbd62,.68)}
 }
 watch(-5,-4.1);for(let x of [-17.5,-12.5,-7.5,-2.5,2.5,7.5]){lamp(hall,x,-.01,-3.35,1.39);for(let j of [-1,1])vase(hall,x+j*.64,.01,-3.5,.87)}
 for(let x of [-14,-6.83,4.9]){tower(hall,x,0,2.32);curtain(hall,x,2.18,x<0?-1:1);vase(hall,x,0,2.81,1.28)}
 for(let j=0;j<128;j++){let g=group(hall,rand(-14,5),.003,rand(-3.25,3.25));g.rotation.y=rand(0,6);ball(g,0,0,0,.039,.01,rand(.052,.105),choose(roses),false).rotation.z=.1}
}
function keyboard(){
 const q=pno,n=36,sl=.085;
 // Ebony case and a single bent rim. The hinge lies along the far side.
 let s=new T.Shape();s.moveTo(.867,1.71);s.lineTo(3.43,1.71);s.bezierCurveTo(4.87,1.7,4.72,-.33,3.4,-.414);s.bezierCurveTo(2.51,-.46,2.22,-.85,2.15,-1.24);s.quadraticCurveTo(2.06,-1.71,1.53,-1.71);s.lineTo(.867,-1.71);s.closePath();
 function panel(p,y,d,m){let a=ext(p,0,y,0,s,d,m,.019);a.rotation.x=-PI/2;return a}
 panel(q,1.267,.503,black);panel(q,1,.026,gold);panel(q,1.534,.017,brass);
 let hinge=group(q,0,1.58,-1.71);hinge.rotation.x=-.361;
 let lid=group(hinge,0,0,1.71);panel(lid,.038,.072,black);panel(lid,-.017,.009,gold);
 beam(q,[1.77,1.53,1.41],[2.676,2.383,.58],.033,gold);
 for(let i=0;i<24;i++)beam(q,[1.35,1.576,1.24-i*.112],[i<11?1.83:3.875,1.576,.69-i*.089],.008,rich)
 box(q,.59,.94,0,.782,.141,3.445,black);box(q,.201,.949,0,.016,.022,3.394,gold);
 box(q,.852,1.305,0,.046,.04,3.37,gold);box(q,.841,1.16,0,.036,.04,3.104,0xdf1a3f);
 for(let i=0;i<n;i++){
 let z=(i-(n-1)/2)*sl;box(q,.556,1.041,z,.591,.071,sl-.005,ivory);
 if([0,1,3,4,5].includes(i%7)&&i<n-1)box(q,.704,1.1,z+.0425,.306,.072,.043,0x20182c)
 }
 for(let z of [-1.637,1.637]){box(q,.538,1.083,z,.661,.223,.192,black);box(q,.539,1.196,z,.663,.014,.195,brass)}
 for(let [x,z] of [[.656,1.542],[.656,-1.542],[3.792,-.67]]){
 let g=group(q,x,0,z);lathe(g,[[.098,.086],[.085,.21],[.115,.323],[.132,.76],[.2,.85],[.2,.99]],0,black,1,12);rod(g,0,.179,0,.106,.128,gold);ball(g,0,.083,0,.085,.081,.088,rich);rod(g,0,.792,0,.163,.03,gold)}
 for(let z of [-.235,.235])rod(q,.676,.57,z,.029,.723,brass);
 box(q,.67,.189,0,.287,.139,.704,black);for(let z of [-.179,0,.179])ball(q,.45,.196,z,.204,.042,.064,gold)
 for(let x of [-.49,.023])for(let z of [-.507,.507]){box(q,x,.321,z,.1,.63,.1,black);rod(q,x,.06,z,.081,.1,gold)}
 box(q,-.242,.589,0,.821,.113,1.388,black);box(q,-.242,.661,0,.829,.054,1.397,gold);
 rr(q,-.242,.728,0,.817,1.395,.141,.094,fig,.05).rotation.x=PI/2;shadow(q,0,.004,0,2.26,2.6);shadow(q,1.8,.01,0,5.3,5.4,.58);
 const music=group(q,1.176,1.718,0);music.rotation.z=-.25;box(music,0,0,0,.075,.641,1.52,black);box(music,-.046,-.25,0,.086,.061,1.52,gold);
 for(let l of [-1,1]){
 let page=group(music,-.06,.022,l*.331);page.rotation.y=-l*.095;
 box(page,0,0,0,.032,.567,.669,linen);
 for(let i of [-1,1])box(page,-.021,i*.225,0,.012,.012,.566,gold);
 ext(page,-.028,0,0,cutStar(.109),.003,brass,0).rotation.y=-PI/2;
 for(let i of [-1,1])box(page,-.021,0,i*.205,.012,.009,.141,rich)}
 lamp(q,1.329,1.574,-1.198,.555);
}
function seat(x,ang){
 let q=group(hall,x,.011,-.45);q.rotation.y=ang;
 for(let i of [-1,1])for(let j of [-1,1]){
 let a=i*.372,b=j*.366;beam(q,[a*1.3,.015,b*1.26],[a,.61,b],.046,walnut);ball(q,a*1.27,.061,b*1.26,.07,.06,.069,gold)}
 box(q,0,.573,0,.924,.11,.811,gold);
 rr(q,0,.68,0,.958,.859,.165,.122,velvet,.046).rotation.x=-PI/2;
 for(let x of [-.39,.39])rod(q,x,.904,-.411,.04,.68,gold);
 ball(q,0,1.18,-.476,.564,.615,.084,brass);
 ball(q,0,1.18,-.406,.521,.575,.08,velvet);
 for(let i of [-1,0,1])ball(q,.234*i,1.775-.091*abs(i),-.462,.062,.087,.058,gold)
 shadow(q,0,.009,.07,2.36,1.55)
}
function service(){
 const p=table=group(hall,tableX,0,.015);
 for(let a of [-1,1])seat(tableX+a*1.358,-a*.958);
 lathe(p,[[0,0],[.643,.016],[.635,.069],[.32,.151],[.195,.262],[.127,.64],[.311,.79],[.94,.95]],0,gold,1);
 rod(p,0,1,0,1.062,.121,walnut,'y',true);
 lathe(p,[[1.121,.6],[1.12,.67],[1.105,.893],[1.083,1.032],[1.055,1.066],[0,1.07]],0,linen,1,64);
 for(let j of [0,1])topRing(p,0,.627+j*.044,0,1.119,j?.009:.021,gold);
 for(let j=0;j<27;j++){let a=j/27*TAU;let q=group(p,0,.812,0);q.rotation.y=a;ext(q,0,0,1.108,shape([[0,.071],[.038,0],[0,-.072],[-.038,0]]),.006,brass,.003)}
 shadow(p,0,.012,0,3.82,3.85);
 for(let side of [-1,1]){
 const q=group(p,.702*side,1.073,-.116);
 rod(q,0,.013,0,.227,.021,linen);topRing(q,0,.031,0,.201,.009,brass);
 lathe(q,[[.056,.026],[.06,.054],[.121,.084],[.144,.203],[.13,.2],[.119,.109],[.054,.072]],0,stone,1,24);
 topRing(q,0,.201,0,.139,.009,gold);ring(q,.151*side,.129,0,.057,.017,gold);
 rod(q,0,.168,0,.125,.015,0x9d482a);
 for(let i=0;i<3;i++)vapor.push([q,rand()]);
 let plate=group(p,side*.526,1.08,.518);rod(plate,0,.006,0,.267,.019,linen);topRing(plate,0,.018,0,.239,.01,brass);
 rod(plate,0,.104,0,.157,.16,side===1?0x713044:0xf8a05d);
 rod(plate,0,.12,0,.161,.032,linen);rod(plate,0,.206,0,.167,.062,linen);ball(plate,0,.281,0,.063,.075,.07,0xde1646);
 for(let i=0;i<9;i++)ball(plate,.122*cos(.698*i),.237,.122*sin(.698*i),.042,.043,.042,0xffead4);
 let fork=group(p,side*.222,1.104,.578);fork.rotation.y=side*.231;rod(fork,0,0,0,.012,.354,gold,'z');ball(fork,0,0,-.161,.039,.012,.057,gold)
 }
 vase(p,0,1.08,-.533,.448);
 let card=letter=group(scene,tableX,1.085,.262);card.rotation.order='YXZ';card.rotation.x=-.203;
 box(card,0,.15,0,.529,.3,.036,0x66223b);box(card,0,.15,.02,.487,.26,.012,brass);

 let ticket=paint(536,284,(ctx,w,h)=>{
 ctx.fillStyle='#521f39';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffe4b3';ctx.textAlign='center';ctx.font='normal 114px Georgia,serif';ctx.fillText('A K O',268,155);
 ctx.font='600 36px Georgia,serif';ctx.fillText('R O W    I',268,236);
 for(let x of [67,469])star(ctx,x,217,20,25,'#e5a555');
 ctx.fillStyle='#edb373';ctx.fillRect(58,38,410,4)
 });decal(card,0,.152,.033,.471,.251,ticket);
 box(card,0,.149,-.022,.487,.257,.012,brass);box(card,0,.149,-.031,.472,.243,.012,fig);
 ext(card,0,.149,-.043,cutStar(.076),.01,gold,.002);
 for(let j of [-1,1]){box(card,.14*j,.151,-.043,.085,.007,.004,gold);box(card,.134*j,.151,-.043,.034,.034,.005,gold).rotation.z=.785}
 for(let x of [-1.55,1.55]){vase(p,x,0,-2.31,1.062);lamp(p,x*1.68,0,-1.77,1.34)}
}
function batch(root){
 root.updateMatrixWorld(true);const sets=new Map;
 root.traverse(o=>{if(!o.isMesh||o.material.transparent)return;let id=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow].join('/');if(!sets.has(id))sets.set(id,[]);sets.get(id).push(o)});
 for(let group of sets.values()){
 if(group.length<3)continue;
 const n=group[0],inst=new T.InstancedMesh(n.geometry,n.material,group.length);inst.castShadow=n.castShadow;inst.receiveShadow=n.receiveShadow;
 group.forEach((ch,i)=>{inst.setMatrixAt(i,ch.matrixWorld);ch.removeFromParent()});scene.add(inst)
 }
 root.traverse(g=>{g.matrixAutoUpdate=false})
}
function environment(){
 room();keyboard();service();batch(hall);
 scene.background=C(0x39223c);
 const rim=place(new T.DirectionalLight(0x809fff,1.3),scene,2,5,-7);
 for(let i=0;i<145;i++)dust.push([rand(-15,5),rand(0,6),rand(-4,2.8),rand(0,7),rand(1,5)]);
}

let Hina,Ako;
function performer(d){
 let {k,actor,meshes,acts,bones}=d;
 let base=group(scene),g=group(base);g.add(actor);actor.scale.setScalar(k?2.766:3.04);
 for(let o of meshes){let m=o.material;
 if(/Weapon|SkillProp/i.test(m.name)){o.visible=false;continue}
 if(/_Hair$|_Body$|_Face$/.test(m.name))silhouette(o,m.name,k);
 o.material=toonMaterial(m);o.castShadow=!/Halo|Eye|Mouth|Alpha|Frill/i.test(m.name);
 if(/Alpha|Frill/i.test(m.name))Object.assign(o.material,{transparent:true,depthWrite:false,alphaTest:.018,side:T.DoubleSide});
 }
 for(let a of Object.values(acts)){a.play();a.paused=true;a.weight=0}
 let contact=shadow(scene,0,.012,0,1.98,.861,.9);return Object.assign(d,{base,g,contact})
}
function apply(d,poses,x,y,z,yaw,sit=false){
 let {base,g,actor,k,acts,contact,bones}=d;
 for(let a of Object.values(acts))a.weight=0;
 for(let [n,t,w=1] of poses){let a=acts[n];a.time=mod(t,a.getClip().duration);a.weight=w}
 d.mixer.update(0);base.position.set(x,y,z);base.rotation.y=yaw;
 g.position.set(0,0,0);contact.position.set(x,.014,z);contact.visible=!sit;
 base.updateMatrixWorld(true)
}
// Apply a rotation in world space without baking it into the GLB animation.
let clean=[];
const Q=()=>new T.Quaternion(),vec=(n)=>n.getWorldPosition(V()),Y=V(0,1,0);
function correct(b,rot){
 clean.push([b,b.quaternion.clone()]);
 let pa=b.parent.getWorldQuaternion(Q());
 b.quaternion.premultiply(pa.clone().invert().multiply(rot).multiply(pa));b.updateMatrixWorld(true)
}
function aim(b,end,target){
 let v=vec(end).sub(vec(b)).normalize();correct(b,Q().setFromUnitVectors(v,target.clone().normalize()))
}
function sit(d,t){
 for(let j of [-1,1]){
 let s='Bip001_'+(j===1?'L':'R')+'_',a=d.bones[s+'Thigh'],b=d.bones[s+'Calf'],f=d.bones[s+'Foot'],f0=f.getWorldQuaternion(Q());
 let offset=sin(3.52*t+.6*j+(d.k?0:2))*.053,dr=x=>x.applyAxisAngle(Y,d.base.rotation.y);
 aim(a,b,dr(V(-.074*j,-.187,.98)));aim(b,f,dr(V(.033*j,-.99,offset+.067)));
 correct(f,f0.multiply(f.getWorldQuaternion(Q()).invert()))
 }
}
function glance(d,yaw,tilt,nod=0){
 let q=Q().setFromEuler(new T.Euler(nod,yaw,tilt,'YXZ'));correct(d.bones.Bip001_Head,q)
}
function blend(n,t,m,u,f){return [[n,t,1-f],[m,u,f]]}
const idle='Cafe_Idle',walk='Cafe_Walk',react='Cafe_Reaction',radio='Victory_End';
function play(t){
 for(let [b,q] of clean)b.quaternion.copy(q);clean.length=0;
 if(t<14.8){
 let u=ramp(t,4.12,7.61,.35),dial=S(10.44,11.23,t),weight=bump(3.92,4.22,7.32,7.74,t);
 let a=blend(idle,t+2.43,walk,3.41*u+.47,weight);
 if(t>10.38)a=blend(idle,t+2.43,radio,t-10.44,dial);
 apply(Ako,a,mix(-6.39,-2.027,u),.017,mix(-1.15,-.29,u),1.38-.54*S(7.23,7.79,t)-.78*dial);
 glance(Ako,.085-.235*dial,-.099*bell(t,8.58,.38),.065*bell(t,7.92,.37)-.031);
 apply(Hina,[['Exs_Cutin',min(11.86,t*.961+.07)]],1.833*cos(.28),.02,1.833*sin(.28),-.28,true);
 glance(Hina,-.172*S(9.3,10.39,t),0,0)
 }else if(t<27.84){
 let u=ramp(t,23.71,27.93,.35),a=4.94*u,wa=S(23.65,24.13,t),wh=S(23.5,24.31,t);
 let action=blend(idle,t-13.2,react,(t-17.8)*1.42,bump(17.85,18.38,21.9,23.59,t));
 if(t>23.63)action=blend(idle,t-13.2,walk,a/1.318+.36,wa);
 apply(Ako,action,-2.42-a,.019,.402+u*.65,mix(.96,-1.412,wa));
 glance(Ako,.035-.09*wa,.068*bell(t,16.81,.58),.082*bell(t,19.5,.34));
 let dh=blend(idle,t-14.3,react,t-20.44,bump(20.49,21.02,23,23.6,t));
 if(t>=23.6)dh=blend(idle,t-14.3,walk,a/1.328+.86,wh);
 apply(Hina,dh,-.587-a,.013,1.55+u*.41,mix(-.911,-1.31,wh));
 glance(Hina,.088,-.08*bell(t,16.2,.91),.106*bell(t,16.9,.39)-.035*bell(t,21.89,.72))
 }else{
 // Front-row place card
 let h=blend(idle,t-26.48,react,(min(t,39.97)-32.54)*.874+.215*max(0,t-39.97),bump(32.56,33.33,40.93,42.25,t));
 let a=blend(idle,t-27.85,radio,t-31.18,bump(31.21,31.85,33.89,34.58,t));
 if(t>35.9)a=blend(idle,t-27.85,react,(min(t,40.19)-35.91)*.973+.22*max(0,t-40.19),bump(35.91,36.5,44.35,45,t));
 apply(Hina,h,tableX+1.358,-.099,-.45,-.937,true);
 apply(Ako,a,tableX-1.358,-.201,-.45,.958-.236*bump(31.22,31.86,33.92,34.57,t),true);
 sit(Ako,t);sit(Hina,t);
 glance(Hina,-.101+.12*bell(t,35.4,.81)+.22*S(40.56,41.8,t),-.094*bell(t,35.74,.8),.100*bell(t,41.86,.49)+.157*bell(t,34.92,.47)+.119*bell(t,28.7,.69));
 glance(Ako,.055+.289*bell(t,38.41,.7),.1*bell(t,36.59,.41),-.118*bell(t,36.83,.59)+.15*bell(t,40.31,.31)+.18*bell(t,42.35,.37))
 }
 let turning=S(35.91,37.18,t);letter.rotation.y=PI*(1-turning)-.075;letter.position.x=tableX+.071*(1-turning);letter.position.z=.262+.046*sin(PI*turning);
 for(let i=0;i<3;i++)watches[i].rotation.z=-(i===0?6.915*PI/6:i===1?55*PI/30+t*PI/1800:Math.floor(t)*PI/30);
 for(let [a,j] of lenses)a.material.opacity=.656+.091*sin(j+t*4.27)+.053*sin(j*1.6+t*7)
}

let focusD=6,blurScale=1;
function look(x,y,z,a,b,c,deg=34,bs=1){
 let v=view,focus=V(a,b,c),dist=V(x,y,z).sub(focus),sp=new T.Spherical().setFromVector3(dist);sp.theta+=v.yaw;sp.phi=cl(sp.phi-v.pitch,.62,1.705);sp.radius*=v.zoom;
 cam.position.copy(focus).add(dist.setFromSpherical(sp));cam.fov=deg;cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();focusD=sp.radius;blurScale=bs;
 sun.target.position.set(a,0,0);sun.position.set(a-4.5,8,4.4)
}
function shot(t){
 let u;
 if(t<4.15){
 u=S(-.6,5.25,t);look(1.05-u*1.86,2.29+2.005*u,3.23+3.77*u,.102+.476*u,1.75-.26*u,.096,35,.93)
 }else if(t<7.32){
 u=ramp(t,4.12,7.61,.35);let x=Ako.base.position.x;look(x+2.06,2.333-u*.27,4.83-.75*u,x+.317,1.71+.32*u,Ako.base.position.z,34,1.27)
 }else if(t<11.53){
 u=S(6.65,12.3,t);look(.02-1.483*u,3.542-.821*u,8.31-1.862*u,-.44-u*.455,1.58+.151*u,-.06,33,.85)
 }else if(t<14.8){
 u=S(11.44,15.53,t);look(-2.48+.951*u,2.421-.14*u,3.553-.344*u,-2.083,2.12,-.2,35,1.42)
 }else if(t<17.88){
 u=S(14.28,18.61,t);look(-2.96+u*1.44,2.614-.214*u,5.589-.587*u,-.632,2.037,1.447,32,1.38)
 }else if(t<21.38){
 u=S(18,21.47,t);look(-.393-.85*u,2.455,4.445+.186*u,-2.227,2.035,.463,34,1.12)
 }else if(t<24.12){
 u=S(21.01,24.91,t);look(-2.317+1.3*u,3.421+.204*u,7.789,-1.417,1.58,.774,34,.82)
 }else if(t<27.84){
 let x=Hina.base.position.x;u=S(23.35,28.52,t);look(x-5.28+3.67*u,1.49+u*1.44,7.82+.7*u,x-1.118,1.487,1.219,33,.72)
 }else if(t<31.33){
 u=S(27.29,32.02,t);look(-8.05-u*1.964,3.76-u*.9,7.111-u*.79,-10,1.437,-.255,33,.83)
 }else if(t<34.56){
 u=S(30.69,35.63,t);look(-9.399-u*.91,2.235-.06*u,3.675-.56*u,-11.26,1.902,-.378,34,1.5)
 }else if(t<37.07){
 u=S(34.24,37.55,t);look(-10.714+u*.65,2.235+.22*u,3.34-.47*u,-8.832,1.907,-.35,33,1.41)
 }else if(t<38.08){
 u=S(36.88,38.68,t);look(-9.766-.33*u,1.72-.182*u,2.011-.125*u,-10,1.316,.26,27,1.17)
 }else if(t<39.96){
 u=S(37.49,40.17,t);look(-9.476-.846*u,2.293,3.48+.36*u,-11.32,1.886,-.34,33,1.33)
 }else{
 u=S(38.92,45.35,t);look(-10.99+u*2.391,2.33+1.79*u,5.41+2.74*u,-10,1.45,-.184,34,.88)
 }
}

// Lens pass, using actual eye-space distances for background and foreground.
const rt=new T.WebGLRenderTarget(W,H,{depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType),samples:r.capabilities.isWebGL2?4:0});
const ortho=new T.OrthographicCamera(-1,1,1,-1,0,2),pass=new T.Scene(),lens=new T.ShaderMaterial({
 uniforms:{sceneTex:{value:rt.texture},depthTex:{value:rt.depthTexture},focal:{value:4},iris:{value:1}},
 vertexShader:`varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D sceneTex,depthTex;uniform float focal,iris; varying vec2 coord;
 float dist(vec2 uv){return 14.25/(95.-94.85*texture2D(depthTex,uv).r);}
 void main(){
 vec2 p=coord-.5;float z=dist(coord);float coc=clamp((abs(z-focal)-focal*.15)/max(1.15,focal*.54),0.,1.);
 vec3 rgb=texture2D(sceneTex,coord).rgb;
 if(coc>.04){
 vec2 span=vec2(.006,.008)*coc*iris;
 vec3 sum=rgb;float weight=1.;
 vec2 v=vec2(0.,1.);
 for(int i=0;i<22;i++){
 v=mat2(-.73737,.67549,-.67549,-.73737)*v;
 vec2 uv=coord+span*v*sqrt((float(i)+.3)/22.);
 vec3 s=texture2D(sceneTex,uv).rgb;
 float w=(1.+1.75*max(0.,s.r-.48))*smoothstep(-1.,-.018,-abs(dist(uv)-z)*.48);
 sum+=s*w;weight+=w;
 }
 rgb=sum/weight;}
 float dim=smoothstep(.16,1.,(z-focal)/max(1.,focal*.6));rgb=mix(rgb,rgb*vec3(.57,.59,.72)+vec3(.012,.006,.017),dim);
 rgb*=1.055-.47*dot(p,p);rgb=rgb*vec3(1.022,.99,1.031)+vec3(.0035,.0013,.006);
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`
});const quad=object(pass,new T.PlaneGeometry(2,2),lens,0,0,0,false);
function photograph(){
 lens.uniforms.focal.value=focusD;lens.uniforms.iris.value=blurScale;
 r.setRenderTarget(rt);r.render(scene,cam);r.setRenderTarget(null);r.render(pass,ortho);
}
const lines=[
 [5.05,7.97,'亚子','委员长，离开场只剩五分……'],
 [11.67,14.53,'亚子','这里是亚子。请再给她一点时间。'],
 [15.08,17.71,'日奈','亚子，你一直站在那儿听吗？'],
 [18.04,21.21,'亚子','我、我只是来确认时间的！'],
 [21.52,24.11,'日奈','那……还有时间陪我喝杯茶吧？'],
 [28.1,31.26,'日奈','第一排，能再留一个位子吗？'],
 [31.44,34.41,'亚子','老师的座位，早就安排好了！'],
 [34.74,37.94,'日奈','嗯。另一个，是留给你的。'],
 [38.21,39.84,'亚子','……给我？'],
 [40.15,43.32,'日奈','这次，坐着听吧。']
];
const sans='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',serif='"Songti SC","STSong","Noto Serif CJK SC",serif';
function typ(text,x,y,style,color){st.font=style;st.fillStyle=color;st.textAlign='center';st.textBaseline='middle';st.fillText(text,x,y)}
function rule(x,y,x2,y2,c,w=1.5){st.beginPath();st.moveTo(x,y);st.lineTo(x2,y2);st.lineWidth=w;st.strokeStyle=c;st.stroke()}
function gem(x,y,w,fill,outline){st.save();st.translate(x,y);st.rotate(PI/4);st.fillStyle=fill;st.fillRect(-w/2,-w/2,w,w);if(outline){st.lineWidth=1.5;st.strokeStyle=outline;st.strokeRect(-w/2,-w/2,w,w)}st.restore()}
function labelLine(t){
 for(let [a,b,name,words] of lines){
 if(t<a||t>=b)continue;
 let h=name==='日奈',alpha=bump(a,a+.16,b-.17,b,t),col=h?'#e9c7fe':'#bfe6ff',w=words.length*38+244;
 st.save();st.globalAlpha=alpha;st.translate(600,796+14*(1-alpha));st.shadowColor='#250e31a6';st.shadowBlur=18*D;st.shadowOffsetY=6*D;
 let grad=st.createLinearGradient(0,-42,0,42);grad.addColorStop(0,h?'#38203df5':'#192b44f5');grad.addColorStop(1,'#211426f2');
 st.beginPath();st.moveTo(-w/2,-42);st.lineTo(w/2,-42);st.lineTo(w/2+24,0);st.lineTo(w/2,42);st.lineTo(-w/2,42);st.lineTo(-w/2-24,0);st.closePath();st.fillStyle=grad;st.fill();st.shadowColor='transparent';st.lineWidth=1.8;st.strokeStyle='#f7cc82';st.stroke();
 for(let i of [-1,1]){gem(i*(w/2+18),0,14,'#4b2336','#ffe0a7');star(st,i*(w/2+18),0,5,8,'#fff3cd');rule(-w/2+1,36*i,w/2-1,36*i,'#ffc57169',1)}
 typ(name,-w/2+65,1,'700 33px '+sans,col);gem(-w/2+130,0,7,'#ffce8e');for(let i of [-1,1])rule(-w/2+130,10*i,-w/2+130,23*i,'#ffce8e',1);
 typ(words,73,1,'600 37px '+sans,'#fff6e3');st.restore()
 }
}
function ornaments(t){
 // Light motes are fixed in the room, so they move with the interactive camera.
 for(let [x,y,z,j,s] of dust){
 let v=V(x+sin(j+t*.61)*.14,mod(y+t*.13,6),z).project(cam);if(abs(v.x)>1||abs(v.y)>1||v.z>1)continue;
 let px=(v.x+1)*600,py=(1-v.y)*450,f=.5+.5*sin(j+t*2.06);
 st.globalAlpha=(.1+.51*f)*(.32+.68*S(-.29,-1,z));if(s>4.35)star(st,px,py,s,1.7*s,'#ffe7a2');else{st.fillStyle='#fff0ae';st.beginPath();st.arc(px,py,s*.61,0,TAU);st.fill()}
 }
 st.globalAlpha=1;
 if(t>=27.84)for(let [g,h] of vapor){
 let f=mod(h+t*.724,1);st.beginPath();for(let i=0;i<12;i++){let y=f*.31+.018*i,[x2,y2]=projected(g,.048*sin(y*16+t*2.51+h*6),.218+y,0);if(i===0)st.moveTo(x2,y2);else st.lineTo(x2,y2)}
 st.strokeStyle='rgba(255,249,221,'+(.25*sin(f*PI))+')';st.lineWidth=1.9;st.stroke()
 }
 if(t>37.08&&t<38.05){
 let a=bell(t,37.43,.22);for(let [x,y,k] of [[.207,.284,1],[-.245,.064,.7],[-.15,.301,.56]]){
 let [px,py]=projected(letter,x,y,.04);st.globalAlpha=a;star(st,px,py,22*a*k,39*a*k,'#ffffdf');radial(st,px,py,51*a*k,['#ffda84a5','#ffda8400'])}st.globalAlpha=1}
 const beat=bell(t,10.88,.38)+bell(t,19.9,.25)+bell(t,38.62,.33);
 if(beat>.05){let isH=t<15,[x,y]=projected((isH?Hina:Ako).bones.Bip001_Head),k=cl(5.25/focusD,.7,1.41);
 x-=k*(isH?124:164);y-=106*k;st.globalAlpha=beat;
 for(let j=0;j<3;j++){
 let u=-.57+j*.49;let sx=x-cos(u)*23*k,sy=y+sin(u)*23*k;
 st.lineCap='round';for(let [n,c] of [[12,'#70344f'],[7,'#ffe9a0']])rule(sx,sy,sx-cos(u)*(j===1?42:23)*beat*k,sy+sin(u)*(j===1?42:23)*beat*k,c,n*k)}
 st.globalAlpha=1}
}
function flourish(t){
 let u=bump(.55,1.22,3.58,4.11,t);
 if(u>.001){
 st.save();st.globalAlpha=u;let bg=st.createLinearGradient(0,500,0,900);bg.addColorStop(0,'#24122700');bg.addColorStop(.83,'#240f27cb');bg.addColorStop(1,'#200d23e9');st.fillStyle=bg;st.fillRect(0,500,1200,400);
 st.translate(600,731+(1-u)*24);st.shadowColor='#17091d';st.shadowBlur=8;
 typ('宴会前五分钟',0,0,'bold 78px '+serif,'#fff4d9');
 typ('Ｇ Ｅ Ｈ Ｅ Ｎ Ｎ Ａ     ·     １ ８ ： ５ ５',0,76,'500 20px Georgia,serif','#fbdca6');
 for(let j of [-1,1]){
 star(st,j*296,0,12,27,'#ffe6aa');rule(j*318,0,j*456,0,'#ffdb9d',1.5);gem(j*468,0,8,'#ffda94')}
 st.restore()}
 // A short, iris-shaped transition masks the change from walking to sitting.
 for(let [a,d] of [[14.8,.323],[27.84,.46]]){
 let f=1-S(0,d,abs(t-a));if(f<=0)continue;
 st.save();st.translate(600,450);let x=1220*(1-f);
 st.beginPath();st.rect(-620,-472,1240,944);st.moveTo(0,-x);st.lineTo(x,0);st.lineTo(0,x);st.lineTo(-x,0);st.closePath();st.fillStyle='#33182c';st.fill('evenodd');st.strokeStyle='#ffc983';st.lineWidth=4;st.stroke();
 if(x<55)star(st,0,0,25,44,'#ffdb9a');st.restore()
 }
}
function ending(t){
 let u=S(43.38,44.39,t);if(!u)return;st.save();st.globalAlpha=u;st.fillStyle='#22132bf6';st.fillRect(0,0,1200,900);
 st.translate(600,450);star(st,0,-116,15,34,'#ffdc9f');
 for(let i of [-1,1]){rule(i*36,-116,i*139,-116,'#f2cf91');gem(i*155,-116,8,'#f3d89f')}
 typ('宴会前五分钟',0,-14,'bold 72px '+serif,'#fff0d3');typ('空崎日奈     ×     天雨亚子',0,71,'500 31px '+sans,'#ffdfa8');typ('蔚蓝档案    ·    同人短片',0,155,'500 22px '+sans,'#d6b7c1');st.restore()
}
const draw=t=>{
 play(t);shot(t);photograph();
 st.save();st.scale(D,D);st.drawImage(r.domElement,0,0,1200,900);ornaments(t);flourish(t);if(view.sub)labelLine(t);ending(t);st.restore();
 ctx.drawImage(stage,0,0)
}
const [h,a]=await Promise.all([unpack(true),unpack(false)]);
 environment();Hina=performer(h);Ako=performer(a);
r.domElement.addEventListener('webglcontextlost',()=>mount.dispatchEvent(new Event('lost')));
return {draw,canvas:out,snapshot:()=>new Promise(resolve=>r.domElement.toBlob(resolve,'image/png'))};
}
