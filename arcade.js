/* arcade.js: the Arcade. Four position minigames (QB, RB, WR, Defense) on one
   shared canvas engine. Reaches the app only through window.HUD; every picture
   is drawn here in canvas, in his team's colors. */
(()=>{
'use strict';
if(!window.HUD||typeof TEAMS==='undefined')return;

/* ---------- small helpers ---------- */
const WW=600,WH=800,STEP=1/60,YD=14,TAU=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,lerp=(a,b,t)=>a+(b-a)*t;
const pick=a=>a[Math.random()*a.length|0],sgn=v=>v<0?-1:1;
const LV=['Easy','Medium','Hard'];
const FONT='"Barlow Condensed",system-ui,sans-serif';
const qs=(sel,r=document)=>r.querySelector(sel);

function db(){const d=HUD.store('arcade');d.best=d.best||{};['qb','rb','wr','df'].forEach(k=>{if(!Array.isArray(d.best[k]))d.best[k]=[0,0,0]});if(!(d.lv>=0&&d.lv<=2))d.lv=0;return d}
const myT=()=>{const t=+HUD.state().team;return t>=0&&t<TEAMS.length?t:28};
const rgb=h=>{const n=parseInt(String(h).slice(1),16);return[n>>16,n>>8&255,n&255]};
const cdist=(a,b)=>{const x=rgb(a),y=rgb(b);return hyp(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
function kit(i){const [,,p,s2]=TEAMS[i];return{p,s:cdist(s2,p)<70?'#ffffff':s2,t:txt(p),team:i}}
function rivalT(){const me=myT(),p=TEAMS[me][2];const ok=TEAMS.map((_,i)=>i).filter(i=>i!==me&&cdist(TEAMS[i][2],p)>150&&cdist(TEAMS[i][2],'#2f8a43')>110);return pick(ok.length?ok:[(me+1)%TEAMS.length])}
const SUF=/^(jr\.?|sr\.?|ii|iii|iv|v)$/i;
function lastName(n){const w=String(n).split(' ').filter(x=>!SUF.test(x));return w.length>1?w.slice(1).join(' '):(w[0]||n)}
function guy(team,name,dflt,num){return{name:name||dflt,last:name?lastName(name):dflt,num:String((name&&jersey(team,name))||num)}}
function mine(slot){const i=myT(),S=HUD.state(),d=Object.assign({},realDepth(i),(S.depth&&S.depth[i])||{});return guy(i,d[slot],{QB:'QB',RB:'RB',X:'WR',Z:'WR',S:'WR'}[slot]||slot,{QB:12,RB:22,X:11,Z:81,S:18}[slot]||1)}
function grpGuy(team,groups,k,dflt,num,f){const r=byGrp(team,groups).filter(f||(()=>true))[k];return guy(team,r&&r[0],dflt,num)}
const accent=()=>{const a=accOf(myT());return a==TEAMS[myT()][2]?'#ffffff':a};

/* ---------- sound (all synthesized) ---------- */
let noiseBuf=null;
function A(){if(db().mute)return null;try{return HUD.audio()||null}catch(e){return null}}
function tone(ac,f,t,len,type,g0,f2){const o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(g0||.08,t+.01);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.05)}
function noise(ac,t,len,f,q,g0,f2){if(!noiseBuf||noiseBuf.sampleRate!==ac.sampleRate){const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noiseBuf=b}
 const src=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();src.buffer=noiseBuf;fl.type='bandpass';fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+len);fl.Q.value=q||1;g.gain.setValueAtTime(g0||.2,t);g.gain.exponentialRampToValueAtTime(.001,t+len);src.connect(fl).connect(g).connect(ac.destination);src.start(t);src.stop(t+len+.05)}
const SFX={
 throw:(a,t)=>noise(a,t,.3,500,2,.3,2600),
 swish:(a,t)=>noise(a,t,.18,1900,3,.25,700),
 catch:(a,t)=>{tone(a,160,t,.12,'sine',.28,70);noise(a,t,.06,1300,1,.18)},
 ding:(a,t)=>{tone(a,880,t,.12,'triangle',.1);tone(a,1320,t+.08,.22,'triangle',.1)},
 combo:(a,t)=>[660,880,1100,1320].forEach((f,i)=>tone(a,f,t+i*.06,.14,'square',.035)),
 hit:(a,t)=>{noise(a,t,.22,320,.8,.55,90);tone(a,95,t,.2,'sine',.3,40)},
 boom:(a,t)=>{noise(a,t,.38,220,.7,.7,60);tone(a,75,t,.32,'sine',.4,32)},
 miss:(a,t)=>tone(a,420,t,.32,'sawtooth',.045,150),
 beep:(a,t)=>tone(a,520,t,.12,'square',.05),
 tick:(a,t)=>tone(a,1050,t,.05,'square',.03),
 td:(a,t)=>[523,659,784,1047].forEach((f,i)=>tone(a,f,t+i*.12,i==3?.5:.14,'sawtooth',.06)),
 bounce:(a,t)=>tone(a,250,t,.09,'sine',.14,120)
};
function sfx(k){const a=A();if(!a||!SFX[k])return;try{SFX[k](a,a.currentTime+.005)}catch(e){}}
function whistle(){if(A())try{HUD.whistle()}catch(e){}}
function crowd(){if(A())try{HUD.crowd()}catch(e){}}

/* ---------- drawing kit ---------- */
function rr(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)}
function ell(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU)}
const OL='#0b0f16';

/* The field. Field coordinate F counts units down from the top goal line
   (flip puts that goal line at the bottom); off moves the camera. */
let fieldCache=null;
function field(c,V,o){
 if(o.cache){const k=SC*dpr,key=[o.off,o.flip,o.ez.p,o.ez.s,o.ez.name,o.los,V.x0,V.y0,V.x1,V.y1,k].join('|');
  if(!fieldCache||fieldCache.key!==key){const oc=document.createElement('canvas');oc.width=Math.max(1,Math.round((V.x1-V.x0)*k));oc.height=Math.max(1,Math.round((V.y1-V.y0)*k));
   const x=oc.getContext('2d');x.setTransform(k,0,0,k,-V.x0*k,-V.y0*k);field(x,V,Object.assign({},o,{cache:false}));fieldCache={key,oc}}
  c.drawImage(fieldCache.oc,V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);return}
 const toY=F=>o.flip?WH-(F-o.off):F-o.off;
 c.fillStyle='#1d5a2d';c.fillRect(V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);
 const Fa=o.flip?WH-V.y1+o.off:V.y0+o.off,Fb=o.flip?WH-V.y0+o.off:V.y1+o.off;
 const k0=Math.max(0,Math.floor(Fa/70)-1),k1=Math.min(19,Math.ceil(Fb/70)+1);
 for(let k=k0;k<=k1;k++){const a=toY(k*70),b=toY(k*70+70);c.fillStyle=k%2?'#2f8a43':'#2a7f3d';c.fillRect(0,Math.min(a,b),WW,Math.abs(b-a))}
 const e0=toY(-140),e1=toY(0);
 if(Math.max(e0,e1)>V.y0&&Math.min(e0,e1)<V.y1){const y=Math.min(e0,e1),h=Math.abs(e1-e0);
  c.fillStyle=o.ez.p;c.fillRect(0,y,WW,h);c.fillStyle='#ffffff10';for(let x=0;x<WW;x+=60)c.fillRect(x,y,30,h);
  if(o.ez.name){c.save();c.font=`800 74px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.strokeStyle='#00000055';const tx=String(o.ez.name).toUpperCase();
  c.strokeText(tx,WW/2,y+h/2+3);c.fillStyle=o.ez.s;c.fillText(tx,WW/2,y+h/2+3);c.restore()}}
 for(let j=Math.max(0,Math.floor(Fa/YD)-1);j<=Math.min(100,Math.ceil(Fb/YD)+1);j++){const y=toY(j*YD);c.fillStyle='#ffffff';
  if(j%5==0){c.globalAlpha=j==0?1:.6;c.fillRect(0,y-(j==0?3:1.5),WW,j==0?6:3)}
  else{c.globalAlpha=.55;c.fillRect(6,y-1,12,2);c.fillRect(WW-18,y-1,12,2);c.fillRect(232,y-1,12,2);c.fillRect(356,y-1,12,2)}
  c.globalAlpha=1;
  if(j%10==0&&j>0&&j<100){const n=j<=50?j:100-j;c.save();c.globalAlpha=.55;c.font=`800 40px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(n,64,y+(o.flip?-24:24));c.fillText(n,WW-64,y+(o.flip?-24:24));c.restore()}}
 c.fillStyle='#ffffff';c.fillRect(0,V.y0,6,V.y1-V.y0);c.fillRect(WW-6,V.y0,6,V.y1-V.y0);
 if(o.los!=null){c.fillStyle='#4aa3ff';c.globalAlpha=.85;c.fillRect(6,o.los-2,WW-12,4);c.globalAlpha=1}
}

/* ---------- the player sprite ----------
   Three views: 'b' (back, running up the field), 'f' (front, facing the camera)
   and 's' (side profile, mir=1 faces right). Jointed arms and legs, a run cycle
   driven by distance covered (ph) and speed (mv), helmet with stripe and
   facemask, shoulder pads, numbered jersey. Feet at (0,0), about 105 units tall. */
