/* First-person duel for Mini chess.
   FPS.start(cfg, winnerColor => {...})
   cfg: {w:'wQ', b:'bP', attacker:'w', square:'d4', mode:'local'|'online', me:'w'|'b', net}
   net (online): {send(d), remote() -> opponent duel state or null, outcome() -> 'w'|'b'|null} */
(function(){
const WEAPONS={
 K:{name:'RPG',value:'Priceless',rank:10,dmg:130,rate:.5,mag:1,reload:2.6,spread:0,pellets:1,range:60,rocket:true,nades:2,kind:'rpg',desc:'Explosive rocket. 130 damage on a direct hit, splash damage nearby.'},
 Q:{name:'Sniper rifle',value:'9',rank:9,dmg:150,rate:.65,mag:5,reload:2.8,spread:0,moveSpread:.07,pellets:1,range:120,nades:3,kind:'sniper',desc:'One shot kills. Perfectly accurate only when standing still.'},
 R:{name:'Minigun',value:'5',rank:5,dmg:9,rate:20,mag:200,reload:3.6,spread:.035,pellets:1,range:45,spin:.6,nades:2,kind:'minigun',desc:'200 rounds at 20 per second. Spins up for 0.6 s and slows you while firing.'},
 B:{name:'AK-47, 2-round burst',value:'3',rank:3.2,dmg:24,rate:3.2,mag:30,reload:2.0,spread:.016,pellets:1,burst:2,range:55,nades:2,kind:'ak',desc:'Each trigger pull fires 2 bullets of 24 damage.'},
 N:{name:'Shotgun',value:'3',rank:3,dmg:13,rate:1.1,mag:6,reload:2.2,spread:.1,pellets:9,range:15,nades:2,kind:'shotgun',desc:'9 pellets of 13 damage. Deadly up close, useless far away.'},
 P:{name:'Revolver',value:'1',rank:1,dmg:30,rate:1.8,mag:6,reload:2.2,spread:.012,pellets:1,range:45,nades:1,kind:'revolver',desc:'6 shots of 30 damage, slow to reload.'}};
const NAME={B:'Bishop',K:'King',Q:'Queen',R:'Rook',N:'Knight',P:'Pawn'},CN={w:'White',b:'Black'};
const LKEYS={
 w:{f:['KeyW'],b:['KeyS'],tl:['KeyA'],tr:['KeyD'],sl:['KeyQ'],sr:['KeyE'],shoot:['KeyF'],jump:['Space'],reload:['KeyR'],nade:['KeyG'],crouch:['KeyC'],sprint:['ShiftLeft'],zoom:['KeyV']},
 b:{f:['KeyI','ArrowUp'],b:['KeyK','ArrowDown'],tl:['KeyJ','ArrowLeft'],tr:['KeyL','ArrowRight'],sl:['KeyU'],sr:['KeyO'],shoot:['KeyH','Enter'],jump:['Period'],reload:['KeyY'],nade:['KeyN'],crouch:['KeyM'],sprint:['Semicolon','ShiftRight'],zoom:['Comma']}};
const NKEYS={f:['KeyW','ArrowUp'],b:['KeyS','ArrowDown'],sl:['KeyA'],sr:['KeyD'],tl:['ArrowLeft','KeyQ'],tr:['ArrowRight','KeyE'],shoot:['KeyF'],jump:['Space'],reload:['KeyR'],nade:['KeyG'],crouch:['KeyC','ControlLeft'],sprint:['ShiftLeft','ShiftRight'],zoom:['KeyV']};
const HELP={
 pc:[['Mouse','Look all around (click the game first)'],['Left click or F','Shoot'],['Right click or V','Hold to zoom'],['W A S D','Move'],['Space','Jump'],['Shift','Sprint'],['C','Crouch'],['R','Reload'],['G','Grenade'],['Esc','Free the mouse']],
 touch:[['Left thumb','Joystick: move'],['Right thumb','Drag anywhere to look'],['Fire buttons','Shoot. Drag while firing to aim'],['Aim button','Tap to zoom, tap again to stop'],['Sprint button','Tap once to run while you move. Tap again to turn it off'],['Right side','Jump, crouch, reload, grenade']],
 w:[['Mouse','Look, left click shoots, hold right click to zoom'],['W S','Move'],['A D','Turn'],['Q E','Side-step'],['F','Shoot'],['Space','Jump'],['R','Reload'],['G','Grenade'],['C','Crouch'],['Left Shift','Sprint']],
 b:[['I K or ↑ ↓','Move'],['J L or ← →','Turn'],['U O','Side-step'],['H or Enter','Shoot'],['.','Jump'],['Y','Reload'],['N','Grenade'],['M','Crouch'],['; or Right Shift','Sprint'],[',','Hold to zoom']]};
const ALLK=new Set([...Object.values(LKEYS).flatMap(o=>Object.values(o).flat()),...Object.values(NKEYS).flat()]);
const TOUCH=matchMedia('(pointer: coarse)').matches||('ontouchstart' in window&&!matchMedia('(pointer: fine)').matches);
const HP=150,AW=16,AD=11,EYE=1.45,CEYE=.95,TIME=90;
const BOXES=[[0,0,2.4,2.4,3,0xff8a3d],[-6,-4.5,3.5,1.2,2.2,0x2fbfa5],[6,4.5,3.5,1.2,2.2,0x2fbfa5],[-6,5,1.2,3.5,2.2,0x7a6cff],[6,-5,1.2,3.5,2.2,0x7a6cff],
 [0,-8,5,1.2,2.4,0xffc23d],[0,8,5,1.2,2.4,0xffc23d],[-11,-7.5,2,2,2.4,0xff5d8f],[11,7.5,2,2,2.4,0xff5d8f],[-11,7.5,2,2,2.4,0xff5d8f],[11,-7.5,2,2,2.4,0xff5d8f],
 [-3,2.6,1.4,1.4,2,0xff8a3d],[3,-2.6,1.4,1.4,2,0xff8a3d]];
const SOLID=BOXES.map(([x,z,w,d,h])=>({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h}));
SOLID.push({x0:-AW-5,x1:-AW,z0:-AD-5,z1:AD+5,h:99},{x0:AW,x1:AW+5,z0:-AD-5,z1:AD+5,h:99},{x0:-AW-5,x1:AW+5,z0:-AD-5,z1:-AD,h:99},{x0:-AW-5,x1:AW+5,z0:AD,z1:AD+5,h:99});
const clamp=(v,a,b)=>v<a?a:v>b?b:v;


const r2=v=>Math.round(v*100)/100;
/* ---------- geometry helpers ---------- */
function rayBox(ox,oz,dx,dz,b){let t0=-Infinity,t1=Infinity;
 for(const[o,d,lo,hi]of[[ox,dx,b.x0,b.x1],[oz,dz,b.z0,b.z1]]){
  if(Math.abs(d)<1e-9){if(o<lo||o>hi)return Infinity}else{let a=(lo-o)/d,c=(hi-o)/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c)}}
 return t1>=t0&&t1>0?Math.max(t0,0):Infinity}
function rayWall(ox,oz,dx,dz){let t=Infinity;for(const b of SOLID)t=Math.min(t,rayBox(ox,oz,dx,dz,b));return t}
function rayCircle(ox,oz,dx,dz,cx,cz,r){const fx=ox-cx,fz=oz-cz,b=fx*dx+fz*dz,c=fx*fx+fz*fz-r*r,h=b*b-c;if(h<0)return Infinity;const t=-b-Math.sqrt(h);return t>0?t:Infinity}
function push(p,r){for(const b of SOLID){const nx=clamp(p.x,b.x0,b.x1),nz=clamp(p.z,b.z0,b.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;
  if(d2<r*r&&d2>1e-9){const d=Math.sqrt(d2);p.x=nx+dx/d*r;p.z=nz+dz/d*r}}
 p.x=clamp(p.x,-AW+r,AW-r);p.z=clamp(p.z,-AD+r,AD-r)}
const fwd=y=>[-Math.sin(y),-Math.cos(y)];


function rayWall3(ox,oz,dx,dz,y0,sl){let t=Infinity;for(const b of SOLID){const tb=rayBox(ox,oz,dx,dz,b);if(tb<t&&y0+sl*tb<b.h)t=tb}
 if(sl<-1e-4)t=Math.min(t,-y0/sl);return t}

/* ---------- styles + DOM ---------- */
const css=`
#fps{position:fixed;inset:0;z-index:20;background:#9fd6ff;overflow:hidden;user-select:none;-webkit-user-select:none;font-family:Fredoka,Nunito,system-ui,sans-serif;color:#fff;touch-action:none;-webkit-touch-callout:none}
#fps[hidden]{display:none}
#fps::after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse at center,transparent 58%,#0000004d 100%)}
#fps canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#fps .div{position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:#14181c;z-index:3}
#fps.solo .div,#fps.solo .hud.b{display:none}#fps.solo .hud.w{width:100%}
#fps .timer{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:4;background:#14181c;border-radius:10px;padding:4px 14px;font-weight:700;font-size:20px;font-variant-numeric:tabular-nums}
.hud{position:absolute;top:0;bottom:0;width:50%;z-index:2;pointer-events:none;text-shadow:0 1px 0 #000,0 2px 4px #000a}
.hud.w{left:0}.hud.b{right:0}
.hud .tag{position:absolute;top:10px;left:12px;right:12px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;font-weight:700;font-size:15px}
.hud.b .tag{align-items:flex-end}
.hud .tag span{background:#14181cb0;border-radius:8px;padding:3px 10px}
.hud .foe i{display:inline-block;width:70px;height:8px;border-radius:4px;background:#0006;margin-left:8px;vertical-align:middle;overflow:hidden}
.hud .foe i b{display:block;height:100%;background:#ff5d5d;transition:width .15s}
.cross{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%)}
.cross::before,.cross::after{content:"";position:absolute;background:#fff;box-shadow:0 0 0 1px #0007}
.cross::before{left:10px;top:0;width:2px;height:22px}.cross::after{top:10px;left:0;height:2px;width:22px}
.hm{position:absolute;left:50%;top:50%;width:34px;height:34px;transform:translate(-50%,-50%) rotate(45deg);opacity:0}
.hm::before,.hm::after{content:"";position:absolute;background:#ff3b3b}
.hm::before{left:16px;top:0;width:3px;height:34px}.hm::after{top:16px;left:0;height:3px;width:34px}
.hm.on{animation:hm .25s}@keyframes hm{0%{opacity:1}100%{opacity:0}}
.pop{position:absolute;left:calc(50% + 24px);top:calc(50% - 40px);font-weight:700;font-size:24px;color:#ffe14a;animation:pop .7s forwards}
@keyframes pop{0%{transform:translateY(0) scale(1.3)}100%{transform:translateY(-40px);opacity:0}}
.vig{position:absolute;inset:0;box-shadow:inset 0 0 120px 40px #ff1e1e;opacity:0;transition:opacity .25s}
.vig.on{opacity:.8;transition:none}
.bar{position:absolute;bottom:34px;left:14px;right:14px;display:flex;justify-content:space-between;align-items:flex-end;gap:10px}
.hpb{width:min(46%,220px)}
.hpb div{height:16px;border-radius:8px;background:#14181cb0;overflow:hidden;border:2px solid #14181c}
.hpb div b{display:block;height:100%;background:linear-gradient(#7dff8a,#29c24a);transition:width .15s}
.hpb.low div b{background:linear-gradient(#ffb36b,#ff4a2f)}
.hpb span{font-size:26px;font-weight:700;line-height:1}
.hpb small{font-size:14px;opacity:.85}
.am{text-align:right;line-height:1.05}
.am b{font-size:34px}.am small{display:block;font-size:14px}
.rl{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);width:120px;height:6px;border-radius:3px;background:#0007;overflow:hidden;display:none}
.rl.on{display:block}.rl b{display:block;height:100%;background:#fff;width:0}
.chips{position:absolute;left:50%;top:calc(50% + 48px);transform:translateX(-50%);display:flex;gap:6px;font-size:13px;font-weight:700;white-space:nowrap}
.chips span{background:#14181cb0;border-radius:6px;padding:1px 8px}
.help{position:absolute;left:14px;bottom:4px;pointer-events:auto;cursor:pointer;background:#14181cb0;color:#fff;border:1px solid #ffffff55;border-radius:7px;padding:3px 10px;font:600 12px Fredoka,Nunito,sans-serif}
.card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#14181ce6;border-radius:16px;padding:16px 20px;width:min(90%,360px);text-shadow:none;transition:opacity .3s}
.card h3{margin:0 0 4px;font-size:22px}.card p{margin:0 0 10px;font-family:Nunito,sans-serif;font-size:14px;opacity:.8}
.card dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0;font-size:14px}
.card dt{font-weight:700;color:#ffe14a}.card dd{margin:0;font-family:Nunito,sans-serif}
.card{pointer-events:auto;max-height:calc(100% - 20px);overflow:auto}.card.hide{opacity:0;visibility:hidden}
.card .sens{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14px;font-weight:700}.card .sens input{flex:1;min-width:0;height:36px;accent-color:#ff6b4a}.card .help,#fps.touch .card .help{position:static;margin-top:8px;padding:8px 18px;font-size:14px}
.scope{position:absolute;inset:0;display:none;background:linear-gradient(#000,#000) center/1.5px 76vmin no-repeat,linear-gradient(#000,#000) center/76vmin 1.5px no-repeat,radial-gradient(circle at center,transparent 37.6vmin,#050505 38.2vmin)}
.hud.scoped .scope{display:block}.hud.scoped .cross{opacity:0}
.big3{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-size:clamp(36px,8vw,80px);font-weight:700;text-shadow:0 4px 0 #14181c;white-space:nowrap}
.lockp{position:absolute;left:50%;top:calc(50% + 80px);transform:translateX(-50%);font-size:18px;white-space:nowrap;background:#d9472ff2;border-radius:999px;padding:8px 18px;font-weight:700;z-index:5;display:none;pointer-events:none}
.lockp.on{display:block}
.endb{position:absolute;inset:0;z-index:6;display:none;place-items:start center;padding-top:5vh;background:linear-gradient(#14181caa,transparent 45%);text-align:center}
#fps.vic .hud,#fps.vic .div,#fps.vic .timer,#fps.vic .tc{display:none}
.endb.on{display:grid}
.endb h2{margin:0;font-size:clamp(32px,7vw,64px);line-height:1.05;text-shadow:0 4px 0 #000}
.endb p{margin:8px 12px 18px;font-family:Nunito,sans-serif;font-weight:700;font-size:17px}
.endb button{min-height:48px;padding:8px 26px;border-radius:999px;border:0;background:#ff6b4a;color:#2a0f08;font:700 18px Fredoka,sans-serif;cursor:pointer}
.tc{position:absolute;inset:0;z-index:4;display:none}
#fps.touch .tc0,#fps.touch.two .tc1{display:block}
#fps.touch .lockp{display:none}
#fps.touch .hud{z-index:5}
#fps.touch .help{left:12px;bottom:auto;top:78px;z-index:6}
#fps.touch .bar{bottom:8px;left:24%;right:auto;width:min(40%,330px)}
#fps.touch .hpb span{font-size:18px}#fps.touch .am b{font-size:22px}
.joy{position:absolute;width:130px;height:130px;margin:-65px 0 0 -65px;border-radius:50%;background:#ffffff22;border:2px solid #ffffff66;display:none}
.joy i{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:#ffffffcc}
.joy.on{display:block}
.joyhint{position:absolute;left:8%;bottom:16%;width:110px;height:110px;border-radius:50%;border:2px dashed #ffffff55;display:grid;place-items:center;font-size:12px;font-weight:700;opacity:.8}
.tb{position:absolute;border-radius:50%;border:2px solid #ffffffaa;background:#14181c88;color:#fff;display:grid;place-items:center;font:700 13px Fredoka,sans-serif;text-align:center;line-height:1.05}
.tb.on{background:#ff6b4acc;border-color:#fff}
.tb.fire{width:92px;height:92px;right:120px;bottom:96px;font-size:16px;background:#ff3b3b99}
.tb.fire2{width:66px;height:66px;left:22px;top:28%;background:#ff3b3b88}
.tb.sprint{width:66px;height:66px;left:100px;top:28%;font-size:12px}
.tb.aim{width:60px;height:60px;right:222px;bottom:112px}
.tb.crouch,.tb.reload,.tb.nade{font-size:11px}
.tb.jump{width:76px;height:76px;right:22px;bottom:34px}
.tb.crouch{width:58px;height:58px;right:128px;bottom:22px}
.tb.reload{width:56px;height:56px;right:30px;bottom:130px}
.tb.nade{width:56px;height:56px;right:30px;bottom:200px}
/* two players sharing one phone: each half gets its own smaller set */
#fps.two .tc{width:50%}#fps.two .tc0{right:auto}#fps.two .tc1{left:50%}
#fps.two .hud .tag{align-items:flex-start;font-size:12px;gap:4px;top:6px;left:8px}
#fps.two .bar{top:58px;bottom:auto;left:8px;width:170px}
#fps.two .hud>.help{left:8px;top:100px}
#fps.two .hud.b .tag{left:34px}#fps.two .tb.nade{font-size:9px}
#fps.two .timer{font-size:15px;padding:2px 9px;top:4px}
#fps.two .joy{width:96px;height:96px;margin:-48px 0 0 -48px}#fps.two .joy i{width:42px;height:42px;margin:-21px 0 0 -21px}
#fps.two .joyhint{left:12px;bottom:24px;width:88px;height:88px}
#fps.two .tb{font-size:10px}
#fps.two .fire2{display:none}
#fps.two .fire{width:68px;height:68px;right:60px;bottom:62px;font-size:14px}
#fps.two .sprint{width:50px;height:50px;left:10px;top:132px}
#fps.two .aim{width:46px;height:46px;right:134px;bottom:88px}
#fps.two .jump{width:52px;height:52px;right:4px;bottom:10px}
#fps.two .crouch{width:48px;height:48px;right:66px;bottom:8px}
#fps.two .reload{width:46px;height:46px;right:6px;bottom:72px}
#fps.two .nade{width:50px;height:50px;right:4px;bottom:126px}
#fps.two .card{padding:8px 12px}#fps.two .card dl{font-size:11px;gap:1px 8px}
.rot{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:#14181ce0;padding:8px 16px;border-radius:999px;font-weight:700;display:none;z-index:5}
@media (orientation:portrait){#fps.touch .rot{display:block}}
@media (max-width:700px){.hud .tag{font-size:12px}.am b{font-size:24px}.hpb span{font-size:20px}.card{padding:12px}.card dl{font-size:12px}}
`;
let root,R,scene,players,ME,OP,MODE,INPUT,NET,CFG={},KEY,nades=[],rockets=[],fx=[],keys=new Set(),edge=new Set(),phase,clock,timeLeft,onEnd,raf,last,endT,evId=0,evs=[],lastEv=0,waitT=0,mouseDown=false,locked=false,lockFail=0,mouseSeen=false,mpos=null,cardOpen=false,shown=false,mouseZoom=false,sens=1;
try{const v=parseFloat(localStorage.getItem('dc_sens'));if(v>=.2&&v<=3)sens=v}catch(e){}
function showSens(){document.querySelectorAll('[data-sens]').forEach(i=>i.value=sens);document.querySelectorAll('[data-sensv]').forEach(o=>o.textContent=sens.toFixed(2))}
document.addEventListener('input',e=>{if(!e.target.matches('[data-sens]'))return;sens=clamp(parseFloat(e.target.value)||1,.2,3);showSens();try{localStorage.setItem('dc_sens',sens)}catch(err){}});
document.addEventListener('DOMContentLoaded',showSens);
// one set of touch controls per screen half: [0] left or full screen, [1] right half when two players share a phone
const TCH=[0,1].map(()=>({joy:null,look:new Map(),fire:new Map(),crouch:false,sprint:false,zoom:false,edges:new Set(),el:null}));
function resetTouch(){for(const t of TCH){t.joy=null;t.look.clear();t.fire.clear();t.edges.clear();t.crouch=t.sprint=t.zoom=false;t.el.querySelectorAll('.on').forEach(e=>e.classList.remove('on'))}}

function hudHTML(col){
 return`<div class="hud ${col}" id="hud-${col}">
 <div class="tag"><span class="me"></span><span class="foe"></span></div>
 <div class="scope"></div><div class="cross"></div><div class="hm"></div><div class="vig"></div>
 <div class="rl"><b></b></div><div class="chips"></div>
 <div class="big3"></div>
 <div class="bar"><div class="hpb"><span>150</span> <small>/ 150</small><div><b style="width:100%"></b></div></div><div class="am"><b>0</b> / 0<small></small></div></div>
 <button class="help" type="button">Controls: Tab</button>
 <div class="card"><h3></h3><p></p><dl></dl>${col==='w'?'<label class="sens">Look speed <input type="range" min="0.2" max="3" step="0.05" data-sens aria-label="Look speed"><output data-sensv></output></label>':''}<button class="help" type="button">Close</button></div>
 </div>`}
function build(){
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 root=document.createElement('div');root.id='fps';root.hidden=true;
 root.innerHTML=`${hudHTML('w')}${hudHTML('b')}<div class="div"></div><div class="timer">1:30</div><div class="lockp">Click once, then move your mouse to look around</div>
 ${[0,1].map(n=>`<div class="tc tc${n}"><div class="joyhint">Move</div><div class="joy"><i></i></div>
  <div class="tb fire" data-b="fire">FIRE</div><div class="tb fire2" data-b="fire">FIRE</div><div class="tb sprint" data-b="sprint">SPRINT</div><div class="tb aim" data-b="aim">AIM</div>
  <div class="tb jump" data-b="jump">JUMP</div><div class="tb crouch" data-b="crouch">CROUCH</div>
  <div class="tb reload" data-b="reload">RELOAD</div><div class="tb nade" data-b="nade">GRENADE</div></div>`).join('')}
 <div class="rot">Turn your phone sideways for the best view</div>
 <div class="endb"><div><h2></h2><p></p><button>Back to the board</button></div></div>`;
 document.body.appendChild(root);
 R=new THREE.WebGLRenderer({antialias:!TOUCH});R.setPixelRatio(Math.min(devicePixelRatio||1,TOUCH?1.25:1.5));R.setScissorTest(true);ARENA.setup(R,TOUCH);
 root.prepend(R.domElement);
 root.querySelector('.endb button').onclick=close;
 addEventListener('keydown',e=>{if(root.hidden)return;
  if(phase==='vic'&&endT>2.3&&!e.repeat&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();close();return}
  if(e.code==='Tab'){e.preventDefault();if(!e.repeat)menu();return}
  if(ALLK.has(e.code)){if(INPUT==='touch'&&MODE==='local'&&phase!=='vic')setInput('keys');e.preventDefault();if(!e.repeat){keys.add(e.code);edge.add(e.code)}}},true);
 addEventListener('keyup',e=>keys.delete(e.code),true);
 addEventListener('blur',()=>{keys.clear();mouseDown=false;mouseZoom=false});
 addEventListener('resize',()=>{if(!root.hidden)size()});
 // mouse look (online, laptop)
 const cv=R.domElement;
 const grab=()=>{if(locked||phase==='vic'||phase==='end')return;try{const p=cv.requestPointerLock&&cv.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(err){}};
 root._grab=grab;
 cv.addEventListener('mousedown',e=>{if(INPUT==='touch'||phase==='vic')return;e.preventDefault();lockFail=Math.min(lockFail,1);if(cardOpen&&!locked){toggleCard(false);grab();return}grab();if(e.button===0)mouseDown=true;if(e.button===2)mouseZoom=true});
 addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2)mouseZoom=false});
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;if(locked)lockFail=0;else{mouseDown=false;mouseZoom=false}});
 document.addEventListener('pointerlockerror',()=>{lockFail++});
 // laptops with a touchscreen: whichever the player last used, mouse or finger, is in charge
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;mouseSeen=true;if(!root.hidden&&INPUT==='touch')setInput(MODE==='online'?'pc':'keys')},true);
 root.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&INPUT!=='touch'&&phase!=='vic'){mouseSeen=false;setInput('touch')}},true);
 addEventListener('mousemove',e=>{if(root.hidden||INPUT==='touch'||phase==='vic'||phase==='end'||(cardOpen&&!locked&&phase==='fight'))return;
  const p=ME||players[0];p.mouse=true;mpos=[e.clientX/innerWidth,e.clientY/innerHeight];
  look(p,clamp(e.movementX||0,-250,250)*.0026,clamp(e.movementY||0,-250,250)*.0026)});
 document.addEventListener('mouseleave',()=>{mpos=null});
 root.querySelectorAll('.help').forEach(b=>b.onclick=()=>menu());
 // touch controls
 TCH.forEach((tch,n)=>{const tc=tch.el=root.querySelector('.tc'+n),joy=tc.querySelector('.joy');
 tc.addEventListener('pointerdown',e=>{if(INPUT!=='touch')return;e.preventDefault();const b=e.target.closest('.tb');
  if(b){const k=b.dataset.b;b.classList.add('on');
   if(k==='fire'){tch.edges.add('fire');tch.fire.set(e.pointerId,{x:e.clientX,y:e.clientY,el:b});return}
   if(k==='sprint'){tch.sprint=!tch.sprint;b.classList.toggle('on',tch.sprint);if(tch.sprint&&tch.crouch){tch.crouch=false;tc.querySelector('.tb.crouch').classList.remove('on')}return}
   if(k==='aim'){tch.zoom=!tch.zoom;b.classList.toggle('on',tch.zoom);return}
   if(k==='crouch'){tch.crouch=!tch.crouch;b.classList.toggle('on',tch.crouch);return}
   tch.edges.add(k);setTimeout(()=>b.classList.remove('on'),120);return}
  const bx=tc.getBoundingClientRect(),lx=e.clientX-bx.left,ly=e.clientY-bx.top;
  if(lx<bx.width*.42&&!tch.joy){tch.joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};joy.style.left=lx+'px';joy.style.top=ly+'px';joy.classList.add('on');joy.firstChild.style.transform='';return}
  tch.look.set(e.pointerId,{x:e.clientX,y:e.clientY})});
 tc.addEventListener('pointermove',e=>{if(INPUT!=='touch')return;
  if(tch.joy&&tch.joy.id===e.pointerId){let dx=e.clientX-tch.joy.x,dy=e.clientY-tch.joy.y;const L=Math.hypot(dx,dy),m=root.classList.contains('two')?40:55;if(L>m){dx*=m/L;dy*=m/L}
   tch.joy.dx=dx/m;tch.joy.dy=dy/m;joy.firstChild.style.transform=`translate(${dx}px,${dy}px)`;return}
  const l=tch.look.get(e.pointerId)||tch.fire.get(e.pointerId);
  const me=ME||players[n];if(l&&phase!=='vic'&&phase!=='end'){look(me,(e.clientX-l.x)*.0062,(e.clientY-l.y)*.0052);l.x=e.clientX;l.y=e.clientY}});
 const up=e=>{if(tch.joy&&tch.joy.id===e.pointerId){tch.joy=null;joy.classList.remove('on')}
  tch.look.delete(e.pointerId);const f=tch.fire.get(e.pointerId);if(f){f.el.classList.remove('on');tch.fire.delete(e.pointerId)}};
 tc.addEventListener('pointerup',up);tc.addEventListener('pointercancel',up);});
}
function setInput(m){INPUT=m;mouseDown=false;resetTouch();root.classList.toggle('touch',m==='touch');root.classList.toggle('two',m==='touch'&&MODE==='local');if(m==='touch')for(const p of players)p.mouse=false;
 if(m==='touch'){try{document.exitPointerLock()}catch(e){}}for(const p of players)if(p.hud)fillHelp(p)}
