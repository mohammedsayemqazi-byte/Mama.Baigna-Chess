/* Looks of the duel arena: textures, sky, lighting, scenery, guns, smoke and sparks.
   Everything is drawn in code, so there are no image files to load. Used by duel.js. */
(function(){
if(!window.THREE)return;
const T=THREE,cache={};
const rand=(a,b)=>a+Math.random()*(b-a);
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/* tiling cloud noise, 0..1, as an array n*n */
function noise(n,cell,oct=4){const out=new Float32Array(n*n);let amp=1,sum=0;
 for(let o=0;o<oct;o++){const m=Math.max(2,Math.round(n/cell)<<o),g=new Float32Array(m*m).map(()=>Math.random());
  for(let y=0;y<n;y++){const fy=y/n*m,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),a=y0%m*m,b=(y0+1)%m*m;
   for(let x=0;x<n;x++){const fx=x/n*m,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),i=x0%m,j=(x0+1)%m;
    out[y*n+x]+=amp*((g[a+i]*(1-sx)+g[a+j]*sx)*(1-sy)+(g[b+i]*(1-sx)+g[b+j]*sx)*sy)}}
  sum+=amp;amp*=.5}
 for(let i=0;i<out.length;i++)out[i]/=sum;return out}
/* multiply noise into a canvas */
function grime(c,g,cell,amt,oct=4){const n=c.width,h=c.height,N=noise(n,cell,oct),d=g.getImageData(0,0,n,h),p=d.data;
 for(let y=0;y<h;y++)for(let x=0;x<n;x++){const k=1+(N[(y%n)*n+x]-.5)*amt,i=(y*n+x)*4;p[i]*=k;p[i+1]*=k;p[i+2]*=k}g.putImageData(d,0,0)}
function tex(c,color=true){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(color)t.encoding=T.sRGBEncoding;return t}
/* a colour picture and a height picture drawn together */
function surf(name,draw,bump,rough,metal){if(cache[name])return cache[name];const[c,g]=cv(512),[h,b]=cv(512);draw(g,b,c,h);
 return cache[name]={map:tex(c),bumpMap:tex(h,false),bumpScale:bump,roughness:rough,metalness:metal}}
