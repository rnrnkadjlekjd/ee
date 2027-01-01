// 게임 규칙. 모든 참가자의 기기에서 똑같은 계산이 돌아야 하므로
// 난수는 S.rs(공유 난수)만 쓰고, 결과가 기기마다 다를 수 있는 함수(sin, pow 등)는 쓰지 않습니다.
const TPS=5,NPC=1000,SEA=5000,MAXN=50;
const BT=[
{k:'city',n:'도시',c:260,m:5,d:'인구 상한 +45. 세금과 징집, 군대 보유 한도가 함께 늘어납니다.',s:'인구 +45'},
{k:'fac',n:'공장',c:240,m:3,d:'매초 자금 +1.6. 사막과 구릉에서는 더 법니다. 다른 공장이 옆 지역에 있으면 +0.3 더 법니다.',s:'자금 +1.6/초'},
{k:'port',n:'항구',c:220,m:3,d:'군대가 배를 탈 수 있습니다. 전쟁 중이 아닌 다른 나라 항구가 많을수록 무역 수입이 커집니다.',s:'출항·무역'},
{k:'fort',n:'요새',c:160,m:3,d:'이 지역 방어력 +35%.',s:'방어 +35%'},
{k:'base',n:'군사기지',c:260,m:3,d:'군대 보유 한도 +500, 이 지역 징집 속도 +50%.',s:'군 한도 +500'},
{k:'air',n:'비행장',c:450,m:1,d:'가까운 적 지역을 폭격합니다. 한 번에 적군의 18%를 없앱니다. 재출격 15초.',s:'폭격 가능'},
{k:'aa',n:'방공망',c:300,m:1,d:'이 지역과 맞닿은 우리 지역의 폭격 피해를 60% 줄이고, 핵미사일을 절반 확률로 막습니다.',s:'폭격 −60%'},
{k:'silo',n:'미사일 기지',c:1800,m:1,d:'경기 8분 뒤부터 핵미사일을 쏠 수 있습니다. 발사 비용 900, 재발사 90초.',s:'핵미사일'}];
const BI={};BT.forEach((b,i)=>BI[b.k]=i);
const TX=[{n:'화력',d:'공격력 +7%'},{n:'방위',d:'방어력 +7%'},{n:'기동',d:'군대와 함대 이동 속도 +12%'},{n:'산업',d:'자금 수입 +8%'},{n:'의무',d:'징집 속도 +10%'}];
const TXC=l=>300+l*l*220+l*180;
const DOC=[{n:'군사국가',d:'공격력 +10%'},{n:'요새국가',d:'방어력 +15%'},{n:'산업국가',d:'자금 수입 +15%'},{n:'무역국가',d:'항구·무역 협정 수입 +50%'},{n:'인구대국',d:'인구 상한 +15%'}];
const TER={p:['평지',1,1],f:['숲',1.15,.85],h:['구릉',1.15,.85],m:['산악',1.35,.65],d:['사막',1,.9],j:['밀림',1.25,.75],t:['툰드라',1.1,.8],u:['대도시',1.2,1]};
const TPOP={p:1.1,f:1,h:.95,m:.8,d:.6,j:.85,t:.55,u:1.35};
// 게임 속도(sp)를 늦춰도 보호·경기 시간은 실제 시계 기준으로 유지합니다
const sp=()=>S.o.sp||1,peaceT=()=>Math.round(75*TPS*sp()),nukeT=()=>Math.round(8*60*TPS*sp()),domT=()=>Math.round(16*60*TPS*sp()),sec=t=>Math.max(0,Math.ceil(t/TPS/sp()));
// 지형 특성: [설명, 요새 배율, 공장 배율, 공격군 추가 손실, 폭격 배율, 도시 인구 추가]
const TFX={p:['농지: 도시 하나마다 인구 +10 더',1,1,1,1,10],f:['은폐: 폭격 피해 절반',1,1,1,.5,0],h:['광산: 공장 수입 +30%',1,1.3,1,1,0],m:['천연 요새: 요새 효과 +50%',1.5,1,1.1,.8,0],d:['유전: 공장 수입 +50%, 공격군 손실 +10%',1,1.5,1.1,1.1,0],j:['풍토병: 공격군 손실 +25%',1,1,1.25,.7,0],t:['혹한: 공격군 손실 +25%',1,1,1.25,1,0],u:['상업: 세금 +20%',1,1.1,1.1,1,0]};
const BIG={USA:1.7,SOV:1.7,UK:1.25,CHN:1.25,FRA:1.15};
// 봇 난이도: inc 수입, rec 징집, cap 군대 한도, th 행동 간격(3초 단위), lim 공격에 필요한 우세, gr 먼저 건드리지 않은 참가자를 치기 시작하는 시각(초),
// hw 참가자를 고를 가중, mx 참가자 한 명을 동시에 칠 수 있는 봇 부대 수, atk 참가자를 상대할 때의 공격력
const DIF=[{inc:.4,rec:.4,cap:.4,th:4,lim:2,gr:600,hw:.12,mx:1,atk:.6},{inc:.7,rec:.7,cap:.7,th:2,lim:1.5,gr:240,hw:.35,mx:2,atk:.85},{inc:1.1,rec:1,cap:1,th:1,lim:1.25,gr:75,hw:.5,mx:99,atk:1}],dif=()=>DIF[S.lv]||DIF[1];
// 봇 o가 참가자 w를 지금 공격해도 되는지. 먼저 공격받은 봇은 바로 반격할 수 있음
const mayHit=(o,w)=>w>=NPC||S.ns[w].bot||S.t>=(S.ns[o].tru?.[w]||0)&&(S.t<(S.ns[w].hit?.[o]||0)||S.t>=S.ns[w].born+dif().gr*TPS*sp());
let M,P=[],LN={},SC=[],S=null,EV=[];
const r8=x=>Math.round(x*8)/8,cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=(a,b)=>Math.sqrt(a*a+b*b);
function loadMap(m){M=m;P=m.prov.map((p,i)=>({i,n:p[0],k:p[1],x:p[2],y:p[3],d:p[4],t:p[5],co:p[6],a:p[7],adj:m.adj[i],len:[],sea:[]}));
 P.forEach(p=>{p.len=p.adj.map(j=>Math.max(14,Math.round(hyp(p.x-P[j].x,p.y-P[j].y))));p.base=Math.round((18+p.d*13)*TPOP[p.t]);p.slot=3+Math.floor(p.d/2)});
 m.sea.forEach(([a,b,z])=>{let l=0;for(let i=2;i<z.length;i+=2)l+=hyp(z[i]-z[i-2],z[i+1]-z[i-1]);l=Math.max(12,Math.round(l));const r=[];for(let i=z.length-2;i>=0;i-=2)r.push(z[i],z[i+1]);
  // 지구 반대편으로 이어지는 항로는 되짚을 때 시작점이 화면 안에 오도록 옮김
  const sh=r[0]<0?m.W:r[0]>m.W?-m.W:0;if(sh)for(let i=0;i<r.length;i+=2)r[i]+=sh;P[a].sea.push({to:b,l,z});P[b].sea.push({to:a,l,z:r})})}
