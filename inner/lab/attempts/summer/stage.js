export async function makeScene(mount,view,getModel){
'use strict';
const T=THREE,PI=Math.PI,TAU=2*PI,{sin,cos,sqrt,abs,pow,min,max,exp}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,u)=>a+(b-a)*u,sq=x=>x*x,S=(a,b,t)=>{let u=cl((t-a)/(b-a));return u*u*(3-2*u)},bump=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t)),bell=(t,c,w)=>exp(-sq((t-c)/w)),V=(...arg)=>new T.Vector3(...arg),C=x=>new T.Color(x);
let seed=71342;function rand(a=0,b=1){seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const choose=a=>a[Math.floor(rand(0,a.length))],color=(a,b,c)=>'#'+C(a).lerp(C(b),c).getHexString();
const W=Math.min(1440,Math.max(672,8*Math.floor((mount.parentElement.clientWidth||840)*Math.min(2,devicePixelRatio)/8))),H=W*.75;
const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a},out=canvas(W,H),stage=canvas(W,H),ctx=out.getContext('2d'),st=stage.getContext('2d'),D=W/1200;
out.setAttribute('aria-label','按下夏天 · 拖动调整机位，轻点暂停或继续');mount.replaceChildren(out);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,4/3,.15,95);
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;
const hemi=new T.HemisphereLight(0xfff4f3,0xffe2bc,1.54),sun=new T.DirectionalLight(0xffdfb0,2.27);
scene.add(hemi,sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,far:58,near:.5});sun.shadow.mapSize.set(W<960?1024:2048,W<960?1024:2048);sun.shadow.bias=-.00038;sun.shadow.normalBias=.018;sun.shadow.camera.updateProjectionMatrix();
const fog=scene.fog=new T.FogExp2(0x9bd8f3,.022);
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
 const buf=await getModel(['mika','nagisa','seia'][k]);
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
const topRing=(p,x,y,z,r,d,m)=>{let o=ring(p,x,y,z,r,d,m);o.rotation.x=-PI/2;return o};
function paint(w,h,fn){let cv=canvas(w,h),c=cv.getContext('2d');fn(c,w,h);let m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m}
function decal(p,x,y,z,w,h,map,flat=false,lit=false){
 let m=lit?new T.MeshLambertMaterial({map,alphaTest:.15}):new T.MeshBasicMaterial({map,alphaTest:.15}),o=object(p,pl,m,x,y,z,false);o.scale.set(w,h,1);if(flat)o.rotation.x=-PI/2;o.receiveShadow=lit;return o
}
function radial(c,x,y,r,stops){let g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach((a,i)=>g.addColorStop(i/(stops.length-1),a));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function star(c,x,y,w,h,fill){c.beginPath();c.moveTo(x,y-h);for(let [a,b,e,f] of [[.1,-.12,1,0],[.1,.12,0,1],[-.1,.12,-1,0],[-.1,-.12,0,-1]])c.quadraticCurveTo(x+a*w,y+b*h,x+e*w,y+f*h);c.fillStyle=fill;c.fill()}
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
// Sea and sky share a horizon. World-space wavelets and foam move independently of the camera.
let Mika,Nagi,Seia;
const gold=metal(0xffbd59),blue=0x215aa2,aqua=0x1fc2ca,coral=0xf55755,honey=0xffb542,cream=0xfff4d6,wood=0xaa5533,cocoa=0x663645,canary=0xffd65d,rose=0xff839d,leaf=0x12907d,glint=basic(0xffeaac),pearl=basic(0xfff9d8),snow=0xfffcf0;
const highway=group(scene),cove=group(scene),beach=group(scene),resort=group(scene),camp=group(scene),hills=group(scene),table=group(scene),gulls=[],sails=[],haze=[],cables=[],beacons=[],splash=[],splinters=[],deck=[],particles=[],caps=[],dunes=[];
let carShade,remote,button,remoteHalo,cover,guesthouse,roof,marquee,jet1,jet2,circle,firelight,lantern;
const tc={value:0},golden={value:0},midnight={value:0};
const lon=`uniform float t,g,n;varying vec3 wp;
float h(vec2 x){return fract(sin(dot(x,vec2(49.631,37.177)))*4318.81);}
vec3 grade(vec3 a,vec3 b,vec3 c){return mix(mix(a,b,g),c,n);}
`;
function surface(geo,fs){
 let m=new T.ShaderMaterial({uniforms:{t:tc,g:golden,n:midnight},side:T.DoubleSide,
 vertexShader:`varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:lon+fs+'\n#include <colorspace_fragment>\n}'});
 return object(scene,geo,m,0,0,0,false)
}
function atmosphere(){
 let softShadow=object(scene,new T.PlaneGeometry(71,11.2),new T.ShadowMaterial({color:0x382c60,opacity:.243,transparent:true,depthWrite:false}),0,.003,1.804,false);softShadow.rotation.x=-PI/2;softShadow.receiveShadow=true;
 let dome=surface(new T.SphereGeometry(68,64,30),`
 void main(){
 vec3 d=normalize(wp-cameraPosition);float v=clamp(d.y*3.5+.038,0.,1.);
 vec3 c0=grade(vec3(.74,.966,1.),vec3(1.,.559,.199),vec3(.131,.173,.532));
 vec3 c1=grade(vec3(.024,.49,.978),vec3(.826,.25,.345),vec3(.016,.041,.209));
 vec3 c2=grade(vec3(.008,.211,.664),vec3(.212,.165,.473),vec3(.002,.007,.068));
 vec3 col=mix(c0,c1,pow(v,.78));col=mix(col,c2,smoothstep(.21,.68,d.y));
 float k=distance(d,normalize(vec3(.086,.108,-1.)));
 col+=g*(1.-n)*vec3(1.,.6,.123)*(.82*exp(-8.*k)+1.5*(1.-smoothstep(.041,.043,k)));
 vec2 u=d.xy*49.;vec2 j=floor(u);float a=h(j);float radius=.028+.092*pow(a,11.);
 vec2 ds=fract(u)-.17-.66*vec2(h(j+6.),h(j-10.));
 float stars=(1.-smoothstep(0.,radius,length(ds)))*(.72+.27*sin(t*1.7+94.*a));
 col+=n*vec3(.94,.941,1.)*step(.72,a)*stars*1.7;
 float moon=length(d.xy-vec2(.119,.16));
 col+=n*(.282*exp(-12.*moon)+1.3*(1.-smoothstep(.03,.031,moon)))*vec3(1.,.938,.724);
 gl_FragColor=vec4(col,1.);`);dome.material.depthWrite=false;dome.renderOrder=-12;
 let sea=surface(new T.PlaneGeometry(116,77),`
 void main(){
 vec2 a=wp.xz;float b=sin(a.x*1.42+a.y*2.8+t*1.96)*.055+.049*sin(a.x*2.45-t*1.56);
 float depth=-a.y-5.+b;
 float w=sin(a.y*12.+sin(a.x*2.+t)+t*2.3)+.5*sin(a.y*31.+a.x*4.-t*4.);
 vec3 surf=grade(vec3(.024,.81,.816),vec3(.894,.383,.265),vec3(.066,.2,.343));
 vec3 off=grade(vec3(.003,.296,.627),vec3(.263,.149,.397),vec3(.006,.049,.205));
 vec3 col=mix(surf,off,clamp(depth/12.+.027*w,0.,1.));
 vec2 j=vec2(a.x*1.72+sin(a.y*4.+t*1.01)*.355,a.y*14.7+b*4.+t*.856);
 float flick=h(floor(j));float q=length((fract(j)-.5)*vec2(.86,1.2));
 float k=1.-smoothstep(.025,.454,q);float gash=pow(max(0.,cos(flick*43.+t*2.23)),7.);
 float wake=exp(-1.16*abs(a.x-.086*(10.-a.y))/(.35-depth*-.128));
 col+=vec3(.846,.938,1.)*k*gash*(.173+.428*step(.91,flick))*(1.-n*.77);
 col+=wake*grade(vec3(.25),vec3(1.78,.786,.145),vec3(.514,.719,.964))*(.17+k*.4+gash);
 col=mix(col,vec3(.86,1.,1.)*(1.-n*.74),smoothstep(1.21,1.32,w)*.48);
 gl_FragColor=vec4(col,1.);`);sea.position.set(0,-.134,-24);sea.rotation.x=-PI/2;
 let sand=surface(new T.PlaneGeometry(83,35),`
 void main(){
 vec2 a=wp.xz;
 float offset=a.y+4.686+.25*sin(a.x*1.32+t*.82)+.48*sin(t*1.7)+.09*sin(a.x*4.-t*2.1)+.025*sin(a.x*15.);
 if(offset<0.) discard;
 float grain=h(floor(a*123.))-.5;
 vec3 col=grade(vec3(1.,.783,.497),vec3(.946,.497,.313),vec3(.137,.096,.213));
 col*=1.+.05*grain+.025*sin(a.x*2.3+sin(a.y*4.35)+a.y*2.);
 col=mix(col*.71,col,smoothstep(.08,1.38,offset));
 col=mix(col,grade(vec3(.994,.999,1.),vec3(1.,.916,.782),vec3(.424,.63,.886)),1.-smoothstep(.057,.218,offset+grain*.097));
 gl_FragColor=vec4(col,1.);`);sand.position.set(0,-.007,7);sand.rotation.x=-PI/2;
 dunes.push(sand)
}
function palm(p,x,z,s,lean=0){
 let tree=group(p,x,0,z);tree.scale.setScalar(s);tree.rotation.z=lean;
 for(let i=0;i<12;i++){
 let b=i*.438;rod(tree,.023*b*b,b+.217,0,.242-.006*i,.467,i%2?0xb96837:0xca8046).rotation.z=-.043*b;
 }
 for(let i=0;i<10;i++){
 let start=group(tree,.592,5.219,0),k=i%3;
 start.rotation.y=i*2.4;start.rotation.z=.236*k-.11;
 let L=rand(2.28,3.21),v=[],ix=[];
 for(let j=0;j<=13;j++){
 let u=j/13,h=.77*sin(u*3.93)-.57*u*u,w=.452*pow(sin(u*PI),.7)*((j==9||j==4)?.43:1),o=j*3;
 v.push(u*L,h,-w,u*L,h+w*.413,0,u*L,h,w);
 if(j)ix.push(o-3,o-2,o,o-2,o+1,o,o-2,o-1,o+1,o-1,o+2,o+1)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();
 let m=mat([0x17866a,0x50bc63,0x95cb55,0x18aa70][i%4]);m.side=T.DoubleSide;object(start,geo,m,0,0,0)
 }
 for(let i=0;i<3;i++)ball(tree,.528+.251*cos(i*2.094),4.995,.236*sin(i*2.094),.232,.27,.232,0x8b4a25)
}
function island(x,z,s,tower=false){
 let q=group(hills,x,-.386,z);q.scale.setScalar(s);
 ball(q,0,-.611,0,4.5,1.612,2.915,0x548c99,false);ball(q,0,.155,0,3.192,1.493,2.226,0x48b892,false);
 for(let j=0;j<7;j++){let a=rand(-3.212,3.212);ball(q,a,.62,rand(-.8,.6),.876,rand(.416,1.239),1.27,choose([0x4eb775,0x248b88,0x55c286]),false)}
 if(tower){
 let r=group(q,0,1.328,0);
 for(let j=0;j<5;j++)rod(r,0,.311+j*.62,0,.676-j*.056,.653,j%2?coral:cream);
 rod(r,0,3.012,0,.784,.124,navy);rod(r,0,3.537,0,.459,.924,glint);
 for(let s of [-1,1])rod(r,.41*s,3.531,.051,.068,.92,navy);
 object(r,new T.ConeGeometry(.77,.759,16),coral,0,4.269,0);rod(r,0,4.667,0,.027,.703,navy);glow(r,0,3.56,.53,2.22,0xffbd6b,.73)
 }
}
function yacht(x,z,s){
 let g=group(scene,x,0,z);g.scale.setScalar(s);
 ext(g,0,.136,0,shape([[-1.16,.25],[1.23,.25],[.86,-.22],[-.72,-.22]]),.674,cream);rod(g,0,1.112,0,.033,2.742,cocoa);
 ext(g,0,.41,0,shape([[.088,0],[.963,0],[.088,1.956]]),.026,snow);
 ext(g,0,.41,0,shape([[-.08,0],[-1.03,0],[-.08,1.637]]),.026,coral);
 box(g,0,.185,.351,1.764,.094,.06,blue);sails.push([g,x,z])
}
function coast(){
 atmosphere();island(-10,-21,1.467,true);island(16,-23,1.6);island(-30,-26,2.02);island(32,-19,1.84,true);
 yacht(4.78,-11,.826);yacht(-5.671,-16,.627);yacht(21.62,-15,1.02);
 for(let j=0;j<13;j++){
 let x=j*7.6-49,y=rand(3.6,10.9),z=rand(-42,-31);
 let g=group(scene,x,y,z);
 for(let i=0;i<12;i++){let l=rand(-5.841,5.841),rr=(1-abs(l)/7);ball(g,l,rand(0,1.998)*rr,rand(-1,1),rand(1.047,2.622),.25+rr*rand(.562,2.093),2.002,basicCloud,false)}
 haze.push([g,x])
 }
 for(let j=0;j<7;j++){
 let q=group(scene),arms=[];
 for(let side of [-1,1]){
 let part=group(q);ext(part,0,0,0,shape([[0,0],[.18*side,.102],[.527*side,.062],[.222*side,.179]]),.058,pearl,.003);arms.push(part)}
 gulls.push([q,...arms])
 }
 batch(hills)
}
const basicCloud=new T.MeshLambertMaterial({color:0xd8eaff,emissive:0x7092ab,fog:false});
function parasol(p,x,z,s,accent){
 let g=group(p,x,0,z);g.scale.setScalar(s);rod(g,0,1.543,0,.051,3.226,cream);
 for(let i=0;i<12;i++){
 let a=i*PI/6,b=a+PI/6,mat1=mat(i%2?accent:cream);mat1.side=T.DoubleSide;
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([0,3.206,0,1.865*cos(a),2.616,1.865*sin(a),1.865*cos(b),2.616,1.865*sin(b),1.865*cos(a),2.427,1.865*sin(a),1.865*cos(b),2.427,1.865*sin(b)],3));
 geo.setIndex([0,2,1,1,2,3,2,4,3]);geo.computeVertexNormals();object(g,geo,mat1,0,0,0)
 }
 ball(g,0,3.261,0,.12,.124,.12,glint);shadow(g,0,.014,0,5.536,3.768,.48)
}
function route(){
 for(let j=0;j<20;j++){let x=j*3.667-35;for(let k=0;k<4;k++)ball(highway,x+rand(-2,2),.12,rand(4.83,7.132),rand(.87,2.01),rand(.431,.901),1.335,choose([0x12755e,0x2a9b78,0x9dcf4e]),false);if(x< -24)palm(highway,x,6.536,1.183,.16)}
 for(let j=0;j<9;j++)ball(highway,-37,0,rand(-3,5),4,rand(1.51,4.67),3.8,0x239878,false);
 box(highway,0,-.181,0,77,.352,6.91,0x8290a9);
 for(let s of [-1,1]){
 box(highway,0,.001,s*3.03,83,.022,.091,cream);box(highway,0,.034,s*3.627,83,.283,.566,cream);
 }
 for(let i=-13;i<=13;i++){
 let x=i*2.901;
 box(highway,x,.002,-2.289,1.471,.024,.109,canary);
 rod(highway,x,.477,-3.733,.087,1.012,cream);
 if(i%3===0)palm(highway,x,-4.409,rand(1.012,1.41),-.19);
 if(i%4===0){
 let q=group(highway,x+3.226,.724,-3.649);
 topRing(q,0,0,0,.43,.114,coral).rotation.x=0;
 for(let j of [-1,1]){rod(q,.435*j,0,0,.118,.234,cream);rod(q,0,.435*j,0,.121,.251,cream,'x')}
 }}
 for(let y of [.419,.88])box(highway,0,y,-3.737,78,.074,.099,snow);
 carShade=shadow(scene,0,.045,0,7.637,4.771,.97);batch(highway)
}

function world(){
 coast();route();decorate();
}
function change(t){
 let sunset=S(31.09,33.344,t),night=S(55.863,56.899,t);
 tc.value=t;golden.value=sunset;midnight.value=night;
 highway.visible=carShade.visible=t<9.86;
 cove.visible=t>=9.86&&t<16.8;beach.visible=t>=16.8&&t<32.4;resort.visible=t>=32.4&&t<56.4;camp.visible=t>=56.4;
 for(let [g,x]of haze){g.position.x=x+.188*t;g.visible=t<56.4}
 for(let [g,x,z]of sails){
 g.rotation.z=.082*sin(t*1.26+x);g.position.set(x+.809*cos(t*.38+z),.049*sin(t*1.37),z+.614*sin(t*.275))
 }
 for(let [i,[q,l,r]] of gulls.entries()){
 q.position.set(mod(t*1.906+6*i,36)-18,3.113+.945*sin(i*5.04+t*.657)+.379*i,-8.891-i*1.826);q.rotation.y=.73;
 l.rotation.z=-.67*cos(5*t+i*2.2);r.rotation.z=-l.rotation.z;q.visible=t<55.93
 }
 fog.density=.017+sunset*.012;fog.color.set(0xb8e9ff).lerp(C(0xffab83),sunset).lerp(C(0x474b9d),night);
 hemi.color.set(0xecfcff).lerp(C(0xffc7bd),sunset).lerp(C(0xabbcff),night);hemi.intensity=1.68-.15*sunset;
 sun.color.set(0xffefd7).lerp(C(0xffba80),sunset).lerp(C(0xffdea4),night);sun.intensity=2.094-.672*night;
 props(t)
}
function garland(p,left,right,y,z,sag=1,lamps=false){
 let coords=i=>[mix(left,right,i),y-sag*sin(i*PI),z];
 tube(p,Array.from({length:11},(_,i)=>coords(i/10)),.018,lamps?cocoa:cream);
 let count=Math.round((right-left)/.686);
 for(let i=1;i<count;i++){
 let [x,b,z]=coords(i/count);
 if(lamps){
 rod(p,x,b-.093,z,.022,.199,cocoa);ball(p,x,b-.228,z,.077,.104,.079,glint,false);glow(p,x,b-.226,z,.681,0xff9922,.809)
 }else{
 let flag=ext(p,x,b,z,shape([[-.26,0],[.262,0],[0,-.493]]),.014,[coral,blue,cream,canary,aqua][i%5],0);flag.rotation.z=-sag*PI*cos(i*PI/count)/(right-left)
 }}
}
function shoreBits(p,side){
 for(let j=0;j<35;j++){
 let x=rand(-8.83,8.83),z=rand(-3.637,3.58);if(z<1.62&&z>-2.4&&abs(x)<3.76)continue;
 if(j%3===0){let o=ext(p,x,.023,z,cutStar(rand(.073,.226),.381),.028,choose([0xff926a,0xf55b52,0xf99c53]),.012);o.rotation.x=-PI/2;o.rotation.z=x}
 else{let q=group(p,x,.015,z);q.rotation.y=x;
 for(let i=-2;i<=2;i++){
 let a=.38*i;ball(q,.052*sin(a),.022,.051*cos(a),.036,.047,.106,j%2?0xffe7b7:0xffc1af).rotation.y=a
 }}
 }
 for(let s of [-1,1]){palm(p,s*6.693,-3.226,1.286,s*.328);palm(p,s*10.232,-1.868,1.041,s*.136)}
}
function welcome(){
 let g=group(cove,3.454,0,-1.641);g.rotation.y=-.219;
 for(let d of [-1,1]){rod(g,d*1.361,1.464,0,.079,2.937,wood);ball(g,d*1.361,2.989,0,.105,.114,.104,honey)}
 rr(g,0,2.052,.068,3.212,1.13,.128,.156,cream);label(g,0,2.219,.152,2.93,.58,'TRINITY','#2a65a5','#fff3bd',87);
 label(g,0,1.714,.154,2.643,.365,'PRIVATE    BEACH','#fff4dc','#214a70',88);
 let r=topRing(g,1.191,.985,.243,.533,.156,coral);r.rotation.x=0;for(let s of [-1,1]){rod(g,1.191+s*.533,.985,.242,.16,.268,snow);rod(g,1.191,.985+s*.533,.242,.16,.268,snow,'x')}
 rod(cove,-6,2.693,-1.913,.047,5.39,wood);rod(cove,6,2.693,-1.913,.047,5.39,wood);garland(cove,-6,6,5.368,-1.917,1.5);
 parasol(cove,-4.498,-1.568,1.229,coral)
}
function cup(p,x,y,z,s,iced=false){
 let q=group(p,x,y,z);q.scale.setScalar(s);
 rod(q,0,.031,0,.325,.054,cream);
 lathe(q,[[0,0],[.137,0],[.15,.055],[.122,.095],[.212,.163],[.241,.23],[.242,.3],[.223,.301],[.204,.165],[0,.128]],.047,snow,1);
 topRing(q,0,.352,0,.233,.013,honey);rod(q,0,.327,0,.218,.014,0x9b3b16);ring(q,.234,.229,0,.094,.018,cream);
 topRing(q,0,.209,0,.207,.014,blue);
}
function pastries(p){
 let g=group(p,-1.273,0,.985);
 rod(g,0,.623,0,.093,1.215,cream);rod(g,0,.089,0,.418,.114,cream);rod(g,0,1.102,0,1.017,.089,cream);topRing(g,0,1.15,0,.979,.024,honey);
 for(let j=0;j<3;j++)cup(g,.624*cos(j*2.095),1.152,.61*sin(j*2.095),.784);
 rod(g,0,1.197,0,.369,.056,snow);rod(g,0,1.41,0,.018,.426,gold);ring(g,0,1.731,0,.085,.027,gold);
 for(let i=0;i<2;i++){
 rod(g,0,1.211+.33*i,0,.392-i*.099,.028,gold);for(let j=0;j<5;j++){
 let x=cos(j*1.256)*(.251-i*.07),z=sin(j*1.256)*(.251-i*.07);
 for(let k=0;k<3;k++)ball(g,x,1.264+.347*i+.038*k,z,.099,.052,.098,k===1?cream:[rose,canary,leaf,coral,wood][j])
 }}
 shadow(g,0,.01,0,2.728,1.563,.62);
}
function mansion(){
 guesthouse=group(scene,1.165,0,-4.262);let q=guesthouse;
 for(let i=0;i<2;i++){
 let y=i*1.736;
 box(q,0,y+.937,0,6.842,1.744,2.407,0xffedd1);
 for(let a=-2;a<=2;a++){
 let x=a*1.298;
 box(q,x,y+.841,1.223,.935,1.34,.058,0x256576);box(q,x,y+.86,1.264,.831,1.12,.042,0xffba5c);box(q,x,y+.861,1.314,.048,1.216,.058,cocoa);
 box(q,x,y+1.033,1.32,.962,.068,.055,cocoa);
 }
 box(q,0,y+.225,1.868,7.674,.242,1.692,wood);box(q,0,y+.807,2.636,7.489,.112,.08,coral);
 for(let j=-10;j<=10;j++)rod(q,.361*j,y+.506,2.63,.035,.663,cream);
 for(let s of [-1,1]){box(q,s*3.454,y+.957,2.503,.188,1.792,.195,coral);glow(q,s*3.116,y+1.267,2.556,1.416,0xff9534,.792)}
 }
 roof=group(scene,1.165,3.514,-4.262);
 for(let j of [-1,1]){let o=box(roof,0,.494,j*1.155,8.42,.276,2.806,0x164468);o.rotation.x=j*.422;
 for(let i=-13;i<=13;i++)rod(roof,i*.304,.625,j*1.162,.064,2.766,0x285374,'z').rotation.x+=j*.422;
 box(roof,0,.014,j*2.46,8.377,.168,.133,honey)}
 box(roof,0,1.083,0,8.589,.188,.255,blue);
 marquee=group(scene,1.165,3.427,-1.459);rr(marquee,0,0,0,2.86,.842,.144,.058,wood);
 label(marquee,0,0,.082,2.74,.747,'♨ 温 泉 乡','#983726','#ffe9ab',81);
 for(let s of [-1,1]){let r=group(q,s*3.467,0,.047);
 for(let j=0;j<4;j++){rod(r,0,.736+j*.537,0,.391,.736,coral);rod(r,0,.937+j*.537,0,.415,.086,cocoa)}
 ball(r,0,2.773,0,.612,.864,.61,0xff744e);glow(r,0,2.894,.617,2.981,0xff972c,.657)}
 // The switch is an oversized toy-like prop.
 remote=group(scene);rr(remote,0,0,0,.693,.32,.49,.079,0x143453,.047);rr(remote,0,.125,0,.72,.107,.52,.042,honey);
 rod(remote,0,.196,0,.191,.09,cocoa);button=rod(remote,0,.306,0,.158,.173,0xfb1a28);ball(button,0,.54,0,.9,.153,.87,0xff3440);
 remoteHalo=glow(remote,0,.38,0,.784,0xff4848,.386);label(remote,0,-.017,.254,.419,.206,'♨','#163158','#ffdb7c',106);
 for(let i=0;i<53;i++){
 let g=ball(scene,0,0,0,1,1,1,choose([0xffe6be,0xfff5f1,0xffdddd,0xffca98]),false);
 splash.push([g,rand(-4.746,4.746),rand(.55,3.387),rand(-4.14,-1.795),rand(.717,1.884),rand(0,.319)])
 }
 for(let j=0;j<52;j++){
 let g=j%3===0?ext(scene,0,0,0,cutStar(rand(.171,.463)),.059,glint,.004):box(scene,0,0,0,.376,.153,.388,choose([wood,honey,blue,cream]));
 splinters.push([g,rand(-3.57,3.57),rand(-3.957,3.957),rand(2.55,8.495),rand(.82,2.624),rand(-4.7,-2.138)])
 }
}
let mist=[];
function jet(){
 let q=group(scene);
 for(let j=0;j<15;j++){
 let m=new T.SpriteMaterial({map:softTexture('255,247,254'),color:0xfffcfd,opacity:.45,transparent:true,depthWrite:false});
 let g=place(new T.Sprite(m),q);mist.push([g,j*2.4,j/15])
 }
 for(let i=0;i<19;i++){
 let a=i*2.411,h=rand(1.991,4.641),r=rand(.325,1.477);
 tube(q,[[0,0,0],[.16*cos(a),.44*h,.16*sin(a)],[r*.53*cos(a),h,.53*r*sin(a)],[r*cos(a),h*.746,r*sin(a)]],rand(.037,.156),i%3?basic(0x86eafa):pearl);
 for(let j=0;j<3;j++){let g=ball(q,0,0,0,.071,.17,.073,i%2?pearl:basic(0x6aeaff),false);caps.push([g,a,r,h,rand(0,1)])}
 }
 return q
}
function tent(p,x,z,s,angle,skin){
 let q=group(p,x,.018,z);q.rotation.y=angle;q.scale.setScalar(s);
 let geom=shape([[-2.327,.04],[0,3.354],[2.327,.04]]);ext(q,0,0,0,geom,3.216,skin);
 ext(q,0,.011,1.644,shape([[-1.636,0],[0,2.744],[1.636,0]]),.063,0x6c2b3a);
 ext(q,0,.024,1.708,shape([[-1.481,0],[0,2.62],[1.49,0]]),.036,basic(0xffb254));
 for(let i of [-1,1]){
 beam(q,[i*2.383,0,1.749],[-.121*i,3.617,1.749],.058,cream);
 beam(q,[0,3.34,1.645],[2.833*i,.095,2.704],.022,honey);
 let a=ext(q,0,0,1.803,shape([[i*1.676,.032],[0,2.837],[i*1.113,.891]]),.04,cream)
 }
 glow(q,0,.993,1.862,5.018,0xffbc65,.514)
}
function lanterns(){
 tent(camp,-4.72,-3.218,1.111,.532,0xff875a);tent(camp,5.371,-3.03,1.174,-.629,0x3985b9);
 for(let side of [-1,1]){rod(camp,side*5.027,2.92,-1.732,.046,5.83,cocoa);palm(camp,7.646*side,-2.74,1.347,side*.23)}
 garland(camp,-5.041,5.041,5.731,-1.741,1.713,true);
 for(let j of [-1,1]){
 let q=group(camp,3.465*j,0,.887);
 for(let y of [.097,.642])rod(q,0,y,0,.203,.117,navy);rod(q,0,.357,0,.153,.474,glint);ring(q,0,.688,0,.19,.028,gold);
 glow(q,0,.417,.064,1.819,0xffb148,.911)
 }
 firelight=new T.PointLight(0xffb655,6.41,8);place(firelight,camp,0,1.831,1.717);
 for(let i=0;i<81;i++){
 let g=glow(camp,0,0,0,rand(.041,.202),0xffda72,1);
 particles.push([g,rand(-6,6),rand(0,4.5),rand(-3,2.3),rand(0,6)])
 }
}
function cards(){
 let g=table;
 for(let [x,z]of [[.086,-.428],[-1.835,.914]]){rod(g,x,.259,z-1.5,.409,.518,wood);rod(g,x,.538,z-1.5,.463,.123,0xfbe0b3);topRing(g,x,.59,z-1.5,.437,.024,coral)}
 rod(g,0,.397,0,1.1,.123,wood);rod(g,0,.46,0,1.032,.028,0x378d81);topRing(g,0,.482,0,1.01,.018,honey);
 for(let k=0;k<3;k++)rod(g,.721*cos(2.094*k),.164,.721*sin(2.094*k),.07,.391,wood);
 shadow(g,0,.018,0,3.306,2.209,.788);
 for(let j=0;j<10;j++){
 let q=group(g,-.36,.503+.016*j,.321);box(q,0,0,0,.239,.018,.336,cream);box(q,0,.01,0,.221,.012,.305,coral)
 }
 for(let [i,txt] of ['A♥','Q♠','J♦','K♣'].entries()){
 let q=group(scene);rr(q,0,0,0,.367,.472,.025,.026,cream,.007);
 label(q,0,0,.015,.341,.345,txt,'#fff8e9',i%2?'#1d3453':'#e73645',87);deck.push(q)
 }
 cup(g,.662,.476,.159,.819);cup(g,-.759,.476,-.239,.75)
}
function decorate(){
 shoreBits(cove);shoreBits(beach);shoreBits(resort);welcome();
 parasol(beach,-5.12,-2.017,1.246,aqua);pastries(beach);mansion();lanterns();cards();
 jet1=jet();jet2=jet();jet1.position.set(-2.653,0,-3.672);jet2.position.set(1.073,0,-3.888);
 for(let g of [cove,beach,resort,camp])batch(g)
}
function props(t){
 const s=t-38.64,boom=S(0,.235,s),fall=S(.16,1.447,s);
 guesthouse.visible=roof.visible=marquee.visible=resort.visible&&s<2.812;
 guesthouse.position.y=.068*bell(s,.064,.077)-5.665*S(.096,.596,s);
 roof.position.set(1.165+1.937*boom+2.986*fall,3.514+4.29*hop(s,0,1.42)-5.62*fall,-4.262-1.06*boom);
 roof.rotation.z=-.69*boom-1.426*fall;
 marquee.position.set(1.165-3.435*S(0,2.056,s),3.427+3.237*hop(s,0,1.723)-4.416*S(.111,1.971,s),-1.459);
 marquee.rotation.z=s<0?0:s*7.13;
 for(let [g,x,y,z,r,d]of splash){
 let v=cl((s-d)/2.183);g.visible=s>d&&v<1;
 if(g.visible){g.position.set(.92+x*(.34+.771*v),y+.762*sin(v*3.129)+v*2.976,z);
 g.scale.setScalar(r*bump(0,.097,.451,1,v))}
 }
 for(let [g,x,v,h,len,z]of splinters){
 let k=cl(s/len);g.visible=k>0&&k<1;
 if(g.visible){g.position.set(.869+x+k*v,1.121+4*k*(1-k)*h-1.113*k,z);g.rotation.set(v*k,12*k,h*k);g.scale.setScalar(1-k*k)}
 }
 jet1.visible=bump(21.339,21.814,23.364,27.992,t)>0;jet1.scale.setScalar(bump(21.339,21.814,23.364,27.992,t)*(1.17+.092*sin(7*t)));
 jet2.visible=s>.759&&t<56.4;jet2.scale.setScalar(S(.76,1.991,s)*(.184+.912*exp(-sq((s-2.01)/2.267))+.054*cos(t*5)));
 for(let [g,a,n]of mist){
 let v=mod(t*.621+n,1);g.material.opacity=.618*sin(v*PI);g.scale.setScalar(.544+2.21*v);
 g.position.set(.72*sin(a)+.414*v,.691+4.846*v,.41*cos(a))
 }
 for(let [o,a,r,h,n]of caps){let u=mod(t*1.59+n,1),b=(.872+.78*u)*r;o.position.set(cos(a)*b,h*(.96-u*u),b*sin(a))}
 remote.visible=t>32.64&&t<41.307;button.position.y=.306-.111*S(38.308,38.597,t);remoteHalo.material.opacity=.31+.178*sin(t*13);
 table.visible=t>=56.4&&t<65.4;table.position.set(0,0,1.5);
 for(let [i,q]of deck.entries()){
 q.visible=table.visible;
 let v=S(56.87+i*.817,57.618+i*.817,t),x=[-1.468,.436,-1.512,.349][i];
 q.visible=q.visible&&t>56.57+i*.817;
 q.scale.setScalar(S(56.57+i*.817,56.864+i*.817,t));
 q.position.set(mix(x,(i-1.56)*.186,v),mix(1.298,.524+i*.016,v)+.41*4*v*(1-v),mix(i%2?.165:1.127,1.372+i*.1,v));
 q.rotation.set(mix(.142,-PI/2,v),.244*sin(i+t*3)*(1-v),x*.357+v*6.281)
 }
 for(let [g,x,y,z,a] of particles){
 g.position.set(x+.412*sin(t+a),mod(y+t*.213,4.5),z);g.material.opacity=.383+.466*sq(cos(a+2.13*t))
 }
}

function performer(d){
 let {k,actor,meshes,acts,bones}=d;
 let base=group(scene),g=group(base);g.add(actor);actor.scale.setScalar([3.04,3.014,2.898][k]);
 for(let o of meshes){let m=o.material;
 if(/Weapon|Halo_Trail/i.test(m.name)){o.visible=false;continue}
 if(/_Hair$|_Body$|_Face$/.test(m.name))silhouette(o,m.name,k);
 o.original=m.name;o.material=toonMaterial(m);if(/_Car_Alpha/.test(m.name)){o.material.opacity=.105;o.material.color.set(0x81dcff)}o.castShadow=!/Halo|Eye|Mouth|Alpha|Frill/i.test(m.name);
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

let focusD=6,blurScale=1;
function look(x,y,z,a,b,c,deg=34,bs=1){
 let v=view,focus=V(a,b,c),dist=V(x,y,z).sub(focus),sp=new T.Spherical().setFromVector3(dist);sp.theta+=v.yaw;sp.phi=cl(sp.phi-v.pitch,.62,1.705);sp.radius*=v.zoom;
 cam.position.copy(focus).add(dist.setFromSpherical(sp));cam.fov=deg;cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();focusD=sp.radius;blurScale=bs;
 sun.target.position.set(a,0,0);sun.position.set(a-4.5,8,4.4)
}
const still='Cafe_Idle',walk='Cafe_Walk',react='Cafe_Reaction',run='Move_Ing',flip='Tactical_Start_Random';
const trio=()=>[Mika,Nagi,Seia];
function enter(d,poses,x,z,yaw=0,y=.021){
 d.base.visible=true;apply(d,poses,x,y,z,yaw);d.contact.position.y=.019;
 let on=key=>poses.some(([name,t,w=1])=>key.test(name)&&w>.18);
 for(let o of d.meshes){
 if(!o.original)continue;
 if(/_Car/.test(o.original))o.visible=on(/Exs_Cutin_0[12]|Public/);
 if(d===Nagi&&/_Prop/.test(o.original))o.visible=on(/^Exs/);
 if(d===Mika&&/_Prop/.test(o.name))o.visible=on(/^Cafe_Reaction/)
 }
}
function perform(t,d,n,a,b,span=.48,speed=1,start=0){
 return blend(still,t,n,cl((t-a)*speed+start,0,d.acts[n].getClip().duration-.024),bump(a,a+span,b-span,b,t))
}
function anchor(d,node,pos){
 let delta=pos.clone().sub(vec(d.bones[node]));d.base.position.add(delta);d.base.updateMatrixWorld(true)
}
function drive(t){
 const end=S(6.71,10.22,t),x=-18.48+4.44*t-6.069*end,angle=-PI/2-.065*sin(t*.875);
 enter(Seia,[['Exs_Cutin_01',.52+.33*sin(t*4.397)]],x,.166,angle,-.066);
 Seia.contact.visible=false;carShade.position.x=x;carShade.position.z=.226;

 for(let i=1;i<5;i++){
 let b=Seia.bones['bone_car_wheels_0'+i];
 correct(b,Q().setFromAxisAngle(V(1,0,0).applyAxisAngle(Y,angle),-x/.594))
 }
 glance(Seia,.343*bell(t,6.74,1.05),.047*sin(4*t),.052*cos(t*2));
 let seat=Seia.base.localToWorld(V(-.249,.461,.193).multiplyScalar(2.898));
 enter(Nagi,[[still,t]],x,0,angle+PI);
 anchor(Nagi,'Bip001_Pelvis',seat);sit(Nagi,t);Nagi.contact.visible=false;
 glance(Nagi,-.347-.36*bell(t,4.747,1.046),.077*sin(t*2.047),-.1*bell(t,3.256,1.146))
}
function bend(d,x,y,z){
 correct(d.bones.Bip001_Spine,Q().setFromEuler(new T.Euler(x,y,z)))
}
// Two-link IK with an outward elbow pole in world coordinates.
function reach(d,side,goal,w=1){
 if(w<=0)return;
 let name='Bip001_'+side+'_',a=d.bones[name+'UpperArm'],b=d.bones[name+'Forearm'],c=d.bones[name+'Hand'];
 let p=vec(a),r=vec(b),hand=vec(c),l=p.distanceTo(r),k=r.distanceTo(hand);
 goal=hand.clone().lerp(goal,w);let axis=goal.clone().sub(p),dist=cl(axis.length(),abs(l-k)+.008,l+k-.002);
 axis.normalize();let pole=V(side==='L'?.527:-.527,-.825,-.283).applyAxisAngle(Y,d.base.rotation.y);
 pole.addScaledVector(axis,-axis.dot(pole)).normalize();
 let u=(l*l+dist*dist-k*k)/(2*dist),v=sqrt(max(0,l*l-u*u));
 let elbow=p.clone().addScaledVector(axis,u).addScaledVector(pole,v);
 aim(a,b,elbow.sub(p));aim(b,c,p.clone().addScaledVector(axis,dist).sub(vec(b)))
}
function squat(d,w){
 if(!w)return;
 let target=['L','R'].map(s=>vec(d.bones['Bip001_'+s+'_Foot']));
 d.base.position.y-=.469*w;d.base.position.z-=.174*w;d.base.updateMatrixWorld(true);
 for(let [i,name] of ['L','R'].entries()){
 let a=d.bones['Bip001_'+name+'_Thigh'],b=d.bones['Bip001_'+name+'_Calf'],c=d.bones['Bip001_'+name+'_Foot'],old=c.getWorldQuaternion(Q());
 let p=vec(a),axis=target[i].clone().sub(p),r=axis.length(),l=vec(b).distanceTo(p),m=vec(c).distanceTo(vec(b));axis.normalize();
 let u=(l*l+r*r-m*m)/(2*r),v=sqrt(max(0,l*l-u*u));
 let dir=V(i?-.33:.252,.047,1);dir.addScaledVector(axis,-axis.dot(dir)).normalize();
 aim(a,b,axis.multiplyScalar(u).addScaledVector(dir,v));aim(b,c,target[i].clone().sub(vec(b)));correct(c,old.multiply(c.getWorldQuaternion(Q()).invert()))
 }
}
function fingers(d,side,to,w){
 if(w<.001)return;
 let b=d.bones['Bip001_'+side+'_Hand'],tip=d.bones['Bip001_'+side+'_Finger21'];
 let h=vec(b),q=Q().setFromUnitVectors(vec(tip).sub(h).normalize(),to.clone().sub(h).normalize());
 correct(b,Q().slerp(q,w))
}
function seat(d,t,x,z,ang,y=.476){
 enter(d,[[still,t]],x,z,ang);anchor(d,'Bip001_Pelvis',V(x,y,z));sit(d,t);
 d.contact.position.set(x,.014,z);d.contact.scale.x=2.26
}
function land(t){
 let u=ramp(t,9.927,13.384,.631);
 let ma=blend(run,.876*(t-9.86),still,t,S(12.545,13.317,t));
 if(t>13.381)ma=perform(t,Mika,'Victory_Start',13.395,16.897,.531,.634,.896);
 enter(Mika,ma,-6.678+4.474*u,.484-.37*u,1.411-.715*S(12.32,13.496,t),.015+.216*hop(t,12.944,13.467));
 glance(Mika,.064,.08*sin(t*3.86),.148*bell(t,13.996,.44));
 let walkIn=ramp(t,9.86,12.967,.496);
 let na=blend(walk,walkIn*1.674,still,t,S(12.311,12.97,t));
 if(t>13.24)na=perform(t,Nagi,react,13.278,17.31,.298,.984);
 enter(Nagi,na,2.625-walkIn*2.675,-.273+.774*walkIn,-1.235+.684*S(11.881,12.832,t));glance(Nagi,-.033,-.118*bell(t,14.965,.684));
 enter(Seia,blend(walk,walkIn*1.864,still,t,S(12.231,13.145,t)),4.792-walkIn*2.549,-.712+.655*walkIn,-1.32+.721*S(11.693,13.269,t));
 glance(Seia,-.096,.141*bell(t,15.661,.658))
}
function tea(t){
 let scroll=cl((t-16.8)*.634,.01,3.313);
 if(t<21.321)enter(Nagi,[['Exs_Cutin_02',scroll]],-.108,-.252,1.275);
 else enter(Nagi,[['Exs',cl((t-21.33)*.66,0,7.286)]],.32,-.237,1.246);
 Nagi.contact.position.set(.112,.014,-.19);Nagi.contact.scale.set(3.544,2.56,1);
 let turn=bump(21.491,21.999,24.512,25.701,t);glance(Nagi,-.245*turn,-.14*bell(t,27.616,1.226),-.062*turn+.081*sin(t*2));
 let move=bump(21.467,22.596,25.27,27.96,t),leap=hop(t,21.436,22.139);
 let ma=perform(t,Mika,react,17.099,21.39,.331,.737,.046);
 if(t>21.39)ma=blend(still,t,run,t*1.003,max(bump(21.407,21.66,22.263,22.707,t),bump(25.304,25.656,27.419,27.961,t)));
 if(t>28.096)ma=perform(t,Mika,'Victory_Start_Random',28.149,32.573,.42,.889);
 enter(Mika,ma,-3.083+move*1.502,.023-move*1.814,.914-.237*move-.517*bell(t,21.508,.386),.021+.448*leap);
 let wave=bump(22.094,22.828,24.879,25.641,t);
 bend(Mika,-.056*wave,0,.099*wave*sin(t*8));
 for(let s of [-1,1])reach(Mika,s===1?'L':'R',Mika.base.localToWorld(V(s*.682,2.115+s*.224*sin(t*13),.354)),wave);
 glance(Mika,.123*move,.137*wave*sin(t*8),.12*bell(t,30.128,.815));
 let sa=perform(t,Seia,react,19.661,28.559,.447,1.036);
 enter(Seia,sa,2.554,.621,-.751+.67*bump(19.64,20.52,25.436,26.766,t));glance(Seia,-.054,.104*cos(2*t))
}
function promise(t){
 let mt=ramp(t,36.776,38.468,.272),runIn=ramp(t,52.374,54.255,.369),closer=S(49.363,51.429,t);
 let px=-3.682+1.247*mt+1.798*runIn+.222*S(54.291,55.219,t),pz=-.355+1.176*mt+.481*runIn;
 let boing=hop(t,38.689,39.376);
 let ma=blend(still,t,run,t*.862,bump(36.669,36.969,38.186,38.756,t));
 if(t>38.755)ma=perform(t,Mika,react,38.792,44.711,.338,.662);
 if(t>44.811)ma=perform(t,Mika,'Victory_Start_Random',44.839,52.323,.55,.354);
 if(t>=52.329)ma=blend(still,t,run,runIn*.841,bump(52.369,52.709,53.933,54.369,t));
 if(t>54.377)ma=blend(still,t,'Victory_End',.161+.443*sin(t*3),S(54.39,54.778,t));
 let meet=S(52.829,54.459,t);
 enter(Mika,ma,px,pz,1.042-.534*bump(38.364,39.003,44.435,45.831,t)+.803*meet,.02+.428*boing+.126*hop(t,53.716,54.199));
 const sad=bump(41.451,43.838,49.859,52.487,t);
 bend(Mika,.119*sad,.004,-.103*meet);glance(Mika,-.208-.088*mt,.122*bell(t,37.651,.592),.298*sad-.131*bell(t,52.112,.341)+.041*sin(t*8.4)*meet);
 let lift=bump(33.194,33.855,34.329,35.448,t),lower=S(41.218,42.394,t);
 let na=[[still,t]];
 if(t>42.514)na=blend(still,t,flip,cl((t-42.541)*.736,0,1.813)+.099*sin(t*3.1)*S(45.21,46.1,t),S(42.54,43.044,t));
 let nx=.384+.056*closer-.124*meet-.076*S(54.291,55.219,t),nz=.439+.125*closer-.168*meet;
 enter(Nagi,na,nx,nz,-.148-.769*lower-.202*meet);
 let hand=S(33.334,33.841,t),up=S(33.962,35.344,t);
 squat(Nagi,lift);bend(Nagi,1.108*lift-.088*meet,0,.18*lift);
 glance(Nagi,-.07+.25*meet-.37*bell(t,37.142,.499),.111*bell(t,36.123,.558)+.042*sin(t*2.777),.33*bump(32.993,33.671,38.376,38.769,t)-.175*bump(38.744,39.283,40.172,41.553,t)+.103*meet);
 if(t<41.447){
 let along=cl((t-32.726)/.913),toss=.341*hop(t,32.725,33.427)+.088*hop(t,33.427,33.697);
 let at=V(mix(2.05,.469,S(0,1,along))-.098*up,.181+toss+up*1.164,1.272-.398*up);
 remote.position.copy(at);remote.scale.setScalar(.792);
 remote.rotation.set(.183*up,-.421+.296*up,(1-along)*5.91);
 reach(Nagi,'L',at.clone().add(V(.207,-.087+.325*(1-up),-.076)),hand);
 fingers(Nagi,'L',at.clone().add(V(.008,-.154,.046)),hand);
 let press=bump(36.422,38.024,38.722,39.543,t);
 reach(Nagi,'R',at.clone().add(V(-.216,.599-.22*S(38.172,38.617,t),-.036)),press);
 fingers(Nagi,'R',button.localToWorld(V(.135,.661,.172)),press)
 }
 let panic=bump(37.191,37.901,38.757,39.624,t);
 reach(Mika,'L',V(-.62,1.744,1.147),panic);
 for(let [i,side] of ['L','R'].entries()){
 let w=bump(52.58,53.627,56.5,56.705,t);
 reach(Mika,side,V(.269,1.453,.238+i*.784),w);
 reach(Nagi,side,V(-.567,1.482,1.311-i*.799),w);
 }
 let sa=perform(t,Seia,'Victory_Start',38.733,42.142,.231,.865);
 if(t>41.51)sa=blend(still,t,walk,t,bump(41.54,41.907,43.837,44.195,t));
 enter(Seia,sa,2.994-.311*mt+1.567*S(41.54,44.119,t),.151,-.931+.361*bell(t,40,2)+2.494*bump(41.52,41.909,43.861,44.261,t),.023+.141*boing);
 glance(Seia,-.026,.113*sin(t*1.93),-.219*bell(t,39.995,1.03))
}
function stars(t){
 if(t<65.4){
 seat(Nagi,t,.086,-.428,.023,.749);
 seat(Mika,t,-1.835,.914,.744,.733);
 enter(Seia,perform(t,Seia,'Victory_Start',59.389,62.947,.399,.871),2.476,.334,-.471+1.157*bump(59.862,60.892,62.902,63.29,t));
 glance(Nagi,.406*sin(t*1.17),.074,.244*bell(t,57.694,1.49));glance(Mika,.31,-.142,.277*bell(t,59.05,.524));
 for(let [i,d]of [Mika,Nagi].entries()){
 let q=deck[i],v=bump(56.393,56.641,56.891+i*.796,57.88+i*.79,t);reach(d,'L',q.position,v)
 }
 glance(Seia,.142,.117*sin(t*2.016),.063*bell(t,62.991,.56));return
 }
 let u=ramp(t,65.383,68.457,.486);
 for(let [i,d]of [Mika,Nagi].entries()){
 let pos=blend(walk,u*1.617+.426*i,still,t,S(67.89,68.558,t));
 if(t>68.596)pos=blend(still,t,i===0?'Victory_End':flip,i===0?(.082+t-68.6):cl((t-68.701)*1.183,.082,1.855),S(68.612,69.034,t));
 enter(d,pos,[-2.584,.364][i]+[.772,-.389][i]*u,[-.593,-.891][i]+[1.816,2.426][i]*u,[.469,-.19][i]+[-.203,.181][i]*u);
 glance(d,.081,[-.157,-.106][i]*S(68.154,70.352,t),-.08)
 }
 let photo=S(65.424,65.891,t);
 if(t>=68.896){enter(Seia,[[react,3.573+.246*sin((t-69)*1.862)]],1.858,1.246,-.471);glance(Seia,.028,-.127,-.118);return}
 enter(Seia,blend(still,t,'Public',cl((t-65.484)*.484,.001,2.032),photo),1.948,1.283,-.301+1.714*S(65.938,68.377,t));
 glance(Seia,.089,-.044,-.063)
}
function play(t){
 for(let [b,q] of clean)b.quaternion.copy(q);clean.length=0;
 for(let d of trio()){d.base.visible=d.contact.visible=false;d.contact.scale.set(1.974,.948,1)}
 change(t);
 if(t<9.86)drive(t);else if(t<16.8)land(t);else if(t<32.4)tea(t);else if(t<56.4)promise(t);else stars(t)
}
function shot(t){
 let x=Seia.base.position.x,u;
 if(t<4.005){u=S(0,4.36,t);look(x+10.862-3.258*u,6.77-3.512*u,11.574-1.926*u,x+.477,1.07,0,35,.665)}
 else if(t<6.616){u=S(3.78,6.8,t);look(x+5.503,4.428-u*.63,-.963-1.222*u,x-.411,2.221,-.329,30,.731)}
 else if(t<9.86){u=S(6.333,10.254,t);look(x+3.342+1.462*u,3.025+1.039*u,3.263-u*.384,x-.372,2.167,.231,33,.805)}
 else if(t<13.41){u=S(9.53,14.01,t);look(-5.691+7.335*u,2.046+1.476*u,11.634-1.746*u,-1.023+u,1.788,.137,36,.643)}
 else if(t<16.8){u=S(13.29,16.88,t);look(-.358+1.811*u,2.416,6.337-u*1.316,-1.223,1.863,.451,33,.988)}
 else if(t<19.973){u=S(16.88,20.61,t);look(4.132-u*3.417,3.626-u*.734,9.667-u*.317,.033,1.74,.233,37,.814)}
 else if(t<21.463){u=S(19.815,21.586,t);look(2.681-u*.928,2.616,4.574,.421,1.75,-.042,32,1.126)}
 else if(t<25.796){u=S(21.084,25.779,t);look(-1.724+u*2.706,2.994+.537*u,10.227-u*1.934,-.216,1.899,-.583,37,.685)}
 else if(t<28.846){u=S(25.356,29.163,t);look(.576+u*1.891,2.639-u*.488,5.257,2.73,1.726,.738,32,1.074)}
 else if(t<32.4){u=S(28.51,32.741,t);look(-4.16+u*3.776,2.416+u*.721,7.884,-1.36,1.624,.155,34,.812)}
 else if(t<34.791){u=S(32.201,34.952,t);look(1.765-u*.883,1.739+1.067*u,4.529,.79,.629+.33*u,1.07,34,1.12)}
 else if(t<37.381){u=S(34.741,37.64,t);look(-1.803+u*1.761,2.552,5.468-u*.829,.351,1.966,.782,34,1.103)}
 else if(t<37.999){look(-1.227,2.527,4.373,-2.511,2.08,.74,32,1.03)}
 else if(t<38.693){look(.641,2.071,3.139,.364,1.528,.899,32,1.207)}
 else if(t<41.51){u=S(38.52,40.156,t);let k=.114*bell(t,39.16,.428);look(-1.16+u*3.01+k*sin(54*t),3.235+1.263*u+k*sin(t*71),11.808+2.461*u,.193,2.871+.385*u,-1.155,34,.445)}
 else if(t<44.737){u=S(41.068,44.945,t);look(-1.341+u*1.939,2.673,5.339,-2.356,1.998,.785,32,1.105)}
 else if(t<47.927){u=S(44.394,48.392,t);look(-2.371+u*1.436,2.041+u*.223,5.136,.224,1.916,.626,33,.996)}
 else if(t<50.837){u=S(47.564,51.05,t);look(-.952-u*1.111,2.855,7.784-u,-1.26,1.672,.871,35,.778)}
 else if(t<53.166){u=S(50.77,53.416,t);look(-2.282+1.163*u,2.276,4.658,.153,1.964,.626,32,.994)}
 else if(t<56.4){u=S(52.606,56.119,t);look(.531+2.656*u,2.689-u*.184,7.286-u*1.484,-.188,1.861,.818,34,.889)}
 else if(t<59.606){u=S(56.324,59.883,t);look(3.82-u*4.817,6.318-u*2.994,9.663-u*1.177,0,1.326,1.299,34,.536)}
 else if(t<62.864){u=S(59.345,63.112,t);look(1.183+u*2.356,2.473,4.807,2.286,1.864,.387,33,.965)}
 else if(t<65.4){u=S(62.472,65.86,t);look(-2.741+u*2.691,2.15,6.694,-.911,1.498,.61,32,.692)}
 else if(t<68.896){u=S(65.3,69.144,t);look(5.114-4.255*u,2.913+.741*u,7.684+1.043*u,.634-.691*u,1.713,.992,36,.546)}
 else{u=S(68.804,70.674,t);look(.473-.54*u,2.61-.082*u,9.77-u*.431,-.062,1.718,1.253,34,.51)}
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
 float dim=smoothstep(.16,1.,(z-focal)/max(1.,focal*.6));rgb=mix(rgb,rgb*vec3(.91,.93,.99)+vec3(.004,.006,.014),dim);
 rgb*=1.029-.41*dot(p,p);rgb=rgb*vec3(1.022,.99,1.031)+vec3(.0035,.0013,.006);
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
// Dialogue is authored for this production. Times are absolute seconds.
const lines=[
 [4.064,6.553,'渚','下午的会议，定在几点来着？'],
 [6.716,9.632,'圣娅','等你休完暑假再说。'],
 [10.632,13.107,'未花','小渚！这边，这边☆'],
 [13.503,16.421,'渚','未花？今天的行程是……'],
 [17.044,19.829,'未花','第一项，什么都不做！'],
 [19.988,21.326,'渚','那就喝杯茶吧。'],
 [22.106,25.642,'未花','那、那是我特意安排的喷泉！'],
 [25.864,28.728,'圣娅','嗯。还冒着热气呢。'],
 [28.974,32.021,'渚','未花，坐下来陪我看吧。'],
 [34.809,36.948,'渚','咦？这里有个开关。'],
 [37.069,38.523,'未花','小渚，别按——！'],
 [41.691,44.651,'未花','对不起……我把假期搞砸了。'],
 [44.821,47.823,'渚','明明是我好奇，自己按的呀。'],
 [48.044,50.746,'未花','你……没怀疑过我吗？'],
 [50.909,53.507,'渚','我一直都相信未花啊。'],
 [53.744,55.788,'未花','小渚……'],
 [56.746,59.448,'渚','圣娅，连帐篷都准备好了？'],
 [59.716,62.716,'圣娅','我可没预见到别墅会飞。'],
 [62.957,65.318,'圣娅','只是想和你们多待一晚。'],
 [65.654,68.698,'圣娅','来，三个人再靠近一点。']
];
const badges={'渚':['#3b5493','#fff3e2'],'未花':['#af466d','#fff2da'],'圣娅':['#98612f','#fff9cd']};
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
 panel(0,0,w,86,14,'#fff2c3','#102951ec',2);st.shadowColor='transparent';
 panel(7,7,149,72,10,'#ffdda570',bg);
 for(let j of [-1,1]){rule(170,43+j*35,w-21,43+j*35,'#80dbefaa',1);gem(w-19,43+35*j,4,'#78eeff')}
 typ(n,81,45,'bold 33px '+sans,fg);typ(words,w/2+73,45,'600 37px '+sans,'#fffdf5');st.restore()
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
function ribbon(y,wave,h,stroke,dx=0){
 st.beginPath();st.moveTo(-16,900);
 for(let x=-16;x<=1220;x+=4)st.lineTo(x,y+h*(.613*sin(x*.009+wave)+.387*cos(x*.021-wave*1.564)+dx*(x-600)*.003));
 st.lineTo(1220,950);st.lineTo(-16,950);st.closePath();st.fillStyle=stroke;st.fill()
}
function intro(t){
 let a=bump(.067,.516,3.335,3.917,t);if(!a)return;
 st.save();st.globalAlpha=a;st.translate(0,176*(1-a));
 let g=st.createLinearGradient(0,566,0,900);g.addColorStop(0,'#002a5700');g.addColorStop(1,'#0d275cd3');st.fillStyle=g;st.fillRect(0,566,1200,350);
 ribbon(854,2*t,21,'#faffff');ribbon(867,2*t-.28,18,'#51d7ea');ribbon(881,t*1.8,15,'#1976c2');
 for(let i=0;i<4;i++){
 let s=S(.046+i*.103,.717+i*.103,t);
 st.globalAlpha=a*s;
 let x=600+(i-1.5)*108,y=718+(1-s)*39-4*sin(i*2+t*3);
 st.save();st.translate(x,y);st.rotate(.046*cos(t*3+i));st.shadowColor='#072453';st.shadowOffsetY=4*D;st.shadowBlur=12*D;
 glowText('按下夏天'[i],0,0,'900 99px '+serif,i===2?'#ffe598':'#fffef3','#124581',10);st.restore()
 }
 st.globalAlpha=a;
 for(let s of [-1,1]){
 star(st,600+260*s,719,25,35,'#fff4a5');star(st,600+303*s,688+5*cos(t*3.412),9,15,'#e6feff');
 rule(600+231*s,803,600+315*s,803,'#ffeda8',2);gem(600+224*s,803,9,'#fff899')
 }
 typ('圣 三 一 茶 话 会   ·   泳 装 篇',600,804,'bold 29px '+serif,'#fffee6');
 st.restore()
}
function transition(t){
 for(let [a,d] of [[9.86,.192],[16.8,.441],[32.4,.543],[56.4,.6],[65.4,.179],[68.896,.154]]){
 let k=1-S(.026,d,abs(t-a));if(!k)continue;
 st.save();
 if(a===16.8||a===32.4){
 if(t>a){st.translate(1200,900);st.rotate(PI)}
 let h=1032-k*1210;
 ribbon(h-53,5*t,48,'#ffffffbe',.32);
 ribbon(h-31,5*t,48,'#f7ffff',.32);
 ribbon(h,5*t-.3,48,'#7fe7ea',.32);
 ribbon(h+53,5*t-.5,48,'#069fce',.32);
 for(let j=0;j<24;j++){
 let x=mod(j*273.27,1200),y=h+260+295*(.5+.5*cos(j*409.3))+17*sin(t*7);
 st.strokeStyle='#dcffff7d';st.lineWidth=3;st.beginPath();st.arc(x,y,5+24*sq(sin(j)),0,TAU);st.stroke()
 }
 }else{st.fillStyle=a===56.4?'#182250':'#fffff7';st.globalAlpha=k;st.fillRect(0,0,1200,900)}
 st.restore()
 }
}
function beats(t){
 let isDefault=abs(view.pitch)+abs(view.yaw)+abs(view.zoom-1)<.04;
 st.save();
 if(t<32.2){
 for(let j=0;j<8;j++){
 let s=sq(sq(sq(max(0,sin(t*1.951+j*4.679)))));if(s<.03)continue;
 let x=23+mod(137.53*j+t*5,1155),y=271+94.62*cos(j*1.999)+14.221*sin(t*.7);
 if(x>300&&x<872&&t>4)continue;
 st.globalAlpha=.82*s;star(st,x,y,9*s+2,15*s+1,'#fffeda')
 }}
 st.restore();
 if(isDefault){
 accent(766,241,t,bump(4.782,4.96,5.174,5.556,t),-.72,.766);
 accent(398,187,t,bump(21.496,21.712,22.039,22.386,t),-2.023,1.07);
 accent(828,258,t,bump(35.473,35.726,36.258,36.512,t),-.762,.896);
 accent(728,343,t,bump(38.379,38.516,38.557,38.748,t),-.554,.895);
 }
 let shock=bump(37.289,37.524,37.821,38.045,t)+bump(38.574,38.826,39.392,40.185,t);
 if(shock){
 st.save();st.globalAlpha=.878*shock;
 for(let i=0;i<114;i++){
 let a=i*2.39996,x=cos(a),y=sin(a),d=.941+.481*sq(sin(7.071*i+7*t));
 st.fillStyle=i%3?'#fff8dc':'#ffe493';
 st.beginPath();st.moveTo(601+912*x+5*y,415+711*y-5*x);st.lineTo(601+513*x*d,415+398*y*d);st.lineTo(601+912*x-5*y,415+711*y+5*x);st.closePath();st.fill()
 }
 st.restore()
 }
 if(t>38.534&&t<38.989){
 st.save();st.globalAlpha=.813*bell(t,38.712,.103);st.fillStyle='#fff9d8';st.fillRect(0,0,1200,900);st.restore()
 }
 if(t>38.793&&t<40.64){
 let u=cl((t-38.798)/1.863);
 st.save();
 for(let j=0;j<19;j++){
 let a=2.4*j,r=(.09+.893*u)*(609+174*sin(j*2.107));
 st.globalAlpha=.938*bump(0,.187,.42,1,u);
 let h=6+11*sq(cos(t*8+j));star(st,602+r*cos(a),301+sin(a)*r*.852-156*4*u*(1-u),h,h*1.69,'#fff899')
 }
 st.restore()
 }
 if(t>45.03&&t<56.41){
 let a=bump(45.031,46.893,55.863,56.41,t);
 st.save();st.globalAlpha=.177*a;let gradient=st.createRadialGradient(35,62,4,35,62,679);gradient.addColorStop(0,'#fff19d');gradient.addColorStop(1,'#ffbf6000');st.fillStyle=gradient;st.fillRect(0,0,1200,900);st.restore()
 }
}
function photographFrame(t){
 if(t<67.194)return;
 let u=bump(67.194,67.683,68.809,69.155,t),v=S(69.832,70.447,t);
 st.save();
 if(u){
 st.globalAlpha=u;for(let a of [-1,1])for(let b of [-1,1]){
 let x=600+529*a,y=450+389*b;rule(x,y,x-a*94,y,'#ffffe8',6);rule(x,y,x,y-b*76,'#ffffe8',6)
 }
 st.globalAlpha=.61*u;st.strokeStyle='#fffdf2';st.lineWidth=2;st.beginPath();st.arc(600,413,71,0,TAU);st.stroke()
 }
 if(v){
 st.globalAlpha=v;
 st.strokeStyle='#fffaf0';st.lineWidth=19;st.strokeRect(8,8,1184,884);st.strokeStyle='#ffdf91';st.lineWidth=2;st.strokeRect(23,23,1154,854);
 for(let [x,y] of [[66,62],[1134,838]]){star(st,x,y,21,33,'#fff5c0');star(st,x+35,y-7,9,13,'#ffffff')}
 st.translate(600,831+(1-v)*70);
 st.shadowColor='#1d1969';st.shadowBlur=15*D;st.shadowOffsetY=4*D;
 glowText('TRINITY    ✦    TEA   PARTY',0,0,'italic bold 34px Georgia,serif','#fffcef','#293762',4);
 for(let s of [-1,1]){rule(249*s,0,331*s,0,'#ffe1a1',2);gem(341*s,0,8,'#fff4a8')}
 }
 st.restore()
}
const draw=t=>{
 let time=min(t,70.97);play(time);shot(time);photograph();
 st.save();st.scale(D,D);st.drawImage(r.domElement,0,0,1200,900);
 beats(time);intro(t);photographFrame(t);if(view.sub)labelLine(t);transition(t);
 st.restore();ctx.drawImage(stage,0,0)
}

const ds=await Promise.all([0,1,2].map(unpack));
world();[Mika,Nagi,Seia]=ds.map(performer);
r.domElement.addEventListener('webglcontextlost',()=>mount.dispatchEvent(new Event('lost')));
return {draw,canvas:out,snapshot:()=>new Promise(resolve=>r.domElement.toBlob(resolve,'image/png'))};
}
