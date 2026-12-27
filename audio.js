// 효과음과 배경 음악: 파일 없이 소리를 직접 합성합니다.
const SND={on:true,mus:true};let AC,MG,BG,NB,musT;
function audioInit(){if(AC){if(AC.state=='suspended')AC.resume();return}try{AC=new(window.AudioContext||webkitAudioContext)();MG=AC.createGain();MG.gain.value=.5;MG.connect(AC.destination);BG=AC.createGain();BG.gain.value=.3;BG.connect(AC.destination);NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;music()}catch(e){AC=null}}
function hiss(t,d,f,q,g,type='lowpass',f2){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain();s.buffer=NB;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(a);a.connect(MG);s.start(t,Math.random());s.stop(t+d+.02)}
function tone(t,f,d,g,type='sine',f2,out){const o=AC.createOscillator(),a=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a);a.connect(out||MG);o.start(t);o.stop(t+d+.02)}
function sfx(k,dl=0){if(!SND.on||!AC)return;const t=AC.currentTime+dl;try{
 if(k=='click'){tone(t,900,.05,.12,'triangle',500);hiss(t,.03,3000,1,.1,'highpass')}
 if(k=='sel'){tone(t,420,.08,.14,'triangle',560)}
 if(k=='move'){for(let i=0;i<5;i++)hiss(t+i*.09,.06,420,1.5,.35)}
 if(k=='gun'){for(let i=0;i<10;i++)hiss(t+i*.055+Math.random()*.02,.07,1900,.8,.32,'bandpass')}
 if(k=='boom'){hiss(t,.85,900,.6,1.1,'lowpass',60);tone(t,110,.55,.7,'sine',34)}
 if(k=='plane'){tone(t,95,1.3,.18,'sawtooth',140);tone(t,99,1.3,.16,'sawtooth',128);hiss(t+.5,.7,2400,3,.12,'bandpass',700)}
 if(k=='cap'){[392,523,659].forEach((f,i)=>{tone(t+i*.11,f,.4,.16,'sawtooth');tone(t+i*.11,f/2,.4,.12,'square')})}
 if(k=='build'){hiss(t,.08,2600,6,.5,'bandpass');hiss(t+.15,.08,2200,6,.5,'bandpass')}
 if(k=='turn'){for(let i=0;i<8;i++)hiss(t+i*.055,.05,2600,.7,.14+i*.03,'bandpass');tone(t+.45,80,.4,.6,'sine',45)}
 if(k=='news'){tone(t,196,.7,.16,'sawtooth');tone(t,247,.7,.12,'sawtooth');tone(t+.18,294,.8,.14,'sawtooth')}
 if(k=='bad'){tone(t,220,.5,.16,'sawtooth',150)}
 if(k=='win'){[262,330,392,523,659,784].forEach((f,i)=>tone(t+i*.14,f,.9,.16,'sawtooth'))}}catch(e){}}
// 느린 행진풍 배경 음악: 단조 화음과 북
function music(){let bar=0,next=AC.currentTime+.2;const CH=[[110,131,165],[87,110,131],[98,123,147],[82,104,123],[110,131,165],[73,110,147],[82,104,123],[110,131,165]],ML=[[440,0,392],[349,0,440],[392,494,0],[330,0,0],[523,494,440],[440,0,349],[330,415,494],[440,0,0]];
 const tick=()=>{if(!AC)return;while(next<AC.currentTime+1.2){if(SND.mus){const c=CH[bar%8],B=2.4;c.forEach((f,i)=>{const o=AC.createOscillator(),l=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=f*(1+i*.0015);l.type='lowpass';l.frequency.value=520;g.gain.setValueAtTime(.0001,next);g.gain.linearRampToValueAtTime(.09,next+.6);g.gain.linearRampToValueAtTime(.0001,next+B+.35);o.connect(l);l.connect(g);g.connect(BG);o.start(next);o.stop(next+B+.4)});
  tone(next,c[0]/2,1.6,.3,'sine',null,BG);[0,.6,.9,1.2,1.8].forEach((q,i)=>tone(next+q,i%2?70:58,.22,i==0?.5:.26,'sine',36,BG));if(bar%16>7)ML[bar%8].forEach((f,i)=>{if(f){tone(next+i*.8,f/2,1,.07,'triangle',null,BG);tone(next+i*.8,f/2*1.003,1,.04,'sawtooth',null,BG)}})}bar++;next+=2.4}musT=setTimeout(tick,400)};tick()}
