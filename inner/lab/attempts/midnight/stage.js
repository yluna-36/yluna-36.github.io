export async function makeScene(mount,view,getModel) {
'use strict';
const T=THREE,PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,pow,min,max,exp}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,u)=>a+(b-a)*u,sq=x=>x*x,S=(a,b,t)=>{let u=cl((t-a)/(b-a));return u*u*(3-2*u)},bump=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t)),bell=(t,c,w)=>exp(-sq((t-c)/w)),V=(...arg)=>new T.Vector3(...arg),C=x=>new T.Color(x);
let seed=4822;function rand(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const choose=a=>a[Math.floor(rand(0,a.length))],color=(a,b,c)=>'#'+C(a).lerp(C(b),c).getHexString();
const W=Math.min(1440,Math.max(640,8*Math.floor((mount.clientWidth||860)*Math.min(2,devicePixelRatio)/8))),H=W*.75;
const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},out=canvas(W,H),stage=canvas(W,H),ctx=out.getContext('2d'),st=stage.getContext('2d'),D=W/1200;
out.setAttribute('aria-label','实时三维舞台，左右拖动调整视角');mount.replaceChildren(out);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,4/3,.15,95);
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
const hemi=new T.HemisphereLight(0xfff5e6,0xffe7e0,1.92),sun=new T.DirectionalLight(0xfff0d3,2.07);
scene.add(hemi,sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,far:58,near:.5});sun.shadow.mapSize.set(W<960?1024:2048,W<960?1024:2048);sun.shadow.bias=-.00038;sun.shadow.normalBias=.018;sun.shadow.camera.updateProjectionMatrix();
const fog=scene.fog=new T.FogExp2(0xffe9c0,.013);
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
const maps={},assets={},art=[];
function piece(name,img,x,y,w,h){let c=canvas(w,h);c.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h);let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;maps[name]=map;assets[name]=c}
function print(p,name,x,y,z,w,kind=0,h=0,flip=false){
 let tex=maps[name];h=h||w*tex.image.height/tex.image.width;
 let m=new T.MeshBasicMaterial({map:tex,alphaTest:.39,side:T.DoubleSide});let o=object(p,pl,m,x,y+h/2,z);o.scale.set(flip?-w:w,h,1);o.castShadow=kind===0||kind===1;o.receiveShadow=false;art.push([m,kind]);return o}
function softTexture(rgb='255,244,163',a=1){let cv=canvas(128,128),c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);for(let [i,v] of [[0,1],[.18,.72],[.45,.25],[.8,.035],[1,0]])g.addColorStop(i,'rgba('+rgb+','+v*a+')');c.fillStyle=g;c.fillRect(0,0,128,128);let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex}
const soft=softTexture(),shade=softTexture('47,20,22',.93);
function shadow(p,x,y,z,w,d,op=.72){let m=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:op}),o=object(p,pl,m,x,y,z,false);o.scale.set(w,d,1);o.rotation.x=-PI/2;return o}
function glow(p,x,y,z,w,col,op){let o=place(new T.Sprite(new T.SpriteMaterial({map:soft,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:op})),p,x,y,z);o.scale.setScalar(w);return o}
function projected(node,x=0,y=0,z=0){const q=node.localToWorld(V(x,y,z)).project(cam);return [(q.x+1)*600,(1-q.y)*450]}
function cutStar(r,inner=.52){return shape(Array.from({length:10},(_,i)=>[sin(PI*i/5)*r*(i%2?inner:1),cos(PI*i/5)*r*(i%2?inner:1)]))}

const corn=0x3454a4,ink=0x182956,rose=0xf26b97,ice=0x9bdbf4,white=0xfff6eb,biscuit=0xdf965d,tan=0x996046,berry=0xbb375b,lapis=0x293774;
const B=basic,brass2=metal(0xe5a948),cream=B(0xffecaa),neon=B(0x88e4ff),pinkLamp=B(0xff91ac),snow=mat(0xd8ebff);
let K,N,handheld,clockHands=[],doorPanels=[],bulbs=[],baubles=[],repeating=[],flakes=[],parcel,blanket,displayBoard;
const mod=(t,m)=>(t%m+m)%m,spin=(x,y,u)=>[x*cos(u)-y*sin(u),y*cos(u)+x*sin(u)];
function ramp(t,a,b,w){let u=cl(t-a,0,b-a),d=b-a;return (u<w?u*u/(2*w):u>d-w?d-w-(d-u)*(d-u)/(2*w):u-w/2)/(d-w)}
function hop(t,a,b){let u=cl((t-a)/(b-a));return 4*u*(1-u)}
const tint=(m,b,f)=>C(m).lerp(C(b),f);
function lathe(p,points,y,m,flat=.79,segments=44){let o=object(p,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),segments),m,0,y,0);o.scale.z=flat;return o}
function label(p,x,y,z,w,h,txt,bg,fg,fs=68){
 let k=canvas(Math.round(w/h*122),122),c=k.getContext('2d');c.fillStyle=bg;c.beginPath();c.roundRect(1,1,k.width-2,120,14);c.fill();
 c.font='800 '+fs+'px "PingFang SC","Heiti SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.fillText(txt,k.width/2,64,k.width-14);
 let m=new T.CanvasTexture(k);m.colorSpace=T.SRGBColorSpace;let a=object(p,pl,new T.MeshBasicMaterial({map:m,alphaTest:.31}),x,y,z,false);a.scale.set(w,h,1);return a
}
function tube(p,pts,rad,m){let path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return object(p,new T.TubeGeometry(path,36,rad,7,false),m)}
function gift(p,x,y,z,s,color,ribbon){
 let a=group(p,x,y,z);a.scale.setScalar(s);
 rr(a,0,.465,0,1.15,.93,.87,.049,color,.022);rr(a,0,.907,0,1.205,.177,.927,.042,color,.022);
 box(a,0,.501,0,.167,1.01,.936,ribbon);box(a,0,.488,.002,1.167,.149,.91,ribbon);
 for(let i of [-1,1])tube(a,[[0,1,0],[.28*i,1.19,0],[.33*i,1.081,0],[0,1,.01]],.044,ribbon);
 ball(a,0,1.029,0,.097,.081,.097,ribbon);return a
}
function festoon(x1,y,x2,z,d,n){
 let verts=[];for(let i=0;i<=n;i++){let u=i/n,off=d*4*u*(1-u),x=mix(x1,x2,u);verts.push([x,y-off,z]);
 let o=ball(scene,x,y-off-.077,z,.053,.079,.053,[pinkLamp,neon,cream,cream][i%4],false);let gl=glow(scene,x,y-off-.081,z+.05,.51,i%3?0xffc268:0xff80c4,.6);bulbs.push([gl,i+x1])}tube(scene,verts,.012,ink)
}
function dial(x,y,z,size){
 let a=group(scene,x,y,z);a.scale.setScalar(size);rod(a,0,0,0,1,.136,brass,'z',true);rod(a,0,0,.08,.936,.09,cream,'z',true);ring(a,0,0,.13,.875,.018,rich);
 for(let i=0;i<12;i++){let b=group(a);b.rotation.z=i*PI/6;box(b,0,.749,.134,i%3===0?.071:.038,.163,.023,ink)}
 let hour=group(a),minute=group(a),second=group(a);box(hour,0,.198,.158,.078,.46,.029,ink);box(minute,0,.297,.183,.049,.63,.029,corn);box(second,0,.266,.208,.029,.807,.028,berry);rod(a,0,0,.237,.065,.046,brass,'z');clockHands.push([hour,minute,second]);return a
}
function pine(x,z,h){
 let a=group(scene,x,0,z);a.scale.setScalar(h);rod(a,0,.17,0,.062,.32,0x643846);
 for(let i=0;i<3;i++){let u=.363+.211*i,R=.34-.061*i;
 object(a,new T.ConeGeometry(R,.445,12),i===0?0x245166:0x207078,0,u,0);
 object(a,new T.ConeGeometry(R*.921,.391,12),snow,0,u+.058,0);
 for(let j=0;j<5;j++){let an=TAU*j/5+i;ball(a,cos(an)*R*.856,u-.126,sin(an)*R*.856,.028,.03,.028,j%2?brass:rose,false)}}
}
function instance(){
 let map=new Map();for(let a of scene.children.slice()){
  if(!a.isMesh||a.material.map||![cube,ballGeo,pipeGeo].includes(a.geometry)||a.userData.moving)continue;
  let key=a.geometry.uuid+a.material.uuid;a.updateMatrix();if(!map.has(key))map.set(key,[a,[]]);map.get(key)[1].push(a.matrix.clone());scene.remove(a)}
 for(let [m,arr] of map.values()){let a=new T.InstancedMesh(m.geometry,m.material,arr.length);arr.forEach((b,i)=>a.setMatrixAt(i,b));a.castShadow=m.castShadow;a.receiveShadow=m.receiveShadow;scene.add(a)}
}