const SURF={
 concrete:()=>surf('concrete',(g,b,c,h)=>{g.fillStyle='#8b8880';g.fillRect(0,0,512,512);b.fillStyle='#999';b.fillRect(0,0,512,512);
   for(let i=0;i<1400;i++){const x=rand(0,512),y=rand(0,512),r=rand(.4,1.6);g.fillStyle=Math.random()<.5?'#5d5b5555':'#b5b2a955';g.fillRect(x,y,r,r);b.fillStyle='#6668';b.fillRect(x,y,r,r)}
   for(let k=0;k<5;k++){let x=rand(0,512),y=rand(0,512),a=rand(0,6);g.strokeStyle='#3d3b3799';b.strokeStyle='#333';g.lineWidth=1.1;b.lineWidth=1.6;g.beginPath();b.beginPath();g.moveTo(x,y);b.moveTo(x,y);
    for(let i=0;i<22;i++){a+=rand(-.6,.6);x+=Math.cos(a)*9;y+=Math.sin(a)*9;g.lineTo(x,y);b.lineTo(x,y)}g.stroke();b.stroke()}
   g.strokeStyle='#55534d';b.strokeStyle='#222';g.lineWidth=b.lineWidth=5;g.strokeRect(0,0,512,512);b.strokeRect(0,0,512,512);grime(c,g,150,.55);grime(h,b,30,.25)},.018,.93,0),
 brick:()=>surf('brick',(g,b,c,h)=>{g.fillStyle='#8f877b';g.fillRect(0,0,512,512);b.fillStyle='#444';b.fillRect(0,0,512,512);const H=32,W=85.33;
   for(let r=0;r<16;r++)for(let i=-1;i<7;i++){const x=i*W+(r%2?W/2:0),y=r*H,l=rand(24,40),hu=rand(8,17);g.fillStyle=`hsl(${hu} ${rand(28,42)}% ${l}%)`;g.fillRect(x+2,y+2,W-4,H-4);b.fillStyle=`hsl(0 0% ${rand(68,88)}%)`;b.fillRect(x+3,y+3,W-6,H-6)}
   grime(c,g,120,.5);grime(h,b,14,.3)},.03,.92,0),
 crate:()=>surf('crate',(g,b,c,h)=>{b.fillStyle='#888';b.fillRect(0,0,512,512);
   const plank=(x,y,w,hh,vert,lift)=>{g.save();g.beginPath();g.rect(x,y,w,hh);g.clip();g.fillStyle=`hsl(${rand(28,34)} ${rand(34,44)}% ${rand(34,43)}%)`;g.fillRect(x,y,w,hh);
    const L=vert?w:hh;for(let k=0;k<L/2.4;k++){const o=rand(0,L);g.strokeStyle=Math.random()<.6?'#3b230e30':'#d9ad6b22';g.lineWidth=rand(.5,1.8);g.beginPath();
     if(vert){g.moveTo(x+o,y);g.bezierCurveTo(x+o+rand(-5,5),y+hh/3,x+o+rand(-5,5),y+hh*.66,x+o,y+hh)}else{g.moveTo(x,y+o);g.bezierCurveTo(x+w/3,y+o+rand(-5,5),x+w*.66,y+o+rand(-5,5),x+w,y+o)}g.stroke()}
    g.restore();g.strokeStyle='#1d1005';g.lineWidth=3;g.strokeRect(x,y,w,hh);b.fillStyle=lift;b.fillRect(x+2,y+2,w-4,hh-4);b.strokeStyle='#111';b.lineWidth=4;b.strokeRect(x,y,w,hh)};
   for(let i=0;i<6;i++)plank(i*85.33,0,85.33,512,true,'#777');
   plank(0,0,512,66,false,'#ddd');plank(0,446,512,66,false,'#ddd');plank(0,66,66,380,true,'#ddd');plank(446,66,66,380,true,'#ddd');
   for(const[x,y]of[[33,33],[479,33],[33,479],[479,479],[256,33],[256,479],[33,256],[479,256]]){g.fillStyle='#2b2b2b';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.fillStyle='#9a9a9a';g.beginPath();g.arc(x-1.5,y-1.5,2.5,0,7);g.fill()}
   grime(c,g,170,.5)},.022,.82,0),
 steel:col=>surf('steel'+col,(g,b,c,h)=>{g.fillStyle=col;g.fillRect(0,0,512,512);
   for(let i=0;i<8;i++){const x=i*64,a=g.createLinearGradient(x,0,x+64,0);[[0,'#0005'],[.18,'#fff2'],[.45,'#fff1'],[.62,'#0004'],[.8,'#0003'],[1,'#0005']].forEach(([o,k])=>a.addColorStop(o,k));g.fillStyle=a;g.fillRect(x,0,64,512);
    const d=b.createLinearGradient(x,0,x+64,0);[[0,'#222'],[.18,'#eee'],[.5,'#eee'],[.68,'#222'],[1,'#222']].forEach(([o,k])=>d.addColorStop(o,k));b.fillStyle=d;b.fillRect(x,0,64,512)}
   for(let i=0;i<26;i++){const x=rand(0,512),y=rand(0,512),r=rand(4,20),a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'#5a2a10d0');a.addColorStop(.6,'#7a3b1870');a.addColorStop(1,'#7a3b1800');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);
    const s=g.createLinearGradient(0,y,0,y+r*5);s.addColorStop(0,'#6b331660');s.addColorStop(1,'#6b331600');g.fillStyle=s;g.fillRect(x-r*.25,y,r*.5,r*5)}
   for(let i=0;i<30;i++){g.strokeStyle='#d8d8d855';g.lineWidth=1;const x=rand(0,512),y=rand(0,512);g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-40,40),y+rand(-8,8));g.stroke()}
   grime(c,g,140,.45)},.05,.55,.35),
 marble:(dark)=>surf('marble'+dark,(g,b,c,h)=>{const n=512,A=noise(n,170,5),B=noise(n,60,4),d=g.createImageData(n,n);
   for(let i=0;i<n*n;i++){const x=i%n,y=i/n|0,v=Math.pow(1-Math.abs(Math.sin((x+y)/n*Math.PI*2+A[i]*11)),dark?9:5),m=B[i];
    const lo=dark?[20,19,23]:[232,225,212],hi=dark?[176,150,96]:[128,120,112],k=v*(dark?.75:.6);
    for(let q=0;q<3;q++)d.data[i*4+q]=(lo[q]*(1-k)+hi[q]*k)*(.88+m*.24);d.data[i*4+3]=255}
   g.putImageData(d,0,0);b.fillStyle='#888';b.fillRect(0,0,512,512)},0,.22,0)};