const PANT='#e6eaf0',PANT2='#c3c9d2',SLV='#262c36',SLV2='#1a1e25',GLOVE='#f5f7fa',CLEAT='#15191f',MASK='#cfd5dd';
const SHC=new Map();
function sh(h,k){const key=h+'|'+k;let v=SHC.get(key);if(!v){const [r,g,b]=rgb(h),f=x=>Math.round(clamp(k<0?x*(1+k):x+(255-x)*k,0,255));v=`rgb(${f(r)},${f(g)},${f(b)})`;SHC.set(key,v)}return v}
function seg(c,x1,y1,x2,y2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
/* a two-part limb; angles are measured from straight down, + swings toward +x */
function limb(c,x,y,a1,l1,a2,l2,w1,w2,c1,c2){const kx=x+Math.sin(a1)*l1,ky=y+Math.cos(a1)*l1,fx=kx+Math.sin(a2)*l2,fy=ky+Math.cos(a2)*l2;
 c.lineCap='round';c.strokeStyle=OL;c.lineWidth=w1+5;seg(c,x,y,kx,ky);c.lineWidth=w2+5;seg(c,kx,ky,fx,fy);
 c.strokeStyle=c1;c.lineWidth=w1;seg(c,x,y,kx,ky);c.strokeStyle=c2;c.lineWidth=w2;seg(c,kx,ky,fx,fy);return[fx,fy]}
function glove(c,x,y,r=5.5){c.fillStyle=GLOVE;c.strokeStyle=OL;c.lineWidth=2.5;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.stroke()}
function cleat(c,x,y,side){c.fillStyle=CLEAT;ell(c,x+(side?3:0),y,side?9.5:7.5,4.5);c.fill();c.fillStyle='#ffffff55';c.fillRect(x+(side?-5:-5),y+1.5,10,1.6)}
function numText(c,t,x,y,size,k,mir){c.save();c.translate(x,y);if(mir<0)c.scale(-1,1);c.font=`800 ${size}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=size*.22;c.strokeStyle=k.s;c.strokeText(t,0,0);c.fillStyle=k.t;c.fillText(t,0,0);c.restore()}
const lerpA=(keys,t)=>{t=clamp(t,0,1)*(keys.length-1);const i=Math.min(keys.length-2,Math.floor(t)),f=t-i;return keys[i].map((v,j)=>lerp(v,keys[i+1][j],f))};
function man(c,x,y,o){
 const k=o.k,sc=o.sc||1,lying=!!(o.down||o.dive>0);let view=o.view||(o.face?'f':'b'),mir=o.mir||1;const ph=o.ph||0,mv=o.mv==null?1:o.mv;
 if(lying){view='s';mir=o.dir||1}
 if(o.spin){const q=o.spin;if(q<.25){view='s';mir=1}else if(q<.5)view='f';else if(q<.75){view='s';mir=-1}else view='b'}
 c.save();c.translate(x,y);if(sc!==1)c.scale(sc,sc);if(o.al!=null)c.globalAlpha=o.al;
 c.fillStyle='rgba(0,0,0,.3)';if(lying){const f=o.down?1:Math.min(1,o.dive);ell(c,mir*44*f,0,26+26*f,9+3*f)}else ell(c,0,0,view=='s'?24:27,8.5);c.fill();
 if(o.ring){c.strokeStyle=o.ring;c.lineWidth=5;ell(c,0,0,38,15);c.stroke()}
 c.translate(0,-(o.hop||0));
 c.rotate(o.down?mir*1.45:o.dive?mir*Math.min(1,o.dive)*1.42:(o.lean||0));
 const bob=lying?0:-Math.abs(Math.sin(ph))*3.5*mv;
 const oo=lying&&!o.arms?Object.assign({},o,{arms:'up'}):o;
 if(view=='s')manSide(c,k,ph,lying?0:mv,mir,oo,bob);else manFB(c,k,ph,mv,view=='f',oo,bob);
 c.restore();
}
function helmetFB(c,k,front){const hy=-90;
 const g=c.createRadialGradient(-6,hy-8,2,0,hy,19);g.addColorStop(0,sh(k.p,.55));g.addColorStop(.45,k.p);g.addColorStop(1,sh(k.p,-.4));
 c.fillStyle=g;c.beginPath();c.arc(0,hy,17,0,TAU);c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
 c.save();c.beginPath();c.arc(0,hy,15.5,0,TAU);c.clip();const L=front?12:40;c.fillStyle=OL;c.fillRect(-5.5,hy-20,11,L);c.fillStyle=k.s;c.fillRect(-3.5,hy-20,7,L);
 if(!front){c.fillStyle='#00000033';c.fillRect(-16,hy+8,32,10)}c.restore();
 if(front){c.fillStyle='#0b0f16';rr(c,-11.5,hy-4,23,10,4);c.fill();
  c.strokeStyle=MASK;c.lineWidth=2.6;c.lineCap='round';c.beginPath();c.moveTo(-13,hy+1);c.lineTo(13,hy+1);c.moveTo(-10,hy+7);c.lineTo(10,hy+7);c.moveTo(0,hy+1);c.lineTo(0,hy+12);
  c.moveTo(-13,hy+1);c.quadraticCurveTo(-12,hy+11,-4,hy+13.5);c.lineTo(4,hy+13.5);c.quadraticCurveTo(12,hy+11,13,hy+1);c.stroke()}
 c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2.5;c.beginPath();c.arc(0,hy,12,-2.7,-1.9);c.stroke()}
function manFB(c,k,ph,mv,front,o,bob){
 const sw=Math.sin(ph)*mv;
 for(const L of[-1,1]){const u=Math.max(0,L*sw);const f=limb(c,L*9,-37,L*.08,17-u*7,L*.03,17-u*6,14,11,PANT,k.p);cleat(c,f[0],f[1]+2,false)}
 c.translate(0,bob);
 rr(c,-17,-44,34,11,5);c.fillStyle=PANT;c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
 const g=c.createLinearGradient(-26,-80,22,-34);g.addColorStop(0,sh(k.p,.28));g.addColorStop(.55,k.p);g.addColorStop(1,sh(k.p,-.32));
 c.beginPath();c.moveTo(-17,-36);c.lineTo(-20,-58);c.quadraticCurveTo(-32,-61,-30,-70);c.quadraticCurveTo(-28,-80,-12,-80);c.lineTo(12,-80);c.quadraticCurveTo(28,-80,30,-70);c.quadraticCurveTo(32,-61,20,-58);c.lineTo(17,-36);c.closePath();
 c.fillStyle=g;c.fill();c.lineJoin='round';c.lineWidth=3;c.strokeStyle=OL;c.stroke();
 c.fillStyle=k.s;c.fillRect(-17,-40,34,3);
 c.strokeStyle=k.s;c.lineWidth=3.5;c.lineCap='butt';c.beginPath();c.moveTo(-29.5,-64);c.lineTo(-21,-62);c.moveTo(29.5,-64);c.lineTo(21,-62);c.stroke();
 c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(-23,-76);c.quadraticCurveTo(-10,-79,2,-79);c.stroke();
 if(front){c.fillStyle=k.s;c.beginPath();c.moveTo(-8,-80);c.lineTo(0,-71);c.lineTo(8,-80);c.closePath();c.fill()}
 numText(c,k.num||'',0,front?-52:-55,front?19:25,k,1);
 let ballAt=null;
 for(const L of[-1,1]){const u=Math.max(0,-L*sw);let a1=L*.22,a2=-L*(.45+u*1.1),l1=15-u*4,l2=13,gr=5.5;
  if(o.arms=='up'){a1=L*(Math.PI-.42);a2=L*(Math.PI-.18);l1=17;l2=15}
  else if(o.arms=='stiff'&&L==(o.adir||1)){a1=L*(Math.PI/2+.2);a2=L*(Math.PI/2+.32);l1=18;l2=18;gr=7.5}
  else if(o.arms=='throw'&&L==1)[a1,a2]=lerpA([[2.35,3.35],[3.05,3.2],[-.55,-1.05]],o.tt||0);
  else if(o.arms=='throw')[a1,a2]=[-.9,-2.05];
  else if(o.ball==L){a1=L*.12;a2=-L*1.5;l1=15;l2=13}
  const h=limb(c,L*25,-68,a1,l1,a2,l2,10,9,k.p,SLV);glove(c,h[0],h[1],gr);
  if(o.ball==L&&o.arms!='up'&&!(o.arms=='stiff'&&L==(o.adir||1)))ballAt=[h[0]-L*6,h[1]-2,L*.6];
  if(o.arms=='throw'&&L==1&&(o.tt||0)<.5)ballAt=[h[0],h[1]-6,-.9]}
 helmetFB(c,k,front);
 if(ballAt){c.save();c.translate(ballAt[0],ballAt[1]);c.rotate(ballAt[2]);ballShape(c,.95);c.restore()}
}
function manSide(c,k,ph,mv,mir,o,bob){
 c.scale(mir,1);const far=sh(k.p,-.32);
 const leg=(off,cP,cS)=>{const p=ph+off,tA=mv>.05?Math.sin(p)*.82*mv+.05:(off?-.13:.15),bend=mv>.05?(.22+Math.max(0,Math.cos(p))*1.25)*mv:.06;const f=limb(c,0,-37,tA,17,tA-bend,17,14,11,cP,cS);cleat(c,f[0],f[1]+1,true)};
 const lean=(fn)=>{c.save();c.translate(0,bob-37);c.rotate(.17*mv);c.translate(0,37);fn();c.restore()};
 let ballAt=null;
 const arm=near=>{const p=ph+(near?Math.PI:0);let a1=-Math.sin(p)*.95*mv,a2=a1+(.35+1.15*mv),l1=15,l2=14,gr=near?5.5:5;
  if(o.arms=='up'){a1=Math.PI-.55-(near?0:.2);a2=Math.PI-.3-(near?0:.2);l1=17;l2=15}
  else if(o.arms=='stiff'&&near){a1=Math.PI/2-.05;a2=Math.PI/2+.05;l1=18;l2=18;gr=7.5}
  else if(o.arms=='throw'&&near)[a1,a2]=lerpA([[-2.25,-2.95],[-3.3,-3.45],[-5.1,-5.5]],o.tt||0);
  else if(o.arms=='throw')[a1,a2]=[2.0,2.35];
  else if(o.ball&&near){a1=.35;a2=2.15;l1=14;l2=12}
  const h=limb(c,1,-68,a1,l1,a2,l2,10,9,near?k.p:far,near?SLV:SLV2);glove(c,h[0],h[1],gr);
  if(near&&o.ball&&o.arms!='up'&&o.arms!='stiff')ballAt=[h[0]-3,h[1]-3,.35];
  if(near&&o.arms=='throw'&&(o.tt||0)<.5)ballAt=[h[0],h[1]-5,-1.2]};
 leg(Math.PI,PANT2,sh(k.p,-.3));
 lean(()=>arm(false));
 leg(0,PANT,k.p);
 lean(()=>{
  rr(c,-14,-45,29,11,5);c.fillStyle=PANT;c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
  const g=c.createLinearGradient(-16,-80,16,-36);g.addColorStop(0,sh(k.p,.28));g.addColorStop(.6,k.p);g.addColorStop(1,sh(k.p,-.3));
  rr(c,-14,-77,30,42,11);c.fillStyle=g;c.fill();c.lineJoin='round';c.stroke();
  rr(c,-17,-81,34,18,9);c.fill();c.stroke();
  c.fillStyle=k.s;c.fillRect(-14,-41,30,3);
  c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(-11,-78);c.lineTo(8,-79);c.stroke();
  numText(c,k.num||'',1,-60,16,k,mir);
  const hx=5,hy=-91,hg=c.createRadialGradient(hx-4,hy-8,2,hx,hy,19);hg.addColorStop(0,sh(k.p,.55));hg.addColorStop(.45,k.p);hg.addColorStop(1,sh(k.p,-.4));
  c.fillStyle=hg;c.beginPath();c.arc(hx,hy,16.5,0,TAU);c.fill();c.lineWidth=3;c.strokeStyle=OL;c.stroke();
  c.save();c.beginPath();c.arc(hx,hy,15,0,TAU);c.clip();c.lineCap='butt';c.strokeStyle=OL;c.lineWidth=10;c.beginPath();c.arc(hx+2,hy+12,22,-Math.PI*.95,-Math.PI*.22);c.stroke();c.strokeStyle=k.s;c.lineWidth=6;c.stroke();c.restore();
  c.fillStyle=OL;c.beginPath();c.arc(hx-3,hy+3,2.8,0,TAU);c.fill();
  c.strokeStyle=MASK;c.lineWidth=2.6;c.lineCap='round';c.beginPath();c.moveTo(hx+12,hy-5);c.quadraticCurveTo(hx+23,hy-1,hx+21,hy+9);c.quadraticCurveTo(hx+18,hy+15,hx+8,hy+14);c.moveTo(hx+13,hy+2);c.lineTo(hx+22,hy+3);c.moveTo(hx+11,hy+8);c.lineTo(hx+20,hy+9);c.stroke();
  c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2.5;c.beginPath();c.arc(hx,hy,12,-2.6,-1.8);c.stroke();
  arm(true);
  if(ballAt){c.save();c.translate(ballAt[0],ballAt[1]);c.rotate(ballAt[2]);ballShape(c,.95);c.restore()}
 });
}
/* movement bookkeeping: velocity, run phase by distance, facing with hysteresis */
function track(o,dt,idle){const px=o._px==null?o.x:o._px,py=o._py==null?o.y:o._py,dx=o.x-px,dy=o.y-py;o._px=o.x;o._py=o.y;
 o.svx=lerp(o.svx||0,dx/dt,.25);o.svy=lerp(o.svy||0,dy/dt,.25);const sp=hyp(o.svx,o.svy);
 o.ph=(o.ph||0)+hyp(dx,dy)*.11;o.mv=lerp(o.mv||0,clamp(sp/150,0,1),.2);
 if(sp<25){if(idle)o.view=idle}else if(Math.abs(o.svx)>Math.abs(o.svy)*1.4){o.view='s';o.mir=sgn(o.svx)}else if(Math.abs(o.svy)>Math.abs(o.svx)*.9)o.view=o.svy<0?'b':'f';
 if(!o.view)o.view=idle||'b';o.lean=o.view=='s'?0:clamp(o.svx/1400,-.12,.12)}
const pose=o=>({view:o.view,mir:o.mir,ph:o.ph,mv:o.mv,lean:o.lean});
/* dust puffs on the grass */
function puff(x,y,n=9,sz=1){for(let i=0;i<n;i++){const a=rnd(0,TAU);FX.puffs.push({x:x+Math.cos(a)*12*sz,y:y+Math.sin(a)*4*sz,vx:Math.cos(a)*rnd(30,100)*sz,vy:Math.sin(a)*rnd(8,26)*sz-8,r:rnd(7,13)*sz,a:0,life:rnd(.45,.85)})}}
function puffDraw(c){for(const p of FX.puffs){const u=p.a/p.life;c.fillStyle=`rgba(222,208,176,${.55*(1-u)})`;c.beginPath();c.arc(p.x,p.y-p.r*.4,p.r,0,TAU);c.fill()}}
function ballShape(c,sz=1){c.save();c.scale(sz,sz);c.fillStyle='#8b4a22';c.strokeStyle='#3d1e0b';c.lineWidth=2;ell(c,0,0,13,8);c.fill();c.stroke();
 c.strokeStyle='#fff';c.lineWidth=1.6;c.beginPath();c.moveTo(-5,0);c.lineTo(5,0);for(let i=-3;i<=3;i+=2){c.moveTo(i,-2.5);c.lineTo(i,2.5)}c.moveTo(-9,-4);c.lineTo(-9,4);c.moveTo(9,-4);c.lineTo(9,4);c.stroke();c.restore()}
function ball(c,x,y,h,rot,shadow=true){if(shadow){const k=clamp(1-h/420,.35,1);c.fillStyle='rgba(0,0,0,.28)';ell(c,x,y,11*k,5*k);c.fill()}c.save();c.translate(x,y-h);c.rotate(rot);ballShape(c,1.15);c.restore()}
function tag(c,x,y,t,bg){c.save();c.font='700 15px Inter,system-ui,sans-serif';const w=c.measureText(t).width+16;c.fillStyle=bg||'rgba(5,8,12,.7)';rr(c,x-w/2,y,w,23,11.5);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+12);c.restore()}
function target(c,x,y,r,al=1){c.save();c.globalAlpha=Math.max(0,al);c.translate(x,y);c.scale(1,.55);[[1,'#ffffff'],[.74,'#ff4d4d'],[.48,'#ffffff'],[.22,'#ff4d4d']].forEach(([f,cl])=>{c.fillStyle=cl;c.beginPath();c.arc(0,0,r*f,0,TAU);c.fill()});c.lineWidth=3;c.strokeStyle='#0b0f1688';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.restore()}
function arrow(c,pts,col,w=7,dash){c.save();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';if(dash)c.setLineDash(dash);c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.stroke();c.setLineDash([]);
 const [x1,y1]=pts[pts.length-2],[x2,y2]=pts[pts.length-1],a=Math.atan2(y2-y1,x2-x1);c.translate(x2,y2);c.rotate(a);c.beginPath();c.moveTo(w*2.4,0);c.lineTo(-w*1.2,-w*1.9);c.lineTo(-w*1.2,w*1.9);c.closePath();c.fill();c.restore()}
function finger(c,x,y,r=26){c.save();c.fillStyle='#ffffffcc';c.strokeStyle=OL;c.lineWidth=3;c.beginPath();c.arc(x,y,r*.55,0,TAU);c.fill();c.stroke();c.strokeStyle='#ffffff99';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.restore()}
function bigText(c,t,y,col,size,al=1){bigText2(c,t,WW/2,y,col,size,al)}
function bigText2(c,t,x,y,col,size=34,al=1){c.save();c.globalAlpha=Math.max(0,Math.min(1,al));c.font=`800 ${size}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=size*.17;c.strokeStyle=OL;c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);c.restore()}