const pseudo=i=>{let n=sin(i*158.73643+.212)*43582.212;return n-Math.floor(n)};
function path(c,pts,fill,stroke,l=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}}
function ellipse(c,x,y,w,h,color,stroke,line=1){c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}}
function grad(c,x,y,x1,y1,...colors){let g=c.createLinearGradient(x,y,x1,y1);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function halo(c,x,y,r,op=1,rgb="255,188,79"){
 if(op<=.001||r<.1)return;
 let g=c.createRadialGradient(x,y,0,x,y,r);for(let [p,a] of [[0,.91],[.18,.48],[.55,.12],[1,0]])g.addColorStop(p,'rgba('+rgb+','+(a*op)+')');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function flash(c,x,y,r,p='#fff4c3',a=0){c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);c.beginPath();c.moveTo(0,-1.32);for(let i=0;i<4;i++){c.quadraticCurveTo(.084,-.102,1,0);c.rotate(PI/2)}c.closePath();c.fillStyle=p;c.fill();c.restore()}
const texture=canvas(480,360),tx=texture.getContext('2d');{
 let d=tx.createImageData(480,360);for(let i=0;i<d.data.length;i+=4){let s=pseudo(i+2)*255;d.data[i]=d.data[i+1]=d.data[i+2]=s;d.data[i+3]=255}tx.putImageData(d,0,0)
}
function sparks(c,x,y,t0,t,n,R,tint,gravity,life=1.05){
 if(t<t0||t>t0+life*1.42)return;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
 const u=(t-t0)/(life*(.67+pseudo(i+120)*.63));if(u>1)continue;
 let a=i*2.399+1.9*t0,r=R*(.31+.79*pseudo(i+3000)),d=r*(1-pow(1-u,2.6)),xx=x+cos(a)*d,yy=y+sin(a)*d+gravity*u*u;
 c.globalAlpha=cl((1-u)*1.42);let k=(1-u)*.83+.17;
 if(n>44){let dl=r*pow(1-u,1.8)*.178;path(c,[[xx,yy],[xx-cos(a)*dl,yy-sin(a)*dl-6*u]],null,tint,1.92*k)}
 if(i%4===0)flash(c,xx,yy,8*k,tint,i+u);else ellipse(c,xx,yy,3*k,3*k,tint);halo(c,xx,yy,11*k,.44)
 }c.restore()
}
function textLine(c,str,x,y,size,fill,space=2,stroke=null){
 let k=[...str],w=(size+space)*(k.length-1);c.save();c.font='900 '+size+'px "Songti SC","STSong","Noto Serif CJK SC",serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 for(let i=0;i<k.length;i++){let px=x-w/2+(size+space)*i;
 if(stroke){c.strokeStyle=stroke;c.lineWidth=2.3;c.strokeText(k[i],px,y)}
 c.fillStyle=typeof fill==='function'?fill(i):fill;c.fillText(k[i],px,y)}c.restore()
}

