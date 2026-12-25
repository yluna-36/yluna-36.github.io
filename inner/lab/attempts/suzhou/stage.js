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
async function load(){let [town,props,head]=await Promise.all(['town','props','head'].map(async name=>{let i=new Image();i.src=URL.createObjectURL(new Blob([await getModel(name+'.png')],{type:'image/png'}));try{await i.decode();return i}finally{URL.revokeObjectURL(i.src)}}));
piece('shops',town,0,0,765,459);piece('bridge',town,775,0,761,455);piece('garden',town,0,470,763,531);piece('factory',town,773,471,763,531);
piece('willow',props,0,0,507,512);piece('ginkgo',props,510,0,521,512);piece('lantern',props,1098,0,365,513);piece('boat',props,0,646,507,266);piece('lotus',props,507,572,480,378);piece('city',props,996,587,540,317);
piece('side',head,5,0,560,555);piece('wow',head,652,0,582,569);piece('smile',head,25,622,600,628);piece('back',head,636,624,612,609)}
function print(p,name,x,y,z,w,kind=0,h=0,flip=false){
 let tex=maps[name];h=h||w*tex.image.height/tex.image.width;
 let m=new T.MeshBasicMaterial({map:tex,alphaTest:.39,side:T.DoubleSide});let o=object(p,pl,m,x,y+h/2,z);o.scale.set(flip?-w:w,h,1);o.castShadow=kind===0||kind===1;o.receiveShadow=false;art.push([m,kind]);return o}
function softTexture(rgb='255,244,163',a=1){let cv=canvas(128,128),c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);for(let [i,v] of [[0,1],[.18,.72],[.45,.25],[.8,.035],[1,0]])g.addColorStop(i,'rgba('+rgb+','+v*a+')');c.fillStyle=g;c.fillRect(0,0,128,128);let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex}
const soft=softTexture(),shade=softTexture('47,20,22',.93);
function shadow(p,x,y,z,w,d,op=.72){let m=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:op}),o=object(p,pl,m,x,y,z,false);o.scale.set(w,d,1);o.rotation.x=-PI/2;return o}
function glow(p,x,y,z,w,col,op){let o=place(new T.Sprite(new T.SpriteMaterial({map:soft,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:op})),p,x,y,z);o.scale.setScalar(w);return o}
function projected(node,x=0,y=0,z=0){const q=node.localToWorld(V(x,y,z)).project(cam);return [(q.x+1)*600,(1-q.y)*450]}
function cutStar(r,inner=.52){return shape(Array.from({length:10},(_,i)=>[sin(PI*i/5)*r*(i%2?inner:1),cos(PI*i/5)*r*(i%2?inner:1)]))}
function gear(p,x,y,z,rad,n,m){
 let g=group(p,x,y,z),pts=[];
 for(let i=0;i<n;i++)for(let [offset,ratio] of [[0,.86],[.18,.86],[.26,1],[.61,1],[.69,.86]]){let a=TAU*(i+offset)/n;pts.push([sin(a)*rad*ratio,cos(a)*rad*ratio])}
 let s=shape(pts),hole=new T.Path();hole.absarc(0,0,rad*.64,0,TAU,false);s.holes.push(hole);
 ext(g,0,0,0,s,.095,m,.01);ring(g,0,0,.044,rad*.72,.013,lightGold);
 for(let i=0;i<3;i++)box(g,0,0,0,rad*.115,rad*1.45,.087,m).rotation.z=i*PI/3;
 rod(g,0,0,0,rad*.26,.15,m,'z');rod(g,0,0,.08,rad*.14,.05,deep,'z');rod(g,0,0,.12,rad*.078,.061,lightGold,'z');return g
}
const buildings=[],floaters=[],lamps=[],wind=[],lights=[],waves=[],birds=[];
let boat,star,robot,hero,starLight,payload,beamGlow,mainLight;