/* ---------- juice: pop text, particles, shake, flash ---------- */
const FX={pops:[],parts:[],puffs:[],shake:0,flash:0,flashC:'#fff'};
function pop(t,x,y,o={}){FX.pops.push({t,x:clamp(x,90,WW-90),y,c:o.c||'#fff',s:o.s||46,a:0,life:o.life||1.1})}
function burst(x,y,cs,n=16,sp=230){for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(.3,1)*sp;FX.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*.4,a:0,life:rnd(.5,.95),c:pick(cs),r:rnd(3,6.5)})}}
function shake(n){FX.shake=Math.max(FX.shake,n)}
function flash(col,a=.3){FX.flash=a;FX.flashC=col}
function fxStep(dt){FX.pops.forEach(p=>p.a+=dt);FX.pops=FX.pops.filter(p=>p.a<p.life);
 FX.parts.forEach(p=>{p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt});FX.parts=FX.parts.filter(p=>p.a<p.life);
 FX.puffs.forEach(p=>{p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.93;p.vy*=.93;p.r+=dt*26});FX.puffs=FX.puffs.filter(p=>p.a<p.life);
 FX.shake*=Math.pow(.004,dt);if(FX.shake<.4)FX.shake=0;FX.flash=Math.max(0,FX.flash-dt*1.4)}