async function load(){
 const a=new Image();a.src='./campus.png';await a.decode();
 piece('campus',a,13,27,766,471);piece('tower',a,813,0,691,498);piece('shelf',a,730,504,766,515);piece('tree',a,147,499,459,522);

}
function environment(){
 hemi.color.set(0xfff5fc);hemi.groundColor.set(0xd5d7ff);hemi.intensity=2.18;
 sun.color.set(0xfff1df);sun.intensity=1.89;fog.color.set(0x829ee1);fog.density=.015;
 let tileA=[0xe5b184,0xf3c69e,0xf0bc91,0xe7b07d],tileB=[0xa6bfde,0xb7cce9,0xc2d5f1,0xc2d3ed],tileC=[0x99b2d9,0x8ba1ce,0x91abd5];
 box(scene,12,-.39,-.33,49,.66,5.85,ink);
 for(let j=0;j<9;j++)for(let i=-8;i<30;i++){
 let x=(i+j%2*.5)*1.205;
 box(scene,x,-.042,2.054-.614*j,1.199,.084,.603,choose(x<4.3?tileA:x<15?tileB:tileC))}
 box(scene,12,-.164,2.442,49,.286,.253,corn);box(scene,12,-.32,2.47,49,.039,.264,neon);box(scene,12,-.526,2.4,49,.25,.28,ink);
 const back=-3.03;
 // large window bays temper the light on the walkway
 for(let [x,w] of [[-3.69,7.42],[3.9,1.64]]){
 box(scene,x,3.21,back,w,6.6,.23,0x91bbce);box(scene,x,.457,back+.094,w,1.04,.168,0x284b6c);
 for(let y of [.18,.98,4.98])box(scene,x,y,back+.21,w,.076,.135,brass)}
 for(let [x,w] of [[1.54,3.1],[9.9,10.98]]){
 for(let h of [.13,.44,3.79,4.99,5.14])box(scene,x,h,back,w,.142,.24,0x455c8a);
 box(scene,x,4.99,back+.128,w,.045,.05,neon);
 for(let t=0;t<=Math.round(w/1.58);t++){let u=x-w*.5+t*w/Math.round(w/1.58);box(scene,u,2.69,back,.078,5.38,.167,0x454f76)}
 for(let u of [x-w*.5,x+w*.5]){box(scene,u,2.98,-2.79,.27,6,.536,corn);box(scene,u,2.64,-2.49,.08,5.26,.05,neon)}
 }
 box(scene,9.92,5.57,-2.3,11.02,1.27,1.08,corn);
 for(let i=0;i<3;i++){let x=4.45+i*3.62;box(scene,x+1.8,5.09,-1.7,3.07,.081,.12,cream);festoon(x,4.95,x+3.63,-2.27,.56,10)}
 // sliding door of the reflection room
 let p=group(scene,-1.727,0,-2.438);
 rr(p,0,1.966,0,2.93,4.23,.24,.18,ink,.052);rr(p,0,1.87,.116,2.63,3.75,.09,.17,0x131736,.028);
 for(let i of [-1,1]){box(p,1.32*i,1.97,.242,.072,3.83,.085,brass);box(p,1.225*i,1.95,.249,.025,3.61,.048,neon)}
 label(p,-.344,4.216,.08,1.747,.487,'反 省 室','#233769','#fff8d3',73);
 for(let i of [-1,1]){
 let q=group(p,i*.607,0,1.393);rr(q,0,1.835,0,1.202,3.651,.138,.053,0x4572a6,.025);
 rr(q,0,2.501,.096,.77,1.42,.05,.27,0x202e64,.017);rr(q,0,2.523,.133,.629,1.262,.032,.197,0x9fe1f6,.013);
 for(let j=0;j<3;j++)box(q,0,.45+j*.135,.08,.69,.056,.056,0x213063);box(q,-i*.493,1.48,.083,.092,.482,.083,brass);
 doorPanels.push([q,i])}
 print(scene,'shelf',-4.89,0,-1.54,3.48,3);print(scene,'shelf',3.324,0,-1.91,3.07,3);
 dial(-4.249,3.747,-2.363,.624);
 // a busy winter night at the teacher's desk
 let desk=group(scene,1.097,0,-1.319);rr(desk,0,.997,0,3.641,.161,1.03,.06,0x935840);
 for(let u of [-1.481,1.481])box(desk,u,.485,0,.163,.97,.781,ink);
 box(desk,0,.624,-.142,3.04,.56,.147,0x264779);
 for(let j=0;j<3;j++){let x=-1.171+j*.726;
 for(let i=0;i<[7,3,5][j];i++)rr(desk,x+rand(-.036,.036),1.129+i*.085,0,.684,.085,.47,.023,choose([ivory,white,0xfff3e9,0xe2e4ef]),.009).rotation.y=rand(-.21,.21)}
 let lamp=group(desk,1.245,1.095,-.017);rod(lamp,0,.047,0,.214,.08,rich);beam(lamp,[0,0,0],[.116,.587,0],.042,brass);beam(lamp,[.116,.587,0],[-.29,.918,0],.038,brass);
 let cap=object(lamp,new T.CylinderGeometry(.124,.344,.343,32),berry,-.309,.84,0);cap.rotation.z=-.42;
 ball(lamp,-.376,.705,0,.12,.125,.12,cream);glow(lamp,-.402,.695,.06,1.32,0xffc469,.62);place(new T.PointLight(0xffb359,2.83,3.84),lamp,-.64,.55,.41);
 festoon(-6.3,5.18,4.4,-1.59,.539,25);
 // mechanical pencil pot, paper garland and a small rug
 let rug=rod(scene,.792,.004,0,1.83,.012,0x75436b,'y',true);rug.scale.z=1.09;
 let edge=ring(scene,.792,.014,0,1.76,.023,lightGold);edge.rotation.x=PI/2;edge.scale.y=.577;
 // academy seen at a distance, with a deep second row
 for(let [k,x,z,w] of [['tower',.2,-18,15],['campus',13.4,-17.5,17.3],['campus',-11,-9.91,11.6],['campus',3.58,-10.3,11.8],['campus',14.75,-9.8,11.45],['tower',24.55,-11.62,13.55],['campus',36,-11,12.72]]){
 let o=print(scene,k,x,-.76,z,w,2,0,x>10&&k==='campus');o.material.color.set(z< -14?0xadc0ee:0xe5ebff)}
 dial(24.609,4.987,-11.465,.932);dial(.263,5.612,-17.858,1.064);
 for(let i=0;i<26;i++){let x=i*1.729-7;let o=box(scene,x,0,-26,rand(1.36,2.01),rand(4.15,11.15),1.458,choose([0x213a76,0x5266b1,0x26376f]));o.castShadow=false}
 // glass bridge, hallway cabinets and wayfinding
 let vending=group(scene,6.475,0,-1.519);rr(vending,0,1.375,0,1.928,2.75,.96,.116,0x4e609f,.043);rr(vending,0,1.944,.512,1.644,1.242,.095,.049,0xbdddf2);
 for(let i=0;i<3;i++){box(vending,0,1.449+i*.36,.677,1.56,.046,.214,ink);
 for(let j=0;j<6;j++){let x=-.616+j*.248,y=1.623+i*.36;rod(vending,x,y,.66,.075,.247,choose([rose,ice,ivory,berry]));rod(vending,x,y+.133,.66,.056,.04,white)}}
 label(vending,-.219,1.1,.519,1.11,.244,'SODA','#36498b','#fffdf0',76);
 rr(vending,0,.466,.503,1.349,.324,.142,.046,ink);
 for(let j=0;j<3;j++)rod(vending,.425+j*.145,1.1,.56,.056,.07,j?pinkLamp:neon,'z');
 for(let i=0;i<6;i++){let p=group(scene,11.77+i*.46,0,-2.13);rr(p,0,1.091,0,.452,2.182,.619,.031,choose([0x7d97bc,0x7e9cc5,0x879dbf]),.012);
 for(let j=0;j<3;j++)box(p,0,1.839+j*.065,.317,.236,.027,.019,ink);box(p,-.125,1.071,.33,.06,.194,.054,lightGold)}
 label(scene,13.02,2.859,-2.01,2.413,.432,'天台   ➜','#245378','#fffdf6',74);
 // roof terrace
 for(let x=15;x<34;x+=1.67){box(scene,x,.661,-2.415,.097,1.319,.097,corn);ball(scene,x,1.317,-2.415,.074,.074,.074,cream)}
 for(let y of [.317,1.167])box(scene,24,y,-2.416,18,.057,.083,corn);
 for(let i=0;i<29;i++)ball(scene,14.8+i*.62,-.16,-2.38,.85,rand(.194,.384),.77,snow,false);
 for(let [x,z,h] of [[8.39,-4,2.15],[10.3,-4,2.73],[17.11,-3.41,2.07],[26.24,-3.81,2.61],[27.55,-3.25,3.24],[28.86,-3.65,1.99],[22.3,-4.13,1.55]])pine(x,z,h);
 for(let x of [9.67,16,27.19]){let q=print(scene,'tree',x,0,-1.614,x===9.67?3.18:3.97,0);shadow(scene,x,.03,-1.545,4,1.32)}
 for(let x of [15.37,19.85,24.33,28.81]){
 rod(scene,x,2.344,-2.235,.055,4.68,ink);rod(scene,x,1.42,-2.235,.085,2.84,corn);
 ball(scene,x,4.739,-2.235,.136,.132,.139,cream);glow(scene,x,4.746,-2.218,.759,0xffff99,.61);
 if(x<28)festoon(x,4.666,x+4.48,-2.221,.74,14)}
 for(let [x,y,z,s,co] of [[-4.9,0,.8,.82,rose],[4,.01,-1.31,.66,corn],[8.51,0,-1.45,.69,rose],[10.47,0,-1.19,.54,corn],[14.687,0,.59,.439,berry],[15.326,0,-1.437,.824,rose],[26.528,0,-1.553,.791,corn],[25.56,0,-.429,.625,rose],[26.61,0,-.39,.887,lapis]])gift(scene,x,y,z,s,co,brass);
 parcel=gift(scene,18.97,0,1.239,2.068,0x367cb6,lightGold);parcel.scale.y=2.11;
 shadow(scene,18.97,.021,1.24,3.63,1.99);gift(scene,19.985,0,1.68,.789,0xe47592,ivory);
 const seal=ext(parcel,0,.5,.48,cutStar(.165,.55),.052,basic(0xffedd1),.008);seal.rotation.z=.143;
 // foreground drifts and fairy lights
 for(let i=0;i<42;i++){let x=-6+1.06*i;
 if(x>14.8){ball(scene,x,-.127,2.149,.92,rand(.139,.247),.42,snow,false)}
 box(scene,x,-.386,2.62,.675,.067,.054,i%3?cream:neon,false)}
 for(let [x,z] of [[-4.61,2.06],[4.811,2.05],[11.18,2.19],[13.45,2.18],[26.8,2.19],[27.13,2.22]]){
 let p=group(scene,x,.024,z);box(p,0,.158,0,1.234,.32,.47,0x445984);
 for(let k=0;k<8;k++){let u=rand(-.487,.486);ball(p,u,.344,rand(-.137,.107),.223,rand(.146,.35),.173,choose([0x1f795c,0x286754,0x2d8276]));ball(p,u,.413,.143,.073,.077,.065,k%2?red:brass)}
 }
 for(let i=0;i<425;i++){
 let a=ball(scene,0,0,0,1,1,1,i%3?B(0xefefff):B(0xa1ddff),false);a.userData.moving=true;a.scale.setScalar(rand(.012,.044));flakes.push([a,rand(-9,37),rand(0,10),rand(-10,-3.4),rand(.49,1.22),rand(0,9)])}
 place(new T.PointLight(0xffab74,3.57,5.77),scene,-.55,3.53,2.55);place(new T.PointLight(0x8deafa,3.2,6),scene,10,2.59,2.52);place(new T.PointLight(0xffb9d6,3.65,6),scene,20.86,3.37,1.71);
 instance()
}