function fillHelp(p){showSens();p.hud.querySelector('.card dl').innerHTML=(INPUT==='keys'?HELP[p.col]:HELP[INPUT]).map(([k,a])=>`<dt>${k}</dt><dd>${a}</dd>`).join('');p.hud.querySelector('.help:not(.card .help)').textContent=INPUT==='touch'?'Controls':'Controls: Tab'}
function menu(){toggleCard();if(INPUT==='touch')return;if(cardOpen){try{document.exitPointerLock()}catch(e){}}else root._grab()}
function toggleCard(v){cardOpen=v==null?!cardOpen:v;root.querySelectorAll('.card').forEach(c=>c.classList.toggle('hide',!cardOpen))}
function size(){R.setSize(innerWidth,innerHeight,false)}
function look(p,dx,dy){const k=p.cam.fov/75*sens;dx*=k;dy*=k;p.yaw-=dx;p.pitch=clamp(p.pitch-dy,-1.25,1.25)}

/* ---------- world ---------- */
function layer(o,n){o.traverse(c=>c.layers.set(n))}
/* ---------- realistic Staunton-style pieces (shared by board sprites and duel) ---------- */
const PH={P:1.42,R:1.5,N:1.68,B:1.74,Q:1.86,K:2.16};
function pieceMats(white){return{
 body:new THREE.MeshPhysicalMaterial({color:white?0xf1e9da:0x0d0c0f,roughness:white?.3:.28,metalness:0,clearcoat:1,clearcoatRoughness:.18}),
 gold:new THREE.MeshStandardMaterial({color:0xd4a73a,metalness:.85,roughness:.28}),
 eye:new THREE.MeshStandardMaterial({color:white?0x2a2522:0xd4a73a,metalness:.4,roughness:.3})}}