let moonLamps=[],lampPosts=[];
function environment(){
 // The quay, the staggered granite paving and the lower water line are different planes.
 box(scene,17,-.44,-.28,65,.76,3.55,0x897762);
 const tiles=[0xdbc79e,0xe2ccab,0xe5d4b7,0xe1d1b6,0xd2bea1,0xd6c5a5];
 for(let i=-12;i<46;i++)for(let j=0;j<6;j++)box(scene,(i+(j%2)*.5)*1.14,-.036,1.21-j*.54,1.13,.072,.531,choose(tiles));
 for(let i=-8;i<44;i++)for(let j=0;j<2;j++)box(scene,(i+j*.5)*1.28,-.17-j*.326,1.51,1.265,.306,.26,choose([0x837568,0x857664,0x625f59,0x79736d]));
 for(let i=-5;i<30;i++)box(scene,i*1.65,-.075,1.55,1.634,.178,.42,choose([0xb39f86,0xc8b592,0xd0c1a5]));
 box(scene,16,-.66,7,72,.1,13,0x328584);
 for(let j=0;j<4;j++)box(scene,16,-.606+j*.003,1.86+.22*j,64,.01,.21,[0x226267,0x277677,0x2c8181,0x378a89][j]);
 for(let j=0;j<280;j++){let x=rand(-8,44),z=rand(1.8,6);let o=ball(scene,x,-.59,z,rand(.05,.55),.006,rand(.012,.05),choose([0xb7e1bb,0x78bdb3,0x51a0a2,0x297373]),false);waves.push([o,x,o.scale.x,rand(0,7)])}
 box(scene,16,-.582,-10,74,.61,17,0x49a09d);
 for(const x0 of [4,35.82])for(let i=0;i<54;i++){let x=x0+sin(i*18.3)*2.81,z=-2.17-(i*1.53)%7.2;let q=ball(scene,x,-.256,z,.115+.096*sin(i),.007,.042,[0x9dd2bc,0x62b7a2,0x3f9695][i%3],false);waves.push([q,x,q.scale.x,i])}
 for(let x of [24.75,29.57,33.92,38.34]){
 let a=place(new T.PointLight(0xffac4d,0,4.8,1.82),scene,x,2.44,.655);lampPosts.push(a)
 }
 for(let j=0;j<40;j++)box(scene,j*1.5-10,-.19,-2,1.496,.23,.27,choose([0xb0a280,0xb9ab94]));
 // Distant hills made of gently sloped concentric layers
 for(let j=0;j<2;j++){let pts=[[-60,-9]];for(let x=-60;x<=90;x+=.5)pts.push([x,3.35-j*1.6+1.13*sin(.21*x+j*2)+.58*sin(x*.51+j)+.19*cos(x*.74)]);pts.push([90,-9]);let m=mat([0x7bb8a7,0x559889][j]);m.side=T.DoubleSide;object(scene,new T.ShapeGeometry(shape(pts)),m,0,0,-30+j*8,false)}
 // Facades, archways and the skyline stand on successive banks
 for(let [k,x,y,z,w,f] of [
 ['garden',-11,-.35,-17,8],['garden',4,-.25,-13,8.3],['city',16,-.27,-22,12],['garden',25,-.26,-15,9],['city',36,-.32,-16,12.7],['garden',48,-.3,-16,13],
 ['shops',-3.5,-.28,-4.6,8.4],['bridge',4.25,-.3,-5.1,7.7],['shops',11.52,-.25,-4.5,7.44,1],['garden',15.1,-.26,-7.9,7.2],['factory',20.35,-.07,-4.75,10.7],['shops',28.94,-.28,-5.3,7.9],['bridge',36.22,-.29,-5.8,8.35,1],['shops',43,-.32,-5.1,8.1]]){
 let a=print(scene,k,x,y,z,w,z< -10?2:3,0,!!f);a.userData.tag=k;a.rotation.y=sin(x)*.067;buildings.push(a)
 }
 for(let [k,x,z,w] of [['willow',-3,-2.4,5.2],['ginkgo',.56,-3.1,3.36],['willow',7.1,-2.65,3.26],['ginkgo',12,-2.8,4.45],['willow',15.09,-2.45,3.3],['ginkgo',16.96,-3.16,3.95],['willow',24.3,-2.7,4.4],['ginkgo',27.1,-2.8,3.1],['willow',30.2,-2.2,3.87],['ginkgo',39.35,-3.1,5.1]]){
 let o=print(scene,k,x,-.12,z,w,0,0,x%3>1);wind.push([o,x]);shadow(scene,x,.015,-1.73,3,1.3);
 }
 // quay furniture and bankside foliage
 for(let i=0;i<14;i++){let x=-3+i*3.35;
 if(abs(x-20)<3||i%3!==1)continue;
 let o=group(scene,x,0,-1.52);
 for(let j of [-1,1]){box(o,j*.62,.223,0,.088,.446,.42,deep);box(o,j*.62,.635,-.19,.074,.66,.08,deep)}
 for(let j of [-1,0,1])box(o,0,.49,j*.15,1.65,.07,.135,0x994625);
 for(let j of [0,1])box(o,0,.72+j*.196,-.155,1.68,.156,.05,0xaf5534);
 shadow(o,0,.01,.04,2.24,.83);
 }
 for(let j=0;j<41;j++){
 let x=-8+j*1.27;if(abs(x-20)<2.7)continue;let p=group(scene,x,0,-1.95);
 for(let i=0;i<5;i++)ball(p,rand(-.49,.49),.11,rand(-.1,.08),rand(.23,.43),rand(.075,.37),.27,choose([0x53825a,0x649442,0x83a33c,0x357164]));
 for(let i=0;i<4;i++)ball(p,rand(-.4,.4),rand(.15,.3),.3,.06,.062,.048,choose([0xf98059,0xffca53,0xffeb9d]));
 }
 for(let x of [-4,1.87,10.04,16.47,24.46,29.14,37.82]){
 let p=group(scene,x,0,-1.23);box(p,0,1.73,0,.114,3.46,.126,0x57362b);box(p,.28,3.24,0,1.17,.11,.14,0x803f26);beam(p,[0,2.8,0],[.42,3.23,0],.046,0x732f21);
 for(let [y,w] of [[.1,.35],[.27,.259],[.46,.169],[3.45,.203]])box(p,0,y,0,w,.165,w, y===.46?brass:deep);
 box(p,.63,3.115,0,.021,.24,.03,rich);
 let q=group(p,.63,3.04,0);print(q,'lantern',0,-.94,0,.71,4);let s=glow(q,0,-.31,.04,1.8,0xff8d32,.28);lamps.push([q,x,s]);
 }
 for(let x of [-2.8,4.25,10.93,15.8,24.4,29.35,36.5]){let p=group(scene,x,0,1.46);
 for(let j of [-1,0,1]){let u=j*.78;box(p,u,.32,0,.152,.66,.17,0x918976);box(p,u,.655,0,.22,.1,.235,0xdfcba9);ball(p,u,.754,0,.082,.105,.088,0xcab591)}
 for(let y of [.24,.54])box(p,0,y,0,1.56,.088,.097,0xc6b79c)}
 for(let i=-1;i<15;i++){let x=i*3.25+rand(-.75,.75);let p=print(scene,'lotus',x,-.64,rand(2.24,3.35),rand(.9,1.79),0,0,i%2===0);floaters.push([p,p.position.y,rand(0,7)])}
 boat=group(scene);print(boat,'boat',0,0,0,3.35,0);shadow(boat,0,.032,.02,3.75,.72,.89);
 const boat2=print(scene,'boat',4,-.295,-3.75,2.35,0,0,true);floaters.push([boat2,boat2.position.y,1]);
 const boat3=print(scene,'boat',35.65,-.299,-4.4,2.58,0);floaters.push([boat3,boat3.position.y,3]);
 // A few foreground lanterns and leaves frame the street like theatre wings
 for(let [k,x,z,w,y] of [['willow',-4.82,3.6,6.5,1.29],['ginkgo',10.9,4.3,5.4,2.85],['willow',25.8,4.5,5.3,2.85],['ginkgo',39.3,3.1,6.5,1.6]]){
 let f=print(scene,k,x,4.78,z,w,5);f.position.y+=.29;f.rotation.z=k==='ginkgo'?PI+.22:.13; if(k==='willow')f.position.y+=.6;
 }
 for(let i=0;i<21;i++){let x=rand(27.6,42),y=rand(2.5,6.2),z=rand(-3.6,-1.62);let p=group(scene,x,y,z);print(p,'lantern',0,-.5,0,.74,4);let l=glow(p,0,.09,.1,1.63,0xff9a4e,.44);moonLamps.push([p,l,x,y,z,rand(.44,1.16)])}
 for(let i=0;i<4;i++){let x=rand(-6,30),z=rand(-12,-4);let o=group(scene,x,0,z);let wings=[];for(let side of [-1,1]){
 let a=group(o);let mesh=ext(a,0,0,0,shape([[0,0],[.17*side,.13],[.42*side,.11],[.18*side,.07],[0,-.04]]),.016,0x253b4b,.004);wings.push(a)}
 birds.push([o,x,rand(4,6),wings])}
}
function batchStatic(){
 let mixes=new Map();for(const m of scene.children.slice()){
 if(!m.isGroup||m===boat||m.children.length===0||m.children.some(c=>!c.isMesh||c.material.map))continue;
 if(!m.children.every(c=>[cube,pipeGeo,ballGeo].includes(c.geometry)))continue;
 m.updateMatrixWorld(true);for(const c of m.children){let key=c.geometry.uuid+'-'+c.material.uuid;if(!mixes.has(key))mixes.set(key,[c,[]]);mixes.get(key)[1].push(c.matrixWorld.clone())}scene.remove(m)
 }
 for(const m of scene.children.slice()){
 if(m.isMesh&&m.geometry===cube){m.updateMatrix();let key=m.geometry.uuid+'-'+m.material.uuid;if(!mixes.has(key))mixes.set(key,[m,[]]);mixes.get(key)[1].push(m.matrix.clone());scene.remove(m)}
 }
 for(let [m,arr] of mixes.values()){let inst=new T.InstancedMesh(m.geometry,m.material,arr.length);arr.forEach((mt,i)=>inst.setMatrixAt(i,mt));inst.castShadow=true;inst.receiveShadow=true;scene.add(inst)}
}