async function unpack(k){
 const buf=await getModel(k?'koyuki':'noa');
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
 let m=shell.material=new T.MeshLambertMaterial({color:k?0x8b4b62:0x47496b,side:T.BackSide,depthWrite:false,transparent:true,opacity:.77});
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
function placeActor(d){
 let {actor,meshes,bones,acts,k}=d;
 let root=group(scene),jt=group(root);jt.add(actor);actor.scale.setScalar(k?2.69:3.03);
 const face=bones.Bip001_Head;
 let ringMesh;
 for(let o of meshes){
   const m=o.material;
   if(/Weapon|Pillow|Skill_Dice|_Prop/.test(m.name)){o.visible=false;continue}
   if(/Halo/.test(m.name))ringMesh=o;
   if(/_Hair$|_Body$|_Face$/.test(m.name))silhouette(o,m.name,k);
   o.material=toonMaterial(m);
   o.castShadow=!/Halo|Eye|Mouth/.test(m.name);
   o.receiveShadow=false
 }
 // Find a face-on angle for a readable hover in the reveal.
 const haloRest=ringMesh.position.clone(),haloRot=ringMesh.quaternion.clone(),haloSize=ringMesh.scale.clone();
 pose(d,'Cafe_Idle',.161);
 const haloFace=ringMesh.getWorldQuaternion(new T.Quaternion());
 d.mixer.stopAllAction();
 let contact=shadow(scene,0,.019,0,1.96,.856,.86);
 let actions=['Cafe_Idle','Cafe_Reaction','Cafe_Walk',...(k?['Formation_Pickup']:[])];
 for(let name of actions){let a=acts[name];a.play();a.paused=true;a.weight=0}
 Object.assign(d,{root,jt,face,crown:group(scene),contact,ringMesh,actions,haloRest,haloRot,haloSize,haloFace});
 return d
}
function props(){
 // A little tabletop console, with a three star clear animation.
 let foot=group(scene,-.19,0,1.429);foot.rotation.y=-.24;
 rod(foot,0,.09,0,.445,.133,ink,'y',true);rod(foot,0,.465,0,.096,.789,brass);
 rod(foot,0,.862,0,.592,.121,ink,'y',true);rod(foot,0,.921,0,.6,.037,brass,'y',true);
 handheld=group(foot,0,1.19,0);
 rr(handheld,0,0,0,.836,.506,.151,.07,ink);rr(handheld,0,.01,.087,.535,.368,.028,.024,0x315594,.007);
 for(let j of [-1,1]){
 rr(handheld,.39*j,0,.02,.184,.491,.157,.07,j<0?ice:rose);
 rod(handheld,.392*j,.09,.109,.055,.037,ink,'z');rod(handheld,.392*j,-.054,.115,.038,.031,ivory,'z')}
 handheld.stars=[];
 for(let i=0;i<3;i++)handheld.stars.push(ext(handheld,(i-1)*.155,.023,.108,cutStar(.065),.021,cream,.005));
 handheld.rotation.x=-.177
}
function playConsole(t){for(let i=0;i<3;i++){let a=handheld.stars[i],f=mod(t,4.02);a.scale.setScalar(.45+.55*S(.331+i*.83,.644+i*.83,f)+.24*bell(f,.64+i*.83,.113));a.rotation.z=.187*sin(6*t+i*1.04)}}
function act(d,t) {
 let {k,actor,jt,root,contact,acts,actions,ringMesh,crown,mixer,bones}=d;
 const x=route(k,t),cover=k?bump(14.48,15.195,21.223,21.829,t):0;
 const go=bump(k?6.817:7.29,k?7.54:7.97,14.157,14.891,t);
 const go2=bump(k?21.495:21.622,k?21.945:22.007,23.517,24.124,t);
 const search=k?0:bump(15.793,16.261,18.994,19.51,t);
 const enter=k?0:bump(4.991,5.361,5.994,6.424,t);
 const step=k?0:bump(26.126,26.481,26.667,27.0,t);
 let walk=cl(go+go2+search+enter+step);
 let tumble=k?bump(5.934,6.118,6.55,6.854,t)+bump(21.367,21.618,22.045,22.307,t):0;
 let reaction=k?bump(1.22,1.844,4.283,4.823,t)+bump(22.941,23.437,25.445,26.114,t)+bump(26.424,26.863,30.29,30.962,t):
   bump(5.872,6.281,6.82,7.453,t)+bump(18.965,19.409,21.149,21.797,t)+bump(22.966,23.899,30.377,31.17,t);
 let rt=k?(t<8?cl(t-1.284,0,3.067):t<26.23?5.865+.099*(t-23.578):2.81+1.783*(t-26.35)-.94*max(0,t-28.64))
    :(t<10?(t-5.911)*1.26:t<22?(3.892+(t-19.039)*1.158):((t-22.964)*1.012));
 let distance=x-(k?1.193:-1.727)+(!k?1.652*S(5.018,6.369,t)+.13*S(18.42,19.705,t):0);
 let sample={Cafe_Idle:k?(t<7?5.16+.69*t:t<23?7.86+.735*(t-14.592):8.252+.66*(t-30)):t*.911+1.37,
  Cafe_Walk:distance/(k?1.104:1.265)+.284,Cafe_Reaction:rt,Formation_Pickup:t<12?(t-5.91)*1.458:.236+(t-21.38)*1.469};
 let weights={Formation_Pickup:tumble,Cafe_Reaction:reaction*(1-tumble),Cafe_Walk:walk*(1-reaction)*(1-tumble),Cafe_Idle:(1-walk)*(1-reaction)*(1-tumble)};
 for(let name of actions){const a=acts[name];a.time=mod(sample[name],a.getClip().duration);a.setEffectiveWeight(weights[name])}
 if(d.headRest)bones.Bip001_Head.quaternion.copy(d.headRest);
 mixer.update(0);d.headRest=bones.Bip001_Head.quaternion.clone();
 const jump=k?.515*hop(t,5.938,6.794)+.698*hop(t,12.354,13.19)+.854*hop(t,21.344,22.367)+.2*hop(t,28.798,29.267):0;
 const z=k?.458-.435*cover-.578*S(14.094,14.776,t)+.614*S(22.2,23.844,t):-1.835+2.041*S(5.018,6.369,t)-.677*bump(7.04,7.774,14.49,15.104,t)+.398*S(18.43,19.68,t);
 let yaw;
 if(k){
 yaw=-.134-.546*S(4.26,5.663,t)+.75*S(6.04,6.64,t)+1.224*S(6.672,7.47,t)-.36*bell(t,10.4,.762)
   -1.542*S(14.14,14.963,t)+1.384*S(21.459,22.071,t)-2.5*S(22.787,23.603,t)+1.282*S(25.536,26.813,t)+.07*sin(3*t);
 }else{
 yaw=.05+.527*S(5.364,6.22,t)+.684*S(7.088,7.884,t)-.624*S(14.097,14.777,t)+.466*search+.637*go2-.67*S(26.201,27.804,t)+.061*sin(1.83*t)
 }
 // Turn and lean at the feet; only the locomotion clip advances the gait.
 // At a side angle let the hiding character settle on the floor behind the box.
 const behind=cover*S(.025,1.07,abs(view.azimuth));
 root.position.set(x,.017+jump-.693*cover+.674*behind,z-.55*behind);
 root.visible=k||t>4.509;jt.rotation.y=yaw;
 root.rotation.z=-.053*go-.033*go2+.08*tumble+.087*bell(t,k?23.883:20.236,.45);
 let scan=k?-.209*bell(t,5.428,.47)-.692*bell(t,10.4,.678)-.3*bell(t,18.898,.638):.229*bell(t,19.797,.62);
 let tilt=k?.176*bell(t,24.393,.683):-.225*bell(t,19.91,.62);
 let head=bones.Bip001_Head;
 if(Math.abs(scan)+Math.abs(tilt)>.0001){
  let rot=head.parent.getWorldQuaternion(new T.Quaternion());
  let turn=new T.Quaternion().setFromEuler(new T.Euler(k?0:-.155*bell(t,20.09,.565),scan,tilt,'YXZ'));
  head.quaternion.premultiply(rot.clone().invert().multiply(turn).multiply(rot))
 }
 contact.position.set(x,.025,z);contact.material.opacity=.831-.643*jump;contact.visible=root.visible;
 ringMesh.position.copy(d.haloRest);ringMesh.quaternion.copy(d.haloRot);ringMesh.scale.copy(d.haloSize);
 actor.updateWorldMatrix(true,true);
 if(k){
  const lift=bump(15.924,17.417,21.31,21.814,t);
  const anchor=ringMesh.getWorldPosition(V());
  const settle=bell(t,17.38,.215);
  const target=V(x-.49+.091*sin(t*4.32),3.104+.067*sin(t*4.33)+.151*settle,-.41);
  anchor.lerp(target,lift);
  ringMesh.position.copy(ringMesh.parent.worldToLocal(anchor));
  const q=ringMesh.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.112,.02,.12*sin(4*t)))).multiply(d.haloFace);
  ringMesh.quaternion.slerp(q,lift);ringMesh.scale.multiplyScalar(1+.251*lift);
  ringMesh.updateWorldMatrix(false,false);
 }
 // Anchor the reveal to the moving halo rather than a screen-space estimate.
 if(ringMesh.isSkinnedMesh)ringMesh.computeBoundingSphere();
 let center=ringMesh.geometry.boundingSphere;
 if(!center){ringMesh.geometry.computeBoundingSphere();center=ringMesh.geometry.boundingSphere}
 crown.position.copy((ringMesh.boundingSphere||center).center).applyMatrix4(ringMesh.matrixWorld);
 return x
}