function makePiece(p){const T=p[1],M=pieceMats(p[0]==='w'),g=new THREE.Group();
 const B=[[0,0],[.5,0],[.52,.03],[.52,.08],[.47,.11],[.47,.15],[.42,.19],[.36,.22]];
 const lathe=pts=>{const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),48),M.body);g.add(m);return m};
 const mesh=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
 const ring=(r,y)=>{const t=mesh(new THREE.TorusGeometry(r,.022,10,48),M.gold,0,y,0);t.rotation.x=Math.PI/2};
 const ball=(r,y,x=0,z=0,mat=M.body)=>mesh(new THREE.SphereGeometry(r,32,20),mat,x,y,z);
 ring(.47,.13);
 if(T==='P'){lathe([...B,[.3,.26],[.24,.34],[.19,.55],[.16,.78],[.29,.83],[.3,.87],[.17,.92],[.14,.96],[0,.96]]);ball(.25,1.17);ring(.3,.85)}
 if(T==='R'){lathe([...B,[.38,.26],[.32,.34],[.28,.55],[.27,1.0],[.34,1.04],[.38,1.08],[.38,1.36],[.3,1.36],[.3,1.28],[0,1.28]]);ring(.36,1.06);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,m=mesh(new THREE.BoxGeometry(.17,.14,.08),M.body,Math.sin(a)*.34,1.42,Math.cos(a)*.34);m.rotation.y=a}}
 if(T==='B'){const pts=[...B,[.34,.26],[.26,.34],[.2,.6],[.16,.95],[.29,1.0],[.3,1.04],[.16,1.09],[.15,1.12]];
  for(let i=1;i<=16;i++){const k=i/16;pts.push([k<.5?.15+.09*Math.sin(Math.PI*k):.24*Math.cos(Math.PI*(k-.5)),1.12+.5*k])}
  lathe(pts);ball(.065,1.67);ring(.3,1.02);
  const slit=mesh(new THREE.BoxGeometry(.035,.2,.2),M.eye,0,1.42,0);slit.position.set(-.12,1.44,-.12);slit.rotation.set(0,Math.PI/4,.5)}
 if(T==='Q'){lathe([...B,[.36,.26],[.28,.36],[.21,.75],[.16,1.15],[.31,1.2],[.32,1.24],[.17,1.29],[.18,1.36],[.24,1.52],[.31,1.66],[.29,1.69],[.18,1.66],[.1,1.7],[0,1.7]]);
  ring(.32,1.22);for(let i=0;i<9;i++){const a=i/9*Math.PI*2;ball(.045,1.71,Math.sin(a)*.3,Math.cos(a)*.3,M.gold)}ball(.085,1.79)}
 if(T==='K'){lathe([...B,[.38,.26],[.3,.36],[.22,.85],[.18,1.27],[.33,1.32],[.34,1.36],[.19,1.41],[.2,1.5],[.28,1.68],[.3,1.74],[.24,1.78],[.12,1.82],[0,1.84]]);ring(.34,1.34);
  mesh(new THREE.BoxGeometry(.08,.32,.08),M.gold,0,2.0,0);mesh(new THREE.BoxGeometry(.26,.08,.08),M.gold,0,2.04,0)}
 if(T==='N'){lathe([...B,[.36,.26],[.3,.34],[.3,.4],[0,.4]]);ring(.32,.37);
  const s=new THREE.Shape(),pts=[[.20,.86],[.34,.98],[.47,1.06],[.52,1.14],[.48,1.22],[.34,1.30],[.22,1.40],[.14,1.52],[.12,1.64],[.04,1.56],[-.04,1.50],[-.16,1.46],[-.26,1.34],[-.32,1.16],[-.34,.92],[-.33,.66],[-.3,.42]];
  s.moveTo(-.3,.4);s.lineTo(.3,.4);s.splineThru([[.27,.55],[.17,.72],...pts].map(([x,y])=>new THREE.Vector2(x,y)));s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:.26,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:4,curveSegments:32});geo.translate(0,0,-.13);
  const head=new THREE.Mesh(geo,M.body);head.rotation.y=Math.PI/2;g.add(head);
  for(const sd of[-1,1]){ball(.035,1.27,sd*.19,-.22,M.eye)}
  const mane=new THREE.Mesh(new THREE.TorusGeometry(.42,.035,8,24,1.5),M.gold);mane.rotation.y=Math.PI/2;mane.position.set(0,1.02,.08);mane.rotation.x=0;g.add(mane);mane.rotation.z=.15}
 g.userData.h=PH[T];g.userData.mats=M;return g}
