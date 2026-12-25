export async function makeScene(mount,view,getModel){
'use strict';
const T=THREE,PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,pow,min,max,exp}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,u)=>a+(b-a)*u,sq=x=>x*x,S=(a,b,t)=>{let u=cl((t-a)/(b-a));return u*u*(3-2*u)},bump=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t)),bell=(t,c,w)=>exp(-sq((t-c)/w)),V=(...arg)=>new T.Vector3(...arg),C=x=>new T.Color(x);
let seed=61108;function rand(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const choose=a=>a[Math.floor(rand(0,a.length))],color=(a,b,c)=>'#'+C(a).lerp(C(b),c).getHexString();
const W=Math.min(1440,Math.max(672,8*Math.floor((mount.parentElement.clientWidth||840)*Math.min(2,devicePixelRatio)/8))),H=W*.75;
const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},out=canvas(W,H),stage=canvas(W,H),ctx=out.getContext('2d'),st=stage.getContext('2d'),D=W/1200;
out.setAttribute('aria-label','拖动调整机位，轻点暂停或继续');mount.replaceChildren(out);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,4/3,.15,95);
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
const hemi=new T.HemisphereLight(0xf3f1ff,0xf4ced0,1.54),sun=new T.DirectionalLight(0xffdfb0,2.27);
scene.add(hemi,sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,far:58,near:.5});sun.shadow.mapSize.set(W<960?1024:2048,W<960?1024:2048);sun.shadow.bias=-.00038;sun.shadow.normalBias=.018;sun.shadow.camera.updateProjectionMatrix();
const fog=scene.fog=new T.FogExp2(0x343754,.018);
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
// Lobby, fly tower and the mechanical moon. All three share a single world scale.
const foyer=group(scene),stageSet=group(scene),wings=group(scene),sled=group(scene),deco=group(sled);
let A,M,K,Ha,rope,handle,cable,cord,starSwing;
const jade=0x163b42, malachite=0x246266, midnight=0x14203d, enamel=0x234a7a, ruby=0x912138, rosewood=0x49192f, slate=0x18253b, skyblue=0x7ed9fa,merlot=0x691338;
const roses=[0xf46c79,0xdd2545,0xffa19c,0xffc786],drops=[],wheels=[],curtains=[],sparks=[],motes=[],smoke=[],blots=[],swings=[],lights=[],pal=basic(0xffbd4c),beamBlue=basic(0x83dffd),sugar=basic(0xffeec3);
const flat=(p,x,y,z,w,h,d,r,m)=>{let o=rr(p,x,y,z,w,d,h,r,m,.017);o.rotation.x=-PI/2;return o};
function bulb(q,x,y,z,s=.09,bloom=0,m=candle){ball(q,x,y,z,s,s,s,m,false);if(bloom)glow(q,x,y,z,bloom,0xffae46,.55)}
function facet(q,x,y,z,w,h,zs,m){let o=object(q,facetGeo,m,x,y,z,false);o.scale.set(w,h,zs);return o}
const facetGeo=new T.OctahedronGeometry(1);
function typeplate(q,x,y,z,w,h,txt,bg,fg,style='bold 68px Georgia'){
 const tex=paint(Math.round(192*w/h),192,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle='#ecbe72';c.lineWidth=4;c.strokeRect(9,9,w-18,h-18);c.font=style;c.fillStyle=fg;c.textBaseline='middle';c.textAlign='center';c.fillText(txt,w/2,h/2+4,w-49)});
 return decal(q,x,y,z,w,h,tex)
}
function chandelier(p,x,y,z,s){
 let q=group(p,x,y,z);q.scale.setScalar(s);rod(q,0,2.68,0,.028,3.7,gold);
 for(let [w,h] of [[1,.78],[.734,.37],[.47,.04]]){
 rod(q,0,h,0,w,.094,brass,'y',true);
 for(let j=0;j<16;j++){let a=j*TAU/16;let u=w*cos(a),v=w*sin(a);facet(q,u,h-.184,v,.091,.27,.091,j%2?glint:sugar);if(w===1&&j%2===0){bulb(q,u,h+.14,v,.104,.886);beam(q,[u,h,v],[0,2,0],.012,gold)}}
 }facet(q,0,-.33,0,.182,.41,.182,sugar);glow(q,0,-.27,0,1.85,0xffb852,.632)
}
function theatreDoor(p,x,index){
 let q=group(p,x,0,-3.656);
 box(q,0,2.244,-.19,4.88,4.5,.38,rosewood);
 for(let s of [-1,1]){
 let v=group(q,s*1.06,0,0);
 box(v,0,2.18,.021,2.097,4.36,.144,walnut);
 for(let y of [.637,2.74]){let h=y===.637?.839:2.9;box(v,0,y,.116,1.87,h,.076,gold);box(v,0,y,.15,1.765,h-.1,.044,ruby);box(v,0,y,.186,1.558,h-.22,.037,merlot)}
 box(v,0,2.73,.217,.537,.537,.049,gold).rotation.z=.785;box(v,0,2.73,.249,.49,.49,.04,rosewood).rotation.z=.785;
 facet(v,0,2.73,.305,.166,.292,.074,glint);
 for(let j of [-1,1]){beam(v,[0,2.73+j*.435,.234],[0,2.73+j*1.18,.234],.013,brass);
 ball(v,-s*.8,1.83+j*.252,.247,.082,.077,.076,gold)}
 rod(v,-s*.799,1.83,.302,.048,.57,gold);
 }
 let fan=group(q,0,4.342,.102);
 for(let j=-10;j<=10;j++){let a=j*.151;beam(fan,[0,0,.02],[2.36*sin(a),2.36*cos(a),.02],.032,gold)}
 for(let h of [1.03,2.398,2.546])tube(fan,Array.from({length:33},(_,i)=>[h*cos(PI*i/32),h*sin(PI*i/32),.08]),.052,brass);
 for(let j=0;j<23;j++){let a=(j+.5)*PI/23;bulb(fan,2.28*cos(a),2.28*sin(a),.136,.071,j%3?0:.82)}
 for(let y of [.075,4.367])box(q,0,y,.148,4.958,.161,.372,brass);
 typeplate(q,0,4.436,.378,2.2,.635,'L O G E   '+index,'#14424a','#fff1c9','bold 98px Georgia')
}
function foyerSet(){
 const p=foyer;
 box(p,0,5,-4.32,36,10,.6,jade);
 const tile=paint(1024,1024,(c,w,h)=>{
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){let a=(i+j)%2;c.fillStyle=a?'#1e5158':'#efddbb';c.fillRect(i*128,j*128,128,128);c.strokeStyle=a?'#539282':'#d1ab80';c.lineWidth=3;c.strokeRect(i*128+7,j*128+7,114,114);c.save();c.translate(i*128,j*128);c.rotate(.785);c.fillStyle='#c39458';c.fillRect(-12,-12,24,24);c.restore()}
 });tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(4,4);
 let floor=decal(p,0,-.038,0,38,38,tile,true,true);floor.rotation.z=.785;
 box(p,0,-.026,.08,29,.044,3.91,0xa0213a);
 for(let s of [-1,1]){
 for(let z of [1.62,1.776,1.84])box(p,0,.001,s*z+.08,29,.006,z===1.776?.088:.026,gold);
 for(let j=-27;j<27;j++)box(p,j*.535,.003,s*1.46+.08,.118,.007,.118,brass).rotation.y=.785;
 }
 for(let x of [-12,-6,0,6,12]){
 theatreDoor(p,x,['IV','III','II','I','★'][x/6+2]);
 let a=x-3; tower(p,a,0,-3.115);for(let j of [-1,1]){
 box(p,a+.37*j,3.26,-3.55,.044,6.4,.164,brass);
 ball(p,a+.312*j,3,-2.527,.124,.355,.124,candle);glow(p,a+.312*j,3,-2.527,1.519,0xffad49,.7);
 beam(p,[a,2.2,-2.822],[a+.312*j,2.651,-2.527],.045,gold)}
 vase(p,a,.02,-2.55,1.104);
 for(let j=0;j<2;j++){let u=x-3+3*j;rod(p,u,.605,-1.825,.038,1.13,brass);rod(p,u,.093,-1.825,.239,.159,gold);ball(p,u,1.216,-1.825,.135,.135,.135,brass);tube(p,[[u,1.121,-1.825],[u+1.5,.683,-1.825],[u+3,1.121,-1.825]],.064,0xa51437)}
 chandelier(p,x,5.39,-.95,1)
 }
 for(let y of [6.79,6.983,7.382])box(p,0,y,-3.44,33,.115,.52,gold);
 // Brass ticket counter with a fan-shaped marquee.
 const q=group(p,-5.719,0,-.905);
 box(q,0,.698,0,2.67,1.398,1.01,jade);box(q,0,1.41,0,2.91,.072,1.113,brass);
 typeplate(q,0,.81,.522,2.399,.583,'T I C K E T S','#601b36','#ffe9bb','bold 96px Georgia');
 for(let i of [-1,1]){rod(q,1.285*i,2.922,0,.082,3.227,gold);for(let j=0;j<10;j++)bulb(q,1.268*i,1.648+j*.27,.141,.066,j%3?0:.64)}
 rr(q,0,4.114,0,3.673,1.297,.361,.248,gold);
 typeplate(q,0,4.11,.218,3.499,1.136,'OPERA','#381f39','#ffecbe','bold 130px Georgia');
 for(let j=-7;j<=7;j++){let x=j*.221;for(let i of [-1,1])bulb(q,x,4.103+i*.605,.256,.052,j%3===0?.62:0)}
 for(let j=-6;j<=6;j++){let a=j*.191;beam(q,[0,4.73,0],[sin(a)*1.39,4.73+cos(a)*1.34,0],.075,gold)}
 for(let x of [3.516,-8.816]){vase(p,x,0,2.126,1.142);tower(p,x,0,2.74)}
}
function sky(c,w,h){
 let gr=c.createLinearGradient(0,0,0,h);['#080f34','#17396d','#3173a2','#d59091'].forEach((v,i)=>gr.addColorStop(i/3,v));c.fillStyle=gr;c.fillRect(0,0,w,h);
 for(let i=0;i<570;i++){let x=rand(0,w),y=rand(0,h*.84),a=rand(1.2,5);star(c,x,y,a,a*1.4,'#ffebb9');if(i%8===0)radial(c,x,y,15,['#fff8c2af','#fff7a400'])}
 for(let j=0;j<2;j++){
 for(let x=0;x<w;){let a=rand(24,92),y=rand(657,850)+j*109;
 c.fillStyle=j?'#172344':'#293f6e';c.beginPath();c.moveTo(x,h);c.lineTo(x,y);c.lineTo(x+a/2,y-rand(24,115));c.lineTo(x+a,y);c.lineTo(x+a,h);c.fill();
 for(let b=8;b<a-6;b+=16)for(let z=y+9;z<h;z+=22){c.fillStyle=choose(['#fab98b','#f0c983','#9ac4dc','#526393']);c.fillRect(x+b,z,6,11)}x+=a-1}}
}
function crescent(q,x,y,z,r){
 let s=new T.Shape();s.moveTo(.561,.925);s.bezierCurveTo(-.102,.69,-.22,-.36,.841,-.546);s.bezierCurveTo(.1,-1.569,-1.405,-.67,-.972,.455);s.bezierCurveTo(-.736,1.07,-.04,1.294,.561,.925);
 let p=group(q,x,y,z);p.scale.setScalar(r);
 ext(p,0,0,0,s,.084,gold,.038);ext(p,0,0,.058,s,.02,pal,.016);
 for(let j=0;j<13;j++){let a=-1.262+j*.219;let u=-.939*cos(a),v=.965*sin(a)+.035;bulb(p,u,v,.115,.034,j%3?0:.421)}
 return p
}
function cart(){
 const p=deco;
 flat(p,0,.476,0,4.31,.289,2.183,.326,midnight);
 flat(p,0,.633,0,4.387,.062,2.228,.33,gold);
 flat(p,0,.338,0,4.381,.057,2.224,.33,brass);
 for(let j=0;j<17;j++)bulb(p,(j-8)*.222,.48,1.101,.054,0,j%2?candle:glint);
 for(let x of [-1.494,1.494])for(let z of [-.76,.76]){
 let q=group(sled,x,.235,z);wheels.push(q);rod(q,0,0,0,.244,.118,midnight,'x');rod(q,.063*Math.sign(x),0,0,.196,.044,gold,'x');
 for(let j=0;j<3;j++)box(q,.094*Math.sign(x),0,0,.021,.36,.036,walnut).rotation.x=j*PI/3;
 }
 let moon=crescent(p,-.047,2.539,-.967,1.99);moon.rotation.z=.202;
 for(let i of [-1,1]){
 for(let j=0;j<4;j++){
 let x=i*(1.362+j*.216);ball(p,x,.858+.19*sin(j*1.84),-.593,.31,.352,.21,j%2?linen:0xadd3ff);
 }
 for(let k=0;k<3;k++){let q=group(p,i*(1.547+k*.2),1.293+.386*k,-.837);
 beam(q,[0,0,0],[0,-.71-.39*k,0],.018,brass);ext(q,0,0,0,cutStar(.148+.061*k),.063,gold)}
 }
 ext(p,.677,3.816,-.887,cutStar(.397),.103,glint);rod(p,.677,3.117,-.925,.034,1.464,gold);
 shadow(sled,0,.012,0,6.94,3.948,.935)
}
function proscenium(){
 const p=stageSet;let floorTex=paint(1024,1024,parquet);floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(3.4,3.4);
 decal(p,0,-.018,-2,28,28,floorTex,true,true);decal(p,0,4.775,-8.316,29,10.2,paint(2048,1024,sky));
 for(let s of [-1,1]){
 for(let j=0;j<3;j++){let x=s*(6.8+j*.232),z=-1-j*2.43;tower(p,x,0,z);curtain(p,x-.096*s,z+.512,s);box(p,x+s*2,3.01,z,3.84,7.25,.356,walnut)}
 curtain(p,s*5.95,.747,s);tower(p,s*6.54,0,1);
 for(let j=0;j<3;j++){let g=group(p,s*(4.26+.919*j),0,-6.21-j*.224);
 let h=1.851+j*.784;box(g,0,h/2,0,1.12,h,.4,midnight);ext(g,0,h,0,shape([[-.69,0],[0,1.237],[.69,0]]),.532,enamel);
 for(let k of [-1,1])for(let a=.3;a<h;a+=.551)box(g,k*.258,a,.23,.171,.268,.061,glint);facet(g,0,h+1.22,0,.059,.266,.083,gold)}
 for(let j=0;j<5;j++){let q=group(p,s*(3.56+.686*j),0,-5.2);
 ball(q,0,1.17+.343*cos(j*1.3),0,.866,.825,.211,j%2?0xffedbe:0xccdeed);box(q,0,.459,0,1.37,1.11,.334,0xccdeed)}
 for(let z of [-3.74,-2.517]){let q=group(p,s*5.057,0,z);box(q,0,.627,0,1.16,1.225,1.13,0x804333);for(let a of [-1,1]){box(q,a*.5,.63,.571,.069,1.22,.07,gold);box(q,0,.617,.587,.06,1.412,.068,rich).rotation.z=a*.738}}
 for(let j=0;j<3;j++)vase(p,s*(5.49+j*.69),0,2.612,.912+.19*j)
 }
 for(let i=0;i<13;i++){
 let x=(i-6)*.935,h=3.67+1.749*abs(cos(i*1.017))+(abs(x)<2?1:0),z=-6.234+.53*sin(i);
 let g=group(scene,x,7.62,z);swings.push([g,i]);rod(g,0,(h-7.62)*.5,0,.011,7.62-h,gold);
 ext(g,0,h-7.62,0,cutStar(i%2?.249:.37),.095,i%3?glint:beamBlue);
 bulb(g,0,h-7.62,.079,.054,1.018)
 }
 for(let i=-8;i<=8;i++){
 let x=i*.77;rod(p,x,.053,4.462,.167,.139,black);bulb(p,x,.122,4.462,.118,.93);
 box(p,x,.126,4.53,.28,.212,.115,brass)
 }
 for(let z of [4.084,4.751])box(p,0,.006,z,17,.012,.043,gold);
 for(let x of [-4.324,4.324]){
 let q=group(p,x,.024,1.286);rod(q,0,.115,0,.337,.205,midnight);rod(q,0,.492,0,.079,.716,black);rod(q,0,.77,0,.36,.65,black,'z');rod(q,0,.77,.33,.301,.04,gold,'z');rod(q,0,.77,.365,.246,.043,candle,'z');glow(q,0,.77,.424,1.126,0xffd79a,.94)}
 // Front tabs glide on rails. Each fold remains a volume when seen obliquely.
 for(let s of [-1,1]){
 let q=group(wings,0,0,.112);curtains.push([q,s]);
 box(q,s*3.964,3.68,-.184,8.04,7.28,.232,0x660a29);
 for(let j=0;j<18;j++){
 let x=(.111+j*.463)*s,m=[0xac1e3d,0x951531,0xbc243c][j%3];rod(q,x,3.576,0,.302,7.129,m);ball(q,x,.108,0,.303,.097,.303,m);
 for(let y of [.193,.292,.548])rod(q,x,y,0,.309,y===.292?.106:.033,brass);
 if(j%2===0)facet(q,x,.844,.312,.056,.137,.029,glint)
 }
 for(let j=0;j<3;j++){let x=s*(.006+j*.049);rod(q,x,3.635,.288,.028,7.234,gold)}
 }
 for(let x of [-4,0,4]){
 let s=group(wings,x,6.732,.574);
 for(let j=0;j<4;j++)tube(s,[[-2.15,.45,0],[-1.312,-.227-j*.135,0],[0,-.626-j*.138,0],[1.312,-.227-j*.135,0],[2.15,.45,0]],j===3?.059:.163,j===3?brass:j%2?merlot:ruby)
 }
 rope=group(scene);handle=group(rope);cord=rod(rope,0,0,0,.023,1,gold);ring(handle,0,0,0,.16,.037,brass);rod(handle,0,-.185,0,.057,.082,gold);ball(handle,0,-.347,0,.126,.18,.094,0xd62136);
 for(let j=0;j<15;j++){let a=j*2.4,r=.087;rod(handle,r*cos(a),-.421,r*sin(a),.018,.238,j%2?0xd11a2f:0xff6f3c)}
 cable=group(rope,-.07,4.348,0);rod(cable,0,0,0,.246,.093,gold,'z');for(let j=0;j<4;j++)box(cable,0,0,.065,.052,.393,.022,0x49253b).rotation.z=PI*.25*j;
}
let chad;
function presets(){
 foyerSet();proscenium();cart();
 for(let g of [foyer,stageSet,deco])batch(g);
 scene.background=C(0x141c38);
 place(new T.DirectionalLight(0x9fbfff,1.46),scene,2,5,-7);
 for(let j=0;j<135;j++)motes.push([rand(-8,7),rand(0,6),rand(-4.15,3.41),rand(0,6),rand(1,4)]);
 chad=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),171);
 chad.frustumCulled=false;scene.add(chad);
 for(let i=0;i<171;i++){let s=i%2?1:-1;sparks.push([s,rand(0,.5),rand(5,10),rand(2,6.4),rand(-1.95,1.34),rand(0,22)]);chad.setColorAt(i,C(choose([0xffcc64,0xfffcad,0x7cc8ff,0xff6785,0xfffaed])))}
 for(let j=0;j<24;j++){
 let m=new T.MeshBasicMaterial({color:choose([0xffe5cd,0xd1e2ff,0xfff8de]),depthWrite:false,transparent:true});let b=object(scene,ballGeo,m,0,0,0,false);smoke.push([b,rand(),rand(0,1.6),rand(-.87,.87),j%2?1:-1])
 }
}
let open=0,cartLoc=0,roll=0,aux=new T.Object3D();
function machinery(t){
 let pre=t<15.4,behind=t<29.2,brake=bell(t,34.64,.243);
 foyer.visible=pre;stageSet.visible=!pre;wings.visible=!pre&&!behind;sled.visible=!pre;rope.visible=!pre&&behind;
 open=S(30.68,32.094,t);
 let go=t<50.57?ramp(t,30.864,34.604,.572):.105;
 cartLoc=-3.47+5.23*go+.092*brake;roll=.041*brake*sin((t-34.527)*15);
 sled.position.set(.383,0,cartLoc);sled.rotation.x=roll;
 for(let w of wheels)w.rotation.x=5.23*go/.244;
 for(let [o,s] of curtains)o.position.x=s*5.84*open;
 for(let [o,j] of swings){o.visible=!pre;o.rotation.z=(.042+.153*bell(t,31.92,1.65))*sin(j*1.48+t*1.433)}
 let pull=bump(27.44,28.26,28.53,29.12,t);
 rope.position.set(-1.239+.084*pull,0,-3.22-.031*pull);
 handle.position.y=2.133-.362*pull;handle.rotation.z=.12*sin(t*3.3)+pull*.255;
 cable.rotation.z=-pull*3.22;cord.position.y=4.236+handle.position.y/2+.078;cord.scale.y=8.316-handle.position.y;
 let fire=t-30.89;chad.visible=fire>0&&fire<17.88;
 if(chad.visible){
 sparks.forEach(([s,dt,up,spd,z,j],i)=>{
 let u=max(0,fire-dt),x=s*(4.344-spd*min(u,1.393))+.087*sin(j+u*3),y=.94+up*u-4.44*sq(min(u,1.2))-(u>1.2?(u-1.2)*(2.339+j*.04+max(0,9-up)*.72):0);
 let land=y<=.018,b=min(1,max(0,u*8))*S(17,14,fire);
 aux.position.set(x,max(.012,y),1.49+z*min(u,2.2)+.12*cos(j+u*4));aux.scale.set(.059*b,.009*b,(.098+j*.002)*b);aux.rotation.set(land?0:u*j,j+u*(land?0:2),land?0:j+u*5.14);aux.updateMatrix();chad.setMatrixAt(i,aux.matrix)
 });chad.instanceMatrix.needsUpdate=true}
 for(let [o,dt,u,v,s] of smoke){let age=fire-dt*.335;o.visible=age>0&&age<1.8;if(o.visible){o.position.set(s*(3.59+.764*v-age*.736),.51+u*age,1.09+v);o.material.opacity=.816*S(1.543,.368,age);o.scale.setScalar((.541+u*.282)*sqrt(age))}}
}