const rnd=()=>{S.rs=(Math.imul(S.rs,1664525)+1013904223)>>>0;return S.rs/4294967296},ri=n=>Math.floor(rnd()*n);
const ownN=i=>S.ow[i]<NPC?S.ns[S.ow[i]]:null;
const lv=(i,k)=>S.b[i]?S.b[i][BI[k]]:0;
const allied=(a,b)=>a===b||(a<NPC&&b<NPC&&S.ns[a].al.includes(b));
const inPeace=o=>o<NPC&&S.t<S.ns[o].born+peaceT();
function newGame(o){const s=(o.seed>>>0)||1;S={v:1,rs:s,nt:0,o:{dur:o.dur,fill:o.fill,lv:o.lv??1,sp:o.sp||1,solo:o.solo?1:0},t:0,dur:Math.round(o.dur*60*TPS*(o.sp||1)),pz:0,ow:[],tr:[],pp:[],b:{},g0:[],rad:{},ns:[],ar:[],id:1,cs:[],sq:{},over:0,fill:o.fill,lv:o.lv??1};
 P.forEach(p=>{const m=BIG[M.ct[p.k]]||1;S.ow.push(NPC+p.k);const g=Math.round((70+p.d*48)*m*(.85+rnd()*.3));S.g0.push(g);S.tr.push(g);S.pp.push(p.base);
  const b=[0,0,0,0,0,0,0,0];if(p.t=='u'){b[0]=2;b[1]=1;b[3]=1}else if(p.d>=8){b[0]=1;if(rnd()<.4)b[1]=1}if(p.co&&(p.t=='u'||p.d>=8&&rnd()<.5))b[2]=1;if(b.some(x=>x)){S.b[p.i]=b;S.pp[p.i]=r8(popCap(p.i))}});
 for(let i=0;i<o.fill;i++)addBot();return S}
const popCap=i=>{const n=ownN(i);return P[i].base*(n&&n.d==4?1.15:1)+lv(i,'city')*(45+TFX[P[i].t][5])};
const BN='붉은 산맥 연방|푸른 물결 공화국|강철 동맹국|새벽 왕국|북극성 연합|황금 평원국|은빛 해안 공화국|검은 숲 대공국|태양 제국|폭풍 군도|호랑이 연방|독수리 공화국|사막 매 왕국|서리 연합|바람골 공화국|참나무 왕국|용암 연방|별무리 공화국|두루미 왕국|화강암 연합|파도 연방|초원 칸국|흑요석 공화국|안개 군도|백마 왕국|청동 연방|산호 공화국|철새 연합|회색 늑대국|붉은 달 왕국|소금 호수 공화국|해돋이 연방|큰곰 연합|비취 왕국|천둥 공화국|들소 연방|상아 해안국|눈꽃 왕국|등대 공화국|남십자 연방|올리브 공화국|모래시계 왕국|수정 연합|갈매기 공화국|장미 왕국|쇠뿔 연방|단풍 공화국|호박 왕국|번개 연합|고래 군도'.split('|');
const COL=['#d64545','#3f7fd0','#3fa35c','#e0a030','#8a5cc8','#2fa8a8','#d86a2c','#c84f8c','#7a9a2e','#5566c8','#b0503a','#38a07a','#c9b030','#a24fb8','#4a90a8','#d07878','#6a8f4a','#9a7340','#e07fa8','#5f7f9f','#b8862c','#4fb04f','#8f4a5c','#6fa8d8','#c86038'];
function free(i){return S.ow[i]>=NPC&&!S.ar.some(a=>a.s&&a.to==i)}
function addNation(name,c,f,d,key,bot,at){let id=S.ns.findIndex(n=>n.dead&&n.bot&&!S.ns.some(m=>m.al.includes(n.id)||m.pa.includes(n.id)));const live=S.ns.filter(n=>!n.dead).length;
 if(live>=MAXN){if(bot)return-1;const w=S.ns.filter(n=>!n.dead&&n.bot).sort((a,b)=>pow(a.id)-pow(b.id)||a.id-b.id)[0];if(!w)return-1;dissolve(w.id)}
 if(at==null||!P[at]||!free(at)){let b=-1,bs=-1;for(let k=0;k<40;k++){const i=ri(P.length);if(!free(i)||P[i].d<4||P[i].d>8||P[i].t=='t')continue;let md=1e9;S.ns.forEach(n=>{if(!n.dead){const dx=Math.abs(P[n.cap].x-P[i].x);md=Math.min(md,hyp(Math.min(dx,M.W-dx),P[n.cap].y-P[i].y))}});const near=P[i].adj.length;const s=Math.min(md,420)+near*12;if(s>bs){bs=s;b=i}}if(b<0)b=P.findIndex(p=>free(p.i));if(b<0)return-1;at=b}
 id=S.ns.length;S.ns.push({id,n:name,c,f,d,key,bot,g:bot?250:450,tx:[0,0,0,0,0],cap:at,al:[],pa:[],ra:[],rp:[],rally:-1,born:S.t,foe:{},tm:0,dead:0,air:0,nk:0,pk:1,k:0,inc:0,cap_:0,tot:0,pop:0,pv:1});
 S.ow[at]=id;S.tr[at]=1400;const b=S.b[at]||(S.b[at]=[0,0,0,0,0,0,0,0]);b[0]=Math.max(b[0],2);b[1]=Math.max(b[1],1);if(P[at].co)b[2]=Math.max(b[2],1);S.pp[at]=r8(popCap(at));
 EV.push({k:'found',i:at,o:id});econ(1);return id}