function route(k,t){
 if(k)return 1.193+17.679*ramp(t,6.94,14.809,.653)+3.092*ramp(t,21.37,22.692,.438)+1.924*ramp(t,22.82,23.98,.328);
 return -1.727+.564*ramp(t,5.03,6.33,.422)+16.271*ramp(t,7.417,14.726,.747)+1.448*ramp(t,15.79,19.41,.617)+5.166*ramp(t,21.588,24.055,.528)+.471*ramp(t,26.14,26.984,.274)
}

function playProps(t){playConsole(t);
 for(let [p,i] of doorPanels)p.position.x=i*(.606+1.183*bump(4.319,5.197,6.246,7.651,t));
 for(let [h,m,s] of clockHands){let ts=t-25.337;h.rotation.z=-ts*TAU/43200;m.rotation.z=-ts*TAU/3600;s.rotation.z=-(Math.floor(ts)+S(.84,1,mod(ts,1)))*TAU/60}
 for(let [gl,a]of bulbs)gl.material.opacity=.475+.201*sin(a+3.35*t);
 for(let [a,x,y,z,v,p]of flakes){a.position.set(x+.457*sin(t*.89+p),mod(y-v*t,10)-.66,z+.275*cos(t*1.33+p))}
}

function sceneStep(t){
 let x=act(K,t),n=act(N,t);playProps(t);
 let mid=(x+n)/2;let focus=bump(1.36,2.945,3.926,5.31,t),chase=bump(6.98,8.355,13.977,15.329,t),hiding=bump(14.359,15.917,17.472,19.661,t),tip=bump(18.456,19.867,20.914,22.613,t),jump=bump(21.129,21.719,22.48,23.56,t),final=bump(23.271,24.312,25.272,26.895,t),cheer=bump(27.889,29.579,30.124,31.399,t);
 let cx=mid+.79*(1-S(1.4,3.066,t))+1.225*focus+.551*chase+.286*hiding+.331*tip+.464*jump+.077*sin(t*1.57);
 let cy=3.124+.385*cos(.787*t)-.263*focus+.66*chase-1.515*hiding-.586*tip-.845*final+.622*bell(t,26.69,1.25);
 let cz=10.901-2.451*focus+1.12*chase-.52*hiding-2.08*tip+.851*jump-1.495*final+2.417*bell(t,26.916,1.05)+.221*cos(t*1.72);
 let ty=1.746-.082*focus+.14*chase+.122*sin(.9*t)-.329*hiding+.341*tip+.344*jump+.489*bell(t,26.79,.908)-.171*cheer;
 if(t<5.01){cx+=.481*(1-S(3.721,5.01,t))}
 if(t>28.617){cx+=.139*S(28.617,30.381,t)}

 const a=view.azimuth,e=view.elevation,dx=.581*sin(t*.986)-.981*tip;
 const radius=Math.hypot(dx,cz,cy-ty),pitch=Math.atan2(cy-ty,Math.hypot(dx,cz))+e;
 const yaw=Math.atan2(dx,cz)+a;
 cam.position.set(cx+radius*cos(pitch)*sin(yaw),ty+radius*sin(pitch),radius*cos(pitch)*cos(yaw));
 cam.lookAt(cx,ty,0);cam.updateMatrixWorld();
 sun.position.set(cx-4.66,11.53,8.51);sun.target.position.set(cx,0,-1.56);
 sun.intensity=1.959-.433*S(8,14,t)+.515*bell(t,26.624,1.069);hemi.intensity=2.113+.109*sin(t*.535);
 return {x,n,cx,cy}
}
function sky(c,t,{cx}){
 c.fillStyle=grad(c,0,0,0,770,'#101742','#244aa2','#8287da','#e6bbdd');c.fillRect(0,0,1200,900);
 for(let j=0;j<84;j++){let x=mod(pseudo(j)*1468-cx*15.7,1468)-102,y=pseudo(234+j)*403;let r=1.35*(2.12+1.56*sin(t*2.2+j));flash(c,x,y,r,'#fff5d4')}
 let x=1256-cx*13.52,y=154+11*sin(.57*t);
 halo(c,x,y,163,.621,'255,229,188');ellipse(c,x,y,56,56,'#fff1c3');ellipse(c,x-16,y,14,10,'#f2d5a277');ellipse(c,x+18,y+22,13,11,'#f2d5a291');
}