function sprites(px=160){if(!window.THREE)return null;try{
 const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(px,px);r.setClearColor(0,0);
 r.outputEncoding=THREE.sRGBEncoding;
 const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x6b5a48,.75));
 const k=new THREE.DirectionalLight(0xffffff,1.15);k.position.set(-3,5,6);sc.add(k);
 const rim=new THREE.DirectionalLight(0xbfe3ff,.9);rim.position.set(4,3,-5);sc.add(rim);
 const cam=new THREE.PerspectiveCamera(19,1,.1,50);cam.position.set(0,2.5,7.4);cam.lookAt(0,1.08,0);
 const out={};
 for(const c of'wb')for(const t of'KQRBNP'){const m=makePiece(c+t);m.rotation.y=t==='N'?(c==='w'?Math.PI/2-.35:-Math.PI/2+.35):.5;sc.add(m);r.render(sc,cam);out[c+t]=r.domElement.toDataURL('image/png');sc.remove(m)}
 r.dispose();r.forceContextLoss&&r.forceContextLoss();return out}catch(e){return null}}

function statue(p){const g=makePiece(p),h=g.userData.h,m=g.userData.mats.body,k=ARENA.marble(p[0]==='b');
 m.map=k.map;m.color.setHex(0xffffff);m.roughness=.24;m.clearcoat=.8;
 const gun=ARENA.gun(WEAPONS[p[1]].kind);gun.scale.setScalar(1.35);gun.position.set(.5,Math.max(.75,h*.5),-.25);g.add(gun);g.userData.gun=gun;g.userData.mat=m;
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
function viewModel(p){const g=ARENA.gun(WEAPONS[p[1]].kind,p[0]);
 g.scale.setScalar(.8);g.position.set(.17,-.165,-.42);g.rotation.y=.03;g.userData.base=g.position.clone();return g}
let marks=[],low=TOUCH,slow=0;
function world(){marks=[];scene=ARENA.build(R,AW,AD,BOXES,low)}

/* ---------- start / end ---------- */
function mkPlayer(col,piece,x,yaw,i,local){const w=WEAPONS[piece[1]];
 const cam=new THREE.PerspectiveCamera(75,1,.05,400);cam.rotation.order='YXZ';cam.layers.enable(i+1);scene.add(cam);
 const vm=viewModel(piece);layer(vm,i+1);cam.add(vm);
 const body=statue(piece);layer(body,2-i);scene.add(body);
 const eyeS=body.userData.h*.8;
 return{col,piece,w,i,local,eyeS,eye:eyeS,x,z:0,y:0,vy:0,yaw,pitch:0,hp:HP,selfDmg:0,dl:0,ammo:w.mag,nades:w.nades,cool:0,reload:0,cr:0,burst:0,burstT:0,spinV:0,spinA:0,turnHeld:0,
  cam,vm,body,hit:0,kick:0,flash:0,dead:0,hud:null,mx:0,mz:0,moving:false,sprint:false,zoom:0,
  ctl:{mx:0,my:0,turn:0,shoot:false,sprint:false,crouch:false,jump:false,reload:false,nade:false,zoom:false}}}
function start(cfg,cb){
 if(!window.THREE)return cb(Math.random()<.5?'w':'b');
 if(!root)build();onEnd=cb;CFG=Object.assign({},cfg,{def:cfg.attacker==='w'?'b':'w'});
 MODE=cfg.mode==='online'?'online':'local';NET=cfg.net||null;INPUT=TOUCH&&!mouseSeen?'touch':MODE==='local'?'keys':'pc';lockFail=0;mpos=null;
 KEY=cfg.key||'';evId=0;evs=[];lastEv=0;waitT=0;mouseDown=false;
 world();nades=[];rockets=[];fx=[];keys.clear();edge.clear();mouseZoom=false;resetTouch();
 
 const pw=mkPlayer('w',cfg.w,-13,-Math.PI/2,0,true),pb=mkPlayer('b',cfg.b,13,Math.PI/2,1,true);
 if(MODE==='online'){const me=cfg.me==='b'?pb:pw,op=me===pw?pb:pw;
  // index 0 is always the viewer: their camera sees layer 1, their body sits on layer 2
  players=[me,op];me.i=0;op.i=1;op.local=false;
  for(const p of players){p.cam.layers.disableAll();p.cam.layers.enable(0);p.cam.layers.enable(p.i+1);layer(p.vm,p.i+1);layer(p.body,2-p.i)}
  ME=me;OP=op;me.hud=root.querySelector('#hud-w');op.hud=null}
 else{players=[pw,pb];ME=null;OP=null;pw.hud=root.querySelector('#hud-w');pb.hud=root.querySelector('#hud-b')}
 ARENA.lin(scene);root.classList.toggle('solo',MODE==='online');root.classList.toggle('touch',INPUT==='touch');root.classList.toggle('two',INPUT==='touch'&&MODE==='local');root.classList.remove('vic');
 for(const p of players){if(!p.hud)continue;const o=players[1-p.i],h=p.hud;
  h.querySelector('.card h3').textContent=`${MODE==='online'?'You: ':''}${CN[p.col]} ${NAME[p.piece[1]]}`;
  h.querySelector('.card p').textContent=`${p.w.name} · ${p.w.nades} grenade${p.w.nades>1?'s':''} · ${cfg.attacker===p.col?'Attacking':'Defending'} ${cfg.square}`;
  fillHelp(p);
  h.querySelector('.me').textContent=`${MODE==='online'?'You · ':''}${CN[p.col]} ${NAME[p.piece[1]]} · ${p.w.name}`;
  h.querySelector('.foe').innerHTML=`${MODE==='online'?'Opponent · ':''}${NAME[o.piece[1]]}<i><b style="width:100%"></b></i>`;}
 root.querySelector('.endb').classList.remove('on');toggleCard(!shown);shown=true;
 if(INPUT!=='touch')root._grab();
 phase=MODE==='online'?'wait':'count';clock=0;timeLeft=TIME;endT=0;root.hidden=false;size();last=performance.now();
 cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
let win_=null,W_=null,vcam=null,vstart=0,conf=[];
function finish(win,why){if(phase==='end'||phase==='vic')return;phase='end';endT=0;mouseDown=false;
 try{document.exitPointerLock&&document.exitPointerLock()}catch(e){}
 const w=players.find(p=>p.col===win),l=players.find(p=>p.col!==win);if(!l.dead)l.dead=1e-3;W_=w;
 const e=root.querySelector('.endb');
 e.querySelector('h2').textContent=MODE==='online'?(w===ME?'You win!':`${CN[win]} ${NAME[w.piece[1]]} wins!`):`${CN[win]} ${NAME[w.piece[1]]} wins!`;
 e.querySelector('p').textContent=why+(win===CFG.attacker?` The ${CN[w.col]} ${NAME[w.piece[1]]} eats the ${CN[l.col]} ${NAME[l.piece[1]]} and takes its square.`:` The attack failed, so both pieces stay where they were.`);
 win_=win;if(NET)NET.send(dState());if(CFG.onResult)try{CFG.onResult(win)}catch(err){}}
function victory(){phase='vic';vstart=clock;root.classList.add('vic');for(const p of players)p.vm.visible=false;
 vcam=new THREE.PerspectiveCamera(55,1,.05,400);vcam.layers.enable(1);vcam.layers.enable(2);
 const geo=new THREE.PlaneGeometry(.09,.16),mats=[0xff5d8f,0xffc23d,0x2fbfa5,0x7a6cff,0xff8a3d,0xffffff].map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
 for(let i=0;i<150;i++){const m=new THREE.Mesh(geo,mats[i%6]);m.position.set(W_.x+(Math.random()-.5)*5,2+Math.random()*4.5,W_.z+(Math.random()-.5)*5);
  m.rotation.set(Math.random()*6,Math.random()*6,0);m.userData={v:1+Math.random()*1.4,s:2+Math.random()*4,ph:Math.random()*6};scene.add(m);conf.push(m)}
 setTimeout(()=>{if(phase==='vic')root.querySelector('.endb').classList.add('on')},1300)}
function dance(p,t){const b=p.body,cyc=t%2.6;
 b.position.set(p.x,Math.abs(Math.sin(t*6.5))*.42,p.z);b.rotation.z=Math.sin(t*9)*.16;
 b.rotation.y=cyc<1.3?p.yaw+cyc/1.3*Math.PI*2:p.yaw+Math.sin(t*8)*.55;
 if(cyc>=1.3)b.position.x=p.x+Math.sin(t*4.8)*.35;
 b.scale.set(1,1+Math.sin(t*13)*.06,1);b.userData.mat.emissive.setHex(0)}
function close(){if(phase!=='vic')return;cancelAnimationFrame(raf);root.hidden=true;phase='off';conf=[];root.classList.remove('vic');
 scene.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose()});scene=null;
 const cb=onEnd;onEnd=null;cb&&cb(win_)}

