'use strict';
/* mouth.js */
const NoaVoice={"hz":100,"env":[10,16,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,22,49,94,152,197,214,223,222,214,202,192,187,187,192,196,195,182,151,117,102,108,112,116,119,120,112,104,95,97,119,171,208,230,243,253,255,255,255,255,255,255,249,243,235,224,212,196,172,141,104,67,35,13,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,13,54,97,150,174,187,191,193,196,197,197,190,187,176,160,132,106,89,79,95,151,206,234,242,242,236,231,223,208,181,146,113,97,98,106,117,127,137,150,163,174,182,190,197,197,198,194,185,179,170,164,153,149,140,139,132,130,121,119,113,109,107,101,92,79,57,32,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,36,62,70,69,65,75,121,202,255,255,255,255,255,255,255,255,255,255,218,162,102,62,49,50,49,48,78,142,221,255,255,255,255,255,255,255,255,255,255,255,255,255,245,234,230,237,251,255,255,255,255,255,243,230,223,217,211,205,199,202,203,198,190,188,191,196,198,202,203,207,215,216,210,201,198,193,188,188,187,191,195,203,213,220,220,217,205,177,128,76,38,57,120,192,243,255,255,255,255,255,255,248,243,242,240,240,238,235,231,222,213,212,203,190,174,172,170,164,152,117,88,56,29,13,26,53,78,112,169,237,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,247,222,193,172,170,184,206,220,218,205,192,181,173,174,171,169,167,166,164,162,157,155,153,153,152,153,155,158,158,158,152,149,141,139,131,127,120,117,111,108,103,100,95,92,89,85,78,68,57,43,32,21,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,40,85,131,148,162,176,200,207,196,182,174,166,157,151,150,148,148,150,149,151,153,152,150,152,151,149,151,149,145,146,143,138,131,128,123,109,89,65,38,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,39,81,125,185,233,253,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,253,233,227,227,226,234,251,255,255,255,252,248,246,245,244,241,241,246,254,255,251,246,245,249,255,255,255,251,238,227,218,213,209,210,215,211,187,128,68,26,56,124,201,255,255,255,255,255,252,241,230,208,175,125,72,34,30,52,81,107,117,125,130,131,126,120,111,104,95,90,116,178,219,232,229,216,192,160,123,101,99,101,97,91,88,83,83,83,79,81,95,136,186,195,180,160,149,110,98,78,63,36,10,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,24,38,53,64,72,76,77,80,106,168,215,228,225,224,221,217,209,200,193,183,166,139,121,123,129,124,119,114,113,116,111,98,91,118,185,251,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,254,243,231,213,193,168,136,100,64,33,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,30,91,170,231,255,255,255,255,255,255,252,246,238,225,197,153,101,58,37,27,26,38,56,72,87,109,151,194,215,226,225,220,214,210,205,204,210,222,232,230,220,212,209,211,213,203,158,93,40,19,41,78,115,169,195,203,200,197,196,196,197,193,184,173,168,169,166,162,158,158,162,162,158,157,151,147,147,143,140,138,132,129,128,124,124,127,133,137,138,142,145,149,154,155,152,146,133,111,79,44,14,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,44,96,159,222,249,255,255,254,250,242,238,232,224,223,225,228,221,207,206,208,202,191,180,180,179,184,183,181,179,182,177,170,167,156,141,128,114,102,92,76,55,33,13,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,41,69,78,75,82,126,205,255,255,255,255,255,255,255,255,255,254,239,209,163,105,63,40,36,52,93,152,203,228,236,237,237,238,238,236,231,225,219,213,205,194,180,164,144,121,94,63,32,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,23,63,111,150,204,241,244,241,241,230,198,131,73,37,48,89,129,184,207,207,186,147,98,54,22,11,26,41,54,75,117,158,169,170,155,143,137,138,139,142,142,143,142,144,142,141,139,137,136,133,133,136,144,150,158,169,176,181,182,179,173,172,172,171,171,173,174,173,172,169,163,153,143,128,110,85,58,33,11,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"keys":[[0.455,1,0.46,0.04,0.06,0],[0.765,0.45,0.92,0,0.95,0],[1.184,0.6,0,1,0,0],[1.251,1,0.46,0.04,0.06,0],[1.439,1,0.46,0.04,0.06,0],[1.683,1,0.46,0.04,0.06,0],[1.788,0.86,0.025,0.89,0.04,0],[2.385,0.45,0.92,0,0.95,0],[2.579,0.72,0.33,0.23,0.22,0],[2.767,0.72,0.33,0.23,0.22,0],[2.979,1,0.46,0.04,0.06,1],[3.115,1,0.46,0.04,0.06,0],[3.183,0.86,0.025,0.89,0.04,0],[3.306,0.72,0.33,0.23,0.22,0],[3.421,0.72,0.33,0.23,0.22,1],[3.576,0.6,0,1,0,0],[3.675,1,0.46,0.04,0.06,0],[3.964,1,0.46,0.04,0.06,0],[4.125,1,0.46,0.04,0.06,0],[5.248,1,0.46,0.04,0.06,0],[5.411,0.45,0.92,0,0.95,0],[6.205,0.72,0.33,0.23,0.22,0],[6.36,0.45,0.92,0,0.95,0],[6.498,0.86,0.025,0.89,0.04,0],[6.58,0.72,0.33,0.23,0.22,0],[6.716,0.45,0.92,0,0.95,0],[6.908,0.72,0.33,0.23,0.22,1],[7.078,0.45,0.92,0,0.95,0],[7.266,0.6,0,1,0,0],[7.354,0.72,0.33,0.23,0.22,0],[8.36,1,0.46,0.04,0.06,0],[8.426,0.86,0.025,0.89,0.04,0],[8.55,0.45,0.92,0,0.95,0],[8.727,0.86,0.025,0.89,0.04,0],[9.474,0.72,0.33,0.23,0.22,1],[9.607,0.45,0.92,0,0.95,0],[9.789,0.86,0.025,0.89,0.04,0],[9.898,0.72,0.33,0.23,0.22,0],[10.114,1,0.46,0.04,0.06,0],[10.218,1,0.46,0.04,0.06,0],[11.179,0.6,0,1,0,0],[11.254,0.72,0.33,0.23,0.22,0],[11.4,0.72,0.33,0.23,0.22,0],[12.292,0.45,0.92,0,0.95,0],[12.534,0.72,0.33,0.23,0.22,0],[13.17,0.86,0.025,0.89,0.04,0],[13.289,0.72,0.33,0.23,0.22,0],[13.465,0.72,0.33,0.23,0.22,0],[13.56,0.72,0.33,0.23,0.22,1],[13.699,1,0.46,0.04,0.06,0],[13.79,1,0.46,0.04,0.06,0]],"phrases":[["老师，晚上好。",0.28,1.89],["今天也忙到这么晚呀？",2.24,4.39],["来，给你留了一杯汽水。",5.02,7.56],["小心哦，杯子有点凉。",8.2,10.49],["对了，今天过得怎么样？",11.03,14.01]],"duration":14.8};
if(typeof module!=="undefined")module.exports=NoaVoice;
;
/* brush.js */
/* A small set of cel painting helpers for browser Canvas and Skia. */
function SodaBrush(c,Path){
 const linear=(x,y,u,v,...s)=>stops(c.createLinearGradient(x,y,u,v),s);
 const radial=(x,y,r,...s)=>stops(c.createRadialGradient(x,y,0,x,y,r),s);
 function stops(g,s){s.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(s.length-1),v));return g}
 const shape=d=>typeof d==='string'?new Path(d):d;
 function draw(d,fill,ink,w=1){
  const p=shape(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(ink&&w>0){c.strokeStyle=ink;c.lineWidth=w;c.stroke(p)}
  return p;
 }
 function line(d,ink,w=1){return draw(d,null,ink,w)}
 function ellipse(x,y,w,h,fill,ink,sw=1,a=0){
  const p=new Path();p.ellipse(x,y,w,h,a,0,2*Math.PI);return draw(p,fill,ink,sw);
 }
 function clip(d,fn){c.save();c.clip(shape(d));fn();c.restore()}
 function fade(a,fn){if(a<=0)return;c.save();c.globalAlpha*=Math.min(a,1);fn();c.restore()}
 function glow(x,y,w,h,col){c.save();c.translate(x,y);c.scale(w,h);ellipse(0,0,1,1,radial(0,0,1,col,col.slice(0,7)+'00'));c.restore()}
 function pivot(x,y,a,dx=0,dy=0){c.translate(x+dx,y+dy);c.rotate(a);c.translate(-x,-y)}
 function cel(im,path){clip(path,()=>c.drawImage(im,0,0))}
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 return {c,Path,linear,radial,draw,line,ellipse,clip,fade,glow,pivot,cel,rect};
}
if(typeof module!=='undefined')module.exports=SodaBrush;
;
/* motion.js */
/* Winter soda · fizz after the toast | acting in seconds. Coordinates are in the 1672 x 941 layout. */
const SnowBeat=(()=>{
 'use strict';
 const D=21.6, fps=60, stop=5.76, hit=7.80,beats=[5.83,7.8,9.4,9.58,10.34,10.5,12.09,12.38,12.5,13.45,14.55,14.9];
 const lines=[['老师，晚上好。',.28,1.89],['今天也忙到这么晚呀？',2.24,4.39],
  ['来，给你留了一杯汽水。',5.02,7.56],['小心哦，杯子有点凉。',15.00,17.29],['对了，今天过得怎么样？',17.83,20.81]];
 const replies=[['有件好事','那这一杯，敬你今天的小小胜利。'],['有点累了','辛苦啦。歇一会儿，我陪你。'],['陪我坐坐','好呀。等河上的灯都亮起来吧。']];
 const tastes=[['樱桃','#f78a9b','#c7355a','#882952','#fff2f1','#ffb1b4','255,90,104'],
               ['青柠','#d5eba2','#73ac7a','#38685a','#f6ffdd','#ecffbd','184,246,151'],
               ['香橙','#ffcb7c','#ef7834','#ad4632','#fff6d9','#ffe29e','255,167,85']];
 const {sin,cos,PI,max,min,abs,sqrt}=Math;
 const unit=x=>max(0,min(1,x)),lerp=(a,b,u)=>a+(b-a)*u,
  q=u=>{u=unit(u);return u*u*u*(10+u*(6*u-15))},step=(t,a,b)=>q((t-a)/(b-a)),
  beat=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d),bell=(t,m,w)=>Math.exp(-(((t-m)/w)**2)),
  rad=d=>d*PI/180;
 const after=t=>t>14.50?t-6.8:t<7.70?t:-1;
 const events={ready:5.76,lift:5.83,contact:hit,lip:9.4,drink:9.58,swallow:10.34,release:10.5,return:12.09,relax:12.38,pop:12.5,stamp:13.5,fade:14.55};
 function rotation(X,Y,cx,cy,r,dx,dy){
  const x=X-cx,y=Y-cy;
  return [cx+dx+cos(r)*x-sin(r)*y,cy+dy+sin(r)*x+cos(r)*y];
 }
 const blinks=[[1.88,1.977,2.024,2.205],[4.49,4.599,4.637,4.821],[7.905,8.006,8.057,8.262],[9.17,9.461,10.387,10.833],[11.901,12.01,12.041,12.211],[12.412,12.495,12.52,12.721],[14.404,14.528,14.622,14.917],[17.393,17.507,17.573,17.763],[20.852,20.957,20.998,21.244]];
 function acting(t,z,options){
  const air=sin(z*1.612-.53)*.73+sin(z*1.009+.18)*.27;
  const greet=beat(t,.62,1.28,1.39,1.91),offer=beat(t,5.33,6.54,8.12,8.75);
  const sip=beat(t,8.27,9.44,10.49,11.54),tip=beat(t,9.08,9.85,10.17,10.77),swallow=beat(t,10.15,10.41,10.45,10.84);
  const down=beat(t,4.46,4.85,5.64,6.19)+.45*beat(t,7.38,7.82,7.91,8.39)+.81*beat(t,11.52,11.89,12.33,12.83);
  const eyes=beat(t,4.39,4.59,5.52,5.8)+.85*beat(t,11.37,11.598,12.26,12.475);
  const touchLook=beat(t,7.12,7.44,7.935,8.22),near=beat(t,8.32,8.71,9.34,10.55),warm=beat(t,10.25,10.78,11.34,12.14);
  const ask=beat(t,2.09,3.42,4.05,4.74),end=step(t,18.71,20.32);
  const listen=options.answer||0,shy=bell(t,16.01,.51);
  const oh=beat(t,12.08,12.367,12.545,12.902);
  const light=beat(t,12.34,13.077,14.55,15.145);
  const giggle=beat(t,12.877,13.271,13.786,14.32);
  const pleased=beat(t,14.438,14.77,15.021,15.577);
  const blush=.32*oh+.82*light+.53*pleased;
  const tilt=rad(.70*light-.26*oh-.34*pleased+.089*air-.28*greet+1.04*ask-.67*down+.45*offer-.61*shy-1.16*end+.32*listen-.92*sip+.47*tip+.73*warm);
  const tx=1.7*light-1.18*oh+1.36*ask-2.4*down+.4*greet+.66*offer-1.81*end+.43*sin(1.32*z)-3.9*sip;
  const ty=-3.4*oh+.98*light+2.15*giggle+1.13*pleased+3.7*greet+3.53*down-1.68*ask+.86*offer+1.35*shy-.88*end-1.48*air+.9*listen+5.55*sip-4.72*tip+1.26*swallow+1.35*warm;
  const blink=max(options.blink||0,.993*giggle,...blinks.map(b=>beat(t,...b)));
  const smile=.59*light+.31*giggle+.45*pleased+.16+.48*greet+.12*ask+.59*offer+.36*shy+.42*end+.26*listen+.69*warm-.15*sip;
  const lookX=-1.13*oh+.25*light-5.65*eyes+.64*ask-.43*end+.155*sin(.91*z)+.64*touchLook-3.17*near;
  const lookY=3.38*eyes-.5*greet-.26*ask-.54*end+3.03*touchLook+4.07*near-.54*warm;
  const sway=rad(-.045*air+.124*ask-.09*down-.137*end-.29*sip);
  const head=(x,y)=>rotation(...rotation(x,y,834,537,tilt,tx,ty),830,867,sway,0,-.76*air);
  return {tilt,air,tx,ty,ask,down,offer,end,shy,listen,swallow,near,sip,tip,blink,smile,lookX,lookY,warm,sway,oh,blush,light,giggle,pleased,lip:head(832.25,501.1),head};
 }
 function strike(t,start){
  // Meet with a finite speed. A short recoil quickly damps the impact.
  if(t<hit){
   const u=unit((t-start)/(hit-start));
   return .76*q(u)+.24*u*u;
  }
  return 1;
 }
 function release(t,w){return t<=hit?0:1-Math.exp(-(t-hit)*w)}
 function ring(rx,ry,angle,slope,k,player=false){
  const ca=cos(angle),sa=sin(angle),m=sin(slope),co=cos(slope),H=160*co;
  const x=rx-k*sa*H,y=ry+k*ca*H;
  const attach=(u,b)=>[x+k*(ca*u-sa*b),y+k*(sa*u+ca*b)];
  const project=(u,d,z=0)=>attach(u,(d-160)*co-z*m);
  return {rim:[rx,ry],x,y,H,angle,m,co,scale:k,attach,project,player,topEllipse:64*abs(m)};
 }
 function extent(a,m,r){
  const ca=cos(a),sa=sin(a),q=Math.hypot(ca,m*sa);
  return [r*q,r*ca*sa*(1-m*m)/q];
 }
 function gripZ(x,y){return 4+56*step(x,-79,-18)}
 function pose(t,A){
  A=A||acting(t,t,{});
  const up=step(t,5.83,6.76),low=step(t,10.63,12.09),h=up-low,grip=beat(t,5.39,5.823,12.38,12.76);
  const meet=strike(t,6.48),away=release(t,5.15),seat=beat(t,8.202,9.40,10.50,11.87);
  const returnX=1-step(t,10.67,12.09);
  const touch=beat(t,6.65,7.73,7.91,8.60);
  const nX=644+31*h+(77*meet-22*away)*returnX;
  const nY=739-131*h+10*step(t,7.855,8.27)*returnX;
  const sipUnits=step(t,9.58,10.34),gap=40+9*sipUnits;
  const toLip=beat(t,8.59,9.40,10.50,11.31),level=beat(t,9.405,9.58,10.34,10.52);
  const phi=Math.atan(gap/60)*(.644*toLip+.356*level);
  // Rim, far point and base of a projected tumbler. Positive pitch tips the base toward the viewer.
  const sinTheta=.431*sin(phi),az=Math.asin(sinTheta);
  const pitch=Math.atan2(sqrt(1-.431*.431)*sin(phi),cos(phi));
  const angle=az+rad(-1.06*beat(t,5.92,6.58,6.64,7.72)+.85*beat(t,7.92,8.35,8.49,8.93)+4.57*touch);
  const elevation=Math.asin((8.2-3.7*h+1.35*seat)/64);
  const slope=pitch-elevation,k=1-.098*seat;
  const rimU=64*.431,rimZ=-64*sqrt(1-.431*.431);
  const contactOffset=ring(0,0,angle,slope,k).project(rimU,0,rimZ);
  const [edgeX,edgeY]=extent(angle,sin(slope),64);
  const topX=lerp(nX+(64-edgeX)*touch,A.lip[0]-contactOffset[0],seat);
  const topY=lerp(nY-edgeY*touch,A.lip[1]-contactOffset[1],seat);
  const glass=ring(topX,topY,angle,slope,k);
  const edge=glass.project(rimU,0,rimZ);
  const wristU=-111+23*h+3.1*seat,wristV=-48+27*h+5.5*seat;
  const [wx,wy]=glass.project(wristU,160+wristV,4);
  const advance=beat(t,6.29,7.92,10.65,12.07);
  const el=[471-1.5*h+26*advance+52*seat,845.5-4.6*h-4.45*advance-94*seat];
  const lx=wx-el[0],ly=wy-el[1],lz=sqrt(256**2-lx*lx-ly*ly);
  const wrist=[wx,wy,lz];
  return {...glass,h,grip,offer:meet,seat,edge,wrist,el,gap,phi,pitch,sipUnits,toLip,level};
 }
 function viewer(t){
  const raise=step(t,6.02,7.52),meet=strike(t,6.21),back=step(t,7.92,9.51),bounce=release(t,8.75);
  const active=raise-back;
  const x=1151-253*meet+12.4*bounce+240.6*back;
  const y=813-205*raise+3.72*bounce+220.28*back;
  const scale=(82+16.3*(1-meet)+16.3*back)/64;
  const a=rad(-3.73-2.59*beat(t,6.27,7.76,7.89,8.83)),slope=-.124-.115*(1-active);
  const [edgeX,edgeY]=extent(a,sin(slope),82);
  return {...ring(x+(edgeX-82)*active,y+edgeY*active,a,slope,scale,true),gap:38.5,phi:0,pitch:0,sipUnits:0,seat:0,h:active,grip:1,toLip:0};
 }
 const hz=240;
 function surface(track,isGuest){
  const vals=[];let phi=0,vel=0,bob=0,speed=0;
  for(let i=0;i<=Math.ceil(D*hz)+2;i++){
   const t=i/hz,p=track(t),l=track(t-1/hz),r=track(t+1/hz);
   const acc=k=>(r[k]+l[k]-2*p[k])*hz*hz;
   const target=max(-.125,min(.125,-acc('x')*.00018)),down=max(-2.54,min(2.54,acc('y')*.0011));
   if(i===Math.round(hit*hz)){vel+=(isGuest?-1:1)*.78;speed+=10}
   vel+=(145*(target-phi)-5.82*vel)/hz;phi+=vel/hz;
   speed+=(248*(down-bob)-6.9*speed)/hz;bob+=speed/hz;
   vals.push([phi,bob]);
  }
  return t=>{
   const k=min(vals.length-2,max(0,t*hz)),i=Math.floor(k);
   return vals[i].map((x,n)=>lerp(x,vals[i+1][n],k-i));
  }
 }
 const liquid=surface(pose,false),nearLiquid=surface(viewer,true);
 function articulation(track,t){
  if(!track||t<0||t>=14.8-.025)return [0,0,0,0,0];
  const env=track.env,p=(t+.013)*track.hz,j=Math.floor(p);
  const at=k=>lerp(env[j+k]||0,env[j+k+1]||0,p-j)/255;
  const level=.1*at(-4)+.21*at(-2)+.4*at(0)+.2*at(2)+.09*at(4);
  let a=0,w=0,r=0,d=0,m=0,f=0;
  for(const [k,h,b,u,z,c] of track.keys){
   if(k>t+.26)break;if(t>k+.26)continue;
   const score=bell(t,k-.019,.085);
   a+=score*h;w+=score*b;r+=score*u;d+=score*z;
   m=max(m,c*bell(t,k-.083,.035));f+=score;
  }
  const level2=unit((Math.pow(level,.62)-.042)*1.16)*(1-m);
  return [unit(level2*(f<.035?.4:.08+.99*a/f)),level2*w/max(.11,f),level2*r/max(.11,f),level2*d/max(.12,f),m];
 }
 // A short, zero-phase jaw response softens consonant closures without adding audio lag.
 function lips(track,t){
  const ks=[.057,.11,.19,.286,.19,.11,.057],u=[0,0,0,0,0];
  for(let j=-3;j<=3;j++){
   const x=articulation(track,t+j/72);
   for(let i=0;i<5;i++)u[i]+=ks[j+3]*x[i];
  }
  if(u[0]<.026)u[0]=0;
  return u;
 }
 const levels=[['微泡','含笑','抿一口，慢慢笑起来。'],['绵泡','鼓脸','气泡在脸颊里打了个转。'],['满泡','雪团','留神，她要变成一小团雪了。']];
 const letters=[
  replies,
  [['有件好事','有这么开心的事？我也跟着笑起来了。'],['有点累了','那就先把脸颊放松一点，像我这样。'],['陪我坐坐','好呀，陪你等这些小气泡慢慢散掉。']],
  [['有件好事','好开心呀，连雪花都想再听一次。'],['有点累了','今天辛苦了。借你靠一会儿吧。'],['陪我坐坐','好。窗外在下雪，桌上也有一小团呢。']]
 ];
 function reaction(t,z,level,tap=0){
  const open=12.5,close=14.55;
  const age=t-open,arrival=step(t,12.5,12.76667);
  const pose=beat(t,12.937,13.373,13.967,14.388);
  const surprise=beat(t,12.42,12.719,12.868,13.161);
  const puff=beat(t,12.816,13.267,13.617,14.13);
  const fall=beat(t,13.008,13.576,13.798,14.481);
  const release=beat(t,13.481,13.657,13.721,13.95);
  const blink=max(tap,beat(t,12.42,12.464,12.522,12.731),beat(t,14.352,14.488,14.62,14.827));
  const active=t>=open&&t<close&&level!==0;
  const pop=active?sin(age*15.8)*Math.exp(-age*8.9):0;
  const spring=age<.53?0:sin((age-.53)*11.5)*Math.exp(-(age-.53)*6.35);
  const settle=age<1.34?0:sin((age-1.34)*15)*Math.exp(-(age-1.34)*6.15);
  const tapTilt=rad(-.74*surprise+.98*pose-.42*release+1.82*pop-.63*spring+.08*sin(z*1.4));
  const flutter=sin(z*1.58-.8),upbeat=sin(z*1.58+.02);
  const miniface=level===1?[837+2*pose,550+2*puff]:[842+5*pose,720+46*fall];
  return {level,active,age,pose,puff,fall,surprise,arrival,release,blink,pop,spring,settle,tapTilt,flutter,upbeat,miniface};
 }
 function state(time,voice,opt={}){
  const t=min(D,max(0,time)),z=opt.air==null?t:opt.air;
  const act=acting(t,z,opt),p=pose(t,act),g=viewer(t),voiceTime=after(t);
  const flavor=opt.flavor??2;
  const level=[0,1,2].includes(opt.fizz)?opt.fizz:2;
  const fx=reaction(t,z,level,opt.blink||0);p.fizz=level;
  const target=fx.active?fx.miniface:act.head(830,432);
  return {t,z,...act,p,g,fx,target,fluid:liquid(t),nearFluid:nearLiquid(t),
   lips:opt.quiet||voiceTime<0?[0,0,0,0,0]:lips(voice,voiceTime),taste:tastes[0],
   guestTaste:tastes[flavor],line:lines.findIndex(([,a,b])=>t>=a-.04&&t<b+.118)};
 }
 return {D,fps,stop,events,hit,beats,lines,replies,letters,levels,reaction,tastes,blinks,unit,q,lerp,step,beat,bell,rad,pose,state,liquid,lips,gripZ,after,viewer,acting,extent,ring};
})();
if(typeof module!=='undefined')module.exports=SnowBeat;
;
/* glass.js */
/* Cherry soda | tapered tumbler, ice and liquid in local glass coordinates. */
function SodaGlass(B,M){
 'use strict';
 const {cos,sin,PI,max,min,sqrt,abs}=Math;
 const {c,draw,line,ellipse,glow,clip,linear,radial,fade,pivot,rect}=B;
 const {rad}=M,seed=i=>{const v=43758.5453*sin(i*78.233+.5);return v-Math.floor(v)};
 const beads=Array.from({length:85},(_,k)=>[-49+98*seed(k*6),seed(k*6+1),.49+1.44*seed(k*6+2),.064+.215*seed(k*6+3),seed(k*6+4)*6.28]);
 function shadow(s){
  const {p,taste}=s;
  const h=p.h,lit=1-.89*h;
  clip('M330 867H840V967H330Z',()=>{
   fade(lit,()=>{
    glow(635,910,91,42,taste[2]+'80');
    glow(649,924,43,73,taste[1]+'45');
    for(const [x,r,a] of [[555,22,.15],[618,12,.16],[658,19,.26],[686,6,.16]]){
     fade(a,()=>rect(x,914,r,40,linear(x,914,x+r,914,taste[1]+'00',taste[5],taste[1]+'00')));
    }
   });
   fade(.88*(1-.83*h),()=>{
    glow(p.x+6,902,91+25*h,17+12*h,'#341225ca');
    glow(p.x-77,898,71+19*h,14+21*h,'#2d0e2aab');
    glow(p.x-103,900,38,8,'#210b2359');
   });
   fade(1-M.step(h,0,.14),()=>{
    ellipse(644,902.1,57.3,8.55,'#311129bb');
    line('M599 906.2 Q638 914 693 906.3',taste[1]+'99',1);
   });
  });
 }
 function ice(x,y,r,a,ry,taste,t,id){
  // Project a rotating cube. Round the silhouette slightly at each vertex.
  c.save();c.translate(x,y);c.rotate(.14*sin(t*1.06+id)-.28+id*.18);
  const tint=taste[4];
  const project=(i,j,k)=>[(i*cos(a)-k*sin(a))*r,(i*sin(a)+k*cos(a))*ry+j*r*.97];
  const pts=[[-1,-1],[-1,1],[1,1],[1,-1]];
  const face=(verts,fill,ink,w)=>{
   const start=verts[verts.length-1],end=verts[0];
   let d='M'+(start[0]+end[0])/2+' '+(start[1]+end[1])/2;
   verts.forEach(([x,y],k)=>{
    const [xx,yy]=verts[(k+1)%verts.length];d+=' Q'+x+' '+y+' '+(x*.77+xx*.23)+' '+(y*.77+yy*.23)+' L'+(x*.23+xx*.77)+' '+(y*.23+yy*.77);
   });
   return draw(d+'Z',fill,ink,w);
  };
  const hi=pts.map(([i,k])=>project(i,-.9,k)),lo=pts.map(([i,k])=>project(i,.88,k));
  face([hi[0],hi[1],lo[1],lo[0]],linear(0,-r,0,r,tint+'62',taste[2]+'57'),tint+'67',.94);
  face([hi[1],hi[2],lo[2],lo[1]],linear(0,-r,0,r,tint+'36',taste[5]+'71'),tint+'54',.84);
  face([hi[2],hi[3],lo[3],lo[2]],linear(0,-r,0,r,tint+'69',taste[5]+'3f'),tint+'8d',.92);
  face(hi,linear(-r,-r,r,-r,tint+'aa',taste[1]+'9b',tint+'c2'),tint+'b2',1.25);
  draw('M-10 -13 L-5 -16 L1 -15 L-6 -14 L-7 -12Z','#fff9eca3');
  draw('M6 -6 L11 -9 L9 -4 L4 0Z',tint+'8d');
  line('M-10 6 Q-1 9 2 5',tint+'69',.86);
  c.restore();
 }
 // Convex projected contour of a truncated transparent drinking glass or its liquid.
 function hull(pts){
  const cross=(a,b,d)=>(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
  function chain(P){
   const S=[];
   for(const v of P){while(S.length>=2&&cross(S[S.length-2],S[S.length-1],v)<=0)S.pop();S.push(v)}
   S.pop();return S;
  }
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return chain(pts).concat(chain(pts.reverse()));
 }
 function poly(pts){
  const path=new B.Path();path.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)path.lineTo(...pts[j]);path.closePath();return path;
 }
 const circle=Array.from({length:72},(_,j)=>[cos(j*PI/36),sin(j*PI/36)]);
 function crystal(p,taste,fluid,t){
  const [,top,mid,low,shine,foam]=taste;
  const {m,co,H,seat,angle}=p,ry=max(.44,p.topEllipse),by=max(1.3,56.5*abs(m)+.83);
  const tilt=sin(angle)/cos(p.phi),dip=cos(angle)*sin(p.pitch)/cos(p.phi);
  const yPlane=(u,z)=>p.gap-u*tilt+z*dip;
  const accel=fluid[0]*(1-.95*seat),bob=fluid[1];
  const rim=circle.map(([a,b])=>[64*a,-H-64*b*m]);
  const base=circle.map(([a,b])=>[56.6*a,-by*b]);
  const pool=circle.map(([a,b])=>{
   // Intersect gravity's free surface with the inner wall, including slight inertial lag.
   const d=min(147,max(.65,p.gap-60*a*(tilt-accel)+60*b*dip+.089*bob)),r=60-5.65*(d/148);
   return [r*a,d*co-H-m*r*b];
  });
  const foot=circle.map(([a,b])=>[54.3*a,-12*co-54.3*b*m]);
  const cup=poly(hull(rim.concat(base))),water=poly(hull(pool.concat(foot)));
  const inner=poly(pool);
  draw(cup,linear(-64,0,64,0,'#fff4e6ab',[.105,'#fff1f863'],[.3,'#f7faff1e'],[.67,'#b2acff21'],[.91,'#fff6f363'],'#fff2eda8'));
  ellipse(0,-H,63.75,ry,'#e9dafa17','#7e465b',1.98);
  clip(cup,()=>{
   draw(water,linear(0,-H,0,-7,top+'c8',[.23,top+'de'],[.44,mid+'d7'],[.83,low+'ef'],mid+'f3'));
   clip(water,()=>{
    rect(-65,-H-30,130,H+62,linear(-60,0,60,0,shine+'83',[.11,top+'81'],[.32,top+'19'],[.56,mid+'6d'],[.88,top+'af'],shine+'d5'));
    glow(21,-26,41,56,top+'b9');glow(-36,-80,29,61,foam+'76');
    c.save(); c.scale(1,co);
    draw('M-58 -127 L8 -123 L-43 -61 L-50 -79Z',shine+'21');
    draw('M59 -103 L49 -103 L19 -58 L-10 -42 L57 -32Z',foam+'10');c.restore();
    let n=0;const q=p.player?t*.96+3.6:t;
    for(const [x0,a,r,v,k] of beads){
     n++;
     if(!p.player&&p.fizz!=null&&n>41+22*p.fizz)break;
     const u=(a+q*v)%1,xx=x0+1.6*sin(q*1.97+k)+1.3*cos(k+u*5)+sin(angle)*u*75,yy=(-10-u*108)*co-12*m;
     const f=M.unit(u*10)*M.unit((1-u)*12);
     if(f<.02)continue;
     c.globalAlpha=f*(.58+.18*sin(.96*q+k)+.17*sin(u*6.28));
     if(n%5===1){ellipse(xx,yy,r,r*1.07,shine+'26',shine+'df',.58);ellipse(xx-.3*r,yy-.59*r,.42*r,.25*r,shine)}
     else ellipse(xx,yy,r*.61,r*.69,shine);
     c.globalAlpha=1;
    }
    for(let j=0;j<27;j++){
     const fx=seed(j+511)*102-51;
     ellipse(fx,-12*co-by*.359*(fx/54)**2-9.6*(seed(j+319)**2)+.36*by,.48+seed(j+32),.54+seed(j+337)*.61,shine+'af');
    }
    for(const [x,y] of [[11,-82],[45,-37],[31,-62],[7,-14],[-24,-106]]){
     const a=.43+.38*cos(q*3+x);fade(a,()=>{
      glow(x,y,6,6,shine+'d2');ellipse(x,y,.94,1.14,shine);
     });
    }
   });
   const sy=p.gap*co-H;
   draw(inner,linear(0,sy-8,0,sy+11,shine+'85',top+'cb',foam+'d3'),shine+'ac',1.29);
   // Three-axis tilt also moves the cubes along the free surface.
   const drift=sin(.94*t+.42),iceZ=sin(t*.76+2)*6;
   for(const [x,z,angleIce,i] of [[-17.2+1.22*drift+5*seat,iceZ+7,.57+.07*drift,0],[20.5+.9*drift+11*accel+2*seat,-7-iceZ,.91+.09*drift,2]]){
    const y=(yPlane(x,z)+3.7+bob*.9+accel*x+.58*sin(t*2.16+i))*co-H-m*z;
    c.save();pivot(x,y,-angle*.85);ice(x,y,14.6,angleIce,5.63+.84*cos(i+.86*t),taste,t,i);c.restore();
   }
   clip(water,()=>{
    rect(-63,sy-30,126,69,linear(0,sy-22,0,sy+36,mid+'11',mid+'4d',top+'0a'));
    const points=pool.slice(0,37);
    if(m<0)points.reverse();
    const line1=new B.Path();line1.moveTo(...points[0]);points.slice(1).forEach(q=>line1.lineTo(...q));
    line(line1,shine+'ee',2.23);
   });
   const bottom=poly(hull(foot.concat(base)));
   draw(bottom,linear(-57,0,57,0,'#f5d9f48e','#3f20476e',foam+'d1','#fdf3ff8a','#73436770','#fff2f5d1','#5129456c'));
   line(poly(foot),shine+'cb',1.2);
   ellipse(0,0,55.8,by-.25,null,'#ffedf2c9',1.45);
   for(const [x,w] of [[9,5.3],[15,1.3],[38,3.5],[52,.8]]){
    const off=-56.4*m*sqrt(1-(x/57)**2);
    rect(x,off-10.1,w,7.4,linear(x,0,x+w,0,'#fff4ef2b','#fff9efa5','#ffe7ef3d'));
   }
   if(m>0)fade(min(1,m*3.5),()=>{
    ellipse(0,.1,55.45,by-.5,linear(-50,0,50,0,'#ffe7ed97',low+'a8',top+'d4',foam+'a5'));
    ellipse(0,.45,48.4,by*.8,linear(0,-by,0,by,mid+'dd',low+'ce',top+'ce'),shine+'ad',1.14);
    ellipse(0,.48,45,by*.71,null,foam+'75',.91);
    glow(4,-.4,35,by*.76,foam+'5d');
    draw('M-42 -5 Q-23 -17 9 -13 Q-17 -15 -42 -5Z',shine+'84');
   });
   c.save();c.scale(1,co);
   draw('M-60 -166 L-49 -158 L-45 -94 L-55 -78Z',linear(0,-158,0,-78,'#fff6e99a','#fff6f52b'));
   draw('M-45 -156 L-41 -153 L-39 -110 L-43 -117Z','#fff0ef58');
   draw('M44 -157 L55 -159 L49 -2 L45 -36 L47 -124Z',linear(0,-159,0,-6,'#fff8f9bf','#fff8f941','#fffaff5f'));
   line('M60 -162 L53.2 -4','#fff5f4d0',2.14);
   line('M57.2 -151 L55.9 -127','#fffefbdd',1);
   line('M-61 -159 L-54 -7','#fff9f8de',1.69);
   for(const [x,y,r] of [[39,-95,1.38],[41,-90,.65],[21,-143,.84],[33,-43,1.1],[35,-47,.6],[-45,-138,1.32]]){
    const a=y-m*sqrt(60*60-x*x);ellipse(x,a,r,r*1.24,'#ffe2ea42','#fff2f68f',.62);ellipse(x,a+.77*r,.6*r,.4*r,'#fffcef');
   }
   c.restore();
  });
  line(cup,'#4f2846',1.37);
  line('M-62.4 '+(-H)+' L-55.2 -2.1 M62.2 '+(-H)+' L55 -.9','#fff4f1',1.6);
  ellipse(0,-H,62.76,ry,null,'#fff5ed',1.84);
  const rimFace=new B.Path();rimFace.moveTo(-63,-H);
  for(let i=1;i<=36;i++)rimFace.lineTo(-63*cos(i*PI/36),-H-63*m*sin(i*PI/36));
  line(rimFace,'#98576a9d',3.62);line(rimFace,'#fff7f0',2.36);
  glow(-45,-H-44*m,9,6,'#ffe5d1ce');glow(51,-H-38*m,6,5,'#ffeeeec9');
 }
 return {shadow,crystal};
}
if(typeof module!=='undefined')module.exports=SodaGlass;
;
/* guest.js */
/* The viewer holds a second tumbler in the right hand. Draw from back to front. */
function GuestHand(B,M){
 'use strict';
 const Glass=typeof module!=='undefined'?require('./glass.js'):SodaGlass;
 const {c,draw,line,linear,radial,glow,ellipse,clip,fade,pivot}=B;
 const G=Glass(B,M),ink='#5a3145';
 const skin=()=>linear(57,-128,104,23,'#ffe4d2',[.46,'#ffd6c1'],[.83,'#efb0a7'],'#d496a1');
 function sweater(){
  // Shirt cuff and ribbing at the end of a navy winter sleeve.
  const d='M119 -48 Q138 -52 161 -40 Q185 -37 203 -18 Q229 -12 254 10 C348 53 456 165 684 335 L346 471 Q179 175 84 93 Q61 79 62 67 Q52 54 63 22 Q75 -22 119 -48Z';
  draw(d,linear(106,-38,107,81,'#5b5774','#373957','#262840','#191c34'),ink,1.45);
  clip(d,()=>{
   draw('M110 -51 Q144 -48 156 -39 Q100 -7 86 103 L37 83 L46 5Z',linear(107,-38,91,77,'#fbe3d7','#d2c4db','#908bae'));
   draw('M119 76 Q148 7 209 6 C290 7 446 168 609 340 L356 352Z','#21223e');
   draw('M162 -36 Q184 -30 193 -19 Q151 -22 106 66 Q116 6 162 -36Z','#63607b');
   draw('M203 -18 Q236 -6 289 30 Q266 16 232 16Z','#62597690');
   draw('M181 26 Q161 57 166 124 L141 122Z','#19162d');
   draw('M197 28 Q182 45 179 67 L167 129 Q170 66 197 28Z','#424562');
   for(let i=0;i<10;i++){
    const t=i/9;
    line('M'+(161-51*t)+' '+(-33+109*t)+' l'+(37+6*t)+' '+(9+12*t),'#27283e77',1.37);
   }
   line('M142 -51 Q73 -2 86 89 M187 -36 Q130 -15 104 119','#281f3b',1.5);
   line('M146 -49 Q78 -.6 90 79','#f9d6bd8a',1.13);
  });
 }
 function palm(){
  const path='M-48 -103 Q-27 -119 6 -118 L45 -112 Q64 -111 74 -98 Q91 -77 101 -66 Q108 -56 132 -46 Q119 -19 98 17 L79 54 Q65 39 32 23 Q10 16 -22 6 L-56 -15Z';
  draw(path,skin(),ink,1.53);
  clip(path,()=>{
   draw('M-52 3 L-36 -101 Q-16 -123 21 -111 Q52 -115 66 -98 L84 -67 L98 -31 L91 27 L71 56Z','#bc7884');
   draw('M-59 -39 L11 -37 Q40 11 76 28 L75 54 L-42 38Z','#b97284');
   line('M47 -89 Q66 -92 76 -84 M53 -65 Q68 -66 81 -61','#955363',1.18);
   glow(82,-85,25,28,'#ffb5874b');
  });
  // Far phalanges disappear behind the glass.
  for(const [index,x,y,w,h] of [[3,-61,-30,39,23],[2,-64.5,-51,44,24],[1,-67.3,-73,46,25],[0,-65,-95,51,26]]){
   c.save();c.translate(x,y);c.rotate(.08-index*.057);
   const v='M0 0 Q-1.8 -11 9 -15 Q18 -20 33 -19 L'+w+' -15 L'+w+' 11 L18 11 Q4 11 0 0Z';
   const f=draw(v,linear(0,-16,1,10,'#ffe1cb','#ffd6c1','#e5a2a0'),ink,1.39);
   clip(f,()=>{
    draw('M1 -7 Q6 6 29 4 L37 17 H-4Z','#d69194');
    line('M9 -15 Q19 -18 30 -16','#fff2da',1.52);
   });
   c.restore();
  }
 }
 function thumb(tint){
  // The visible thenar pad flows into the wrist. Leave small knuckles peeking around the far edge.
  const d='M130 -47 C115 -53 106 -55 97 -67 C87 -77 82 -86 71 -89 Q58 -94 39 -94 L5 -96.4 Q-14 -98 -17 -90 Q-23 -77 -12 -69 Q-5 -63 8 -62 Q26 -61 38 -56 C49 -51 46 -39 41 -29 Q34 -15 43 1 Q47 12 66 26 Q76 36 82 46 Q110 14 130 -47Z';
  const sh=draw(d,linear(97,-77,56,27,'#ffe1ce',[.37,'#ffd9c7'],[.82,'#ffc9b5'],'#e9a8a3'),ink,1.53);
  clip(sh,()=>{
   draw('M-25 -91 C-19 -80 -8 -73 9 -72 Q28 -71 40 -66 Q63 -60 71 -32 Q81 -14 107 -16 L128 -57 L141 35 L86 54 Q76 29 55 13 Q44 3 34 -9 L-23 -51Z',linear(-10,-70,89,10,'#edaa9f','#e9a39c','#ce8793'));
   draw('M44 -30 Q65 -41 74 -29 Q84 -20 103 -24 L83 8 L65 9 Q39 -4 44 -30Z','#ffcdb9');
   draw('M-14 -90 Q-7 -95 5 -95 Q22 -95 34 -93 Q29 -91 12 -92 Q-4 -93 -14 -90Z','#fff3dd');
   const nail='M-8.6 -91.44 Q-1 -93.6 9 -92 Q16 -89 13 -77.9 Q6 -75.6 -6.9 -78 Q-14 -81 -8.6 -91.44Z';
   draw(nail,linear(0,-93,1,-76,'#ffdfce','#f8bcb1'),'#c88582',.87);
   line('M-7.6 -90 Q-2 -91 5 -90.1','#fff3e4',1.45);
   draw('M36 -88 Q39 -82 36 -78 Q37 -83 36 -88Z M42 -87 Q45 -82 41 -80 Q43 -84 42 -87Z','#cf8583');
   line('M61 -56 Q70 -51 74 -43 M68 -1 Q71 3 76 4','#be727b9c',.92);
   glow(7,-77,50,29,tint[1]+'35');
  });
 }
 function star(x,y,r,col){
  const path='M0 -1 Q.095 -.11 .68 0 Q.103 .085 0 1 Q-.13 .094 -.68 0 Q-.106 -.075 0 -1Z';
  c.save();c.translate(x,y);c.scale(r,r);draw(path,col);c.restore();
 }
 function glint(s){
  const t=s.t-M.hit;
  if(t<-.045||t>.374)return;
  const light=M.beat(t,-.043,.006,.057,.302),size=.85+.24*M.step(t,-.01,.09);
  fade(light,()=>{
   const x=816,y=608;
   glow(x,y,40,39,'#ffe8a9d9');star(x,y-2,15*size,'#fffae0');
   for(const [u,v] of [[-17,-26],[18,-21],[3,-39]]){
    const k=.65+.8*M.step(t,-.009,.296);
    star(x+u*k,y+v*k,4.35*(1-.5*t),'#fff1ba');
   }
  });
 }
 return function(s){
  const {g}=s;
  if(s.hideGuest)return;
  c.save();c.translate(g.x,g.y);c.rotate(g.angle);c.scale(g.scale,g.scale);
  palm();G.crystal(g,s.guestTaste,s.nearFluid,s.z);
  draw('M57 -90 Q46 -93 4 -98 Q-25 -97 -21 -80 Q-21 -60 10 -59 Q41 -54 44 -38 L57 -3 L55 -20Z','#632c4c56');
  thumb(s.guestTaste);sweater();
  c.restore();glint(s);
 };
}
if(typeof module!=='undefined')module.exports=GuestHand;
;
/* face.js */
/* Original hand-inked facial cels. Upper lid and iris are independent. */
function SodaFace(B,M){
 const {c,linear,radial,draw,line,ellipse,clip,fade,glow,rect}=B;
 const {lerp:L,unit,step}=M;
 function skin(){
  // Negative spaces where the lashes close. The lavender fringe continues behind the lash.
  draw('M690 425 Q704 425 715 418 L726 413 L723 433 L714 439 L703 435 L690 431Z',linear(710,419,696,433,'#a596be','#a498c3'));
  draw('M708 417 Q718 437 724 443 Q718 440 713 431Z','#64446bb8');
  draw('M712 419 Q739 404.7 780.8 412.4 Q790 418 795.3 428.5 L795 441 Q781 451.1 740 450.3 Q719.6 448.2 712 419Z',
    linear(731,420,749,441,'#f4d1d1','#fedbd3','#fed9d0'));
  glow(730,448,38,22,'#ffc6bdce');
  draw('M704.7 408 Q715 432.3 728 445.8 L720 415.6 Q715 421 711.6 420Z',linear(712,418,721,438,'#a69ac3','#b3a3c5'));
  draw('M713.9 403.8 Q719 434 728.4 444.8 Q724 432 723.3 411Z','#a69bc6');
  draw('M720.8 403.8 Q722.4 428.3 730.4 446.2 Q723.4 436.5 720.5 420Z','#e3a8ab');
  draw('M720.1 403 Q721 426 728.2 444.8 Q721 432.2 719.2 412Z','#65425e');
  draw('M703.6 407.1 Q709.3 435 724.9 451.9 Q709 438.5 703.6 407.1Z','#5a436cd4');
  draw('M703 404 Q708 419 714 427 L720 431 L718.7 397 L710 408Z',linear(704,410,717,420,'#afa0c5','#ab9ec5'));
  draw('M699 394 Q704 417 714.1 427.1 Q704.4 416.2 699 394Z','#695079');
  draw('M706 410 Q711.5 422.5 719 428.8 L716 428.1 Q711.3 424 706 410Z','#68486e');
  draw('M720 405 L723 408 L726.15 419 L722 416Z','#b69ec0');
  draw('M686.9 370 Q691 409.8 711 438.6 Q691.6 415.6 686.9 370Z','#5c48749e');
  draw('M719.8 396 Q720 417.8 726.4 436.9 Q718.9 420.7 719.8 396Z','#5f405dc5');
  draw('M708 411 L717 413 L720 412 L720 420 L716 420Z','#aa9cc3');
  draw('M717.9 397 Q717 413 721 422 Q717.8 418 717.9 397Z','#694762ae');
  draw('M724 403 Q727 433.1 736 443.3 Q727.4 437.3 723 409.7Z','#764962c3');
  draw('M731.9 406 Q737.5 418 742 422 Q738 420 731 406Z','#632f4ea9');
  draw('M756.9 403.8 Q758.8 420 761.9 426.7 Q759.5 415 758.5 403Z','#704366bd');
  draw('M778 408.2 Q787 423 794.8 427.9 Q787 419.1 779 407.2Z','#673f62bc');
  draw('M939 408 L952 415 L956 416 L954 424 Q937 433 933 435 L926 440 L928 414Z',linear(932,411,944,426,'#bba8c4','#aa9cc6'));
  draw('M855 425.7 Q863.5 405 889 404.6 Q913 403.9 934.1 410 L938.4 417 Q934 439 918 444 L864 443Z',
    linear(900,405,887,443,'#fad3cd','#feddd4','#fed7cd'));
  glow(913,445,34,18,'#ffc8bebb');
  draw('M938.2 404 Q942 417 934.5 434.6 L946 426 Q952.6 408.3 949.9 397Z',linear(937,412,945,416,'#cdbdd1','#ac9fc7'));
  draw('M935 405 Q932 427 920.1 443 Q931.5 434 939 415Z','#c994a2');
  draw('M937.7 403 Q936 431 917.4 451.8 Q935.9 432.5 939.2 411 L939.6 403Z','#563452');
  draw('M943.4 393.2 Q943 410 931.7 429.5 Q945.8 408.5 943.4 393.2Z','#8c789fa6');
  draw('M936.2 401.3 Q934 423 923 431 Q931.5 425.7 937 407Z','#742f4e9e');
  draw('M910.4 400 Q917 410 924 415 Q917 413 909 398.9Z','#734061ba');
  draw('M900 401.5 Q904 409 910 412 Q904.4 405.2 901 400Z','#70406296');
  draw('M881 401.5 Q882 411 885 415 L882 401.8Z','#733f6090');
  draw('M864 403 Q870 415 875 420 Q869 412 866 404Z','#72445d96');
 }
 function eye(X,Y,angle,side,s){
  c.save();c.translate(X,Y);c.rotate(angle);c.scale(side,1);
  const b=Math.max(s.blink,side>0?(s.wink||0):0),open=1-b,joy=s.smile;
  const ease=-3.8*(s.surprise||0)+1.37+1.33*joy+1.03*s.down-.47*s.end;
  // Two edges of the lid meet with a slight outer lift. Cubic controls share end points.
  const a=L(-2.5+ease,5,b),mid=L(-16.8+ease,16.8-21.62*Math.max(s.giggle,s.curve||0),b),m2=L(-13.3+ease,14.9-21.64*Math.max(s.giggle,s.curve||0),b),e=L(-.35+ease,5.1,b);
  const lash='M-43 '+a+' C-24 '+mid+' 19 '+m2+' 35.6 '+e;
  let ell=L(16.3,13.3,joy);
  const irisX=side*s.lookX,irisY=s.lookY;
  if(open>.018){
   const box=lash+' C29 '+L(12.8,9,b)+' 22 '+L(ell,12,b)+' 9 '+L(ell,12.3,b)+' Q-10 '+L(ell+.75,12.9,b)+' -26 '+L(ell-2.15,10.5,b)+' Q-37 '+L(11,8,b)+' -43 '+a+'Z';
   const aperture=draw(box,linear(0,-10,0,15,'#d9bdce','#f9edf0','#fff4ee'));
   clip(aperture,()=>{
    const sh=lash+'L40 '+(e+5)+' C19 '+(m2+8)+' -24 '+(mid+8)+' -43 '+(a+8)+'Z';
    draw(sh,'#ab83a680');
    c.save();c.translate(irisX,irisY);
    ellipse(0,-1,21.6,22.2,linear(0,-15,0,18,'#412344','#342349','#724468'));
    const ir=ellipse(.05,-.95,19.15,20.36,linear(0,-12,0,18,'#513368',[.32,'#815aa4'],[.61,'#be86c6'],'#ffced5'));
    clip(ir,()=>{
     draw('M-23 3 Q-4 -6 20 2 L21 -18 L-24 -23Z','#49306147');
     ellipse(1,13.5,13.9,7.4,linear(0,6,0,17,'#ffaac852','#ffd8dfc9'));
     ellipse(1.4,-.2,3.92,6.85,'#5f356a','#44214eed',.68,-.075*side);
     ellipse(1.64,.1,2.74,5.6,linear(0,-6,0,5,'#9a62ae','#e5a3d4'),null,0,-.075*side);
     draw('M11.9 9.5 Q15.9 5.5 15.7 1.6 Q16.8 6 11.9 9.5Z','#fff2fa6d');
     ellipse(10,10,1.14,.9,'#ffe0eaac');
    });
    const hg=side===1?-18:18;
    ellipse(hg,-1.15,4.87,1.98,'#fff9f9',null,0,-.2*side);
    ellipse(hg*.72,1.22,.92,.83,'#fffaffba');
    c.restore();
   });
   fade(open,()=>{
    const yy=ell-.06;
    draw('M-20 '+(yy-.48)+' Q-7 '+(yy+.18)+' 19 '+(yy-1.8)+' Q-2 '+(yy+2)+' -20 '+(yy+.62)+'Z','#72415da1');
    ellipse(-26.6,ell+.6,.77,.63,'#c2808cce');
   });
  }
  // Top edge tapers in both directions, with the same geometry at full closure.
  const w=L(8.12,3.5,b);
  const d=lash+' C17 '+(m2-w*1.23)+' -18 '+(mid-w*1.29)+' -49 '+(a-3.6)+' Q-55 '+(a-1.37)+' -62 '+(a-3.5)+
   ' Q-49 '+(a+1.8)+' -31.5 '+(a+13.8-10*b)+' Q-40 '+(a+5)+' -43 '+a+'Z';
  draw(d,linear(-56,0,35,0,'#69364b',[.27,'#4c283d'],[.71,'#341a34'],'#6a3146'));
  draw('M-39 '+(a-6.1)+' L-50 '+(a-9.4)+' L-44 '+(a-5.4)+' L-30 '+(a-6.7)+'Z','#62354cdb');
  fade(.45*open,()=>draw('M-32 '+(a-5.4)+' Q-7 '+(mid-3.8)+' 13 '+(m2-2.5)+' Q-7 '+(mid+.62)+' -32 '+(a+.38)+'Z','#795570'));
  c.restore();
 }
 function mouth(s){
  const [a,w,r,teeth,m]=s.lips,joy=s.smile;
  c.save();c.translate(832.25,500.9);c.rotate(-.058);
  ellipse(0,0,23.2,10,radial(0,0,23,'#feded5',[.82,'#feded5'],'#feded500'));
  const sip=M.beat(s.t,8.86,9.35,10.56,10.924),tiny=M.bell(s.t,9.16,.109)+.61*M.bell(s.t,10.77,.117);
  const half=(1+.102*s.giggle-.6*s.oh)*(14.9+2.8*joy+4.4*w-10.4*r-3.35*m)*(1-.658*sip);
  const op=Math.max(0,14.95*a+.84*teeth-.37+3.1*tiny+.92*sip+6.62*s.oh+6.71*s.giggle),sm=(1.54+2.1*joy)*(1-.6*r-.29*m)*(1-.81*sip);
  const y=-.83*sm-.04*op, up=y+1.34*sm-.364*op,lo=up+op*1.31;
  const rim='M'+(-half)+' '+y+' C'+(-half*.54)+' '+up+' '+(half*.52)+' '+up+' '+half+' '+y;
  if(op<1.72){
   const v=4.2*(1-unit(op/1.72))*(1-sip);
   draw('M'+(-half-.45)+' '+(y-.28)+' Q'+(-half*.7)+' '+(y+sm*.78)+' '+(-v)+' '+(y+sm*.98)+' Q'+(-half*.76)+' '+(y+sm*.96+1)+' '+(-half)+' '+(y+1)+'Z','#944e56');
   draw('M'+v+' '+(y+sm*.98)+' Q'+(half*.65)+' '+(y+sm*.8)+' '+(half+.5)+' '+(y-.23)+' Q'+half+' '+(y+sm+.64)+' '+v+' '+(y+sm*1.03)+'Z','#864151');
   if(op>.23)fade(.68*op/1.72,()=>line(rim,'#883c4d',1));
  }else{
   const mouth=draw(rim+' C'+(half*.51)+' '+lo+' '+(-half*.54)+' '+lo+' '+(-half)+' '+y+'Z',linear(0,-4,0,8,'#6f2c43','#ad4659'));
   clip(mouth,()=>{
    const d=y+.999*sm-.273*op;
    ellipse(.55,d+1.1*op,.81*half,.59*op,linear(0,d+.4*op,0,d+op,'#ff9d9c','#e6737d'));
    if(op>3||teeth>.1)draw('M-22 -13 L22 -13 L'+half+' '+(d+.74)+' Q0 '+(d+.69+teeth*3.47+op*.142)+' '+(-half)+' '+(d+.31)+'Z','#ffe9e4');
   });
   line(mouth,'#823a4d',.97);
  }
  if(op>3.1)fade(unit(op*.08),()=>ellipse(.8,op*.78+4.41,4.15,.56,'#e99e9175'));
  c.restore();
 }
 return function(s){
  skin();
  eye(757,430,-.067,1,s);eye(891.35,424.8,.011,-1,s);
  if(s.smile>.27)fade(.48*(s.smile-.27),()=>{for(const x of [754,903])glow(x,461,39,21,'#ff767b87')});
  if(s.sip>.035)fade(.29*s.sip,()=>{glow(759,463,36,18,'#ff72517e');glow(905,455,37,21,'#ff72517e')});
  if(s.blush>.01)fade(s.blush*.74,()=>{
   for(const [x,y] of [[757,460],[903,455]]){
    glow(x,y,46,25,'#ff675786');
    for(let i=-1;i<=1;i++)line('M'+(x-4+6*i)+' '+(y+3)+' l3.1 -6.1','#db627070',1.16);
   }
  });
  mouth(s);
 };
}
if(typeof module!=='undefined')module.exports=SodaFace;
;
/* arm.js */
/* Noa's right elbow lifts away from the bar for the sip. Cuff and foreground fingers join a rigid tumbler. */
function SodaArm(B,M){
 'use strict';
 const Glass=typeof module!=='undefined'?require('./glass.js'):SodaGlass;
 const {c,Path,draw,line,linear,radial,glow,ellipse,clip,fade,pivot,rect}=B;
 const {sin,cos,PI,atan2,max,min}=Math;
 const G=Glass(B,M),{lerp:L,rad}=M;
 const ink='#452039',piping='#49233c',armInk='#57283f';
 const armLight='#ffdbce',armShade='#d599ab';
 function sleeve(s){
  const {p,z}=s;
  c.save();
  pivot(664,582,rad(.11*s.air+.52*p.h+.95*p.seat),.42*p.seat,-.5*s.air-.25*p.seat);
  const sleeve='M690 551 C651 553 632 563 602 610 Q579 648 520 709 L611 763 Q659 741 680 670 C690 639 694 596 690 551Z';
  draw(sleeve,linear(548,666,682,685,'#dc3a4c','#c83250','#bc2c4f'),ink,1.47);
  clip(sleeve,()=>{
   draw('M518 708 Q592 635 656 603 C615 644 596 650 539 708Z','#f15a58');
   draw('M535 761 Q659 718 685 640 L693 694 L614 786Z','#8f2241');
   draw('M690 551 Q674 589 690 632 L711 556Z','#8d204273');
  });
  const trim='M481 776 Q477 767 475 758 Q470 753 474 746 Q473 738 479 732 Q481 725 488 721 Q498 701 513 702 Q521 697 531 701 Q539 699 548 704 Q555 704 562 709 Q574 710 579 718 Q592 720 598 725 Q606 725 611 730 Q624 734 638 742 Q651 747 649 758 L645 816 Q634 824 622 820 Q614 820 601 815 Q596 812 587 811 Q578 811 571 804 Q550 800 537 788 Q526 787 518 785 Q501 796 494 786 Q483 785 481 776Z';
  draw(trim,linear(545,708,516,799,'#ffe7da','#f7dcd6','#e8d1d8'),piping,1.34);
  clip(trim,()=>{
   draw('M471 768 Q473 748 488 747 Q502 739 521 748 Q538 747 550 759 Q563 760 572 771 Q579 770 591 778 Q607 780 617 787 Q635 790 651 788 L650 835 L462 806Z',linear(483,782,640,805,'#aaa1c6','#b5a9c7'));
  });
  fade(1-.94*p.seat,()=>line('M484 765 Q500 747 512 753 Q521 753 532 760','#684365',1.27));
  c.restore();
 }
 function limb(s){
  const {p}=s,{wrist:[wx,wy,d],el:[ex,ey],h,seat}=p;
  // Upper arm rotates out from the cape. The sleeve hides the shoulder.
  const q=(a,b)=>L(a,b,h),sx=ex-39.8,sy=ey+6;
  const close=M.step(seat,.31,.93),mix=(a,b)=>L(a,b,close);
  const upper='M'+sx+' '+sy+' C'+sx+' '+(ey-28)+' '+mix(473,523)+' '+mix(792,742)+' '+mix(502,528)+' '+mix(752,744)+' Q'+mix(515,533)+' '+mix(749,749)+' '+mix(531,542)+' '+mix(761,759)+' Q'+mix(558,555)+' '+mix(777,763)+' '+mix(584,568)+' '+mix(787,763)+' Q'+mix(557,567)+' '+mix(809,761)+' '+(ex+28)+' '+(ey-11)+' Q'+(ex+6)+' '+(ey+11)+' '+(ex-18)+' '+(ey+14)+'Z';
  draw(upper,linear(474,789,542,841,'#ffe4d3','#ffd8ca','#da98aa'),armInk,1.44);
  clip(upper,()=>{
   draw('M466 783 Q478 752 501 760 Q522 760 533 790 Q538 812 541 817 L528 854 L605 791 L507 733Z','#d49aaa');
   draw('M492 757 Q503 751 523 766 Q553 785 575 794 L599 784 L501 740Z','#b77691b8');
  });
  // Projected elbow and wrist. A rounded near contour changes direction with the bone.
  const angle=atan2(wy-ey,wx-ex),len=Math.hypot(wy-ey,wx-ex);
  c.save();c.translate(ex,ey);c.rotate(angle);
  const width=37.6+1.9*h-.1*seat,r=27.7;
  const edge='M0 '+(-width)+' C'+(len*.28)+' -47.3 '+(len*.77)+' -27 '+len+' '+(-r);
  const bottom='M'+len+' '+r+' C'+(len*.74)+' 27 '+(len*.38)+' 45 0 '+width+' C-25 '+width+' -39 25 -40 2 Q-40 '+(-width+4)+' 0 '+(-width);
  const bone=draw(edge+' Q'+(len+13)+' -1 '+len+' '+r+bottom.slice(bottom.indexOf(' C'))+'Z',linear(4,-42,len*.36,38,'#ffe3d4','#ffdbce','#ffd6c8'));
  clip(bone,()=>{
   draw('M-44 -12 Q-34 30 -1 26.6 C'+(len*.41)+' 31.8 '+(len*.69)+' 12 '+(len-32)+' 10 Q'+(len-49)+' -9 '+(len-26)+' -30 L'+(len+18)+' -37 L'+(len+17)+' 50 L-45 52Z',linear(0,27,len,24,'#dda8b3','#d79fab','#c58ba3'));
   glow(-15,-4,46,32,'#f7a99c58');
   draw('M-26 -16 Q-13 -34 12 -32 Q-13 -29 -26 -16Z','#ffefde88');
  });
  line(bottom,armInk,1.46);
  line(edge,linear(0,0,len,0,'#703b52ad','#63324aee',armInk),1.23);
  c.restore();
 }
 function cuff(p){
  const {h,wrist:[x,y,dep]}=p;
  c.save();c.translate(x-8*h-3*p.seat,y+.9+9.8*h+5*p.seat);c.rotate(.37+.42*h+.21*p.seat);
  const rx=39.45+4.1*h-2.7*p.seat,ry=49.9-5.36*h-2*p.seat;
  const pl=[];for(let i=0;i<26;i++){
   const ang=i*2*PI/26,j=1+.022*sin(i*7.32);
   pl.push([j*rx*cos(ang),ry*j*sin(ang)]);
  }
  let d='M'+pl[0].join(' ');
  for(let i=0;i<26;i++){
   const [x0,y0]=pl[i],[x1,y1]=pl[(i+1)%26];
   d+=' Q'+((x0+x1)*.524)+' '+((y0+y1)*.525)+' '+x1+' '+y1;
  }
  const band=draw(d+'Z',linear(-24,-37,34,46,'#ffe6d9','#f1d7d6','#e9ced1'),piping,1.32);
  clip(band,()=>{
   draw('M-44 16 C-31 34 -30 24 -22 30 Q-15 28 -7 30 Q-2 29 -3 18 Q-11 -3 -3 -31 L12 -55 L55 -55 L60 60 L-39 61Z',linear(-13,-15,8,42,'#988db3','#b5abcb'));
   line('M-2 -40 Q-17 -20 -6 16','#87667b50',1.57);
  });
  c.restore();
 }
 function glove(p){
  // Project each control point of the four finger outlines on the curved near side.
  const depth=(x,y)=>M.gripZ(x,y),projectD=d=>d.replace(/(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/g,(s,x,y)=>x+' '+(Number(y)*p.co-depth(Number(x),Number(y))*(p.m+.075)*.87));
  const drawGlove=(d,...args)=>B.draw(projectD(d),...args);
  const strokeGlove=(d,...args)=>B.line(projectD(d),...args);

  const {h,grip}=p;
  const dx=2.2*(1-grip),a=(-78+3*h);
  // The knuckles wrap around the same local axis as the tumbler. Four flexors, one hidden thumb.
  const d='M-118.1 -66.4 Q-116 -75.8 -110.5 -82.9 Q-103.8 -90.4 -101.1 -101.2 Q-97.4 -112.7 -79.1 -112.2 Q-69.6 -113.9 -61 -110.2 Q-36.4 -99.9 -18.7 '+(-88.3-dx)+' C-8.6 '+(-82.6-dx)+' -15.7 '+(-68.1-dx)+' -27.6 '+(-72.8-dx)+' Q-51.5 '+(-80.4-dx)+' -67 -84 L-82 -84.9 Q-42 -75.1 -4.8 -55.7 C7.8 -50.2 2.2 -33.6 -10.5 -35.2 Q-43 -41.4 -79.4 -52.5 Q-42 -42.4 -12.4 -32.4 C-2.1 -28.8 -2.7 -13.4 -15.7 -13.1 Q-48.8 -14.6 -82 -23 Q-58 -16 -36.4 -12 Q-26.3 -10.3 -26.1 -3 Q-25.6 3.4 -36.2 4.1 Q-49 5.9 -66 5.1 Q-75 '+(5.2+7*h)+' '+a+' '+(4.4+13*h)+' Q-105.2 '+(3+14*h)+' -114.2 '+(-10.2+4*h)+' Q-125.9 '+(-32+10*h)+' -118.1 -66.4Z';
  const skin=drawGlove(d,linear(-107,-110,-85,11,'#de4351',[.39,'#d33950'],[.89,'#bf2d4c'],'#962345'),ink,1.72);
  clip(skin,()=>{
   drawGlove('M-117 -78 Q-120 -40 -114 -21 Q-110 -7 -96 -5.5 Q-74 1 -42 2 Q-19 0 -28 -7 L-15 11 Q-53 5 -61 7 Q-88 31 -121 18 L-129 -4Z','#8a2041');
   drawGlove('M-125 -56 Q-113 -74 -108 -84 Q-99 -107 -88 -107 L-78 -115 L-108 -114 L-130 -86Z','#ed534e93');
   drawGlove('M-86 -89 Q-74 -84 -64 -86 Q-35 -77 -25 -76.1 Q-13 -75 -15 -87 L-11 -72 L-46 -69 L-84 -77.8Z','#992046');
   drawGlove('M-95 -58.1 Q-83 -56 -72 -53.1 Q-23 -40 -11.4 -39 C-1 -38 -1 -47 2 -51 L7 -30 L-36 -34 L-95 -53Z','#982342');
   drawGlove('M-95 -28.8 Q-67 -21 -24 -17 Q-7 -15 -8 -27 L4 -12 L-30 -9 L-85 -20Z','#962344');
   drawGlove('M-103 -81 Q-96 -89 -95 -97 Q-89 -83 -68 -81Z','#ce364d');
   strokeGlove('M-86.6 -86.3 Q-80 -83.8 -68 -84.6 M-93.8 -56.1 Q-87.4 -54.5 -77 -51.7 M-96.6 -27.7 Q-88 -25 -80 -22.5','#6b1e38',1.29);
   fade(.73*h,()=>drawGlove('M-99 1 Q-91 -1 -80 1 Q-88 1 -92 5 L-89 2Z','#541735'));
  });
  strokeGlove('M-118.7 -61 Q-121 -31 -112 -18','#82213d',1.1);
 }
 return function(s){
  const {p}=s;
  G.shadow(s);sleeve(s);limb(s);cuff(p);
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.scale,p.scale);
  draw('M-99 -79 Q-80 -105 -62 -101 Q-41 -92 -45 -83 L-63 -64Z','#9d2445',ink,1.4);
  G.crystal(p,s.taste,s.fluid,s.z);glove(p);c.restore();
 };
}
if(typeof module!=='undefined')module.exports=SodaArm;
;
/* notes.js */
/* Snow Notes. A "beat" is a single reversible gesture, measured in seconds. */
const SnowNotes=(()=>{
'use strict';
const PI=Math.PI,{sin,cos,sqrt,abs,max,min}=Math;
const unit=v=>min(1,max(0,v)),lerp=(a,b,t)=>a+(b-a)*t,rad=v=>v*PI/180;
const curve=t=>{t=unit(t);return t*t*t*(10+t*(6*t-15))};
const step=(t,a,b)=>curve((t-a)/(b-a));
const beat=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d);
const bell=(t,m,h)=>Math.exp(-(((t-m)/h)**2));
const spring=(t,f=12,k=5)=>t>0?sin(f*t)*Math.exp(-k*t):0;
const pulse=(t,p)=>beat(t,p,p+.093,p+.167,p+.324);
const order=[19,4,9,16,12,1,2,3,6,15,11,7,17,18,8,13,5,10,14];
const short=[4,16,1,2,3,15];
const categories=['全部','形态','表情','动作','互动'];
const list=[
 [1,'一口变团子','粉色团子','气泡顶到脸颊，小小的诺亚忽然变成一团雪。','想再看一次变身吗？',2.42],
 [1,'躲在桌沿','一下缩到桌边','团子沉下去，只剩光环和扒着桌边的两只小手。','被你发现啦。',2.40],
 [1,'咦？','符号化的惊讶脸','捧着杯子愣了半拍，眼睛和嘴巴一起睁圆。','这杯里怎么藏了这么多气泡？',1.85],
 [2,'听你说','半眯眼微笑','微微侧过脸，用原稿里那双淡紫色眼睛看你。','嗯，我在听。',1.93],
 [2,'笑出声','挤眼大笑','两只眼睛挤成尖角，捂着鼓起来的脸颊笑了。','好啦，不许再逗我了。',2.06],
 [2,'晕乎乎','晕圈眼','眼前转起两个小漩涡，晃一晃才看清你。','刚才好像有两个你。',1.94],
 [2,'没气了','低头失落','看看怀里的汽水，低下头，帽子也跟着垂下来。','连最后一颗气泡都跑了。',2.22],
 [2,'我知道了','暗下来的笑脸','帽檐的阴影落下来，她正藏着一点笑意。','偷偷换杯子，是不是？',2.18],
 [3,'偏一偏头','捏杯歪头','先瞄一眼杯子，再歪头把它举到领结前。','我们喝的是同一种口味吗？',2.03],
 [3,'赢了一局','握拳摇摆','两只红手套在肩旁握紧，发梢晚一点才跟上来。','这一局算我赢。',2.18],
 [3,'从旁边冒头','侧趴后探头','小雪团从旁边滑下去，光环先回来了。','刚才你在看哪里？',2.72],
 [3,'尝一口','闭眼仰饮','眼睛轻合，手托住杯底，轻轻喝一口。','冰冰凉凉的。',1.98],
 [3,'说的就是你','向前比手势','她眨一只眼，伸出两只手轻轻指向这边。','嗯，就是你呀。',2.02],
 [3,'再来一杯','张臂欢呼','肩膀一抬，两只小手展开，笑得很开心。','下次也一起来吧！',2.19],
 [3,'化在桌上','正面趴桌','小雪团软软地趴下来，光环最后才歪到一旁。','我就在这里歇一小会儿。',2.46],
 [4,'碰一下','第一人称相邀','你的手先举杯，她笑着凑上来，两个杯沿轻轻一碰。','这杯，敬今天的你。',2.025],
 [4,'猜猜哪一杯','双手各持一杯','你把两杯汽水举起来，她轮流看向左右两边。','猜猜哪杯是樱桃味？',2.02],
 [4,'换个口味','插入玩家手部特写','镜头靠近双手，转动杯子，冰块在近处轻轻碰响。','这次选哪一杯？',2.31],
 [4,'雪夜来客','离开桌子的全身姿态','她捧着汽水站在灯下，悄悄把重心移到一只脚上。','晚上好。窗边的位置给你留着呢。',2.08]
].map(([cat,name,origin,about,line,poster],i)=>({id:i+1,cat,name,origin,about,line,poster}));
const tastes=[['樱桃','#f78a9b','#c7355a','#882952','#fff2f1','#ffb1b4','255,90,104'],['青柠','#d5eba2','#73ac7a','#38685a','#f6ffdd','#ecffbd','184,246,151'],['香橙','#ffcb7c','#ef7834','#ad4632','#fff6d9','#ffe29e','255,167,85']];
function extent(a,m,r){
 const ca=cos(a),sa=sin(a),q=Math.hypot(ca,m*sa);return [r*q,r*ca*sa*(1-m*m)/q]
}
function ring(rx,ry,angle,slope,k){
 const ca=cos(angle),sa=sin(angle),m=sin(slope),co=cos(slope),H=160*co;
 const x=rx-k*sa*H,y=ry+k*ca*H;
 const attach=(u,b)=>[x+k*(ca*u-sa*b),y+k*(sa*u+ca*b)];
 const project=(u,d,z=0)=>attach(u,(d-160)*co-z*m);
 return {rim:[rx,ry],x,y,H,angle,m,co,scale:k,attach,project,player:true,topEllipse:64*abs(m),gap:38.5,phi:0,pitch:0,sipUnits:0,seat:0,h:1,grip:1,toLip:0};
}
const V=typeof module!=='undefined'?require('./mouth.js'):NoaVoice;
 const talk={19:[0,.44],4:[1,.75],9:[2,.47],17:[3,.61],13:[4,.42]};
 const lineFor=id=>{if(!talk[id])return null;
  const [i,at]=talk[id],[words,a,b]=V.phrases[i];
  return {i,at,words,a,b,end:+(b-a+at).toFixed(6)};
 };
  function articulation(track,t){
  if(!track||t<0||t>=14.8-.025)return [0,0,0,0,0];
  const env=track.env,p=(t+.013)*track.hz,j=Math.floor(p);
  const at=k=>lerp(env[j+k]||0,env[j+k+1]||0,p-j)/255;
  const level=.1*at(-4)+.21*at(-2)+.4*at(0)+.2*at(2)+.09*at(4);
  let a=0,w=0,r=0,d=0,m=0,f=0;
  for(const [k,h,b,u,z,c] of track.keys){
   if(k>t+.26)break;if(t>k+.26)continue;
   const score=bell(t,k-.019,.085);
   a+=score*h;w+=score*b;r+=score*u;d+=score*z;
   m=max(m,c*bell(t,k-.083,.035));f+=score;
  }
  const level2=unit((Math.pow(level,.62)-.042)*1.16)*(1-m);
  return [unit(level2*(f<.035?.4:.08+.99*a/f)),level2*w/max(.11,f),level2*r/max(.11,f),level2*d/max(.12,f),m];
 }
 // A short, zero-phase jaw response softens consonant closures without adding audio lag.
 function lips(track,t){
  const ks=[.057,.11,.19,.286,.19,.11,.057],u=[0,0,0,0,0];
  for(let j=-3;j<=3;j++){
   const x=articulation(track,t+j/72);
   for(let i=0;i<5;i++)u[i]+=ks[j+3]*x[i];
  }
  if(u[0]<.026)u[0]=0;
  return u;
 }

function pose(id,time,options={}){
 const t=min(4,max(0,time)),z=options.air??t;
 const lift=beat(t,.39,1.66,2.62,3.83),note=beat(t,.67,1.52,2.41,3.39);
 const windup=bell(t,.64,.19),nudge=options.tap??0;
 const blink=max(nudge,pulse(t,.388+id%3*.09),pulse(t,3.18+id%4*.096));
 const common={id,t,z,blink,nudge,windup,note,lift,tap:nudge,taste:options.taste??2,choice:options.choice??0,swap:!!options.swap,glow:options.glow??0,air:sin(PI*z*.5),sway:sin(PI*z*.5-.47),wave:sin(PI*z-.42)};
 const look=options.look||0;
 const head={angle:rad(1.12*common.sway+.83*note),dx:1.25*common.sway,dy:-1.06*common.air+1.05*blink,look,open:0,down:0,shadow:0,sad:0,smile:0,joy:0,spin:0,wink:0};
 const a={...common,head,form:'Q',art:0,arms:'hold',x:836,y:8,k:1.39,torso:0,dy:-2.14*common.air+1.35*windup,dx:1.7*common.sway,handX:0,handY:-3.50*common.air-.84*note,magic:0};
 switch(id){
 case 1:
   a.art=2;a.arms='cheek';a.puff=beat(t,.16,.74,1.21,1.51);a.handY+=-6*a.puff;
   a.form=t<1.50?'Q':'D';a.ball=1;a.pop=1.50;a.magic=beat(t,1.12,1.48,1.56,2.24);
   a.dy+=6*windup-7*bell(t,1.27,.17)+32*step(t,1.31,1.55);
   head.angle+=rad(-2*a.puff);break;
 case 2:
   a.form='D';a.ball=0;break;
 case 3:
   a.form='D';a.ball=1;break;
 case 4:
   head.angle+=rad(-2.34*note);head.dy+=1.9*note+1.75*bell(t,2.48,.24);
   head.smile=note;head.look+=.89*beat(t,.43,.92,1.35,1.72);a.handY-=4*lift;break;
 case 5:
   a.art=2;a.arms='cheek';a.puff=beat(t,.32,.94,2.62,3.58);
   head.open=beat(t,.84,1.38,2.45,3.09)*(.91+.09*cos(16*t));
   head.angle+=rad(-2.3*lift+1.35*sin(t*8)*note);a.dy-=4.9*head.open*(1+.72*cos(t*11.4));break;
 case 6:
   head.spin=beat(t,.58,1.10,2.48,3.16);head.angle+=rad(3.7*sin(6*t)*head.spin);
   head.dy+=head.spin*3.4*cos(5.2*t);head.dx+=6*sin(6*t)*head.spin;a.handY+=7*head.spin;break;
 case 7:
   head.down=lift;head.sad=lift;head.shadow=.47*lift;
   head.angle=rad(1.23*lift);head.dy+=11.4*lift;head.dx-=2*lift;
   a.handY+=9*lift;a.dy+=14*lift;a.blink=max(blink,beat(t,.8,1.48,2.64,3.52));break;
 case 8:
   head.shadow=beat(t,.28,1.59,2.51,3.68);head.smile=head.shadow;head.angle+=rad(-3.25*lift);
   head.dy+=4*note;head.look=-1.6*beat(t,.62,1.28,2.22,3.27);a.handY+=5*lift;break;
 case 9:
   head.angle+=rad(6.05*lift-1.18*bell(t,.60,.21));head.look-=1.2*beat(t,.48,.92,1.28,1.77);
   head.dy+=4*bell(t,.94,.32);head.dx+=5*lift;a.handY-=22*note;
   a.handX=-6*note; a.torso=rad(-1.36*lift);break;
 case 10:
   a.arms='fists';a.torso=rad(3.78*sin(5.28*t)*lift);a.dx+=5.5*lift*sin(5.28*t);
   head.angle+=rad(2.5*sin(5.28*t-.35)*lift);head.joy=beat(t,.74,1.13,2.86,3.36);head.open=head.joy*.77;break;
 case 11:
   a.form='D';a.ball=0;break;
 case 12:
   a.arms='sip';a.drink=beat(t,.36,1.52,2.35,3.64);a.bill=beat(t,1.53,1.97,2.08,2.54);
   head.dy-=6.5*a.bill;head.angle=rad(-2.8*a.drink-.82*a.bill);
   a.blink=max(blink,beat(t,.81,1.43,2.41,3.01));break;
 case 13:
   a.arms='point';head.angle+=rad(-4.31*lift);head.wink=beat(t,1.06,1.45,2.42,2.92);head.smile=lift;
   a.dy-=5.2*lift;a.k+=.034*lift;break;
 case 14:
   a.arms='open';a.art=1;
   head.angle+=rad(-2.80*lift);a.dy+=7.9*windup-9.5*lift+3.3*spring(t-1.55);
   a.torso=rad(-2.62*note);break;
 case 15:
   a.form='D';a.ball=2;break;
 case 16:
   a.art=1;a.arms='raise';a.mirror=true;a.dx-=19*lift;
   head.angle+=rad(-2.1*note);head.dy+=2.55*bell(t,2.17,.21);
   a.dy+=4.6*windup-2.7*note;break;
 case 17:
   a.arms='hold';
   head.look+=2.1*(-beat(t,.47,.78,1.32,1.78)+beat(t,1.36,1.91,2.65,3.08));
   head.angle+=rad(2.1*head.look);head.smile=note;break;
 case 18:
   a.k=1.13;a.y=53;head.angle+=rad(-2.8*lift);head.dy+=6*lift;a.handY+=11*lift;break;
 case 19:
   a.full=true;a.k=.942;a.y=14;a.torso=rad(-1.99*lift);a.dx+=6.5*lift;head.angle+=rad(-2.35*note);
   a.handY-=7*note;break;
 }
 a.sketch=!!options.sketch;
 if(a.sketch&&id===1){
  a.form='Q';a.magic=0;a.puff=beat(t,.52,1.28,2.39,3.42);a.dy=-2*common.air-5*bell(t,2.17,.23);
  a.handY=-6*a.puff;head.angle=rad(.67*common.sway-1.85*a.puff);
 }
 if(a.sketch&&id===16){a.mirror=false;a.dx=1.33*common.sway}
 const voice=(!a.sketch&&options.speech!==false)?lineFor(id):null;
 a.talk=voice&&t>=voice.at-.036&&t<voice.end+.083?voice.words:'';
 a.lips=a.talk?lips(V,t-voice.at+voice.a):[0,0,0,0,0];
 if(a.form==='Q')a.dy+=nudge*2.2;
 return a;
}
return {lineFor,unit,lerp,rad,curve,step,beat,bell,spring,pulse,order,short,categories,list,tastes,ring,extent,pose,hit:2,fps:60,length:4};
})();
if(typeof module!=='undefined')module.exports=SnowNotes;
;
/* atlas.js */
/* Texture atlas built from the two approved drawings in their own coordinates.
 * Browsers load the precomputed surfaces, offline renderers build them afresh.
 * Each call to ink() is a rigid, individually anchored drawing pass. */