function addBot(){const u=new Set(S.ns.map(n=>n.n)),l=BN.filter(n=>!u.has(n)),n=l.length?l[ri(l.length)]:'새 나라 '+S.ns.length;const c=freeCol(),x=ri(8),y=(x+1+ri(7))%8;return addNation(n,c,[ri(6),x,y,(y+1+ri(6))%8,ri(7)],ri(5),'',1,null)}
function freeCol(){const u=S.ns.filter(n=>!n.dead).map(n=>n.c);for(let k=0;k<60;k++){const c=ri(COL.length);if(!u.includes(c))return c}return ri(COL.length)}
function dissolve(id){const n=S.ns[id];n.dead=S.t||1;P.forEach(p=>{if(S.ow[p.i]===id){S.ow[p.i]=NPC+p.k;EV.push({k:'own',i:p.i})}});S.ar=S.ar.filter(a=>a.o!=id);S.ns.forEach(m=>{m.al=m.al.filter(x=>x!=id);m.pa=m.pa.filter(x=>x!=id);m.ra=m.ra.filter(x=>x!=id);m.rp=m.rp.filter(x=>x!=id)});n.al=[];n.pa=[]}
const pow=id=>{const n=S.ns[id];return Math.round(n.pop+n.pv*20)};
// ── 경제: 1초마다
function econ(calc){const T=S.ns.map(()=>({c:1000,p:0,v:0,t:0,g:2,f:0,w:0,rc:0}));const ports=new Set();
 for(let i=0;i<P.length;i++){const o=S.ow[i],b=S.b[i];if(b&&b[2])ports.add(o<NPC?o:NPC+P[i].k);if(o>=NPC)continue;const t=T[o],n=S.ns[o];t.v++;t.p+=S.pp[i];t.t+=S.tr[i];t.c+=S.pp[i]*7+(b?b[4]*500:0);const F=TFX[P[i].t][2];let g=S.pp[i]*(P[i].t=='u'?.0132:.011);if(b&&b[1]){g+=b[1]*1.6*F;if(P[i].adj.some(j=>S.ow[j]===o&&S.b[j]&&S.b[j][1]))g+=b[1]*.3}if(b)t.w+=b[2];t.g+=g}
 S.ar.forEach(a=>{T[a.o].t+=a.n});
 S.ns.forEach((n,x)=>{const t=T[x];if(n.dead)return;let pt=0;ports.forEach(q=>{if(q!==x&&!(q<NPC&&S.t<(n.foe[q]||0)))pt++});n.pt=Math.min(pt,20);const tr=(t.w?t.w*(.5+n.pt*.07):0)*(n.d==3?1.5:1);t.tr=tr;t.g+=tr});
 S.ns.forEach((n,x)=>{const t=T[x];if(n.dead)return;let g=t.g,pg=0;n.pa.forEach(q=>{pg+=Math.min(T[q]?T[q].g:0,t.g)*.05*(n.d==3?1.5:1)});g=(g+pg)*(1+.08*n.tx[3])*(n.d==2?1.15:1);n.inc=r8(g);n.pg=r8(pg);n.tri=r8(t.tr);n.cap_=Math.round(t.c*(n.bot?dif().cap:1));n.tot=Math.round(t.t);n.pop=Math.round(t.p);n.pv=t.v;if(t.v>n.pk)n.pk=t.v});
 if(calc)return;
 S.ns.forEach(n=>{if(!n.dead)n.g=r8(n.g+n.inc*(n.bot?dif().inc:1))});
 for(let i=0;i<P.length;i++){const o=S.ow[i],rad=S.rad[i]>S.t;if(!rad){const c=popCap(i);S.pp[i]=r8(S.pp[i]+cl((c-S.pp[i])*.012,-.5,3)+(S.pp[i]<c-.1?.125:0))}
  if(o>=NPC){if(S.tr[i]<S.g0[i]&&!rad)S.tr[i]=r8(Math.min(S.g0[i],S.tr[i]+S.g0[i]*.008))}
  else if(!rad){const n=S.ns[o],q=1-n.tot/n.cap_;if(q>0){const r=S.pp[i]*.06*Math.min(1,q*1.6)*(1+.5*lv(i,'base'))*(1+.1*n.tx[4])*(n.bot?dif().rec:1);const at=n.rally>=0&&S.ow[n.rally]===o&&!S.ar.some(a=>a.s&&a.to==i)?n.rally:i;S.tr[at]=r8(S.tr[at]+r)}else if(q<-.05)S.tr[i]=r8(S.tr[i]*.997)}}
 for(const i in S.rad)if(S.rad[i]<=S.t)delete S.rad[i]}
// ── 길 찾기: 땅은 우리와 동맹 땅만, 바다는 항구에서 출발
function route(o,a,z){const aid=S.ow[z]!==o&&allied(o,S.ow[z]),D={},V={},H=[];const push=(c,n,f)=>{if(D[n]!=null&&D[n]<=c)return;D[n]=c;V[n]=f;let i=H.push([c,n])-1;while(i>0){const p=(i-1)>>1;if(H[p][0]<c||H[p][0]==c&&H[p][1]<=n)break;H[i]=H[p];i=p}H[i]=[c,n]};
 const pop=()=>{const t=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&(H[c+1][0]<H[c][0]||H[c+1][0]==H[c][0]&&H[c+1][1]<H[c][1]))c++;if(l[0]<H[c][0]||l[0]==H[c][0]&&l[1]<=H[c][1])break;H[i]=H[c];i=c}H[i]=l}return t};
 push(0,a,-1);let g=0;while(H.length&&g++<4000){const[c,n]=pop();if(c>D[n])continue;if(n==z){const r=[n];let q=n;while(V[q]!=-1){q=V[q];r.push(q)}return r.reverse()}
  if(n<SEA){const p=P[n];for(let k=0;k<p.adj.length;k++){const j=p.adj[k];const al=allied(o,S.ow[j]);if(j==z||al||aid&&S.ow[j]>=NPC)push(c+p.len[k]*(al||j==z?4:8)/TER[P[j].t][2],j,n)}if(p.co&&lv(n,'port'))push(c+30,n+SEA,n)}
  else{const p=P[n-SEA];for(const s of p.sea)push(c+s.l,s.to+SEA,n);if(p.i==z||p.i!=a&&allied(o,S.ow[p.i]))push(c+30,p.i,n)}}return null}
