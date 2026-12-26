/* Online play for the hosted copy of Mini chess (no accounts, no server of your own).
   - A public message service carries moves and keeps the latest game, so a player who was away catches up.
   - During duels the two devices talk directly (WebRTC) when their networks allow it, and fall back to the message service.
   Everyone who opens the same address is in the same game. Add #name to the address for a separate game.
   Same calls as the Claude "room" the game was written for, plus saveGame / onGame. */
(function(){
const SERVERS=window.MCHESS_SERVERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const ICE=window.MCHESS_ICE||[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const code=()=>((location.hash||'').slice(1).toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40))||'main';
const rnd=()=>{const a=new Uint8Array(8);crypto.getRandomValues(a);return[...a].map(x=>(x%36).toString(36)).join('')};
function open(){
 if(!window.mqtt)return null;
 const site=(location.host||'local').replace(/[^a-zA-Z0-9.-]/g,'-'),ROOT=`minichess-duel/v1/${site}/${code()}`;
 let id;try{id=sessionStorage.getItem('dc_peer');if(!/^[a-z0-9]{8}$/.test(id||'')){id=rnd();sessionStorage.setItem('dc_peer',id)}}catch(e){id=rnd()}
 const epoch=Date.now();let seq=0,me={},snap=[],dirty=false,lastSend=0,lastSlow=0,timer=null,game=null,known=false;
 const peers=new Map(),hs=new Set(),cs=new Set(),gs=new Set(),links=new Map(),T=new TextDecoder();
 const mk=(peer,presence,mine,t)=>Object.freeze({peer,by:null,isMe:mine,sameTab:mine,kind:'viewer',guest:false,presence:Object.freeze(presence),updatedAt:t||Date.now()});
 const changed=()=>{snap=Object.freeze([mk(id,Object.assign({},me),true),...[...peers].map(([k,v])=>mk(k,v.p,false,v.t))]);for(const h of[...hs])h({peers:snap,joined:[],left:[],updated:[]})};
 const conns=SERVERS.map(url=>{const c=mqtt.connect(url,{clientId:'mc_'+id+'_'+rnd(),clean:true,keepalive:20,reconnectPeriod:2500,connectTimeout:10000});
  c.on('connect',()=>{c.subscribe([ROOT+'/game',ROOT+'/p/+',ROOT+'/s/'+id],{qos:1},()=>{send(true);
    // saved game arrives within moments of subscribing; only after that may this device save its own copy
    setTimeout(()=>{known=true;if(game)put(c)},2500)});status()});
  c.on('close',status);c.on('error',()=>{});
  c.on('message',(topic,buf)=>{let s;try{s=T.decode(buf)}catch(e){return}if(s.length>12000)return;
   const k=topic.slice(ROOT.length+1);
   if(k==='game'){for(const g of[...gs])g(s);return}
   let m;try{m=JSON.parse(s)}catch(e){return}if(!m||typeof m!=='object')return;
   if(k.startsWith('p/'))heard(k.slice(2),m);else if(k==='s/'+id)signal(m)});
  return c});
 const up=()=>conns.some(c=>c.connected);let was=null;
 function status(){const u=up();if(u!==was){was=u;for(const h of[...cs])h(u)}}
 const put=c=>{if(c.connected)c.publish(ROOT+'/game',game,{qos:1,retain:true})};
 function heard(pid,m){if(pid===id||!/^[a-z0-9]{8}$/.test(pid))return;
  if(m.bye){if(peers.has(pid)&&m.e>=peers.get(pid).e){drop(pid)}return}
  if(typeof m.e!=='number'||typeof m.s!=='number'||!m.p||typeof m.p!=='object')return;
  const o=peers.get(pid);if(!o&&peers.size>=12)return;if(o&&(m.e<o.e||(m.e===o.e&&m.s<=o.s)))return;
  peers.set(pid,{e:m.e,s:m.s,p:m.p,t:Date.now()});if(!o){send(true);if(id<pid)call(pid)}changed()}
 function drop(pid){peers.delete(pid);const l=links.get(pid);if(l){links.delete(pid);try{l.pc.close()}catch(e){}}changed()}
 /* direct link between two devices */
 const say=(to,d)=>{const s=JSON.stringify(Object.assign({f:id},d));for(const c of conns)if(c.connected)c.publish(ROOT+'/s/'+to,s,{qos:1})};
 function mkLink(pid,n){const old=links.get(pid);if(old)try{old.pc.close()}catch(e){}
  const pc=new RTCPeerConnection({iceServers:ICE}),l={pc,n,dc:null,at:Date.now()};links.set(pid,l);return l}
 function wire(l){l.dc.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>12000)return;let m;try{m=JSON.parse(e.data)}catch(x){return}if(m&&m.i)heard(m.i,m)}}
 const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,2000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
 async function call(pid){if(!window.RTCPeerConnection)return;try{const l=mkLink(pid,rnd());l.dc=l.pc.createDataChannel('g',{ordered:false,maxRetransmits:0});wire(l);
   await l.pc.setLocalDescription(await l.pc.createOffer());await gathered(l.pc);if(links.get(pid)===l)say(pid,{n:l.n,o:l.pc.localDescription.sdp})}catch(e){}}
 async function signal(m){if(!window.RTCPeerConnection||typeof m.f!=='string'||!/^[a-z0-9]{8}$/.test(m.f)||typeof m.n!=='string')return;try{const l0=links.get(m.f);
   if(typeof m.o==='string'){if(id<m.f||(l0&&l0.n===m.n))return;const l=mkLink(m.f,m.n);l.pc.ondatachannel=e=>{l.dc=e.channel;wire(l)};
    await l.pc.setRemoteDescription({type:'offer',sdp:m.o});await l.pc.setLocalDescription(await l.pc.createAnswer());await gathered(l.pc);say(m.f,{n:m.n,a:l.pc.localDescription.sdp})}
   else if(typeof m.a==='string'&&l0&&l0.n===m.n&&l0.pc.signalingState==='have-local-offer')await l0.pc.setRemoteDescription({type:'answer',sdp:m.a})}catch(e){}}
 const direct=pid=>{const l=links.get(pid);return!!(l&&l.dc&&l.dc.readyState==='open')};
 /* sending: board changes at once, duel state about 30 times a second (15 through the message service) */
 function send(all){const now=Date.now(),s=JSON.stringify({i:id,e:epoch,s:++seq,p:me});dirty=false;lastSend=now;
  let need=all||!peers.size;for(const pid of peers.keys()){if(direct(pid)){try{links.get(pid).dc.send(s)}catch(e){need=true}}else need=true}
  if(all||(need&&now-lastSlow>=64)||now-lastSlow>1000){lastSlow=now;for(const c of conns)if(c.connected)c.publish(ROOT+'/p/'+id,s)}
  else if(need)dirty=true}
 function kick(){dirty=true;if(timer)return;timer=setTimeout(()=>{timer=null;if(dirty){send(false);if(dirty)kick()}},Math.max(0,33-(Date.now()-lastSend)))}
 setInterval(()=>{const now=Date.now();if(now-lastSlow>2500)send(true);
  for(const[pid,o]of[...peers]){if(now-o.t>12000)drop(pid);else if(id<pid&&!direct(pid)&&now-((links.get(pid)||{}).at||0)>15000)call(pid)}},1000);
 addEventListener('pagehide',()=>{const s=JSON.stringify({bye:1,e:epoch});for(const c of conns)if(c.connected)c.publish(ROOT+'/p/'+id,s)});
 addEventListener('pageshow',e=>{if(e.persisted)send(true)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){for(const c of conns)if(!c.connected)c.reconnect();send(true)}});
 addEventListener('hashchange',()=>location.reload());
 changed();
 return{peers:()=>snap,connected:up,direct,
  presence:async patch=>{const n=Object.assign({},me,patch);for(const k in patch)if(patch[k]===null)delete n[k];
   const big=n.g!==me.g||n.seat!==me.seat;me=n;changed();if(big)send(true);else if('d' in patch)kick()},
  onPeers:h=>{hs.add(h);setTimeout(()=>h({peers:snap,joined:snap,left:[],updated:[]}),0);return()=>hs.delete(h)},
  onConnection:h=>{cs.add(h);setTimeout(()=>h(up()),0);return()=>cs.delete(h)},
  onGame:h=>{gs.add(h);return()=>gs.delete(h)},
  saveGame:s=>{if(s===game)return;game=s;if(known)for(const c of conns)put(c)},
  resave:()=>{if(game&&known)for(const c of conns)put(c)}}}
window.NetRoom={open,code};
})();