function comic(c,x,y,u,s,co,r=0){
 c.save();c.translate(x,y);c.rotate(r);c.scale(u,u);c.shadowBlur=6;c.shadowColor='#42164569';textLine(c,s,0,2,64,co,2,'#fffef8');c.restore()
}
function fx(c,t,e){
 let [kx,ky]=projected(K.face),[nx,ny]=projected(N.face),[hx,hy]=projected(K.crown);
 let alert=bump(5.808,6.052,6.64,6.932,t)+bump(21.428,21.607,22.418,22.653,t);
 if(alert)comic(c,kx+107,ky-85,alert*(.961+.098*sin(t*14)),'!!','#ff5376',.259);
 if(t>4.57&&t<5.718)for(let i=0;i<3;i++){let a=i*.52+.07,w=sin(PI*(t-4.57)/1.148);path(c,[[nx-69*cos(a),ny-72*sin(a)],[nx-(73+w*43)*cos(a),ny-(75+w*43)*sin(a)]],null,'#fff8ad',8)}
 if(t>16.97&&t<19.34){
 for(let j=0;j<3;j++){let a=.36+j*.31-t*1.28;flash(c,hx+82*cos(a),hy-25*sin(a),5+7*abs(sin(t*5+j)),'#ffb5e3',j)}}
 let name=bump(19.314,19.648,20.988,21.296,t);
 if(name>0){c.save();c.globalAlpha=name;c.strokeStyle='#fff0a2';c.lineWidth=5;c.beginPath();c.ellipse(hx,hy,92+8*sin(t*6.945),62,.037,0,TAU);c.stroke();flash(c,hx+84,hy-36,18,'#ffefaa',.231);c.restore()}
 let run=bump(7.151,7.849,14,14.396,t);
 if(run>0){
 for(let i=0;i<9;i++){let v=mod(t*1.86+pseudo(i),1);let x=1200*(1-v);let y=219+468*pseudo(i+71);c.globalAlpha=.49*run*4*v*(1-v);if(x<kx-165||x>kx+146)path(c,[[x,y],[x+49+64*pseudo(i),y]],null,'#f5faff',3);c.globalAlpha=1}
 }
 if(t>24.898&&t<26.139){
 let f=bump(24.908,25.031,25.958,26.134,t),hit=bell(t,25.382,.118);
 c.save();c.globalAlpha=f;c.translate(600,92);c.scale(.94+.115*hit,.94+.115*hit);
 c.shadowBlur=19;c.shadowColor='#183070';c.fillStyle='#132557ed';c.beginPath();c.roundRect(-211,-47,422,94,42);c.fill();c.strokeStyle='#ffe5a3';c.lineWidth=3;c.stroke();c.shadowColor='transparent';
 c.font='bold 62px "Menlo",monospace';c.fillStyle=t>=25.333?'#ffe078':'#fff6dd';c.textAlign='center';c.textBaseline='middle';c.fillText(t>=25.333?'00:00:00':'23:59:59',0,5);
 for(let v of [-1,1])flash(c,178*v,0,11+6*hit,'#ffe49a');c.restore()
 }
 if(t>24.55){
 const hits=[[25.333,212,241,187,'#f4aa46'],[25.594,829,206,181,'#fc8eb6'],[26.476,489,183,149,'#6ad6ff'],[27.109,1058,296,149,'#ffbc58'],[27.511,175,164,159,'#ff85a8'],[28.13,912,177,137,'#8dc5ff'],[28.596,226,201,185,'#feca80'],[29.177,935,186,197,'#fb8dd1'],[30.875,404,247,124,'#73b9ff']];
 for(let [a,x,y,r,col] of hits){sparks(c,x-17*(t-a),y,a,t,106,r,col,72,1.41)}
 let k=bump(24.984,25.376,26.176,26.422,t);
 if(k){c.save();c.globalAlpha=.51*k;c.globalCompositeOperation='screen';halo(c,600,220,336,1,'248,177,97');c.restore()}
 }
 for(let i=0;i<59;i++){
 let u=mod(pseudo(i+603)*1500-e.cx*(49+70*pseudo(i+417))+15*t+16*sin(i+1.49*t),1500)-150,y=mod(pseudo(i+228)*999+t*(34+56*pseudo(i+797)),999)-45;
 let o=S(5.46,15.11,e.cx);c.globalAlpha=(.1+.65*o)*(.7+.29*cos(i+2.86*t));let rr=1.7+3.85*pseudo(i+964);
 ellipse(c,u,y,rr,rr,'#fafaff');halo(c,u,y,rr*3,.32,'198,221,255');c.globalAlpha=1}
 let v=c.createRadialGradient(599,434,312,600,443,803);v.addColorStop(0,'#16132b00');v.addColorStop(1,'#120d3b55');c.fillStyle=v;c.fillRect(0,0,1200,900);
}