/* ---------- combat ---------- */
const hgt=p=>p.body.userData.h*(1-.3*p.cr)+.05;
function hitFx(from,n){if(!from||!from.hud)return;const hm=from.hud.querySelector('.hm');hm.classList.remove('on');void hm.offsetWidth;hm.classList.add('on');
 const pop=document.createElement('div');pop.className='pop';pop.textContent=n;from.hud.appendChild(pop);setTimeout(()=>pop.remove(),700)}
function damage(p,n,from){if(phase!=='fight'||n<=0)return;
 if(MODE==='online'){if(p===ME){ME.selfDmg+=n}else{ME.dl+=n;hitFx(ME,n);OP.hit=.25}return}
 p.hp=Math.max(0,p.hp-n);p.hit=.25;if(from&&from!==p)hitFx(from,n);
 if(p.hp<=0){const o=players[1-p.i];finish(o.col,from===p?`The ${NAME[p.piece[1]]} blew itself up!`:`${CN[o.col]} took out the ${NAME[p.piece[1]]}.`)}}
function tracer(x0,y0,z0,x1,y1,z1,c,life=.09){const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1)]);
 const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:true}));l.material.toneMapped=false;scene.add(l);fx.push({o:l,t:life,max:life,op:.8});flash(x0,y0,z0,6);
 if(c!==TC[1]){const n=face(x1,y1,z1);if(n)ARENA.impact(scene,fx,marks,x1,y1,z1,n)}}