function SnowAtlas(c,art,Path,make,B){
 'use strict';
 const {Q,D}=art.Q&&art.D?art:require('../tools/paper.cjs')(art,make);
 function cut(img,rect,path,holes){
  const [x,y,w,h]=rect;
  const tile=make(w,h),ctx=tile.getContext('2d');ctx.translate(-x,-y);
  ctx.save();if(path)ctx.clip(new Path(path));ctx.drawImage(img,0,0);ctx.restore();
  if(holes){ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';ctx.fill(new Path(holes));ctx.globalCompositeOperation='source-over'}
  const fn=(dx=0,dy=0)=>c.drawImage(tile,x+dx,y+dy);
  fn.pic=tile;fn.x=x;fn.y=y;return fn;
 }
 function at(x,y,a,fn,scale=1){
  c.save();c.translate(x,y);if(a)c.rotate(a);if(scale!==1)c.scale(scale,scale);fn();c.restore();
 }
 function pivot(x,y,a,fn,dx=0,dy=0,k=1){
  c.save();c.translate(x+dx,y+dy);if(a)c.rotate(a);if(k!==1)c.scale(k,k);c.translate(-x,-y);fn();c.restore();
 }
 function pose(part,x,y,a,u,v,k=1){at(x,y,a,()=>part(-u,-v),k)}
 const q=(...args)=>cut(Q,...args),d=(...args)=>cut(D,...args);
 const haloQ=q([156,9,297,73],'M156 8H450V78L380 80L317 78.4L282 78.1L207 82H156Z');
 const haloD=d([676,234,260,75]);
 const ring1=d([135,294,274,76]);
 const ring3=d([1195,283,270,121],'M1196 288H1468V353L1356 382L1253 404H1196Z');
 const star=q([586,249,61,75]),flake=d([1548,401,90,91]);
 return {Q,D,q,d,cut,at,pivot,pose,haloQ,haloD,ring1,ring3,star,flake};
}
if(typeof module!=='undefined')module.exports=SnowAtlas;
;
/* noa.js */
/* An exposure sheet for the three full-height drawings. The atlas pieces retain
 * their native scale. All transforms below are in the first drawing's coordinates. */
function QuietNoa(B,M,A){
 'use strict';
 const {c,draw,line,ellipse,linear,radial,rect,clip,fade,glow}=B;
 const {q,at,pivot,pose,haloQ}=A;
 const {step,beat,rad,unit,lerp,bell,spring}=M;
 const {sin,cos,PI,abs,max,min,hypot,atan2}=Math;
 const plum='#4f2e4a',cool='#51426c',soft='#fff1ea',skin='#ffeae1';
 const head=[
  q([109,80,419,345],'M108 79.8H526V354H459L440 341Q440 348 426 359L425 350Q404 361 379 365L389 359 Q391 368 385 378 Q378 394 340 408 Q322 415 309 416.5 Q273 415 246 404 Q231 398.5 224 382.2 Q201 382 181 370L189 386 Q168 374 165 366L159 376L120 375Z'),
  q([637,80,429,348],'M639 80H1065V355H990L970 341 Q970 353 955 364L956 355 Q935 365 922 369 Q916 391 885 404 Q863 417 842 418 Q813 417 786 409 Q764 400 755 382 Q742 384 721 373L708 356L707 329Q704 318 670 321L652 312Z'),
  q([1170,80,423,350],'M1170 80H1592V351H1530L1514 340Q1504 361 1489 368L1491 360 Q1471 369 1450 374 Q1448 383 1444 388 Q1431 376 1412 390Q1406 395 1402 413Q1383 421 1370 422 Q1300 421 1284 391 Q1265 392 1249 383L1257 399Q1235 382 1227 371H1170Z')
 ];
 const skirt=q([143,596,331,175],'M234 596L381 596L418 668L450 710Q454 727 430 737Q300 774 181 741L160 725L173 694L208 638Z');
 const buckle=q([279,559,59,46],'M283 567Q289 561 332 564Q337 566 337 592L330 601L282 601Z');
 const boots=q([235,737,144,181],'M234 743H378V915H231Z');
 const gauntlet=q([238,510,56,73],
 'M245 536 Q254 507 277 516 Q289 519 285 529 Q292 533 287 542Q293 546 287 553 Q286 572 261 577 Q242 575 243 548Z');
 function localHead(n){
  if(n===1){
   // The lifted sleeve occludes a small fragment of the left lock in the second drawing.
   draw('M143 294 Q128 353 170 371 L164 357Q182 380 226 381 Q206 359 205 325Z',linear(140,329,195,371,'#eee5f1','#beb4d4','#aaa4c8'),cool,1.6);
   line('M151 319 Q153 356 182 369','#776892',1.2);
  }
  if(n===2){
   draw('M337 361 L391 362 Q383 400 330 413Z',skin,plum,1.4);
  }
  head[n]([0,-534,-1061][n],[0,-1.5,-5][n]);
 }
 function hair(s){
  const w=sin(1.571*s.z-.76),f=s.torso;
  const tail=5.6*w-195*f;
  // Long locks rest behind the torso. The two outer strands have a delayed tip.
  const hairD='M171 307C163 486 '+(24+tail)+' 640 '+(96+tail)+' 735Q'+(80+tail)+' 701 '+(105+tail)+' 631Q'+(69+tail)+' 767 187 752Q221 808 324 780Q519 794 '+(492+tail)+' 681 Q'+(507+tail)+' 764 '+(454+tail)+' 773Q'+(553+tail)+' 749 '+(507+tail)+' 583Q449 400 432 307Z';
  const long=draw(hairD,linear(93,584,512,555,'#fff8f4','#d5cfe3',[.46,'#a8a3c6'],[.77,'#b6b1d1'],'#fbf1ef'),cool,1.94);
  clip(long,()=>{
   for(let i=0;i<2;i++){
    c.save();if(i){c.translate(607,0);c.scale(-1,1)}
    const b=i?-tail:tail;
    const path='M170 326Q159 462 '+(105+b)+' 581Q'+(72+b)+' 730 '+(139+b)+' 769Q'+(109+b)+' 728 '+(121+b)+' 633Q155 501 190 372Z';
    draw(path,linear(109,526,172,545,'#f4edf3','#fff9f2','#d3cbe5'),null);
    draw('M189 352Q153 565 '+(130+b)+' 632 Q'+(99+b)+' 741 '+(181+b)+' 793Q'+(73+b)+' 757 '+(112+b)+' 611 Q145 472 181 314Z','#e7dfecb5');
    line('M168 381Q155 485 '+(116+b)+' 598Q'+(69+b)+' 751 '+(190+b)+' 785','#73668f',1.19);
    line('M181 367Q162 514 '+(143+b)+' 601Q'+(104+b)+' 732 '+(213+b)+' 780','#8d7da7',1.06);
    line('M221 380Q197 518 '+(168+b)+' 623Q'+(135+b)+' 750 '+(255+b)+' 794','#70648d',1.47);
    draw('M192 337Q161 515 152 634L208 532L298 416L263 343Z','#71689145');
    c.restore();
   }
  });
  // The skirt and its painted folds come directly from the first cel.
  skirt();
  draw('M234 446Q300 414 378 444L392 504Q371 532 373 565Q380 600 388 617Q310 624 228 615Q244 572 232 535Z',
      linear(232,497,384,552,'#922545','#cf3f5e','#da405e','#c33454','#8e2348'),plum,1.63);
  draw('M238 506Q258 552 274 556L302 546L350 565L382 522L361 508Z','#67113642');
  draw('M234 563Q278 568 313 565Q349 564 378 563L382 595Q304 601 230 594Z',linear(231,574,382,583,'#49334a','#32263c','#4b344e'),plum,1.65);
  buckle();
  // White piping and crossed velvet tails, behind the floating front locks.
  draw('M237 446L306 436L379 446L389 530Q344 537 306 488 Q281 535 222 534Z',
   linear(293,456,313,541,'#fff7f6','#fcf3f2','#ddd6e2','#b3abcd'),plum,1.68);
  draw('M239 445Q277 430 307 443Q343 434 373 447L379 509 Q337 502 307 459Q279 502 237 513Z',
   linear(262,433,327,517,'#ce3454','#df4c67','#b52d50'),plum,1.61);
  ellipse(309,542,15.7,15.3,linear(308,529,313,558,'#fff5ef','#fff5f4','#d6c8e1'),plum,1.9);
  draw('M282 394Q302 391 333 395L332 427L307 444L281 424Z','#e6a29e',plum,1.36);
  for(const mirror of [false,true]){
   c.save();if(mirror){c.translate(614,0);c.scale(-1,1)}
   draw('M306 434Q290 416 269 414Q253 416 244 432Q259 454 278 452Q297 449 306 441Z',
       linear(285,423,273,452,'#cfc5df','#fff4f1','#f8ecee','#bab3d1'),plum,1.58);
   draw('M300 446Q282 478 279 504L286 502L291 506L308 451Z',linear(299,443,283,504,'#8f2445','#e35369','#c33255'),plum,1.53);
   line('M298 454L286 493','#ff8e9266',1.44);
   draw('M301 442Q286 445 270 454Q259 464 270 477Q275 481 282 475L303 452Z',
       linear(277,445,278,478,'#e7596c','#bd2548','#ee6575'),plum,1.52);
   draw('M299 450L275 469Q271 468 271 461L294 449Z','#fff3ec',plum,1.3);
   c.restore();
  }
  draw('M299 443Q308 438 316 445L316 458Q304 463 298 457Z','#cf3652',plum,1.69);
 }
 function strand(mirror,w){
   c.save();if(mirror){c.translate(613,0);c.scale(-1,1)}
   const e=mirror?-1:1,m=2.5*w*e;
   const d='M190 339Q192 441 211 496Q219 517 '+(246+m)+' 531 Q'+(238+m)+' 503 231 450 L222 366Z';
   const h=draw(d,linear(200,477,236,468,'#c5bdda','#fffaf2','#fff5ef','#c9bfdf'),cool,1.6);
   clip(h,()=>{
    draw('M170 332L230 355L230 419L205 391L208 438Z','#aba4ca');
    line('M202 385Q206 497 '+(239+m)+' 528','#9b92b880',1.24);
    line('M217 439Q221 483 237 508','#fffeef',2.1);
   });
   c.restore();
  }
 // The open gaze is the untouched one painted in pose 1. Closed lids and
 // special-expression ink are only exposed underneath an actual blink.
 function eye(s,k){
  const h=s.head;
  const L=k<0;
  const p=L?'M202 332Q230 306 250 308 Q268 307 276 323 Q272 326 272 332 L272 350 Q259 355 235 355 Q222 353 216 348 L210 351Z':
   'M324 315Q330 299 339 298 Q367 284 385 298L402 308L383 331 Q367 341 336 338 Q334 328 332 313Z';
  const x=L?244:356,y=L?333:318;
  const b=unit(max(s.blink,k===-s.hand.sel?h.wink:0,h.joy,h.spin));
  if(b<.001&&abs(h.look)<.05)return;
  const angle=rad(L?-10:-3.9);
  if(b<.53&&abs(h.look)>.05){
   // A tiny corneal catchlight moves ahead of the tilt.
   fade(unit(abs(h.look)*.46),()=>ellipse(x+4+h.look,y-6,2.1,1.3,'#fff6f2'));
  }
  if(b<.001)return;
  // A sliding lid matte travels over the original lavender iris.
  const mat=linear(x,y-25,x+3,y+19,'#ffe7e1','#ffebe4','#ffebe4');
  clip(p,()=>{
   if(b>.81)rect(x-60,y-45,118,100,mat);
   else{
    const drop=lerp(-32,6,step(b,0,.82));
    pivot(x,y,angle,()=>rect(x-58,y-60,116,60+drop,mat));
   }
  });
  if(b>.68){fade(step(b,.68,.92),()=>{
    at(x,y,angle,()=>{ellipse(.66,.23,28.3,20.57,mat);glow(.06,14,33,8,'#ffe8db97')});
   })}
  if(b>.06){
   fade(step(b,.06,.6),()=>at(x,y,angle,()=>{
    c.scale(L?1:-1,1);
    const ty=lerp(-16,3,step(b,.06,.82)),bend=lerp(-9.3,5.4,step(b,.1,.9))-15.5*h.joy;
    c.translate(0,ty);
    if(h.spin>.87){
     const phi=s.t*5.6;
     const n=38;
     c.beginPath();
     for(let j=0;j<=n;j++){
      const r=j/n*17.5+.4,a=phi+j*.39;
      if(!j)c.moveTo(r*cos(a),r*sin(a));else c.lineTo(r*cos(a),r*sin(a));
     }
     c.lineWidth=4.2;c.strokeStyle='#67466e';c.stroke();return;
    }
    const top='M-28 .5 Q-8 '+(bend*1.92)+' 25 0 ';
    draw(top+' Q0 '+(bend*1.92+7.42+5.32*h.joy)+' -28 .5Z','#482740','#482740',1.4);
    draw('M-21 1Q-27 2 -33 -3 Q-31 5 -19 4Z','#4c2940');
    line('M-24 1 l-4 -4.2','#492441',1.5);
   }));
  }
 }
 function smile(x,y,g,t){
  at(x,y,rad(-4),()=>{
   const rx=11.3+7.27*g,ry=1.7+10.8*g;
   const d='M'+(-rx)+' '+(-ry*.64)+' Q-1 '+(-ry*.51)+' '+rx+' '+(-ry*.79)+' Q'+(rx-.4)+' '+(ry*1.14)+' 1 '+(ry*1.15)+' Q'+(-rx*.82)+' '+(ry*1.04)+' '+(-rx)+' '+(-ry*.64)+'Z';
   const p=draw(d,'#9d4a61','#592a47',1.38);
   clip(p,()=>ellipse(.3,ry*.77,rx*.94,ry*.9,'#ffa5a8'));
  });
 }
 function face(s){
  const h=s.head,n=s.art;
  const x=303,y=408;
  pivot(x,y,h.angle,()=>{
   localHead(n);
   if(n===1){
    const hair='M141 299 Q136 344 169 370 L163 356 Q176 376 210 379Q182 359 180 313Z';
    const v=draw(hair,linear(146,324,197,345,'#f6edf3','#c2bcdc','#ded7e8','#9991b2'));
    line('M141 303Q135 347 170 372L163 356Q176 376 210 379',cool,1.37);
    line('M149 295Q151 350 174 367 M165 307Q167 349 192 372','#8e83aa',1.03);
   }
   if(n===2){
    // The cheek continues under the mitten in the drawing.
    draw('M323 413Q358 404 382 381L382 373Q360 367 334 378L329 399Z',linear(342,369,352,404,'#ffe8df','#ffebe2','#ffede3'));
    glow(357,373,25,12,'#ffaea04d');
    line('M315 415Q360 405 381 382','#513149',.24);
   }
   if(n===0){
    eye(s,-1);eye(s,1);
    if(h.smile>.05)fade(h.smile,()=>{
      ellipse(306,376.6,19,5.32,'#ffece4');
      line('M289 375 Q297 380 304 378.2 M307 377.8 Q316 377 324 370','#772e49',1.52);
    });
    if(h.sad>.012)fade(h.sad,()=>{
      ellipse(306,376.6,19,5.32,'#ffece4');
      line('M298 379 Q304 374 315 377','#883d55',1.35);
      line('M223 307 Q236 305 249 297 M344 286 Q358 291 366 289','#8f606a',1.4);
    });
    if(h.spin>.1)fade(h.spin,()=>{
      ellipse(306,376.6,19,5.32,'#ffece4');ellipse(305.5,376.1,4.35,5.05,'#d46c83','#913d57',1.19);
    });
    if(h.joy>.01)fade(h.joy,()=>smile(305,377,h.open));
    const [o,wide,round,bright,seal]=s.lips;
    if(o>.022){
     fade(step(o,.022,.1),()=>{
      ellipse(306,375,21.4,7.8,'#ffece3');
      at(305,376,-.081,()=>{
       const w=lerp(12.5,16.8,wide)*(1-.48*round)*(1-.17*seal);
       const height=1.89+o*9.8;
       const d='M'+(-w)+' '+(-height*.51)+' Q-1 '+(-height*.23-2.81*round)+' '+w+' '+(-height*.56)+' Q'+(w*.81)+' '+(height*1.24)+' 0 '+(height*1.14)+' Q'+(-w*.9)+' '+height+' '+(-w)+' '+(-height*.51)+'Z';
       const p=draw(d,'#a44b5d','#672c43',1.35);
       clip(p,()=>{
        ellipse(0,height,13,height*.85,'#ffabb0');
        if(bright>.32)rect(-21,-height,42,height*.74,'#fff4ea');
       });
      });
     });
    }
    if(h.shadow>0)fade(h.shadow,()=>{
     const p='M135 298 C175 237 243 211 304 214 Q407 217 432 275L418 347 L389 371 L334 396L237 394L190 371Z';
     draw(p,linear(309,232,314,392,'#34204200',[.27,'#3620426e'],[.59,'#28153886'],[.82,'#49325029'],'#52355400'));
     if(s.id===8){
      glow(357,318,19,11,'#e3c2ff82');
      if(s.blink<.28)ellipse(346.9,313.3,2.9,2.4,'#fff6fe');
     }
    });
   }else if(n===2){
    if(h.open>.028){
     fade(step(h.open,0,.37),()=>{
      ellipse(309,380,18,12,'#ffede3');
      smile(309,381,h.open);
     });
    }
   }else{
    // Pose 2 keeps the original smiling brows, eyes and cheeks.
    const lip=.54+.37*cos(s.t*9.6);
    fade(.3*lip,()=>ellipse(307,382,10.8,5.5,'#ffb8b7'));
   }
   fade(.16+.24*s.note+.13*s.nudge,()=>{
    glow(244,361,35,17,'#ff8976a6');glow(369,348,31,17,'#f77d7c9e');
   });
  },h.dx,h.dy);

 }

 let under=true;
 function fore(ex,ey,wx,wy,r=17){
  if(under){
  const mirror=ex>304,sx=mirror?379:230,sy=461;
  const n=hypot(ex-sx,ey-sy),theta=atan2(ey-sy,ex-sx),hem=min(79,max(23,n*.68));
  at(sx,sy,theta,()=>{
   const shade=linear(0,-16,0,16,'#da9497','#f8c2b6','#ffe2d4','#ffece0');
   draw('M4 -18Q'+(n*.72)+' -19 '+(n+5)+' -14Q'+(n+16)+' -2 '+(n+1)+' 15Q'+(n*.58)+' 18 4 16Z',shade,plum,1.4);
   const base='M-16 -6 Q-15 -23 2 -26 L'+hem+' -32 L'+hem+' 32 L-1 26 Q-17 25 -16 -6Z';
   const f=draw(base,linear(3,-30,5,32,'#a1274a','#ca3657','#df4a64','#ba294c'),plum,1.51);
   clip(f,()=>draw('M3 12L'+hem+' 27 L60 50H-5Z','#761f4273'));
   at(hem,0,-PI/2,()=>{
    const d='M-32 6 Q-37 -4 -28 -10 Q-25 -15 -19 -14 Q-13 -19 -6 -16 Q-1 -20 7 -17 Q13 -18 16 -15 Q27 -16 29 -8 Q35 -6 33 3 Q33 11 25 12 L-25 12 Q-31 12 -32 6Z';
    draw(d,linear(-20,-9,24,14,'#fff6f2','#fff5f1','#e5dbea','#b7aece'),cool,1.43);
    draw('M-31 8Q-15 -2 1 -1Q22 -1 30 8Q25 14 17 14L-19 14Q-26 13 -31 8Z','#b6a9c3',cool,1.24);
    draw('M-16 5Q-1 -.2 16 5L15 15Q1 18 -15 15Z',linear(0,4,0,16,'#c78992','#f6c5b8'));
    line('M-16 5L-15 15 M16 5L15 15',plum,1.23);
   });
  });
  return;
  }
  const h=hypot(wx-ex,wy-ey);
  at(ex,ey,atan2(wy-ey,wx-ex),()=>{
   const d='M'+(-r*.87)+' -2 Q'+(-r*.78)+' '+(-r*.98)+' 1 '+(-r-.62)+' L'+h+' '+(-r+1)+'Q'+(h+3)+' 0 '+h+' '+(r-1)+' L0 '+(r+1)+' Q'+(-r*.83)+' '+r+' '+(-r*.87)+' -2Z';
   const f=draw(d,linear(0,-r,0,r,'#ffe0d4','#fff0e3','#ffd4c8','#d69198'),plum,1.46);
   clip(f,()=>draw('M-18 -21L20 -25L5 20H-15Z','#df939958'));
  });
 }
 function cuff(x,y,a,k=1){
  at(x,y,a,()=>{
   const d='M-24 -4 Q-26 -14 -17 -14 Q-11 -19 -4 -15 Q3 -19 8 -15 Q21 -18 22 -10 Q28 -5 24 8 Q25 16 15 17 Q10 22 3 18 Q-4 21 -11 18 Q-24 19 -23 11 Q-29 5 -24 -4Z';
   const f=draw(d,linear(0,-10,6,19,'#fffbf5','#ffefec','#cbbfdc'),plum,1.5);
   clip(f,()=>{draw('M-24 -12Q-22 11 -13 9Q-8 13 -2 11Q9 16 23 6V20H-22Z','#b2a8cb9f')});
  },k);
 }
 function rotated(x,y,px,py,a,dx,dy){
  return [px+dx+(x-px)*cos(a)-(y-py)*sin(a),py+dy+(x-px)*sin(a)+(y-py)*cos(a)];
 }
 // All little arms are solved in character space against a single world-space glass.
 function animated(s){
  const {hand:m,t,z}=s,p=s.glass;
  const ox=s.x+s.dx,oy=s.y+s.dy;
  function world(x,y){
   const v=rotated(x,y,303,621,s.torso,0,0);
   return [ox+s.k*(v[0]-303),oy+s.k*v[1]];
  }
  const local=([x,y])=>rotated((x-ox)/s.k+303,(y-oy)/s.k,303,621,-s.torso,0,0);
  const join=(a,b,w)=>[lerp(a[0],b[0],w),lerp(a[1],b[1],w)];
  const pop=bell(t,6.4,.114);
  const ready=beat(t,1.33,2.37,3.22,4.22);
  const point=beat(t,11.11,11.47,12.08,12.46);
  const exuberant=unit(m.yay+m.cheer);
  const chestAmt=beat(t,3.35,4.26,5.26,5.91);
  // The left mitten never leaves the rim while the glass is off the coaster.
  const release=step(t,8.19,8.97)*(1-step(t,15.49,16.12));
  const carrySecond=beat(t,16.32,17.40,18.85,19.64);
  const contact=[p.attach(-53,-74),p.attach(52,-73)];
  const arm=[];
  for(const i of [0,1]){
   const side=i?1:-1;
   let pos=local(contact[i]);
   let elbow=i?[409,559]:[149+53*ready-5*m.high,565-41*m.lift-46*m.high];
   let bend=side*rad(5);
   if(i){
    let home=[407+3*s.sway,570+.92*s.wave];
    pos=join(home,pos,ready);
    elbow=join(elbow,[340,570],ready);
    pos=join(pos,[345,497+1.3*s.sway],chestAmt);
    elbow=join(elbow,[418,562],chestAmt);
    const pin=rotated(367,408,303,408,s.head.angle,s.head.dx,s.head.dy);
    pos=join(pos,[pin[0]-.54*pop,pin[1]+.96*sin(t*11)-2.65*pop],m.cheek);
    elbow=join(elbow,[385,525],m.cheek);
    bend+=rad(7-15*m.cheek-7*chestAmt-9*ready);
   }else{
    pos=join(pos,[225,567],release);
    elbow=join(elbow,[188,572],release);
    bend+=rad(12.2+13.7*m.high-6.52*ready);
   }
   const pick=m.sel===side?1:0;
   const pw=pick?m.palm:0;
   pos=join(pos,[303+side*128,454],pw);elbow=join(elbow,[303+side*104,551],pw);
   bend+=rad(side*29*pw);
   const victory=[303+side*(113+89*m.cheer),447-16*m.cheer+9.7*sin((t-12.6)*8.83+side*.53)];
   pos=join(pos,victory,exuberant);elbow=join(elbow,[303+side*(103+34*m.cheer),541-27*m.cheer],exuberant);
   bend+=rad(side*(14+20*m.cheer)*exuberant);
   // Both mittens point across the table. The index cel retracts before
   // the left cuff reaches for the drink and the right hand cups its base.
   pos=join(pos,[303+side*(82-4*m.point),465+side*3+2.3*sin(z*3.3)],m.point);
   elbow=join(elbow,[303+side*104,552],m.point);
   bend+=rad(side*24*m.point);
   if(i){
    pos=join(pos,local(contact[i]),carrySecond);
    elbow=join(elbow,[406,565],carrySecond);
   }else{
    elbow=join(elbow,[155+57*m.carry,574-24*m.carry],step(t,15.49,16.12));
   }
   const [x,y]=pos;
   const [ex,ey]=elbow;
   const v=hypot(x-ex,y-ey),armDir=atan2(ey-y,ex-x);
   const offset=min(34,v*.64),wx=x+offset*cos(armDir),wy=y+offset*sin(armDir);
   const wrap=i?max(ready,carrySecond):1-release;
   const k=(i?1+.16*wrap+.1*m.cheek:1.08+.14*wrap)+.114*m.point+.086*m.stand;
   arm.push({i,side,x,y,ex,ey,wx,wy,armDir,bend,k,glove:world(x,y),wrap,contact:contact[i],pointer:max(pick*point,m.point)});
  }
  s.hands=arm;
  const model=fn=>at(ox-303*s.k,oy,0,()=>pivot(303,621,s.torso,fn),s.k);
  // Plant one boot on the wood. The other heel trails the hips by a few
  // pixels. Neither boot inherits the large local head pivot.
  if(m.stand>.01){
   const h=m.shift,v=m.stand*(s.dy-1.6*m.shift),left=world(276,909),right=world(334,906);
   s.feet=[[left[0],oy+s.k*909-v],[right[0],oy+s.k*(906-5*h)-v]];
   at(ox-303*s.k,oy,0,()=>{
    clip('M-30 724H303V930H-30Z',()=>pivot(278,905,rad(.95*h),()=>boots(),0,-v/s.k));
    clip('M303 725H550V930H303Z',()=>pivot(328,907,rad(-3.26*h),()=>boots(),0,-v/s.k-5*h));
   },s.k);
  }
  model(()=>{
   hair(s);
   under=true;
   for(const h of arm)fore(h.ex,h.ey,h.wx,h.wy,17.61);
   strand(false,s.wave);strand(true,s.wave);
   face(s);
   under=false;
   for(const h of arm){
    fore(h.ex,h.ey,h.wx,h.wy,17.7);
    cuff(h.wx,h.wy,h.armDir-PI/2,1.06);
   }
  });
  s.target=world(301+s.head.dx,324+s.head.dy);
  return ()=>model(()=>{
   for(const h of arm){
    const {x,y,k,side,i,pointer}=h;
    at(x,y,h.bend,()=>{
     c.scale(i?-1:1,1);
     if(pointer>.01){
      const v=pointer*29;
      const d='M-19 -7 Q-18 -21 -18 '+(-19-v)+' C-17 '+(-30-v)+' -3 '+(-31-v)+' -2 '+(-19-v)+' L0 -12 Q-2 -5 -19 -7Z';
      draw(d,linear(-6,-25,22,-35,'#ad2347','#e84259','#b22b46'),plum,1.77);
     }
     gauntlet(-266,-546);
    },k);
   }
  });
 }
 return animated;
}
if(typeof module!=='undefined')module.exports=QuietNoa;
;
/* dango.js */
/* Three flour-soft silhouettes. Ears, ring, paws, drink and eye ink are
 * independently registered to the top of the counter. */
function LittleDango(B,M,A){
 'use strict';
 const {c,draw,line,ellipse,clip,fade,glow,linear,radial,rect}=B;
 const {at,pivot,pose,d,haloD,ring1,ring3,flake}=A;
 const {sin,cos,max,min,PI}=Math;
 const {unit,lerp,rad,bell,beat,step,spring}=M;
 const counter=867,edge='#69446e',ink='#57386f';
 const paws1='M111 652 Q113 611 157 618 Q183 621 181 656H109Z M321 656Q321 618 354 616 Q387 618 391 656Z';
 const paws3='M1126 655 Q1126 615 1167 615 Q1202 616 1208 656Z M1462 659Q1465 612 1511 618 Q1544 620 1551 658Z';
 const peek=d([62,373,428,281],'M64 373H493V654H63Z',paws1);
 const cupD='M636 549 Q636 536 683 538 Q724 537 725 548 L721 586 Q745 584 750 610 Q752 634 727 636 Q722 637 718 637 Q717 648 689 649 Q676 650 649 647 Q638 646 638 639 Q619 635 621 612 Q623 587 641 589Z';
 const pocket=d([597,306,438,358],
 'M596 307H1035V546 Q987 620 961 640 Q927 657 871 656 L718 656 Q634 651 604 610 L604 556 L636 482L645 472 L624 441Z',cupD);
 const nap=d([1080,367,526,298],
 'M1087 491L1220 414L1290 389L1352 370H1544V504L1603 554V625L1574 648Q1349 662 1185 654L1113 652L1087 639Z',paws3+' M1302 635 H1378V670H1302Z');
 const bow=d([1298,627,83,44],
 'M1307 645 Q1304 630 1325 638 L1339 641 Q1366 632 1369 646 Q1371 663 1360 664 L1342 655 Q1310 669 1307 645Z');
 function dot(x,y,k,r){
  at(x,y,0,()=>{
   const hh=22*(1-k)+2,ww=7+6*k;
   const top=linear(0,-hh,0,hh,'#54347f','#59387c','#8459a7');
   const p=draw('M'+(-ww)+' 0 Q'+(-ww)+' '+(-hh)+' 0 '+(-hh)+' Q'+ww+' '+(-hh)+' '+ww+' 0 Q'+ww+' '+hh+' 0 '+hh+' Q'+(-ww)+' '+hh+' '+(-ww)+' 0Z',top,'#5c387d',.7);
   if(k<.25)clip(p,()=>ellipse(0,14,6.2,7.3,'#966cbb7f'));
  });
 }
 function eye(x,y,s,blink,side,glance=0){
  const k=max(blink,s.tap);
  if(k<.012&&Math.abs(glance)<.1)return;
  const g=linear(x,y-26,x,y+31,'#fff8ef','#fff6f1','#fff8f1');
  ellipse(x,y,10.24,25.88,g);
  glow(x,y+15,22,15,'#fff7f1ad');
  dot(x+glance,y,k);
 }
 function pop(x,y,r,alpha){
  fade(alpha,()=>{
   ellipse(x,y,r,r,radial(x-r*.34,y-r*.54,r*1.56,'#fff5fc91','#ff90ae6b','#f19ccac6'),'#fbaac4',1.56);
   ellipse(x-r*.35,y-r*.46,r*.23,r*.15,'#ffffff',null,0,-.41);
   ellipse(x+r*.47,y+r*.54,r*.10,r*.07,'#fffefa');
  });
 }
 function toy(s){
  const {t,z,tap,blink}=s;
  const {form,x,y,k,tilt,v,look}=s.snow;
  const slide=s.snow.sneak,pieces=[];
  const {cheek,focus,peeking,lean,bob,bob2,pride,sel,pick,drift,touch,play}=s.snow;
  const bodyY=y-1.25*s.air;
  const [ox,oy]=[[248,654],[784,657],[1336,656]][form];
  function proj(u,h){
   const px=u-ox,py=h-oy;
   return [x+k*(px*cos(tilt)-py*sin(tilt)),bodyY+k*(py*cos(tilt)+px*sin(tilt))];
  }
  function inBody(fn){at(x,bodyY,tilt,()=>{c.translate(-ox,-oy);fn()},k)}
  if(form===0){
   s.target=proj(248,599);
   inBody(()=>{
    draw('M91 605Q86 642 93 661H411L411 599Z','#f1ebf1');
    ellipse(245,643,111,80,'#fff8f2');
    peek();
    eye(198,610,s,blink,-1,look);eye(297,610,s,blink,1,look);
    if(focus>.01)fade(focus,()=>{
     ellipse(198+look-1.2,604,1.83,3.24,'#fff8ff');ellipse(297+look-1.2,604,1.83,3.24,'#fff8ff');
     line('M241 635q5 4 10 0','#9c5264',1.87);
    });
    if(bob>.01)fade(bob,()=>ellipse(248,637,4.3,5.59,'#d2798c','#8d4d6d',1.3));
    if(pride>.01)fade(pride,()=>line('M234 637q6 7 13 0q7 8 14 0','#9c5264',2.3));
    glow(178,642,18,11,'#ff8ca370');glow(319,642,18,11,'#ff8ca370');
   });
  }
  if(form===1){
   s.target=proj(784,521);
   inBody(()=>{
    // Behind the two grip layers the white cheek continues to a curved base.
    draw('M656 477Q602 584 630 626Q642 657 738 656L850 656L881 637L706 464Z',
        linear(617,591,866,556,'#beb6d9','#e8e1ef','#fff4ee','#fffbf4'),edge,2.2);
    draw('M691 478Q671 550 681 617Q686 651 738 655L868 655L858 521Z','#fff7f2');
    pocket();
    // Two curved edges continue below the original foreground glass.
    draw('M620 558Q610 618 655 640Q685 654 740 655L704 623L689 553Z',
      linear(695,545,677,664,'#dcd6e7','#e9e3f2','#bdb7d9'));
    draw('M686 530Q681 543 682 561Q684 593 699 617Q718 642 756 645L744 548 L721 548 L711 528Z',
       linear(724,530,734,643,'#fff8f3','#fff6f1','#fff7f2'));
    draw('M682 535Q683 577 697 597Q698 602 691 602Q656 601 641 579L639 596Q641 620 668 641Q636 636 620 606Q611 580 623 546Z',
      linear(619,566,694,583,'#bdb7d8','#ece6f0','#efe9f4','#e2dced'));
    line('M682 535 Q682 572 697 596 Q698 602 692 602 Q657 601 640 579 Q640 619 671 640','#877eb1',2.44);
    line('M623 545 Q606 600 635 623 Q655 654 747 656','#705186',2.28);
    glow(706,554,22,13,'#ff84965d');
    line('M698 557l4 -8 M707 557l4 -8 M716 557l4 -8','#ffadb7',1.42);
    // Two minute pink reflections keep the outer edge of the cheek soft.
    pop(642,505,9.53,.86);
    const lo=look;
    eye(736,520,s,blink,-1,lo);eye(830,520,s,blink,1,lo);
    const mouth=beat(t,.52,.85,1.25,1.89)+.69*s.snow.rise;
    if(cheek>.01)fade(cheek,()=>{
     glow(725,550,33,23,'#ff8299b2');glow(855,550,33,23,'#ff7893b2');
     ellipse(784,563,16,18,'#fff8ef');
     line('M774 561 Q779 567 784 561 Q789 567 794 561','#a14c6e',2.33);
    });
    if(s.dialogue){
     const [gap,wide,round,teeth,seal]=s.lips;
     const w=(7.1+wide*4.1)*(1-.4*round);
     const height=1.15+gap*14;
     ellipse(784,563,17,19,'#fff8ef');
     if(gap<.045||seal>.47){
      line('M776 561Q784 566 792 561','#9c4662',1.8);
     }else{
      ellipse(784,563,w,height,'#ae4269','#92395b',1.28);
      ellipse(784,563+height*.46,w*.62,height*.37,'#fda6b9');
      if(teeth>.28)line('M780 561L788 561','#fff7e5',1.22);
     }
    }else if(mouth>.005){
     ellipse(784,563,7.8+1.72*mouth,10.2+4.65*mouth,'#c25479','#9d3b63',1.45);
     ellipse(784,568,5.15+mouth,4+mouth*1.2,'#ffabc2');
    }
    glow(855,554,26,16,'#ff92ac65');

    for(const j of [0,1]){
     const ph=(.27*j+.46*z+.11)%1;
     pop(601-19*j+6*cos(z*3+j),531-111*ph,6.72+4.4*j,sin(PI*ph)*.92);
    }
   });
  }
  if(form===2){
   s.target=proj(1338,582);
   inBody(()=>{
    draw('M1109 604Q1108 655 1211 658H1473Q1555 661 1570 622L1518 543L1187 544Z','#e0d8ec',edge,2);
    ellipse(1333,616,187,50,'#fff5f1');
    nap();
    draw('M1299 627H1379V655H1299Z',linear(1340,634,1340,655,'#fff7f2','#fffbf4','#f3eaf0','#d2cbde'));
    pose(bow,1337,642,0,1339,649,1);
    fade(.53+.33*s.air,()=>{
     glow(1210,602,29,14,'#ff9eaa81');glow(1431,595,28,13,'#ff8a9e8e');
    });
    if(slide<.5){
     const o=beat(t,4.73,5.17,5.77,6.29);
     fade(o,()=>pose(flake,1577+4*s.wave,457-17*o,rad(12*sin(z*2.6)),1588,450,.72+.14*o));
    }
   });
  }
  // The round form holds the same glass as the seated figure. When she
  // vanishes under the counter the mittens stay at the edge for a beat.
  const seam=1-step(t,2.14,2.88)+step(t,8.155,8.876);
  const flat=beat(t,4.26,4.74,6.27,6.77);
  const leftHand=lerp(730,719,flat)+sin(z*3.2)*2.29+44*slide;
  const rightHand=lerp(1009,1048,flat)+sin(z*2.7)*2.41+60*slide;
  const handY=858-3*sin(1.71*z)+146*beat(t,6.27,6.71,7.15,7.5);
  const p=s.glass;s.hands=[];
  for(let i=0;i<2;i++){
   const sign=i?1:-1,latch=p.attach(sign*53,-68);
   const weight=i?seam:step(t,7.885,8.546)+1-step(t,2.14,2.76);
   const a=lerp(i?rightHand:leftHand,latch[0],weight);
   const b=lerp(handY+1.4*i,latch[1],weight);
   const arc=sin(PI*weight);
   const follow=(i?bob:lean)+.54*pride+(sign===sel?1.22*pick:0);
   let xx=a+drift*.69+peeking*(i?68:14)+sign*3.62*follow,yy=b+arc*(i?14:-31)+.31*touch-17.7*follow;
   if(!i)xx-=arc*26;
   const k=1.21-.19*weight-.096*flat;
   const angle=rad(sign*(3+7*follow+2.3*sin(3*z)+19*weight));
   s.hands.push({glove:[xx,yy],wrap:weight,contact:latch});
   pieces.push(()=>{
    at(xx,yy,angle,()=>{
     const base=draw('M-31 1 Q-31 -17 -18 -24 Q-6 -31 7 -27 Q29 -23 30 2 Q33 18 21 22 Q7 28 -13 25 Q-32 22 -31 1Z',
      linear(5,-27,-4,23,'#ff657e','#e44664','#cb2f57','#981f47'),'#542655',2.1);
     clip(base,()=>{
      draw('M-33 -4Q-23 23 10 18Q22 17 33 5L39 32H-37Z','#92134473');
      line('M-25 -9Q-20 -20 -9 -20','#ffb7b798',1.5);
     });
    },k);
   });
  }
  return ()=>{clip('M280 0H1431V921H280Z',()=>pieces.forEach(f=>f()))};
 }
 return toy;
}
if(typeof module!=='undefined')module.exports=LittleDango;
;
/* score.js */
/* 雪夜的汽水 | Absolute time in seconds. Both paths start with the same
   12.09 seconds. Only the interactive controller owns a roll, never the sampler. */
const AfterScore=(()=>{
 'use strict';
 const node=typeof module!=='undefined',M=node?require('./motion.js'):SnowBeat;
 const F=node?require('./notes.js'):SnowNotes,V=node?require('./mouth.js'):NoaVoice;
 const {sin,cos,max,min,PI,abs,hypot}=Math,{rad,unit,lerp,beat,step,bell,spring}=F;
 const deal=12.09,begin=12.50,back=14.55;
 const jobs=[['soft','小诺亚','Q 版',20],['snow','雪团子','团子',20]];
 function roll(read=()=> {
  if(globalThis.crypto?.getRandomValues)return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random()*4294967296);
 }){return read()>>>31}
 // Windows describe things that are visible, not completed merely by seeking
 // past them. Each tuple is [id, start, preferred frame time, end].
 const shared=[[4,3.78,4.21,4.46],[16,7.56,7.80,8.08],[12,9.52,9.91,10.42],
  [17,22.49,22.74,23.5],[18,23.82,24.18,24.76]];
 const acts=[
  [[9,13.21,13.65,15.93],[5,18.46,19.34,19.72],[6,20.09,20.42,20.7],
   [7,21.08,21.39,21.6],[8,22.06,22.27,22.59],[10,25.27,25.51,25.79],
   [14,26.12,26.35,26.58],[13,27.52,27.87,28.04],[19,29.28,30.41,31.35]],
  [[1,12.67,12.83,13.05],[3,13.38,13.68,14.04],[2,15.09,15.38,16.6],
   [15,27.46,27.91,28.4],[11,29.91,30.29,30.77]]
 ];
 const plans=jobs.map(([slug,name,caption,len],i)=>{
  const end=begin+len,delta=len-(back-begin),D=+(21.6+delta).toFixed(5);
  const q0=i===0?begin:null,d0=i===1?begin:null;
  const shift=t=>+(t>=back?t+delta:t).toFixed(5);
  const lines=M.lines.map(([s,a,b])=>[s,shift(a),shift(b)]);
  const events=[[0,'窗边的座位'],[4.78,'为你留的汽水'],[6.48,'一起碰杯'],[8.58,'尝一小口']];
  if(q0)events.push([begin,'小小的诺亚'],[15.35,'再举一次'],[18.35,'脸颊里的气泡'],[20.76,'气泡不见了'],[21.63,'你选哪一杯'],[24.98,'猜中了'],[27.07,'说的就是你'],[28.72,'站到灯下']);
  else events.push([begin,'变成雪团子'],[14.86,'躲在桌沿'],[16.95,'追着气泡看'],[19.68,'悄悄靠近'],[21.63,'你选哪一杯'],[24.98,'找到了'],[26.76,'趴一小会儿'],[28.67,'从旁边偷看']);
  events.push([end,'回到窗边'],[shift(17.72),'今天过得怎么样']);
  const windows=[...shared,...acts[i]].sort((a,b)=>a[1]-b[1]);
  return {i,slug,name,caption,len,q0,d0,end,D,delta,lines,events,windows,meet:4.78,guess:23.38,find:d0?29.44:null,frames:Math.round(60*D)};
 });
 const plan=i=>plans[i]||plans[0];
 // A short cut of the sip for a conversation, with the original return pose.
 const cameo=plans.map(p=>({...p,len:back-begin,end:back,D:21.6,delta:0,lines:M.lines}));
 const portal=(t,p)=>t<begin?t:t<p.end?begin:back+(t-p.end);
 function frameAt(t,p){
  const i=p.events.findIndex(e=>e[0]>t);
  return i===-1?p.events.length-1:i-1;
 }
 function mini(u,z,tap,choice){
  const s=F.pose(4,u,{air:z,sketch:true}),h=s.head;
  const arrive=1-step(u,0,.40),away=step(u,19.62,20);
  const see=beat(u,.54,.91,1.57,2.38),hug=beat(u,1.05,2.15,3.22,4.29);
  const lift=beat(u,1.74,2.84,5.03,6.13),high=beat(u,3.23,4.42,4.73,5.94);
  const proud=beat(u,3.61,4.03,5.21,5.69);
  const cheek=beat(u,5.42,6.21,7,7.64),puff=beat(u,5.80,6.34,6.66,7.27);
  const spin=beat(u,7.22,7.66,8.15,8.51),low=beat(u,8.22,8.69,8.98,9.56);
  const lookR=beat(u,9.86,10.21,10.77,11.15),lookL=beat(u,9.12,9.48,9.97,10.36);
  const pick=beat(u,10.93,11.38,11.99,12.68),palm=beat(u,11,11.56,12.04,12.74);
  const yay=beat(u,12.25,12.82,13.41,13.94),cheer=beat(u,13.17,13.69,14.04,14.68);
  const point=beat(u,14.36,15.03,15.47,16.01),stand=beat(u,15.48,17.37,19.09,19.99);
  const carry=beat(u,16.18,17.63,18.68,19.86),shift=beat(u,17.18,17.83,18.54,19.32);
  const press=beat(u,6.47,6.89,7.05,7.34);
  const close=max(F.pulse(u,1.56),F.pulse(u,5.5),F.pulse(u,8.73),F.pulse(u,10.53),F.pulse(u,14.34),F.pulse(u,16.41),F.pulse(u,18.94),tap);
  const sel=choice===2?1:-1;
  s.id=8;s.t=u;s.tap=s.nudge=tap;s.note=max(palm,high,cheer,point);s.lift=max(lift,carry);
  s.blink=max(close,1-step(u,.105,.41),step(u,19.74,19.96),beat(u,3.43,3.69,5.4,5.77),beat(u,5.56,5.82,7.22,7.41),low*.64);
  s.art=u>=3.72&&u<5.42?1:u>=5.83&&u<7.26?2:0;
  h.joy=max(.96*max(yay,cheer),press);h.smile=max(see*.51,high,palm,cheer,point,.73*shift);
  h.open=max(press*.82,yay*.67,cheer*.83);h.wink=max(palm,point);h.spin=spin;h.sad=low;h.shadow=.20*low+.50*beat(u,9.31,9.68,9.96,10.66);
  h.look=-2.15*see-1.06*lift+2.32*(lookR-lookL)+2.2*sel*pick;
  h.angle=rad(.72*s.sway-3.48*see+3.13*hug-3.46*high-1.8*cheek+3.2*spin*sin(u*7)+1.57*low+3.13*(lookR-lookL)+sel*pick*3.2+2.55*yay*sin(8*u)-2.89*cheer+arrive*2.4-2.34*point+2.86*shift);
  h.dx=1.23*s.sway-1.8*see+3*spin*sin(u*7)+4*sel*pick;
  h.dy=-1.06*s.air+close+3.43*see-2.2*lift+3.14*spin*cos(6*u)+6.64*low+4.1*away;
  s.k=lerp(1.102+.087*arrive+.038*away,.83,stand);
  s.torso=rad(-1.31*see-.52*lift-1.31*shift+.81*point+.53*(lookR-lookL)+.71*sel*pick+2.57*yay*sin(u*7.82)-1.38*cheer);
  s.x=831;s.y=lerp(867-614*s.k,889-909*s.k,stand);
  s.dx=1.65*s.sway-10*see-9*hug-8*high-4*cheek+5*(lookR-lookL)+8*sel*pick+3*sin(u*8)*yay+6*shift-5*stand+2.5*point;
  s.dy=-2.06*s.air+4.38*see-3.67*lift-1.5*high-6.5*bell(u,6.32,.21)+4.6*low+1.97*tap-7.1*cheer-6*spring(u-13.72,15,5)-12*spring(u-.08,16,5.7);
  s.dy=lerp(s.dy,-1.6*shift-1.37*spring(u-17.42,12,3.9),stand);
  s.hand={point,stand,shift,carry,arrive,away,see,hug,lift,high,proud,cheek,puff,press,spin,low,lookR,lookL,pick,palm,sel,yay,cheer};
  return s;
 }
 // The first peek leads into an exchange with both cups. After the nap
 // she hides, watches the ring, and gently reappears a little to the right.
 function dtime(v){
  if(v<=3.83)return v;
  if(v<14)return 3.83+(v-3.83)*(.17/10.17);
  if(v<17.71)return v-10;
  if(v<18.48)return 7.71+(v-17.71)*(.15/.77);
  return 7.86+(v-18.48)*(.75);
 }
 function bundle(v,z,tap,choice){
  const u=dtime(v);
  const s=F.pose(3,u,{air:z,sketch:true}),{air,sway}=s;
  const arrive=1-step(u,0,.4),away=step(u,8.59,9),lift=beat(u,.51,1.16,1.53,2.14);
  const low=beat(u,2.01,2.565,2.66,3.48),nap=beat(u,4.08,4.74,5.97,6.6);
  const sneak=beat(u,6.03,6.84,6.98,7.61);
  const rise=beat(u,7.88,8.27,8.52,8.86);
  const form=u<2.57||u>=8.06?1:u<4.48||u>=6.92?0:2;
  let x=843+1.8*sway-8*lift+15*step(u,2.22,3.58)+19*nap+95*beat(u,5.85,6.81,7.55,8.39)-15*rise;
  let k=1.29-.11*nap+.018*sway+.04*rise+.046*arrive;
  let y=871+.44*air+2.32*tap-3*lift-14*spring(u-.02,14,5.92)-46*arrive-41*away;
  if(form===1)y+=(u<4?189*low:189*(1-step(u,8.059,8.60)))-10*rise;
  if(form===0)y+=98*low+5*step(u,4.19,4.46)+88*step(u,7.81,8.06);
  if(form===2)y+=15*(1-step(u,4.46,4.87))+7.8*spring(u-4.54);
  y+=363*sneak;
  const bend=beat(u,3.01,3.55,3.96,4.46);
  const play=beat(v,3.84,4.46,13.49,14.03),lean=beat(v,4.13,5.4,5.88,7.03);
  const bob=beat(v,6.43,7.4,7.94,8.86),bob2=beat(v,7.97,8.47,8.59,9.17);
  const gl=beat(v,9.12,9.52,9.97,10.35),gr=beat(v,9.86,10.26,10.77,11.15);
  const pick=beat(v,10.93,11.45,12.00,12.70),pride=beat(v,12.34,12.86,13.1,13.78);
  const peeking=beat(v,17.06,17.61,18.21,18.89);
  const cheek=beat(v,.03,.21,.42,.81),focus=beat(v,4.51,5.14,5.74,6.37);
  const sel=choice===2?1:-1,glance=gr-gl+sel*pick,drift=-16*lean+17*bob-7*bob2+18*glance+49*peeking;
  const touch=-3*play-8*lean-9*bob+11*bob2-8*pick+5*pride+7*peeking+3*play*sin(z*2.34);
  x+=drift;y+=touch;
  s.t=u;s.story=v;s.blink=max(tap,cheek,1-step(u,.05,.26),step(u,8.8,8.98),F.pulse(u,1.66),F.pulse(v,3.25),F.pulse(v,6.21),F.pulse(v,8.49),F.pulse(v,9.58),.92*pride,step(u,4.15,4.445)*(1-step(u,5.97,6.4)),F.pulse(u,7.83));
  s.tap=tap;
  s.ball=form;s.lift=lift;s.snow={u,x,y,k,cheek,focus,peeking,play,lean,bob,bob2,glance,pride,sel,pick,drift,touch,form,nap,lift,low,rise,sneak,away,
    tilt:rad(.44*sway-.62*tap+1.42*lift+2.91*bend*(1-play)-3.1*lean+2.85*bob-1.31*bob2+3.5*glance-1.83*pride-2.63*nap+4.8*sneak+1.8*spring(u,11,4.04)-5.26*peeking),
    look:-1.15*lift+1.4*bend*(1-play)-3.7*lean+3.09*bob-2*bob2+4.24*glance-2.11*sneak-3.94*peeking,v:max(lift,rise,arrive)};
  return s;
 }
 function liftGlass(s,kid){
  const a=kid.hand,b=kid.snow,u=kid.t;
  const lift=a?max(a.lift,a.carry):b.lift;
  if(lift<1e-8)return;
  const z=s.z;
  let dx,dy,turn;
  if(a?.carry>0){
   // Lift and set down the same tumbler, with its rim below her chin.
   dx=lift*(178+4.6*a.shift+1.36*sin(3*u));dy=lift*(-225+3.3*cos(3*u))-16*sin(PI*lift);
   turn=rad(lift*(-1.59+1.14*a.shift+.42*cos(4.1*u)));
  }else if(a){
   dx=lift*(127-119*a.high+1.67*sin(u*3.11));dy=lift*(-64-74*a.high+2.94*sin(3*u));
   turn=rad(lift*(2.5*a.high-2.45*a.hug+.42*cos(4.1*u)));
  }else{
   dx=lift*(24+1.29*sin(4*u));dy=lift*(-39+3.22*sin(4*u));turn=rad(lift*(-2.87+.62*cos(5.64*u)));
  }
  const p=s.p,g=M.ring(644+dx,739+dy,turn,-Math.asin(8.2/64)+lift*.031,1,false);
  s.p={...p,...g,h:lift,seat:0,toLip:0,gap:49,phi:0,pitch:0,sipUnits:1};
  s.fluid=[.012*lift*sin(4.21*u),.93*lift*cos(5.34*u)];
 }
 function hands(s,p,t,choice){
  const u=t-begin,z=s.z;
  if(u>=8.91&&u<13.39){
   const high=beat(u,8.98,10.05,12.15,13.25),near=beat(u,11,11.62,11.86,12.87);
   const lift=high*near;
   s.closeUp=near;
   for(const dir of [-1,1]){
    const right=dir===1,pick=choice===(right?2:1)?lift:0;
    const x=lerp(right?s.g.rim[0]:353,829+dir*(395-18*near-8*pick),high);
    const y=lerp(right?s.g.rim[1]:1120,641-38*near-75*pick+7.35*sin(3.78*z+dir),high);
    const k=1.5359375+high*.055+near*.179+.096*pick;
    const a=rad(-3.73+2.72*high*sin(2.4*z+dir)-1.97*pick+dir*near*4.71);
    const g={...s.g,...M.ring(x,y,a,-.239+.063*high,k,true),h:high};
    const fluid=[.018*high*sin(4.32*u),high*.87*cos(3.62*u)];
    if(right){s.g=g;s.nearFluid=fluid}
    else if(high>0){s.other={...s,t:-20,g,nearFluid:fluid,guestTaste:M.tastes[s.flavor===0?1:0]}}
   }
  }
  // Slide the foreground drink aside just before she peeps from the right.
  if(p.d0&&u>15.1){
   const room=beat(u,15.35,17.10,18.78,19.97);
   if(room>.00001){
    const g=s.g;
    s.g={...g,...M.ring(g.rim[0]+102*room,g.rim[1]+11*room,rad(-3.73+1.75*room),-.239,g.scale,true)};
    s.nearFluid=[.008*sin(z*3.1)*room,room*cos(4.36*z)*.34];
   }
  }
  const turn=beat(t-p.end,.31,1.45,1.84,3.11);
  if(turn>0){
   const g=s.g;
   s.g={...g,...M.ring(g.rim[0]+36*turn,g.rim[1]-67*turn,rad(-3.73+4.3*turn),-.239,g.scale+.05*turn,true)};
   s.nearFluid=[.022*sin(z*3.1)*turn,turn*cos(4.36*z)*1.1];
  }
 }
 // A separate crown path follows the body with a slight delay so the ring never
 // disappears or changes direction on a drawing change.
 function crown(s,p,t){
  const z=s.z,wiggle=sin(1.68*z-.66);
  const x0=828,y0=42.6+1.8*wiggle;
  const change=step(t,begin-.109,begin+(p.d0?.51:.39))-step(t,p.end-(p.d0?.492:.388),p.end+.087);
  const dq=p.d0?1:0;
  const U=dtime(t-begin);
  const q=s.kid?.hand,d=s.kid?.snow;
  const hide=beat(U,2.07,2.671,2.76,3.5),flat=beat(U,4.2,4.93,5.91,6.73);
  const hunt=beat(U,6.082,6.99,7.11,7.665);
  const slide=beat(U,5.89,6.87,7.69,8.36);
  const back=U<7.5?0:step(U,7.82,8.39);
  const peep=beat(U,2.025,2.60,8.15,8.62);
  const xc=829+4.32*(q?.shift||0)+2.08*sin(z*1.61)+3.2*sin(z*.72);
  const yc=232-73*(q?.stand||0)+3.5*wiggle+10.2*spring(t-begin-.1,14,4.24);
  const xd=850+.82*(d?.drift||0)+104*slide+34.6*flat-11.66*back-13*peep+2.18*cos(z*2.06);
  const yd=350+.91*(d?.touch||0)+97*peep+85*hide+253*hunt+12*flat+56*beat(U,7.86,8.09,8.12,8.52)+4.3*wiggle+11*spring(U-.18,15,4.71)+7.24*spring(U-4.6,15.43,4.54);
  const qtwist=rad(.97*cos(1.36*z)+3.17*spring(t-begin,10,3.9));
  const dtwist=rad(.93*wiggle+2.4*(d?.glance||0)-5.15*(d?.peeking||0)-4.26*hide-12.52*flat+7.37*hunt+5.44*spring(U-.18,12,4.05)+7.48*spring(U-4.74,11,3.31));
  return [lerp(x0,lerp(xc,xd,dq),change),lerp(y0,lerp(yc,yd,dq),change)+5*spring(t-p.end-.013,15,5.04),lerp(rad(.38*sin(z*1.27)),lerp(qtwist,dtwist,dq),change),lerp(1,lerp(.799-.105*(q?.stand||0),.828,dq),change)];
 }
 function score(time,opt={}){
  const p=opt.cameo?cameo[opt.route===1?1:0]:plan(opt.route),t=max(0,min(p.D,time)),z=opt.air??t;
  const a=portal(t,p),roll=t-begin,unroll=t-p.end,flavor=opt.flavor??2,choice=opt.choice??1;
  const live=opt.live||0;
  const tap=max(opt.tap||0,F.pulse(live%4.7,1.93),F.pulse(live%7.51,5.9));
  const s=M.state(a,V,{air:z,flavor,fizz:0,quiet:!!opt.quiet,blink:tap,answer:opt.answer||0});
  Object.assign(s,{now:t,base:a,flavor,choice,plan:p,form:'N',tap,live,other:null,kid:null});
  s.p.fizz=t<deal?1:(p.i+1);
  if(t>=begin&&t<p.end){
   const d=p.d0&&t>=p.d0;
   s.form=d?'D':'Q';s.fx.active=true;
   s.kid=d?bundle(t-p.d0,z,tap,choice):mini(t-p.q0,z,tap,choice);
   s.kid.form=s.form;
   const pet=unit(opt.pet||0);
   if(pet){
    if(d){
     const a=s.kid.snow;
     a.tilt+=rad(1.17*pet);a.look-=1.63*pet;
     a.y+=2.03*pet;
    }else{
     const h=s.kid.head;
     h.angle+=rad(1.69*pet);h.smile=max(h.smile,pet*.61);h.dy+=1.94*pet;
    }
   }
   liftGlass(s,s.kid);
   s.line=-1;
  }
  s.crown=crown(s,p,t);
  s.snap=step(t,begin-.235,begin)*(1-step(t,begin,begin+.24))+beat(t,p.end-.32,p.end,p.end,p.end+.263);
  s.dip=s.snap*(s.form==='N'?1:0);
  if(s.form==='N'){
   const hush=beat(t,3.54,4.06,4.37,4.58);
   s.blink=max(s.blink,s.dip,.3*hush);
   s.smile+=.19*hush;s.lookX+=.82*hush;
   s.target=s.head(830,433);s.target[1]+=s.dip*42;
   if(unroll>.1){
    const look=beat(unroll,.1,.51,1.29,1.9);
    s.lookX+=3.9*look;s.lookY+=3.08*look;
   }
   if(opt.live){s.lookX+=.65*sin(live*1.608);s.lookY+=.49*sin(live*2.284)}
  }
  hands(s,p,t,choice);
  if(opt.quiet)s.line=-1;
  s.actions=p.windows.filter(([,start,,stop])=>t>=start&&t<=stop).map(v=>v[0]);
  s.words=s.line<0?'':p.lines[s.line][0];
  s.phase=frameAt(t,p);return s;
 }
 const project=([x,y])=>[(642+.962*(x-642))/1672,(867+.962*(y-867))/941];
 return {fps:60,deal,begin,back,roll,jobs,plans,plan,score,frameAt,project,portal,flavors:M.tastes,replies:M.replies};
})();
if(typeof module!=='undefined')module.exports=AfterScore;
;
/* stage.js */
/* Winter canal | fixed camera, separate staging planes. */
function WinterTable(c,art,Path,make,L){
 'use strict';
 const {sin,cos,PI,floor,min,max}=Math;
 const {motion:M,notes:F,brush,face:makeFace,arm:makeArm,guest:makeGuest,score:{score}}=L;
 const B=brush(c,Path),{draw,line,glow,ellipse,clip,fade,rect,linear,radial,pivot}=B;
 const face=makeFace(B,M),arm=makeArm(B,M),guest=makeGuest(B,M),glass=L.glass(B,M),{rad}=M;
 const A=L.atlas(c,art,Path,make,B),tiny=L.noa(B,F,A),dango=L.dango(B,F,A);
 const W=1672,H=941,S=.962;
 const ww=c.canvas.width,hh=c.canvas.height,K=ww/W;
 const windowPanes=new Path('M298 -2H466V522H298Z M544 -2H1162V522H544Z M1223 -2H1627V522H1223Z');
 // Reusable cut cels. Every joint has an overlap behind the visible seam.
 function cell(key,x,y,w,h,mask,accent){
  const tile=make(w,h),tc=tile.getContext('2d');tc.translate(-x,-y);
  tc.save();if(mask)tc.clip(new Path(mask));tc.drawImage(art[key],0,0);tc.restore();
  if(accent)accent(brush(tc,Path));
  return ()=>c.drawImage(tile,x,y);
 }
 const halo=cell('Idle',621,0,411,96,
  'M626 48 C626 22 717 2 819 2 C942 2 1027 25 1029 54 C1030 76 949 94.6 850 94.8 Q633 95 626 48Z');
 const head=cell('Idle',604,93,506,464,
  'M621 263 C615 241 628 230 637 210 Q650 168 675 152 Q745 99 790 96 L859 95 Q920 101 963 128 C986 141 1008 192 1015 210 C1060 277 1064 297 1063 355 C1087 354 1105 379 1104 401 Q1102 446 1055 445 Q1008 443 1011 394 L1006 426 Q1002 445 984 455 Q965 470 942 469 L932 466 C922 492 916 499 897 515 Q857 539 836 546.85 Q831 548 825 546 L792 533 Q738 513 722 473 Q705 470 681 468 Q625 459 620 426 Q615 407 622 353 Q599 335 621 263Z');
 const body=cell('Idle',393,390,880,485,
 'M632 409 Q646 450 600 533 C553 609 473 707 466 786 Q444 827 437 868 L1247 868 Q1234 807 1129 651 C1089 580 1014 521 1008 395 L984 396 L744 407Z',
 B=>{
  const {draw,line,linear}=B;
  // Hidden collar and neck, revealed when she tips her chin.
  draw('M716 453 L735 465 Q740 483 772 502 L794 529 L794 535 Q761 527 737 503 L724 482Z','#8e83af');
  draw('M938 450 L908 462 L884 505 L873 524 L872 532 Q921 512 929 484Z','#8479a5');
  draw('M765 506 Q785 510 804 521 L803 543 L759 526 Q751 524 765 506Z',linear(789,518,785,542,'#c5b0cd','#b6a7ce'));
  draw('M893 504 Q883 508 864 522 L861 541 L906 521Z','#c1aac7');
  draw('M793.8 535 L791.6 509 Q832 489 877 505 L873 536 Q866 555 835 565 Q805 552 793.8 535Z',linear(837,520,836,560,'#b77893','#d499ac'));
  line('M793.6 516 L794.6 545 M874 514 L872.85 546','#4d2947',1.5);
 });
 const rest=cell('Idle',817,706,414,210,
  'M851 890 Q899 820 938 812 Q963 817 1003 825 Q1012 813 1029 810 Q1057 801 1079 782 L1141 761 Q1214 826 1203 868 C1193 884 1166 885 1102 890 Q1089 905 1047 901 L1038 897 C991 915 970 878 932 904 Q890 914 847 904Z');
 // Room and character reflections are anchored to the bar. Never move the camera.
 const bg=make(ww,hh),bgc=bg.getContext('2d');
 bgc.imageSmoothingQuality='high';bgc.drawImage(art.Cafe,0,0,ww,hh);
 let seed=627303;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const snow=Array.from({length:178},()=>[280+random()*1360,random()*552,random()*6.283,random(),random()]);
 const lights=[[1292,26],[1369,24],[1430,13],[1534,40],[1592,19],[1153,13],[557,10],[382,13]];

 function room(t,s){
  c.setTransform(1,0,0,1,0,0);c.drawImage(bg,0,0);
  c.setTransform(K,0,0,hh/H,0,0);
  c.lineCap='round';c.lineJoin='round';
  clip(windowPanes,()=>{
   // Lanterns reflected on the water are narrow strokes rather than glowing particles.
   for(const [x,size] of lights){
    for(let j=0;j<6;j++){
     const u=t*2.09+j*1.65+x,rx=x+(2+j*.48)*sin(1.36*u);
     const yy=456+j*10.6+1.82*cos(u);
     const w=size*(.091+.07*sin(u)+.042*j);
     fade(.08+.093*(.5+.5*cos(2*u)),()=>ellipse(rx,yy,w,1.35,'#ffdaae'));
    }
   }
   for(const [xx,yy,ph,k,change] of snow){
    const v=10+20*k+4*change;
    const y=(yy+v*t)%552-16;
    if(y>518||y< -4)continue;
    const x=xx-13*sin(.58*t+ph)-7*sin(.26*t+2*ph)+4*cos(y*.029+ph);
    const f=M.unit((519-y)/90)*(.26+.29*k)*(.65+.35*sin(ph+1.32*t));
    c.globalAlpha=f;
    const r=.54+k*.95;
    ellipse(x,y,r*.92,r*1.18,'#dfeaff');
    if(k>.86){c.globalAlpha=f*.17;ellipse(x,y,2*r,2*r,'#c6daff')}
   }c.globalAlpha=1;
  });
  fade(.65+.11*cos(.81*t)+.18*sin(1.41*t),()=>{
   glow(286,154,158,146,'#ffd59f22');
   for(const [x,y] of [[64,485],[80,540],[1535,360],[1292,384]])glow(x,y,25,25,'#ffd78f3d');
  });
  // Contact darkness and warm bounce from the gloved hand on the tabletop.
  c.translate(642,867);c.scale(S,S);c.translate(-642,-867);
  clip('M270 867H1340V966H270Z',()=>{
   glow(841,870,442,62,'#501e356e');
   for(const [x,r,col] of [[503,78,'#ffdec233'],[736,65,'#dad4fa29'],[953,126,'#d62a594a'],[1102,94,'#ffcabb39'],[1194,47,'#ffddd331']])glow(x,907,r,98,col);
   if(s.fx.active)return;
   glow(1038,888,206,27,'#381428af');glow(935,900,138,14,'#32102ba1');
   glow(1015,901,102,8,'#53182f8d');
   glow(877,907,49,5,'#30112480');
   const [x,y]=s.p.el;fade(1-.87*s.p.seat,()=>{glow(x+16,878,96,16,'#33102d99');glow(x,879,49,7,'#2c0a248c')});
  });
 }
 function normal(s){
  const {z,air,tilt,tx,ty,dip:d}=s;
  const drawBody=()=>{
   c.save();pivot(830,867,s.sway,0,-.76*air);
   c.translate(830,865);c.scale(1-.036*d,1-.048*d);c.translate(-830,-865);
   body();
   c.save();pivot(834,537,tilt+rad(.62*d),tx-1.8*d,ty+18*d);
   c.translate(834,533);c.scale(1-.047*d,1-.047*d);c.translate(-834,-533);
   head();face(s);c.restore();c.restore();
  };
  clip('M320 0H1360V868H320Z',drawBody);
  c.save();pivot(1100,840,s.wrist||0,s.reach||0,0);rest();c.restore();arm(s);
 }
 function ring(s){
  const [x,y,a,k]=s.crown;
  clip('M0 -36H1700V867H0Z',()=>{
   A.at(x,y,a,()=>{
    c.translate(-827,-47);
    halo();
    const b=3.14+.24*sin(.76*s.z);
    glow(826+194*cos(b),49+35*sin(b),37,14,'#43e2ff30');
   },k);
  });
 }
 function little(s){
  let fg;
  const q=s.kid;q.glass=s.p;
  const stand=q.hand?.stand||0;
  const cut=867+38*M.step(stand,.878,1);
  if(stand>.81)fade(M.step(stand,.81,1),()=>{
   glow(838,886,104,18,'#2b1329d3');glow(826,887,65,6,'#25102789');
  });
  clip('M330 0H1390V'+cut+'H330Z',()=>{
   fg=(s.form==='D'?dango:tiny)(q);
  });
  s.target=q.target;
  clip('M250 867H1460V941H250Z',()=>{
   fade(1-.9*stand,()=>glow(822,866,s.form==='Q'?285:242,37,'#471429af'));
   for(const j of q.hands)fade(M.step(j.glove[1],647,841),()=>glow(j.glove[0],872,55,16,'#31112676'));
  });
  const {p}=s;
  glass.shadow(s);
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.scale,p.scale);
  glass.crystal(p,s.taste,s.fluid,s.z);c.restore();
  if(fg)fg();
 }
 function smallPop(x,y,r,a,warm=false){
  if(r<.28||a<=.01)return;
  fade(a,()=>{
   const tone=warm?'#ffb3c7':'#b7edff';
   ellipse(x,y,r,r,radial(x-.23*r,y-.26*r,r*1.47,'#fffcf414','#fffff136',tone+'b3'),warm?'#ffdee5c7':'#d7f5ffe8',max(.65,.049*r));
   ellipse(x-.34*r,y-.44*r,r*.235,r*.126,'#fffbeddb',null,0,-.63);
   ellipse(x+.34*r,y+.58*r,r*.121,r*.066,'#fff2e8af',null,0,-.39);
  });
 }
 function star(x,y,r,a,rot=0,color='#fff4b7'){
  if(a<.014||r<.44)return;
  fade(a,()=>A.at(x,y,rot,()=>{
   draw('M0 -1Q.08 -.103 .72 0 Q.06 .062 0 1Q-.065 .071 -.72 0Q-.082 -.09 0 -1Z',color);
  },r));
 }
 function moments(s,near){
  const {now:t,z,plan:p}=s;
  const direct=!p.q0,finish=p.end;
  const swaps=[[12.5,0],[finish,2]];
  for(const [at,type] of swaps){
   const u=t-at;
   if(u<-.75||u>1.18)continue;
   const f=type===1?.81:1,going=type!==2;
   const y0=type===1||type===2&&p.d0||direct?603:481;
   const flash=M.bell(u,0,.086);
   if(!near){
    fade(.73*M.bell(u,0,.24),()=>{
     glow(828,y0,537*f,530*f,'#ffdb9cbd');glow(830,y0-208,384,314,'#ff96b280');
    });
   }else{
    // The brightest seven frames sit over the drawing change. A moving rim
    // of sparkling foam catches the light while the halo keeps travelling.
    if(Math.abs(u)<.28){
     const burn=M.bell(u,0,.076),y=type===1?557:497;
     const puff=1-.12*M.step(u,-.118,.19);
     fade(.84*burn,()=>{
      c.save();c.translate(829,y+93*Math.tanh(u*8)*(going?1:-1));
      c.scale((type===1?312:401)*puff,(type===1?357:471)*puff);
      ellipse(0,0,1.17,1.17,radial(0,0,1.17,'#fff9ef',[.49,'#fff5eaff'],[.715,'#ffe7dcd9'],[.85,'#ffcbdb63'],'#ffdce500'));
      c.restore();
     });
     for(let j=0;j<7;j++){
      const v=M.step(u,-.21,.28),a=j*2.4+.58*v;
      const dx=(156+142*v)*cos(a)*f,dy=243*sin(a)*f;
      const size=(14+j%4*3.6)*(1+v);
      smallPop(833+dx,y+dy+94-167*v,size,.81*M.bell(u,.03,.131),j%2);
     }
    }
    fade(.43*flash,()=>{
     glow(837,y0,584*f,557*f,'#fff8dff0');
     glow(841,y0-117,328*f,432*f,'#fff7f4d1');
    });
   }
   const n=near?17:21;
   for(let j=0;j<n;j++){
    const a=(j*.6180339+(near?0:.31))*PI*2;
    const h=(j%4)*.08;
    const v=M.step(u,-.345-.09*h,.62+h);
    const r=f*((near?181:294)+184*v+27*cos(2.395*j));
    const x=828+cos(a+.23*v)*r,y=y0+sin(a+.23*v)*r*(near?.84:1.08)-113*v+(going?24:-28);
    const fadeIn=M.step(u,-.31-h*.53,-.022),out=1-M.step(u,.103+h,.65+h);
    const life=fadeIn*out;
    const size=(4+j%5*3.4+6*sin(j*1.72)**2)*f*(.53+.47*(1-v));
    if(j%3===0)star(x,y,size*1.42,life,.41*sin(a+2*u),j%2?'#fff4b7':'#ffffff');
    else smallPop(x,y,size*1.14,life*.93,j%2);
   }
  }
  if(!near)return;
  const hot=M.beat(t,10.45,12.05,finish+.44,finish+1.85);
  const [cx,cy]=s.p.rim;
  for(let j=0;j<8;j++){
   const q=(.269*j+.47*z)%1;
   const x=cx+(j%2?1:-1)*(21+9.57*sin(1.71*j)+q*58);
   const y=cy-27-q*(138+64*hot);
   smallPop(x+6*sin(q*7+j),y,2.1+(j%5)*1.81,(.21+.48*hot)*sin(q*PI)**2,true);
  }
  if(s.form==='D'){
   const a=s.kid.snow,v=s.kid.story;
   const [x,y]=s.target;
   const flight=M.beat(v,3.87,4.58,7.81,8.35);
   if(flight>.006){
    const u=M.step(v,5.26,7.32),px=x-164+314*u;
    const py=y-65-65*sin(PI*u)+4.5*sin(z*5.4);
    smallPop(px,py,14*flight,.85*flight,true);
    smallPop(px+14,py+22,6.2*flight,.61*flight);
    star(px-14,py-12,7.2,a.lean);
   }
   if(a.pick>.04){
    const g=a.sel===1?s.g:s.other?.g;
    if(g)for(const i of [-1,0,1])star(g.rim[0]+i*44,g.rim[1]-51-14*(i===0),(i===0?14:8)*a.pick,a.pick,.36*i);
   }
   if(a.pride>.04){
    star(x+161,y-91,12,a.pride,.28);
    star(x-181,y-76,8,a.pride,.18);
   }
  }
  if(s.form==='Q'){
   const a=s.kid.hand,q=s.kid,joy=max(a.high,a.cheer,a.yay);
   const [x,y]=q.target;
   if(a.point>.04)star(x+163,y-18,11,a.point,.16);
   for(let j=0;j<4;j++){
    const g=sin(z*5.34+3.461*j);
    star(x+(j%2?1:-1)*(218+12*g),y-55+38*j+g*6,(10.61+3.7*g)*joy,joy,.11*g);
   }
   if(a.spin>.04){
    for(let j=0;j<3;j++)star(x+166*cos(z*4+j*2.1),y-168+22*sin(z*4+j*2.1),14.8,a.spin,z*3+j,'#fff1aa');
   }
   if(a.palm>.04){
    const g=a.sel===1?s.g:s.other?.g;
    if(g){
     for(const i of [-1,0,1])star(g.rim[0]+i*47,g.rim[1]-61-11*cos(z*6+i)-14*(i===0),(i===0?14:8)*a.palm,a.palm,.32*i);
    }
   }
   if(a.puff>.04)smallPop(x-185,y+31-74*M.step(q.t,5.89,7.32),14,a.puff*.89,true);
  }
  if(s.tap>0){const [x,y]=s.target;star(x+164,y-114,14,s.tap)}
 }
 // A transient illustration only. No chat data is written to the notebook.
 function notebook(w,z,sweet){
  const show=M.step(w,0,.36)*(1-M.step(w,1.86,2.38));
  if(!show)return;
  c.save();c.scale(ww/W,hh/H);c.globalAlpha=show;
  c.translate(1162,404+12*(1-show)+2.2*sin(z*2.2));c.rotate(.085);c.scale(.95+show*.05,.95+show*.05);
  c.shadowColor='#2c123d55';c.shadowBlur=13;c.shadowOffsetY=6;
  c.fillStyle='#fff6e7';c.beginPath();c.roundRect(-51,-65,106,130,9);c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;c.fillStyle='#bce6f9';c.fillRect(-54,-54,112,13);
  c.lineCap='round';
  function line(x,y,u,v,color,sz=3){c.lineWidth=sz;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  for(let j=0;j<4;j++)line(-30+j*21,-72,-30+j*21,-60,'#6a557a',5);
  for(let j=0;j<3;j++){
   const yy=j*19-24,progress=M.step(w,.13+j*.34,.45+j*.34);
   line(-33,yy+4,37,yy+4,'#c5cde1',1.8);
   if(progress>0)line(-30,yy,-30+(j===2?37:63)*progress,yy,'#897496',3);
  }
  const v=M.step(w,1.36,1.74);if(sweet&&v){c.translate(4,39);c.scale(v,v);c.fillStyle='#c84765';c.fill(new Path('M0 12 C-24 -3 -10 -17 0 -7 C10 -17 24 -3 0 12'))}
  c.restore();
 }
 let priorForm,fadeAt,previousFrame;
 function drawFrame(t,options={}){
  const s=score(t,options);
  // Blend just the old painting for a few frames. Dialogue and audio stay live.
  if(!options.blend)previousFrame=null;
  else if(priorForm&&s.form!==priorForm){
   previousFrame=make(ww,hh);
   previousFrame.getContext('2d').drawImage(c.canvas,0,0);
   fadeAt=s.z;
  }
  priorForm=options.blend?s.form:null;
  // Acting cues are small additive adjustments to the seated rig. They are
  // disabled during contact, so the player's glass and hers stay constrained.
  if(options.performance&&s.form==='N'){
   const v=options.performance;
   s.lookX+=v.x;s.lookY+=v.y;s.tx+=v.dx;s.ty+=v.dy;s.tilt+=rad(v.tilt);
   s.blink=Math.max(s.blink,v.blink);s.smile=M.unit(s.smile+v.grin);
   s.blush=M.unit(s.blush+v.blush);s.crown[0]+=v.dx*.67;s.crown[1]+=v.dy*.26;
   s.crown[2]+=rad(v.tilt*.4);s.lips=v.lips;
   s.wink=v.wink;s.curve=v.curve;s.surprise=v.surprise;s.wrist=v.wrist;s.reach=v.reach;
   if(v.lift){
    const h=v.lift;
    s.p={...s.p,...M.ring(644+9*h,739-29*h,rad(-1.6*h),-Math.asin(8.2/64)+.016*h,1,false),h};
    s.fluid=[.009*h*sin(4*s.z),.56*h*cos(5*s.z)];
   }
  }
  if(options.performance&&s.kid){
   const v=options.performance,k=s.kid;
   k.dialogue=true;
   s.lips=k.lips=v.lips;
   k.blink=Math.max(s.tap,v.blink);
   if(s.form==='Q'){
    k.head.smile=M.unit(.32+1.45*v.grin);
    k.head.look+=v.x*.9;k.head.angle+=rad(v.tilt*.74);
    k.head.dy+=v.dy*.75;k.head.dx+=v.dx*.7;
    k.head.sad=M.unit(-v.grin*2.7);k.head.wink=v.wink||0;
   }else{
    k.snow.tilt+=rad(v.tilt*.83);
    k.snow.look+=v.x*.79;
    k.snow.y+=v.dy*.72;
    k.snow.x+=v.dx*.7;
    k.snow.cheek=M.unit(v.blush*.65+v.grin*.7);
   }
  }

  room(s.z,s);moments(s,false);
  if(s.form==='N')normal(s);else little(s);
  ring(s);
  moments(s,true);
  if(s.other){
   c.save();c.translate(2*s.other.g.x,0);c.scale(-1,1);
   guest(s.other);c.restore();
  }
  guest(s);
  c.setTransform(1,0,0,1,0,0);
  if(options.performance?.note!=null)notebook(options.performance.note,s.z,s.form==='Q');
  if(previousFrame){
   const k=M.step(s.z-fadeAt,0,.21);
   if(k===1)previousFrame=null;
   else{c.save();c.globalAlpha=1-k;c.drawImage(previousFrame,0,0);c.restore()}
  }
  return s;
 }
 return drawFrame;
}
if(typeof module!=='undefined')module.exports=WinterTable;
;
/* sound.js */
/* Noa / A winter table. PCM adapter and synchronized effects for each path.
   The five lines, clink and glass are from this project's SnowFizz take.
   No background music. Playback speed and seeking are managed by transport. */
