export async function makeScene(mount,view,getModel){
'use strict';
const T=THREE,PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,pow,min,max,exp}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,u)=>a+(b-a)*u,sq=x=>x*x,S=(a,b,t)=>{let u=cl((t-a)/(b-a));return u*u*(3-2*u)},bump=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t)),bell=(t,c,w)=>exp(-sq((t-c)/w)),V=(...arg)=>new T.Vector3(...arg),C=x=>new T.Color(x);
let seed=68168;function rand(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const choose=a=>a[Math.floor(rand(0,a.length))],color=(a,b,c)=>'#'+C(a).lerp(C(b),c).getHexString();
const W=Math.min(1440,Math.max(672,8*Math.floor((mount.parentElement.clientWidth||840)*Math.min(2,devicePixelRatio)/8))),H=W*.75;
const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},out=canvas(W,H),stage=canvas(W,H),ctx=out.getContext('2d'),st=stage.getContext('2d'),D=W/1200;
out.setAttribute('aria-label','拖动调整机位，轻点暂停或继续');mount.replaceChildren(out);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,4/3,.15,95);
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
const hemi=new T.HemisphereLight(0xf3f1ff,0xf4ced0,1.54),sun=new T.DirectionalLight(0xffdfb0,2.27);
scene.add(hemi,sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,far:58,near:.5});sun.shadow.mapSize.set(W<960?1024:2048,W<960?1024:2048);sun.shadow.bias=-.00038;sun.shadow.normalBias=.018;sun.shadow.camera.updateProjectionMatrix();
const fog=scene.fog=new T.FogExp2(0x343754,.028);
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
 const buf=await getModel(['aru','mutsuki','kayoko','haruka'][k]+'.glb');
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
const black=metal(0x191526),walnut=0x471f31,fig=0x65223e,violet=0x3f3150,gold=metal(0xebac58),glint=basic(0xffdc93),candle=basic(0xfff5cc),velvet=0x901b3b,glaze=0x315672,linen=0xffead0,stone=0xefe0c0;
const topRing=(p,x,y,z,r,d,m)=>{let o=ring(p,x,y,z,r,d,m);o.rotation.x=-PI/2;return o};
function paint(w,h,fn){let cv=canvas(w,h),c=cv.getContext('2d');fn(c,w,h);let m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m}
function decal(p,x,y,z,w,h,map,flat=false,lit=false){
 let m=lit?new T.MeshLambertMaterial({map,alphaTest:.15}):new T.MeshBasicMaterial({map,alphaTest:.15}),o=object(p,pl,m,x,y,z,false);o.scale.set(w,h,1);if(flat)o.rotation.x=-PI/2;o.receiveShadow=lit;return o
}
function radial(c,x,y,r,stops){let g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),a));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function star(c,x,y,w,h,fill){c.beginPath();c.moveTo(x,y-h);for(let [a,b,e,f] of [[.1,-.12,1,0],[.1,.12,0,1],[-.1,.12,-1,0],[-.1,-.12,0,-1]])c.quadraticCurveTo(x+a*w,y+b*h,x+e*w,y+f*h);c.fillStyle=fill;c.fill()}
function parquet(c,w,h){
 c.fillStyle='#57313d';c.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 c.save();c.translate(64+128*i,64+128*j);c.rotate((i+j)%2*PI/2);
 for(let k=0;k<4;k++){let x=k*32-63;c.fillStyle=choose(['#91493d','#824139','#9b5944','#8b4939','#b77456']);c.fillRect(x,-63,30,126);c.fillStyle='#ffdcba22';c.fillRect(x,-63,1,126);for(let t=0;t<14;t++){c.fillStyle='#48203b13';c.fillRect(x+rand(2,28),rand(-60,28),rand(.2,1.4),rand(4,40))}}
 c.restore()}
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
function batch(root){
 root.updateMatrixWorld(true);const sets=new Map;
 root.traverse(o=>{if(!o.isMesh||o.material.transparent)return;let id=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow].join('/');if(!sets.has(id))sets.set(id,[]);sets.get(id).push(o)});
 for(let group of sets.values()){
 if(group.length<3)continue;
 const n=group[0],inst=new T.InstancedMesh(n.geometry,n.material,group.length);inst.castShadow=n.castShadow;inst.receiveShadow=n.receiveShadow;
 group.forEach((ch,i)=>{inst.setMatrixAt(i,ch.matrixWorld);ch.removeFromParent()});root.add(inst)
 }
 root.traverse(g=>{g.matrixAutoUpdate=false})
}
// New Year's Eve. Four miniature sets use the same camera and cast.
const avenue=group(scene),court=group(scene),pathway=group(scene),valley=group(scene),chest=group(scene),chestBase=group(chest),slip=group(scene);
let A,M,K,Ha,bellRope,lid,hitch,clue,discSun,skyDay,daylight,gaze,seeded;
const vermilion=0xc7381d, crimson=0xa92225,pillar=0xc7311d,fir=0x134958,slate=0x20334a,wood=0x8a3c26,ink=0x151c35,lacquer=0x572738,porcelain=0xeaf6ff,straw=0xe5b66c;
const frosting=new T.MeshLambertMaterial({color:0xdeeeff,emissive:0x181d36}),iron=metal(0x263349),torch=basic(0xffc46f),paper=basic(0xffefba),fire=basic(0xff7049),petal=basic(0xff92a0);
const seeds=[],powder=[],chimes=[],petals=[],lettering=[],maple=[],notes=[],incense=[],shifts=[],trails=[],anchors=[];
const coneGeo=new T.ConeGeometry(1,1,12),orbGeo=new T.DodecahedronGeometry(1,0);
function cone(p,x,y,z,r,h,m){let o=object(p,coneGeo,m,x,y,z);o.scale.set(r,h,r);return o}
function heap(p,x,y,z,r,h,d){return ball(p,x,y,z,r,h,d,frosting,false)}
function ice(p,x,y,z,w,d){box(p,x,y,z,w,.089,d,frosting);for(let j=0;j<w;j++)heap(p,x-w*.44+j*.939,y+.017,z+.029,rand(.52,.924),rand(.044,.146),d*.505)}
function lamp(p,x,y,z,s=.77,col=fire){
 let q=group(p,x,y,z);q.scale.setScalar(s);
 let a=ball(q,0,0,0,.316,.424,.316,col,false);
 for(let j=-4;j<=4;j++){let r=.32*sqrt(1-sq(j*.203));let b=rod(q,0,j*.085,0,r,.012,col===fire?0xb2351e:0xbc7543);b.castShadow=false}
 for(let i of [-1,1])rod(q,0,i*.403,0,.15,.078,iron);
 rod(q,0,.578,0,.014,.306,brass);
 ball(q,0,-.481,0,.039,.048,.039,gold);
 rod(q,0,-.56,0,.042,.144,crimson);
 glow(q,0,0,.19,1.886,0xff8d30,.46);return q
}
function sign(p,x,y,z,w,h,str,bg='#393c58',fg='#ffdb9a',font='bold 108px "Songti SC",serif'){
 let tex=paint(Math.round(176*w/h),176,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle='#ffc673';c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);c.font=font;c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(str,w/2,93,w-33)});
 return decal(p,x,y,z,w,h,tex)
}
function sakura(p,x,y,z,s,m){
 let q=group(p,x,y,z);q.scale.setScalar(s);q.rotation.z=rand(-.31,.31);
 for(let j=0;j<5;j++){let a=j*TAU/5;ball(q,.521*cos(a),.521*sin(a),0,.56,.49,.252,m,false).rotation.z=a}
 ball(q,0,0,.21,.283,.283,.164,glint,false)
}
function plumTree(p,x,z,scale,side){
 let g=group(p,x,0,z);g.scale.setScalar(scale);
 const branch=(start,u,len,n,t)=>{
 let v=[start[0]+cos(u)*len,start[1]+sin(u)*len,start[2]+rand(-.336,.308)];beam(g,start,v,t,0x442338);
 if(n>0){branch(v,u-rand(.281,.63),len*.754,n-1,t*.664);branch(v,u+rand(.326,.777),len*.792,n-1,t*.614)}
 else{for(let j=0;j<5;j++)sakura(g,v[0]+rand(-.31,.31),v[1]+rand(-.28,.28),v[2]+rand(-.291,.227),rand(.096,.212),choose([0xf1405e,0xffaabb,0xf67a92,0xffcdcf]));heap(g,v[0],v[1]+.306,v[2],.353,.077,.227)}
 };
 branch([0,.032,0],1.57+.236*side,1.799,4,.132);heap(g,0,.004,0,.828,.36,.651)
}
function pine(p,x,z,s){
 let q=group(p,x,0,z);q.scale.setScalar(s);rod(q,0,.863,0,.164,1.86,0x553029);
 for(let j=0;j<4;j++){
 let h=1.62+.735*j,r=1.206-j*.194;
 cone(q,0,h,0,r,1.912,0x163d4a);cone(q,0,h+.219,0,.951*r,1.702,frosting)
 }
 heap(q,0,0,0,1.296,.255,1.146)
}
function boundPine(p,x,z,s){
 let q=group(p,x,0,z);q.scale.setScalar(s);
 for(let i=-1;i<=1;i++){
 let h=1.63+(i===0?.54:i*.132);rod(q,i*.226,h/2,0,.129,h,0x749349);
 let m=rod(q,i*.226,h,.004,.138,.098,0xe8e1a6);m.rotation.x=.609;
 for(let y of [.815,1.24])rod(q,i*.226,y,0,.139,.047,0x42673c)}
 rod(q,0,.34,0,.423,.679,straw);
 for(let i=0;i<19;i++){let a=i*TAU/19;rod(q,.414*sin(a),.336,.414*cos(a),.042,.636,0xe3b668);
 let u=[.585*sin(a),.914+rand(0,.27),.571*cos(a)];beam(q,[0,.562,0],u,.071,0x276850)}
 for(let y of [.16,.257,.571])rod(q,0,y,0,.451,.056,crimson);
 sakura(q,0,.746,.442,.209,0xff4255);heap(q,0,0,0,.777,.122,.58)
}
function stoneLamp(p,x,z,s=1){
 let q=group(p,x,0,z);q.scale.setScalar(s);let m=0x50647d;
 box(q,0,.103,0,.862,.206,.862,m);rod(q,0,.625,0,.198,.948,m);
 box(q,0,1.122,0,.858,.162,.858,m);box(q,0,1.544,0,.576,.741,.576,torch,false);
 for(let i of [-.292,0,.292])for(let j of [-.295,.295]){box(q,i,1.557,j,.048,.735,.048,slate);box(q,j,1.557,i,.048,.735,.048,slate)}
 box(q,0,1.976,0,.96,.144,.96,m);cone(q,0,2.148,0,.694,.451,m);cone(q,0,2.226,0,.698,.466,frosting);ball(q,0,2.459,0,.141,.14,.141,frosting);
 heap(q,0,.07,0,.786,.204,.742);glow(q,0,1.566,.311,2.438,0xff9b3a,.619)
}
function sacred(q,x,y,z,w,sag){
 const down=a=>sag*(1-sq(a*2));
 let path=Array.from({length:25},(_,i)=>[x+w*(i/24-.5),y-down(i/24-.5),z]);tube(q,path,.071,straw);
 for(let j=0;j<9;j++){
 let a=(j-4)/10,b=group(q,x+w*a,y-down(a),z);
 if(j%2){rod(b,0,-.191,0,.046,.321,straw);cone(b,0,-.383,0,.074,.245,straw)}
 else for(let k=0;k<4;k++)box(b,k%2?-.012:.013,-.103-.127*k,0,.116,.19,.026,porcelain).rotation.z=k%2?-.56:.48
 }
}
function gate(p,x,y,z,s,plaque=true){
 let q=group(p,x,y,z);q.scale.setScalar(s);
 for(let i of [-1,1]){
 let a=group(q,i*3.536,0,0);a.rotation.z=i*.039;
 rod(a,0,2.937,0,.292,5.89,pillar);rod(a,0,.494,0,.312,.992,ink);
 for(let b of [.131,1,4.54,5.639])rod(a,0,b,0,.33,.061,gold);
 rod(a,0,5.725,0,.439,.131,black);heap(a,0,0,0,.691,.169,.578);
 }
 box(q,0,4.914,0,9.367,.346,.36,pillar);box(q,0,5.772,0,9.855,.386,.636,pillar);
 box(q,0,5.994,0,10.042,.158,.713,slate);ice(q,0,6.114,0,10.047,.711);
 for(let i of [-1,1]){
 let end=group(q,i*4.958,5.982,0);end.rotation.z=i*.179;
 box(end,i*.658,0,0,1.654,.156,.718,ink);box(end,i*.635,-.215,0,1.43,.284,.641,pillar);ice(end,i*.638,.111,0,1.59,.71);
 lamp(q,i*2.846,4.043,0,1.027,i===1?torch:fire)
 }
 if(plaque){box(q,0,5.39,.364,1.903,.84,.169,gold);sign(q,0,5.388,.461,1.809,.75,'大吉殿','#232444')}
 sacred(q,0,4.69,.143,6.64,.396)
}
function winterSky(c,w,h,night){
 let g=c.createLinearGradient(0,0,0,h);
 (night?['#141e4a','#2a457b','#626ca8','#f69f8d']:['#4e85b4','#b9d3ec','#ffb396','#ffe4b0']).forEach((v,i)=>g.addColorStop(i/3,v));c.fillStyle=g;c.fillRect(0,0,w,h);
 if(night)for(let i=0;i<690;i++){let x=rand(0,w),y=rand(0,h*.818);star(c,x,y,rand(.6,3.3),rand(1,4.1),'#fffbdc')}
 else radial(c,w*.56,h*.689,428,['#fff7bfde','#ffe07b88','#ffbb4400']);
 for(let i=0;i<32;i++){let x=rand(0,w),y=rand(.1,.668)*h;c.fillStyle=night?'#946ecc22':'#fff5e048';c.beginPath();c.ellipse(x,y,rand(53,256),rand(4,16),-.013,0,TAU);c.fill()}
 for(let j=0;j<3;j++){
 c.fillStyle=(night?['#394d84','#2c5073','#203a62']:['#cb8e9d','#957ca2','#636e91'])[j];c.beginPath();c.moveTo(0,h);
 for(let i=0;i<=32;i++){let y=h*(.728+j*.083)-abs(cos(i*.329+j))*.127*h+rand(-25,50);c.lineTo(i*w/32,y)}
 c.lineTo(w,h);c.fill()
 }
 for(let i=0;i<173;i++){let x=rand(0,w),y=rand(h*.792,h*.981);c.fillStyle='#ffde91';c.fillRect(x,y,4,5);radial(c,x,y,rand(5,21),['#ff9c574c','#ffc78000'])}
}
function ground(p,street=false){
 const t=paint(1024,1024,(c,w,h)=>{
 c.fillStyle='#555e82';c.fillRect(0,0,w,h);
 for(let j=0;j<9;j++)for(let k=-1;k<6;k++){c.fillStyle=choose(['#939db8','#b2bcd4','#a4afcc','#9ca9bf','#c2c7db']);c.beginPath();c.roundRect(k*205+(j%2)*102+2,j*128+2,202,125,8);c.fill();c.fillStyle='#fffffe55';c.fillRect(k*205+(j%2)*102+11,j*128+4,181,3)}
 for(let j=0;j<1300;j++){c.fillStyle='#6a79af24';c.fillRect(rand(0,w),rand(0,h),rand(2,17),rand(.4,2.4))}
 });t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,6);
 decal(p,0,-.008,0,60,52,t,true,true);
 box(p,0,-.166,0,62,.264,62,frosting);
 if(street)for(let i of [-1,1]){
 box(p,0,.03,i*5.63,58,.086,6.2,frosting);
 for(let j=0;j<46;j++)heap(p,rand(-20,20),.006,i*rand(2.44,3.2),rand(.562,1.642),rand(.053,.264),rand(.288,.789))
 }
}
function stall(p,x,z,i){
 let q=group(p,x,0,z);
 let m=[0xa92535,0x247677,0x364073,0xc94426][i%4],txt=['苹 果 糖','新 年 御 守','热 甜 酒','鲷 鱼 烧'][i%4];
 box(q,0,1.965,-.992,4.27,3.97,.145,wood);
 box(q,0,2.2,-.91,4.13,3.096,.085,basic(0xffcb88),false);
 box(q,0,.524,0,4.52,1.068,2.012,0x984227);box(q,0,1.134,0,4.73,.154,2.159,0xdda66c);
 for(let j=-6;j<=6;j++)box(q,j*.344,.531,1.014,.295,.92,.094,0xb66239);
 for(let a of [-1,1]){
 rod(q,2.13*a,2,.84,.085,4,wood);lamp(q,1.868*a,2.685,1.134,1.067,i%2?fire:torch);
 }
 let roof=group(q,0,4.05,0);roof.rotation.x=.1;
 box(roof,0,0,0,4.87,.196,2.829,slate);ice(roof,0,.133,0,4.92,2.86);
 for(let a=-2;a<=2;a++)box(q,.938*a,3.448,1.301,.921,1.036,.074,m);
 sign(q,0,3.497,1.364,3.307,.809,txt,['#9f2131','#176453','#25335b','#bd452c'][i%4],'#fff6df','bold 108px "PingFang SC",sans-serif');
 for(let j=-2;j<=2;j++){
 let a=j*.609;if(i%4===0){rod(q,a,1.6,.45,.023,.806,straw);ball(q,a,1.867,.45,.221,.212,.222,0xde182e);ball(q,a-.036,1.941,.64,.062,.033,.033,paper)}
 else if(i%4===1){let d=group(q,a,1.568,.48);d.rotation.z=.136*j;ring(d,0,.291,0,.09,.017,brass);rr(d,0,0,0,.39,.54,.19,.058,j%2?0xc22f37:0x345f8e);sakura(d,0,.024,.123,.13,0xffdc96)}
 else {rod(q,a,1.426,.591,.244,.452,ivory);rod(q,a,1.663,.59,.261,.038,gold);rod(q,a,1.689,.59,.219,.01,0x8b3326)}
 }
}
function shrine(p){
 let q=group(p,0,0,-4.651);
 box(q,0,2.703,-.725,17,5.506,.344,0x752433);
 for(let x=-6;x<=6;x+=2){
 box(q,x,2.783,-.395,1.96,4.428,.115,x===0?0x381931:torch);
 for(let j=-4;j<=4;j++)box(q,x+.213*j,2.81,-.296,.039,4.42,.063,0x6c3025)
 }
 for(let j=0;j<6;j++)box(q,0,1.13+j*.734,-.241,14.87,.064,.078,0x743526);
 for(let x of [-6.956,-3.089,3.089,6.956]){
 rod(q,x,2.92,.322,.26,5.72,pillar);rod(q,x,.479,.322,.305,.712,slate);rod(q,x,.871,.322,.322,.076,brass);
 for(let j=0;j<3;j++){box(q,x,4.912+j*.219,.332,.97+.483*j,.179,.9,j%2?brass:vermilion)}
 }
 for(let j=0;j<3;j++)box(q,0,.093+j*.188,1.88-j*.641,15,.186,1.06,j%2?0xb15332:0x713331);
 for(let y of [.61,4.2,4.74,5.47])box(q,0,y,.01,15,.197,.435,pillar);
 for(let x of [-5.06,-1.5,1.5,5.06]){
 box(q,x,3.98,.029,2.922,1.251,.067,0x28234e);
 for(let j=0;j<5;j++)sakura(q,x+.198*cos(j*1.256),3.912+.199*sin(j*1.256),.113,.107,linen);
 }
 sign(q,0,5.199,.806,2.052,.888,'大 吉 殿');
 for(let i=-9;i<=9;i++){
 let k=group(q,i*.859,5.827+.662*pow(abs(i/9),4),.414);k.rotation.z=.213*pow(i/9,3);
 let a=group(k);a.rotation.x=.184;box(a,0,0,0,.933,.257,3.747,slate);box(a,0,.182,0,.96,.17,3.833,frosting);
 for(let j=-1;j<=1;j++)rod(a,j*.282,0,1.876,.118,.127,iron,'z')
 }
 sacred(q,0,4.71,.794,6.06,.396);
 for(let i of [-1,1]){
 lamp(q,i*2.286,3.274,.936,1.542);lamp(q,i*4.928,3.368,.789,1.197,torch);
 boundPine(q,4.525*i,2.845,1.263);stoneLamp(q,5.77*i,3.93,1.29);plumTree(q,7.6*i,4.68,1.216,i)
 }
 bellRope=group(scene,0,4.851,-3.621);
 ball(bellRope,0,-.38,0,.377,.369,.377,gold);rod(bellRope,0,-.39,0,.398,.062,rich);rod(bellRope,0,-1.721,0,.096,2.128,linen);
 for(let i=0;i<11;i++)rod(bellRope,0,-.811-.18*i,0,.1,.089,crimson).rotation.z=.38;
 ball(bellRope,0,-2.79,0,.144,.175,.141,brass);cone(bellRope,0,-3.063,0,.173,.432,straw)
}
function boxwork(){
 let p=chestBase;
 for(let x of [-1.123,1.123])for(let z of [-.537,.537])box(p,x,.175,z,.181,.351,.189,wood);
 box(p,0,.229,0,2.659,.177,1.484,wood);
 for(let y of [.378,.61,.84,1.073])for(let j of [-1,1]){
 box(p,0,y,j*.621,2.534,.222,.115,0xa74b28);box(p,j*1.194,y,0,.128,.222,1.165,0x6b231e)}
 for(let j of [-1,1]){
 for(let s of [-1,1]){box(p,j*1.205,.701,s*.723,.217,.911,.117,lacquer);
 for(let y of [.395,1.024])ball(p,j*1.205,y,s*.795,.049,.049,.035,gold)}
 box(p,j*1.308,.78,0,.082,.816,.13,brass)
 }
 for(let y of [.307,1.104])for(let s of [-1,1]){
 box(p,0,y,s*.683,2.688,.072,.155,brass);box(p,s*1.259,y,0,.169,.072,1.288,brass)}
 for(let i=-2;i<=2;i++)box(p,.445*i,.362,0,.433,.069,1.131,0x491e1c);
 box(p,0,.308,0,2.5,.026,1.3,0x1a121c);
 lid=group(chest,0,1.191,-.732);for(let j of [-1,1])box(lid,j*1.29,.055,.732,.128,.178,1.565,walnut);
 for(let j=0;j<6;j++)box(lid,0,.029,.023+.281*j,2.633,.146,.133,0x763023);
 sign(p,0,.705,.689,1.29,.611,'奉 納','#9e2d1b','#ffda92');
 for(let j of [-1,1])sakura(p,.86*j,.709,.718,.139,glint);
 shadow(chest,0,.015,0,4.72,2.726,.81);
 hitch=group(chest,1.331,.7,0);ring(hitch,0,0,0,.125,.038,brass);
 for(let i of [-1,1])beam(hitch,[.089,i*.033,0],[13,i*.038,0],.021,straw);
 // A small emblem on the hook identifies the offscreen thieves.
 let f=clue=group(hitch,.354,.056,0);ball(f,0,.043,0,.261,.134,.124,linen);ball(f,0,.162,0,.278,.068,.147,0xf6603b);
 box(f,0,.117,0,.102,.219,.297,0x214644);
}
function ticket(c,w,h){
 c.fillStyle='#ffeab1';c.fillRect(0,0,w,h);
 c.strokeStyle='#a74533';c.lineWidth=10;c.strokeRect(12,12,w-24,h-24);c.lineWidth=3;c.strokeRect(29,29,w-58,h-58);
 for(let i=0;i<23;i++)for(let j=0;j<13;j++){c.strokeStyle='#d1a65071';c.beginPath();c.arc(46+i*31,43+j*22,14,0,TAU);c.stroke()}
 c.fillStyle='#b43525';c.font='bold 51px Georgia';c.fillText('68',47,82);
 c.font='bold 141px "Songti SC",serif';c.textAlign='center';c.fillStyle='#833341';c.fillText('壹 亿',305,209);
 c.font='bold 39px "PingFang SC",sans-serif';c.fillText('桌 游 专 用',282,285);
 c.beginPath();c.arc(607,167,98,0,TAU);c.fillStyle='#ac3430';c.fill();
 c.fillStyle='#ffedbd';c.beginPath();c.ellipse(607,178,76,57,0,0,TAU);c.fill();
 for(let s of [-1,1]){c.beginPath();c.moveTo(607+s*66,164);c.lineTo(607+s*70,92);c.lineTo(607+s*15,136);c.fill();
 c.fillStyle='#6e3643';c.beginPath();c.arc(607+s*27,173,7,0,TAU);c.fill();c.fillStyle='#ffedbd'}
 c.fillStyle='#9a352c';c.fillRect(598,191,18,8)
}
function money(){
 let tex=paint(768,352,ticket);
 for(let i=0;i<7;i++){
 let g=group(scene);
 if(i<3){
 box(g,0,0,0,.541,.366,[.047,.112,.025][i],0xffe8bd);
 box(g,0,0,0,.07,.373,[.056,.12,.031][i],crimson);
 box(g,0,0,0,.548,.031,[.056,.12,.031][i],crimson);sakura(g,0,0,.069,.053,gold)
 }else{
 box(g,0,0,0,.687,.315,.009,0xfdd889,false);
 for(let j of [-1,1])decal(g,0,0,j*.008,.69,.317,tex).rotation.y=j<0?PI:0
 }
 notes.push(g)
 }
}
function world(){
 ground(avenue,true);ground(court);ground(pathway,true);ground(valley);
 const night=paint(2048,840,(...args)=>winterSky(...args,true)),morning=paint(2048,840,(...args)=>winterSky(...args,false));
 for(let [i,p] of [avenue,court,pathway,valley].entries()){
 decal(p,0,6.84,-17.4,54,22.41,i===3?morning:night);
 for(let j=0;j<22;j++){let x=-20+j*1.92;if(i===3&&abs(x)<5.687)continue;pine(p,x,rand(-11,-7.04),rand(.985,1.815))}
 }
 for(let j=0;j<6;j++)stall(avenue,j*5.086-13.39,-3.966,j);
 for(let j=-5;j<6;j++){let x=2.794*j;stoneLamp(avenue,x,-2.172,.74);if(j%3===0)boundPine(avenue,x+.975,-2.045,.921)}
 for(let x of [-12,-6,0,6,12]){
 let y=5.767;let z=-1.386;rod(avenue,x,2.891,z,.052,5.766,wood);tube(avenue,[[x,y,z],[x+3,y-.574,z],[x+6,y,z]],.022,slate);
 for(let j=0;j<6;j++)lamp(avenue,x+.53+j,y-1.27+.61*sq((j-2.5)/3),z,.823,j%2?fire:torch)
 }
 for(let x of [-9.77,3.88]){plumTree(avenue,x,-1.838,1.283,Math.sign(x))}
 shrine(court);
 for(let j=-3;j<=5;j++){
 let x=j*5.517;gate(pathway,x,0,-4.362,.759,false);stoneLamp(pathway,x+1.518,-2.446,.983);boundPine(pathway,x-1.886,-2.519,.874);
 if(j%2===0)plumTree(pathway,x,-5.294,1.117,1)
 }
 gate(valley,0,0,-5.187,1.38);
 for(let s of [-1,1]){
 plumTree(valley,6.32*s,-3.136,1.251,s);stoneLamp(valley,4.301*s,-1.288,.938);
 boundPine(valley,4.967*s,-1.271,1.074);
 for(let i=0;i<6;i++){let x=(i*2.15+1.01)*s;
 rod(valley,x,.689,-3.238,.074,1.374,pillar);ball(valley,x,1.384,-3.238,.099,.101,.099,brass)}
 for(let y of [.467,1.143])box(valley,5.34*s,y,-3.241,10.7,.122,.152,pillar)
 }
 discSun=group(scene,.276,3,-14.785);ball(discSun,0,0,0,1.332,1.332,.138,paper,false);glow(discSun,0,0,.246,11.766,0xffb258,.873);
 boxwork();money();
 for(let p of [avenue,court,pathway,valley,chestBase])batch(p);
 scene.background=C(0x364877);
 daylight=place(new T.DirectionalLight(0x91c4ff,1.56),scene,2,4,-7);
 for(let j=0;j<646;j++)seeds.push([rand(-16,16),rand(0,9),rand(-7,4.118),rand(0,TAU),rand(.9,4.5)]);
 for(let i=0;i<23;i++){let o=ball(scene,0,0,0,.05,.06,.06,frosting,false);powder.push([o,rand(0,1),rand(.036,.223),rand(-.7,.7)])}
}
function sets(t){
 let evening=t<47.4;avenue.visible=t<13.6;court.visible=t>=13.6&&t<32.8;pathway.visible=t>=32.8&&evening;valley.visible=!evening;discSun.visible=!evening;
 discSun.position.y=2.188+3.376*S(47.4,66,t);
 bellRope.visible=court.visible;bellRope.rotation.z=.036*sin(t*2.545)+.332*bell(t,31.96,.831)*sin(t*6.53);
 scene.background.set(evening?0x394a74:0xffc9a0);fog.color.set(evening?0x374172:0xffb188);fog.density=evening?.027:.018;
 hemi.color.set(evening?0xeddffc:0xfff1d7);sun.color.set(evening?0xffe0c4:0xffd195);daylight.color.set(evening?0x91c4ff:0xffb184);
 lid.rotation.x=-1.428*bump(47.389,48.61,49.146,49.661,t);
 for(let n of notes)n.visible=false;
 hitch.visible=t>=30.328&&t<45.463;clue.rotation.z=.262*sin(t*7);
 chest.visible=t>=13.584&&t<62.322;
}