/* boxes whose texture keeps its real size on every face */
function boxGeo(w,h,d,s,whole){const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv,dim=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
 for(let f=0;f<6;f++){let[a,b]=dim[f];a/=s;b/=s;if(whole){a=Math.max(1,Math.round(a));b=Math.max(1,Math.round(b))}for(let k=0;k<4;k++){const i=f*4+k;u.setXY(i,u.getX(i)*a,u.getY(i)*b)}}return g}
function softSpot(name,stops){if(cache[name])return cache[name];const[c,g]=cv(128),a=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(([o,k])=>a.addColorStop(o,k));g.fillStyle=a;g.fillRect(0,0,128,128);return cache[name]=tex(c)}
const SPOT={shade:()=>softSpot('shade',[[0,'#000c'],[.55,'#0008'],[1,'#0000']]),
 fire:()=>softSpot('fire',[[0,'#fffbe0ff'],[.25,'#ffd257e0'],[.6,'#ff6a1470'],[1,'#ff300000']]),
 hole:()=>softSpot('hole',[[0,'#0b0b0bff'],[.28,'#111f'],[.4,'#a9a49a99'],[.7,'#8a867d44'],[1,'#8a867d00']]),
 smoke:()=>{if(cache.smoke)return cache.smoke;const[c,g]=cv(128),N=noise(128,40,4),d=g.createImageData(128,128);
  for(let i=0;i<16384;i++){const x=i%128-64,y=(i>>7)-64,r=Math.hypot(x,y)/64,a=Math.max(0,1-r)*Math.max(0,N[i]*2.2-.55);d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=255;d.data[i*4+3]=Math.min(255,a*300)}g.putImageData(d,0,0);return cache.smoke=tex(c)}};

/* sky: hazy late-afternoon sun with clouds; also lights every shiny surface */
const SUN=new T.Vector3(-.55,.62,.42).normalize();
function skyTex(){if(cache.sky)return cache.sky;const W=1024,H=512,[c,g]=cv(W,H),d=g.createImageData(W,H),N=noise(1024,200,6);
 const mix=(a,b,k)=>a+(b-a)*k,top=[62,108,166],mid=[150,184,212],hor=[232,214,188],gr=[104,98,90];
 for(let y=0;y<H;y++){const el=Math.PI/2-y/H*Math.PI,s=Math.sin(el);for(let x=0;x<W;x++){const az=x/W*Math.PI*2,ce=Math.cos(el),dir=[-Math.cos(az)*ce,s,Math.sin(az)*ce];
   let k=s<0?0:Math.pow(s,.55),col=s<0?gr:k<.5?hor.map((v,i)=>mix(v,mid[i],k*2)):mid.map((v,i)=>mix(v,top[i],k*2-1));
   const sd=Math.max(0,dir[0]*SUN.x+dir[1]*SUN.y+dir[2]*SUN.z);
   if(s>0){const cl=Math.max(0,Math.min(1,(N[(y*2%1024)*1024+x]-.5)*4.2))*Math.min(1,s*5)*.85;col=col.map((v,i)=>mix(v,[250,246,240][i],cl))}
   const gl=Math.pow(sd,12)*60+Math.pow(sd,900)*400;const i=(y*W+x)*4;d.data[i]=col[0]+gl;d.data[i+1]=col[1]+gl*.9;d.data[i+2]=col[2]+gl*.7;d.data[i+3]=255}}
 g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return cache.sky=t}