function performer(d){
 let {k,actor,meshes,acts,bones}=d;
 let base=group(scene),g=group(base);g.add(actor);actor.scale.setScalar([3.04,2.724,3.156,2.892][k]);
 for(let o of meshes){let m=o.material;
 if(/Weapon|BusinessCard/i.test(m.name)){o.visible=false;continue}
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
const idle='Cafe_Idle',walk='Cafe_Walk',react='Cafe_Reaction',vstart='Victory_Start',vend='Victory_End',pub='Public01',form='Formation_Idle';
function perform(d,arr,x,z,angle,y=0,sit=false){
 d.base.visible=true;apply(d,arr,x,y,z,angle,sit);
 if(!sit)d.contact.position.y=.027
}
function one(d,clip,t,x,z,angle,y=0,sit=false){perform(d,[[clip,t]],x,z,angle,y,sit)}
function play(t){
 for(let [b,q] of clean)b.quaternion.copy(q);clean.length=0;
 for(let d of [A,M,K,Ha]){d.base.visible=false;d.contact.visible=false}
 machinery(t);
 for(let o of K.meshes)if(/skillprop/i.test(o.original))o.visible=t<19.1;
 if(t<15.4){
 let u=ramp(t,.53,6.388,.504),x=-6.053+6.633*u,w=S(5.916,6.483,t);
 let a=blend(walk,u*5.612+.117,vstart,cl(t-5.998,0,2.979),w);
 if(t>=8.68)a=blend(vstart,2.87,vend,t-8.898,S(8.681,8.986,t));
 if(t>=11.057)a=blend(vend,t-8.898,form,t-11.07,S(11.057,11.493,t));
 if(t>12.48)a=blend(form,t-11.07,'Normal_Callsign',min(1.446,max(0,t-12.493)*.819),bump(12.48,12.758,14.539,15.39,t));
 perform(A,a,x,.321+.271*u,1.332-.956*w-.277*S(9.306,10.635,t),.006+.124*hop(t,12.58,12.995));
 glance(A,-.483*bump(2.88,3.436,5.514,6.27,t)+.116*S(9.2,10.85,t),.147*bell(t,4.7,.614)-.152*bell(t,12.83,.429),-.119*bell(t,8.29,.465)+.144*bell(t,14.226,.45));
 return
 }
 let on=t<50.57;
 if(on){
 let b=t<29.2,move=ramp(t,30.93,34.67,.58),hs=cartLoc+.004;
 let drop=bump(26.648,27.422,28.584,29.132,t);
 let hr=blend(idle,t+1.7,react,max(0,t-20.248),bump(20.325,20.981,25.32,26.532,t));
 if(t>26.536)hr=[[idle,t,1]];
 if(t>=29.2)hr=blend(idle,t,react,cl((t-30.55)*1.78,0,7.95),bump(30.392,30.86,33.95,34.51,t));
 if(t>34.51)hr=blend(idle,t,react,cl((t-34.473)*1.132,.067,8.11),bump(34.51,34.868,41.183,41.734,t));
 if(t>41.81)hr=blend(idle,t,vend,t-41.81,S(41.81,42.32,t));
 perform(Ha,hr,-.505,hs,-.349+.931*bump(18.114,19.356,23.96,24.66,t)+.049*drop-.31*bell(t,36.46,1),.679,true);
 glance(Ha,-.131*drop+.22*bell(t,21.211,1.172),-.178*bell(t,23.059,.55),.121*bell(t,23.74,.488)+.26*drop);
 if(drop>.007){
 let a=Ha.bones.Bip001_R_UpperArm,bone=Ha.bones.Bip001_R_Forearm,c=Ha.bones.Bip001_R_Finger2;
 if(a&&bone&&c){let target=vec(handle).add(V(.032,.083,0));for(let q=0;q<8;q++){for(let n of [bone,a]){let v=vec(n);correct(n,Q().slerp(Q().setFromUnitVectors(vec(c).sub(v).normalize(),target.clone().sub(v).normalize()),drop*.84))}}}
 }
 let ma=blend(idle,t,react,cl((t-16.8)*1.16,0,6.72),bump(16.99,17.889,22.481,23.027,t));
 if(t>=23.04)ma=blend(idle,t,form,t,bump(23.141,23.921,28.183,29.22,t));
 if(t>=29.21)ma=blend(idle,t,'Tactical_Start',cl((t-31.104)*.778,.05,1.58),bump(30.76,31.179,33.189,33.567,t));
 if(t>=33.62)ma=blend(idle,t,react,min(6.736,(t-33.68)*1.04),bump(33.626,34.141,39.735,40.218,t));
 if(t>=40.36)ma=blend(idle,t,form,t-40.19,S(40.36,41.173,t));
 perform(M,ma,1.297,hs-.045,-.657+.306*S(30.7,31.83,t)-.594*S(37.2,38.56,t),.679+.114*hop(t,33.201,33.647),true);
 glance(M,-.135*bell(t,20.4,.588),.117*sin(t*2)*bell(t,19.52,2.15),.055*sin(t*3));
 if(b){
 let ka=blend(pub,cl((t-15.368)*.982,.007,3.235),idle,t,S(18.32,18.855,t));
 if(t>=19.026)ka=blend(idle,t,react,(t-19.023)*1.022,bump(19.04,19.727,27.916,28.94,t));
 perform(K,ka,-2.835,-3.032,1.16-.492*S(18.12,19.125,t));
 glance(K,.15*bell(t,25.5,1.31),0,.123*bell(t,16.41,.63))
 }else{
 let ka=blend(walk,move*4.317,react,max(0,t-34.125),S(34.34,34.89,t));
 if(t>38.93)ka=blend(react,t-34.125,vend,t-39.193,S(38.936,39.652,t));
 perform(K,ka,3.341-.1*move,-3.38+5.091*move,-.125-.784*S(34.242,35.346,t),.004);
 glance(K,.189,-.079*bell(t,40.64,.568),.099*bell(t,39.22,.51));
 let ar=blend(vend,t,idle,t-30.7,S(30.76,31.156,t));
 if(t>=31.121)ar=blend(idle,t,walk,1.188-cl(t-31.129,0,1.086),bump(31.12,31.41,32.349,32.643,t));
 if(t>32.68)ar=blend(idle,t,react,4.667+max(0,t-33.423)*.554,bump(33.495,34.39,37.721,38.47,t));
 if(t>=38.495)ar=blend(idle,t,'Normal_Callsign',min(1.475,(t-38.522)*.82),bump(38.5,38.992,40.26,40.639,t));
 if(t>40.65)ar=blend(idle,t,pub,cl((t-40.748)*.991,0,3.48),bump(40.68,41.06,44.21,44.936,t));
 if(t>44.941)ar=blend(idle,t,form,t,S(44.95,45.541,t));
 if(t>=47.54)ar=blend(form,t,idle,t,S(47.85,48.421,t));
 let tr=ramp(t,31.129,32.612,.279);
 perform(A,ar,-1.427-1.25*tr,2.276+.473*tr,.254+1.221*S(30.632,31.234,t)+.366*tr-.726*S(32.118,32.864,t)-.978*S(38.679,39.806,t)-.458*S(47.81,48.912,t)+1.606*bump(40.611,41.097,44.003,44.915,t),.01+.162*hop(t,30.76,31.203)+.16*hop(t,34.626,35.006));
 glance(A,-.182*bell(t,35.84,.57),-.148*bell(t,39.42,.79),-.119*bell(t,35.726,1.23)+.118*bell(t,44.96,.66)+.343*S(47.702,48.732,t))
 }
 }else{
 // Curtain call, one step forward to take a picture.
 const u=ramp(t,50.61,53.56,.251);
 for(let [i,d] of [Ha,A,M,K].entries()){
 let z=[2.172,2.516,2.376,2.068][i],x=[-2.794,-.931,.938,2.714][i],m=[1.047,.655,-.619,-1.042][i];
 let pose=[react,vstart,react,vstart][i],v=t-53.086;
 let pt=[min(7.04,v*1.419),cl(v*.96,.01,2.94),min(6.694,v*1.068),cl(v*.796,.016,2.94)][i];
 let sp=[1.26,1.183,1.113,1.354][i],stride=(2.54+abs(m)*.206)*u/sp;
 let ang=[.451,.116,-.093,-.384][i],f=S(53.032,53.687,t);
 perform(d,blend(walk,stride+[.11,.43,.096,.771][i],pose,pt,f),x-m*(1-u),z-2.56*(1-u),ang,.011);
 glance(d,.045*sin(t+2*i),[.135,-.045,-.102,-.086][i]*f,.139*bell(t,53.827+.132*i,.277))
 }
 }
}
function shot(t){
 let u=0;
 if(t<3.45){u=S(-.24,3.88,t);look(-5.71+u*3.648,4.361-1.697*u,6.354+u*1.286,-5.71+u*3.826,2.998-u*1.374,-.807+u*1.239,36,.74)}
 else if(t<6.59){u=S(3,7.27,t);let x=A.base.position.x;look(x+3.56-u*1.129,1.658+.726*u,5.634+.947*u,x+.46,1.661,.39,34,1.237)}
 else if(t<10.92){u=S(6,11.429,t);look(2.196-u*2.558,2.218+.64*u,6.038-u*.8,.345,1.891,.542,34,1.051)}
 else if(t<15.4){u=S(11.988,12.914,t);look(-.386+u*1.189,2.388,5.426-1.538*u,.578,2.189,.613,34,1.294)}
 else if(t<18.757){u=S(15.28,19.14,t);look(-.911-u*2.276,2.99-.643*u,1.667,-2.662,1.919,-3.111,33,1.336)}
 else if(t<21.772){u=S(18.13,22.135,t);look(.17+u*1.976,3.624-u*.457,1.427,1.117,2.513,-3.481,34,1.193)}
 else if(t<24.24){u=S(21.48,24.685,t);look(-2.045+1.91*u,2.952,2.638,.236,2.108,-3.453,34,.97)}
 else if(t<26.76){u=S(23.8,27.02,t);look(-4.543+u*2.78,3.306,5.226,-.277,1.972,-3.244,35,.836)}
 else if(t<29.2){u=S(26.98,28.52,t);look(.276-.26*u,2.716-.12*u,.905-.23*u,-.806,2.392-.069*u,-3.2,35,1.324)}
 else if(t<31.26){u=S(29,31.43,t);look(-.819,2.436,6.96+.67*u,-1.326,1.958,2.242,34,1.11)}
 else if(t<34.76){u=S(31.02,34.704,t);look(1.734-u*2.773,3.036+.596*u,11.663+.539*u,.127,1.961,.841+u*.941,35,.667)}
 else if(t<36.917){u=S(34.45,37.37,t);look(.018+.914*u,3.17,7.015-.24*u,.397,2.349,1.788,35,.983)}
 else if(t<38.967){u=S(36.953,37.556,t);look(-1.167-u*.476,2.326+.334*u,7.034-.607*u,-2.625,2.169,2.823,33,1.442)}
 else if(t<41.01){u=S(38.57,41.553,t);look(.966+.981*u,2.29,5.96-u*.46,3.227,2.183,1.692,33,1.137)}
 else if(t>=41.94&&t<42.781){u=S(41.93,42.34,t);look(-3.454,.02+2.358,6.01-.224*u,-2.742,2.139,2.715,35,1.379)}
 else if(t<44.366){u=S(40.81,44.871,t);look(-2.13-1.844*u,2.431,9.62-.783*u,-2.882,1.514,2.64,34,1.166)}
 else if(t>=47.58&&t<50.57){u=S(47.581,50.55,t);look(-2.354-u*1.456,2.306+.66*u,6.242+.63*u,-2.739,2.111,2.841,34,1.213)}
 else if(t<50.57){u=S(44.43,47.49,t);look(-3.592+u*1.373,2.639,7.487-u*.84,-2.567,2.078,2.691,34,1.357)}
 else {u=S(50.65,55.894,t);look(1.21-1.21*u,3.876-1.369*u,12.23-.12*u,0,1.752,1.345+.844*u,34,.679)}
 let shake=.053*bell(t,31.131,.326)+.026*bell(t,34.546,.21);
 cam.rotateZ(shake*sin(47*t));cam.position.y+=shake*2.04*sin(t*85);cam.updateMatrixWorld()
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
// Original dialogue, absolute times in seconds.
const lines=[
 [3.47,5.99,'老师','爱露，能给我当个向导吗？'],
 [6.17,8.34,'爱露','哼哼，交给我吧！'],
 [8.46,11.16,'爱露','贵宾席在二楼，七点四十换岗。'],
 [11.28,13.09,'老师','你连换岗时间都知道？'],
 [13.19,15.16,'爱露','工、工作需要嘛！'],
 [15.61,18.59,'佳代子','目标确认。唐·阿兰西诺在二楼。'],
 [18.87,21.6,'睦月','嘻嘻，猜猜社长在给谁带路？'],
 [21.82,24.148,'春香','老师？！那委托的事岂不是……'],
 [24.341,26.707,'佳代子','春香，别碰道具车的拉环。'],
 [26.88,28.917,'春香','是、是说这个吗？'],
 [29.241,30.99,'爱露','这里就是主舞台——'],
 [34.871,36.841,'睦月','老师！看这边～'],
 [37.01,38.923,'爱露','你们怎么上台了？！'],
 [39.04,40.973,'佳代子','社长，镜头还开着。'],
 [43.352,45.793,'爱露','老师！刚才那段能剪掉吗？'],
 [45.881,47.435,'老师','从哪儿开始？'],
 [47.902,50.259,'爱露','……从「交给我吧」开始。'],
 [50.91,53.631,'睦月','那，至少留一张合照嘛！'],
 [53.765,56.57,'爱露','咳。便利屋６８，全员到齐！']
];
const badges={'爱露':['#ab2640','#ffd9c8'],'春香':['#65447e','#ead4fc'],'佳代子':['#344867','#d1eeff'],'睦月':['#ab355d','#ffebef'],'老师':['#16666c','#befaff']};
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
 panel(0,0,w,86,14,'#f4cf93','#161524ed',2);st.shadowColor='transparent';
 panel(7,7,149,72,10,'#ffdda570',bg);
 for(let j of [-1,1]){rule(170,43+j*35,w-21,43+j*35,'#f5cb866b',1);gem(w-19,43+35*j,4,'#efc891')}
 typ(n,81,45,'bold 33px '+sans,fg);typ(words,w/2+73,45,'600 37px '+sans,'#fff4df');st.restore()
 }
}
function glowText(words,x,y,font,fill,stroke,w=10){
 st.font=font;st.textAlign='center';st.textBaseline='middle';st.lineJoin='round';st.lineWidth=w;st.strokeStyle=stroke;st.strokeText(words,x,y);st.fillStyle=fill;st.fillText(words,x,y)
}
function title(t){
 const a=bump(.06,.526,2.8,3.28,t);if(!a)return;
 st.save();st.globalAlpha=a;let grad=st.createLinearGradient(0,527,0,900);grad.addColorStop(0,'#0d133000');grad.addColorStop(.83,'#190b24cd');grad.addColorStop(1,'#1b1226ef');st.fillStyle=grad;st.fillRect(0,515,1200,385);
 st.translate(600,768+16*(1-a));st.rotate(-.04);
 panel(-297,-118,594,51,8,'#ffe3a4','#a3233e',2);
 typ('便 利 屋   6 8     /     歌 剧 院 试 拍 记 录',0,-91,'700 23px '+sans,'#ffeacc');
 st.shadowColor='#06051ec9';st.shadowOffsetY=6*D;st.shadowBlur=6*D;
 glowText('社长，镜头还开着！',21,2,'900 85px '+sans,'#fff3d4','#34182c',11);
 st.shadowColor='transparent';rule(-386,68,386,68,'#ffd488',3);
 for(let i of [-1,1]){star(st,412*i,68,10,23,'#ffe699');for(let j=0;j<3;j++)rule(i*(326+30*j),-75,i*(358+30*j),-106,'#ffc35a',5)}
 st.restore()
}
function viewfinder(t){
 if((t>15.37&&t<29.2)||t>57.451)return;
 let a=bump(3.261,3.57,57.2,57.462,t);
 st.save();st.globalAlpha=a*.862;st.shadowColor='#130c1f99';st.shadowBlur=3*D;
 for(let i of [-1,1])for(let j of [-1,1]){
 let x=600+i*567,y=450+j*418;rule(x,y,x-i*46,y,'#fff7da',3.2);rule(x,y,x,y-j*43,'#fff7da',3.2)
 }
 st.fillStyle='#100f20a1';st.beginPath();st.roundRect(54,50,t<50.61?142:167,39,6);st.fill();
 if(t<50.61){st.fillStyle=sin(t*6.5)>-.549?'#ff473c':'#9b3444';st.beginPath();st.arc(74,69,8,0,TAU);st.fill();typ('REC  68',140,71,'bold 21px ui-monospace,monospace','#fffce8')}
 else typ('PHOTO   /   01',137,70,'bold 19px ui-monospace,monospace','#fffce8')
 if(t<6.537){st.globalAlpha=a*S(6.541,6.149,t);typ('夏莱    /    教学影像试拍',1018,69,'600 22px '+sans,'#fff5d8')}
 else if(t>54.433){
 let pulse=cl(Math.ceil(57.45-t),1,3);
 st.globalAlpha=a*.96;st.beginPath();st.arc(1090,107,36,0,TAU);st.fillStyle='#14152dbc';st.fill();st.lineWidth=4;st.strokeStyle='#ffdc8a';st.stroke();
 typ(pulse,1090,107,'bold 44px Georgia','#fff4bf')}
 st.restore()
}
function accent(x,y,t,amt,angle=0,size=1){
 if(amt<.05)return;
 st.save();st.translate(x,y);st.rotate(angle);st.globalAlpha=amt;st.scale(size,size);st.lineCap='round';
 for(let j=-1;j<=1;j++){let a=j*.55-.181;for(let [n,c] of [[18,'#5e1b3b'],[10,'#ffe692']])rule(23*cos(a),23*sin(a),cos(a)*(35+(j===0?55:29)*amt),sin(a)*(35+(j===0?55:29)*amt),c,n)}
 st.restore()
}
function fx(t){
 st.save();
 for(let [x,y,z,j,s] of motes){
 let v=V(x+sin(j+t*.62)*.16,mod(y+t*.106,6),z).project(cam);if(abs(v.x)>1||abs(v.y)>1||v.z>1)continue;
 let px=(v.x+1)*600,py=(1-v.y)*450,f=.5+.5*sin(j+t*2.06);
 st.globalAlpha=(.14+.53*f)*(.32+.68*S(-.29,-1,z));if(s>3.35)star(st,px,py,s,1.7*s,'#ffecaf');else{st.fillStyle='#fff1b0';st.beginPath();st.arc(px,py,s*.61,0,TAU);st.fill()}
 }
 st.globalAlpha=1;
 if(t>15.4&&t<18.755){
 st.globalAlpha=bump(15.624,15.88,18.04,18.627,t);
 panel(42,36,308,55,10,'#ffcd92','#151a30e9');typ('同一时间    /    歌剧院后台',196,65,'600 21px '+sans,'#ffdd98')
 }
 st.restore();
 let shock=bell(t,12.82,.318)+bell(t,42.414,.39);
 if(shock>.04){
 st.save();st.globalAlpha=.78*shock;
 for(let i=0;i<78;i++){let a=i*2.39996,len=1-.274*sq(sin(3.184*i+t*2)),w=.004+.019*sq(cos(i*10));st.beginPath();
 st.moveTo(600+915*cos(a-w),420+659*sin(a-w));st.lineTo(600+len*681*cos(a),420+len*435*sin(a));st.lineTo(600+915*cos(a+w),420+659*sin(a+w));st.fillStyle=i%4?'#fff1bc':'#ff9755';st.fill()}
 st.restore()
 }
 for(let [d,p,xoff,yoff,a,w] of [[A,12.824,225,-97,0,.31],[Ha,22.628,-137,-95,3.7,.439],[A,37.666,-261,-141,3.71,.441],[A,42.443,246,-173,-.62,.324],[K,39.772,174,-108,-.46,.345]]){
 let amt=bell(t,p,w);if(amt<.035||!d.base.visible)continue;let [x,y]=projected(d.bones.Bip001_Head);accent(x+xoff,y+yoff,t,amt,a,.918)
 }
 if(t>27.271&&t<29.169){let [x,y]=projected(handle,0,-.071,0),amp=bell(t,28.196,.295);accent(x-68,y,t,amp,PI,.786)}
 if(t>30.8&&t<31.643){
 let a=bell(t,31.025,.167);st.save();st.globalAlpha=a*.853;st.fillStyle='#ffebba';st.fillRect(0,0,1200,900);
 for(let i of [-1,1])radial(st,600+i*363,632,410,['#fff9d7','#ffcf7580','#ee628000']);st.restore()}
}
function wipe(t){
 for(let [at,len] of [[15.4,.331],[29.2,.304],[50.57,.51]]){
 let f=1-S(.003,len,abs(t-at));if(f<=0)continue;
 st.save();st.translate(600,450);st.rotate(-.147);
 let x=1480*(1-f)*(t<at?1:-1);st.translate(x,0);
 st.fillStyle='#131227';st.fillRect(-735,-700,1470,1400);
 for(let j of [-1,1]){for(let k=0;k<3;k++)rule(j*(720-16*k),-700,j*(720-16*k),700,k===1?'#af2540':'#ffca76',k===1?17:3);
 for(let i=-5;i<=5;i++)star(st,615*j,i*120,11,23,'#ffce80')}
 typ('P R O B L E M     S O L V E R',0,-104,'bold 24px Georgia','#ffdfaa');typ('0068',0,7,'italic bold 144px Georgia','#fff4d7');typ(at===15.4?'幕 布 背 后':at===29.2?'意 外 登 台':'再 拍 一 张',0,117,'700 32px '+sans,'#ffdfaa');st.restore()
 }
}
function finale(t){
 if(t<57.397)return;
 let a=S(57.429,58.146,t);
 st.save();st.fillStyle='#17162b';st.fillRect(0,0,1200,900);
 for(let i=-4;i<=4;i++){st.fillStyle=i%2?'#32192a':'#461b32';st.fillRect(533+i*160,0,159,900)}
 for(let x of [55,1145]){for(let i=0;i<10;i++)star(st,x,60+i*94,10,21,'#eaba70');for(let y of [-25,25])rule(x+y,0,x+y,900,'#eaba70',2)}
 st.translate(600,450-34*a);st.rotate(-.057*a);st.scale(1-.243*a,1-.243*a);st.shadowColor='#040516af';st.shadowBlur=20;st.shadowOffsetY=16;st.fillStyle='#fff0cf';st.fillRect(-627,-474,1254,1068);st.shadowColor='transparent';
 st.drawImage(r.domElement,-600,-450,1200,900);
 typ('便利屋 68   ·   一张都不许剪掉！',-141,521,'bold 48px '+serif,'#4b2633');
 st.save();st.translate(429,523);st.rotate(-.089);panel(-142,-40,284,80,10,'#b31c3f','#fff0cf',5);typ('OPERA   /   0068',0,0,'bold 30px Georgia','#b31c3f');st.restore();st.restore();
 st.save();st.globalAlpha=bell(t,57.512,.134);st.fillStyle='#fff8db';st.fillRect(0,0,1200,900);st.restore()
}
const draw=t=>{
 let time=min(t,57.437);play(time);shot(time);photograph();
 st.save();st.scale(D,D);st.drawImage(r.domElement,0,0,1200,900);fx(t);title(t);viewfinder(t);if(view.sub)labelLine(t);wipe(t);finale(t);st.restore();ctx.drawImage(stage,0,0)
}
const ds=await Promise.all([0,1,2,3].map(unpack));
 presets();[A,M,K,Ha]=ds.map(performer);
r.domElement.addEventListener('webglcontextlost',()=>mount.dispatchEvent(new Event('lost')));
return {draw,canvas:out,snapshot:()=>new Promise(resolve=>r.domElement.toBlob(resolve,'image/png'))};
}