function flash(x,y,z,i){const b=scene.userData.boom;b.position.set(x,y+.15,z);b.intensity=Math.max(b.intensity,i)}
function face(x,y,z){if(y<.05)return[0,1,0];const e=.06;for(const b of SOLID){if(y>Math.min(b.h,3.3)||x<b.x0-e||x>b.x1+e||z<b.z0-e||z>b.z1+e)continue;
  if(Math.abs(x-b.x0)<e)return[-1,0,0];if(Math.abs(x-b.x1)<e)return[1,0,0];if(Math.abs(z-b.z0)<e)return[0,0,-1];if(Math.abs(z-b.z1)<e)return[0,0,1]}return null}
const TC=[0xfff3a0,0xff5050,0xbff4ff];
function pushEv(a){if(MODE!=='online')return;evs.push({t:clock,a:[++evId,...a.map(r2)]})}
function fire(p){const o=players[1-p.i],w=p.w;p.ammo--;p.kick=w.rocket||w.kind==='sniper'?1.6:1;p.flash=.05;
 const[fx_,fz_]=fwd(p.yaw),mx=p.x+fx_*.6+Math.cos(p.yaw)*.25,mzz=p.z+fz_*.6-Math.sin(p.yaw)*.25,y0=p.eye;
 if(w.rocket){const sl=Math.tan(p.pitch);launchRocket(mx,y0-.2,mzz,fx_,fz_,sl,p,false);pushEv([2,mx,y0-.2,mzz,fx_,fz_,sl]);return}
 let sp=w.spread;if(w.moveSpread)sp=p.moving||p.y>0?w.moveSpread*(p.sprint?2:1):0;
 const mult=(p.cr>.5?.5:1)*(w.moveSpread?1:(p.sprint?1.8:1)*(p.moving?1.25:1)*(p.y>0?1.4:1));let total=0;
 for(let k=0;k<w.pellets;k++){const a=p.yaw+(Math.random()*2-1)*sp*mult,pt=p.pitch+(Math.random()*2-1)*sp*mult*.7,[dx,dz]=fwd(a),sl=Math.tan(clamp(pt,-1.4,1.4));
  const tw=rayWall3(p.x,p.z,dx,dz,y0,sl);let th=o.dead?Infinity:rayCircle(p.x,p.z,dx,dz,o.x,o.z,o.cr>.5?.4:.52);
  if(th<Infinity){const yh=y0+sl*th;if(yh<o.y-.05||yh>o.y+hgt(o))th=Infinity}
  const hit=th<tw&&th<w.range,t=Math.min(tw,th,w.range);
  if(hit)total+=w.dmg;
  const kind=w.kind==='sniper'?2:hit?1:0,ex=p.x+dx*t,ey=y0+sl*t,ez=p.z+dz*t;
  tracer(mx,y0-.2,mzz,ex,ey,ez,TC[kind],kind===2?.3:.09);pushEv([0,mx,y0-.2,mzz,ex,ey,ez,kind])}
 if(total)damage(o,total,p)}
function launchRocket(x,y,z,dx,dz,sl,owner,cosmetic){const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0x2a3118,roughness:.6});
 const body=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.5,10),mat);body.rotation.x=Math.PI/2;g.add(body);
 const nose=new THREE.Mesh(new THREE.ConeGeometry(.08,.22,10),mat);nose.rotation.x=-Math.PI/2;nose.position.z=-.35;g.add(nose);
 const glow=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),new THREE.MeshBasicMaterial({color:0xffa52a}));glow.position.z=.3;g.add(glow);
 g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.y=Math.atan2(-dx,-dz);g.rotation.x=Math.atan(sl);scene.add(g);rockets.push({x,z,y,dx,dz,sl,d:0,m:g,owner,cosmetic})}
function throwNade(p){p.nades--;const[fx_,fz_]=fwd(p.yaw),x=p.x+fx_*.6,z=p.z+fz_*.6,y=p.eye-.1,vx=fx_*11+p.mx,vy=4.6+Math.sin(p.pitch)*7,vz=fz_*11+p.mz;
 spawnNade(x,y,z,vx,vy,vz,p,false);pushEv([1,x,y,z,vx,vy,vz])}
function spawnNade(x,y,z,vx,vy,vz,owner,cosmetic){const m=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),new THREE.MeshStandardMaterial({color:0x141d0e,roughness:.55,metalness:.3}));
 m.position.set(x,y,z);scene.add(m);nades.push({x,y,z,vx,vy,vz,t:1.7,m,owner,cosmetic})}
function blow(n,rad=4.5,max=85){const y=Math.max(n.y,.3);ARENA.blast(scene,fx,marks,n.x,y,n.z,rad);flash(n.x,y+.6,n.z,40);
 if(n.cosmetic)return;
 for(const p of players){const dx=p.x-n.x,dz=p.z-n.z,d=Math.hypot(dx,dz),de=Math.max(0,d-.55);if(de>rad)continue;let dmg=max*(1-de/rad);
  if(d>.01&&rayWall(n.x,n.z,dx/d,dz/d)<d)dmg*=.35;if(p===n.owner)dmg*=.5;damage(p,Math.round(dmg),n.owner)}}
function inBox(x,z,y){for(const b of SOLID)if(x>b.x0-.14&&x<b.x1+.14&&z>b.z0-.14&&z<b.z1+.14&&y<b.h)return true;return false}
function playEv(a){const[,t,...v]=a;
 if(t===0)tracer(v[0],v[1],v[2],v[3],v[4],v[5],TC[v[6]]||TC[0],v[6]===2?.3:.09);
 if(t===1)spawnNade(v[0],v[1],v[2],v[3],v[4],v[5],OP,true);
 if(t===2)launchRocket(v[0],v[1],v[2],v[3],v[4],v[5],OP,true);
 if(t===0||t===2)OP.flash=.05}

/* ---------- input + simulation ---------- */
function gather(p){const c=p.ctl;
 if(INPUT!=='touch'){const K=INPUT==='keys'?LKEYS[p.col]:NKEYS,h=a=>K[a].some(k=>keys.has(k))?1:0,e=a=>K[a].some(k=>edge.has(k));
  c.my=h('f')-h('b');c.mx=h('sr')-h('sl');c.turn=h('tl')-h('tr');c.shoot=!!h('shoot')||(mouseDown&&(INPUT==='pc'||p===players[0]));c.sprint=!!h('sprint');c.crouch=!!h('crouch');
  c.zoom=!!h('zoom')||(mouseZoom&&(INPUT==='pc'||p===players[0]));
  c.jump=e('jump');c.reload=e('reload');c.nade=e('nade')}
 else{const tch=TCH[ME?0:p.i],j=tch.joy;c.mx=j?j.dx:0;c.my=j?-j.dy:0;c.turn=0;c.sprint=tch.sprint&&c.my>.15;c.crouch=tch.crouch;c.shoot=tch.fire.size>0||tch.edges.has('fire');
  c.zoom=tch.zoom;c.jump=tch.edges.has('jump');c.reload=tch.edges.has('reload');c.nade=tch.edges.has('nade');tch.edges.clear()}}