const verses=[
[2.059,4.271,'老师，最后一局嘛！',1],[4.344,5.872,'优香，找到她了',2],[5.971,7.397,'诺、诺亚前辈？！',1],
[7.628,9.719,'跨年夜的捉迷藏',0],[9.866,12.078,'再撑十几秒……',1],[12.16,14.474,'就能跑到明年啦！',1],
[14.786,17.181,'这下找不到了吧',1],[17.495,19.162,'小雪？',2],[19.285,21.338,'光环露出来了哦',2],
[21.493,22.841,'呜哇？！',1],[23.038,24.916,'还要写反省书吗……',1],[26.117,27.919,'那就算去年的事吧',2],
[28.046,29.968,'新年快乐！',0]];
function caption(c,t){
 for(let [a,b,str,type] of verses){if(t<a||t>b)continue;
 let u=S(a,a+.134,t),v=S(b-.138,b,t),h=86,w=str.length*58+72,L=w/2;
 c.save();c.translate(600,92-17*(1-u)+4*v);c.globalAlpha=u*(1-v);c.rotate(-.012+.008*sin(2*t));
 c.scale(.932+.068*u,.924+.076*u);c.shadowColor='#141e506b';c.shadowOffsetY=8;c.shadowBlur=14;
 path(c,[[-L,-44],[-.52*L,-46],[.03*L,-44],[.56*L,-46],[L,-42],[L-1,3],[L+1,44],[L*.51,42],[L*.03,45],[-L*.58,42],[-L,46],[-L+2,0]],grad(c,0,-47,0,44,'#fff0d7','#fffcf8','#fff7e9'));c.shadowColor='transparent';
 let colors=['#bd7921','#db577f','#406fba'],v1=(t-a)/(b-a-.105)*str.length;
 textLine(c,str,0,3,54,i=>i<v1?colors[type]:'#192648',4);
 if(type){let color=type===1?'#df658b':'#587ac0';c.save();c.translate(-L+15,-45);c.rotate(-.062);c.fillStyle=color;c.beginPath();c.roundRect(-46,-17,92,36,10);c.fill();textLine(c,type===1?'小雪':'诺亚',0,1,25,'#ffffff',4);c.restore()}
 c.restore()}
}