function makeHero(){
 const root=group(scene),torso=group(root),face=group(torso,0,1.155,.03),coat=0x208386,teal=0x156368,ochre=0xe89332,skin=0xf7bd8d;
 const shoes=[],hands=[],heads=[],ties=[],straps=[];
 for(const [k,w] of [['side',.96],['wow',.985],['smile',.945],['back',.946]]){
 let f=print(face,k,0,-.484,.052,w,1,.975);f.visible=false;heads.push(f)}
 rr(torso,0,.356,0,.465,.74,.32,.148,coat,.044);rr(torso,0,.053,.012,.493,.123,.364,.04,teal,.022);
 rr(torso,.012,.728,0,.255,.237,.19,.094,skin);
 rr(torso,-.002,.686,.04,.545,.139,.36,.055,red,.034);rr(torso,-.083,.622,.051,.39,.051,.354,.023,0xec5427,.009);
 rr(torso,.166,.35,.181,.022,.489,.028,.009,ivory,.004);
 for(let i=0;i<3;i++)ball(torso,.116,.198+.134*i,.18,.021,.021,.014,lightGold);
 let pack=group(torso,-.29,.388,-.084);rr(pack,-.023,0,0,.315,.575,.32,.107,0xbc6425,.034);rr(pack,-.03,.168,.027,.344,.208,.345,.068,ochre,.028);rr(pack,-.07,-.084,.169,.195,.201,.043,.033,0xe59839);box(pack,-.076,.019,.21,.065,.066,.023,lightGold);straps.push(pack);
 const band=rr(torso,-.12,.415,.189,.069,.447,.041,.027,0x70432a,.013);band.rotation.z=.23;
 for(let j=0;j<2;j++){let g=group(torso,-.19,.69-j*.04,-.19);
 ext(g,0,0,0,shape([[0,0],[-.289,.017],[-.591,.13],[-.548,.023],[-.65,-.002],[-.288,-.139],[-.017,-.107]]),.05,j?0xb4261d:0xf04526,.01);ties.push(g)}
 function joint(p,thick,m){let g=group(p);let o=object(g,new T.CapsuleGeometry(thick,1-2*thick,6,14),m);return g}
 for(let j=0;j<2;j++){
 let a=group(root),f=group(a);
 rr(f,.052,-.018,0,.347,.168,.205,.079,0xe8d1a6,.023);rr(f,.049,-.078,0,.389,.073,.216,.032,0xfff4d6,.014);
 rr(f,-.015,.022,.009,.225,.102,.201,.046,0xa54326,.018);for(let k=0;k<2;k++)box(f,.042+k*.045,.026,.115,.021,.078,.01,ivory).rotation.z=.36;
 let shade=j?0x293849:0x1a2b3b;
 let thigh=rod(a,0,0,0,.112,1,shade),calf=rod(a,0,0,0,.096,1,shade),knee=ball(a,0,0,0,.109,.111,.108,shade),sock=rod(a,0,0,0,.098,.08,0x3e5664);
 shoes.push({a,f,thigh,calf,knee,sock});
 let b=group(root),suit=j?coat:teal;
 let upper=rod(b,0,0,0,.105,1,suit),fore=rod(b,0,0,0,.09,1,suit),elbow=ball(b,0,0,0,.103,.103,.103,suit),shoulder=ball(b,0,0,0,.109,.117,.113,suit),cuff=rod(b,0,0,0,.098,.101,teal),hand=group(b);
 ball(hand,0,0,0,.092,.111,.091,skin);ball(hand,.056,.043,.035,.048,.066,.05,skin);
 if(j) {let badge=ball(b,0,0,0,.061,.061,.025,0xfad097);hands.badge=badge}
 hands.push({b,upper,fore,elbow,shoulder,hand,cuff})
 }
 const contact=shadow(scene,0,.009,0,1.66,.58,.83);
 return {root,torso,face,shoes,hands,heads,ties,contact,pack,band}
}
function ramp(t,a,b,w){let u=cl(t-a,0,b-a),d=b-a;return (u<w?u*u/(2*w):u>d-w?d-w-(d-u)*(d-u)/(2*w):u-w/2)/(d-w)}
function pos(t){return -.8+8.4*ramp(t,1.36,6.7,.6)+11.16*ramp(t,8.04,13.89,.64)+14.7*ramp(t,20.25,27.07,.87)}
function walk(t){
 let {root,torso,face,shoes,hands,heads,ties,contact,pack,band}=hero;
 let x=pos(t),v=(pos(t+.008)-pos(t-.008))/.016,mov=cl(v/1.5),phase=(x+.8)/1.59;
 let front=(1-S(1.05,1.41,t))+bump(6.93,7.23,7.71,8.09,t)+bump(26.88,27.45,28.34,28.82,t)+S(30,30.55,t);
 let turn=0,delight=bump(4.75,5.12,7,7.3,t)+bump(14.2,14.6,15.39,15.6,t)+bump(17.4,17.8,27,27.25,t)+bump(28.56,28.85,30.12,30.38,t);
 let jumping=cl((t-6.18)/.78),jump=.74*4*jumping*(1-jumping),squat=.14*bell(t,6.14,.12)+.115*bell(t,6.98,.098)+.16*bell(t,14.61,.22);
 let cheer=bump(26.95,27.24,28.14,28.62,t),hip=1.01-.063*mov*sq(cos(TAU*phase))+jump-squat-.018*front+.01*cos(t*4);
 root.position.set(x,0,.937*bump(20.16,20.87,22.33,23.13,t));contact.position.x=x;contact.position.z=root.position.z;contact.material.opacity=.91-jump*.73;
 torso.position.set(0,hip,0);torso.rotation.z=-.09*mov-.08*squat+.08*delight+.03*sin(t*5);
 face.position.x=.047*(1-front);face.rotation.z=.047*sin(t*4.4)+.055*mov+.135*delight+.08*cheer;
 heads.forEach((h,i)=>h.visible=i===(front>.52?2:turn>.53?3:delight>.32||front>.23?1:0));
 pack.position.x=-.307+.215*front;pack.position.z=-.06-.22*front;band.visible=front<.5;
 ties.forEach((o,j)=>o.rotation.z=.58-.49*mov+.22*j+.113*sin(9*t-j*.8)+.26*front);
 for(let j=0;j<2;j++){
 let side=2*j-1,{f,thigh,calf,knee,sock}=shoes[j],u=(phase+j*.5)%1;
 let sw=u<.49?0:(u-.49)/.51,w=sin(PI*sw),dx=(u<.49?.3895-1.59*u:mix(-.3895,.3895,S(0,1,sw)))*mov;
 let dz=.115*side*(1-front),ankle=V(dx+(.125-.078*front)*side*(1-mov)+front*.06*side-(j?.35:.1)*jump,.123+w*.197*mov+jump*(j?1.24:1.07),dz);
 let pelvis=V(side*.119*front,hip,dz);let diff=ankle.clone().sub(pelvis),bend=sqrt(max(.002,.452**2-sq(diff.length()/2)));
 let kn=pelvis.clone().lerp(ankle,.5).addScaledVector(V(-diff.y,diff.x,0).normalize(),bend*(1-.61*front));
 strut(thigh,pelvis,kn);strut(calf,kn,ankle);knee.position.copy(kn);sock.position.copy(ankle).lerp(kn,.16);sock.quaternion.copy(calf.quaternion);f.position.copy(ankle);f.rotation.y=(j?-1.03:1.25)*front;f.rotation.z=mov*(-.46*sin(TAU*sw)*w+.09*cos(u*TAU))-.34*jump;
 let {shoulder,elbow,upper,fore,hand,cuff}=hands[j];let sh=V(.04*mov+side*(.039+front*.207),hip+.532,.21*side*(1-front)+.14*front);
 let carry=bump(5.79,6.39,14.86,15.28,t),up=bell(t,6.52,.35)+bell(t,15,.21),wave=bump(.19,.5,.99,1.46,t)+bump(30,30.34,31.67,32.45,t),push=bump(16.04,16.39,16.73,16.91,t);
 let tx=-dx*.92+.106+.042*mov+.216*front*side,ty=-.624+mov*.146*sq(cos(TAU*u));
 tx=mix(tx,(j?.655:.49)-.068*up,carry);ty=mix(ty,-.173+.474*up+.04*sin(10*t)+.065*front,carry);
 if(j){tx=mix(tx,.641,push);ty=mix(ty,-.229,push)}
 else {tx=mix(tx,-.25,front*carry);ty=mix(ty,-.55,front*carry)}
 tx=mix(tx,.477*side,cheer);ty=mix(ty,.435,cheer);
 if(j){tx=mix(tx,.37+.15*sin(15*t),wave);ty=mix(ty,.416+.07*cos(15*t),wave)}
 let d=min(.664,Math.hypot(tx,ty)),a=Math.atan2(ty,tx),b=sqrt(max(0,.34**2-d*d/4));
 let el=sh.clone().add(V(cos(a)*d/2+sin(a)*b*(front>.4?side:1),sin(a)*d/2-cos(a)*b*(front>.4?side:1),0)),wrist=sh.clone().add(V(d*cos(a),d*sin(a),0));
 if(j){el.z+=push*.13;wrist.z+=push*.24}shoulder.position.copy(sh);strut(upper,sh,el);strut(fore,el,wrist);elbow.position.copy(el);hand.position.copy(wrist);cuff.position.copy(wrist).lerp(el,.318);cuff.quaternion.copy(fore.quaternion);if(j)hands.badge.position.copy(sh).lerp(el,.48).add(V(0,0,.087))
 }
 return x
}