const legLen=(a,b)=>a>=SEA&&b>=SEA?P[a-SEA].sea.find(s=>s.to==b-SEA).l:a>=SEA||b>=SEA?10:P[a].len[P[a].adj.indexOf(b)];
function send(o,from,to,pct){if(S.ow[from]!==o||from==to)return null;const n=Math.floor(S.tr[from]*pct/100);if(n<5||S.ar.length>1500)return null;const r=route(o,from,to);if(!r)return null;S.tr[from]=r8(S.tr[from]-n);const a={i:S.id++,o,n,r,k:0,p:0,s:0,to};if(S.ow[to]!==o&&allied(o,S.ow[to]))a.h=1;S.ar.push(a);return a}
// ── 전투력
const atkM=(o,sea,w)=>{const n=S.ns[o];return(n.bot&&w<NPC&&!S.ns[w].bot?dif().atk:1)*(1+.07*n.tx[0])*(n.d==0?1.1:1)*(sea?.78:1)};
function defM(i){const n=ownN(i);return TER[P[i].t][1]*(1+.35*TFX[P[i].t][1]*lv(i,'fort'))*(n?(1+.07*n.tx[1])*(n.d==1?1.15:1)*(n.cap==i?1.2:1)*(S.t<n.tm?.8:1):1)}
function hostileMark(a,b){if(a<NPC&&b<NPC){S.ns[a].foe[b]=S.ns[b].foe[a]=S.t+60*TPS}}
function capture(i,a){const old=S.ow[i],o=a.o,n=S.ns[o];S.ow[i]=o;S.tr[i]=r8(Math.max(1,a.n));S.pp[i]=r8(S.pp[i]*.9);n.k++;let loot=15+S.pp[i]*.35;const b=S.b[i];if(b){for(let k=0;k<8;k++)if(b[k]&&rnd()<.25)b[k]--}S.cs=S.cs.filter(c=>c[0]!=i);
 EV.push({k:'cap',i,o,old});if(old<NPC){const v=S.ns[old];hostileMark(o,old);if(v.rally==i)v.rally=-1;
  if(v.cap==i){const s=r8(v.g*.25);v.g=r8(v.g-s);loot+=s;let c=-1;for(let j=0;j<P.length;j++)if(S.ow[j]===old&&(c<0||S.pp[j]>S.pp[c]))c=j;if(c>=0){v.cap=c;EV.push({k:'cc',o:old,i:c})}}
  if(!S.ow.includes(old)){loot+=v.g;v.g=0;dissolve(old);EV.push({k:'dead',o:old,by:o})}}
 n.g=r8(n.g+loot)}
function home(a){// 돌아갈 곳
 const q=a.r.slice(0,a.k+(a.s?1:2)).reverse();a.r=q;a.k=0;a.p=a.s?0:Math.max(0,legLen(q[0],q[1]||q[0])-a.p);a.s=0;a.to=q[q.length-1];if(q.length<2){if(S.ow[q[0]]===a.o)S.tr[q[0]]+=a.n;a.n=0}}
function armies(){const A=S.ar,EDG={};
 for(const a of A){if(a.s||a.n<=0)continue;const u=a.r[a.k],v=a.r[a.k+1],sea=u>=SEA||v>=SEA,n=S.ns[a.o],sp=(sea?(u>=SEA&&v>=SEA?30:9):7*TER[P[v].t][2])*(1+.12*n.tx[2]);a.p+=sp/TPS;const L=legLen(u,v);
  if(a.p<L){if(!(u<SEA&&v>=SEA)){const e=u<v?u+'_'+v:v+'_'+u;(EDG[e]=EDG[e]||[]).push(a)}continue}
  a.p=0;a.k++;const at=a.r[a.k],last=a.k==a.r.length-1;if(at>=SEA){if(last)a.n=0;continue}
  const o=S.ow[at];if(a.h&&!last&&o>=NPC)continue;if(allied(a.o,o)){if(last){S.tr[at]=r8(S.tr[at]+a.n);if(o!==a.o)EV.push({k:'aid',o:a.o,to:o,n:Math.round(a.n),i:at});a.n=0}continue}
  if((S.ns[a.o].tru?.[o]||0)>S.t){home(a);continue}
  if(inPeace(o)||inPeace(a.o)&&o<NPC){home(a);EV.push({k:'peace',o:a.o,i:at});continue}
  const j=A.find(z=>z.s&&z.o==a.o&&z.r[z.k]==at&&z.n>0);a.s=1;a.to=at;a.sea=u>=SEA?1:0;hostileMark(a.o,o);if(o<NPC&&!S.ns[a.o].bot&&S.ns[o].bot){(S.ns[a.o].hit=S.ns[a.o].hit||{})[o]=S.t+Math.round(60*TPS*(S.o.sp||1));if(S.ns[o].tru)delete S.ns[o].tru[a.o]}EV.push({k:'siege',o:a.o,i:at,d:o});if(j){j.n+=a.n;j.sea=j.sea&&a.sea;a.n=0}}
 // 마주친 군대
 for(const e in EDG){const l=EDG[e];if(l.length<2)continue;for(let x=0;x<l.length;x++)for(let y=x+1;y<l.length;y++){const a=l[x],b=l[y];if(a.n<=0||b.n<=0||allied(a.o,b.o)||a.r[a.k]==b.r[b.k]||inPeace(a.o)||inPeace(b.o))continue;const L=legLen(a.r[a.k],a.r[a.k+1]);if(a.p+b.p<L)continue;const A1=a.n*atkM(a.o),B1=b.n*atkM(b.o);EV.push({k:'clash',a:a.i,x:a.r[a.k],y:a.r[a.k+1],p:a.p/L,o:a.o,n:Math.round(Math.min(a.n,b.n))});hostileMark(a.o,b.o);if(A1>=B1){a.n=r8((A1-B1*.9)/A1*a.n);b.n=0}else{b.n=r8((B1-A1*.9)/B1*b.n);a.n=0}}}
 // 공성전
 const G={};for(const a of A)if(a.s&&a.n>0)(G[a.r[a.k]]=G[a.r[a.k]]||[]).push(a);
 for(const q of Object.keys(G).map(Number).sort((a,b)=>a-b)){let l=G[q];const o=S.ow[q];l=l.filter(a=>{if(allied(a.o,o)){S.tr[q]=r8(S.tr[q]+a.n);a.n=0;return false}return true});if(!l.length)continue;const dm=defM(q),K=.013;let sum=0,ef=0;l.forEach(a=>{sum+=a.n;ef+=a.n*atkM(a.o,a.sea,o)});const df=S.tr[q]*dm;
  l.forEach(a=>{a.n=r8(a.n-TFX[P[q].t][3]*(K*df/atkM(a.o,a.sea,o)+1.5)*a.n/sum)});S.tr[q]=r8(S.tr[q]-K*ef/dm-3);
  if(S.tr[q]<=0){S.tr[q]=0;const w=l.filter(a=>a.n>0).sort((a,b)=>b.n-a.n||a.i-b.i);if(w.length){capture(q,w[0]);w[0].n=0;w.slice(1).forEach(a=>{if(allied(a.o,w[0].o)){S.tr[q]=r8(S.tr[q]+a.n);a.n=0}})}}}
 S.ar=S.ar.filter(a=>a.n>=1&&!S.ns[a.o].dead)}