function update(p,dt){const o=players[1-p.i],c=p.ctl;
 if(p.dead){p.zoom=0;p.dead=Math.min(1,p.dead+dt*2);return}
 const live=phase==='fight';
 p.turnHeld=c.turn?p.turnHeld+dt:0;
 if(live)p.yaw+=c.turn*(1.1+Math.min(p.turnHeld/.35,1)*1.9)*dt;
 const crouch=c.crouch;p.cr+=((crouch?1:0)-p.cr)*Math.min(1,dt*12);
 const spun=p.w.spin&&p.spinV>.3;p.zoom+=((live&&c.zoom&&p.reload<=0?1:0)-p.zoom)*Math.min(1,dt*14);p.sprint=live&&c.sprint&&!crouch&&c.my>0&&!spun&&!c.zoom;
 const sp=(crouch?2.6:p.sprint?8.5:5.2)*(spun?.55:1),[fx_,fz_]=fwd(p.yaw);let vx=fx_*c.my+Math.cos(p.yaw)*c.mx,vz=fz_*c.my-Math.sin(p.yaw)*c.mx;const L=Math.hypot(vx,vz);
 if(L>1){vx/=L;vz/=L}p.moving=L>.05;p.mx=live?vx*sp:0;p.mz=live?vz*sp:0;
 if(live){p.x+=p.mx*dt;p.z+=p.mz*dt;push(p,.45);
  const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(d<.9&&d>1e-4&&!o.dead){p.x=o.x+dx/d*.9;p.z=o.z+dz/d*.9}
  if(c.jump&&p.y<=0)p.vy=7.4}
 p.vy-=21*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0}
 // aim help: keys-only players get yaw + automatic pitch; touch players get gentle help; mouse players aim themselves
 if(live&&!o.dead&&INPUT!=='pc'&&!p.mouse){const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz),ta=Math.atan2(-dx,-dz);let diff=((ta-p.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const vis=rayWall(p.x,p.z,dx/d,dz/d)>d,tp=Math.atan2(o.y+hgt(o)*.55-p.eye,d);
  if(Math.abs(diff)<(INPUT==='touch'?.12:.14)&&vis){p.yaw+=diff*Math.min(1,dt*(c.shoot?6:2.5));p.pitch+=(tp-p.pitch)*Math.min(1,dt*(INPUT==='keys'?8:c.shoot?4:1.5))}
  else if(INPUT==='keys')p.pitch+=(0-p.pitch)*Math.min(1,dt*4)}
 p.cool-=dt;
 if(p.reload>0){p.reload-=dt;if(p.reload<=0)p.ammo=p.w.mag}
 if(live){const w=p.w,trig=c.shoot;
  if(c.reload&&p.reload<=0&&p.ammo<w.mag)p.reload=w.reload;
  if(w.spin){p.spinV=trig&&p.reload<=0?Math.min(1,p.spinV+dt/w.spin):Math.max(0,p.spinV-dt/w.spin*1.5);p.spinA+=p.spinV*dt*40}
  if(p.burst>0){p.burstT-=dt;if(p.ammo<=0)p.burst=0;else if(p.burstT<=0){fire(p);p.burst--;p.burstT=.08}}
  else if(trig&&p.cool<=0&&p.reload<=0&&(!w.spin||p.spinV>=1)){
   if(p.ammo>0){p.cool=1/w.rate;fire(p);if(w.burst){p.burst=w.burst-1;p.burstT=.08}}else p.reload=w.reload}
  if(c.nade&&p.nades>0)throwNade(p)}
 p.eye=p.y+p.eyeS*(1-.38*p.cr);p.hit=Math.max(0,p.hit-dt);p.kick=Math.max(0,p.kick-dt*9);p.flash-=dt}
const lerpA=(a,b,k)=>{let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*k};
function remote(dt){const rs=NET&&NET.remote(),o=OP;
 if(!rs)return null;
 if(phase==='fight'||phase==='count'||phase==='wait'){const k=Math.min(1,dt*14);
  o.x+=(rs.x-o.x)*k;o.z+=(rs.z-o.z)*k;o.y+=(rs.y-o.y)*k;o.yaw=lerpA(o.yaw,rs.yw,k);o.cr=rs.cr;o.spinA+=(rs.sp||0)*dt*40;
  if(Math.hypot(rs.x-o.x,rs.z-o.z)>4){o.x=rs.x;o.z=rs.z}}
 o.eye=o.y+o.eyeS*(1-.38*o.cr);
 const hp=Math.min(rs.hp,HP-ME.dl-(rs.sd||0));o.hp=Math.max(0,hp);
 if(rs.dead&&!o.dead)o.dead=1e-3;if(o.dead)o.dead=Math.min(1,o.dead+dt*2);o.hit=Math.max(0,o.hit-dt);o.flash-=dt;
 if(Array.isArray(rs.ev))for(const a of rs.ev){if(Array.isArray(a)&&a[0]>lastEv){lastEv=a[0];if(phase==='fight')playEv(a)}}
 return rs}
function dState(){const p=ME;evs=evs.filter(e=>clock-e.t<1.2).slice(-12);
 return{k:KEY,x:r2(p.x),z:r2(p.z),y:r2(p.y),yw:r2(p.yaw),cr:r2(p.cr),sp:r2(p.spinV),hp:Math.round(p.hp),dl:p.dl,sd:p.selfDmg,dead:p.dead?1:0,ev:evs.map(e=>e.a)}}
function draw(p,t){const b=p.body;b.position.set(p.x,p.y,p.z);b.rotation.set(0,p.yaw,0);b.scale.set(1,1-.3*p.cr,1);
 if(phase==='vic'&&p===W_){dance(p,t-vstart);return}
 if(p.dead){b.rotation.z=p.dead*1.45;b.position.y=p.dead*.3}
 b.userData.mat.emissive.setHex(p.hit>.12?0xff2020:0x000000);
 const c=p.cam;c.position.set(p.x,p.eye,p.z);c.rotation.set(p.pitch,p.yaw,0);
 const snipe=p.w.kind==='sniper',scoped=snipe&&p.zoom>.6&&phase==='fight',wide=p.sprint?84:75;c.fov+=(wide+((snipe?17:46)-wide)*p.zoom-c.fov)*.35;
 const vm=p.vm,bs=vm.userData.base,bob=p.moving&&phase==='fight'&&p.y<=0?Math.sin(t*(p.sprint?16:10))*.012:0;
 if(phase!=='vic')vm.visible=!scoped;if(p.hud)p.hud.classList.toggle('scoped',scoped);
 vm.position.set(bs.x*(1-p.zoom*.93),bs.y+p.zoom*.045+bob-(p.reload>0?.18:0)-(p.sprint?.05:0),bs.z+p.kick*.07);{const q=b.userData.gun.userData;q.fl.visible=p.flash>0;if(q.spin)q.spin.rotation.z=p.spinA}vm.rotation.x=p.kick*.12+(p.reload>0?-.6:0);vm.rotation.z=p.sprint?.35:0;
 vm.userData.fl.visible=p.flash>0;if(vm.userData.spin)vm.userData.spin.rotation.z=p.spinA;if(vm.userData.war)vm.userData.war.visible=p.ammo>0&&p.reload<=0;
 const h=p.hud;if(!h)return;const o=players[1-p.i];
 h.querySelector('.hpb span').textContent=Math.ceil(p.hp);h.querySelector('.hpb b').style.width=p.hp/HP*100+'%';h.querySelector('.hpb').classList.toggle('low',p.hp<50);
 h.querySelector('.foe b').style.width=o.hp/HP*100+'%';
 h.querySelector('.am').innerHTML=`<b>${p.ammo}</b> / ${p.w.mag}${p.w.rocket?' rocket':''}<small>Grenades ${p.nades}</small>`;
 const rl=h.querySelector('.rl');rl.classList.toggle('on',p.reload>0);if(p.reload>0)rl.firstChild.style.width=(1-p.reload/p.w.reload)*100+'%';
 h.querySelector('.chips').innerHTML=(p.cr>.5?'<span>Crouching</span>':'')+(p.sprint?'<span>Sprinting</span>':'')+(p.w.spin&&p.spinV>0&&p.spinV<1?'<span>Spinning up</span>':'')+(p.w.moveSpread&&!p.moving&&p.y<=0&&phase==='fight'?'<span>Steady aim</span>':'')+(p.ammo===0&&p.reload<=0?'<span>Reload!</span>':'');
 h.querySelector('.vig').classList.toggle('on',p.hit>.15)}