const machineX=20.88;
function machine(){
 let base=group(scene,machineX,0,-.12),drive=group(base,0,1.58,.04);
 shadow(base,0,.012,0,4.67,1.36);rr(base,0,.158,0,3.22,.314,.92,.097,deep,.043);rr(base,0,.38,0,3.02,.28,.82,.097,petrol,.035);
 rr(base,0,.524,0,3.26,.107,.89,.032,brass,.019);
 for(let sign of [-1,1]){
 let x=1.284*sign;rod(base,x,1.24,0,.093,1.51,rich);rod(base,x,1.15,0,.136,.87,petrol);
 for(let k=0;k<4;k++)rod(base,x,.8+.224*k,0,.156,.07,brass);
 ball(base,x,2.062,0,.135,.182,.135,lightGold);
 }
 rr(base,-1.375,1.06,.254,.487,.959,.275,.098,petrol,.033);let btn=basic(0xec4633);rod(base,-1.375,1.278,.433,.143,.1,brass,'z');rod(base,-1.375,1.278,.5,.115,.097,btn,'z');
 for(let i=0;i<5;i++){let m=basic(0xffed94);rod(base,-.633+i*.316,.342,.43,.062,.074,m,'z');lights.push(m)}
 rod(drive,0,0,0,1.036,.408,petrol,'z',true);rod(drive,0,0,.23,.923,.094,deep,'z',true);ring(drive,0,0,.29,.948,.068,brass);
 for(let i=0;i<32;i++){let a=TAU*i/32;box(drive,.856*sin(a),.856*cos(a),.31,.026,.067+i%2*.059,.034,ivory).rotation.z=-a}
 let core=gear(drive,0,0,.38,.735,18,brass);
 let gears=[[- .954,.188,.34,8],[.966,-.283,.429,10],[-.668,-.667,.286,7],[.802,.634,.36,9]].map(([x,y,rad,n],i)=>{
 let g=gear(drive,x,y,.39,rad,n,i%2?rich:lightGold);return {g,x,y,rad,n}})
 rod(drive,0,0,.51,.414,.12,rich,'z',true);rod(drive,0,0,.606,.362,.09,deep,'z',true);ring(drive,0,0,.656,.373,.031,lightGold);
 const top=group(base,0,2.602,0);rod(top,0,.04,.058,.654,.144,petrol);rod(top,0,.136,.058,.717,.075,brass);rod(top,0,.215,.058,.561,.095,deep);
 let knob=basic(0xffc661);rod(top,0,.256,.058,.468,.064,knob);let lift=group(top);
 for(let s of [-1,1]){let g=group(lift,.85*s,.18,.13);rod(g,0,0,0,.14,.168,brass,'z');beam(g,[0,0,0],[-s*.168,.41,0],.066,petrol);rr(g,-.174*s,.49,0,.132,.29,.238,.045,lightGold)}
 let spark=glow(drive,0,0,.85,2.8,0xff951e,0);
 robot={core,gears,lift,knob,btn,spark,top,base};
 star=group(scene);ext(star,0,0,0,cutStar(.315,.59),.079,brass,.025);
 ext(star,0,0,.068,cutStar(.26,.59),.035,basic(0xffed91),.012);
 let light=glow(star,0,0,.12,1.72,0xffc55e,.77);starLight=place(new T.PointLight(0xffaa51,1,3.24),scene);starLight.decay=1.4;
 payload=group(scene);print(payload,'lantern',0,-.889,0,1.376,4);beamGlow=glow(payload,0,.06,.018,3.38,0xff9c21,.52);
 mainLight=place(new T.PointLight(0xff9333,2,6.5),scene);
}
function animateStory(t,x){
 const {core,gears,lift,btn,spark,knob,top}=robot,ignition=S(15.19,15.49,t),release=S(17.38,18.48,t),build=S(17.89,18.8,t),start=S(16.18,16.6,t);
 let theta=.014*t+max(0,t-15.55)*.19+max(0,t-16.38)*2.6;
 core.rotation.z=theta;gears.forEach(({g,x,y,n},i)=>{let v=S(13.36+.21*i,14.15+.21*i,t),q=1-v;g.rotation.z=-theta*18/n+.31;g.position.set(x*(1+.87*q),y+q*(1.12+i*.27)+.58*sin(v*PI),.39+q*.64);g.scale.setScalar(max(.001,v+.11*sin(v*PI)))});
 btn.color.set(t>16.36?0x8df9bb:0xff4233);knob.color.set(t>16.29?0xffed73:0x7a5234);
 lights.forEach((m,i)=>m.color.set(t>15.4+i*.21?0xffdc68:0x2a3b36));
 spark.material.opacity=ignition*(1-release)*(.42+.13*sin(t*10))+.75*bell(t,15.56,.19);
 lift.children.forEach((p,i)=>p.rotation.z=(i?-1:1)*(.8*S(18.71,19.62,t)+.24*start));
 top.position.y=2.603+.141*sin(PI*S(16.42,18.39,t));
 let hand=hero.hands[1].hand.getWorldPosition(V());hand.add(V(.086,.259,.008));
 let falling=S(3.86,6.56,t),p=V(mix(7.36,8.037,falling)+1.31*sin(PI*falling),mix(6.73,3.04,falling)+.34*sin(falling*TAU),.14);
 p.lerp(hand,S(5.79,6.53,t));let toss=S(14.68,15.52,t);
 p.lerp(V(machineX,1.58,.635),toss);p.y+=.92*sin(PI*toss);
 p.lerp(V(machineX,3.68,.59),release);star.position.copy(p);
 star.visible=t>3.81&&t<19.04;star.rotation.z=TAU*(falling*1.45-.45)+.13*sin(6*t)*(1-ignition)+TAU*toss+TAU*release;star.rotation.y=sin(t*6)*.32*(1-ignition);
 let size=(1+.055*sin(7*t)+.20*bell(t,6.54,.16))*(1-.86*build);star.scale.setScalar(max(.002,size));
 lampPosts.forEach((q,i)=>q.intensity=(3.05+.39*sin(4*t+i))*S(20.2+i*1.49,21.4+i*1.49,t));starLight.position.copy(p).add(V(0,.04,.45));starLight.intensity=(1.2+4*bell(t,15.53,.26))*(t>4?1:0)*(1-build);
 let up=S(19.03,20.42,t),travel=ramp(t,19.7,27.05,1.15);
 payload.position.set(machineX+14.5*travel+.135*up*sin(3*t),3.68+.58*up-.78*S(20.64,22.54,t)+.24*sin(3.1*t)*up+1.7*S(26.8,30.87,t),.26-.68*travel);
 payload.scale.setScalar(max(.001,(build+.119*sin(PI*build))*(1-.23*travel)));payload.rotation.z=.089*sin(4*t)*up-.137*sin(PI*travel);payload.visible=t>17.89;
 beamGlow.material.opacity=.35+.114*sin(5*t);mainLight.position.copy(payload.position).add(V(0,-.06,.47));mainLight.intensity=build*(4.7+.7*sin(4*t));
}
function animateWorld(t,x){
 const dark=S(15.85,22.31,t),gold=bump(8.59,16.51,17,21.37,t),night=S(18.36,22.8,t);
 const act=bump(5.13,6.38,7.7,8.9,t),macro=bump(12.84,14.49,17.01,18.48,t),end=S(25.59,29.51,t);
 let cx=x+1.056+.242*act+.17*macro+.187*sin(.43*t)-.09*end;
 const cz=13.1-1.6*act-2.4*macro+3.81*end+.27*sin(1.2*t)+.79*bell(t,19.32,1.03)-1.16*bell(t,1.5,1.9);
 const cy=4.14-.61*act-.83*macro+.41*sin(t*.91)+1.62*end+.55*bell(t,11.82,.86);
 let ty=2.02+.44*bell(t,6.23,.93)-.383*macro+.6*bell(t,19.26,1.2)+.797*end;
 cam.position.set(cx+.64*sin(.56*t),cy,cz);if(view.yaw||view.pitch||view.zoom!==1){
    const aim=V(cx,ty,0), arc=new T.Spherical().setFromVector3(cam.position.sub(aim));
    arc.theta+=cl(view.yaw,-.28,.28);arc.phi=cl(arc.phi-view.pitch,.97,1.65);arc.radius*=cl(view.zoom,.80,1.11);
    cam.position.setFromSpherical(arc).add(aim)
   }
   cam.lookAt(cx,ty,0);cam.updateMatrixWorld();
 sun.position.set(cx-7.3,12.6,8.25);sun.target.position.set(cx,0,-1.25);
 hemi.color.set(color(0xfff9ed,0x9db9fd,dark));hemi.groundColor.set(color(0xffdeb9,0xcca391,dark));hemi.intensity=1.956-.18*gold-.43*dark;
 sun.color.set(color(color(0xfff5e3,0xffc382,gold),0xc3cfff,dark));sun.intensity=2.15+.22*gold-1.45*dark;
 fog.color.set(color(color(0xffeac2,0xffc693,gold),0x2e517d,dark));fog.density=.013+.0028*night;
 for(let [m,k] of art){let col=[0x8ba5ca,0xffeada,0x7499da,0xb8c7fb,0xffedbe,0x7788aa][k];m.color.set(color(color(0xffffff,0xffe6c9,gold*.87),col,dark))}
 wind.forEach(([f,a])=>{f.rotation.z=.017*sin(t*2.46+a);f.position.x=a-f.rotation.z*f.scale.y*.5});
 floaters.forEach(([p,y,a])=>{p.position.y=y+.036*sin(3.28*t+a);p.rotation.z=.031*sin(t*1.9+a)});
 waves.forEach(([a,x,w,s])=>{a.position.x=x+.31*sin(t*1.43+s);a.scale.x=w*(.86+.5*sin(s+2.56*t))});
 lamps.forEach(([p,x,s])=>{p.rotation.z=.108*sin(2.5*t+x);s.material.opacity=.1+.38*dark+.05*sin(x+t*2.56)});
 boat.position.set(8.6-.685*t,-.658+.03*cos(2.7*t),2.26);boat.rotation.z=.025*cos(t*2.55);
 birds.forEach(([a,x,y,ws],i)=>{a.position.x=x+t*1.21;a.position.y=y+.36*sin(t*2+i);ws.forEach((h,j)=>h.rotation.z=(j?1:-1)*.45*sin(t*9+i))});
 moonLamps.forEach(([a,l,x,y,z,w],i)=>{let k=S(21.47+i*.183,23.72+i*.183,t);a.visible=k>0;a.scale.setScalar(k*w*1.06);a.position.set(x+.45*sin(t+i),(.52+y)*k+.234*max(0,t-25.1)+.19*sin(2.3*t+i),z);a.rotation.z=.13*sin(t*2.36+i)});
 return {night,gold,dark,cx}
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
function sky(c,t,{dark,gold,cx,night}){
 let a=color(color(0x5199c8,0xdd7d76,gold),0x0c1945,dark),b=color(color(0xd6efd9,0xffbd71,gold),0x164689,dark),e=color(color(0xffdf9a,0xffdeb5,gold),0x9876ad,dark);
 c.fillStyle=grad(c,0,-20,0,580,a,b,e);c.fillRect(0,0,1200,900);
 let x=974-cx*8.9,y=161+129*gold+237*S(16.55,19,t);halo(c,x,y,312,.8*(1-dark),'255,242,176');c.globalAlpha=1-S(16.62,18.66,t);ellipse(c,x,y,68,68,'#fff4c6');c.globalAlpha=1;
 if(dark>0){
 let mx=1272-cx*6.64,my=157+32*cos(t*.246);
 halo(c,mx,my,187,.65*night,'255,218,143');c.globalAlpha=night;ellipse(c,mx,my,48,48,'#fff2be');ellipse(c,mx-17,my-4,11,7,'#ffdfa050');ellipse(c,mx+8,my+19,13,8,'#efb56a4a');
 for(let i=0;i<76;i++){let u=pseudo(i)*1425-cx*4,v=pseudo(100+i)*370;let k=1.35+1.3*sin(t*3.5+i);flash(c,u,v,k*1.43,'#fff5d8')};c.globalAlpha=1
 }
}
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
 if(n>44){let dl=r*pow(1-u,1.8)*.119;path(c,[[xx,yy],[xx-cos(a)*dl,yy-sin(a)*dl-6*u]],null,tint,1.92*k)}
 if(i%4===0)flash(c,xx,yy,8*k,tint,i+u);else ellipse(c,xx,yy,3*k,3*k,tint);halo(c,xx,yy,11*k,.44)
 }c.restore()
}
function fx(c,t,{night,dark,gold,cx}){
 // small reflected streaks down the canal below the nearest glowing lights
 c.save();c.globalCompositeOperation='screen';
 if(dark>.08){
 for(let [q] of lamps){let [x,y]=projected(q,0,-.38,.02);if(x< -100||x>1300)continue;
 halo(c,x,y,104,.34*dark,'255,116,35');
 let world=q.getWorldPosition(V());let v=V(world.x,-.628,1.95).project(cam),rx=(v.x+1)*600,ry=(1-v.y)*450;
 for(let i=0;i<22;i++){let u=pseudo(i+40),xx=rx+(pseudo(i)-.5)*112+18*sin(i+t*3.9),yy=ry+u*181;
 c.globalAlpha=.47*dark*(.64+.36*sin(t*4+i));ellipse(c,xx,yy,3+23*pseudo(i+1),1.5,'#ffd476');c.globalAlpha=1}
 }
 for(let a of buildings){
 let k=a.userData.tag,pts=k==='shops'?[[.14,.36],[.46,.38],[.66,.36],[.859,.36],[.14,.68],[.53,.68],[.8,.68]]:k==='factory'?[[.25,.37],[.5,.32],[.8,.35]]:k==='garden'?[[.53,.57],[.526,.72]]:k==='bridge'?[[.21,.55],[.706,.55],[.97,.524]]:[];
 for(let [u,v] of pts){let [x,y]=projected(a,u-.5,v-.5);if(x>-70&&x<1270)halo(c,x,y,74,.29*dark,'255,130,35')}
 }}
 for(let i=0;i<46;i++){let u=(pseudo(i+71)*3100-cx*(20+88*pseudo(i+3))+15*t+4100)%1510-150,v=(pseudo(i)*944-t*(8+15*pseudo(500+i))+1720)%911;
 let alpha=.38+.37*cos(t*(2.1+pseudo(67+i))+i);
 c.globalAlpha=alpha;ellipse(c,u,v,1.3+1.7*pseudo(i),1.3+1.7*pseudo(i),'#ffedab');halo(c,u,v,13,.39);c.globalAlpha=1}
 c.restore();
 if(t>3.81&&t<18.9){
 let [x,y]=projected(star);
 c.save();c.globalCompositeOperation='screen';
 halo(c,x,y,124,.46,'255,158,46');
 for(let i=0;i<22;i++){
 let u=(t*1.31+pseudo(i+21))%1,a=TAU*pseudo(i)+2*t,d=(31+49*u),tail=1-S(5.46,6.48,t);
 let xx=x+cos(a)*d+u*85*tail,yy=y+sin(a)*d-u*234*tail;
 c.globalAlpha=.87*(1-u);flash(c,xx,yy,(4+8*pseudo(900+i))*(1-u),'#ffef94',a)
 }c.restore();
 sparks(c,x,y,6.51,t,31,158,'#ffda65',57,.74);sparks(c,x,y,15.49,t,43,193,'#ff9b21',101,.82);
 }
 if(t>17.9){
 let [x,y]=projected(payload,0,.19,0);c.save();c.globalCompositeOperation='screen';halo(c,x,y,150,.46*S(17.9,18.48,t),'255,113,25');
 if(t>18.54)for(let i=0;i<21;i++){let a=pseudo(i)*TAU+t,u=(pseudo(i+21)+t*.795)%1;
 c.globalAlpha=.81*(1-u);flash(c,x+sin(a)*73-u*128*(1-S(26,27,t)),y+u*186+57*cos(a),5+3*sin(3*t+i),'#ffcf78',a)}
 c.restore();sparks(c,x,y,18.36,t,48,238,'#ffc538',70,.98)
 }
 let [ax,ay]=projected(hero.root,0,1.22,0);
 if(t>24.3){
 for(let [a,x,y,rad,col] of [[25.06,915,247,124,'#ff9841'],[26.25,223,241,183,'#eaab54'],[26.86,987,187,186,'#f88248'],[27.54,644,223,151,'#ffc865'],[28,314,292,113,'#fb7855'],[28.61,947,316,143,'#ffcf87'],[29.14,135,137,140,'#ffae44'],[30.24,817,167,136,'#ffc762']]){
 sparks(c,x-27*(t-a),y,a,t,69,rad,col,84,1.55)
 }
 }
 // wind carries paper leaves at different depths
 for(let i=0;i<19;i++){let u=(pseudo(i+322)*2000+5000-51*cx-29*t+42*sin(i+2*t))%1590-170,v=(pseudo(i+405)*980+72*t+36*sin(i+t))%1060-65;
 c.save();c.translate(u,v);c.rotate(i+t*2);c.scale(.43+.54*sin(t*3+i),1);let sz=5+8*pseudo(i+29);path(c,[[0,-sz],[sz*.64,0],[0,sz],[-sz*.3,.15*sz]],i%2?'#f49631':'#f1c14c');c.restore()}
 let v=c.createRadialGradient(600,428,324,600,428,790);v.addColorStop(0,'#27132300');v.addColorStop(1,'#230b2046');c.fillStyle=v;c.fillRect(0,0,1200,900)
}