// ── 건설
const slotUse=i=>(S.b[i]?S.b[i].reduce((a,b)=>a+b,0):0)+S.cs.filter(c=>c[0]==i).length;
function bCost(o,i,k){let n=0;for(const j in S.b)if(S.ow[j]===o)n+=S.b[j][k];return Math.round(BT[k].c*(1+(S.b[i]?S.b[i][k]:0)*.6)*(1+n*.045))}
function canBuild(o,i,k){if(S.ow[i]!==o)return'우리 땅이 아닙니다';if(S.ar.some(a=>a.s&&a.to==i))return'전투 중';const b=BT[k];if(!b)return'없음';if(k==2&&!P[i].co)return'바다와 닿지 않습니다';if(S.cs.some(c=>c[0]==i&&c[1]==k))return'건설 중';if((S.b[i]?S.b[i][k]:0)>=b.m)return'최고 단계';if(slotUse(i)>=P[i].slot)return'빈터가 없습니다';if(S.ns[o].g<bCost(o,i,k))return'자금 부족';return''}
// ── 폭격과 핵
const aaAt=i=>{const o=S.ow[i];return lv(i,'aa')||P[i].adj.some(j=>S.ow[j]===o&&lv(j,'aa'))};
const AIRR=260,NUKR=1500;const wd=(a,b)=>{const d=Math.abs(P[a].x-P[b].x);return hyp(Math.min(d,M.W-d),P[a].y-P[b].y)};
function strikeFrom(o,i,k,R){let b=-1,bd=1e9;for(const j in S.b)if(S.ow[j]===o&&S.b[j][k]){const d=wd(+j,i);if(d<=R&&d<bd){bd=d;b=+j}}return b}
function canStrike(o,i){const n=S.ns[o];if(allied(o,S.ow[i])&&!S.ar.some(a=>a.s&&a.to==i&&!allied(a.o,o)))return'적이 없습니다';if(inPeace(o)&&S.ow[i]<NPC||inPeace(S.ow[i]))return'건국 보호 중입니다';if(strikeFrom(o,i,5,AIRR)<0)return'가까운 비행장이 없습니다';if(S.t<n.air)return`재출격까지 ${sec(n.air-S.t)}초`;if(n.g<60)return'자금 부족';return''}
function canNuke(o,i){const n=S.ns[o];if(S.t<nukeT())return'8분 뒤부터 가능합니다';if(allied(o,S.ow[i]))return'적이 아닙니다';if(inPeace(S.ow[i]))return'건국 보호 중입니다';if(strikeFrom(o,i,7,NUKR)<0)return'사거리 안에 미사일 기지가 없습니다';if(S.t<n.nk)return`재발사까지 ${sec(n.nk-S.t)}초`;if(n.g<900)return'자금 부족 (900)';return''}
// ── 명령: 참가자가 보낸 것은 모두 검사한 뒤 적용
const I=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const live=v=>I(v,0,S.ns.length-1)&&!S.ns[v].dead;
const nation=key=>S.ns.find(n=>n.key===key&&!n.dead);
function apply(key,c){if(!Array.isArray(c))return;const n=nation(key);
 if(c[0]=='R'){if(S.over&&S.t-S.over>10*TPS&&Number.isInteger(c[1])){const nt=S.nt,sq=S.sq;newGame({seed:c[1],...S.o});S.nt=nt;S.sq=sq;EV=[{k:'new'}]}return}
 if(c[0]=='j'){if(n||S.over||S.t>S.dur*.6)return;if(S.ns.filter(m=>!m.dead&&!m.bot).length>=MAXN)return;let[,nm,col,f,d,at]=c;nm=String(nm??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g,'').trim().slice(0,12)||'이름 없는 나라';if(!I(col,0,COL.length-1))col=0;f=Array.isArray(f)?[0,1,2,3,4].map(i=>I(f[i],0,[5,7,7,7,7][i])?f[i]:0):[0,0,1,2,0];if(!I(d,0,4))d=0;const id=addNation(nm,col,f,d,key,0,I(at,0,P.length-1)?at:null);return id}
 if(!n)return;exec(n.id,c)}