function loop(now){raf=requestAnimationFrame(loop);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;clock+=dt;
 let rs=null;
 if(MODE==='online'){rs=remote(dt);
  if(phase==='wait'){waitT+=dt;ME.hud.querySelector('.big3').textContent=rs?'':'Waiting for opponent…';if(rs){phase='count';clock=0}}}
 if(phase==='count'){const left=3.5-clock;for(const p of players)if(p.hud){p.hud.querySelector('.big3').textContent=left>0?Math.ceil(left):'';}if(cardOpen&&left<1)toggleCard(false);
  if(left<=0){phase='fight';for(const p of players)if(p.hud){const b=p.hud.querySelector('.big3');b.textContent='Fight!';setTimeout(()=>{if(b.textContent==='Fight!')b.textContent=''},700)}}}
 const lp=MODE==='online'?[ME]:players;
 for(const p of lp)gather(p);
 if(INPUT!=='touch'){const live=phase==='count'||phase==='fight';root.querySelector('.lockp').classList.toggle('on',!locked&&lockFail<3&&live&&!cardOpen);
  // no mouse lock: holding the pointer near an edge keeps turning, so a full circle always works
  if(!locked&&mpos&&live&&!cardOpen){const p=ME||players[0],e=.14,ax=mpos[0]<e?mpos[0]/e-1:mpos[0]>1-e?1-(1-mpos[0])/e:0;look(p,ax*2.6*dt/sens,0)}}
 for(const p of lp)update(p,dt);
 if(MODE==='online'){
  ME.hp=Math.max(0,HP-(rs?rs.dl||0:ME._rdl||0)-ME.selfDmg);if(rs)ME._rdl=Math.max(ME._rdl||0,rs.dl||0);
  if(ME._lastHp!=null&&ME.hp<ME._lastHp)ME.hit=.25;ME._lastHp=ME.hp;
  if(phase==='fight'){
   if(ME.hp<=0&&!ME.dead)ME.dead=1e-3;
   const out=NET.outcome&&NET.outcome(),md=!!ME.dead,od=!!(rs&&rs.dead);
   if(out)finish(out,'');
   else if(md||od){const win=md&&od?CFG.def:md?OP.col:ME.col;finish(win,md&&od?'Both went down, so the defender holds.':md?`The ${NAME[OP.piece[1]]} took you out.`:`You took out the ${NAME[OP.piece[1]]}.`)}
   else{timeLeft-=dt;if(timeLeft<=0){timeLeft=0;waitT+=dt;
    if(ME.col===CFG.attacker||waitT>4){const win=ME.hp===OP.hp?CFG.def:ME.hp>OP.hp?ME.col:OP.col;finish(win,ME.hp===OP.hp?'Time ran out with equal health, so the defender holds.':'Time ran out. Most health left wins.')}}}}
  NET.send(dState())}
 else if(phase==='fight'){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;const[a,b]=players;
  finish(a.hp===b.hp?CFG.def:a.hp>b.hp?'w':'b',a.hp===b.hp?'Time ran out with equal health, so the defender holds.':'Time ran out. Most health left wins.')}}
 if(phase==='end'||phase==='vic')endT+=dt;
 if(phase==='end'&&endT>1.1)victory();
 if(phase==='vic')for(const m of conf){m.position.y-=m.userData.v*dt;m.position.x+=Math.sin(clock*2+m.userData.ph)*dt*.4;m.rotation.x+=m.userData.s*dt;m.rotation.y+=m.userData.s*.7*dt;if(m.position.y<0)m.position.y=5.5}
 for(const n of nades.slice()){n.t-=dt;n.vy-=16*dt;
  const nx=n.x+n.vx*dt;if(inBox(nx,n.z,n.y)){n.vx*=-.5}else n.x=nx;
  const nz=n.z+n.vz*dt;if(inBox(n.x,nz,n.y)){n.vz*=-.5}else n.z=nz;
  n.y+=n.vy*dt;if(n.y<.14){n.y=.14;n.vy*=-.4;n.vx*=.7;n.vz*=.7}
  n.m.position.set(n.x,n.y,n.z);if(n.t<=0){scene.remove(n.m);nades.splice(nades.indexOf(n),1);blow(n)}}
 for(const r of rockets.slice()){const step=26*dt,tgt=players.find(p=>p!==r.owner),tw=rayWall3(r.x,r.z,r.dx,r.dz,r.y,r.sl);
  let th=!tgt||tgt.dead?Infinity:rayCircle(r.x,r.z,r.dx,r.dz,tgt.x,tgt.z,.55);if(th<Infinity){const yh=r.y+r.sl*th;if(yh<tgt.y-.2||yh>tgt.y+hgt(tgt)+.2)th=Infinity}
  const t=Math.min(tw,th);if(t<=step||r.d>60){const k=Math.max(0,Math.min(t,step)-.05);r.x+=r.dx*k;r.z+=r.dz*k;r.y+=r.sl*k;scene.remove(r.m);rockets.splice(rockets.indexOf(r),1);blow(r,4,130);continue}
  r.x+=r.dx*step;r.z+=r.dz*step;r.y+=r.sl*step;r.d+=step;r.m.position.set(r.x,r.y,r.z);
  ARENA.puff(scene,fx,r.x-r.dx*.4,r.y,r.z-r.dz*.4,{tex:'smoke',color:0xd8d4cc,op:.55,s0:.2,s1:.8,life:.7,vy:.3})}
 {const b=scene.userData.boom;b.intensity*=Math.exp(-dt*16);if(b.intensity<.02)b.intensity=0}
 for(const e of fx.slice()){e.t-=dt;const k=Math.max(0,e.t/e.max);e.o.material.opacity=k*(e.op||1);
  if(e.sprite){e.o.scale.setScalar(e.s1+(e.s0-e.s1)*k*k);if(e.g)e.vy-=e.g*dt;e.o.position.x+=(e.vx||0)*dt;e.o.position.y=Math.max(.03,e.o.position.y+(e.vy||0)*dt);e.o.position.z+=(e.vz||0)*dt}
  if(e.t<=0){scene.remove(e.o);if(!e.sprite)e.o.geometry.dispose();e.o.material.dispose();fx.splice(fx.indexOf(e),1)}}
 // slow graphics card: drop sharpness first, then shadows
 if(phase==='fight'||phase==='count'){slow=raw>.034?slow+raw:Math.max(0,slow-raw*2);if(slow>2.5){slow=0;if(R.getPixelRatio()>.8){R.setPixelRatio(Math.max(.75,R.getPixelRatio()*.75));size()}else if(scene.userData.sun.castShadow)scene.userData.sun.castShadow=false}}
 edge.clear();
 const m=Math.floor(timeLeft/60),s=Math.floor(timeLeft%60);root.querySelector('.timer').textContent=m+':'+String(s).padStart(2,'0');
 const W=R.domElement.width,H=R.domElement.height,pr=R.getPixelRatio();
 if(phase==='vic'){for(const p of players)draw(p,clock);const a=(clock-vstart)*.5,[dx,dz]=fwd(W_.yaw+a);
  vcam.position.set(clamp(W_.x+dx*3.8,-AW+.4,AW-.4),3.4,clamp(W_.z+dz*3.8,-AD+.4,AD-.4));vcam.lookAt(W_.x,W_.body.userData.h*.5,W_.z);
  vcam.aspect=W/H;vcam.updateProjectionMatrix();R.setViewport(0,0,W/pr,H/pr);R.setScissor(0,0,W/pr,H/pr);R.render(scene,vcam);return}
 if(MODE==='online'){for(const p of players)draw(p,clock);ME.cam.aspect=W/H;ME.cam.updateProjectionMatrix();R.setViewport(0,0,W/pr,H/pr);R.setScissor(0,0,W/pr,H/pr);R.render(scene,ME.cam);return}
 for(const p of players){draw(p,clock);p.cam.aspect=(W/2)/H;p.cam.updateProjectionMatrix();R.setViewport(p.i*W/2/pr,0,W/2/pr,H/pr);R.setScissor(p.i*W/2/pr,0,W/2/pr,H/pr);R.render(scene,p.cam)}}
window.FPS={_dbg:()=>players,_ph:()=>phase,sprites,makePiece,start,WEAPONS,HELP,TOUCH,NAME};
})();