function env(R){if(cache.env)return cache.env;const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(40,48,24),new T.MeshBasicMaterial({map:skyTex(),side:T.BackSide})));
 const b=new T.Mesh(new T.SphereGeometry(3,12,8),new T.MeshBasicMaterial({color:new T.Color(14,12,9)}));b.position.copy(SUN).multiplyScalar(34);s.add(b);
 const p=new T.PMREMGenerator(R),sc=R.getScissorTest();R.setScissorTest(false);cache.env=p.fromScene(s,.02).texture;R.setScissorTest(sc);p.dispose();return cache.env}

function setup(R,low){R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.shadowMap.enabled=true;R.shadowMap.type=low?T.PCFShadowMap:T.PCFSoftShadowMap}
function build(R,AW,AD,BOXES,low){const S=new T.Scene();S.fog=new T.Fog(0xcdbfa9,34,120);S.environment=env(R);
 const M=(s,x)=>new T.MeshStandardMaterial(Object.assign({envMapIntensity:.55},s,x)),add=(geo,mat,x,y,z,sh=true)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=true;S.add(m);return m};
 const sky=new T.Mesh(new T.SphereGeometry(110,48,24),new T.MeshBasicMaterial({map:skyTex(),side:T.BackSide,fog:false,toneMapped:false}));S.add(sky);
 const sun=new T.DirectionalLight(0xffe6c0,2.5);sun.position.copy(SUN).multiplyScalar(30);sun.castShadow=true;const q=sun.shadow;q.mapSize.set(low?1024:2048,low?1024:2048);
 Object.assign(q.camera,{left:-20,right:20,top:17,bottom:-17,near:2,far:62});q.bias=-.0006;q.normalBias=.03;S.add(sun);S.add(new T.HemisphereLight(0xbcd4ee,0x6f675c,.32));
 const boom=new T.PointLight(0xffa04a,0,14,2);S.add(boom);
 const floor=new T.PlaneGeometry(AW*2,AD*2),u=floor.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*AW*2/4,u.getY(i)*AD*2/4);
 const f=add(floor,M(SURF.concrete()),0,0,0,false);f.rotation.x=-Math.PI/2;
 // painted lines on the yard floor
 const paint=new T.MeshStandardMaterial({color:0xc79a2c,roughness:.8,transparent:true,opacity:.55,polygonOffset:true,polygonOffsetFactor:-1});
 for(const[x,z,w,d]of[[-9,0,.14,20],[9,0,.14,20],[0,0,.14,9],[0,-4.6,18,.14],[0,4.6,18,.14]]){const p=add(new T.PlaneGeometry(w,d),paint,x,.006,z,false);p.rotation.x=-Math.PI/2}
 const ter=add(new T.PlaneGeometry(240,240),new T.MeshStandardMaterial({color:0x7c7364,roughness:1}),0,-.06,0,false);ter.rotation.x=-Math.PI/2;
 const brick=M(SURF.brick()),conc=M(SURF.concrete()),dark=new T.MeshStandardMaterial({color:0x2a2b2d,roughness:.6,metalness:.5});
 for(const[x,z,w,d]of[[0,-AD-.5,AW*2+2,1],[0,AD+.5,AW*2+2,1],[-AW-.5,0,1,AD*2],[AW+.5,0,1,AD*2]]){add(boxGeo(w,3.2,d,2.2),brick,x,1.6,z);add(boxGeo(w+.16,.2,d+.16,3),conc,x,3.28,z);add(boxGeo(w+.08,.34,d+.08,3),conc,x,.17,z)}
 const shade=new T.MeshBasicMaterial({map:SPOT.shade(),transparent:true,depthWrite:false,opacity:.6});
 const steel=['#2f5d62','#6d3328','#33496b'];let si=0;
 for(const[x,z,w,d,h]of BOXES){const o=add(new T.PlaneGeometry(w+1,d+1),shade,x,.012,z,false);o.rotation.x=-Math.PI/2;o.receiveShadow=false;
  const small=w<2.2&&d<2.2,centre=x===0&&z===0;
  if(small||centre)add(boxGeo(w,h,d,1.2,true),M(SURF.crate()),x,h/2,z);
  else if(x===0){add(boxGeo(w,h,d,2.4),conc,x,h/2,z);for(const e of[-1,1]){add(boxGeo(w+.02,.12,d+.02,3),paint,x,h*.5+e*h*.32,z,false)}}
  else{const m=M(SURF.steel(steel[si++%3]));add(boxGeo(w,h,d,2.2),m,x,h/2,z);for(const y of[.06,h-.06])add(new T.BoxGeometry(w+.08,.12,d+.08),dark,x,y,z);for(const a of[-1,1])for(const b of[-1,1])add(new T.BoxGeometry(.12,h,.12),dark,x+a*w/2,h/2,z+b*d/2)}}
 // skyline and lamp posts outside the walls (out of reach)
 if(!cache.win){const[c,g]=cv(256);g.fillStyle='#6f665a';g.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle='#4b453d';g.fillRect(x*64+12,y*64+12,40,42);g.fillStyle=Math.random()<.2?'#b9c6cc':'#26343d';g.fillRect(x*64+15,y*64+15,34,36);g.fillStyle='#57504680';g.fillRect(x*64+31,y*64+15,2,36)}grime(c,g,90,.5);cache.win=tex(c)}
 const wm=[0xffffff,0xd8c2a8,0xb7c0c4].map(c=>new T.MeshStandardMaterial({map:cache.win,color:c,roughness:.85}));
 [[-12,-22,11,8,8],[1,-25,12,11,9],[14,-22,10,7,7],[-13,22,12,10,8],[2,24,10,7,8],[14,23,11,12,9],[-27,-8,8,9,12],[-28,9,9,12,11],[27,-7,8,12,12],[28,9,9,8,11]].forEach(([x,z,w,h,d],i)=>{add(boxGeo(w,h,d,6),wm[i%3],x,h/2,z);add(new T.BoxGeometry(w+.4,.3,d+.4),dark,x,h+.1,z)});
 for(const[x,z]of[[-10,-AD-.5],[10,-AD-.5],[-10,AD+.5],[10,AD+.5]]){add(new T.CylinderGeometry(.06,.09,3.4,10),dark,x,4.9,z);const s=z<0?1:-1;add(new T.BoxGeometry(.08,.08,1.2),dark,x,6.55,z+s*.5);add(new T.BoxGeometry(.34,.12,.6),dark,x,6.5,z+s*1.1)}
 S.userData={boom,sun};return S}