// 일시정지: 혼자일 때는 원하는 만큼, 온라인에서는 한 사람당 2번, 한 번에 12초.
// 멈춘 동안에도 건설과 출병 명령은 받습니다
function pause(o){const n=S.ns[o];if(S.o.solo){S.pz=S.pz?0:-1;S.po=o;return}if(S.pz){if(S.po===o)S.pz=0;return}if(canPause(o))return;n.pu=(n.pu||0)+1;S.pl=S.nt;S.po=o;S.pz=Math.round(12*TPS*sp());EV.push({k:'pause',o})}
function canPause(o){const n=S.ns[o];if(S.o.solo||S.pz&&S.po===o)return'';if(S.pz)return'이미 멈춰 있습니다';if((n.pu||0)>=2)return'일시정지를 모두 썼습니다 (한 경기 2번)';if(S.pl&&S.nt-S.pl<60*TPS*sp())return`${sec(60*TPS*sp()-(S.nt-S.pl))}초 뒤에 다시 멈출 수 있습니다`;return''}
function exec(o,c){const n=S.ns[o],[k,a,b,d]=c;if(S.over)return;
 if(k=='m'){if(!I(a,0,P.length-1)||!I(b,1,100)||!Array.isArray(d))return;const t=S.ow[a];if(!allied(o,t)&&(inPeace(t)||inPeace(o)&&t<NPC))return;d.slice(0,40).forEach(s=>{if(I(s,0,P.length-1))send(o,s,a,b)})}
 else if(k=='b'){if(I(a,0,P.length-1)&&I(b,0,7)&&!canBuild(o,a,b)){n.g=r8(n.g-bCost(o,a,b));S.cs.push([a,b,S.t+(b==7?20:7)*TPS])}}
 else if(k=='t'){if(I(a,0,4)&&n.tx[a]<5&&n.g>=TXC(n.tx[a])){n.g=r8(n.g-TXC(n.tx[a]));n.tx[a]++;EV.push({k:'tech',o,a})}}
 else if(k=='a'){if(!live(a)||a==o||n.al.includes(a))return;const m=S.ns[a];if(n.ra.includes(a)){if(n.al.length>=3||m.al.length>=3){const f=n.al.length>=3;EV.push({k:'no',o:a,a:o,w:f?1:0},{k:'no',o,a,w:f?0:1});n.ra=n.ra.filter(x=>x!=a);return}n.ra=n.ra.filter(x=>x!=a);m.ra=m.ra.filter(x=>x!=o);n.al.push(a);m.al.push(o);delete n.foe[a];delete m.foe[o];S.ar.forEach(z=>{if(z.n>0&&(z.o==o&&S.ow[z.to]===a||z.o==a&&S.ow[z.to]===o))home(z)});EV.push({k:'ally',o,a})}else if(!m.ra.includes(o)&&m.ra.length<12){m.ra.push(o);EV.push({k:'ask',o,a})}}
 else if(k=='A'){if(!live(a))return;const m=S.ns[a];if(n.al.includes(a)){n.al=n.al.filter(x=>x!=a);m.al=m.al.filter(x=>x!=o);n.tm=S.t+45*TPS;EV.push({k:'betray',o,a});S.ar.forEach(z=>{if((z.o==o||z.o==a)&&!z.s&&(S.ow[z.to]===(z.o==o?a:o)))home(z)})}else n.ra=n.ra.filter(x=>x!=a)}
 else if(k=='p'){if(!live(a)||a==o||n.pa.includes(a))return;const m=S.ns[a];if(n.rp.includes(a)){n.rp=n.rp.filter(x=>x!=a);m.rp=m.rp.filter(x=>x!=o);if(n.pa.length>=6||m.pa.length>=6)return;n.pa.push(a);m.pa.push(o);EV.push({k:'pact',o,a})}else if(!m.rp.includes(o)&&m.rp.length<12){m.rp.push(o);EV.push({k:'askp',o,a})}}
 else if(k=='P'){if(!live(a))return;const m=S.ns[a];n.pa=n.pa.filter(x=>x!=a);m.pa=m.pa.filter(x=>x!=o);n.rp=n.rp.filter(x=>x!=a)}
 else if(k=='g'){if(live(a)&&a!=o&&I(b,1,100000)&&n.g>=b){n.g=r8(n.g-b);S.ns[a].g=r8(S.ns[a].g+b);EV.push({k:'gift',o,a,n:b});const m=S.ns[a];if(m.bot&&!n.bot&&b>=100){m.tru=m.tru||{};m.tru[o]=Math.min(Math.max(S.t,m.tru[o]||0)+Math.round(b/100*60*TPS*sp()),S.t+Math.round(300*TPS*sp()));S.ar.forEach(z=>{if(z.n>0&&z.o==a&&S.ow[z.to]===o)home(z)});EV.push({k:'truce',o:a,a:o,t:m.tru[o]})}}}
 else if(k=='r'){n.rally=I(a,0,P.length-1)&&S.ow[a]===o?a:-1}
 else if(k=='v'){const z=S.ar.find(z=>z.i===a&&z.o==o);if(z)home(z)}
 else if(k=='e'){if(live(a)&&I(b,0,7)){EV.push({k:'emo',o,a,b});if(b==1&&a!=o)exec(o,['a',a]);if((b==2||b==4)&&S.ns[a].bot&&n.al.includes(a))assist(a,o,b==4)}}
 else if(k=='s'){if(!I(a,0,P.length-1)||canStrike(o,a))return;const f=strikeFrom(o,a,5,AIRR);n.g=r8(n.g-60);n.air=S.t+15*TPS;const q=aaAt(a)&&!allied(o,S.ow[a])?.072:.18*TFX[P[a].t][4];let x=0;if(allied(o,S.ow[a]))S.ar.forEach(z=>{if(z.s&&z.to==a&&!allied(z.o,o)){x+=z.n*q;z.n=r8(z.n*(1-q));hostileMark(o,z.o)}});else{x=S.tr[a]*q;S.tr[a]=r8(S.tr[a]*(1-q));hostileMark(o,S.ow[a]);if(q>.1&&lv(a,'fort')&&rnd()<.25)S.b[a][3]--}EV.push({k:'air',o,f,i:a,n:Math.round(x)})}
 else if(k=='n'){if(!I(a,0,P.length-1)||canNuke(o,a))return;const f=strikeFrom(o,a,7,NUKR),hit=!(aaAt(a)&&rnd()<.5);n.g=r8(n.g-900);n.nk=S.t+90*TPS;hostileMark(o,S.ow[a]);if(hit){S.tr[a]=r8(S.tr[a]*.25);S.pp[a]=r8(S.pp[a]*.5);if(S.b[a])S.b[a]=S.b[a].map(x=>x?x-1:0);S.rad[a]=S.t+60*TPS;S.ar.forEach(z=>{if(z.s&&z.to==a)z.n=r8(z.n*.3)})}EV.push({k:'nuke',o,f,i:a,hit})}
 else if(k=='z')pause(o);
 else if(k=='q'){dissolve(o);EV.push({k:'dead',o,by:-1})}}