function AfterAudio(M,bytes){
 'use strict';
 const hz=24000,si=x=>Math.round(x*hz);
 const {sin,cos,PI,max,min,exp,round}=Math;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length!==2073644||view.getUint16(22,true)!==2||view.getUint32(24,true)!==hz||view.getUint16(34,true)!==16)
  throw Error('Expected SnowFizz stereo 24 kHz PCM16');
 const src=new Int16Array(bytes.buffer,bytes.byteOffset+44,(bytes.length-44)/2);
 const step=(t,a,b)=>{const u=max(0,min(1,(t-a)/(b-a)));return u*u*u*(10+u*(6*u-15))};
 function wav(frames){
  const arr=new Uint8Array(frames*4+44);arr.set(bytes.subarray(0,44));
  const v=new DataView(arr.buffer);v.setUint32(4,arr.length-8,true);v.setUint32(40,arr.length-44,true);
  return arr;
 }
 const tone=v=>max(-32766,min(32766,round(v)));
 function mix(id){
  const p=M.plan(id),out=wav(si(p.D)),data=new Int16Array(out.buffer,44);
  // Retain every dialogue sample and the decay of both glasses on the wood.
  const a=si(12.193),b=si(14.772+p.delta),shift=si(p.delta),fade=si(.045);
  data.set(src.subarray(0,2*a));
  data.set(src.subarray(2*(b-shift)),2*b);
  for(let i=a;i<b;i++){
   const x=(i-a)%si(.306),y=(i-a+3881)%si(.319),z=(i-a+638)%si(.421);
   const envA=.77*sin(PI*x/si(.306))**2,envB=.54*sin(PI*y/si(.319))**2,envC=.49*sin(PI*z/si(.421))**2;
   const lead=1-step(i,a,a+fade),tail=step(i,b-fade,b);
   for(let ch=0;ch<2;ch++){
    const r=j=>src[j*2+ch],room=envA*r(si(11.1)+x)+envB*r(si(8.65)+y)+envC*r(si(10.886)+z);
    data[2*i+ch]=tone((lead?r(i)*lead:0)+(tail?r(i-shift)*tail:0)+room*(1-lead-tail));
   }
  }
  function layer(i,ch,value){const k=i*2+ch;data[k]=tone(data[k]+value)}
  function sample(start,duration,at,amp,pan=0,speed=1){
   const t0=si(at),n=si(duration/speed);
   for(let i=0;i<n;i++){
    const a=si(start)+i*speed,u=Math.floor(a),b=a-u;
    const e=amp*step(i,0,118)*(1-step(i,n-280,n));
    for(let j=0;j<2;j++){
     const x=src[u*2+j]*(1-b)+src[u*2+2+j]*b;
     layer(t0+i,j,x*e*(1+(j?pan:-pan)));
    }
   }
  }

  function ice(t,amp=.48,p=0,sp=1){sample(5.804,.187,t,amp,p,sp)}
  function pop(t,p=0,k=1,gain=1){
   const n=si(.122),at=si(t);
   for(let i=0;i<n;i++){
    const s=i/hz,q=s*k;
    const envelope=(1-exp(-980*s))*exp(-66*q)*(1-step(s,.071,.121));
    const pressure=sin(2*PI*(446*q+2924*q*q))+.155*sin(2*PI*(971*q+5682*q*q));
    for(let j=0;j<2;j++)layer(i+at,j,pressure*envelope*1950*gain*(1+(j?p:-p)));
   }
  }
  function cloth(t,gain,soft=.11){
   let seed=131+si(t),lo=0,high=0;
   const n=si(soft),k0=si(t);
   for(let i=0;i<n;i++){
    const rnd=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5);
    lo+=.109*(rnd-lo);high+=.025*(lo-high);
    const a=gain*2900*(lo-high)*sin(PI*i/n)**2;
    layer(k0+i,0,a);layer(k0+i,1,.93*a);
   }
  }

  function effervesce(sec,amp=1,reverse=false){
   cloth(sec-.175,.48*amp,.35);
   ice(sec-.025,.32*amp,-.04,reverse?.94:1.14);
   pop(sec-.012,-.055,reverse?.86:.98,1.06*amp);
   pop(sec+.1,.16,reverse?1.02:1.64,.40*amp);
   pop(sec+.047,-.22,reverse?1.53:.76,.26*amp);
  }
  effervesce(M.begin,.92);
  if(p.q0){
   const q=p.q0;
   cloth(q+1.25,.23,.4);ice(q+1.842,.32,-.18,.96);
   ice(q+3.54,.24,-.15,1.08);pop(q+4.04,-.26,1.61,.39);
   cloth(q+5.72,.26,.295);
   sample(12.054,.138,q+6.098,.52,-.18,1.12);
   pop(q+6.41,.035,1.17,.71);
   pop(q+7.593,.14,.76,.34);pop(q+7.84,-.18,1.11,.24);
   ice(q+9.16,.23,.35,1.12);ice(q+9.473,.26,-.35,.96);
   ice(q+11.21,.31,.02,1.05);
   pop(q+11.532,-.02,1.31,.41);
   cloth(q+12.34,.28,.23);cloth(q+13.33,.32,.28);
   pop(q+13.65,.09,1.72,.47);
   cloth(q+14.54,.21,.26);pop(q+15.12,.04,1.28,.19);
   ice(q+16.174,.20,-.19,1.06);cloth(q+16.63,.18,.34);
   ice(q+17.48,.15,-.03,1.07);sample(12.051,.132,q+19.824,.28,-.17,1.09);
  }
  if(p.d0){
   const d=p.d0;
   ice(d+.589,.29,-.17,1.23);
   pop(d+1.1,-.21,1.41,.49);
   sample(12.055,.126,d+2.11,.37,-.13,1.2);
   cloth(d+2.105,.38,.337);pop(d+2.538,.038,.72,.31);
   cloth(d+2.92,.22,.42);pop(d+3.368,.04,1.4,.25);
   pop(d+4.89,-.21,.9,.29);pop(d+7.98,.225,1.36,.33);
   ice(d+9.16,.23,.35,1.12);ice(d+9.473,.26,-.35,.96);
   ice(d+11.21,.31,.02,1.05);pop(d+11.532,-.02,1.31,.41);
   pop(d+12.72,.04,1.57,.27);cloth(d+14.21,.43,.36);
   pop(d+14.48,.08,.67,.32);
   sample(5.84,.121,d+14.937,.15,.29,1.56);
   cloth(d+16.16,.36,.47);cloth(d+17.16,.28,.38);
   pop(d+17.47,.25,1.24,.35);cloth(d+18.61,.27,.27);
   pop(d+19.036,-.1,.94,.32);
  }
  effervesce(p.end,.8,true);
  return out;
 }
 return {hz,mix};
}
if(typeof module!=='undefined')module.exports=AfterAudio;
;
/* transport.js */
/* Voice and scene clocks. Hold on the separate ambient clock at each choice. */
function WinterTransport(element,notice,M,encoded){
 'use strict';
 let ctx=null,gain=null,source=null,off=0,goal=0,rate=1,anchor=0,token=0;
 let engine='idle',muted=false,last=0,watchdog=0,mediaActive=false,mediaBlocked=false,previousNotice=-20;
 const clock=()=>performance.now()/1000;
 const track=encoded?AfterAudio(M,encoded):null;
 if(!track)muted=true;
 const cache=new Map();
 function setup(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return false;
  if(!ctx){
   ctx=new Audio({latencyHint:'interactive'});
   gain=ctx.createGain();gain.gain.value=muted?0:1;gain.connect(ctx.destination);
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return true;
 }
 function stop(){
  ++token;engine='idle';
  if(source){try{source.stop();source.disconnect()}catch{}source=null}
  element.onloadedmetadata=null;element.pause();
  if(mediaActive){element.removeAttribute('src');element.load();mediaActive=false}
 }
 function silent(t){
  stop();off=t;anchor=clock();engine='silent';
  if(!muted&&clock()-previousNotice>18){notice('暂时无法出声，已开启字幕。',2750);previousNotice=clock()}
 }
 // PCM is identical through the sip, including the two chimes at the change.
 // Only schedule different material after the glass has landed. Warm the
 // second buffer during the common opening without deciding the result.
 function pcmBuffer(id){
  if(cache.has(id))return cache.get(id);
  const wav=track.mix(id),pcm=new Int16Array(wav.buffer,wav.byteOffset+44);
  const b=ctx.createBuffer(2,pcm.length/2,track.hz);
  for(let j=0;j<2;j++){
   const dst=b.getChannelData(j);
   for(let i=0;i<dst.length;i++)dst[i]=pcm[2*i+j]/32768;
  }
  cache.set(id,b);
  return b;
 }
 let channel=0;
 function branch(id){
  if(channel===id||engine==='silent'||engine==='muted'||engine==='idle')return;
  if(engine==='web'){
   try{
    const future=ctx.createBufferSource();future.buffer=pcmBuffer(id);
    const at=ctx.currentTime+.021,offset=off+Math.max(0,at-anchor)*rate;
    if(offset>=goal)return;
    future.playbackRate.value=rate;future.connect(gain);
    future.start(at,offset,goal-offset);
    const old=source;
    old.onended=()=>{try{old.disconnect()}catch{}};
    old.stop(at);source=future;channel=id;return;
   }catch{}
  }
  const pos=time();go(id,pos,goal,rate);
 }
 function go(id,start,end,speed){
  channel=id;
  stop();off=start;goal=end;rate=speed;last=start;
  if(start>=end)return;
  // Some desktop audio devices throttle the rendering clock after prolonged
  // silence. No audio device is needed while the player is intentionally muted.
  if(muted){engine='muted';anchor=clock();return}
  let bytes;
  const audio=()=>bytes||(bytes=track.mix(id));
  watchdog=clock();
  try{
   if(setup()){
    const buffer=pcmBuffer(id);
    if(start<M.deal&&!cache.has(1))setTimeout(()=>{if(ctx&&engine==='web'&&!cache.has(1))try{pcmBuffer(1)}catch{}},370);
    source=ctx.createBufferSource();source.buffer=buffer;source.playbackRate.value=rate;
    source.connect(gain);anchor=ctx.currentTime+.012;
    source.start(anchor,start,end-start);engine='web';return;
   }
  }catch(e){if(source){try{source.disconnect()}catch{}source=null}}
  const current=token;
  if(mediaBlocked){silent(start);return}
  function blocked(){if(token!==current)return;mediaBlocked=true;silent(last)}
  try{
   const wav=audio();let encoded='';
   if(wav.toBase64)encoded=wav.toBase64();
   else{
    let raw='';for(let i=0;i<wav.length;i+=16384)raw+=String.fromCharCode(...wav.subarray(i,i+16384));
    encoded=btoa(raw);
   }
   mediaActive=true;
   element.muted=muted;
   element.onloadedmetadata=()=>{
    if(token!==current)return;
    element.playbackRate=rate;
    if(start>0&&Math.abs(element.currentTime-start)>.15)element.currentTime=start;
   };
   element.src='data:audio/wav;base64,'+encoded;element.playbackRate=rate;element.preservesPitch=false;watchdog=clock();
   try{element.currentTime=start}catch{}engine='media';
   const pending=element.play();
   if(pending)pending.catch(blocked);
  }catch(e){blocked()}
 }
 function time(){
  if(engine==='idle')return off;
  if(engine==='silent'||engine==='muted')return Math.min(goal,off+(clock()-anchor)*rate);
  const v=engine==='web'?off+Math.max(0,ctx.currentTime-anchor)*rate:element.ended?goal:element.currentTime;
  if(Number.isFinite(v)&&v>last+.0001&&v>=off-.08){
   last=v;watchdog=clock();
  }else if(clock()-watchdog>1.55){if(engine==='media')mediaBlocked=true;silent(last)}
  return Math.min(goal,Math.max(last,off));
 }
 function mute(yes){
  muted=!!yes||!track;element.muted=muted;if(!muted)mediaBlocked=false;
  if(gain)gain.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.006);
 }
 return {go,branch,time,mute,stop,get channel(){return channel},get muted(){return muted},get engine(){return engine}};
}
