// 서버와 이어 주는 부분. 게임 본체는 이 연결을 통해 같은 방 사람을 봅니다.
window.STANDALONE=true;
(()=>{let ws=null,up=false,wait=500;const R={};const send=o=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))};
 const mk=name=>{const r={ps:new Map(),me:{},ls:[],dirty:false,joined:false,ok:null,no:null};const snap=()=>{r.list=[...r.ps].map(([id,p])=>({peer:id,by:null,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:p,updatedAt:0}));if(r.id)r.list.push({peer:r.id,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:r.me,updatedAt:0})};r.list=[];r.fire=()=>{snap();for(const f of r.ls)f({peers:r.list,joined:[],left:[],updated:[]})};
  r.api={name,peers:()=>r.list,presence:async q=>{const n={...r.me,...q};for(const k in n)if(n[k]===null)delete n[k];if(new TextEncoder().encode(JSON.stringify(n)).length>4096)throw{code:'invalid_argument'};r.me=n;r.dirty=true;snap()},onPeers:f=>{r.ls.push(f);queueMicrotask(()=>r.fire());return()=>{r.ls=r.ls.filter(x=>x!=f)}},connected:()=>up&&r.joined,leave:async()=>{send({t:'leave',r:name});r.ls=[];delete R[name]}};return R[name]=r};
 const lobby=mk('lobby');let first;const ready=new Promise(r=>first=r);
 lobby.api.join=name=>new Promise((ok,no)=>{const r=R[name]||mk(name);r.ok=()=>ok(r.api);r.no=()=>{delete R[name];no({code:'limit_reached'})};r.id=lobby.id;if(up)send({t:'join',r:name});setTimeout(()=>{if(!r.joined&&r.no)r.no()},10000)});
 const open=()=>{ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/ws');ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){up=true;wait=500;for(const n in R){R[n].id=m.id;R[n].ps.clear();R[n].joined=false;send({t:'join',r:n})}return}const r=R[m.r];if(!r)return;if(m.no){r.no&&r.no();return}if(m.all){r.joined=true;r.no=null;m.all.forEach(([i,p])=>r.ps.set(i,p));r.dirty=true;r.ok&&r.ok();r.ok=null;if(m.r=='lobby')first()}else if(m.x)r.ps.delete(m.x);else if(m.u)r.ps.set(m.u,m.p);r.fire()};
  ws.onclose=()=>{up=false;for(const n in R)R[n].joined=false;setTimeout(open,wait);wait=Math.min(8000,wait*1.8)};ws.onerror=()=>{}};open();
 // 바뀐 상태를 초당 최대 20번 보냄
 setInterval(()=>{for(const n in R){const r=R[n];if(r.dirty&&r.joined){r.dirty=false;send({t:'p',r:n,p:r.me})}}},50);
 window.claude={use:async n=>{if(n!='room')return null;await ready;return lobby.api}}})();