// ── 봇
// 동맹 봇에게 부탁: 원군 요청(우리 땅으로) 또는 함께 공격(우리가 공격 중인 적 땅으로)
function assist(a,o,atk){const m=S.ns[a],no=w=>EV.push({k:'nohelp',o:a,a:o,w,s:m.hr||0});if(S.t<(m.hr||0))return no(0);let z=null;
 if(atk){z=S.ar.filter(z=>z.o==o&&S.ow[z.to]!==o&&!allied(o,S.ow[z.to])&&!allied(a,S.ow[z.to])&&!inPeace(S.ow[z.to])&&!(inPeace(a)&&S.ow[z.to]<NPC)).sort((x,y)=>y.s-x.s||y.n-x.n||x.i-y.i)[0];if(!z)return no(1)}
 const to=z?z.to:(S.ar.find(z=>z.s&&S.ow[z.to]===o)?.to??S.ns[o].cap),l=P.filter(p=>S.ow[p.i]===a&&S.tr[p.i]>120&&!S.ar.some(q=>q.s&&q.to==p.i)).map(p=>p.i).sort((x,y)=>wd(x,to)-wd(y,to)||x-y).slice(0,6);let k=0,t=0;
 for(const i of l){if(k>1)break;const q=send(a,i,to,50);if(q){k++;t+=q.n}}if(!k)return no(2);m.hr=S.t+Math.round(30*TPS*sp());EV.push({k:'help',o:a,to:o,i:to,n:t,atk:atk?1:0})}