function rimPath(c,x,y,w,h,bend){c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x,y+bend,x+w,y);c.lineTo(x+w,y+h);c.quadraticCurveTo(x,y+h+bend,x-w,y+h);c.closePath()}
function globe(c,t,zoom){
 let close=t>20,p=zoom,sc=1+2.09*p,R=330*sc,X=600,Y=366+85*p;
 c.save();
 // a dark, glowing tabletop and tiny gilded flecks
 c.fillStyle=grad(c,0,0,0,900,'#17163d','#1e4289','#316e9d','#345980');c.fillRect(0,0,1200,900);
 for(let i=0;i<44;i++){
 let x=pseudo(i)*1220,y=pseudo(i+76)*610,h=.2+.16*sin(t*1.4+i);halo(c,x,y,18+61*pseudo(i+333),h,'252,181,78');if(i%3)flash(c,x,y,4+7*pseudo(i+88),'#efc275',.2*t)}
 c.save();c.translate(600,400);c.scale(sc,sc);c.translate(-600,-400);
 c.fillStyle=grad(c,0,572,0,920,'#718bc2','#9fc0ed','#4862a2');c.fillRect(-10,559,1220,371);
 for(let i=0;i<55;i++){let y=560+pseudo(i+31)*334;ellipse(c,1300*pseudo(i+68),y,77+101*pseudo(i+161),.77,'rgba(89,37,14,0.18)')}
 let draw=(k,x,y,w)=>{let im=assets[k];c.drawImage(im,x,y,w,w*im.height/im.width)};
 c.shadowColor='#111533ab';c.shadowBlur=16;c.shadowOffsetY=13;
 draw('tree',-12,124,415);draw('tower',798,155,595);c.shadowColor='transparent';
 let cx=1097,cy=333;
 ellipse(c,cx,cy,34,34,'#ffe9ad','#ca862a',3);
 for(let j=0;j<12;j++){let a=j*TAU/12;ellipse(c,cx+sin(a)*29,cy-cos(a)*29,1.91,1.91,'#864626')}
 let u=t-25.33;for(let [a,d,col,r] of [[TAU*u/43200,15,'#282454',4],[TAU*u/3600,25,'#233675',3],[TAU*Math.floor(u)/60,27,'#c03854',2]])path(c,[[cx,cy],[cx+sin(a)*d,cy-cos(a)*d]],null,col,r);
 ellipse(c,cx,cy,3,3,'#dd8238');
 for(let [x,y,w] of [[64,88,27],[211,64,18],[991,116,31],[1120,55,19],[262,162,26],[942,191,19]]){
 path(c,[[x,-3],[x,y]],null,'#fbce79',3);flash(c,x,y,w,'#fff0ab',.194*sin(3*t+x));halo(c,x,y,67,.6,'255,196,86')}
 ellipse(c,592,787,461,81,'#47230d60');ellipse(c,602,784,436,74,'#63320f8f');ellipse(c,600,774,404,68,'#f6d89d');ellipse(c,600,772,386,63,'#9c5428');
 for(let [x,y,w,v] of [[0,617,154,'#dc6e9b'],[131,684,118,'#517adb'],[1011,624,155,'#4275bb'],[1088,706,103,'#fb87aa']]){
 c.fillStyle=v;c.fillRect(x,y,w,w*.79);c.fillStyle='#f2bd63';c.fillRect(x+w*.45,y,w*.111,w*.79);c.fillRect(x,y+w*.275,w,w*.111);
 c.fillStyle=v;c.fillRect(x-4,y-7,w+8,18);ellipse(c,x+w*.385,y-14,w*.121,10,null,'#ffda8b',6);ellipse(c,x+w*.625,y-14,w*.121,10,null,'#ffda8b',6);flash(c,x+w/2,y-8,13,'#fff5c1')
 }
 c.restore();
 c.save();c.beginPath();c.arc(X,Y,R,0,TAU);c.clip();
 let w=932+268*S(0,.44,p),h=w*.75;
 c.drawImage(stage,X-w*.5,mix(Y-h*.499,0,S(.18,.46,p)),w,h);
 // glass
 let v=c.createRadialGradient(X,Y,R*.64,X,Y,R);for(let [a,col] of [[0,'#f9deac00'],[.68,'#1332451b'],[.9,'#08364447'],[.965,'#dbfafe4d'],[1,'#eaf9ffee']])v.addColorStop(a,col);c.fillStyle=v;c.fillRect(0,0,1200,900);
 c.save();c.translate(X,Y);c.scale(sc,sc);
 for(let [a,b,l,op] of [[3.37,3.82,8,.64],[3.92,4.71,13,.58],[5.08,5.32,6,.4],[5.93,6.53,7,.67],[.28,.66,3,.79]]){c.beginPath();c.arc(0,0,315,a,b);c.lineCap='round';c.lineWidth=l;c.strokeStyle='rgba(255,255,255,'+op+')';c.stroke()}
 c.rotate(-.47);ellipse(c,-23,-281,88,17,'#ffffffe0');ellipse(c,-142,-259,18,9,'#ffffffdc');c.restore();
 c.globalAlpha=1-S(.08,.45,p);for(let i=0;i<52;i++){let x=pseudo(i+46)*2-1,y=((pseudo(i+82)*2+t*(.105+.056*pseudo(i)))%2)-1;
 if(x*x+y*y<.93){let a=X+x*R+13*cos(i+t),b=Y+y*R,s=1+pseudo(i+447)*3.7;ellipse(c,a,b,s,s,'#fff8d4');if(i%4===0)flash(c,a,b,s*2.57,'#fff3bb',.4*t)}}
 c.restore();
 c.save();c.translate(X,Y);c.scale(sc,sc);c.translate(-600,-366);
 let m=grad(c,235,0,965,0,'#1d2353','#2865ac','#3c7ed4','#334a9a','#241b58'),g=grad(c,221,0,980,0,'#894118','#ffd173','#e6983a','#ffda86','#af5c24');
 ellipse(c,600,745,355,72,m);rimPath(c,600,587,351,157,107);c.fillStyle=m;c.fill();c.lineWidth=3;c.strokeStyle='#252558';c.stroke();
 for(let [y,h] of [[585,16],[608,4],[723,5],[737,15]]){rimPath(c,600,y,355,h,109);c.fillStyle=g;c.fill()}
 rimPath(c,600,638,245,103,42);c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#723c24';c.stroke();rimPath(c,600,644,239,91,42);c.strokeStyle='#fff0a2';c.lineWidth=2;c.stroke();
 for(let x of [380,820]){ellipse(c,x,695,7,7,'#894314');ellipse(c,x-1,693,5,5,'#fff19a')}
 c.shadowColor='#fff0a2';c.shadowOffsetY=2;textLine(c,'零点捉迷藏',600,709,63,'#303e78',11);c.shadowColor='transparent';
 c.restore();c.restore()
}
function compose(c,t,env){
 let zoom=S(.93,2.57,t)*(1-S(29.825,31.332,t));
 if(zoom>=.999)c.drawImage(stage,0,0,1200,900);else globe(c,t,zoom);
 if(!view.hideCaptions)caption(c,t);
 c.save();c.globalAlpha=.047;c.globalCompositeOperation='soft-light';c.drawImage(texture,0,0,1200,900);c.restore()
}

const draw=t=>{const env=sceneStep(t);r.render(scene,cam);st.save();st.scale(D,D);sky(st,t,env);st.drawImage(r.domElement,0,0,1200,900);fx(st,t,env);st.restore();ctx.save();ctx.scale(D,D);compose(ctx,t,env);ctx.restore()};

const [,k,n]=await Promise.all([load(),unpack(true),unpack(false)]);
environment();K=placeActor(k);N=placeActor(n);props();
r.domElement.addEventListener('webglcontextlost',()=>mount.dispatchEvent(new Event('lost')));
return {draw,canvas:out};
}