function textLine(c,str,x,y,size,fill,space=2,stroke=null){
 let k=[...str],w=(size+space)*(k.length-1);c.save();c.font='900 '+size+'px "Songti SC","STSong","Noto Serif CJK SC",serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 for(let i=0;i<k.length;i++){let px=x-w/2+(size+space)*i;
 if(stroke){c.strokeStyle=stroke;c.lineWidth=2.3;c.strokeText(k[i],px,y)}
 c.fillStyle=typeof fill==='function'?fill(i):fill;c.fillText(k[i],px,y)}c.restore()
}
const verses=[
 [2.16,4.36,'清早走过平江路'],[4.43,6.48,'天上掉下颗星星'],[6.62,8.26,'接住啦！'],[8.45,10.94,'捧着一小团光'],[11.08,13.4,'跑到我的小工坊'],
 [13.51,14.98,'装好齿轮'],[15.08,16.28,'放进星星'],[16.35,17.86,'咔哒，转起来'],[18.4,20.36,'变出一盏花灯'],[20.58,22.77,'哎，等等我！'],[23.09,25.47,'灯火沿着河岸跑'],[25.75,27.49,'一盏，又一盏'],[27.6,29.77,'星星住进了苏州']];
function caption(c,t){
 for(let [a,b,s] of verses){if(t<a||t>b)continue;
 let u=S(a,a+.158,t),v=S(b-.158,b,t),h=88,w=s.length*62+62,l=w/2;c.save();c.globalAlpha=u*(1-v);c.translate(600,94-14*(1-u)+5*v);c.rotate(-.008+.006*sin(t*3));c.scale(.94+.06*u,.9+.1*u);
 c.shadowColor='#21120a64';c.shadowOffsetY=6;c.shadowBlur=12;
 path(c,[[-l,-43],[-.55*l,-46],[.04*l,-43],[l*.47,-45],[l,-42],[l-1,1],[l+1,44],[l*.64,42],[l*.13,45],[-l*.47,42],[-l,44],[-l+1,-6]],grad(c,0,-43,0,45,'#fff2ce','#fffae9','#fff6dc'));
 c.shadowColor='transparent';let progress=(t-a)/(b-a-.12)*s.length;
 textLine(c,s,0,3,57,i=>i<progress?'#b87315':'#322637',5);
 c.restore()}
}
function rimPath(c,x,y,w,h,bend){c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x,y+bend,x+w,y);c.lineTo(x+w,y+h);c.quadraticCurveTo(x,y+h+bend,x-w,y+h);c.closePath()}
function globe(c,t,zoom){
 let close=t>20,p=zoom,sc=1+2.09*p,R=330*sc,X=600,Y=366+85*p;
 c.save();
 // a dark, glowing tabletop and tiny gilded flecks
 c.fillStyle=grad(c,0,0,0,900,'#0a2932','#0c5050','#1f5550','#133a36');c.fillRect(0,0,1200,900);
 for(let i=0;i<44;i++){
 let x=pseudo(i)*1220,y=pseudo(i+76)*610,h=.2+.16*sin(t*1.4+i);halo(c,x,y,18+61*pseudo(i+333),h,'252,181,78');if(i%3)flash(c,x,y,4+7*pseudo(i+88),'#efc275',.2*t)}
 c.save();c.translate(600,400);c.scale(sc,sc);c.translate(-600,-400);
 c.fillStyle=grad(c,0,572,0,920,'#b87239','#d39854','#93542d');c.fillRect(-10,559,1220,371);
 for(let i=0;i<55;i++){let y=560+pseudo(i+31)*334;ellipse(c,1300*pseudo(i+68),y,77+101*pseudo(i+161),.77,'rgba(89,37,14,0.18)')}
 let draw=(k,x,y,w)=>{let im=assets[k];c.drawImage(im,x,y,w,w*im.height/im.width)};
 c.shadowColor='#21111bad';c.shadowBlur=23;c.shadowOffsetY=13;draw('garden',-234,164,644);draw('shops',866,249,598);c.shadowColor='transparent';
 c.lineWidth=4;c.strokeStyle='#d8ad64';for(let [x,y,w] of [[116,101,160],[1090,165,148],[953,38,96],[256,-34,113]]){path(c,[[x,-3],[x,y+20]],null,'#c59245',4);c.save();c.translate(x,y);c.rotate(.086*sin(t*2+x));draw('lantern',-w/2,0,w);c.restore();halo(c,x,y+w*.52,w*.78,.27)}
 ellipse(c,592,787,461,81,'#47230d60');ellipse(c,602,784,436,74,'#63320f8f');ellipse(c,600,774,404,68,'#f6d89d');ellipse(c,600,772,386,63,'#9c5428');
 draw('lotus',-83,630,326);draw('lotus',941,654,344);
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
 let m=grad(c,235,0,965,0,'#4d1511','#a9351d','#c73f26','#96251b','#4d1510'),g=grad(c,221,0,980,0,'#894118','#ffd173','#e6983a','#ffda86','#af5c24');
 ellipse(c,600,745,355,72,m);rimPath(c,600,587,351,157,107);c.fillStyle=m;c.fill();c.lineWidth=3;c.strokeStyle='#722717';c.stroke();
 for(let [y,h] of [[585,16],[608,4],[723,5],[737,15]]){rimPath(c,600,y,355,h,109);c.fillStyle=g;c.fill()}
 rimPath(c,600,638,245,103,42);c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#723c24';c.stroke();rimPath(c,600,644,239,91,42);c.strokeStyle='#fff0a2';c.lineWidth=2;c.stroke();
 for(let x of [380,820]){ellipse(c,x,695,7,7,'#894314');ellipse(c,x-1,693,5,5,'#fff19a')}
 c.shadowColor='#fff0a2';c.shadowOffsetY=2;textLine(c,'苏州拾星记',600,709,63,'#772318',11);c.shadowColor='transparent';
 c.restore();c.restore()
}
function compose(c,t,env){
 let zoom=S(.93,2.57,t)*(1-S(29.33,30.99,t));
 if(zoom>=.999)c.drawImage(stage,0,0,1200,900);else globe(c,t,zoom);
 if(view.sub)caption(c,t);
 c.save();c.globalAlpha=.047;c.globalCompositeOperation='soft-light';c.drawImage(texture,0,0,1200,900);c.restore()
}

const draw=t=>{const x=walk(t);animateStory(t,x);const env=animateWorld(t,x);r.render(scene,cam);st.save();st.scale(D,D);sky(st,t,env);st.drawImage(r.domElement,0,0,1200,900);fx(st,t,env);st.restore();ctx.save();ctx.scale(D,D);compose(ctx,t,env);ctx.restore()};
await load();environment();batchStatic();hero=makeHero();machine();
r.domElement.addEventListener('webglcontextlost',()=>mount.dispatchEvent(new Event('lost')));
return {draw,canvas:out,snapshot:()=>new Promise(resolve=>stage.toBlob(resolve,'image/png'))};
}