function unally(a,b){const n=S.ns[a],m=S.ns[b];n.al=n.al.filter(x=>x!=b);m.al=m.al.filter(x=>x!=a);S.ar.forEach(z=>{if(!z.s&&(z.o==a&&S.ow[z.to]===b||z.o==b&&S.ow[z.to]===a))home(z)})}
function bot(n){const D=dif(),o=n.id,own=[],bd=[];for(let i=0;i<P.length;i++)if(S.ow[i]===o){own.push(i);if(P[i].adj.some(j=>!allied(o,S.ow[j])))bd.push(i)}if(!own.length)return;
 // 외교
 // 사람이 보낸 제안은 싸우던 사이라도 받아들임. 동맹 자리가 찼을 때만 이유를 알리고 거절
 while(n.ra.length){const q=n.ra[0];if(live(q)&&(!S.ns[q].bot||S.t>(n.foe[q]||0)&&n.al.length<2&&rnd()<.6)){if(!S.ns[q].bot&&n.al.length>=3&&S.ns[q].al.length<3){const w=n.al.find(x=>S.ns[x].bot);if(w!=null)unally(o,w)}if(n.al.length>=3||S.ns[q].al.length>=3)EV.push({k:'no',o,a:q,w:n.al.length>=3?0:1});else exec(o,['a',q])}n.ra=n.ra.filter(x=>x!=q)}while(n.rp.length){const q=n.rp[0];if(live(q)&&(!S.ns[q].bot||S.t>(n.foe[q]||0))){if(n.pa.length>=6||S.ns[q].pa.length>=6)EV.push({k:'no',o,a:q,w:2});else exec(o,['p',q])}n.rp=n.rp.filter(x=>x!=q)}
 if(rnd()<.02&&n.pa.length<3){const q=ri(S.ns.length);if(live(q)&&q!=o&&S.t>(n.foe[q]||0)&&S.ns[q].bot)exec(o,['p',q])}
 // 공격받는 동맹 참가자에게 원군
 if(S.t>(n.hp||0)){const z=S.ar.find(z=>z.s&&n.al.includes(S.ow[z.to])&&!S.ns[S.ow[z.to]].bot&&!allied(o,z.o));if(z){n.hp=S.t+Math.round(25*TPS*sp());const l=own.filter(i=>S.tr[i]>300&&!S.ar.some(a=>a.s&&a.to==i)).sort((a,b)=>wd(a,z.to)-wd(b,z.to)||a-b).slice(0,3);for(const i of l)if(send(o,i,z.to,40)){EV.push({k:'help',o,to:S.ow[z.to],i:z.to});break}}}
 if((Math.floor(S.t/15)+o)%D.th)return;
 // 건설과 연구
 for(let g=0;g<2&&n.g>300;g++){const r=rnd();if(r<.12){const t=ri(5);if(n.tx[t]<4&&n.g>TXC(n.tx[t]))exec(o,['t',t]);continue}let k=r<.42?0:r<.66?1:r<.76?4:r<.86?3:r<.94?2:r<.97?6:5,i=k==3||k==6?(bd.length?bd[ri(bd.length)]:own[0]):own[ri(own.length)];if(!canBuild(o,i,k))exec(o,['b',i,k])}
 if(S.t<n.born+3*TPS)return;
 // 병력 집결지
 if(!n.foe._||1){let b=-1,bs=-1;bd.forEach(i=>{let s=0;P[i].adj.forEach(j=>{const q=S.ow[j];if(!allied(o,q))s+=q<NPC?1.6+S.tr[j]/900:.5});if(s>bs){bs=s;b=i}});n.rally=b}
 // 안쪽 병력을 국경으로
 let mv=0;for(const i of own){if(mv>2)break;if(S.tr[i]>250&&!bd.includes(i)&&n.rally>=0){if(send(o,i,n.rally,85))mv++}}
 const out=S.ar.reduce((s,a)=>s+(a.o==o?a.n:0),0);if(out>n.tot*.6)return;
 // 약한 이웃 공격
 const T={};bd.forEach(i=>P[i].adj.forEach(j=>{if(!allied(o,S.ow[j]))(T[j]=T[j]||[]).push(i)}));let best=null,bs=0;const lim=D.lim,hot={};S.ar.forEach(a=>{const w=S.ow[a.to];if(w<NPC&&!S.ns[w].bot&&S.ns[a.o].bot&&!allied(a.o,w))hot[w]=(hot[w]||0)+1});
 for(const q in T){const j=+q,w=S.ow[j];if(inPeace(w)||inPeace(o)&&w<NPC)continue;if(w<NPC&&!S.ns[w].bot&&(!mayHit(o,w)||(hot[w]||0)>=D.mx))continue;if(S.ar.some(a=>a.o==o&&a.to==j))continue;const nd=S.tr[j]*defM(j);let av=0;T[q].forEach(i=>av+=S.tr[i]*.75);av*=atkM(o);if(av<nd*lim)continue;const hv=S.b[j]?S.b[j][0]+S.b[j][1]:0;let s=(P[j].d+6+hv*3)/(nd+150)*(w<NPC?(S.t<(n.foe[w]||0)?1.6:S.ns[w].bot?.6:1)*(S.ns[w].bot?1:D.hw):1)*(.7+rnd()*.6);if(s>bs){bs=s;best=[j,T[q],nd]}}
 if(best){let need=best[2]*1.5/atkM(o);best[1].sort((a,b)=>S.tr[b]-S.tr[a]||a-b).forEach(i=>{if(need>0){const pc=cl(Math.ceil(need/S.tr[i]*100),20,75);need-=S.tr[i]*pc/100;send(o,i,best[0],pc)}});return}
 // 막히면 바다로
 if(rnd()<.25&&(n.tot>n.cap_*.55)){const pt=own.filter(i=>lv(i,'port')&&S.tr[i]>300);if(!pt.length){const c=own.filter(i=>P[i].co&&!canBuild(o,i,2));if(c.length)exec(o,['b',c[ri(c.length)],2]);else if(own.some(i=>lv(i,'port')))n.rally=own.find(i=>lv(i,'port'));return}const f=pt[ri(pt.length)];let c=null,cs=0;P[f].sea.forEach(s=>{P[s.to].sea.concat([{to:s.to}]).forEach(z=>{const j=z.to,w=S.ow[j];if(allied(o,w)||inPeace(w)||inPeace(o)&&w<NPC||w<NPC&&!S.ns[w].bot&&(S.lv==0||!mayHit(o,w)||(hot[w]||0)>=D.mx))return;const nd=S.tr[j]*defM(j)/.78;if(S.tr[f]*.85*atkM(o)>nd*1.4){const v=(P[j].d+4)/(nd+150);if(v>cs){cs=v;c=j}}})});if(c!=null)send(o,f,c,85)}
 if(S.lv>0&&n.nk<S.t&&S.t>nukeT()&&n.g>1600&&own.some(i=>lv(i,'silo'))){const e=Object.keys(n.foe).map(Number).filter(q=>live(q)&&n.foe[q]>S.t);if(e.length){const v=P.filter(p=>S.ow[p.i]===e[0]).sort((a,b)=>S.tr[b.i]-S.tr[a.i]||a.i-b.i)[0];if(v)exec(o,['n',v.i])}}
 if(lv(own[0],'air')||rnd()<.3){for(const q in T){if(!canStrike(o,+q)&&S.ow[q]<NPC&&(S.ns[S.ow[q]].bot||S.lv>0&&mayHit(o,S.ow[q]))){exec(o,['s',+q]);break}}}}
// ── 한 틱 (0.2초). cmds = [[참가자키, 번호, 명령], ...]
function step(cmds){S.nt++;if(cmds)for(const c of cmds){if(!Array.isArray(c))continue;const[k,q,m]=c;if(typeof k!='string'||!Number.isInteger(q)||q<=(S.sq[k]||0))continue;S.sq[k]=q;try{apply(k,m)}catch(e){}}
 if(S.pz&&!S.over){if(S.pz>0)S.pz--;return}S.t++;if(S.over)return;armies();
 if(S.cs.length)S.cs=S.cs.filter(c=>{if(S.t<c[2])return true;const b=S.b[c[0]]||(S.b[c[0]]=[0,0,0,0,0,0,0,0]);b[c[1]]=Math.min(BT[c[1]].m,b[c[1]]+1);EV.push({k:'built',i:c[0],b:c[1],o:S.ow[c[0]]});return false});
 if(S.t%TPS==0)econ();
 for(const n of S.ns)if(n.bot&&!n.dead&&(S.t+n.id*7)%15==0)bot(n);
 if(S.t%TPS==0)endCheck()}
function blocs(){const seen=new Set(),l=[];S.ns.forEach(n=>{if(n.dead||seen.has(n.id))return;const m=[n.id,...n.al];m.forEach(x=>seen.add(x));l.push(m)});return l}
const board=()=>S.ns.filter(n=>!n.dead).sort((a,b)=>pow(b.id)-pow(a.id)||a.id-b.id);
function endCheck(){if(S.t>=domT()){const b=board()[0];if(b&&b.pv+b.al.reduce((s,x)=>s+S.ns[x].pv,0)>=P.length*.6){S.over=S.t;S.win=b.id;S.why='dom'}}if(!S.over&&S.t>=S.dur){S.over=S.t;const b=board()[0];S.win=b?b.id:-1;S.why='time'}if(S.over)EV.push({k:'over'})}
function hash(){let h=7;const f=v=>{h=(Math.imul(h,31)+(Math.round(v*8)|0))|0};for(let i=0;i<P.length;i++){f(S.ow[i]);f(S.tr[i])}S.ns.forEach(n=>f(n.g));S.ar.forEach(a=>{f(a.n);f(a.i)});f(S.rs%1e6);return h>>>0}