/* guns: side profiles with bevelled edges. Forward is -z. */
function gun(K,sleeve){const g=new T.Group(),Mm=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),blue=Mm(0x24272c,.34,.85),dark=Mm(0x111214,.55,.4),steel=Mm(0x8b8f95,.27,.95),oliv=Mm(0x3f4a2a,.62,.15),brass=Mm(0xb98a35,.3,.9),rub=Mm(0x17171a,.85,0),
  wood=new T.MeshStandardMaterial({color:0x4a2410,roughness:.5,metalness:0});
 const prof=(pts,w,mat,x=0,par=g)=>{const s=new T.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();const bv=Math.min(.008,w*.2),ge=new T.ExtrudeGeometry(s,{depth:w-bv*2,bevelEnabled:true,bevelSize:bv*.8,bevelThickness:bv,bevelSegments:3});ge.translate(0,0,-(w-bv*2)/2);ge.rotateY(Math.PI/2);const m=new T.Mesh(ge,mat);m.position.x=x;par.add(m);return m};
 const tube=(r,a,b,y,mat,x=0,par=g,r2)=>{const m=new T.Mesh(new T.CylinderGeometry(r2||r,r,b-a,20),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,-(a+b)/2);par.add(m);return m};
 const box=(w,h,d,x,y,f,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,-f);g.add(m);return m};
 const guard=(f,y,r=.036)=>{const m=new T.Mesh(new T.TorusGeometry(r,.005,8,20,Math.PI*1.1),blue);m.rotation.set(0,Math.PI/2,0);m.rotateZ(Math.PI*.95);m.position.set(0,y,-f);g.add(m);box(.006,.03,.008,0,y-.008,f,steel)};
 let mz=.4,spin=null,war=null,grip=[-.05,-.12],fore=null;
 if(K==='revolver'){prof([[-.09,.045],[.13,.045],[.13,-.035],[.05,-.05],[-.06,-.05],[-.1,0]],.034,steel);tube(.015,.12,.36,.03,steel);prof([[.13,.052],[.35,.052],[.35,.044],[.13,.044]],.012,steel);prof([[.13,.008],[.3,.012],[.3,.02],[.13,.02]],.014,steel);
  const cy=tube(.036,-.01,.075,.005,steel);for(let i=0;i<6;i++){const a=i/6*6.283;tube(.0085,-.012,.078,.005+Math.sin(a)*.023,dark,Math.cos(a)*.023)}prof([[-.03,-.04],[-.07,-.045],[-.13,-.17],[-.07,-.19],[-.03,-.09]],.042,wood);prof([[-.1,.03],[-.125,.07],[-.11,.075],[-.08,.045]],.014,steel);prof([[.33,.05],[.35,.05],[.345,.068],[.335,.066]],.008,dark);guard(.02,-.055);mz=.38;grip=[-.08,-.12]}
 if(K==='shotgun'){prof([[-.1,.05],[.16,.05],[.16,-.045],[0,-.05],[-.1,-.03]],.05,blue);tube(.019,.16,.74,.03,blue);tube(.017,.16,.64,-.014,blue);prof([[.24,.012],[.48,.012],[.47,-.045],[.25,-.045]],.056,wood);for(let i=0;i<7;i++)box(.058,.004,.006,0,-.016,.28+i*.027,dark);prof([[-.1,.04],[-.13,.03],[-.44,-.01],[-.45,-.13],[-.17,-.055],[-.13,-.11],[-.08,-.1],[-.06,-.03]],.045,wood);box(.047,.13,.016,0,-.07,-.458,rub);box(.003,.026,.075,.026,.018,.06,steel);tube(.005,.725,.735,.055,brass);guard(.0,-.055);mz=.76;grip=[-.1,-.08];fore=[.36,-.05]}
 if(K==='ak'){prof([[-.13,.045],[.17,.045],[.19,.02],[.17,-.03],[-.13,-.035]],.044,blue);prof([[-.12,.045],[-.1,.064],[.15,.064],[.17,.045]],.038,blue);prof([[.18,.03],[.39,.022],[.39,-.028],[.18,-.034]],.05,wood);prof([[.19,.064],[.36,.058],[.36,.036],[.19,.036]],.036,wood);tube(.0105,.38,.68,.01,blue);tube(.009,.36,.47,.045,blue);prof([[.6,.0],[.625,.0],[.622,.075],[.606,.075]],.01,blue);tube(.015,.66,.71,.01,dark);prof([[.17,.055],[.2,.055],[.195,.08],[.175,.075]],.02,blue);
  prof([[.03,-.03],[.105,-.03],[.125,-.1],[.175,-.18],[.115,-.215],[.06,-.13]],.028,blue);prof([[-.05,-.035],[-.1,-.035],[-.145,-.15],[-.095,-.165]],.034,wood);prof([[-.13,.035],[-.41,.0],[-.42,-.125],[-.13,-.03]],.038,wood);box(.04,.12,.012,0,-.06,-.423,steel);box(.003,.018,.12,.024,.03,.04,steel);box(.028,.01,.012,.03,.035,.07,steel);guard(-.02,-.045);mz=.73;grip=[-.1,-.11];fore=[.29,-.04]}
 if(K==='sniper'){prof([[-.17,.03],[.42,.022],[.42,-.03],[.1,-.045],[-.05,-.045],[-.1,-.15],[-.15,-.15],[-.17,-.06],[-.45,-.135],[-.46,.0],[-.3,.035]],.048,oliv);prof([[-.12,.058],[.15,.058],[.15,.02],[-.12,.02]],.04,blue);tube(.0135,.15,.86,.038,blue);tube(.023,.86,.95,.038,dark);for(let i=0;i<3;i++)box(.048,.014,.01,0,.038,.875+i*.025,blue);
  tube(.0175,-.13,.17,.108,dark);tube(.0175,.15,.24,.108,dark,0,g,.029);tube(.025,-.17,-.1,.108,dark);const le=new T.Mesh(new T.CircleGeometry(.024,24),new T.MeshStandardMaterial({color:0x3b5d8c,roughness:.05,metalness:.9}));le.position.set(0,.108,-.2405);le.rotation.y=Math.PI;g.add(le);for(const f of[-.05,.1])box(.022,.05,.022,0,.078,f,blue);const kn=new T.Mesh(new T.CylinderGeometry(.013,.013,.03,14),dark);kn.position.set(0,.137,-.03);g.add(kn);
  box(.05,.01,.01,.043,.035,-.07,steel);const bl=new T.Mesh(new T.SphereGeometry(.012,12,10),steel);bl.position.set(.07,.032,.07);g.add(bl);prof([[.02,-.04],[.11,-.04],[.11,-.09],[.03,-.09]],.03,dark);box(.05,.13,.02,0,-.07,-.465,rub);for(const x of[-1,1]){const l=tube(.006,.2,.42,-.05,steel,x*.02);l.rotation.z=x*.05}guard(-.03,-.055);mz=.98;grip=[-.12,-.1];fore=[.28,-.04]}
 if(K==='minigun'){tube(.075,-.18,.14,0,dark);tube(.082,-.02,.03,0,steel);tube(.06,-.24,-.18,0,blue);spin=new T.Group();spin.position.z=-.42;g.add(spin);for(let i=0;i<6;i++){const a=i/6*6.283;tube(.0135,-.28,.3,Math.sin(a)*.047,blue,Math.cos(a)*.047,spin)}for(const f of[-.24,.02,.27])tube(.066,f-.012,f+.012,0,steel,0,spin);
  prof([[-.1,.07],[-.08,.15],[.1,.15],[.12,.07],[.1,.07],[.085,.13],[-.065,.13],[-.085,.07]],.03,rub);box(.1,.13,.19,.13,-.06,-.02,oliv);for(let i=0;i<6;i++)tube(.008,-.02,.06,.02-i*.004,brass,.075+i*.014);prof([[-.14,-.06],[-.2,-.06],[-.24,-.19],[-.19,-.2]],.036,rub);mz=.74;grip=[-.19,-.13]}
 if(K==='rpg'){tube(.036,-.45,.42,0,oliv);tube(.036,-.62,-.45,0,oliv,0,g,.036).scale.set(1.35,1,1.35);tube(.052,-.12,.12,0,wood);tube(.042,.4,.43,0,blue);war=new T.Group();g.add(war);tube(.02,.42,.56,0,oliv,0,war);tube(.022,.56,.66,0,oliv,0,war,.052);tube(.052,.66,.82,0,oliv,0,war,.012);tube(.01,.82,.85,0,brass,0,war);
  prof([[.05,-.03],[0,-.03],[-.03,-.15],[.02,-.16]],.034,wood);prof([[-.16,-.03],[-.2,-.03],[-.23,-.13],[-.19,-.135]],.032,wood);guard(.08,-.045);box(.012,.07,.012,0,.06,.3,blue);tube(.02,-.1,.06,.085,dark,-.05);box(.03,.03,.03,-.03,.06,-.02,blue);mz=.86;grip=[-.0,-.1];fore=[-.21,-.09]}
 if(sleeve){const gl=Mm(0x2a2723,.8,0),sl=Mm(sleeve==='w'?0x857a66:0x26262b,.95,0),hand=(f,y,side)=>{const h=new T.Group();h.position.set(side*.004,y,-f);g.add(h);const pm=new T.Mesh(new T.SphereGeometry(.042,18,14),gl);pm.scale.set(.85,1.15,1.05);pm.position.set(side*.012,-.005,.015);h.add(pm);
   for(let i=0;i<4;i++){const q=new T.Mesh(new T.TorusGeometry(.028,.0115,10,16,Math.PI*1.25),gl);q.rotation.x=Math.PI/2;q.rotation.z=side>0?-.6:2.6;q.position.set(0,.03-i*.021,-.012);h.add(q)}
   const arm=new T.Mesh(new T.CylinderGeometry(.036,.062,.42,18),sl);arm.position.set(side*.075,-.13,.2);arm.rotation.set(-1.02,0,side*.32);h.add(arm);const cf=new T.Mesh(new T.CylinderGeometry(.04,.042,.05,18),gl);cf.position.set(side*.022,-.04,.055);cf.rotation.copy(arm.rotation);h.add(cf)};
  hand(grip[0],grip[1],1);if(fore)hand(fore[0],fore[1],-1)}
 const fl=new T.Group();for(let i=0;i<2;i++){const s=new T.Sprite(new T.SpriteMaterial({map:SPOT.fire(),blending:T.AdditiveBlending,depthWrite:false,transparent:true,rotation:i*.8,toneMapped:false}));s.scale.set(i?.2:.42,i?.42:.2,1);if(K==='rpg')s.scale.multiplyScalar(1.7);fl.add(s)}
 fl.position.set(0,.02,-mz-.04);fl.visible=false;g.add(fl);g.userData={fl,spin,war};return g}

