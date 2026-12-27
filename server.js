// 게임 파일을 보여 주고, 같은 방 사람들끼리 신호를 이어 주는 서버
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const TYPE={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg'};
// 이 목록에 있는 파일만 공개합니다
const FILES=['index.html','style.css','link.js','sim.js','art.js','audio.js','net.js','view.js','ui.js','map.json','base.jpg'];
const cache={};for(const f of FILES){const raw=fs.readFileSync(path.join(__dirname,f)),ext=path.extname(f);cache['/'+f]={raw,gz:ext=='.jpg'?null:zlib.gzipSync(raw),type:TYPE[ext],tag:'"'+crypto.createHash('sha1').update(raw).digest('hex').slice(0,16)+'"'}}cache['/']=cache['/index.html'];
const server=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u=='/health'){r.end('ok');return}const f=cache[u];if(!f||q.method!='GET'&&q.method!='HEAD'){r.writeHead(404);r.end('not found');return}
 const h={'content-type':f.type,etag:f.tag,'cache-control':'no-cache','x-content-type-options':'nosniff'};if(q.headers['if-none-match']==f.tag){r.writeHead(304,h);r.end();return}const gz=f.gz&&/gzip/.test(q.headers['accept-encoding']||'');if(gz)h['content-encoding']='gzip';r.writeHead(200,h);r.end(q.method=='HEAD'?undefined:gz?f.gz:f.raw)});
const MAX_ALL=400,MAX_ROOM=60,MAX_ROOMS=20,rooms=new Map();
const get=n=>{let r=rooms.get(n);if(!r)rooms.set(n,r=new Map());return r};
const out=(c,o)=>{if(c.ws.readyState==1&&c.ws.bufferedAmount<2e6)c.ws.send(typeof o=='string'?o:JSON.stringify(o))};
const strip=p=>{if(!p.c)return p;const{c,...o}=p;return o};
// 명령(c)은 방장에게만 보내 통신량을 줄입니다
function relay(name,c){const room=rooms.get(name);if(!room)return;const p=c.in.get(name),full=JSON.stringify({r:name,u:c.id,p}),lite=p.c?JSON.stringify({r:name,u:c.id,p:strip(p)}):full;for(const o of room.values())if(o!==c)out(o,o.in.get(name)?.h?full:lite)}
function leave(name,c){const room=rooms.get(name);if(!room||room.get(c.id)!==c)return;room.delete(c.id);c.in.delete(name);for(const o of room.values())out(o,{r:name,x:c.id});if(!room.size)rooms.delete(name)}
const wss=new WebSocketServer({server,path:'/ws',maxPayload:9000,perMessageDeflate:{threshold:600,zlibDeflateOptions:{level:3},concurrencyLimit:4}});
wss.on('connection',ws=>{if(wss.clients.size>MAX_ALL){ws.close(1013,'full');return}const c={ws,id:crypto.randomBytes(8).toString('hex'),in:new Map(),n:0};ws.alive=true;ws.on('pong',()=>ws.alive=true);out(c,{id:c.id});
 ws.on('message',d=>{if(++c.n>90){if(c.n>400)ws.terminate();return}let m;try{m=JSON.parse(d)}catch{return}if(!m||typeof m!='object'||typeof m.r!='string'||!/^(lobby|m-[a-z0-9]{1,12})$/.test(m.r))return;const n=m.r;
  if(m.t=='join'){if(c.in.has(n))return;if(c.in.size>=3||n!='lobby'&&!rooms.has(n)&&rooms.size>MAX_ROOMS||n!='lobby'&&(rooms.get(n)?.size||0)>=MAX_ROOM){out(c,{r:n,no:1});return}const room=get(n);room.set(c.id,c);c.in.set(n,{});out(c,{r:n,all:[...room.values()].filter(o=>o!==c).map(o=>[o.id,strip(o.in.get(n))])});relay(n,c)}
  else if(m.t=='leave')leave(n,c);
  else if(m.t=='p'&&c.in.has(n)&&m.p&&typeof m.p=='object'&&!Array.isArray(m.p)){const was=c.in.get(n).h;c.in.set(n,m.p);relay(n,c);
   // 새 방장에게는 밀린 명령까지 다시 보냄
   if(m.p.h&&!was)for(const o of rooms.get(n).values())if(o!==c&&o.in.get(n).c)out(c,{r:n,u:o.id,p:o.in.get(n)})}});
 ws.on('error',()=>{});ws.on('close',()=>{for(const n of[...c.in.keys()])leave(n,c);wss.clients.delete(ws)});c.tick=setInterval(()=>c.n=0,1000);ws.on('close',()=>clearInterval(c.tick))});
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;ws.ping()}},15000);
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('게임 서버 시작: 포트 '+(process.env.PORT||3000)));