function performer(d){
 let {k,actor,meshes,acts,bones}=d;
 let base=group(scene),g=group(base);g.add(actor);actor.scale.setScalar([3.029,2.755,3.087,2.863][k]);
 for(let o of meshes){let m=o.material;
 if(/Weapon|Grenade|Firecracker|Flowerpot|SkillProp/i.test(m.name)){o.visible=false;continue}
 if(/_Hair$|_Body$|_Face$/.test(m.name))silhouette(o,m.name,k);
 o.original=m.name;o.material=toonMaterial(m);o.castShadow=!/Halo|Eye|Mouth|Alpha|Frill/i.test(m.name);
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
function glance(d,yaw,tilt,nod=0){
 let q=Q().setFromEuler(new T.Euler(nod,yaw,tilt,'YXZ'));correct(d.bones.Bip001_Head,q)
}
function blend(n,t,m,u,f){return [[n,t,1-f],[m,u,f]]}

let focusD=6,blurScale=1;
function look(x,y,z,a,b,c,deg=34,bs=1){
 let v=view,focus=V(a,b,c),dist=V(x,y,z).sub(focus),sp=new T.Spherical().setFromVector3(dist);sp.theta+=v.yaw;sp.phi=cl(sp.phi-v.pitch,.62,1.705);sp.radius*=v.zoom;
 cam.position.copy(focus).add(dist.setFromSpherical(sp));cam.fov=deg;cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();focusD=sp.radius;blurScale=bs;
 sun.target.position.set(a,0,0);sun.position.set(a-4.5,8,4.4)
}
const idle='Cafe_Idle',walk='Cafe_Walk',react='Cafe_Reaction',run='Move_Ing',stand='Formation_Idle',cadence=[1.153,1.128,1.345,1.187];
function arrive(d,poses,x,z,yaw,y=.018){
 let {k}=d;
 for(let o of d.meshes){if(!o.original)continue;
 if(/Hagoita/i.test(o.original))o.visible=poses.some(([n,,w])=>['Cutin','Public01','Victory_Start'].includes(n)&&(w===undefined||w>.09));
 if(/_Cat/i.test(o.original))o.visible=poses.some(([n,,w])=>[idle,walk,react,'Victory_Start02','Victory_End02','Public01'].includes(n)&&(w===undefined||w>.33));
 }
 apply(d,poses,x,y,z,yaw);d.contact.position.y=.017;
 // Keep the contact point stable even when the source motion includes a dolly.
 let hip=d.bones.Bip001_Pelvis;if(hip){
 let q=vec(hip).sub(d.base.position).applyAxisAngle(Y,-yaw);
 let slide=max(S(.25,.94,-q.x),S(.65,1.2,abs(q.z)));
 if(slide){d.g.position.x=-q.x*slide;d.g.position.z=-q.z*slide;d.base.updateMatrixWorld(true)}
 }
}
function pick(t,a,b,c,d,n,u,base=idle,time=t){return blend(base,time,n,u,bump(a,b,c,d,t))}
function groupWalk(t){
 let s=ramp(t,.13,9.009,.732),travel=9.489*s,toward=S(7.931,9.357,t);
 for(let [i,d] of [Ha,K,A,M].entries()){
 let x=-6.314+travel+[.48,-2.66,2.28,-.901][i],z=[-.6,.137,.471,.73][i],w=S(8.433,9.06,t);
 let f=blend(walk,travel/cadence[d.k]+[.679,.221,.356,.576][i],idle,t,w);
 if(d===M&&t>9.078)f=pick(t,9.08,9.417,12.696,13.674,react,(t-9.077)*.855);
 if(d===K&&t>9.082)f=pick(t,9.1,9.65,13.25,14.09,'Victory_Start02',min((t-9.115)*.803,2.956));
 if(d===A&&t>9.06)f=pick(t,9.125,9.566,12.67,13.676,react,cl((t-9.204)*1.028,0,4.58));
 arrive(d,f,x,z,1.511+(-1.509+[.728,.54,-.847,.503][i])*toward);
 let h=d===A?-.52*bell(t,4.994,1.493):d===M?-.28*bell(t,7.965,.725):0;
 glance(d,h,.109*sin(i*3.156+t*.812),d===A?.052*cos(t*5.33):.046*sin(t*1.602+i))
 }
}
function atCourt(t){
 let u=ramp(t,30.907,32.791,.421),w=S(30.696,31.772,t);
 chest.position.set(.034+u*6.389,.006+.091*abs(sin(u*19)),1.812);
 chest.rotation.set(.01*u,.055*u,.07*w*cos(u*20));
 let ka=pick(t,13.6,14.188,19.541,20.279,react,cl((t-13.835)*1.183,0,7.041));
 if(t>29.3)ka=blend(idle,t,react,cl((t-29.65)*1.279,0,6.941),S(29.32,29.899,t));
 arrive(K,ka,-3.143,-.151,.694+.233*w);glance(K,.054,-.078*bell(t,14.718,.399),.169*bell(t,15.644,.582));
 let ha=pick(t,16.543,16.994,20.254,20.879,react,cl(t-16.575,0,4.18));
 if(t>30.37)ha=blend(idle,t,'Tactical_Start',cl(t-30.426,0,1.977),S(30.37,30.822,t));
 arrive(Ha,ha,-1.062,-.63,.386+.303*w,.012+.129*hop(t,31.041,31.48));glance(Ha,.159,-.114*bell(t,17.896,.75),.233*bell(t,18.901,.524));
 let ma=pick(t,21.512,21.932,25.467,26.302,react,cl(t-21.675,0,4.062));
 arrive(M,ma,3.229,.156,-.856+1.579*w);glance(M,.108,.128*bell(t,22.5,.584),-.108*bell(t,31.735,.435));
 let aa=pick(t,19.384,19.914,23.497,24.264,react,cl((t-19.692)*1.073,0,4.563));
 if(t>=24.29)aa=pick(t,24.331,24.674,29.955,30.629,stand,t-24.306);
 if(t>=30.646)aa=blend(idle,t,walk,max(0,t-31.175)*1.46,S(31.166,31.776,t));
 arrive(A,aa,1.034+1.304*ramp(t,31.536,32.9,.314),-.567+.714*w,-.426+1.226*bump(22.611,23.137,24.001,24.724,t)+1.664*w,.013+.202*hop(t,19.757,20.203)+.178*hop(t,30.91,31.364));
 let bow=bump(27.41,27.96,30.236,30.897,t);
 correct(A.bones.Bip001_Spine,Q().setFromEuler(new T.Euler(.272*bow,0,0)));
 glance(A,.157,.157*bell(t,20.387,.587),-.155*bell(t,20.132,.529)+.224*bow+.228*bell(t,25.78,.634));
 for(let [i,d,a,b] of [[0,K,15.2,16.677],[1,Ha,18.39,19.958],[2,A,26.029,27.549]]){
 let g=notes[i];if(t<a-.272||t>b+.219)continue;
 let p=cl((t-a)/(b-a)),s=S(0,1,p),start=vec(d.bones[i===0?'Bip001_R_Hand':'Bip001_L_Hand']);
 start.z+=.176;if(i===0){start.x+=.28+.49*S(0,.18,p);start.y-=.197}if(i===1){start.x+=.427*S(0,.224,p);start.y-=.134}g.visible=true;g.position.copy(start).lerp(V(-.265+i*.313,1.115,1.77),s);g.position.y+=(i===1?1.133:i===0?1.01:1.317)*4*p*(1-p);
 let sc=S(a-.272,a,t)*S(b+.073,b-.115,t);g.scale.setScalar(sc);g.rotation.set(p*2.712,i===0?.576:-.358,(i===1?-1:1)*p*4.313)
 }
}
// Retime the two one-frame pose changes into a windup, jump and landing.
function catchTime(t){
 const key=[[42.336,0],[44.179,2.028],[44.307,2.066],[44.61,2.101],[44.923,2.696],[45.241,2.736],[45.47,2.946],[46.972,4.263]];
 for(let i=1;i<key.length;i++){
 let [a,b]=key[i-1],[c,d]=key[i];
 if(t<=c)return mix(b,d,cl((t-a)/(c-a)))
 }
 return 4.263
}
function race(t){
 let dt=t-32.8,travel=-12.92+2.524*min(11.986,dt),lead=travel+2.267;
 let strike=S(44.327,45.301,t),stop=S(45.128,46.731,t);
 let that=lead+1.451-.995*strike+3.367*stop;
 chest.position.set(that,.071+.101*abs(sin(dt*10))+1.483*hop(t,45.337,46.792),-.416);
 chest.rotation.set(.131*sin(dt*10),-.041*cos(dt*5)+.622*stop,.072*sin(t*15)+.591*hop(t,45.318,46.746));
 for(let [i,d] of [Ha,K,M,A].entries()){
 let x=travel+[-3.886,-2.451,-.896,1.246][i],z=[-.797,.123,1.008,.252][i];
 let time=dt*(i===0?1.944:.913)+[.73,.36,.163,.024][i];
 let a=[[i===0?walk:run,time]];
 let y=.043,ang=1.457;
 if(i===3&&t>42.19){
 let u=catchTime(t);a=blend(run,time,'Cutin',u,S(42.153,42.638,t));
 ang-=.297*S(42.307,43.044,t)+.67*S(43.791,44.867,t);
 x+=.016+1.48*strike;z+=.829*S(44.128,44.766,t)-.195*S(45.538,46.366,t);y+=.423*hop(t,44.263,45.274);
 }else if(i!==3&&t>44.979){
 a=blend(i===0?walk:run,time,idle,t,S(45.026,45.584,t));
 x+=.746*S(45.104,45.917,t)
 }
 arrive(d,a,x,z,ang,y);
 glance(d,-.184*bell(t,38.329,.975),.031*cos(i+t*6),.04*sin(t*4+i))
 }
 // Airborne flecks follow the feet and the skidding box.
 for(let [j,[o,phase,s,v]] of powder.entries()){
 let who=[A,Ha,K,M][j%4],u=mod(dt*2.381+phase,1);o.visible=t<45.51;
 o.position.copy(who.base.position);o.position.x-=u*1.597+.231;o.position.z+=v*.326;
 o.position.y=.02+.454*4*u*(1-u)*(1-abs(v));o.scale.setScalar(s*(1-u))
 }
}
function dawn(t){
 chest.position.set(.01,.01,1.795);chest.rotation.set(0,0,0);
 const start=ramp(t,62.392,64.916,.226);
 for(let [i,d] of [K,Ha,A,M].entries()){
 let x=[-3.019,-1.018,1.029,3.12][i]+[.355,.122,-.12,-.299][i]*start;
 let z=[.446,-.211,-.158,.394][i]+[1.03,1.872,1.951,1.211][i]*start;
 let ang=[.633,.436,-.577,-.717][i]*(1-.71*start),pose=[[idle,t]];
 if(d===A){
 pose=pick(t,47.29,47.91,51.849,52.39,stand,t-47.314);
 if(t>56.92)pose=pick(t,56.92,57.493,61.251,62.05,react,cl(t-57.088,0,4.614))
 }
 if(d===M){
 pose=pick(t,51.173,51.825,55.844,56.435,'Exs_Cutin',cl((t-51.313)*.966,.06,4.422));
 if(t>=56.573)pose=pick(t,56.58,56.944,60.785,61.332,react,cl(t-56.593,.04,4.121));
 }
 if(d===K){
 pose=pick(t,47.366,47.796,54.269,54.946,react,cl(t-47.348,0,7.041));
 if(t>=54.98)pose=pick(t,54.992,55.177,57.974,58.499,'Victory_Start02',cl(t-55.059,0,2.989))
 }
 if(d===Ha){pose=pick(t,49.377,49.691,53.463,54.12,react,cl(t-49.294,0,4.12))}
 if(t>62.39){
 let dist=[1.096,1.872,1.951,1.281][i]*start;
 pose=blend(idle,t,walk,dist/cadence[d.k]+[.17,.43,.788,.55][i],bump(62.393,62.757,64.446,65.017,t));
 }
 if(t>=65.041){
 let end=['Victory_End02',react,react,react][i],tm=[3.788,2.617,2.518,1.736][i]*S(65.029,67.041,t);
 pose=blend(idle,t,end,tm,S(65.041,65.561,t))
 }
 arrive(d,pose,x,z,ang);
 let pray=bump(59.798+.128*i,60.447+.054*i,61.673,62.372,t);
 correct(d.bones.Bip001_Spine,Q().setFromEuler(new T.Euler(pray*.319,0,0)));
 glance(d,.071*sin(t+i),.11*bell(t,56.483+i,.94)+[.021,.115,-.11,-.107][i]*S(65,66.32,t),.187*pray+.221*bell(t,48.46+i*.216,.612))
 }
 let fly=bump(52.541,53.486,54.965,55.95,t);
 if(t>=52.522&&t<55.95){
 let g=notes[3];g.visible=true;g.position.set(2.632-.718*fly,1.203+.592*fly,1.061+.619*fly);g.rotation.set(.064*cos(t*4),.206*sin(t*3),-.181+.069*cos(t*4));g.scale.setScalar(1.645*fly)}
 if(t>55.874&&t<60.702){
 for(let i=0;i<4;i++){
 let g=notes[3+i];let u=S(55.899+i*.179,57.259+i*.322,t),v=S(58.656+i*.221,59.704+i*.21,t);
 let xx=[-3.025,-.971,1.055,3.011][i];
 g.visible=true;g.position.set(mix(mix(2.628,xx,u),-.338+i*.223,v),mix(1.691,1.197,v)+.816*4*u*(1-u)+1.351*4*v*(1-v)+.041*cos(i+t*7),mix(.91,1.782,v));
 g.rotation.set(.05+v*4,-.161+.212*sin(2*t+i),.136*sin(t*5+i)+u*TAU+v*3.24);
 g.scale.setScalar(.935*bump(55.874,56.18,59.628+i*.211,59.795+i*.21,t))
 }}
}
function play(t){
 for(let [b,q] of clean)b.quaternion.copy(q);clean.length=0;sets(t);for(let [o]of powder)o.visible=false;
 if(t<13.6)groupWalk(t);else if(t<32.8)atCourt(t);else if(t<47.4)race(t);else dawn(t)
}
function shot(t){
 let u,a=A.base.position,k=K.base.position,h=Ha.base.position,m=M.base.position,p=chest.position;
 if(t<3.745){u=S(-.1,4.113,t);look(a.x+2.769+1.57*u,5.864-3.613*u,11.96-u*3.01,a.x-1.512,1.799,.03,35,.819)}
 else if(t<7.11){u=S(3.44,7.546,t);look(a.x+4.625-u*1.361,2.563-u*.732,4.313,a.x+.256,1.762,.419,34,1.119)}
 else if(t<10.24){u=S(6.99,10.59,t);look(m.x+3.682-u*2.61,2.534,6.198,m.x-.439,1.863,.792,32,.836)}
 else if(t<11.66){u=S(10.24,11.66,t);look(.121+.875*u,1.081+u*.442,4.296,.302,.939,.217,34,1)}
 else if(t<13.6){u=S(11.41,13.881,t);look(2.99+u*.82,2.302+u*.653,10.132,3.128,1.601,.148,34,.81)}
 else if(t<16.776){u=S(13.367,17.119,t);look(-3.106+u*2.605,2.645+.664*u,5.652,-2.926+.64*u,1.593,.186,35,.935)}
 else if(t<19.791){u=S(16.492,20.081,t);look(-2.16+u*2.16,2.455,4.431+u*.516,-1.047,1.806,-.382,34,1.19)}
 else if(t<21.748){u=S(19.716,20.179,t);look(.252,2.279,4.081-u*.952,1.002,2.01,-.491,34,1.322)}
 else if(t<24.518){u=S(21.136,25.279,t);look(1.247+u*1.749,2.415,4.612,3.032,1.985,.254,33,1.15)}
 else if(t<26.644){u=S(24.153,26.691,t);look(1.263+u*1.291,2.874,4.36,1.116,1.837,-.449,34,1.111)}
 else if(t<28.203){u=S(26.187,28.312,t);look(2.994-2.761*u,4.112,5.245-.916*u,.152,1.366,1.539,33,1.091)}
 else if(t<31.086){u=S(28.014,31.37,t);look(-.011+u*.863,2.458,4.003,.953,1.896,-.437,33,1.245)}
 else if(t<32.8){u=S(30.926,32.904,t);look(.244+2.97*u,2.741,10.289,1.018+u*1.912,1.493,.648,34,.718)}
 else if(t<35.85){u=S(32.464,36.679,t);look(p.x+4.793-3.801*u,1.317+1.258*u,10.462+.756*u,p.x-3.465,1.297,.068,36,.53)}
 else if(t<39.083){u=S(35.888,39.63,t);look(k.x+3.375-u*2.211,2.576,6.467,k.x+.475,1.744,-.083,34,.977)}
 else if(t<42.466){u=S(38.735,42.566,t);look(a.x+3.586-u*2.834,1.353+.676*u,4.776,a.x+.315,1.671,.053,33,1.08)}
 else if(t<45.186){u=S(42.149,45.415,t);look(a.x+.435+3.921*u,2.161+u*1.272,7.947,a.x+.882,1.64,.16,35,.621)}
 else if(t<47.4){u=S(44.5,47.041,t);look(p.x-1.512,2.152+u*2.56,9.999,p.x-2.621,1.436,.039,35,.719)}
 else if(t<49.685){u=S(47.322,50.046,t);look(-.543+1.121*u,5.522-u*.701,4.874+.511*u,0,1.061,1.854,34,.939)}
 else if(t<52.372){u=S(49.116,52.852,t);look(-1.641+u*2.328,2.426,5.066,-.237,2.014,-.154,34,.984)}
 else if(t<55.967){u=bump(52.57,53.79,55.112,56.123,t);look(1.658+.662*u,2.586,5.286-.481*u,2.88-.536*u,2.011,1.281*u+.146,33,.756)}
 else if(t<58.817){u=S(55.45,59.963,t);look(1.958-2.999*u,3.339,10.845,0,1.667,.39,35,.68)}
 else if(t<62.322){u=S(58.498,62.317,t);look(-3.136+2.416*u,3.749-1.117*u,11.169,.087,1.543,.437,34,.55)}
 else{u=S(62.252,66.917,t);look(2.218-2.218*u,1.872+.479*u,11.76-u*.502,0,1.926,1.001+.612*u,35,.462)}
 if(t>32.89&&t<47.335){cam.rotateZ(.036*sin(t*2.29)+.014*bell(t,45.6,.199)*sin(t*51));cam.updateMatrixWorld()}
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
const sans='"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif',serif='"Songti SC","STSong","Noto Serif CJK SC",serif';
function typ(text,x,y,style,color){st.font=style;st.fillStyle=color;st.textAlign='center';st.textBaseline='middle';st.fillText(text,x,y)}
function rule(x,y,x2,y2,c,w=1.5){st.beginPath();st.moveTo(x,y);st.lineTo(x2,y2);st.lineWidth=w;st.strokeStyle=c;st.stroke()}
function gem(x,y,w,fill,outline){st.save();st.translate(x,y);st.rotate(PI/4);st.fillStyle=fill;st.fillRect(-w/2,-w/2,w,w);if(outline){st.lineWidth=1.5;st.strokeStyle=outline;st.strokeRect(-w/2,-w/2,w,w)}st.restore()}
const lines=[
 [3.804,7.028,'爱露','今年，要让大吉殿记住便利屋６８！'],
 [7.188,10.103,'睦月','所以才租了这么贵的和服呀？'],
 [11.389,13.348,'爱露','咳，参拜讲究的就是气势！'],
 [13.896,16.653,'佳代子','五万。本来打算买唱片的。'],
 [16.827,19.721,'春香','我、我打夜工攒了三十万！'],
 [19.894,21.626,'爱露','三十万？！'],
 [21.863,24.386,'睦月','那社长准备了多少呀？'],
 [24.697,26.586,'爱露','……五千。'],
 [27.71,30.767,'爱露','拜托了，千万别让公司倒闭！'],
 [33.042,35.746,'春香','社长！香火箱被抢走了！'],
 [35.986,38.974,'佳代子','神社说，追回来钱就归我们。'],
 [39.182,42.217,'爱露','不行！一分钱也不许拿！'],
 [42.508,44.925,'爱露','把大家的愿望还回来！'],
 [47.714,49.597,'佳代子','追回来了。可是……'],
 [49.794,52.255,'春香','空、空的？我的三十万……'],
 [52.468,55.797,'睦月','那就再许一次嘛。我有一亿哦！'],
 [56.051,58.685,'佳代子','睦月，这是桌游里的钱吧。'],
 [58.913,62.008,'睦月','嘻嘻。这回，大家一起许吧。'],
 [62.616,65.777,'爱露','希望明年，我们四个还能一起来。']
];
const badges={'爱露':['#ab2640','#ffd9c8'],'春香':['#65447e','#ead4fc'],'佳代子':['#344867','#d1eeff'],'睦月':['#ab355d','#ffebef']};
function panel(x,y,w,h,r,border,fill,sw=1.4){
 st.beginPath();st.moveTo(x+r,y);st.lineTo(x+w-r,y);st.lineTo(x+w,y+r);st.lineTo(x+w,y+h-r);st.lineTo(x+w-r,y+h);st.lineTo(x+r,y+h);st.lineTo(x,y+h-r);st.lineTo(x,y+r);st.closePath();st.fillStyle=fill;st.fill();
 if(border){st.strokeStyle=border;st.lineWidth=sw;st.stroke()}
}
function labelLine(t){
 for(let [a,b,n,words] of lines){
 if(t<a||t>=b)continue;
 let [bg,fg]=badges[n],alpha=bump(a,a+.114,b-.101,b,t),w=words.length*38+239;
 st.save();st.globalAlpha=alpha;st.translate(600-w/2,760+14*(1-alpha));
 st.shadowColor='#110d24cf';st.shadowBlur=18*D;st.shadowOffsetY=6*D;
 panel(0,0,w,86,14,'#f4cf93','#151b32ee',2);st.shadowColor='transparent';
 panel(7,7,149,72,10,'#ffdda570',bg);
 for(let j of [-1,1]){rule(170,43+j*35,w-21,43+j*35,'#f5cb866b',1);gem(w-19,43+35*j,4,'#efc891')}
 typ(n,81,45,'bold 33px '+sans,fg);typ(words,w/2+73,45,'600 37px '+sans,'#fff4df');st.restore()
 }
}
function glowText(words,x,y,font,fill,stroke,w=10){
 st.font=font;st.textAlign='center';st.textBaseline='middle';st.lineJoin='round';st.lineWidth=w;st.strokeStyle=stroke;st.strokeText(words,x,y);st.fillStyle=fill;st.fillText(words,x,y)
}
function accent(x,y,t,amt,angle=0,size=1){
 if(amt<.05)return;
 st.save();st.translate(x,y);st.rotate(angle);st.globalAlpha=amt;st.scale(size,size);st.lineCap='round';
 for(let j=-1;j<=1;j++){let a=j*.55-.181;for(let [n,c] of [[18,'#5e1b3b'],[10,'#ffe692']])rule(23*cos(a),23*sin(a),cos(a)*(35+(j===0?55:29)*amt),sin(a)*(35+(j===0?55:29)*amt),c,n)}
 st.restore()
}
function flurry(t){
 st.save();
 let pan=cam.position.x,warm=S(47.4,54,t);
 for(let [x,y,z,phase,size] of seeds){
 let u=V(pan+mod(x-pan+.44*sin(t*.94+phase)+.196*t+16,32)-16,mod(y-t*(.32+size*.124),9),z).project(cam);
 if(u.z>1||u.z<-1||abs(u.x)>1.06||abs(u.y)>1.06)continue;
 let r=size*cl((1-u.z)*21,.48,2.3);
 st.globalAlpha=(.245+.215*sq(sin(t*.915+phase)))*(1-warm*.505);
 st.fillStyle=warm&&phase>3.5?'#ffebaf':'#f8fdff';
 st.beginPath();st.arc((u.x+1)*600,(1-u.y)*450,r,0,TAU);st.fill()
 }
 st.restore()
}
function plum(x,y,r,c,a=0){
 st.save();st.translate(x,y);st.scale(r,r);st.rotate(a);
 for(let j=0;j<5;j++){st.rotate(TAU/5);st.fillStyle=c;st.beginPath();st.arc(0,-.55,.442,0,TAU);st.fill()}
 for(let j=0;j<5;j++){st.rotate(TAU/5);rule(0,0,0,-.378,'#ffce6f',.04);st.fillStyle='#ffe7a6';st.beginPath();st.arc(0,-.388,.088,0,TAU);st.fill()}
 st.restore()
}
function wash(y,h,col,alpha){
 let g=st.createLinearGradient(0,y,0,y+h);g.addColorStop(0,col+'00');g.addColorStop(1,col+alpha);st.fillStyle=g;st.fillRect(0,y,1200,h)
}
function greetings(t){
 let a=bump(.023,.586,3.101,3.701,t),b=S(65.829,66.689,t);
 if(!a&&!b)return;
 st.save();st.globalAlpha=a+b;
 if(a){
 wash(573,327,'#15122e','f1');st.translate(600,734+(1-a)*56);
 for(let i of [-1,1]){plum(i*281,-8,33,'#c02f46',i*t*.33);plum(i*319,13,17,'#fff8ba',t*.74);rule(i*265,58,i*176,58,'#ffcd82',2);gem(i*172,58,8,'#ffd896')}
 let k=0;for(let c of '再许一次愿'){
 let u=S(.042+.093*k,.638+.091*k,t);st.globalAlpha=a*u;glowText(c,k*99-198,-3+(1-u)*37,'900 90px '+serif,'#fff9dc','#59192d',9);k++
 }
 st.globalAlpha=a;typ('便 利 屋  68    ·    新 年 篇',0,60,'bold 27px '+serif,'#ffdb8e')
 }else{
 st.strokeStyle='#fff2d0';st.lineWidth=13;st.strokeRect(5,5,1190,890);
 st.strokeStyle='#a63435';st.lineWidth=2;st.strokeRect(14,14,1172,872);
 st.strokeStyle='#ffda89';st.strokeRect(19,19,1162,862);
 for(let [x,y] of [[36,35],[1164,865]]){let s=x<50?1:-1;plum(x,y,49,'#ba283e',.3);plum(x+73*s,y-15*s,25,'#fff6d1',.5);plum(x-9*s,y+59*s,22,'#ec7373',.15)}
 st.translate(600,817+(1-b)*47);
 for(let i of [-1,1]){rule(i*174,0,i*287,0,'#fff1ca',5);gem(i*292,0,12,'#ffe182');plum(i*158,0,21,'#b62840',.521)}
 glowText('新 年 快 乐',0,0,'900 55px '+serif,'#fff2c7','#8d2133',10)
 }
 st.restore()
}
function wipe(t){
 for(let at of [13.6,32.8,47.4,62.322]){
 let u=1-S(.014,at===47.4?.516:.378,abs(t-at));if(!u)continue;
 st.save();
 if(at===47.4||at===62.322){
 st.globalAlpha=u;st.fillStyle='#fff7db';st.fillRect(0,0,1200,900)
 }else{
 let s=at===13.6?1:-1,x=t<at?u*1620-360:1560-1920*u;
 if(s<0){st.translate(1200,0);st.scale(-1,1)}
 st.translate(x,0);st.transform(1,0,.34,1,0,0);st.fillStyle='#9a2336';st.fillRect(t<at?-1750:0,0,1750,900);
 for(let j of [-1,1]){rule(j*9,0,j*9,900,'#f6cd7b',12);rule(j*24,0,j*24,900,'#f6cd7b',3)}
 for(let j=0;j<9;j++)plum(0,j*125-49,49,j%2?'#fff3c4':'#e54e51',t*1.38)
 }
 st.restore()
 }
}
function punctuation(t){
 st.save();
 const auto=abs(view.yaw)+abs(view.pitch)+abs(view.zoom-1)<.036;
 if(auto){
 accent(285,344,t,bump(11.126,11.247,11.428,11.643,t),-2.678,.782);
 accent(927,243,t,bump(19.902,20.068,20.529,20.886,t),-.801,1.24);
 accent(793,193,t,bump(31.37,31.568,31.922,32.231,t),-.92,1.163);
 accent(602,294,t,bump(49.753,49.966,50.11,50.567,t),-1.3,.795)
 }
 let amount=bell(t,20.155,.353)+.544*bump(33.01,33.708,35.047,35.779,t)+.742*bump(42.434,43.965,45.312,45.637,t)+bell(t,45.372,.164);
 if(amount>.001){
 st.globalAlpha=cl(.779*amount);st.fillStyle='#fff8de';
 for(let j=0;j<109;j++){
 let v=j*2.39996,c=cos(v),s=sin(v),d=1.38-.485*sq(sin(j*5.12+8*t));
 st.beginPath();st.moveTo(600+c*942+s*4,415+s*781-c*4);st.lineTo(600+c*525*d,415+s*387*d);st.lineTo(600+c*942-s*4,415+s*781+c*4);st.fill()
 }}
 if(t>45.236&&t<45.526){st.globalAlpha=.507*bell(t,45.335,.063);st.fillStyle='#fff7b1';st.fillRect(0,0,1200,900)}
 let a=bump(52.808,53.54,54.884,55.776,t);
 if(a&&auto){for(let [j,x,y]of [[0,124,334],[1,624,714],[2,732,333],[3,733,578]]){
 let p=.56+.44*sin(t*7+j*4);st.globalAlpha=a*p;st.save();st.translate(x,y);st.scale(p+.35,p+.35);st.fillStyle='#ffe996';st.beginPath();st.moveTo(0,-36);st.quadraticCurveTo(2,-1,25,0);st.quadraticCurveTo(2,1,0,36);st.quadraticCurveTo(-2,1,-25,0);st.quadraticCurveTo(-2,-1,0,-36);st.fill();st.restore()}}
 st.restore()
}
const draw=t=>{
 let time=min(t,67.04);play(time);shot(time);photograph();
 st.save();st.scale(D,D);st.drawImage(r.domElement,0,0,1200,900);flurry(time);punctuation(t);
 greetings(t);if(view.sub)labelLine(t);wipe(t);st.restore();ctx.drawImage(stage,0,0)
}
const ds=await Promise.all([0,1,2,3].map(unpack));
 world();[A,M,K,Ha]=ds.map(performer);
r.domElement.addEventListener('webglcontextlost',()=>mount.dispatchEvent(new Event('lost')));
return {draw,canvas:out,snapshot:()=>new Promise(resolve=>r.domElement.toBlob(resolve,'image/png'))};
}