/* smoke, fire and sparks: returned to the duel loop, which moves and fades them */
function puff(S,fx,x,y,z,o){const m=new T.Sprite(new T.SpriteMaterial({map:SPOT[o.tex](),color:o.color||0xffffff,transparent:true,depthWrite:false,opacity:o.op,rotation:Math.random()*6,blending:o.tex==='fire'?T.AdditiveBlending:T.NormalBlending,toneMapped:o.tex!=='fire'}));
 m.position.set(x,y,z);m.scale.setScalar(o.s0);S.add(m);fx.push(Object.assign({o:m,t:o.life,max:o.life,sprite:true},o))}
function impact(S,fx,marks,x,y,z,n){if(marks.length>70){const o=marks.shift();S.remove(o);o.geometry.dispose();o.material.dispose()}
 const m=new T.Mesh(new T.PlaneGeometry(.16,.16),new T.MeshBasicMaterial({map:SPOT.hole(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x+n[0]*.012,y+n[1]*.012,z+n[2]*.012);m.lookAt(x+n[0],y+n[1]+(n[1]?.0001:0),z+n[2]);m.rotateZ(Math.random()*6);S.add(m);marks.push(m);
 puff(S,fx,x+n[0]*.1,y+n[1]*.1,z+n[2]*.1,{tex:'smoke',color:0xb9b0a0,op:.6,s0:.12,s1:.75,life:.55,vx:n[0]*.8,vy:.5+n[1],vz:n[2]*.8});
 for(let i=0;i<3;i++)puff(S,fx,x+n[0]*.05,y+n[1]*.05,z+n[2]*.05,{tex:'fire',op:1,s0:.07,s1:.02,life:.22,vx:n[0]*3+rand(-2,2),vy:rand(.5,3),vz:n[2]*3+rand(-2,2)})}
function blast(S,fx,marks,x,y,z,r){for(let i=0;i<9;i++)puff(S,fx,x+rand(-.5,.5),y+rand(-.1,.6),z+rand(-.5,.5),{tex:'fire',op:1,s0:r*.25,s1:r*rand(.5,.85),life:rand(.22,.42),vx:rand(-2,2),vy:rand(.5,3),vz:rand(-2,2)});
 for(let i=0;i<10;i++)puff(S,fx,x+rand(-.6,.6),y+rand(0,.7),z+rand(-.6,.6),{tex:'smoke',color:i%2?0x3a3632:0x6b655c,op:.75,s0:r*.3,s1:r*rand(.7,1.1),life:rand(.9,1.7),vx:rand(-1.4,1.4),vy:rand(.6,2.2),vz:rand(-1.4,1.4)});
 for(let i=0;i<14;i++)puff(S,fx,x,y+.1,z,{tex:'fire',op:1,s0:.13,s1:.03,life:rand(.35,.7),vx:rand(-8,8),vy:rand(2,8),vz:rand(-8,8),g:14});
 const m=new T.Mesh(new T.PlaneGeometry(r*.7,r*.7),new T.MeshBasicMaterial({map:SPOT.shade(),transparent:true,depthWrite:false,opacity:.85,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.x=-Math.PI/2;m.position.set(x,.02,z);S.add(m);marks.push(m)}
/* colours were picked by eye on a normal screen: convert them once for realistic lighting */
function lin(o){o.traverse(c=>{for(const m of c.material?[].concat(c.material):[]){if(m.userData.lin||!m.color||m.isMeshBasicMaterial&&m.map)continue;m.userData.lin=1;m.color.convertSRGBToLinear()}})}
window.ARENA={setup,build,gun,impact,blast,puff,lin,marble:d=>SURF.marble(d)};
})();