const easeBack=t=>1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2);
function fxDraw(c){FX.parts.forEach(p=>{c.globalAlpha=1-p.a/p.life;c.fillStyle=p.c;c.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r)});c.globalAlpha=1;
 FX.pops.forEach(p=>{const u=p.a/p.life,k=u<.16?easeBack(u/.16):1,al=u>.7?1-(u-.7)/.3:1;c.save();c.globalAlpha=al;c.translate(p.x,p.y-u*60);c.scale(k,k);c.font=`800 ${p.s}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=p.s*.17;c.strokeStyle=OL;c.strokeText(p.t,0,0);c.fillStyle=p.c;c.fillText(p.t,0,0);c.restore()})}

/* ---------- engine ---------- */
const E={on:false,g:null,lv:0,phase:'idle',score:0,streak:0,bestStreak:0,left:0,lives:0,t:0,cnt:0,overT:0,raf:0,last:0,acc:0,paused:false,ptr:new Map(),keys:{},res:null,lastSec:99,endInfo:null};
let root,cv,cx,dpr=1,CW=0,CH=0,SC=1,OX=0,OY=0,V={x0:0,x1:WW,y0:0,y1:WH};
let s=null; // the running game's own state
function award(pts,x,y,word,col){E.score+=pts;if(word)pop(word,x,y-50,{c:col||'#fff',s:50});pop('+'+pts,x,y+(word?4:-30),{c:'#ffe066',s:32,life:.9})}
function streakUp(){E.streak++;E.bestStreak=Math.max(E.bestStreak,E.streak);if(E.streak>=3&&E.streak%3==0){const n=E.streak;setTimeout(()=>{if(E.on&&E.phase=='play'){pop(n+' IN A ROW!',300,300,{c:accent(),s:54,life:1.3});sfx('combo')}},250)}return Math.min(10,(E.streak-1)*2)}
function streakEnd(){E.streak=0}

function resize(){if(!cv||!cv.parentElement)return;const r=cv.parentElement.getBoundingClientRect();if(!r.width||!r.height)return;dpr=Math.min(2.5,window.devicePixelRatio||1);CW=r.width;CH=r.height;cv.width=Math.round(CW*dpr);cv.height=Math.round(CH*dpr);SC=Math.min(CW/WW,CH/WH);OX=(CW-WW*SC)/2;OY=(CH-WH*SC)/2;V={x0:-OX/SC,x1:(CW-OX)/SC,y0:-OY/SC,y1:(CH-OY)/SC};if(E.on&&s)draw()}
function toW(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left-OX)/SC,y:(e.clientY-r.top-OY)/SC}}

function start(id){
 const g=GAMES.find(x=>x.id==id);if(!g)return;
 A();// unlocks audio inside the tap
 const d=db();Object.assign(E,{g,lv:d.lv,score:0,streak:0,bestStreak:0,left:g.len,lives:g.lives||0,t:0,cnt:0,overT:0,phase:'count',paused:false,keys:{},res:null,lastSec:99,endInfo:null});E.ptr.clear();
 FX.pops=[];FX.parts=[];FX.puffs=[];FX.shake=0;FX.flash=0;
 qs('.ar-how',root).hidden=true;qs('.ar-stage',root).hidden=false;qs('.ar-card',root).hidden=true;
 const b=qs('.ar-act',root);b.hidden=!g.label;b.textContent=g.label||'';b.classList.remove('cd');
 qs('.ar-ex small',root).textContent=g.exLabel;
 g.init();E.on=true;resize();hud(true);
 E.last=performance.now();E.acc=0;cancelAnimationFrame(E.raf);E.raf=requestAnimationFrame(frame);sfx('beep');
}
function frame(ts){
 if(!E.on||E.paused)return;
 const dt=Math.min(.1,(ts-E.last)/1000);E.last=ts;E.acc+=dt;let n=0;
 while(E.acc>=STEP&&n<6){step(STEP);E.acc-=STEP;n++}if(n==6)E.acc=0;
 if(!E.on)return;draw();
 if(E.phase=='over'&&E.overT>3)return; // the end card is up: stop burning battery
 E.raf=requestAnimationFrame(frame);
}
function step(dt){
 fxStep(dt);
 if(E.phase=='count'){const c0=E.cnt;E.cnt+=dt;if(c0<.7&&E.cnt>=.7)sfx('beep');if(E.cnt>=1.4){E.phase='play';whistle();pop('HUT!',300,380,{c:accent(),s:120,life:.9})}return}
 if(E.phase=='play'){
  E.t+=dt;E.left-=dt;E.g.update(dt);
  const sec=Math.ceil(E.left);if(sec<=5&&sec<E.lastSec&&sec>0)sfx('tick');E.lastSec=sec;
  if(E.left<=0||(E.g.lives&&E.lives<=0)){E.left=Math.max(0,E.left);end(E.g.lives&&E.lives<=0?'over':'time')}
  hud();return}
 if(E.phase=='over'){E.overT+=dt;if(E.g.idle)E.g.idle(dt);if(E.overT>1.3&&qs('.ar-card',root).hidden)showEnd()}
}
function draw(){
 const c=cx;c.setTransform(1,0,0,1,0,0);c.fillStyle='#1d5a2d';c.fillRect(0,0,cv.width,cv.height);
 const sh=FX.shake,shx=sh?rnd(-sh,sh):0,shy=sh?rnd(-sh,sh):0;
 c.setTransform(dpr*SC,0,0,dpr*SC,dpr*(OX+shx*SC),dpr*(OY+shy*SC));
 E.g.draw(c);fxDraw(c);
 if(E.phase=='count')bigText(c,E.cnt<.7?'READY':'SET',360,'#fff',96);
 if(E.phase=='over')bigText(c,E.res=='over'?'GAME OVER':"TIME'S UP!",360,'#fff',90,E.overT*3);
 if(FX.flash>0){c.setTransform(1,0,0,1,0,0);c.globalAlpha=FX.flash;c.fillStyle=FX.flashC;c.fillRect(0,0,cv.width,cv.height);c.globalAlpha=1}
}
const hudC={};
function hudSet(sel,v){if(hudC[sel]!==v){hudC[sel]=v;const el=qs(sel,root);if(el)el.innerHTML=v}}
function hud(force){if(force)for(const k in hudC)delete hudC[k];
 hudSet('.ar-sc b',String(E.score));
 hudSet('.ar-sk b',E.streak>=3?`<span class="ar-hot">${E.streak}</span>`:String(E.streak));
 const t=Math.ceil(Math.max(0,E.left));hudSet('.ar-tm b',`<span class="${t<=5?'ar-low':''}">${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</span>`);
 hudSet('.ar-ex b',E.g.extra());
 const b=E.g.btn&&E.g.btn();if(b!=null&&b!==false){const el=qs('.ar-act',root),p=Math.round(b*20)*5;if(hudC.cd!==p){hudC.cd=p;el.classList.toggle('cd',p<100);el.style.setProperty('--cdp',p+'%')}}}
function end(why){E.phase='over';E.res=why;E.overT=0;E.ptr.clear();
 const g=E.g,d=db(),prev=d.best[g.id][E.lv]||0,rec=E.score>prev&&E.score>0;
 if(rec)d.best[g.id][E.lv]=E.score;d.plays=(d.plays||0)+1;
 const div=g.xpDiv*(1-.15*E.lv);let xp=Math.min(30,Math.floor(E.score/div));if(xp<2)xp=0;
 const day=new Date().toDateString();if(d.xpDay!==day){d.xpDay=day;d.xpN=0}xp=Math.min(xp,Math.max(0,150-(d.xpN||0)));d.xpN=(d.xpN||0)+xp;
 E.endInfo={prev,rec,xp};HUD.save();
 whistle();if(rec&&E.score>=20)setTimeout(()=>{if(!E.on)return;try{HUD.confetti(TEAMS[myT()][2],accOf(myT()))}catch(e){}crowd()},900);
}
function showEnd(){const g=E.g,{prev,rec,xp}=E.endInfo,c=qs('.ar-card',root);
 c.innerHTML=`<h2 class="ar-ct">${E.res=='over'?'Game over!':"Time's up!"}</h2>
 <div class="ar-big">${E.score}</div><div class="mut" style="font-weight:700">points · ${LV[E.lv]}</div>
 ${rec?'<div class="ar-rec">NEW RECORD!</div>':`<div class="mut" style="margin-top:6px">Best: <b style="color:var(--ink)">${Math.max(prev,E.score)}</b></div>`}
 <ul class="ar-stats">${g.stats().map(x=>`<li>${x}</li>`).join('')}<li>Best streak: <b>${E.bestStreak}</b></li></ul>
 ${xp?`<div class="ar-xp">+${xp} XP</div>`:'<div class="mut" style="font-size:15px">Score more to earn XP!</div>'}
 <div class="ar-btns"><button class="ghost" data-a="menu">Arcade</button><button class="acc" data-a="again">Play again</button></div>`;
 c.hidden=false;
 if(xp)setTimeout(()=>{try{HUD.addXP(xp,'Arcade: '+g.title)}catch(e){}},300);
}
function pause(){if(!E.on||E.phase=='over'||E.paused)return;E.paused=true;cancelAnimationFrame(E.raf);E.ptr.clear();const c=qs('.ar-card',root);
 c.innerHTML=`<h2 class="ar-ct">Paused</h2><p class="mut" style="font-size:17px">Take a break, Coach!</p><div class="ar-btns"><button class="ghost" data-a="quit">Quit</button><button class="acc" data-a="resume">Keep playing</button></div>`;c.hidden=false;draw()}
function resume(){if(!E.on||!E.paused)return;E.paused=false;qs('.ar-card',root).hidden=true;E.last=performance.now();E.acc=0;E.raf=requestAnimationFrame(frame)}
function stop(){E.on=false;E.paused=false;cancelAnimationFrame(E.raf);E.ptr.clear();s=null;if(root){qs('.ar-stage',root).hidden=true;qs('.ar-card',root).hidden=true}}
function quit(){stop();renderMenu()}

/* pointer input: games get down/move/up/tap in world units */
function onDown(e){if(!E.on||E.paused||E.phase=='over')return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
 const w=toW(e),now=performance.now(),p={id:e.pointerId,x:w.x,y:w.y,x0:w.x,y0:w.y,sx:e.clientX,sy:e.clientY,t:E.t,ts:now,lt:now,moved:0,dx:0,dy:0,vx:0,acted:false};E.ptr.set(e.pointerId,p);
 if(E.phase=='play'&&E.g.down)E.g.down(p,E.ptr.size)}
function onMove(e){const p=E.ptr.get(e.pointerId);if(!p)return;e.preventDefault();const w=toW(e),now=performance.now();p.dx=w.x-p.x;p.dy=w.y-p.y;p.vx=p.dx/Math.max(.004,(now-p.lt)/1000);p.lt=now;p.x=w.x;p.y=w.y;p.moved=Math.max(p.moved,hyp(e.clientX-p.sx,e.clientY-p.sy));if(E.phase=='play'&&E.g.move)E.g.move(p)}
function onUp(e,cancel){const p=E.ptr.get(e.pointerId);if(!p)return;E.ptr.delete(e.pointerId);if(E.phase!='play')return;
 const tap=!cancel&&!p.acted&&p.moved<18&&performance.now()-p.ts<320;if(E.g.up)E.g.up(p,tap);if(tap&&E.g.tap)E.g.tap(p)}
const KEYS=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '];
function onKey(e,down){if(!E.on||E.paused||E.phase!='play'||!KEYS.includes(e.key))return;e.preventDefault();if(e.repeat&&down)return;E.keys[e.key]=down;if(E.g.key)E.g.key(e.key,down)}
function keyDir(){return{x:(E.keys.ArrowRight?1:0)-(E.keys.ArrowLeft?1:0),y:(E.keys.ArrowDown?1:0)-(E.keys.ArrowUp?1:0)}}
/* relative drag (like a trackpad), shared by WR and Defense: a tap never teleports the player */
function dragTarget(p,o,gain=1.3){o.tx=clamp(o.tx+p.dx*gain,30,WW-30);o.ty=clamp(o.ty+p.dy*gain,o.ymin||140,o.ymax||770)}
function moveToTarget(o,spd,dt){const k=keyDir();if(k.x||k.y){o.tx=clamp(o.x+k.x*90,30,WW-30);o.ty=clamp(o.y+k.y*90,o.ymin||140,o.ymax||770)}
 const dx=o.tx-o.x,dy=o.ty-o.y,d=hyp(dx,dy);if(d>2){const m=Math.min(d,spd*dt);o.x+=dx/d*m;o.y+=dy/d*m}}

/* ============ 1. QB: Hit the Target ============ */
const GOAL=110,QLOS=600;
const QB={id:'qb',pos:'QB',title:'Hit the Target',len:60,xpDiv:9,exLabel:'Catches',
 how:['Drag back from the QB. Let go to throw!','Throw to where the receiver is going.','Hit a target for points. Hit a receiver for MORE!'],
 who:()=>{const q=mine('QB');return`Your QB: #${q.num} ${q.name}`},
 init(){const rt=rivalT();s={qbg:mine('QB'),wr:['X','Z','S'].map(mine),k:kit(myT()),r:kit(rt),dg:[0,1,2].map(i=>grpGuy(rt,['DB'],i,'CB',20+i)),qb:{x:300,y:700,tt:1},recv:[],defs:[],hoops:[],rush:[],ball:null,drag:null,over:0,reps:0,t:0,stats:{att:0,cat:0,long:0,td:0}};qbRep()},
 extra:()=>String(s.stats.cat),
 stats:()=>[`Catches: <b>${s.stats.cat}</b> of ${s.stats.att}`,`Longest: <b>${s.stats.long}</b> yards`,`Touchdowns: <b>${s.stats.td}</b>`],
 down(p){if(s.ball||s.over>0||s.drag)return;if(p.y<380&&hyp(p.x-s.qb.x,p.y-s.qb.y)>220)return;s.drag={id:p.id,x0:p.x,y0:p.y,x:p.x,y:p.y}},
 move(p){if(s.drag&&p.id===s.drag.id){s.drag.x=p.x;s.drag.y=p.y}},
 up(p){if(!s.drag||p.id!==s.drag.id)return;const v=qbAim();s.drag=null;if(v&&!s.ball&&s.over<=0)qbThrow(v)},
 update(dt){
  const lv=E.lv,spd=[125,148,170][lv];s.t+=dt;
  for(const r of s.recv){if(s.t>s.hike&&!r.caught){const w=r.trk||r.way[r.wi];if(w){const dx=w.x-r.x,dy=w.y-r.y,d=hyp(dx,dy);if(d<4){if(!r.trk)r.wi++}else{const m=Math.min(d,spd*(r.trk?1.15:1)*dt);r.x+=dx/d*m;r.y+=dy/d*m}}else r.done+=dt}
   if(r.caught)r.y-=60*dt;r.jump=Math.max(0,r.jump-dt);track(r,dt,'f')}
  for(const d of s.defs){const r=d.tgt,tx=r.x+d.ox,ty=r.y-30,dx=tx-d.x,dy=ty-d.y,dd=hyp(dx,dy);if(dd>2&&s.t>s.hike){const m=Math.min(dd,spd*[0,.8,.94][lv]*(dd>90?1.25:1)*dt);d.x+=dx/dd*m;d.y+=dy/dd*m}d.jump=Math.max(0,d.jump-dt);track(d,dt,'f')}
  if(lv&&!s.ball&&s.over<=0&&s.t>s.hike){s.hold+=dt;const lim=[0,6.5,4.6][lv],u=Math.min(1,s.hold/lim);s.rush.forEach((q,i)=>{q.y=540+u*125;track(q,dt,'f');q.x=lerp(q.x0,300+(i?28:-28),u)});
   if(s.hold>=lim){pop('SACKED!',300,560,{c:'#ff6b6b',s:56});sfx('hit');shake(10);streakEnd();s.over=1.2;s.drag=null}}
  s.qb.tt=s.drag?0:Math.min(1,(s.qb.tt==null?1:s.qb.tt)+dt/.32);
  const b=s.ball;if(b){b.t+=dt;if(!b.done&&b.t>=b.T)qbLand(b);if(b.done&&!b.caught)b.bt+=dt}
  for(const h of s.hoops)if(h.hit)h.hit+=dt*1.5;
  if(s.over>0){s.over-=dt;if(s.over<=0)qbRep()}
  else if(!s.ball&&!lv&&s.recv.every(r=>r.done>2.6))s.over=.01;
 },
 draw(c){
  field(c,V,{off:-GOAL,ez:{p:s.k.p,s:s.k.s,name:tn(myT())},los:QLOS,cache:1});puffDraw(c);
  for(const h of s.hoops)if(h.hit<.5)target(c,h.x,h.y,h.r*(1+h.hit*.8),1-h.hit*2);
  if(!E.lv)for(const r of s.recv)if(!r.caught){c.strokeStyle='#ffffff55';c.lineWidth=3;c.setLineDash([8,8]);ell(c,r.x,r.y,58,32);c.stroke();c.setLineDash([])}
  const v=s.drag&&qbAim();
  if(v){const fr=[1,.72,.46][E.lv],n=26;c.fillStyle='#ffffff';for(let i=1;i<=n*fr;i++){const u=i/n,p=qbPos(v,u);c.globalAlpha=.9-u*.5;c.beginPath();c.arc(p.x,p.y-p.h,4.5,0,TAU);c.fill()}c.globalAlpha=1;
   if(E.lv<2){c.strokeStyle=accent();c.lineWidth=4;ell(c,v.lx,v.ly,22,12);c.stroke()}
   c.strokeStyle='#ffffffaa';c.lineWidth=4;c.setLineDash([6,8]);c.beginPath();c.moveTo(s.drag.x0,s.drag.y0);c.lineTo(s.drag.x,s.drag.y);c.stroke();c.setLineDash([]);finger(c,s.drag.x,s.drag.y,24)}
  const ents=[];
  const B=s.ball,near=(q)=>B&&!B.done&&B.T-B.t<.45&&hyp(q.x-B.lx,q.y-B.ly)<120;
  s.recv.forEach(r=>ents.push([r.y,()=>man(c,r.x,r.y,{k:Object.assign({},s.k,{num:r.g.num}),...pose(r),hop:Math.sin(r.jump/.7*Math.PI)*28,arms:r.jump>0||near(r)?'up':null,ball:r.caught&&r.jump<=0?1:0})]));
  s.defs.forEach(d=>ents.push([d.y,()=>man(c,d.x,d.y,{k:Object.assign({},s.r,{num:d.g.num}),...pose(d),hop:Math.sin(d.jump/.6*Math.PI)*24,arms:d.jump>0||near(d)?'up':null})]));
  s.rush.forEach(q=>ents.push([q.y,()=>man(c,q.x,q.y,{k:Object.assign({},s.r,{num:q.num}),...pose(q),arms:'up'})]));
  ents.push([s.qb.y,()=>man(c,s.qb.x,s.qb.y,{k:Object.assign({},s.k,{num:s.qbg.num}),view:'b',mv:0,lean:s.drag?-.06:0,arms:s.drag||s.qb.tt<1?'throw':null,tt:s.qb.tt})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  if(s.t<2.2)s.recv.forEach(r=>tag(c,r.x,r.y+10,`#${r.g.num} ${r.g.last}`));
  tag(c,s.qb.x,s.qb.y+10,`#${s.qbg.num} ${s.qbg.last}`);
  const b=s.ball;if(b&&!b.caught){if(!b.done){const p=qbPos(b,b.t/b.T);ball(c,p.x,p.y,p.h,b.t*14)}else if(b.bt<.9){const u=b.bt;c.globalAlpha=1-u/.9;ball(c,b.lx+b.vx*u*.25,b.ly+b.vy*u*.25,Math.abs(Math.sin(u*9))*22*(1-u),u*20);c.globalAlpha=1}}
  if(!E.lv&&!s.ball&&!s.drag&&s.reps<=2&&s.over<=0&&s.t>.8){const u=(E.t*1.1)%1.4;if(u<1){c.globalAlpha=Math.min(1,(1-u)*3);finger(c,s.qb.x+30,s.qb.y-40+u*110,26);c.globalAlpha=1}bigText(c,'Drag back, then let go!',770,'#fff',36)}
  if(E.lv&&!s.ball&&s.over<=0&&s.t>s.hike){const u=Math.min(1,s.hold/[0,6.5,4.6][E.lv]);c.fillStyle='#0008';rr(c,200,748,200,14,7);c.fill();c.fillStyle=u>.7?'#ff6b6b':'#ffcf4d';rr(c,200,748,200*(1-u),14,7);c.fill()}
 }
};
function qbRoute(rt,x){const sd=x<300?-1:1,i=-sd,P=(dx,dy)=>({x:clamp(x+dx,45,555),y:Math.max(70,QLOS+dy)});
 return({go:[P(0,-500)],slant:[P(0,-50),P(i*230,-300)],out:[P(0,-210),P(sd*170,-210)],post:[P(0,-200),P(i*170,-470)],curl:[P(0,-270),P(i*18,-236)],corner:[P(0,-200),P(sd*170,-440)],cross:[P(0,-110),P(i*400,-230)],hitch:[P(0,-160),P(0,-142)]})[rt]}
function qbRep(){
 const lv=E.lv,lanes=lv?[85,515,220]:[110,490],rts=['go','slant','out','post','curl','corner','cross','hitch'];
 s.recv=lanes.map((x,i)=>({x,y:QLOS,way:qbRoute(pick(rts),x),wi:0,g:s.wr[i]||s.wr[0],ph:rnd(0,6),mv:0,done:0,jump:0,lean:0,caught:false}));
 s.defs=[];const nd=[0,1,3][lv],order=[0,1,2].sort(()=>Math.random()-.5);
 for(let i=0;i<nd;i++){const r=s.recv[order[i]%s.recv.length];s.defs.push({x:r.x+rnd(-20,20),y:r.y-80,tgt:r,ox:pick([-1,1])*rnd(34,44),ph:0,mv:0,jump:0,g:s.dg[i]})}
 s.hoops=[];const nh=[2,1,Math.random()<.5?1:0][lv];for(let i=0;i<nh;i++){let h,n=0;do{h={x:rnd(140,460),y:rnd(200,470),r:[56,44,36][lv],hit:0};n++}while(n<30&&(s.hoops.some(o=>hyp(o.x-h.x,o.y-h.y)<h.r*2.6)||lanes.some(x=>Math.abs(x-h.x)<h.r+30)));s.hoops.push(h)}
 s.rush=lv?[{x:250,x0:250,y:540,ph:0,num:'9'},{x:350,x0:350,y:540,ph:1,num:'93'}]:[];
 s.ball=null;s.drag=null;s.t=0;s.hike=.55;s.hold=0;s.over=0;s.reps++;
}
function qbAim(){const d=s.drag;if(!d)return null;let vx=d.x0-d.x,vy=d.y0-d.y;if(d.y<d.y0-4){vx=-vx;vy=-vy}const m=hyp(vx,vy);if(m<22)return null;
 const pw=clamp(m/230,0,1),dist=70+pw*620;const lx=clamp(s.qb.x+vx/m*dist,20,580),ly=clamp(s.qb.y+vy/m*dist,40,640);const dd=hyp(lx-s.qb.x,ly-s.qb.y);
 return{sx:s.qb.x+14,sy:s.qb.y,lx,ly,T:.34+dd/860,peak:dd*.22}}
function qbPos(b,u){return{x:lerp(b.sx,b.lx,u),y:lerp(b.sy,b.ly,u),h:lerp(96,40,u)+4*b.peak*u*(1-u)}}
function qbThrow(v){s.ball=Object.assign(v,{t:0,done:false,caught:null,bt:0,vx:(v.lx-v.sx),vy:(v.ly-v.sy)});s.qb.tt=0;s.stats.att++;sfx('throw');
 // a receiver tracks a ball thrown near him (more help on easier levels)
 const lv=E.lv,help=[80,35,-1][lv],spd=[125,148,170][lv];let best=null,bg=1e9;
 for(const r of s.recv){const g=hyp(r.x-v.lx,r.y-v.ly)-spd*v.T*.9;if(g<bg){bg=g;best=r}}
 if(best&&bg<help)best.trk={x:v.lx,y:v.ly}}
function qbLand(b){
 b.done=true;s.over=1.15;const lv=E.lv,R=[58,44,36][lv],L={x:b.lx,y:b.ly},yds=Math.max(0,Math.round((QLOS-L.y)/YD));
 let r=null,rd=1e9;s.recv.forEach(q=>{const d=hyp(q.x-L.x,q.y-L.y);if(d<rd){rd=d;r=q}});
 let df=null,dd=1e9;s.defs.forEach(q=>{const d=hyp(q.x-L.x,q.y-L.y);if(d<dd){dd=d;df=q}});
 if(df&&dd<38&&dd<rd){b.caught=df;df.jump=.6;pop('PICKED OFF!',L.x,L.y-50,{c:'#ff6b6b',s:50});sfx('miss');shake(6);streakEnd();return}
 if(r&&rd<=R){b.caught=r;r.caught=true;r.jump=.7;s.stats.cat++;s.stats.long=Math.max(s.stats.long,yds);
  let pts=10+Math.round(yds/2),word=pick(['NICE!','GOT IT!','WOW!','CAUGHT!']);
  if(rd<R*.42){pts+=5;word=pick(['DIME!','PERFECT!','RIGHT ON HIM!'])}
  if(L.y<GOAL){pts+=10;word='TOUCHDOWN!';s.stats.td++;crowd();sfx('td');flash(s.k.s,.25);burst(L.x,L.y-40,[s.k.p,s.k.s,'#fff'],40,320)}else{sfx('catch');sfx('ding')}
  pts+=streakUp();award(pts,L.x,L.y-30,word,accent());burst(L.x,L.y-50,[s.k.s,'#fff'],14);shake(3);return}
 for(const h of s.hoops){if(h.hit)continue;const d=hyp(h.x-L.x,(h.y-L.y)/.55);if(d<=h.r){h.hit=.01;let pts=5+Math.round(yds/3),word=pick(['SWISH!','HIT IT!','NICE!']);if(d<h.r*.3){pts+=5;word='BULLSEYE!'}
  pts+=streakUp();award(pts,h.x,h.y-20,word,'#ffe066');burst(h.x,h.y,['#ff4d4d','#fff'],22);sfx('ding');b.caught=h;return}}
 pop('Missed',L.x,L.y-40,{c:'#d6dde6',s:36});sfx('bounce');streakEnd();
}

/* ============ 2. RB: Break Tackles ============ */
const RBY=640,RSTART=80*YD;
const RB={id:'rb',pos:'RB',title:'Break Tackles',len:75,label:'STIFF ARM',xpDiv:13,exLabel:'To go',
 how:['Slide your finger left and right to run.','Swipe fast to JUKE. Tap to SPIN.','Push STIFF ARM when a tackler is close!'],
 who:()=>{const r=mine('RB');return`Your RB: #${r.num} ${r.name}`},
 init(){const rt=rivalT();s={me:mine('RB'),k:kit(myT()),r:kit(rt),dg:byGrp(rt,['LB','DB','DL']).slice(0,12).map(x=>x[2]||'50'),x:300,tx:300,lean:0,F:RSTART,run0:RSTART,gain:0,juke:0,jcd:0,jdir:1,spin:0,scd:0,arm:0,acd:0,adir:1,stum:0,hp:[2,1,0][E.lv],ph:0,tk:[],wave:1.4,down:0,td:0,vx:0,stats:{yds:0,td:0,brk:0,long:0}};if(!s.dg.length)s.dg=['50','24','31']},
 extra:()=>String(Math.max(0,Math.ceil(s.F/YD))),
 stats:()=>[`Yards: <b>${s.stats.yds}</b>`,`Touchdowns: <b>${s.stats.td}</b>`,`Broken tackles: <b>${s.stats.brk}</b>`,`Longest run: <b>${s.stats.long}</b> yards`],
 btn:()=>s.acd>0?1-s.acd/[2.5,3.5,4.5][E.lv]:1,
 act(){if(s.down||s.td||s.acd>0)return;s.arm=.55;s.acd=[2.5,3.5,4.5][E.lv];let best=1e9;for(const t of s.tk)if(t.st=='chase'){const d=s.F-t.F;if(d>-20&&d<best){best=d;s.adir=sgn(t.x-s.x||1)}}sfx('swish')},
 move(p){if(s.down||s.td)return;s.tx=clamp(s.tx+p.dx*1.25,40,560);s.vx=s.vx*.5+p.vx*.5;if(Math.abs(s.vx)>950&&s.jcd<=0)rbJuke(sgn(s.vx))},
 up(p,tap){if(!tap&&s.jcd<=0&&performance.now()-p.ts<260&&Math.abs(p.x-p.x0)>45)rbJuke(sgn(p.x-p.x0));s.vx=0},
 tap(){if(!s||s.down||s.td||s.scd>0)return;s.spin=.001;s.scd=.65;sfx('swish')},
 key(k,d){if(!d)return;if(k=='ArrowLeft')rbJuke(-1);else if(k=='ArrowRight')rbJuke(1);else if(k=='ArrowUp')RB.tap();else if(k==' ')RB.act()},
 update(dt){
  const lv=E.lv;['jcd','scd','acd','arm','stum','juke'].forEach(k=>s[k]=Math.max(0,s[k]-dt));
  if(s.spin>0){s.spin+=dt/.5;if(s.spin>=1)s.spin=0}
  for(const t of s.tk)if(t.st=='fall'){t.x+=t.vx*dt;t.F+=t.vF*dt;t.vx*=.94;t.vF*=.94;t.rot=Math.min(1,t.rot+dt*4)}
  if(s.down>0||s.td>0){const k=s.down>0?'down':'td';s[k]-=dt;if(s.td>0)s.ph+=dt*8;if(s[k]<=0){s[k]=0;rbReset()}return}
  let spd=[118,132,146][lv];if(s.stum>0)spd*=.5;if(s.spin>0)spd*=.8;
  s.F-=spd*dt;s.pf=(s.pf||0)+spd*dt;
  const lat=s.juke>0?950:560,dx=s.tx-s.x,mvx=clamp(dx,-lat*dt,lat*dt);s.x+=mvx;s.ph+=(spd*dt+Math.abs(mvx))*.11;
  s.lvx=lerp(s.lvx||0,mvx/dt,.3);if(Math.abs(s.lvx)>330){s.view='s';s.mir=sgn(s.lvx);s.vt=.15}else if((s.vt=(s.vt||0)-dt)<=0)s.view='b';
  s.lean=(s.view=='s'?0:clamp(dx*.003,-.15,.15))+(s.stum>0?Math.sin(E.t*30)*.15:0);
  s.ghosts=(s.ghosts||[]).filter(g=>(g.a-=dt*2.2)>0);if(s.juke>0&&Math.round(E.t/STEP)%3==0)s.ghosts.push({x:s.x,view:s.view,mir:s.mir,ph:s.ph,a:.4});
  const g=Math.floor((s.run0-s.F)/YD);if(g>s.gain){E.score+=g-s.gain;s.stats.yds+=g-s.gain;s.gain=g}
  if(s.F<=0){s.td=2;s.stats.td++;s.stats.long=Math.max(s.stats.long,Math.round(s.run0/YD));award(30+streakUp(),300,RBY-140,'TOUCHDOWN!',accent());crowd();sfx('td');flash(s.k.s,.3);burst(s.x,RBY-60,[s.k.p,s.k.s,'#fff'],50,360);return}
  s.wave-=dt;const top=V.y0-140-RBY;
  if(s.wave<=0&&s.F+top>40){s.wave=[2.1,1.6,1.25][lv]*rnd(.85,1.15);const n=Math.floor(rnd([1,2,2][lv],[2,3,4][lv]+.99));const lanes=[80,175,270,365,460,540].sort(()=>Math.random()-.5).slice(0,n);
   lanes.forEach((x,i)=>s.tk.push({x:x+rnd(-20,20),F:s.F+top-i*rnd(30,90),st:'chase',ph:rnd(0,6),num:pick(s.dg),rot:0,vx:0,vF:0}))}
  const lat2=[70,105,140][lv],fwd=[55,75,95][lv];
  for(const t of s.tk){
   if(t.st=='chase'){const dF=s.F-t.F;t.F+=fwd*dt;if(dF>-10)t.x+=clamp(s.x-t.x,-lat2*dt,lat2*dt);
    if(Math.abs(dF)<26&&Math.abs(t.x-s.x)<42)rbHit(t);else if(dF<-60)t.st='gone'}
   else if(t.st=='gone')t.F+=fwd*dt;
   if(t.st!='fall'){t.y=t.F;track(t,dt,'f')}}
  s.tk=s.tk.filter(t=>t.F-(s.F-RBY)<V.y1+120);
 },
 draw(c){
  const off=s.F-RBY;field(c,V,{off,ez:{p:s.k.p,s:s.k.s,name:tn(myT())}});c.save();c.translate(0,s.pf||0);puffDraw(c);c.restore();
  const ents=[];
  for(const t of s.tk){const y=t.F-off,dF=s.F-t.F;
   let ring=null;if(t.st=='chase'&&dF>0&&dF<190&&!s.down&&!s.td)ring=E.lv<2&&dF>30&&dF<125?'#3ddc84':'#ffcf4d';
   ents.push([y,()=>{man(c,t.x,y,{k:Object.assign({},s.r,{num:t.num}),...pose(t),arms:t.st=='chase'&&dF<160?'up':null,down:t.st=='fall'&&t.rot>.5,dir:sgn(t.vx||1),dive:t.st=='fall'?t.rot:0,ring});if(ring&&E.lv<2)bigText2(c,'!',t.x,y-118,ring)}])}
  const td=s.td>0;
  (s.ghosts||[]).forEach(g=>ents.push([RBY-1,()=>man(c,g.x,RBY,{k:Object.assign({},s.k,{num:s.me.num}),view:g.view,mir:g.mir,ph:g.ph,al:g.a,ball:1})]));
  ents.push([RBY,()=>man(c,s.x,RBY,{k:Object.assign({},s.k,{num:s.me.num}),view:s.view,mir:s.mir,ph:s.ph,mv:s.down?0:1,lean:s.lean,spin:s.spin,ball:td?0:1,arms:td?'up':s.arm>0?'stiff':null,adir:s.adir,down:s.down>0,dir:s.ddir||1,hop:td?Math.abs(Math.sin(s.ph))*30:0})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  if(E.t<6&&!s.down)bigText(c,'Swipe = JUKE    Tap = SPIN',770,'#fff',34,6-E.t);
 }
};
function rbJuke(dir){if(!s||s.down||s.td||s.jcd>0)return;s.juke=.36;s.jdir=dir;s.jcd=.42;s.tx=clamp(s.x+dir*125,40,560);sfx('swish');puff(s.x-dir*8,RBY-s.pf,6,.8);burst(s.x,RBY,['#7cc46a','#c9e7b5'],8,120)}
function rbHit(t){
 const perfect=(s.juke>.24)||(s.spin>0&&s.spin<.3)||(s.arm>.42);
 if(s.juke>0||s.spin>0||s.arm>0){const stiff=s.arm>0&&!(s.juke>0||s.spin>0);
  t.st='fall';t.vx=sgn(t.x-s.x||1)*(stiff?240:170);t.vF=stiff?-260:-60;s.stats.brk++;
  let pts=stiff?7:5;const word=stiff?pick(['STIFF ARM!','TRUCK STICK!','BOOM!']):s.juke>0?pick(['JUKE!','ANKLES!','SEE YA!']):pick(['SPIN MOVE!','SPIN!']);
  if(perfect)pts+=3;pts+=streakUp();award(pts,s.x,RBY-120,word,stiff?'#ffcf4d':accent());if(perfect)pop('PERFECT!',s.x,RBY-200,{c:'#3ddc84',s:36});
  sfx(stiff?'boom':'swish');if(stiff)shake(7);puff(t.x,RBY-s.pf-10,8);burst(t.x,RBY-40,[s.r.p,s.r.s,'#fff'],12);return}
 if(s.hp>0){s.hp--;s.stum=.6;t.st='fall';t.vx=sgn(t.x-s.x||1)*120;t.vF=-40;pop('STAY UP!',s.x,RBY-130,{c:'#ffcf4d',s:44});sfx('hit');shake(5);return}
 t.st='fall';t.vx=sgn(s.x-t.x||1)*30;t.vF=0;t.rot=1;s.down=1.4;s.ddir=sgn(t.x-s.x||1);const y=Math.round((s.run0-s.F)/YD);s.stats.long=Math.max(s.stats.long,y);
 pop('DOWN!',s.x,RBY-130,{c:'#ff6b6b',s:52});pop(y+' yards',s.x,RBY-80,{c:'#fff',s:34});sfx('boom');shake(11);streakEnd();puff(s.x,RBY-s.pf,16,1.4);burst(s.x,RBY,['#7cc46a','#c9e7b5','#fff'],18,200);setTimeout(()=>{if(E.on)whistle()},400);
}
function rbReset(){s.ghosts=[];s.F=RSTART;s.run0=RSTART;s.gain=0;s.tk=[];s.x=s.tx=300;s.hp=[2,1,0][E.lv];s.wave=1.1;s.spin=0;s.juke=0;s.arm=0}

/* ============ 3. WR: Make the Catch ============ */
const WR={id:'wr',pos:'WR',title:'Make the Catch',len:60,label:'CATCH',xpDiv:11,exLabel:'Catches',
 how:['Watch the dark spot. That is where the ball lands.','Drag your receiver to the spot.','Tap CATCH when the ring turns green!'],
 who:()=>{const w=mine('X');return`Your WR: #${w.num} ${w.name}`},
 init(){const rt=rivalT();s={me:mine('X'),qbg:mine('QB'),k:kit(myT()),r:kit(rt),dg:grpGuy(rt,['DB'],0,'CB',24),p:{x:300,y:560,tx:300,ty:560,ph:0,mv:0,lean:0,dive:0,dir:1,jump:0,ymin:150,ymax:700},b:null,def:null,wait:.5,lock:0,qarm:0,stats:{cat:0,thr:0,dive:0}}},
 extra:()=>String(s.stats.cat),
 stats:()=>[`Catches: <b>${s.stats.cat}</b> of ${s.stats.thr}`,`Diving catches: <b>${s.stats.dive}</b>`],
 down(p,n){if(n>=2){p.acted=true;wrTry(p.t)}},
 move(p){if(!s.p.dive)dragTarget(p,s.p,1.3)},
 tap(p){wrTry(p.t)},
 act(){wrTry(E.t)},
 key(k,d){if(d&&k==' ')wrTry(E.t)},
 update(dt){
  const lv=E.lv,p=s.p;s.lock=Math.max(0,s.lock-dt);s.qarm=Math.max(0,s.qarm-dt);p.jump=Math.max(0,p.jump-dt);
  if(p.dive>0){const pd=p.dive;p.dive+=dt;if(pd<.25){const f=Math.min(dt,.25-pd)/.25;p.x+=p.dv.x*f;p.y+=p.dv.y*f}if(pd<.25&&p.dive>=.25){puff(p.x+p.dir*40,p.y,12,1.1);shake(3)}if(p.dive>.95){p.dive=0;p.tx=p.x;p.ty=p.y}}
  else moveToTarget(p,[430,370,330][lv],dt);
  track(p,dt,'f');
  const b=s.b;
  if(b){b.t=E.t-b.t0;if(!b.res&&b.t>=b.T+wrWin()+(E.ptr.size?.14:0))wrResolve(null)}
  const d=s.def;if(d&&b){const tx=b.lx+d.side*16,ty=b.ly-10,dx=tx-d.x,dy=ty-d.y,dd=hyp(dx,dy);if(dd>3&&!b.res){const m=Math.min(dd,d.spd*dt);d.x+=dx/dd*m;d.y+=dy/dd*m}d.jump=Math.max(0,d.jump-dt);track(d,dt,'f')}
  if(!b||b.res){s.wait-=dt;if(s.wait<=0)wrThrow()}
 },
 draw(c){
  field(c,V,{off:-GOAL,ez:{p:s.k.p,s:s.k.s,name:tn(myT())},cache:1});puffDraw(c);
  const b=s.b,lv=E.lv,R=wrR(),p=s.p;
  if(b&&!b.res){const u=Math.min(1,b.t/b.T);
   if(lv<2){c.strokeStyle='#ffffff66';c.lineWidth=3;c.setLineDash([8,8]);ell(c,b.lx,b.ly,R,R*.55);c.stroke();c.setLineDash([])}
   c.fillStyle=`rgba(0,0,0,${.18+.4*u})`;ell(c,b.lx,b.ly,10+14*u,5+7*u);c.fill();
   const good=Math.abs(b.t-b.T)<=wrWin(),rg=Math.max(16,16+120*(1-u));
   if(good){c.fillStyle='#3ddc8440';ell(c,b.lx,b.ly,rg+12,(rg+12)*.55);c.fill()}
   c.strokeStyle=good?'#3ddc84':'#ffffff';c.lineWidth=good?8:5;ell(c,b.lx,b.ly,rg,rg*.55);c.stroke()}
  const ents=[],reach=b&&!b.res&&b.t>b.T-.5;
  ents.push([p.y,()=>man(c,p.x,p.y,{k:Object.assign({},s.k,{num:s.me.num}),...pose(p),dive:p.dive>0?Math.min(1,p.dive/.2):0,dir:p.dir,arms:p.dive>0||p.jump>0||reach?'up':null,hop:p.jump>0?Math.sin(p.jump/.6*Math.PI)*26:0,ball:b&&b.caught&&p.jump<=0&&!p.dive?1:0})]);
  if(s.def){const d=s.def;ents.push([d.y,()=>man(c,d.x,d.y,{k:Object.assign({},s.r,{num:s.dg.num}),...pose(d),arms:reach||d.jump>0?'up':null,hop:d.jump>0?Math.sin(d.jump/.6*Math.PI)*22:0})])}
  const qt=s.qarm>0?1-s.qarm/.3:((!b||b.res)&&s.wait<.45?0:1);ents.push([808,()=>man(c,300,808,{k:Object.assign({},s.k,{num:s.qbg.num}),view:'b',mv:0,arms:qt<1?'throw':null,tt:qt})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  tag(c,p.x,p.y+10,`#${s.me.num} ${s.me.last}`);
  if(b){const air=!b.caught&&b.t<b.T,u=Math.min(1,b.t/b.T);
   if(!b.res||air){const x=lerp(b.sx,b.lx,u),y=lerp(b.sy,b.ly,u),h=lerp(100,48,u)+4*b.peak*u*(1-u);ball(c,x,y,Math.max(0,h-(b.t>b.T?(b.t-b.T)*240:0)),b.t*12,false)}
   else if(b.caught){if(p.dive>0||p.jump>0)ball(c,p.x+(p.dive?p.dir*30:0),p.y,p.dive?20:86+(p.jump>0?Math.sin(p.jump/.6*Math.PI)*26:0),0,false)}
   else{const q=b.t-b.T;if(q<.9){c.globalAlpha=1-q/.9;ball(c,b.lx+b.dx*q*.12,b.ly+b.dy*q*.12,Math.abs(Math.sin(q*9))*24*(1-q),q*20);c.globalAlpha=1}}}
  if(s.stats.thr<=2&&E.t<9)bigText(c,'Drag him to the spot. Tap on green!',150,'#fff',34);
 }
};
const wrWin=()=>[.32,.21,.14][E.lv],wrR=()=>[64,50,42][E.lv];
function wrThrow(){const lv=E.lv,T=[1.75,1.5,1.28][lv],spd=[430,370,330][lv],R=wrR(),p=s.p;
 let x,y,n=0;do{const a=rnd(0,TAU),d=rnd(60,Math.min(spd*T*.8,330))+(Math.random()<.22?R+40:0);x=p.x+Math.cos(a)*d;y=p.y+Math.sin(a)*d*.8;n++}while((x<70||x>530||y<175||y>650)&&n<40);
 x=clamp(x,70,530);y=clamp(y,175,650);
 s.b={sx:300,sy:760,lx:x,ly:y,t0:E.t,t:0,T,peak:150+hyp(x-300,y-760)*.15,res:0,caught:false,dx:x-300,dy:y-760};s.stats.thr++;s.qarm=.3;sfx('throw');
 s.def=null;if(lv){const side=Math.random()<.5?-1:1;s.def={x:side<0?-20:620,y:clamp(y+rnd(-80,80),160,700),side:-side,spd:[0,215,270][lv]*rnd(.92,1.08),ph:0,mv:0,jump:0}}}
function wrTry(tDown){const b=s&&s.b;if(!b||b.res||s.lock>0||s.p.dive)return;const win=wrWin(),dt0=(tDown??E.t)-b.t0-b.T;
 if(dt0<-win){if(E.lv==0){pop('Wait for green!',b.lx,b.ly-60,{c:'#ffcf4d',s:34});s.lock=.3;return}b.res=1;s.wait=1.1;pop('Too early!',b.lx,b.ly-60,{c:'#ffcf4d',s:40});sfx('miss');streakEnd();return}
 wrResolve({dt:Math.abs(dt0)})}
function wrResolve(tap){
 const b=s.b,lv=E.lv,R=wrR(),DV=[100,82,70][lv],p=s.p;b.res=1;s.wait=1.1;
 const d=hyp(p.x-b.lx,p.y-b.ly),df=s.def?hyp(s.def.x-b.lx,s.def.y-b.ly):1e9;
 if(!tap){if(lv==0&&d<=R){wrCatch(5,'CAUGHT!',false);pop('Tap on green = more!',300,140,{c:'#fff',s:30,life:1.6})}else{pop('Missed!',b.lx,b.ly-60,{c:'#d6dde6',s:40});sfx('bounce');streakEnd()}return}
 if(d>R+DV){pop('Too far!',b.lx,b.ly-60,{c:'#d6dde6',s:40});sfx('miss');streakEnd();return}
 const perfect=tap.dt<wrWin()*.4,dive=d>R,cont=s.def&&df<52;
 if(cont&&!perfect&&(lv==2||df<d)){pop('KNOCKED AWAY!',b.lx,b.ly-60,{c:'#ff6b6b',s:44});s.def.jump=.6;sfx('hit');shake(5);streakEnd();return}
 if(dive){p.dive=.001;p.dir=sgn(b.lx-p.x||1);p.dv={x:b.lx-p.x,y:b.ly-p.y};s.stats.dive++}
 let pts=10,word=pick(['GOT IT!','NICE!','CAUGHT!']);if(perfect){pts+=5;word=pick(['SNAG!','PERFECT!'])}if(dive){pts+=10;word='DIVING CATCH!'}if(cont){pts+=10;word='WHAT A CATCH!'}
 wrCatch(pts,word,true)}
function wrCatch(pts,word,good){const b=s.b;b.caught=true;s.stats.cat++;if(!s.p.dive)s.p.jump=.6;pts+=streakUp();award(pts,b.lx,b.ly-70,word,accent());sfx('catch');sfx('ding');burst(b.lx,b.ly-60,[s.k.s,'#fff'],14);shake(good?3:1)}

/* ============ 4. Defense: Make the Tackle ============ */
const DLOS=250,DGOAL=720;
const DF={id:'df',pos:'D',title:'Make the Tackle',len:90,lives:3,label:'TACKLE',xpDiv:9,exLabel:'Lives',
 how:['A runner comes at you. Drag to cut him off.','Get close. When his ring turns green, tap TACKLE!','Stop him behind the blue line for extra points!'],
 who:()=>{const g=grpGuy(myT(),['LB'],0,'LB',54);return`You are: #${g.num} ${g.name}`},
 init(){const rt=rivalT();s={me:grpGuy(myT(),['LB'],0,'LB',54),k:kit(myT()),r:kit(rt),car:[...byGrp(rt,['RB']).filter(r=>r[4]!='FB').slice(0,2),...byGrp(rt,['WR']).slice(0,2)].map(r=>guy(rt,r[0],'RB',r[2])),p:{x:300,y:600,tx:300,ty:600,ph:0,mv:0,lean:0,lunge:0,ldx:0,ldy:0,stum:0,down:0,ymin:200,ymax:760},c:null,wait:.4,n:0,stats:{tk:0,tfl:0,miss:0}};if(!s.car.length)s.car=[guy(rt,null,'RB',28)]},
 extra:()=>'<span class="ar-hearts">'+'♥'.repeat(Math.max(0,E.lives))+'<i>'+'♥'.repeat(Math.max(0,3-E.lives))+'</i></span>',
 stats:()=>[`Tackles: <b>${s.stats.tk}</b>`,`Tackles for loss: <b>${s.stats.tfl}</b>`,`Missed: <b>${s.stats.miss}</b>`],
 move(p){if(!s.p.lunge&&!s.p.stum)dragTarget(p,s.p,1.3)},
 down(p,n){if(n>=2){p.acted=true;dfLunge()}},
 tap(){dfLunge()},act(){dfLunge()},
 key(k,d){if(d&&k==' ')dfLunge()},
 update(dt){
  const lv=E.lv,p=s.p,c=s.c,R=dfR();
  p.stum=Math.max(0,p.stum-dt);p.down=Math.max(0,p.down-dt);
  if(p.lunge>0){p.lunge-=dt;const ls=[430,380,340][lv];p.x=clamp(p.x+p.ldx*ls*dt,30,570);p.y=clamp(p.y+p.ldy*ls*dt,140,770);p.tx=p.x;p.ty=p.y;
   if(c&&c.st=='run'&&hyp(c.x-p.x,c.y-p.y)<=R)dfTackle(p.lunge>.2);
   else if(p.lunge<=0){p.lunge=0;p.stum=.55;pop('WHIFF!',p.x,p.y-120,{c:'#d6dde6',s:40});puff(p.x+sgn(p.ldx||1)*40,p.y,10,1.1);sfx('miss');if(lv>0&&c&&c.st=='run'){c.st='free';c.spd*=1.25;E.lives--;s.stats.miss++;streakEnd();shake(5);pop('He got away!',300,330,{c:'#ff6b6b',s:44})}}}
  else if(!p.stum&&!p.down)moveToTarget(p,[340,320,300][lv],dt);
  track(p,dt,'b');
  if(c){if(c.st!='down')track(c,dt,'f');
   if(c.st=='run'||c.st=='free'){c.y+=c.spd*dt;
    if(c.st=='run'){c.cut-=dt;if(c.tell>0){c.tell-=dt;if(c.tell<=0)c.lane=c.next}
     else if(c.cut<=0){const near=hyp(c.x-p.x,c.y-p.y)<270,away=sgn(c.x-p.x||rnd(-1,1)),dir=near?(Math.random()<.72?away:-away):pick([-1,1]);c.next=clamp(c.x+dir*rnd(110,200),60,540);if(Math.abs(c.next-c.x)<60)c.next=clamp(c.x-dir*150,60,540);c.tell=[.4,.26,.16][lv];c.cut=[1.3,.95,.72][lv]*rnd(.8,1.2)}}
    c.x+=clamp(c.lane-c.x,-c.lat*dt,c.lat*dt);
    c.spun=Math.max(0,c.spun-dt);
    if(c.st=='run'&&!p.lunge){const dd=hyp(c.x-p.x,c.y-p.y);if(dd<34){if(lv==0)dfTackle(false,true);else if(c.spun<=0){c.spun=.7;c.lane=clamp(c.x+sgn(c.x-p.x||1)*140,60,540);pop('SPIN!',c.x,c.y-120,{c:'#ff6b6b',s:36});sfx('swish')}}}
    if(c.y>=DGOAL&&(c.st=='run'||c.st=='free')){if(c.st=='run'){E.lives--;s.stats.miss++;streakEnd();shake(5)}c.st='scored';pop('He scored!',300,DGOAL-120,{c:'#ff6b6b',s:48});sfx('miss');s.wait=1.3}}}
  if(!c||c.st=='down'||c.st=='scored'){s.wait-=dt;if(s.wait<=0&&E.lives>0)dfSpawn()}
 },
 draw(c){
  field(c,V,{off:-80,flip:true,ez:{p:s.k.p,s:s.k.s,name:tn(myT())},los:DLOS,cache:1});puffDraw(c);
  const p=s.p,car=s.c,lv=E.lv,R=dfR();
  if(car&&car.st=='run'&&lv==0){c.strokeStyle='#ffffff77';c.lineWidth=4;c.setLineDash([6,10]);c.beginPath();c.moveTo(car.x,car.y);const nx=car.tell>0?car.next:car.lane;c.lineTo(lerp(car.x,nx,.9),car.y+car.spd*.9);c.stroke();c.setLineDash([])}
  if(!p.lunge&&!p.down&&lv<2){c.strokeStyle='#ffffff33';c.lineWidth=3;ell(c,p.x,p.y,R,R*.55);c.stroke()}
  const ents=[];
  if(car){const inR=car.st=='run'&&hyp(car.x-p.x,car.y-p.y)<=R;
   ents.push([car.y,()=>{man(c,car.x,car.y,{k:Object.assign({},s.r,{num:car.g.num}),...pose(car),lean:(car.view=='s'?0:car.lean)+(car.tell>0?sgn(car.next-car.x)*.22:0),ball:car.st=='scored'?0:-1,arms:car.st=='scored'?'up':null,down:car.st=='down',dir:car.fdir||1,ring:car.st=='run'?(inR?'#3ddc84':'#ff6b6b'):null});
    if(car.st=='run'&&car.tell>0&&lv<2)arrow(c,[[car.x,car.y-122],[car.x+sgn(car.next-car.x)*48,car.y-122]],'#fff',6);
    if(car.st=='run'&&car.y<180)tag(c,car.x,car.y+12,`#${car.g.num} ${car.g.last}`)}])}
  ents.push([p.y,()=>man(c,p.x,p.y,{k:Object.assign({},s.k,{num:s.me.num}),...pose(p),lean:p.lean+(p.stum?Math.sin(E.t*30)*.15:0),dive:p.lunge>0?Math.min(1,(.3-p.lunge)/.12):0,dir:sgn(p.ldx||1),down:p.down>0,arms:p.lunge>0?'up':null})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  if(E.t<5)tag(c,p.x,p.y+12,`#${s.me.num} ${s.me.last}`);
  if(s.n<=1&&E.t<7)bigText(c,'Drag to cut him off. Tap on green!',785,'#fff',34);
 }
};
const dfR=()=>[95,76,62][E.lv];
function dfSpawn(){const lv=E.lv;s.n++;const x=rnd(170,430);s.c={x,y:110,lane:x,next:x,spd:[135,165,195][lv]+Math.min(45,s.n*3),lat:[150,205,255][lv],cut:rnd(.6,1),tell:0,ph:0,lean:0,st:'run',spun:0,g:pick(s.car)};s.p.down=0;sfx('beep')}
function dfLunge(){if(!s)return;const p=s.p,c=s.c;if(!c||c.st!='run'||p.lunge>0||p.stum>0||p.down>0)return;const dx=c.x-p.x,dy=c.y-p.y,d=hyp(dx,dy)||1;p.lunge=.3;p.ldx=dx/d;p.ldy=dy/d;sfx('swish')}
function dfTackle(big,auto){const c=s.c,p=s.p;c.st='down';c.fdir=sgn(c.x-p.x||1);p.lunge=0;p.down=.9;p.ldx=c.fdir;s.stats.tk++;s.wait=1.3;
 const tfl=c.y<DLOS;let pts=auto?5:10,word=auto?'STOPPED!':pick(['TACKLE!','GOT HIM!','BOOM!']);
 if(big&&!auto){pts+=5;word='BIG HIT!'}if(tfl){pts+=15;word='TACKLE FOR LOSS!';s.stats.tfl++;crowd();flash(s.k.s,.25)}
 pts+=streakUp();award(pts,c.x,c.y-80,word,tfl?'#ffcf4d':accent());sfx(big||tfl?'boom':'hit');shake(big||tfl?12:7);burst(c.x,c.y-20,['#7cc46a','#c9e7b5',s.k.p,s.k.s],22,260);puff(c.x,c.y,16,1.4);puff(p.x,p.y,8,1);setTimeout(()=>{if(E.on)whistle()},450)}

const GAMES=[QB,RB,WR,DF];

/* ---------- pictures for the tiles and the how-to card ---------- */
let PR=1;
function picFrame(c,w,h,rx,ry,rw,rh){const k=Math.max(w/rw,h/rh),ox=(w-rw*k)/2-rx*k,oy=(h-rh*k)/2-ry*k;c.setTransform(k*PR,0,0,k*PR,ox*PR,oy*PR);return{x0:-ox/k,x1:(w-ox)/k,y0:-oy/k,y1:(h-oy)/k}}
let rivalPick=null;function rivalT0(){if(rivalPick==null||rivalPick==myT())rivalPick=rivalT();return rivalPick}
const PICS={
 qb(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),q=mine('QB'),x=mine('X');
  field(c,V2,{off:-GOAL,ez:{p:k.p,s:k.s,name:''},los:QLOS});target(c,430,440,56);
  arrow(c,[[170,600],[170,480],[245,415]],'#ffffffcc',6,[10,10]);
  man(c,215,450,{k:Object.assign({},k,{num:x.num}),ph:1,lean:.08});
  c.fillStyle='#fff';for(let i=1;i<14;i++){const u=i/14,px=lerp(314,262,u),py=lerp(690,415,u)-(lerp(96,40,u)+4*90*u*(1-u));c.globalAlpha=.9-u*.4;c.beginPath();c.arc(px,py,4.5,0,TAU);c.fill()}c.globalAlpha=1;
  man(c,300,700,{k:Object.assign({},k,{num:q.num}),mv:0,arms:'throw',ballUp:true,lean:-.08});
  c.strokeStyle='#ffffffaa';c.lineWidth=4;c.setLineDash([6,8]);c.beginPath();c.moveTo(310,650);c.lineTo(355,712);c.stroke();c.setLineDash([]);finger(c,358,715,24)},
 rb(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),r=kit(rivalT0()),b=mine('RB');
  field(c,V2,{off:-200,ez:{p:k.p,s:k.s,name:''}});
  man(c,230,480,{k:Object.assign({},r,{num:'54'}),face:true,arms:'up',ph:1,ring:'#3ddc84'});man(c,430,430,{k:Object.assign({},r,{num:'24'}),face:true,ph:2});
  arrow(c,[[300,690],[250,620],[350,560],[335,500]],'#ffffffcc',6,[10,10]);
  man(c,300,700,{k:Object.assign({},k,{num:b.num}),ball:1,ph:.6,lean:-.1});
  bigText2(c,'JUKE!',140,620,accent(),40);finger(c,450,690,24);arrow(c,[[425,690],[505,690]],'#ffffffcc',5)},
 wr(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),x=mine('X');
  field(c,V2,{off:-GOAL,ez:{p:k.p,s:k.s,name:''}});
  c.fillStyle='#3ddc8440';ell(c,390,480,52,29);c.fill();c.fillStyle='rgba(0,0,0,.5)';ell(c,390,480,22,12);c.fill();c.strokeStyle='#3ddc84';c.lineWidth=8;ell(c,390,480,40,22);c.stroke();
  ball(c,385,480,120,-.5,false);arrow(c,[[235,640],[335,535]],'#ffffffcc',6,[10,10]);
  man(c,220,665,{k:Object.assign({},k,{num:x.num}),ph:1,arms:'up',lean:.1});tag(c,220,675,`#${x.num} ${x.last}`);
  finger(c,480,650,26);bigText2(c,'TAP!',480,595,'#3ddc84',40)},
 df(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),r=kit(rivalT0()),m=grpGuy(myT(),['LB'],0,'LB',54);
  field(c,V2,{off:-80,flip:true,ez:{p:k.p,s:k.s,name:''},los:DLOS});
  man(c,360,450,{k:Object.assign({},r,{num:'28'}),face:true,ball:-1,ph:1,ring:'#3ddc84'});
  arrow(c,[[255,650],[325,520]],'#ffffffcc',6,[10,10]);
  man(c,240,675,{k:Object.assign({},k,{num:m.num}),ph:2});finger(c,470,660,26);bigText2(c,'TAP!',470,605,'#3ddc84',40)}
};
function paint(cvs,id){const w=cvs.clientWidth,h=cvs.clientHeight;if(!w||!h)return;PR=Math.min(2,window.devicePixelRatio||1);cvs.width=Math.round(w*PR);cvs.height=Math.round(h*PR);const c=cvs.getContext('2d');try{PICS[id](c,w,h)}catch(e){console.error('arcade pic',e)}PR=1}

/* ---------- screens ---------- */
const ICON='<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11.5" r=".6"/><circle cx="18" cy="14" r=".6"/>';
const CSS=`
.ar-sub{margin:-8px 0 16px;font-size:16px}
.ar-lv button{min-width:84px;font-weight:700}
.ar-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media(max-width:640px){.ar-grid{grid-template-columns:minmax(0,1fr)}}
.ar-tile{position:relative;display:grid;gap:10px;text-align:left;padding:12px 12px 16px;border-radius:22px;background:var(--card);border:1px solid var(--line);height:auto;min-height:0;overflow:hidden;box-shadow:inset 0 1px 0 #ffffff07,0 18px 40px -28px #000}
.ar-tile:hover{border-color:color-mix(in srgb,var(--acc) 50%,var(--line))}
.ar-tile:active{transform:scale(.98)}
.ar-pic{display:block;width:100%;aspect-ratio:16/9;border-radius:14px;background:#2a7f3d}
.ar-tt{display:flex;align-items:center;gap:10px;font:800 28px/1.05 var(--cond);letter-spacing:.3px;padding:0 4px}
.ar-pos{display:inline-grid;place-items:center;min-width:48px;height:36px;padding:0 9px;border-radius:10px;background:var(--p);color:var(--pt);font:800 21px var(--cond);border:1px solid #ffffff30;flex:none}
.ar-best{color:var(--mut);font-weight:600;font-size:15px;padding:0 4px}
.ar-best b{color:var(--ink);font:800 22px var(--cond)}
.ar-go{position:absolute;right:16px;bottom:14px;background:var(--acc);color:var(--acct);font:800 22px var(--cond);padding:6px 20px;border-radius:99px;letter-spacing:.4px}
.ar-how{position:fixed;inset:0;z-index:46;background:#000b;display:grid;place-items:center;padding:16px;overflow:auto}
.ar-howc{width:min(600px,100%);background:var(--card);border:1px solid var(--line);border-radius:26px;padding:20px;box-shadow:0 30px 80px #000a}
.ar-howc h2{font:800 34px/1 var(--cond);margin:0 0 12px;display:flex;align-items:center;gap:10px}
.ar-howc .ar-pic{border-radius:16px}
.ar-steps{list-style:none;margin:14px 0 6px;padding:0;display:grid;gap:10px}
.ar-steps li{display:grid;grid-template-columns:38px minmax(0,1fr);gap:12px;align-items:center;font-size:19px;font-weight:600;line-height:1.25}
.ar-steps li i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--acc);color:var(--acct);font:800 22px var(--cond);font-style:normal}
.ar-who{color:var(--mut);font-weight:600;margin:8px 0 0}
.ar-howc .row{margin-top:14px}
.ar-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px}
.ar-btns button{min-height:58px;font-size:19px;padding:0 22px;flex:1 1 140px;border-radius:16px}
.ar-stage{position:fixed;inset:0;z-index:45;background:#1d5a2d;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}
.ar-stage[hidden],.ar-how[hidden]{display:none}
.ar-hud{display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:#090d13ee;border-bottom:1px solid #ffffff18}
.ar-hud .ar-st{display:grid;justify-items:center;flex:1;min-width:0}
.ar-hud small{font-size:11px;color:var(--mut);font-weight:700;letter-spacing:.7px;text-transform:uppercase}
.ar-hud b{font:800 32px/1 var(--cond);white-space:nowrap}
.ar-hud .ar-sc b{font-size:38px;color:var(--acc2)}
.ar-hot{color:#ffb341}.ar-hot::after{content:" \\2605";font-size:.7em}
.ar-low{color:var(--bad)}
.ar-hearts{color:#ff5a6a;letter-spacing:2px}.ar-hearts i{color:#ffffff30;font-style:normal}
.ar-pause{width:54px;height:54px;padding:0;border-radius:16px;flex:none;display:grid;place-items:center}
.ar-pause svg{width:24px;height:24px;fill:currentColor}
.ar-play{position:relative;flex:1;min-height:0}
.ar-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.ar-act{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;padding:0;font:800 25px/1 var(--cond);letter-spacing:.6px;background:var(--acc);color:var(--acct);border:5px solid #ffffffd0;box-shadow:0 10px 30px #000a;touch-action:none;z-index:2}
.ar-act[hidden]{display:none}
.ar-act.cd{background:conic-gradient(var(--acc) var(--cdp,100%),#2a3442 0);color:#fff;text-shadow:0 1px 3px #000}
@media(max-width:600px){.ar-act{width:108px;height:108px;font-size:21px}.ar-hud b{font-size:26px}.ar-hud .ar-sc b{font-size:30px}}
.ar-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 32px));max-height:calc(100% - 24px);overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:26px;padding:22px;text-align:center;box-shadow:0 30px 80px #000c;z-index:3;animation:arIn .35s cubic-bezier(.2,.9,.3,1.3)}
.ar-card[hidden]{display:none}
@keyframes arIn{from{opacity:0;transform:translate(-50%,-45%) scale(.9)}}
.ar-ct{font:800 38px/1 var(--cond)}
.ar-big{font:800 84px/1 var(--cond);color:var(--acc2);margin-top:8px}
.ar-rec{display:inline-block;margin-top:8px;background:var(--warn);color:#111;font:800 26px var(--cond);padding:4px 16px;border-radius:99px;transform:rotate(-3deg)}
.ar-stats{list-style:none;padding:0;margin:14px 0 8px;display:grid;gap:4px;font-weight:600;font-size:17px}
.ar-xp{display:inline-block;background:color-mix(in srgb,var(--acc) 22%,var(--card2));border:1px solid var(--acc);border-radius:99px;padding:4px 14px;font:800 22px var(--cond)}
`;
const HTML=`<div class="ar-menu">
 <div class="vh"><h1>Arcade</h1><div class="seg ar-lv" role="group" aria-label="Level">${LV.map((l,i)=>`<button data-lv="${i}">${l}</button>`).join('')}</div><button class="ar-mute"></button></div>
 <p class="mut ar-sub">Pick a position. Beat your best score!</p>
 <div class="ar-grid"></div></div>
<div class="ar-how" hidden><div class="ar-howc"></div></div>
<div class="ar-stage" hidden>
 <div class="ar-hud"><button class="ar-pause" aria-label="Pause"><svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg></button>
  <div class="ar-st ar-sc"><small>Score</small><b>0</b></div><div class="ar-st ar-sk"><small>Streak</small><b>0</b></div><div class="ar-st ar-ex"><small></small><b></b></div><div class="ar-st ar-tm"><small>Time</small><b>1:00</b></div></div>
 <div class="ar-play"><canvas class="ar-cv"></canvas><button class="ar-act" hidden></button><div class="ar-card" hidden></div></div>
</div>`;

function renderMenu(){if(!root)return;const d=db();
 root.querySelectorAll('.ar-lv button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.lv===d.lv));
 qs('.ar-mute',root).textContent=d.mute?'Sound off':'Sound on';
 qs('.ar-grid',root).innerHTML=GAMES.map(g=>`<button class="ar-tile" data-g="${g.id}"><canvas class="ar-pic"></canvas><div class="ar-tt"><span class="ar-pos">${g.pos}</span>${esc(g.title)}</div><div class="ar-best">Best: <b>${d.best[g.id][d.lv]}</b> · ${LV[d.lv]}</div><span class="ar-go">Play</span></button>`).join('');
 requestAnimationFrame(()=>root.querySelectorAll('.ar-tile').forEach(t=>paint(qs('canvas',t),t.dataset.g)))}
function showHow(id){const g=GAMES.find(x=>x.id==id),d=db(),h=qs('.ar-how',root);
 qs('.ar-howc',h).innerHTML=`<h2><span class="ar-pos">${g.pos}</span>${esc(g.title)}</h2><canvas class="ar-pic"></canvas>
 <ol class="ar-steps">${g.how.map((t,i)=>`<li><i>${i+1}</i><span>${esc(t)}</span></li>`).join('')}</ol>
 <p class="ar-who">${esc(g.who())} · ${g.lives?'3 lives, ':''}${g.len} seconds</p>
 <div class="row"><span class="mut" style="font-weight:700">Level</span><div class="seg ar-lv2">${LV.map((l,i)=>`<button data-lv="${i}" aria-pressed="${i===d.lv}">${l}</button>`).join('')}</div></div>
 <div class="ar-btns"><button class="ghost" data-a="close">Back</button><button class="acc" data-a="play" data-g="${g.id}">Play!</button></div>`;
 h.hidden=false;requestAnimationFrame(()=>paint(qs('canvas',h),g.id))}

function mount(){
 const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 root=HUD.addView({id:'arcade',label:'Arcade',icon:ICON,html:HTML,onShow:()=>renderMenu()});
 cv=qs('.ar-cv',root);cx=cv.getContext('2d');
 cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('pointerup',e=>onUp(e));cv.addEventListener('pointercancel',e=>onUp(e,true));
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 const act=qs('.ar-act',root);act.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(E.on&&!E.paused&&E.phase=='play'&&E.g.act)E.g.act()});
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!root.contains(b))return;const d=db();
  if(b.dataset.lv!=null&&b.closest('.ar-lv,.ar-lv2')){d.lv=+b.dataset.lv;HUD.save();renderMenu();if(b.closest('.ar-lv2'))b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
  if(b.classList.contains('ar-mute')){d.mute=!d.mute;HUD.save();renderMenu();return}
  if(b.classList.contains('ar-tile')){showHow(b.dataset.g);return}
  if(b.classList.contains('ar-pause')){pause();return}
  const a=b.dataset.a;if(a=='close')qs('.ar-how',root).hidden=true;else if(a=='play')start(b.dataset.g);else if(a=='again')start(E.g.id);else if(a=='menu'||a=='quit')quit();else if(a=='resume')resume()});
 qs('.ar-how',root).addEventListener('click',e=>{if(e.target.classList.contains('ar-how'))e.target.hidden=true});
 if(window.ResizeObserver)new ResizeObserver(()=>resize()).observe(qs('.ar-play',root));
 addEventListener('resize',()=>resize());
 addEventListener('orientationchange',()=>setTimeout(resize,250));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&E.on&&E.phase!='over')pause()});
 addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));
 HUD.on('view',v=>{if(v!=='arcade'){if(E.on)stop();if(root)qs('.ar-how',root).hidden=true}});
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(!root.hidden)renderMenu()});
 window.__arcade={E,start,quit,pause,resume,get s(){return s},GAMES};
}
try{mount()}catch(e){console.error('arcade',e)}
})();
