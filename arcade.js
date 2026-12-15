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

function db(){const d=HUD.store('arcade');d.best=d.best||{};['qb','rb','wr','df'].forEach(k=>{if(!Array.isArray(d.best[k]))d.best[k]=[0,0,0]});if(!(d.lv>=0&&d.lv<=2))d.lv=0;if(!d.pick||typeof d.pick!='object')d.pick={};return d}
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
   (flip puts that goal line at the bottom); off moves the camera. Grass
   stripes with a little blade texture, crisp yard numbers, an end zone with
   his team's name, and a crowd band across the top. */
let fieldCache=null,crowdC=null;const grassP=new WeakMap();
function grassPat(c){let p=grassP.get(c);if(p)return p;const oc=document.createElement('canvas');oc.width=oc.height=128;const x=oc.getContext('2d');
 for(let i=0;i<1100;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.055)':'rgba(0,0,0,.075)';x.fillRect(Math.random()*128,Math.random()*128,1,2+Math.random()*3.5)}
 for(let i=0;i<14;i++){x.fillStyle='rgba(0,0,0,.035)';x.beginPath();x.arc(Math.random()*128,Math.random()*128,6+Math.random()*12,0,TAU);x.fill()}
 p=c.createPattern(oc,'repeat');grassP.set(c,p);return p}
function crowdBand(c,V,k){const w=V.x1-V.x0,h=46,sc=Math.min(3,SC*dpr||1),key=[Math.round(w),k.p,k.s,sc].join('|');
 if(!crowdC||crowdC.key!==key){const oc=document.createElement('canvas');oc.width=Math.ceil(w*sc);oc.height=Math.ceil((h+8)*sc);const x=oc.getContext('2d');x.scale(sc,sc);
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#090c12');g.addColorStop(1,'#202a3a');x.fillStyle=g;x.fillRect(0,0,w,h);
  const shirts=[k.p,k.p,k.s,'#ffffff',k.p,k.s,'#e6c35c','#c9d1db','#e2574c'],skin=['#f1c7a3','#d9a57c','#a86f4a','#7a4b2e','#f5d2b5'];
  for(let row=0;row<3;row++){const y=9+row*11,dim=row==0?.55:row==1?.78:1;x.globalAlpha=dim;
   for(let i=0;i<w/8.5+2;i++){const cx=i*8.5+(row%2)*4.2+rnd(-1.2,1.2),up=Math.random()<.12;x.fillStyle=pick(shirts);x.beginPath();x.ellipse(cx,y+6.5,4.3,4.4,0,0,TAU);x.fill();
    if(up){x.strokeStyle=x.fillStyle;x.lineWidth=2;x.beginPath();x.moveTo(cx-3,y+4);x.lineTo(cx-5,y-4);x.moveTo(cx+3,y+4);x.lineTo(cx+5,y-4);x.stroke()}
    x.fillStyle=pick(skin);x.beginPath();x.arc(cx,y+.5,2.9,0,TAU);x.fill()}}
  x.globalAlpha=1;x.fillStyle=k.p;x.fillRect(0,h-9,w,9);x.fillStyle='#ffffffb0';x.fillRect(0,h-9,w,1.6);x.fillStyle=k.s;for(let i=0;i<w;i+=120)x.fillRect(i+20,h-6,60,3);
  const sg=x.createLinearGradient(0,h,0,h+8);sg.addColorStop(0,'rgba(0,0,0,.38)');sg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sg;x.fillRect(0,h,w,8);
  crowdC={key,oc}}
 c.drawImage(crowdC.oc,V.x0,V.y0,w,h+8)}
/* a scrolling field is drawn from cached tiles 256 units tall (the grass texture repeats every 128) */
const TILES=new Map(),TT=256;
function fieldTiles(c,V,o){const k=SC*dpr,i0=Math.floor((V.y0+o.off)/TT),i1=Math.floor((V.y1+o.off)/TT),base=[o.ez.p,o.ez.s,o.ez.name,V.x0,V.x1,k].join('|');
 for(let i=i0;i<=i1;i++){const key=i+'|'+base;let t=TILES.get(key);
  if(!t){t=document.createElement('canvas');t.width=Math.max(1,Math.round((V.x1-V.x0)*k));t.height=Math.ceil((TT+3)*k);const x=t.getContext('2d');x.setTransform(k,0,0,k,-V.x0*k,0);
   field(x,{x0:V.x0,x1:V.x1,y0:0,y1:TT+3},{off:i*TT,ez:o.ez});t={c:t,h:t.height};toBitmap(t,'c');TILES.set(key,t);if(TILES.size>8)TILES.delete(TILES.keys().next().value)}
  c.drawImage(t.c,V.x0,Math.round((i*TT-o.off)*k)/k,V.x1-V.x0,t.h/k)}
 if(o.los!=null){c.fillStyle='#4aa3ff';c.globalAlpha=.85;c.fillRect(6,o.los-2,WW-12,4);c.globalAlpha=1}
 if(o.crowd)crowdBand(c,V,o.crowd)}
function field(c,V,o){
 if(o.tiles)return fieldTiles(c,V,o);
 if(o.cache){const k=SC*dpr,key=[o.off,o.flip,o.ez.p,o.ez.s,o.ez.name,o.los,V.x0,V.y0,V.x1,V.y1,k,!!o.crowd].join('|');
  if(!fieldCache||fieldCache.key!==key){const oc=document.createElement('canvas');oc.width=Math.max(1,Math.round((V.x1-V.x0)*k));oc.height=Math.max(1,Math.round((V.y1-V.y0)*k));
   const x=oc.getContext('2d');x.setTransform(k,0,0,k,-V.x0*k,-V.y0*k);field(x,V,Object.assign({},o,{cache:false}));fieldCache={key,oc}}
  c.drawImage(fieldCache.oc,V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);return}
 const toY=F=>o.flip?WH-(F-o.off):F-o.off;
 c.fillStyle='#17482a';c.fillRect(V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);
 const Fa=o.flip?WH-V.y1+o.off:V.y0+o.off,Fb=o.flip?WH-V.y0+o.off:V.y1+o.off;
 const k0=Math.max(-3,Math.floor(Fa/70)-1),k1=Math.min(21,Math.ceil(Fb/70)+1);
 for(let k=k0;k<=k1;k++){const a=toY(k*70),b=toY(k*70+70);c.fillStyle=((k%2)+2)%2?'#2f8a43':'#2a7f3d';c.fillRect(0,Math.min(a,b),WW,Math.abs(b-a))}
 c.save();c.translate(0,-(((o.flip?-o.off:o.off)%128)+128)%128);c.fillStyle=grassPat(c);c.fillRect(0,V.y0,WW,V.y1-V.y0+260);c.restore();
 const e0=toY(-140),e1=toY(0);
 if(Math.max(e0,e1)>V.y0&&Math.min(e0,e1)<V.y1){const y=Math.min(e0,e1),h=Math.abs(e1-e0);
  c.fillStyle=o.ez.p;c.fillRect(0,y,WW,h);c.save();c.globalAlpha=.08;c.fillStyle='#fff';for(let x=-h;x<WW;x+=44){c.beginPath();c.moveTo(x,y+h);c.lineTo(x+h,y);c.lineTo(x+h+20,y);c.lineTo(x+20,y+h);c.fill()}c.restore();
  if(o.ez.name){const top=Math.max(y,V.y0+(o.crowd?46:0)),bot=Math.min(y+h,V.y1),cy=(top+bot)/2,sz=Math.min(74,Math.max(30,(bot-top)*.62));
   if(bot-top>28){c.save();c.font=`800 ${sz}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';const tx=String(o.ez.name).toUpperCase();
    c.lineWidth=sz*.16;c.strokeStyle='rgba(0,0,0,.45)';c.strokeText(tx,WW/2,cy+3);c.fillStyle=o.ez.s;c.fillText(tx,WW/2,cy+3);c.restore()}}}
 for(let j=Math.max(0,Math.floor(Fa/YD)-1);j<=Math.min(100,Math.ceil(Fb/YD)+1);j++){const y=toY(j*YD);c.fillStyle='#ffffff';
  if(j%5==0){c.globalAlpha=j==0?1:.75;c.fillRect(0,y-(j==0?3.5:1.6),WW,j==0?7:3.2)}
  else{c.globalAlpha=.6;c.fillRect(6,y-1,12,2);c.fillRect(WW-18,y-1,12,2);c.fillRect(228,y-1,14,2);c.fillRect(358,y-1,14,2)}
  c.globalAlpha=1;
  if(j%10==0&&j>0&&j<100){const n=j<=50?j:100-j,yy=y+(o.flip?-26:26),up=(j<50)!==!!o.flip;c.save();c.font=`800 42px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
   for(const x of[70,WW-70]){c.fillStyle='rgba(0,0,0,.25)';c.fillText(n,x+2,yy+2);c.fillStyle='rgba(255,255,255,.86)';c.fillText(n,x,yy);
    if(n!==50){c.beginPath();const ax=x+(x<300?-34:34),ay=yy+(up?-8:8);c.moveTo(ax,ay-6);c.lineTo(ax+(x<300?-7:7),ay);c.lineTo(ax,ay+6);c.fill()}}c.restore()}}
 c.fillStyle='#ffffff';c.fillRect(0,V.y0,6,V.y1-V.y0);c.fillRect(WW-6,V.y0,6,V.y1-V.y0);
 const gl=toY(0);if(gl>V.y0&&gl<V.y1){c.fillStyle='#ff8a1f';rr(c,2,gl-(o.flip?0:12),8,12,2);c.fill();rr(c,WW-10,gl-(o.flip?0:12),8,12,2);c.fill()}
 if(o.los!=null){c.fillStyle='#4aa3ff';c.globalAlpha=.85;c.fillRect(6,o.los-2,WW-12,4);c.globalAlpha=1}
 if(o.crowd)crowdBand(c,V,o.crowd);
}

/* ---------- the player sprite ----------
   Chunky cartoon players in the style of the touchdown celebration figure:
   a big glossy helmet with facemask and stripe, wide shoulder pads, a filled
   jersey, white pants with a stripe, thick rounded arms and legs, striped
   socks, cleats, and a dark outline around the whole player. Three views:
   'b' back, 'f' front, 's' side (faces right; mirrored when running left).
   Every pose is drawn once into an offscreen cache (8 run frames plus throw,
   catch, dive, juke, block, stiff arm and down), split into a back layer and a
   front layer so the jersey number can be printed between them each frame.
   Feet at (0,0), about 120 units tall before scaling. */
const PANT='#e6e9ee',PANTD='#bfc6cf',ARMD='#23282f',CLEAT='#15181c',SOLE='#353b45',MASK='#cfd5dc',PAD='#d9dee5';
const SHC=new Map();
function sh(h,k){const key=h+'|'+k;let v=SHC.get(key);if(!v){const [r,g,b]=rgb(h),f=x=>Math.round(clamp(k<0?x*(1+k):x+(255-x)*k,0,255));v=`rgb(${f(r)},${f(g)},${f(b)})`;SHC.set(key,v)}return v}
const lerpA=(keys,t)=>{t=clamp(t,0,1)*(keys.length-1);const i=Math.min(keys.length-2,Math.floor(t)),f=t-i;return keys[i].map((v,j)=>lerp(v,keys[i+1][j],f))};
/* a rounded, tapered capsule from (x1,y1) to (x2,y2) */
function cap(c,x1,y1,x2,y2,r1,r2){const a=Math.atan2(y2-y1,x2-x1),h=Math.PI/2;c.beginPath();c.arc(x1,y1,r1,a+h,a-h);c.arc(x2,y2,r2==null?r1:r2,a-h,a+h);c.closePath()}
function fs(c,fill,lw=2.3,st='rgba(0,0,0,.5)'){c.fillStyle=fill;c.fill();if(lw){c.lineWidth=lw;c.strokeStyle=st;c.lineJoin='round';c.stroke()}}
function bands(c,x1,y1,x2,y2,r1,r2,col,ts){c.save();cap(c,x1,y1,x2,y2,r1,r2);c.clip();c.strokeStyle=col;const a=Math.atan2(y2-y1,x2-x1),nx=-Math.sin(a)*14,ny=Math.cos(a)*14;
 for(const [t,w] of ts){const px=lerp(x1,x2,t),py=lerp(y1,y2,t);c.lineWidth=w;c.beginPath();c.moveTo(px-nx,py-ny);c.lineTo(px+nx,py+ny);c.stroke()}c.restore()}
function glove(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);fs(c,col,2.2)}
function armSeg(c,k,sx,sy,ex,ey,hx,hy,gr,dark){const sl=dark?sh(k.p,-.3):k.p;
 cap(c,sx,sy,ex,ey,7.2,6.4);fs(c,sl);bands(c,sx,sy,ex,ey,7.2,6.4,dark?sh(k.s,-.3):k.s,[[.72,3]]);
 cap(c,ex,ey,hx,hy,6,5.2);fs(c,dark?'#1a1e24':ARMD);glove(c,hx,hy,gr||6.8,dark?sh(k.s,-.25):k.s)}
function armA(c,k,sx,sy,a1,l1,a2,l2,gr,dark){const ex=sx+Math.sin(a1)*l1,ey=sy+Math.cos(a1)*l1,hx=ex+Math.sin(a2)*l2,hy=ey+Math.cos(a2)*l2;armSeg(c,k,sx,sy,ex,ey,hx,hy,gr,dark);return[hx,hy]}
function ballShape(c,sz=1){c.save();c.scale(sz,sz);c.fillStyle='#8a4b1f';c.strokeStyle='#2e1508';c.lineWidth=2.2;ell(c,0,0,13,8);c.fill();c.stroke();
 c.fillStyle='rgba(255,255,255,.22)';ell(c,-3,-3,6,2.4);c.fill();
 c.strokeStyle='#fff';c.lineWidth=1.7;c.beginPath();c.moveTo(-5,0);c.lineTo(5,0);for(let i=-3;i<=3;i+=2){c.moveTo(i,-2.5);c.lineTo(i,2.5)}c.moveTo(-9,-4);c.lineTo(-9,4);c.moveTo(9,-4);c.lineTo(9,4);c.stroke();c.restore()}
function cleatFB(c,x,y,u,front){rr(c,x-9,y-8,18,9,4.5);fs(c,CLEAT,2);if(!front&&u>.3){c.fillStyle='#4b525d';rr(c,x-7.5,y-6.5,15,6,3);c.fill();c.fillStyle='#9aa2ad';for(const d of[-4,0,4]){c.beginPath();c.arc(x+d,y-3.5,1.2,0,TAU);c.fill()}return}
 c.fillStyle=SOLE;c.fillRect(x-7.5,y-2.6,15,2.2);c.strokeStyle='#ffffffd0';c.lineWidth=1.7;c.lineCap='round';c.beginPath();c.moveTo(x-5,y-5);c.quadraticCurveTo(x,y-3,x+5.5,y-6.5);c.stroke()}
function legFB(c,k,L,hx,hy,kx,ky,fx,fy,u,front){
 cap(c,hx,hy,kx,ky,9,8);fs(c,PANT);c.save();cap(c,hx,hy,kx,ky,9,8);c.clip();c.fillStyle=k.p;c.fillRect(L>0?hx+4.5:hx-8.5,Math.min(hy,ky)-10,4,Math.abs(ky-hy)+20);c.restore();
 cap(c,kx,ky,fx,fy-4,7.4,6.4);fs(c,k.p);bands(c,kx,ky,fx,fy-4,7.4,6.4,k.s,[[.38,3.4],[.58,2.4]]);
 c.fillStyle='rgba(255,255,255,.5)';ell(c,kx,ky-1,5,3);c.fill();
 cleatFB(c,fx,fy,u,front)}
function helmetFB(c,k,front,y0){const hy=-99+y0,R=20.5;
 for(const L of[-1,1]){c.beginPath();c.arc(L*(R-1.5),hy+3,4.6,0,TAU);fs(c,PAD,1.8)}
 const g=c.createRadialGradient(-7,hy-10,2,0,hy,R+3);g.addColorStop(0,sh(k.p,.6));g.addColorStop(.45,k.p);g.addColorStop(1,sh(k.p,-.45));
 c.beginPath();c.arc(0,hy,R,0,TAU);fs(c,g,2.5);
 c.save();c.beginPath();c.arc(0,hy,R-1.3,0,TAU);c.clip();const L=front?14:R*2+4;c.fillStyle=OL;c.fillRect(-6,hy-R-2,12,L);c.fillStyle=k.s;c.fillRect(-4,hy-R-2,8,L);
 if(!front){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(-R,hy+10,R*2,12)}c.restore();
 if(front){c.fillStyle='#10141b';rr(c,-14,hy-6,28,19,8);c.fill();
  c.fillStyle='#fff';ell(c,-5.8,hy-.5,3.8,3.4);c.fill();ell(c,5.8,hy-.5,3.8,3.4);c.fill();
  c.fillStyle='#10141b';c.beginPath();c.arc(-5.2,hy,1.9,0,TAU);c.fill();c.beginPath();c.arc(5.2,hy,1.9,0,TAU);c.fill();
  c.strokeStyle='#fff';c.lineWidth=1.8;c.lineCap='round';c.beginPath();c.moveTo(-9.5,hy-5.5);c.lineTo(-2.5,hy-3.5);c.moveTo(9.5,hy-5.5);c.lineTo(2.5,hy-3.5);c.stroke();
  const mp=()=>{c.beginPath();c.moveTo(-16,hy+4);c.lineTo(16,hy+4);c.moveTo(-13.5,hy+9.5);c.lineTo(13.5,hy+9.5);c.moveTo(0,hy+4);c.lineTo(0,hy+15);c.moveTo(-16,hy+4);c.quadraticCurveTo(-15,hy+14,-6,hy+16);c.lineTo(6,hy+16);c.quadraticCurveTo(15,hy+14,16,hy+4)};
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=OL;c.lineWidth=5.6;mp();c.stroke();c.strokeStyle=MASK;c.lineWidth=3.2;mp();c.stroke()}
 c.save();c.globalAlpha=.34;c.fillStyle='#fff';c.translate(-7.5,hy-10.5);c.rotate(-.55);ell(c,0,0,8.5,4.6);c.fill();c.restore()}
function helmetS(c,k,y0){const hx=6,hy=-99+y0,R=20;
 const g=c.createRadialGradient(hx-6,hy-10,2,hx,hy,R+3);g.addColorStop(0,sh(k.p,.6));g.addColorStop(.45,k.p);g.addColorStop(1,sh(k.p,-.45));
 c.beginPath();c.arc(hx,hy,R,0,TAU);fs(c,g,2.5);
 c.save();c.beginPath();c.arc(hx,hy,R-1.3,0,TAU);c.clip();c.lineCap='butt';c.strokeStyle=OL;c.lineWidth=12;c.beginPath();c.arc(hx+3,hy+15,25,-Math.PI*.98,-Math.PI*.24);c.stroke();c.strokeStyle=k.s;c.lineWidth=7.5;c.stroke();
 c.fillStyle='rgba(0,0,0,.25)';c.fillRect(hx-R,hy+11,R*2,12);c.restore();
 c.fillStyle='#10141b';c.beginPath();c.moveTo(hx+9,hy-5);c.quadraticCurveTo(hx+20,hy-7,hx+22,hy+3);c.lineTo(hx+20,hy+13);c.lineTo(hx+8,hy+13);c.closePath();c.fill();
 c.fillStyle='#fff';ell(c,hx+15,hy-.5,2.8,3.1);c.fill();c.fillStyle='#10141b';c.beginPath();c.arc(hx+15.8,hy,1.5,0,TAU);c.fill();
 c.beginPath();c.arc(hx-3,hy+3,4.8,0,TAU);fs(c,PAD,1.8);c.fillStyle='#10141b';c.beginPath();c.arc(hx-3,hy+3,1.7,0,TAU);c.fill();
 const mp=()=>{c.beginPath();c.moveTo(hx+11,hy-8);c.quadraticCurveTo(hx+27,hy-5,hx+26,hy+6);c.quadraticCurveTo(hx+24,hy+16,hx+9,hy+15);c.moveTo(hx+13,hy+2);c.lineTo(hx+26,hy+3);c.moveTo(hx+11,hy+9);c.lineTo(hx+24.5,hy+9.5)};
 c.lineCap='round';c.lineJoin='round';c.strokeStyle=OL;c.lineWidth=5.6;mp();c.stroke();c.strokeStyle=MASK;c.lineWidth=3.2;mp();c.stroke();
 c.save();c.globalAlpha=.34;c.fillStyle='#fff';c.translate(hx-6,hy-11);c.rotate(-.45);ell(c,0,0,8.5,4.6);c.fill();c.restore()}
/* front or back view: legs, pants, jersey on the back layer; arms, pads, helmet, ball on the front layer */
function bodyFB(B,Fr,k,front,pz,ph,mv,f,ball){
 const sw=Math.sin(ph)*mv,bob=-Math.abs(Math.sin(ph))*3.2*mv;
 for(const L of[-1,1]){const u=Math.max(0,L*sw);let kx=L*10.5,ky=-22+bob*.5-u*7,fx=L*11,fy=-2-u*13;
  if(pz=='block'){kx=L*14;ky=-21;fx=L*17;fy=-2}
  else if(pz=='hurdle'){kx=L*14;ky=L>0?-38:-31;fx=L*(L>0?9:17);fy=L>0?-27:-15}
  legFB(B,k,L,L*9,-41+bob,kx,ky,fx,fy,u,front)}
 rr(B,-19,-54+bob,38,15,6);fs(B,PANT);B.fillStyle=k.p;B.fillRect(-19,-51+bob,4,11);B.fillRect(15,-51+bob,4,11);B.fillStyle='#1d2228';B.fillRect(-18,-54+bob,36,3.6);
 B.beginPath();B.moveTo(-18,-50+bob);B.lineTo(-21.5,-80+bob);B.quadraticCurveTo(0,-85+bob,21.5,-80+bob);B.lineTo(18,-50+bob);B.quadraticCurveTo(0,-46+bob,-18,-50+bob);B.closePath();
 const g=B.createLinearGradient(-22,-84+bob,22,-48+bob);g.addColorStop(0,sh(k.p,.22));g.addColorStop(.55,k.p);g.addColorStop(1,sh(k.p,-.3));fs(B,g,2.5);
 B.strokeStyle=k.s;B.lineWidth=2.4;B.beginPath();B.moveTo(-16.5,-53+bob);B.lineTo(-19,-72+bob);B.moveTo(16.5,-53+bob);B.lineTo(19,-72+bob);B.stroke();
 let ballAt=null;const shY=-77+bob;
 const arm=L=>{if(pz=='up'&&L)return;let a1,a2,l1=14,l2=12,gr=6.8;const u=Math.max(0,-L*sw);a1=L*.3;a2=-L*(.45+u*1.15);l1=14-u*3;
  if(pz=='stiff'&&L==1){a1=Math.PI/2+.15;a2=Math.PI/2+.25;l1=16;l2=15;gr=8.6}
  else if(pz=='block'){a1=L*(Math.PI-1.15);a2=-L*(Math.PI-.95);l1=13;l2=12}
  else if(pz=='throw'&&L==1)[a1,a2]=lerpA([[2.35,3.35],[3.05,3.2],[-.55,-1.05]],f/3);
  else if(pz=='throw'){a1=-.9;a2=-2.05}
  else if(ball&&L==1){a1=.12;a2=-1.5;l1=14;l2=12}
  const h=armA(Fr,k,L*23,shY,a1,l1,a2,l2,gr);
  if(ball&&L==1&&pz!='throw'&&pz!='stiff')ballAt=[h[0]-6,h[1]-2,.6];
  if(pz=='throw'&&L==1&&ball)ballAt=[h[0],h[1]-6,-.9]};
 if(pz!='up'){arm(-1);arm(1)}
 const y=bob;Fr.beginPath();Fr.moveTo(-32,-71+y);Fr.quadraticCurveTo(-34,-87+y,-19,-90+y);Fr.lineTo(19,-90+y);Fr.quadraticCurveTo(34,-87+y,32,-71+y);Fr.quadraticCurveTo(27,-65+y,21,-69+y);Fr.quadraticCurveTo(0,-75+y,-21,-69+y);Fr.quadraticCurveTo(-27,-65+y,-32,-71+y);Fr.closePath();
 const pg=Fr.createLinearGradient(0,-91+y,0,-66+y);pg.addColorStop(0,sh(k.p,.32));pg.addColorStop(1,sh(k.p,-.18));fs(Fr,pg,2.5);
 Fr.strokeStyle=k.s;Fr.lineWidth=3.2;Fr.lineCap='round';Fr.beginPath();Fr.moveTo(-29,-73+y);Fr.quadraticCurveTo(-28,-84+y,-19,-87+y);Fr.moveTo(29,-73+y);Fr.quadraticCurveTo(28,-84+y,19,-87+y);Fr.stroke();
 if(front){Fr.fillStyle=k.s;Fr.beginPath();Fr.moveTo(-9,-90+y);Fr.lineTo(0,-80+y);Fr.lineTo(9,-90+y);Fr.closePath();Fr.fill();Fr.fillStyle='#10141b';Fr.beginPath();Fr.moveTo(-5.5,-90+y);Fr.lineTo(0,-84+y);Fr.lineTo(5.5,-90+y);Fr.closePath();Fr.fill()}
 if(pz=='up')for(const L of[-1,1])armA(Fr,k,L*23,shY,L*(Math.PI-.45),15,L*(Math.PI-.2),13,7);
 helmetFB(Fr,k,front,bob);
 if(ballAt){Fr.save();Fr.translate(ballAt[0],ballAt[1]);Fr.rotate(ballAt[2]);ballShape(Fr,1);Fr.restore()}
 return{x:0,y:-61+bob,s:front?19:24,r:0}}
/* side view, facing right */
function bodyS(B,Fr,k,pz,ph,mv,f,ball){
 const far=sh(k.p,-.32),bob=-Math.abs(Math.sin(ph))*3.2*mv,lying=pz=='dive'||pz=='down';
 const lean=pz=='block'?.32:pz=='throw'?-.06:pz=='juke'?-.12:(lying||pz=='up')?0:.16*mv;
 const leg=(c,off,near)=>{let tA,bd;const p=ph+off;
  if(pz=='juke'){tA=near?.8:-.62;bd=near?.12:.4}
  else if(lying){tA=near?-.1:.14;bd=.14}
  else if(pz=='hurdle'){tA=near?1.45:-.55;bd=near?1.7:.5}
  else if(pz=='block'){tA=near?.5:-.42;bd=near?.55:.2}
  else if(mv>0){tA=Math.sin(p)*.82+.05;bd=.22+Math.max(0,Math.cos(p))*1.25}
  else{tA=near?.14:-.12;bd=.06}
  const hx=0,hy=-41+bob,kx=hx+Math.sin(tA)*17,ky=hy+Math.cos(tA)*17,a2=tA-bd,fx=kx+Math.sin(a2)*16,fy=ky+Math.cos(a2)*16;
  cap(c,hx,hy,kx,ky,9,8);fs(c,near?PANT:PANTD);
  cap(c,kx,ky,fx,fy,7.4,6.4);fs(c,near?k.p:far);bands(c,kx,ky,fx,fy,7.4,6.4,near?k.s:sh(k.s,-.3),[[.4,3.4],[.6,2.4]]);
  c.save();c.translate(fx,fy);c.rotate(clamp(-a2*.9,-1.6,.8));rr(c,-7,-5,19,8.5,4.2);fs(c,near?CLEAT:'#0d0f12',2);if(near){c.fillStyle=SOLE;c.fillRect(-5.5,1,16,2);c.strokeStyle='#ffffffd0';c.lineWidth=1.6;c.beginPath();c.moveTo(-2,-1.5);c.quadraticCurveTo(3,.5,9,-2.5);c.stroke()}c.restore()};
 const up=(c,fn)=>{c.save();c.translate(0,bob-41);c.rotate(lean);c.translate(0,41-bob);fn();c.restore()};
 let ballAt=null;
 const arm=(c,near)=>{const p=ph+(near?Math.PI:0);let a1=-Math.sin(p)*.95*mv,a2=a1+(.4+1.1*mv),l1=14,l2=13,gr=6.8;
  if(pz=='up'||lying){a1=Math.PI-.55-(near?0:.24);a2=Math.PI-.3-(near?0:.24);l1=15;l2=13}
  else if(pz=='stiff'&&near){a1=Math.PI/2-.08;a2=Math.PI/2+.02;l1=16;l2=15;gr=8.6}
  else if(pz=='block'){a1=Math.PI/2-.35-(near?0:.16);a2=Math.PI/2+.05;l1=13;l2=12}
  else if(pz=='throw'&&near)[a1,a2]=lerpA([[-2.25,-2.95],[-3.3,-3.45],[-5.1,-5.5]],f/3);
  else if(pz=='throw'){a1=2.0;a2=2.35}
  else if(pz=='juke'){a1=near?-1.25:1.55;a2=a1+.6}
  else if(ball&&near){a1=.42;a2=2.2;l1=13;l2=11}
  if(near&&ball&&pz!='throw'&&pz!='stiff'&&pz!='up'&&!lying){c.save();c.translate(9,-63+bob);c.rotate(.35);ballShape(c,1);c.restore()}
  const h=armA(c,k,1,-75+bob,a1,l1,a2,l2,gr,!near);
  if(near&&pz=='throw'&&ball)ballAt=[h[0],h[1]-5,-1.2]};
 leg(B,Math.PI,false);
 up(B,()=>arm(B,false));
 leg(B,0,true);
 up(B,()=>{rr(B,-15,-55+bob,29,15,6);fs(B,PANT);B.fillStyle=k.p;B.fillRect(-3,-52+bob,4,12);B.fillStyle='#1d2228';B.fillRect(-14,-55+bob,27,3.4);
  const g=B.createLinearGradient(-16,-84+bob,16,-48+bob);g.addColorStop(0,sh(k.p,.24));g.addColorStop(.6,k.p);g.addColorStop(1,sh(k.p,-.3));rr(B,-15,-84+bob,30,36,12);fs(B,g,2.5)});
 up(Fr,()=>{const pg=Fr.createLinearGradient(0,-92+bob,0,-68+bob);pg.addColorStop(0,sh(k.p,.32));pg.addColorStop(1,sh(k.p,-.18));ell(Fr,1,-80+bob,19.5,10.5);fs(Fr,pg,2.5);
  Fr.strokeStyle=k.s;Fr.lineWidth=3.2;Fr.lineCap='round';Fr.beginPath();Fr.arc(1,-77+bob,14,-2.6,-.55);Fr.stroke();
  helmetS(Fr,k,bob);arm(Fr,true);
  if(ballAt){Fr.save();Fr.translate(ballAt[0],ballAt[1]);Fr.rotate(ballAt[2]);ballShape(Fr,1);Fr.restore()}});
 const ax=3,ay=-61+bob+41-bob;return{x:ax*Math.cos(lean)-(-20)*Math.sin(lean),y:(bob-41)+ax*Math.sin(lean)+(-20)*Math.cos(lean),s:15,r:lean}}
/* the cache */
let SPRN=0;const SPR=new Map(),SB={x0:-60,x1:62,y0:-126,y1:10};let sprS=[null,null,null];
function scratch(i,w,h){let c=sprS[i];if(!c){c=sprS[i]=document.createElement('canvas')}if(c.width<w)c.width=w;if(c.height<h)c.height=h;return c}
const kkOf=v=>clamp(Math.round(v*50)/50,.4,3),kkQ=v=>clamp(Math.pow(2,Math.ceil(Math.log2(v)*4)/4),.25,3);
function sprMake(k,view,pz,f,ball,kk){
 const o=Math.max(1.4,2.3*kk),pad=Math.ceil(o)+2,w=Math.ceil((SB.x1-SB.x0)*kk)+pad*2,h=Math.ceil((SB.y1-SB.y0)*kk)+pad*2;
 const A=scratch(0,w,h),Bf=scratch(1,w,h),U=scratch(2,w,h),a=A.getContext('2d'),b=Bf.getContext('2d'),u=U.getContext('2d');
 for(const x of[a,b,u]){x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.clearRect(0,0,w,h)}
 a.setTransform(kk,0,0,kk,pad-SB.x0*kk,pad-SB.y0*kk);b.setTransform(kk,0,0,kk,pad-SB.x0*kk,pad-SB.y0*kk);
 const run=f>=0,ph=run?f/8*TAU:0,mv=run?1:0;
 const num=view=='s'?bodyS(a,b,k,pz,ph,mv,f,ball):bodyFB(a,b,k,view=='f',pz,ph,mv,f,ball);
 a.setTransform(1,0,0,1,0,0);b.setTransform(1,0,0,1,0,0);
 u.drawImage(A,0,0,w,h,0,0,w,h);u.drawImage(Bf,0,0,w,h,0,0,w,h);u.globalCompositeOperation='source-in';u.fillStyle=OL;u.fillRect(0,0,w,h);u.globalCompositeOperation='source-over';
 const c1=document.createElement('canvas'),c2=document.createElement('canvas');c1.width=c2.width=w;c1.height=c2.height=h;const q=c1.getContext('2d');
 for(let i=0;i<12;i++){const t=i/12*TAU;q.drawImage(U,0,0,w,h,Math.cos(t)*o,Math.sin(t)*o,w,h)}
 q.drawImage(A,0,0,w,h,0,0,w,h);c2.getContext('2d').drawImage(Bf,0,0,w,h,0,0,w,h);
 const e={c1,c2,x:SB.x0-pad/kk,y:SB.y0-pad/kk,w:w/kk,h:h/kk,num};toBitmap(e,'c1');toBitmap(e,'c2');return e}
/* swap a cached canvas for an ImageBitmap when one is ready: faster to draw every frame */
function toBitmap(o,k){if(window.createImageBitmap)createImageBitmap(o[k]).then(b=>{o[k]=b}).catch(()=>{})}
function sprGet(k,view,pz,f,ball,kk){const key=k.p+k.s+view+pz+f+'|'+ball+'|'+kk;let e=SPR.get(key);
 if(e){SPR.delete(key);SPR.set(key,e);return e}e=sprMake(k,view,pz,f,ball,kk);SPRN++;SPR.set(key,e);if(SPR.size>720)SPR.delete(SPR.keys().next().value);return e}
let PS=1;
const LUM=h=>{const [r,g,b]=rgb(h);return(.2126*r+.7152*g+.0722*b)/255},NUMC=new Map();
/* the number is printed in the trim color unless it would vanish on the jersey */
function numCol(k){const key=k.p+k.s;let v=NUMC.get(key);if(!v){v=Math.abs(LUM(k.p)-LUM(k.s))>.3?k.s:(LUM(k.p)>.55?'#10141b':'#ffffff');NUMC.set(key,v)}return v}
function man(c,x,y,o){
 const k=o.k,sc=(o.sc||1)*PS,lying=!!(o.down||o.dive>0);let view=o.view||(o.face?'f':'b'),mir=o.mir||1;
 if(lying){view='s';mir=o.dir||1}
 if(o.spin){const q=o.spin;if(q<.25){view='s';mir=1}else if(q<.5)view='f';else if(q<.75){view='s';mir=-1}else view='b'}
 const mv=o.mv==null?1:o.mv;let pz='run',f=mv>.3?((Math.floor((o.ph||0)/TAU*8)%8)+8)%8:-1;
 if(lying){pz=o.down?'down':'dive';f=-1}
 else if(o.hurdle)pz='hurdle';
 else if(o.arms=='throw'){pz='throw';f=Math.min(3,Math.round((o.tt||0)*3))}
 else if(o.arms=='up')pz='up';else if(o.arms=='stiff')pz='stiff';else if(o.arms=='block')pz='block';else if(o.juke&&view=='s')pz='juke';
 let ball=o.ball?1:0;if(pz=='throw')ball=o.ball||((o.tt||0)<.5&&o.ball!==0)?1:0;if(view!='s'&&o.ball==-1&&pz=='run')mir=-1;if(view!='s'&&pz=='stiff'&&(o.adir||1)<0)mir=-1;if(view!='s'&&pz!='throw'&&pz!='stiff'&&!ball&&!lying&&mir<0)mir=1;
 c.save();c.translate(x,y);c.scale(sc,sc);if(o.al!=null)c.globalAlpha=o.al;
 c.fillStyle='rgba(0,0,0,.32)';if(lying){const q=o.down?1:Math.min(1,o.dive);ell(c,mir*50*q,2,28+30*q,9+3*q)}else ell(c,0,1,view=='s'?27:30,9);c.fill();
 if(o.ring){c.strokeStyle=OL;c.lineWidth=9;ell(c,0,0,42,17);c.stroke();c.strokeStyle=o.ring;c.lineWidth=5;c.stroke()}
 c.translate(0,-(o.hop||0));c.rotate(o.down?mir*1.45:o.dive?mir*Math.min(1,o.dive)*1.42:(o.lean||0));
 const m=c.getTransform(),e=sprGet(k,view,pz,f,ball,o.kq?kkQ(hyp(m.a,m.b)):kkOf(hyp(m.a,m.b)));
 c.save();if(mir<0)c.scale(-1,1);c.drawImage(e.c1,e.x,e.y,e.w,e.h);c.restore();
 if(k.num&&e.num&&!o.nonum){const n=e.num;c.save();c.translate(n.x*mir,n.y);c.rotate(n.r*mir);const fn=`800 ${n.s}px ${FONT}`;if(c.font!==fn)c.font=fn;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=n.s*.2;c.strokeStyle=sh(k.p,-.55);c.strokeText(k.num,0,1);c.fillStyle=numCol(k);c.fillText(k.num,0,1);c.restore()}
 c.save();if(mir<0)c.scale(-1,1);c.drawImage(e.c2,e.x,e.y,e.w,e.h);c.restore();
 c.restore()}
/* build the common frames before the whistle so nothing is drawn for the first time mid-play */
function warm(kits,ball){const kk=kkOf(SC*dpr*PS);for(const k of kits)for(const v of['b','f','s'])for(let f=-1;f<8;f++){sprGet(k,v,'run',f,0,kk);if(ball&&k===kits[0])sprGet(k,v,'run',f,1,kk)}}
/* movement bookkeeping: velocity, run phase by distance, facing with hysteresis */
function track(o,dt,idle){const px=o._px==null?o.x:o._px,py=o._py==null?o.y:o._py,dx=o.x-px,dy=o.y-py;o._px=o.x;o._py=o.y;
 o.svx=lerp(o.svx||0,dx/dt,.25);o.svy=lerp(o.svy||0,dy/dt,.25);const sp=hyp(o.svx,o.svy);
 o.ph=(o.ph||0)+hyp(dx,dy)*.1;o.mv=lerp(o.mv||0,clamp(sp/150,0,1),.2);
 if(sp<25){if(idle)o.view=idle}else if(Math.abs(o.svx)>Math.abs(o.svy)*1.4){o.view='s';o.mir=sgn(o.svx)}else if(Math.abs(o.svy)>Math.abs(o.svx)*.9)o.view=o.svy<0?'b':'f';
 if(!o.view)o.view=idle||'b';o.lean=o.view=='s'?0:clamp(o.svx/1400,-.12,.12)}
const pose=o=>({view:o.view,mir:o.mir,ph:o.ph,mv:o.mv,lean:o.lean});
/* dust puffs on the grass */
function puff(x,y,n=9,sz=1){for(let i=0;i<n;i++){const a=rnd(0,TAU);FX.puffs.push({x:x+Math.cos(a)*12*sz,y:y+Math.sin(a)*4*sz,vx:Math.cos(a)*rnd(30,100)*sz,vy:Math.sin(a)*rnd(8,26)*sz-8,r:rnd(7,13)*sz,a:0,life:rnd(.45,.85)})}}
function puffDraw(c){for(const p of FX.puffs){const u=p.a/p.life;c.fillStyle=`rgba(222,208,176,${.55*(1-u)})`;c.beginPath();c.arc(p.x,p.y-p.r*.4,p.r,0,TAU);c.fill()}}
function ball(c,x,y,h,rot,shadow=true){if(shadow){const k=clamp(1-h/420,.35,1);c.fillStyle='rgba(0,0,0,.28)';ell(c,x,y,11*k,5*k);c.fill()}c.save();c.translate(x,y-h);c.rotate(rot);ballShape(c,1.2);c.restore()}
function tag(c,x,y,t,bg){c.save();c.font='700 15px Inter,system-ui,sans-serif';const w=c.measureText(t).width+16;c.fillStyle=bg||'rgba(5,8,12,.7)';rr(c,x-w/2,y,w,23,11.5);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+12);c.restore()}
const TGC={open:['#ffffff','#22c55e'],cov:['#9aa3ad','#5b6470']};
function target(c,x,y,r,al=1,st){const [a,b]=TGC[st]||['#ffffff','#ff4d4d'];c.save();c.globalAlpha=Math.max(0,al);c.translate(x,y);c.scale(1,.55);[[1,a],[.74,b],[.48,a],[.22,b]].forEach(([f,cl])=>{c.fillStyle=cl;c.beginPath();c.arc(0,0,r*f,0,TAU);c.fill()});c.lineWidth=4;c.strokeStyle='#0b0f16aa';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.restore()}
function arrow(c,pts,col,w=7,dash){c.save();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';if(dash)c.setLineDash(dash);c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.stroke();c.setLineDash([]);
 const [x1,y1]=pts[pts.length-2],[x2,y2]=pts[pts.length-1],a=Math.atan2(y2-y1,x2-x1);c.translate(x2,y2);c.rotate(a);c.beginPath();c.moveTo(w*2.4,0);c.lineTo(-w*1.2,-w*1.9);c.lineTo(-w*1.2,w*1.9);c.closePath();c.fill();c.restore()}
function finger(c,x,y,r=26){c.save();c.fillStyle='#ffffffcc';c.strokeStyle=OL;c.lineWidth=3;c.beginPath();c.arc(x,y,r*.55,0,TAU);c.fill();c.stroke();c.strokeStyle='#ffffff99';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.restore()}
function bigText(c,t,y,col,size,al=1){bigText2(c,t,WW/2,y,col,size,al)}
function bigText2(c,t,x,y,col,size=34,al=1){c.save();c.globalAlpha=Math.max(0,Math.min(1,al));c.font=`800 ${size}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=size*.17;c.strokeStyle=OL;c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);c.restore()}
/* the pocket clock: a ring that empties green, then yellow, then red */
function clockRing(c,x,y,r,u,left){u=clamp(u,0,1);const col=u>.5?'#3ddc84':u>.25?'#ffcf4d':'#ff4d4d',pul=u<.25?1+.06*Math.sin(E.t*30):1;
 c.save();c.translate(x,y);c.scale(pul,pul);c.lineCap='round';c.lineWidth=15;c.strokeStyle='rgba(11,15,22,.6)';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
 if(u>0){c.lineWidth=9;c.strokeStyle=col;c.beginPath();c.arc(0,0,r,-Math.PI/2,-Math.PI/2+TAU*u);c.stroke()}
 c.restore();bigText2(c,String(Math.max(0,Math.ceil(left))),x+r*.78,y-r*.78,col,32)}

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
const E={on:false,g:null,lv:0,phase:'idle',score:0,wins:0,rl:1,ban:0,streak:0,bestStreak:0,left:0,lives:0,t:0,cnt:0,overT:0,raf:0,last:0,acc:0,paused:false,ptr:new Map(),keys:{},res:null,lastSec:99,endInfo:null};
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
 const d=db();Object.assign(E,{g,lv:d.lv,score:0,wins:0,rl:1,ban:0,streak:0,bestStreak:0,left:g.len,lives:g.lives||0,t:0,cnt:0,overT:0,phase:'count',paused:false,keys:{},res:null,lastSec:99,endInfo:null});E.ptr.clear();
 FX.pops=[];FX.parts=[];FX.puffs=[];FX.shake=0;FX.flash=0;
 qs('.ar-how',root).hidden=true;qs('.ar-stage',root).hidden=false;qs('.ar-card',root).hidden=true;
 const b=qs('.ar-act',root);b.hidden=!g.label;b.textContent=g.label||'';b.classList.remove('cd');
 qs('.ar-ex small',root).textContent=g.exLabel;qs('.ar-tm small',root).textContent=g.tmLabel||'Time';
 PS=g.ps||1;g.init();E.on=true;resize();hud(true);try{g.warm?g.warm():warm(g.kits?g.kits():[],false)}catch(e){}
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
 fxStep(dt);E.ban=Math.max(0,E.ban-dt);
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
 E.g.draw(c);fxDraw(c);banner(c);
 if(E.phase=='count')bigText(c,E.cnt<.7?'READY':'SET',360,'#fff',96);
 if(E.phase=='over')bigText(c,E.res=='over'?'GAME OVER':"TIME'S UP!",360,'#fff',90,E.overT*3);
 if(FX.flash>0){c.setTransform(1,0,0,1,0,0);c.globalAlpha=FX.flash;c.fillStyle=FX.flashC;c.fillRect(0,0,cv.width,cv.height);c.globalAlpha=1}
}
/* LEVEL N / SPEED UP! */
function banner(c){if(E.phase=='play'&&E.rl>1)tag(c,WW-62,54,'LEVEL '+E.rl,'rgba(5,8,12,.75)');if(E.ban<=0)return;const u=2.1-E.ban,k=u<.25?easeBack(u/.25):1,al=E.ban<.4?E.ban/.4:1;
 c.save();c.translate(WW/2,300);c.scale(k,k);c.globalAlpha=al;c.fillStyle='rgba(5,8,12,.55)';rr(c,-230,-72,460,150,28);c.fill();c.restore();
 c.save();c.translate(WW/2,300);c.scale(k,k);bigText2(c,'LEVEL '+E.rl,0,-22,'#ffd84d',90,al);bigText2(c,'SPEED UP!',0,46,'#ffffff',54,al);c.restore()}
const hudC={};
function hudSet(sel,v){if(hudC[sel]!==v){hudC[sel]=v;const el=qs(sel,root);if(el)el.innerHTML=v}}
function hud(force){if(force)for(const k in hudC)delete hudC[k];
 hudSet('.ar-sc b',String(E.score));
 hudSet('.ar-sk b',E.streak>=3?`<span class="ar-hot">${E.streak}</span>`:String(E.streak));
 const t=Math.ceil(Math.max(0,E.left));if(E.g.tm)hudSet('.ar-tm b',E.g.tm());else hudSet('.ar-tm b',`<span class="${t<=5?'ar-low':''}">${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</span>`);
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

/* ---------- plays: his own drawn plays and the playbook, laid onto the arcade field ----------
   A play is {f formation, pos, r routes per position [x, dyFromLOS, wait], t, to, alt} in the
   app's 533-wide field (10 units a yard, negative dy is downfield). x is spread around the
   ball so the linemen have room; depth is 1.4 units per app unit, eased past 15 yards. */
const OLX=[222,244,266,288,310];
const PXf=x=>{const d=x-266,a=Math.abs(d);return 300+sgn(d)*(a<80?a*1.6:128+(a-80)*.8)};
const KY=dy=>dy>0?dy*1.8:dy>=-150?dy*1.4:-210+(dy+150);
function pForm(p){return Object.assign({},((FORMS[p.f]||FORMS.f11)||{}).p,p.pos||{})}
function wStart(F,k,los,dir,ky=KY){return[PXf(F[k][0]),los+dir*ky(F[k][1])]}
function wPath(p,k,los,dir,ky=KY,lo=-1e6,hi=1e6){return((p.r&&p.r[k])||[]).map(a=>({x:clamp(PXf(a[0]),36,564),y:clamp(los+dir*ky(a[1]),lo,hi),w:Math.min(1,+a[2]||0)}))}
function wLen(x,y,path,upto){let l=0,px=x,py=y;const n=upto==null?path.length-1:upto;for(let i=0;i<=n&&i<path.length;i++){l+=hyp(path[i].x-px,path[i].y-py)+(path[i].w||0)*120;px=path[i].x;py=path[i].y}return l}
/* walk a path; true once the last point is reached */
function follow(o,spd,dt){if(o.wt>0){o.wt-=dt;return o.wi>=o.path.length&&o.wt<=0}const w=o.path[o.wi];if(!w)return true;
 const dx=w.x-o.x,dy=w.y-o.y,d=hyp(dx,dy),m=spd*dt;if(d<=m){o.x=w.x;o.y=w.y;o.wi++;if(w.w)o.wt=w.w;return o.wi>=o.path.length&&!(o.wt>0)}o.x+=dx/d*m;o.y+=dy/d*m;return false}
const rLast=(p,k)=>{const r=(p.r&&p.r[k])||[];return r.length?r[r.length-1]:null};
const isRecv=(p,k)=>k!=='QB'&&!!rLast(p,k)&&rLast(p,k)[1]<=-20;
function recvKeys(p){return Object.keys(pForm(p)).filter(k=>isRecv(p,k)).sort((a,b)=>(b==p.to)-(a==p.to)).slice(0,4)}
function okFor(gid,p){try{if(!p||!p.r||!FORMS[p.f]||!p.to)return false;const F=pForm(p);if(!F[p.to])return false;
  if(gid=='qb')return p.t=='pass'&&!!F.QB&&recvKeys(p).length>0;
  if(gid=='wr')return p.t=='pass'&&!!F.QB&&isRecv(p,p.to);
  if(gid=='rb')return p.t=='run'&&!!rLast(p,p.to);
  return(p.t=='run'&&!!rLast(p,p.to))||(p.t=='pass'&&!!F.QB&&isRecv(p,p.to))}catch(e){return false}}
function playLists(gid){const S=HUD.state(),lv=S.level||1;return{mine:(S.mine||[]).filter(p=>okFor(gid,p)),book:(typeof PLAYS!=='undefined'?PLAYS:[]).filter(p=>(p.lv||1)<=lv&&okFor(gid,p))}}
function findPlay(gid,id){const L=playLists(gid);return[...L.mine,...L.book].find(p=>p.id==id)||null}
function choosePlay(gid){const id=db().pick[gid];if(id&&id!=='rand'){const p=findPlay(gid,id);if(p)return p}
 const L=playLists(gid),all=[...L.mine,...L.book];return all.length?pick(L.mine.length&&Math.random()<.35?L.mine:all):null}
function slotGuy(team,k){const S=HUD.state(),d=Object.assign({},realDepth(team),team===myT()&&S.depth&&S.depth[team]||{});
 return guy(team,d[k],{QB:'QB',RB:'RB',FB:'FB',X:'WR',Z:'WR',S:'WR',S2:'WR',TE:'TE',T2:'TE',T3:'TE'}[k]||k,{QB:12,RB:22,FB:44,X:11,Z:81,S:18,S2:17,TE:87,T2:85,T3:89}[k]||10)}
const playName=p=>(p.mine?'My play: ':'')+(p.n||'Play');

/* ---------- the speed ramp: every good rep makes the next one faster ---------- */
const rampM=()=>1+Math.min(.6,E.wins*.045);
function win(){E.wins++;if(E.wins%3==0){E.rl++;E.ban=2.1;setTimeout(()=>{if(E.on)sfx('combo')},120)}}
function tickClock(left,key){if(left<1&&left>0){const q=Math.ceil(left*4);if(q!==s[key]){s[key]=q;sfx('tick')}}}

/* ============ 1. QB: Hit the Target ============ */
const GOAL=110,QLOS=600;
const QB={id:'qb',pos:'QB',title:'Hit the Target',len:75,lives:3,ps:.66,xpDiv:9,exLabel:'Lives',
 how:['Each route ends at a target. Watch him run to it.','Drag back from the QB. Let go to throw!','Throw before the clock runs out, or you get sacked!'],
 who:()=>{const q=mine('QB');return`Your QB: #${q.num} ${q.name}`},
 init(){const rt=rivalT();s={qbg:mine('QB'),k:kit(myT()),r:kit(rt),dg:[0,1,2,3,4,5,6,7].map(i=>grpGuy(rt,i<5?['DB']:['LB'],i<5?i:i-5,i<5?'CB':'LB',20+i)),dl:byGrp(rt,['DL']).slice(0,4).map(r=>String(r[2]||'9')),recv:[],defs:[],ol:[],rush:[],ball:null,drag:null,over:0,reps:0,t:0,stats:{att:0,cat:0,on:0,long:0,td:0,sk:0,int:0}};if(s.dl.length<4)s.dl=['9','93','97','91'];qbRep()},
 kits:()=>[s.k,s.r],
 extra:()=>hearts(),
 stats:()=>[`Catches: <b>${s.stats.cat}</b> of ${s.stats.att}`,`On target: <b>${s.stats.on}</b>`,`Longest: <b>${s.stats.long}</b> yards`,`Sacked: <b>${s.stats.sk}</b>`,`Picked off: <b>${s.stats.int}</b>`],
 down(p){if(!s.snap||s.ball||s.over>0||s.drag)return;if(p.y<380&&hyp(p.x-s.qb.x,p.y-s.qb.y)>220)return;s.drag={id:p.id,x0:p.x,y0:p.y,x:p.x,y:p.y}},
 move(p){if(s.drag&&p.id===s.drag.id){s.drag.x=p.x;s.drag.y=p.y}},
 up(p){if(!s.drag||p.id!==s.drag.id)return;const v=qbAim();s.drag=null;if(v&&!s.ball&&s.over<=0)qbThrow(v)},
 update(dt){
  const lv=E.lv,q=s.qb;s.t+=dt;
  if(!s.snap&&s.t>=s.hike){s.snap=true;sfx('beep');pop('HUT!',300,QLOS-230,{c:accent(),s:64,life:.6})}
  const st=s.snap?s.t-s.hike:0;
  if(s.snap&&!q.down)follow(q,90,dt);
  for(const r of s.recv){
   if(s.snap&&!r.caught){if(r.trk){const dx=r.trk.x-r.x,dy=r.trk.y-r.y,d=hyp(dx,dy);if(d>3){const m=Math.min(d,s.rspd*1.15*dt);r.x+=dx/d*m;r.y+=dy/d*m}}
    else if(follow(r,s.rspd,dt)&&r.arr==null){r.arr=st;if(!s.ball)sfx('ding')}
    if(r.arr!=null&&!r.cov&&st-r.arr>s.win)r.cov=true}
   if(r.caught)r.y-=60*dt;r.jump=Math.max(0,r.jump-dt);track(r,dt,s.snap?'f':'b')}
  // the coverage: man defenders trail, zone droppers sit in the lanes, the safety reads his eyes
  const aim=s.drag?qbAim():null;s.aimH.push(aim?aim.lx:null);if(s.aimH.length>60)s.aimH.shift();
  const la=s.aimH[Math.max(0,s.aimH.length-1-Math.round([.5,.34,.22][lv]/STEP))];if(la!=null)s.look=la;
  const B=s.ball,mq=rampM();
  for(const d of s.defs){let tx=d.x,ty=d.y,sp=0;
   if(s.snap&&d.role=='man'&&(!B||!B.done)){const r=d.tgt;tx=r.x+d.ox;ty=r.y+[15,22,24][lv];sp=s.rspd*d.f*(r.arr!=null?1.1:1)}
   else if(s.snap&&B&&!B.done&&B.t>[.42,.32,.24][lv]){tx=B.lx;ty=B.ly;sp=[80,100,120][lv]*mq}
   else if(s.snap&&!B){if(d.role=='man'){}
    else if(d.role=='zone'){const w=[50,65,70][lv];tx=d.zx+(s.look!=null?clamp(s.look-d.zx,-w,w):0);ty=d.zy;sp=[90,115,140][lv]*mq}
    else{tx=s.look!=null?lerp(300,s.look,d.role=='rob'?.6:.75):300;ty=d.zy;sp=(d.role=='rob'?140:[70,105,130][lv])*mq}}
   const dx=tx-d.x,dy=ty-d.y,dd=hyp(dx,dy);if(dd>2&&sp){const m=Math.min(dd,sp*dt);d.x+=dx/dd*m;d.y+=dy/dd*m}d.jump=Math.max(0,d.jump-dt);track(d,dt,'f')}
  const CR=qbCR();for(const r of s.recv){let m=1e9;for(const d of s.defs)m=Math.min(m,hyp(d.x-r.x,d.y-r.y));r.sep=m;r.tight=m<CR}
  if(s.snap&&!s.ball&&s.over<=0){s.clock-=dt;tickClock(s.clock,'lastQ');if(s.clock<=0){s.clock=0;qbSack()}}
  const u=s.snap?clamp(1-s.clock/s.cl,0,1):0,pr=Math.pow(u,1.15);
  s.rush.forEach((r,i)=>{if(r.down)return;const tx=q.x+(i-(s.rush.length-1)/2)*26,ty=q.y-22;if(!s.ball||s.over>0){r.x=lerp(r.x0,tx,pr*.93);r.y=lerp(r.y0,ty,pr*.93)}track(r,dt,'f')});
  s.ol.forEach(o=>{if(!o.g){o.y=o.y0+pr*34;o.x=o.x0+(q.x-300)*pr*.3}track(o,dt,'b')});
  q.tt=s.drag?0:Math.min(1,(q.tt==null?1:q.tt)+dt/.32);
  const b=s.ball;if(b){b.t+=dt;if(!b.done){const u=b.t/b.T;if(u>.55&&u<.88){const p=qbPos(b,u);for(const d of s.defs)if(d.role!='man'&&u>.6&&u<.85&&hyp(d.x-p.x,d.y-p.y)<[14,17,18][lv]){qbPick(b,d,p);break}}}if(!b.done&&b.t>=b.T)qbLand(b);if(b.done&&!b.caught)b.bt+=dt}
  for(const r of s.recv)if(r.hit)r.hit+=dt*1.5;
  if(s.over>0){s.over-=dt;if(s.over<=0&&E.lives>0)qbRep()}
 },
 draw(c){
  field(c,V,{off:-GOAL,ez:{p:s.k.p,s:s.k.s,name:tn(myT())},los:QLOS,cache:1,crowd:s.k});puffDraw(c);
  const pre=!s.snap;
  for(const r of s.recv){if(r.caught||(s.ball&&s.ball.done))continue;const pts=[[r.x,r.y],...r.path.slice(r.wi).map(w=>[w.x,w.y])];
   if(pts.length>1&&hyp(pts[1][0]-r.x,pts[1][1]-r.y)+pts.length>8){c.globalAlpha=pre?.85:.32;arrow(c,pts,r.hot?'#ffd84d':'#ffffff',pre?6:4,[12,10]);c.globalAlpha=1}}
  for(const r of s.recv){if(r.hit>.5)continue;const open=r.arr!=null&&!r.cov&&!r.caught&&!r.tight;
   target(c,r.tx,r.ty,s.TR*(open?1+.07*Math.sin(E.t*12):1)*(1+(r.hit||0)*.8),r.cov&&!r.caught?.45:1-(r.hit||0)*2,open?'open':r.cov?'cov':null);
}
  const v=s.drag&&qbAim();
  if(v){const fr=[1,.72,.46][E.lv],n=26;c.fillStyle='#ffffff';for(let i=1;i<=n*fr;i++){const u=i/n,p=qbPos(v,u);c.globalAlpha=.9-u*.5;c.beginPath();c.arc(p.x,p.y-p.h,4.5,0,TAU);c.fill()}c.globalAlpha=1;
   if(E.lv<2){c.strokeStyle=accent();c.lineWidth=4;ell(c,v.lx,v.ly,22,12);c.stroke()}
   c.strokeStyle='#ffffffaa';c.lineWidth=4;c.setLineDash([6,8]);c.beginPath();c.moveTo(s.drag.x0,s.drag.y0);c.lineTo(s.drag.x,s.drag.y);c.stroke();c.setLineDash([]);finger(c,s.drag.x,s.drag.y,24)}
  const ents=[],B=s.ball,near=q=>B&&!B.done&&B.T-B.t<.45&&hyp(q.x-B.lx,q.y-B.ly)<120,q=s.qb;
  s.ol.forEach(o=>ents.push([o.y,()=>man(c,o.x,o.y,{k:Object.assign({},s.k,{num:o.g?o.g.num:o.num}),view:'b',mv:s.snap?.5:0,ph:o.ph,arms:s.snap?'block':null})]));
  s.rush.forEach(r=>ents.push([r.y,()=>man(c,r.x,r.y,{k:Object.assign({},s.r,{num:r.num}),...pose(r),view:r.down?'s':'f',mv:s.snap&&!r.down?1:0,arms:s.snap&&!r.down?'up':null,down:r.down,dir:1})]));
  s.recv.forEach(r=>ents.push([r.y,()=>man(c,r.x,r.y,{k:Object.assign({},s.k,{num:r.g.num}),...pose(r),hop:Math.sin(r.jump/.7*Math.PI)*28,arms:r.jump>0||near(r)||(r.arr!=null&&!r.cov&&!r.caught)?'up':null,ball:r.caught&&r.jump<=0?1:0,ring:r.hot&&pre?'#ffd84d':null})]));
  s.defs.forEach(d=>ents.push([d.y,()=>man(c,d.x,d.y,{k:Object.assign({},s.r,{num:d.g.num}),...pose(d),hop:Math.sin(d.jump/.6*Math.PI)*24,arms:d.jump>0||near(d)?'up':null,ball:s.ball&&s.ball.caught===d&&d.jump<=0?1:0})]));
  ents.push([q.y,()=>man(c,q.x,q.y,{k:Object.assign({},s.k,{num:s.qbg.num}),view:q.down?'s':'b',mv:0,down:q.down,dir:1,lean:s.drag?-.06:0,arms:s.drag||q.tt<1?'throw':null,tt:q.tt,ball:!s.ball?1:0})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  if(pre)s.recv.forEach(r=>{if(r.hot)tag(c,r.x,r.y+12,`#${r.g.num} ${r.g.last}`)});
  if(s.drag&&E.lv<2){const sf=s.defs.find(d=>d.role=='safe');if(sf)tag(c,sf.x,sf.y-128*PS,'READING YOU','#7c2d12dd')}
  if(!s.ball&&s.over<=0)s.recv.forEach(r=>{if(r.arr!=null&&!r.cov&&!r.caught&&!r.tight)tag(c,r.x,r.y-128*PS,'OPEN!','#16a34a')});
  if(s.snap&&!s.ball&&s.over<=0)clockRing(c,q.x,q.y-50*PS,74*PS,s.clock/s.cl,s.clock);
  const b=s.ball;if(b&&!b.caught){if(!b.done){const p=qbPos(b,b.t/b.T);ball(c,p.x,p.y,p.h,b.t*14)}else if(b.bt<.9){const u=b.bt;c.globalAlpha=1-u/.9;ball(c,b.lx+b.vx*u*.25,b.ly+b.vy*u*.25,Math.abs(Math.sin(u*9))*22*(1-u),u*20);c.globalAlpha=1}}
  if(pre||s.t<s.hike+.8)bigText(c,playName(s.play),175,'#ffd84d',34,pre?1:(s.hike+.8-s.t)/.8);
  if(!E.lv&&s.snap&&!s.ball&&!s.drag&&s.reps<=2&&s.over<=0&&s.t>s.hike+.3){const u=(E.t*1.1)%1.4;if(u<1){c.globalAlpha=Math.min(1,(1-u)*3);finger(c,q.x+30,q.y-40+u*110,26);c.globalAlpha=1}bigText(c,'Drag back, then let go!',780,'#fff',34)}
 }
};
function qbClock(){return Math.max([2.4,1.9,1.5][E.lv],[4.0,3.2,2.5][E.lv]-.1*E.wins)}
function qbRep(){
 const lv=E.lv,m=rampM(),p=choosePlay('qb');s.play=p;const F=pForm(p),mt=myT();
 s.ball=null;s.drag=null;s.t=0;s.hike=s.reps?1.15:1.5;s.snap=false;s.over=0;s.reps++;s.cl=qbClock();s.clock=s.cl;s.lastQ=99;
 const [qx,qy]=wStart(F,'QB',QLOS,1);s.qb={x:qx,y:qy,path:wPath(p,'QB',QLOS,1),wi:0,wt:0,tt:1,down:0};
 const ks=recvKeys(p);
 s.recv=ks.map(k=>{const [x,y]=wStart(F,k,QLOS,1),path=wPath(p,k,QLOS,1,KY,70,QLOS+80),e=path[path.length-1];return{k,x,y,path,wi:0,wt:0,len:wLen(x,y,path),tx:e.x,ty:e.y,g:slotGuy(mt,k),hot:k==p.to,arr:null,cov:false,caught:false,jump:0,hit:0,ph:rnd(0,6),mv:0,lean:0,view:'b'}});
 const need=Math.max(...s.recv.map(r=>r.len));s.rspd=Math.max([120,134,148][lv]*m,need/(s.cl*.8));
 s.win=Math.max(.5,[1.9,1.3,.9][lv]/m);s.TR=Math.max(28,[54,46,38][lv]/Math.sqrt(m));s.R=Math.max(28,[58,46,38][lv]/Math.sqrt(m));
 s.ol=OLX.map((x,i)=>({x:PXf(x),y:QLOS+16,x0:PXf(x),y0:QLOS+16,num:String([71,65,60,62,74][i]),ph:i,mv:0,view:'b'}));
 Object.keys(F).forEach(k=>{if(k=='QB'||ks.includes(k))return;const [x,y]=wStart(F,k,QLOS,1);s.ol.push({x,y,x0:x,y0:y,g:slotGuy(mt,k),ph:0,mv:0,view:'b'})});
 const rx=[[255,300,345],[242,282,318,358],[242,282,318,358]][lv];s.rush=rx.map((x,i)=>({x,y:QLOS-22,x0:x,y0:QLOS-22,num:s.dl[i%s.dl.length],ph:i,mv:0,view:'f',down:0}));
 // coverage by level: Easy 3-4, Medium 5-6, Hard 7 plus a robber
 s.defs=[];s.aimH=[];s.look=null;const nr=s.recv.length,order=s.recv.map((_,i)=>i).sort(()=>Math.random()-.5),up=E.rl>=3?1:0;
 const nMan=Math.min(nr,[2,3,4][lv]+up),nZone=Math.min(2,[nr>=4?1:0,nr>=4?2:1,2][lv]+(lv<2?up:0));let gi=0;const G=()=>s.dg[(gi++)%s.dg.length];
 for(let i=0;i<nMan;i++){const r=s.recv[order[i]],ox=sgn(300-r.x)*rnd(14,26);s.defs.push({role:'man',tgt:r,x:r.x+ox,y:r.y-[70,55,38][lv],ox,f:[.88,.9,.92][lv]*rnd(.96,1.04),g:G()})}
 const tg=s.recv.slice().sort(()=>Math.random()-.5);
 for(let i=0;i<nZone;i++){const r=tg[i%tg.length],zx=lerp(300,r.tx,.6)+rnd(-20,20),zy=lerp(QLOS-40,r.ty,.55);s.defs.push({role:'zone',zx,zy,x:lerp(300,zx,.5),y:QLOS-70,g:G()})}
 const deep=Math.min(...s.recv.map(r=>r.ty));s.defs.push({role:'safe',zx:300,zy:clamp(deep-70,80,QLOS-260),x:300,y:clamp(deep-90,70,QLOS-260),g:G()});
 if(lv==2)s.defs.push({role:'rob',zx:300,zy:clamp((deep+QLOS)/2-30,150,QLOS-150),x:300,y:clamp((deep+QLOS)/2-60,140,QLOS-170),g:G()});
 s.defs.forEach(d=>Object.assign(d,{ph:0,mv:0,jump:0,view:'f'}));
 if(s.reps==2&&lv>0)setTimeout(()=>{if(E.on&&E.g===QB)pop('The safety reads your eyes!',300,300,{c:'#ffd84d',s:36,life:2})},300);
}
const qbCR=()=>[28,28,26][E.lv];
function qbPick(b,d,p){b.done=true;b.caught=d;d.x=p.x;d.y=p.y;d.jump=.6;s.over=1.3;E.lives--;s.stats.int++;streakEnd();pop('INTERCEPTED!',p.x,p.y-60,{c:'#ff6b6b',s:52});sfx('miss');shake(7);flash('#ff3b3b',.15)}
function qbSack(){const q=s.qb;s.over=1.7;s.drag=null;s.stats.sk++;E.lives--;streakEnd();
 const r=s.rush.slice().sort((a,b)=>hyp(a.x-q.x,a.y-q.y)-hyp(b.x-q.x,b.y-q.y))[0];if(r){r.x=q.x-14;r.y=q.y-8;r.down=1}q.down=1;
 pop('SACKED!',300,QLOS-150,{c:'#ff6b6b',s:76,life:1.5});sfx('boom');shake(13);puff(q.x,q.y,18,1.5);flash('#ff3b3b',.2);setTimeout(()=>{if(E.on)whistle()},350)}
function qbAim(){const d=s.drag;if(!d)return null;let vx=d.x0-d.x,vy=d.y0-d.y;if(d.y<d.y0-4){vx=-vx;vy=-vy}const m=hyp(vx,vy);if(m<22)return null;
 const pw=clamp(m/230,0,1),dist=70+pw*620;const lx=clamp(s.qb.x+vx/m*dist,20,580),ly=clamp(s.qb.y+vy/m*dist,40,640);const dd=hyp(lx-s.qb.x,ly-s.qb.y);
 return{sx:s.qb.x+12,sy:s.qb.y,lx,ly,T:(.34+dd/860)/Math.sqrt(rampM()),peak:dd*.22}}
function qbPos(b,u){return{x:lerp(b.sx,b.lx,u),y:lerp(b.sy,b.ly,u),h:lerp(90,40,u)+4*b.peak*u*(1-u)}}
function qbThrow(v){s.ball=Object.assign(v,{t:0,done:false,caught:null,bt:0,vx:(v.lx-v.sx),vy:(v.ly-v.sy)});s.qb.tt=0;s.stats.att++;sfx('throw');
 const lv=E.lv,help=[80,35,-1][lv];let best=null,bg=1e9;
 for(const r of s.recv){const g=hyp(r.x-v.lx,r.y-v.ly)-s.rspd*v.T*.9;if(g<bg){bg=g;best=r}}
 if(best&&bg<help&&hyp(best.tx-v.lx,best.ty-v.ly)>s.TR*.6)best.trk={x:v.lx,y:v.ly}}
function qbLand(b){
 b.done=true;s.over=1.2;const R=s.R,L={x:b.lx,y:b.ly},yds=Math.max(0,Math.round((QLOS-L.y)/YD));
 let r=null,rd=1e9;s.recv.forEach(q=>{const d=hyp(q.x-L.x,q.y-L.y);if(d<rd){rd=d;r=q}});
 let df=null,dd=1e9;s.defs.forEach(q=>{const d=hyp(q.x-L.x,q.y-L.y);if(d<dd){dd=d;df=q}});
 if(df&&dd<[20,26,30][E.lv]&&dd<rd-8){b.caught=df;df.jump=.6;E.lives--;s.stats.int++;pop('PICKED OFF!',L.x,L.y-50,{c:'#ff6b6b',s:52});sfx('miss');shake(6);streakEnd();return}
 if(r&&rd<=R){
  if(df&&dd<qbCR()){df.jump=.6;pop('KNOCKED AWAY!',L.x,L.y-50,{c:'#ff6b6b',s:46});sfx('hit');shake(5);streakEnd();return}
  b.caught=r;r.caught=true;r.jump=.7;s.stats.cat++;s.stats.long=Math.max(s.stats.long,yds);
  const tg=hyp(r.tx-L.x,(r.ty-L.y)/.7),on=r.arr!=null&&!r.cov&&tg<=s.TR;
  let pts=10+Math.round(yds/2),word=pick(['NICE!','GOT IT!','CAUGHT!']);
  if(on){pts+=10;word='ON TARGET!';s.stats.on++;r.hit=.01;if(tg<s.TR*.35){pts+=5;word='BULLSEYE!'}burst(r.tx,r.ty,['#22c55e','#fff'],22)}
  else if(r.arr==null){pts+=4;word=pick(['LED HIM!','IN STRIDE!'])}
  if(L.y<GOAL){pts+=10;word='TOUCHDOWN!';s.stats.td++;crowd();sfx('td');flash(s.k.s,.25);burst(L.x,L.y-40,[s.k.p,s.k.s,'#fff'],40,320)}else{sfx('catch');sfx('ding')}
  pts+=streakUp();award(pts,L.x,L.y-30,word,on?'#3ddc84':accent());burst(L.x,L.y-50,[s.k.s,'#fff'],14);shake(3);win();return}
 for(const q of s.recv){if(hyp(q.tx-L.x,(q.ty-L.y)/.7)<=s.TR){pop(q.arr==null?'Too early!':'Too late!',L.x,L.y-50,{c:'#ffcf4d',s:42});sfx('bounce');streakEnd();return}}
 pop('Missed',L.x,L.y-40,{c:'#d6dde6',s:36});sfx('bounce');streakEnd();
}
function hearts(){return'<span class="ar-hearts">'+'♥'.repeat(Math.max(0,E.lives))+'<i>'+'♥'.repeat(Math.max(0,3-E.lives))+'</i></span>'}

/* ============ 2. RB: Break Tackles, a football endless runner ============
   Seen from behind the ball carrier with the field rushing at him, five lanes.
   Every defender shows what beats him: a diver (shadow on the turf) is HURDLED,
   a big hitter squared up in his lane is JUKED or STIFF ARMED, an arm grab from
   the side is SPUN out of, two closing together are juked away from, and the
   safety chasing from behind is outrun with the lightning bolt. Each down opens
   with his own play: his linemen take the front, his lane is the hole, and his
   other blockers go and get a man. Then it opens into the runner. */
const RHZ=30,RRY=690,RZ0=30,RW=265,DRIVE=70;
const rS=zr=>RZ0/Math.max(1,zr+RZ0),rY=zr=>RHZ+(RRY-RHZ)*rS(zr);
const sQ=v=>Math.pow(2,Math.round(Math.log2(Math.max(.05,v))*12)/12);
const REF={p:'#f2f3f5',s:'#16181c'};
const CUE={dive:['HURDLE','#4aa3ff'],pile:['HURDLE','#4aa3ff'],hit:['JUKE','#ffd84d'],arm:['SPIN','#c084fc'],gang:['GET OUT','#ff5a5a'],wall:['GET OUT','#ff5a5a']};
const RP={v:[7.4,8.4,9.4],jcd:[.16,.22,.28],air:[.66,.58,.52],spin:[.54,.46,.4],arm:[.52,.44,.38],acd:[.9,1.3,1.7],react:[.45,.32,.22],commit:[3.4,2.9,2.4],gap:[10.5,14,14],close:[1.3,2.1,2.9],tk:[5,4,4],lat:[240,300,360]};
const RB={id:'rb',pos:'RB',title:'Break Tackles',len:9999,lives:4,ps:.8,label:'STIFF ARM',xpDiv:16,exLabel:'Downs',tmLabel:'To go',
 how:['Swipe left or right to JUKE. Up to HURDLE. Down to SPIN.','HURDLE the divers. SPIN out of arm grabs. JUKE or STIFF ARM big hits.','Grab the lightning bolt when a guy chases you!'],
 who:()=>{const r=mine('RB');return`Your RB: #${r.num} ${r.name}`},
 init(){const rt=rivalT();s={me:mine('RB'),mt:myT(),k:kit(myT()),r:kit(rt),dg:byGrp(rt,['LB','DB','DL']).slice(0,16).map(x=>String(x[2]||'50')),los:0,fd:10,n:0,di:0,stats:{yds:0,td:0,brk:0,long:0,plays:0,fd:0}};if(s.dg.length<4)s.dg=['50','24','31','55','92','21'];E.lives=RP.tk[E.lv];rbNewDown()},
 kits:()=>[s.k,s.r],
 warm(){const kk=q=>kkQ(SC*dpr*PS*q);for(let f=-1;f<8;f++){sprGet(s.k,'b','run',f,1,kk(1));sprGet(s.r,'b','run',f,0,kk(1))}sprGet(s.k,'b','hurdle',-1,1,kk(1));sprGet(s.k,'b','stiff',-1,1,kk(1));
  for(let i=-6;i<=1;i++){const q=Math.pow(2,i/4),K=kk(q);for(let f=-1;f<8;f+=(i<-2&&f>=0?2:1))sprGet(s.r,'f','run',f,0,K);for(const [v,z] of[['f','block'],['f','up'],['s','stiff'],['s','down'],['s','dive']])sprGet(s.r,v,z,-1,0,K);for(let f=0;f<8;f+=2){sprGet(s.r,'s','stiff',f,0,K);sprGet(s.r,'s','run',f,0,K)}
   sprGet(s.k,'b','block',-1,0,K);sprGet(s.k,'b','run',-1,0,K);for(let f=0;f<8;f+=2)sprGet(s.k,'b','block',f,0,K)}},
 extra:()=>{const m=RP.tk[E.lv];return'<span class="ar-hearts" style="color:#ffd84d">'+'●'.repeat(Math.max(0,E.lives))+'<i>'+'●'.repeat(Math.max(0,m-E.lives))+'</i></span>'},
 tm:()=>String(Math.max(0,Math.ceil(DRIVE-s.run.z))),
 stats:()=>[`Yards: <b>${s.stats.yds}</b> on ${s.stats.plays} runs`,`Touchdowns: <b>${s.stats.td}</b>`,`Missed tackles: <b>${s.stats.brk}</b>`,`First downs: <b>${s.stats.fd}</b>`,`Longest run: <b>${s.stats.long}</b> yards`],
 btn:()=>s.acd>0?1-s.acd/RP.acd[E.lv]:1,
 act(){rbMove('arm')},
 move(p){if(p.acted)return;const dx=p.x-p.x0,dy=p.y-p.y0;if(hyp(dx,dy)<30||performance.now()-p.ts>450)return;p.acted=true;
  if(Math.abs(dx)>Math.abs(dy)*1.05)rbMove('juke',sgn(dx));else rbMove(dy<0?'hop':'spin')},
 tap(p){rbMove('juke',p.x<300?-1:1)},
 key(k,d){if(!d)return;if(k=='ArrowLeft')rbMove('juke',-1);else if(k=='ArrowRight')rbMove('juke',1);else if(k=='ArrowUp')rbMove('hop');else if(k=='ArrowDown')rbMove('spin');else if(k==' ')rbMove('arm')},
 update(dt){rbStep(dt)},
 idle(dt){rbAnim(dt)},
 draw(c){rbDraw(c)}
};
function rbMk(type,X,z,role,o){return Object.assign({type,X,z,X0:X,role,st:'set',ref:type=='pile'&&Math.random()<.4,num:s.dg[(s.di++)%s.dg.length],ph:rnd(0,6),mv:0,w:type=='gang'?112:type=='wall'?17:0,ft:0,dv:0},o||{})}
const rLane=l=>clamp(l,-2,2);
function rbNewDown(){
 const lv=E.lv,p=choosePlay('rb');s.play=p;const F=pForm(p),L0=s.los,mt=s.mt;
 Object.assign(s,{ph:'pre',t:0,pre:s.n?1.05:1.8,dfn:[],blk:[],items:[],ghosts:[],hist:[],wn:0,jcd:0,hcd:0,scd:0,acd:0,jk:0,air:0,airT:1,spin:0,spinT:1,arm:0,stum:0,burst:0,manual:false,shield:lv==0?1:0,snapped:0,panc:0,chasePend:0,combo:[],gain:0,last:null,lastT:-9,end:0,fdF:0,oob:0});
 s.n++;s.stats.plays++;
 const ck=p.to,c0=F[ck]||[266,60],route=(p.r&&p.r[ck])||[],toX=x=>clamp(PXf(x)-300,-220,220),toZ=dy=>L0-dy/10;
 const sx=toX(c0[0]),sz=Math.min(L0-2.5,toZ(c0[1]));
 s.path=[{X:sx,z:sz},...route.map(a=>({X:toX(a[0]),z:Math.max(sz,toZ(a[1]))}))];
 let cx=s.path[s.path.length-1].X;for(const q of s.path)if(q.z>=L0){cx=q.X;break}
 const L=rLane(Math.round(cx/100));s.open=L;s.lastEsc=L;
 s.run={X:sx,tX:sx,z:sz,v:0,ph:0,wi:1,g:ck=='RB'?s.me:slotGuy(mt,ck),down:0,ddir:1};
 // the front: his linemen take every down lineman; the one in his lane gets pancaked
 const nD=[3,4,5][lv],lo=clamp(L-Math.floor((nD-1)/2)-(lv==1&&L>0?1:0),-2,2-(nD-1));
 const ol=[-100,-50,0,50,100];
 for(let i=0;i<nD;i++){const l=lo+i,d=rbMk(l==L?'pan':'wall',l*100,L0+.75,'DL',{w:0,front:1});s.dfn.push(d);s.blk.push({X:ol[i]||0,X1:l*100,z:L0-.2,tgt:d,eng:1,num:String([71,65,60,62,74][i]),ol:1,ph:i})}
 for(let i=nD;i<5;i++)s.blk.push({X:ol[i],X1:ol[i]*.6+L*40,z:L0-.25,num:String([71,65,60,62,74][i]),ol:1,ph:i});
 // the second level: a linebacker squares up in his lane and mirrors him
 const z1=L0+[6,5.5,5][lv],side=L>0?-1:L<0?1:pick([-1,1]);
 s.dfn.push(rbMk('hit',L*100,z1,'LB',{mirror:true}));
 if(lv>=1)s.dfn.push(rbMk('arm',rLane(L+side)*100+side*-40,z1+1.4,'LB'));
 if(lv>=2){const o2=Math.abs(L-side)<=2?L-side:L+2*side;s.dfn.push(rbMk('dive',rLane(o2)*100,z1+2,'LB'))}
 // the secondary: a safety coming downhill, a corner crashing from the edge
 const z2=L0+[12,12.5,12][lv],sl=lv?rLane(L+pick([-1,0,1])):L;s.dfn.push(rbMk('dive',sl*100,z2,'S'));
 if(lv>=1){const e=L>=0?2:-2;s.dfn.push(rbMk('arm',e*100+sgn(e)*120,z2+2.5,'CB',{crash:sgn(e)}))}
 if(lv>=2){const gl=[-2,-1,0,1,2].filter(l=>l!=sl&&Math.abs(l-L)<=2);s.dfn.push(rbMk('gang',pick(gl)*100,z2+5,'S'))}
 // his other blockers go and get a man, never the one squared up in his lane
 const tg=s.dfn.filter(d=>!d.front&&!d.mirror&&d.type!='gang'&&Math.abs(d.X0-L*100)>40),keys=Object.keys(F).filter(k=>k!=ck&&k!='QB');
 keys.forEach((k,i)=>{const b={X:toX(F[k][0]),z:toZ(F[k][1]),num:slotGuy(mt,k).num,ph:rnd(0,6)};if(tg.length&&i<[3,2,2][lv]){let bi=0,bd=1e9;tg.forEach((d,j)=>{const dd=Math.abs(d.X-b.X)+d.z*8;if(dd<bd){bd=dd;bi=j}});b.tgt=tg.splice(bi,1)[0];b.go=1}s.blk.push(b)});
 if(F.QB)s.blk.push({X:toX(F.QB[0]),z:toZ(F.QB[1]),num:slotGuy(mt,'QB').num,qb:1,ph:0,dir:sx>=0?-1:1});
 s.nextZ=z2+RP.gap[lv];
}
function rbWave(z){
 const lv=E.lv,n=s.wn++,lanes=[-2,-1,0,1,2],m=rampM();
 const cur=rLane(Math.round(s.run.tX/100));let e=rLane(s.lastEsc+pick([-1,0,1,0,-1,1,2,-2]));if(e==cur&&Math.random()<.85)e=rLane(cur+(cur>=2?-1:cur<=-2?1:pick([-1,1])));s.lastEsc=e;
 const put=(l,type,o)=>{if(type=='arm'){const sd=pick([-1,1]);s.dfn.push(rbMk('arm',l*100+sd*45,z+rnd(0,1.8),'LB',o))}else s.dfn.push(rbMk(type,l*100,z+(type=='wall'?0:rnd(0,[2.6,2,1.4][lv])),pick(['LB','S','DL']),Object.assign({mirror:type=='hit'},o||{})))};
 if(lv==2&&n%2==0){put(e,pick(['dive','hit','arm','pile']),{mirror:false});lanes.forEach(l=>{if(l!=e)put(l,'wall')})}
 else{const k=Math.min(4,[3,3,3][lv]+(n>=3?1:0)+(E.rl>=3?1:0)),others=lanes.filter(l=>l!=e).sort((a,b)=>(b==cur)-(a==cur)||Math.random()-.5).slice(0,Math.min(4,k));
  const W=lv==0?{dive:3,hit:3,arm:3,pile:2,gang:n>=3?1:0}:{dive:3,hit:3,arm:3,pile:1,gang:2,wall:lv==2?2:1};
  const bag=[];for(const t in W)for(let i=0;i<W[t];i++)bag.push(t);
  others.forEach(l=>put(l,pick(bag)))}
 if(!s.dfn.some(d=>d.type=='chase'&&d.st!='fall')&&z-s.los>20&&Math.random()<[.16,.28,.36][lv]*Math.min(1.4,m)){
  s.items.push({X:e*100,z:z-5,got:0});s.chasePend=z-14}
 s.nextZ=z+Math.max(lv?11.5:9.5,RP.gap[lv]/Math.sqrt(m));
}
function rbMove(m,dir){if(!s||s.ph!='run'||s.run.down)return;const r=s.run,lv=E.lv;
 if(m=='juke'){if(s.jcd>0)return;const l=Math.round(r.tX/100)+dir;s.manual=true;
  if(l<-2||l>2){if(lv==0){r.tX=clamp(l,-2,2)*100;s.jcd=.2;pop('SIDELINE!',300+r.X,560,{c:'#ffcf4d',s:36,life:.7});sfx('bounce');return}r.tX=dir*330;s.oob=dir;s.jcd=9;return}
  r.tX=l*100;s.jk=.32;s.jcd=RP.jcd[lv];sfx('swish');puff(300+r.X-dir*14,RRY,6,.9);rbMark('JUKE')}
 else if(m=='hop'){if(s.air>0||s.hcd>0)return;s.air=.0001;s.airT=RP.air[lv];sfx('swish');rbMark('HURDLE')}
 else if(m=='spin'){if(s.spin>0||s.scd>0)return;s.spin=.0001;s.spinT=RP.spin[lv];sfx('swish');rbMark('SPIN');
  let a=null,ad=1e9;for(const t of s.dfn)if(t.type=='arm'&&t.st=='set'){const dz=t.z-r.z;if(dz>-.5&&dz<5&&dz<ad){ad=dz;a=t}}
  if(a){const l=Math.round(r.tX/100)+sgn(r.X-a.X||1);if(l>=-2&&l<=2){r.tX=l*100;s.manual=true}}}
 else if(m=='arm'){if(s.acd>0)return;s.arm=RP.arm[lv];s.acd=RP.acd[lv];sfx('swish');rbMark('STIFF ARM')}}
function rbMark(w){s.last=w;s.lastT=s.t}
const rbAir=()=>s.air>.07&&s.air<.93;
function rbAnim(dt){if(!s||!s.dfn)return;for(const t of s.dfn)if(t.st=='fall'){t.ft+=dt;if(t.push>0){const m=Math.min(t.push,dt*5);t.z+=m;t.push-=m}}
 s.ghosts=(s.ghosts||[]).filter(g=>(g.a-=dt*2.4)>0)}
function rbStep(dt){
 const lv=E.lv,r=s.run,mR=1+(rampM()-1)*.7;s.t+=dt;rbAnim(dt);
 ['jcd','hcd','scd','acd','jk','arm','stum','burst','fdF'].forEach(k=>s[k]=Math.max(0,s[k]-dt));
 if(s.air>0){s.air+=dt/s.airT;if(s.air>=1){s.air=0;s.hcd=.1;puff(300+r.X,RRY,6,.8)}}
 if(s.spin>0){s.spin+=dt/s.spinT;if(s.spin>=1){s.spin=0;s.scd=.12}}
 if(s.ph=='pre'){if(s.t>=s.pre){s.ph='run';s.t0=s.t;sfx('beep');pop('HUT!',300,330,{c:accent(),s:70,life:.6})}return}
 if(s.ph=='down'||s.ph=='td'){s.end-=dt;if(s.ph=='td')r.ph+=dt*8;if(s.end<=0&&E.lives>0){if(s.ph=='td'){s.los=0;s.fd=10}else s.los=s.next;rbNewDown()}return}
 const st=s.t-s.t0;
 // the runner
 r.v=RP.v[lv]*mR*Math.min(1,.45+st*1.1)*(s.burst>0?1.45:1)*(s.stum>0?.55:1)*(s.spin>0?.88:1);
 if(!s.manual&&r.wi<s.path.length){const P=s.path[r.wi];if(P.z>r.z)r.z=Math.min(P.z,r.z+r.v*dt);else r.z+=r.v*dt*.25;r.tX=P.X;if(Math.abs(r.X-P.X)<6&&r.z>=P.z-.05)r.wi++}
 else{if(!s.manual&&r.wi>=s.path.length&&!s.snapped){s.snapped=1;r.tX=rLane(Math.round(r.X/100))*100}r.z+=r.v*dt}
 const lat=s.jk>0?1150:s.spin>0?800:560,dx=r.tX-r.X;r.X+=clamp(dx,-lat*dt,lat*dt);r.ph+=r.v*dt*1.15;
 s.hist.push(r.X);if(s.hist.length>40)s.hist.shift();
 if(s.jk>0&&Math.round(s.t/STEP)%3==0)s.ghosts.push({X:r.X,z:r.z,ph:r.ph,a:.45});
 if(s.oob&&Math.abs(r.X)>RW-8){rbTackle(null,'OUT OF BOUNDS!');return}
 // his blockers
 for(const b of s.blk){if(b.qb){if(st<.6)b.X+=b.dir*110*dt;continue}
  if(b.ol){if(b.tgt&&b.tgt.st=='fall'&&!b.aside){b.aside=1;b.X1=b.X+(b.X>=0?46:-46);b.z+=.5}b.X+=clamp((b.X1??b.X)-b.X,-260*dt,260*dt);b.ph+=dt*2;if(!b.eng)b.z+=.8*dt;continue}
  const d=b.tgt;if(d&&b.go){const tx=d.X,tz=d.z-.6,ddx=tx-b.X,ddz=tz-b.z;if(Math.abs(ddz)<.35&&Math.abs(ddx)<18){b.go=0;b.eng=1;if(d.st=='set')d.st='blk'}else{b.z+=clamp(ddz,-12*dt,12*dt);b.X+=clamp(ddx,-520*dt,520*dt);b.ph+=dt*9}}
  else if(b.eng&&d){b.X=d.X;b.z=d.z-.6}else if(!b.eng){b.z+=4*dt;b.ph+=dt*4}}
 // the defense
 const hx=s.hist[Math.max(0,s.hist.length-1-Math.round(RP.react[lv]/STEP))];
 for(const t of s.dfn){if(t.st=='fall')continue;const dz=t.z-r.z;
  if(t.type=='chase'){t.z+=(RP.v[lv]*mR+[.8,1.2,1.6][lv])*dt;t.X+=clamp(r.X-t.X,-230*dt,230*dt);t.ph+=dt*10;
   if(-dz<.45&&Math.abs(t.X-r.X)<60){rbTackle(t,'CAUGHT FROM BEHIND!');return}
   if(-dz>14){rbBeat(t,'BURST','OUTRAN HIM!')}continue}
  if(t.st=='blk'||t.type=='pan'){if(dz<3.2&&dz>-2){t.st='fall';t.ft=0;t.fdir=sgn(t.X-r.X||1);if(t.type=='pan'&&!s.panc){s.panc=1;pop('PANCAKE!',300+t.X*rS(dz),rY(dz)-80,{c:'#fff',s:32,life:.7})}}continue}
  if(t.st=='set'&&dz<15&&t.type!='pile'&&!t.front){t.z-=RP.close[lv]*mR*dt*(t.type=='wall'?.5:1);t.ph+=dt*7;t.mv=1}
  if(t.type=='hit'&&t.mirror&&dz>RP.commit[lv])t.X+=clamp(clamp(hx,t.X0-110,t.X0+110)-t.X,-RP.lat[lv]*dt,RP.lat[lv]*dt);
  if(t.type=='arm'){if(t.crash&&dz<9)t.X+=clamp(r.X-t.X,-420*dt,420*dt);else if(dz<5.5&&dz>1.4)t.X+=clamp(hx-t.X,-RP.lat[lv]*.8*dt,RP.lat[lv]*.8*dt)}
  if(t.type=='dive'&&!t.go&&dz>3)t.X+=clamp(clamp(hx,t.X0-110,t.X0+110)-t.X,-[90,150,210][lv]*dt,[90,150,210][lv]*dt);
  if(t.type=='dive'){if(!t.go&&dz<[3.4,3.1,2.8][lv]){t.go=1;t.dv=.001;t.lx=r.X;sfx('swish')}if(t.go){t.dv=Math.min(1,t.dv+dt/.32);t.z-=6.5*dt;t.X+=clamp(t.lx-t.X,-300*dt,300*dt);if(t.dv>=1&&dz<-1.2){t.st='fall';t.ft=.4;t.fdir=sgn(t.X-r.X||1)}}}
  if(t.type=='gang'){if(!t.lock&&dz<[5,5.5,6][lv]){t.lock=1;t.lx=r.X}if(!t.lock)t.X+=clamp(hx-t.X,-150*dt,150*dt);else{t.X+=clamp(t.lx-t.X,-400*dt,400*dt);t.w=Math.max(0,t.w-dt*112/.45)}}
  if(dz>0&&dz<4.5&&Math.abs((t.type=='gang'&&t.lock?t.lx:t.X)-r.X)<70)t.aim=1;
  // contact
  const reach=t.type=='gang'?(t.w<45?66:0):t.type=='wall'?(t.front?50:62):58;
  if(dz<.7&&dz>-.6&&Math.abs(t.X-r.X)<reach){rbContact(t);if(s.ph!='run')return;continue}
  if(dz<-.6&&!t.passed){t.passed=1;if(t.type=='gang'&&t.lock){t.st='fall';t.ft=0;t.fdir=1;if(t.aim)rbBeat(t,s.t-s.lastT<1.2&&s.last?s.last:'JUKE','THEY CRASHED!')}
   else if(t.aim&&t.type!='wall'&&t.type!='pile'&&s.t-s.lastT<1.1&&(s.last=='JUKE'||(s.last=='SPIN'&&t.type=='arm')))rbBeat(t,s.last,t.type=='hit'?'ANKLES!':null)}}
 // pickups and the chaser
 if(s.chasePend&&r.z>=s.chasePend){s.chasePend=0;s.dfn.push(rbMk('chase',clamp(r.X+pick([-100,100]),-200,200),r.z-8,'S',{st:'set'}));pop('BEHIND YOU!',300,420,{c:'#ff6b6b',s:44,life:1.2});sfx('miss')}
 for(const it of s.items)if(!it.got&&Math.abs(it.z-r.z)<.9&&Math.abs(it.X-r.X)<62){it.got=1;s.burst=3.2;pop('SPEED BURST!',300+r.X,520,{c:'#ffd84d',s:46});sfx('combo');flash('#ffd84d',.18);E.score+=5}
 // yards, first downs, the end zone
 const g=Math.floor(r.z-s.los);if(g>s.gain){E.score+=g-s.gain;s.stats.yds+=g-s.gain;s.gain=g}
 if(s.fd<DRIVE&&r.z>=s.fd){s.fd+=10;s.fdF=1;s.stats.fd++;E.score+=5;pop('FIRST DOWN!',300,300,{c:'#ffd84d',s:58,life:1.1});sfx('ding');win()}
 if(r.z>=DRIVE){s.ph='td';s.end=2.6;s.stats.td++;s.stats.long=Math.max(s.stats.long,Math.round(r.z-s.los));E.score+=50;pop('TOUCHDOWN!',300,330,{c:accent(),s:64,life:1.6});crowd();sfx('td');flash(s.k.s,.3);burst(300+r.X,RRY-80,[s.k.p,s.k.s,'#fff'],60,380);win();return}
 while(s.nextZ<r.z+84&&s.nextZ<DRIVE-3)rbWave(s.nextZ);
}
function rbContact(t){const r=s.run,ty=t.type;
 if(ty=='dive'||ty=='pile'){if(rbAir())return rbBeat(t,'HURDLE',ty=='pile'?'OVER THE PILE!':null);return rbTackle(t,ty=='pile'?'TRIPPED!':'TACKLED!')}
 if(ty=='hit'){if(s.arm>0)return rbBeat(t,'STIFF ARM','BOOM!');return rbTackle(t,'BIG HIT!')}
 if(ty=='arm'){if(s.spin>0&&s.spin<.95)return rbBeat(t,'SPIN',null);return rbTackle(t,'TACKLED!')}
 if(ty=='gang')return rbTackle(t,'GANG TACKLE!');
 return rbTackle(t,'STUFFED!')}
function rbBeat(t,mv,word){if(t.beat)return;const r=s.run;t.beat=1;t.st='fall';t.ft=0;t.fdir=sgn(t.X-r.X||pick([-1,1]));if(mv=='STIFF ARM')t.push=1.6;
 s.combo.push(mv);E.streak++;E.bestStreak=Math.max(E.bestStreak,E.streak);s.stats.brk++;
 const n=s.combo.length,mult=Math.min(5,n),pts=10*mult;E.score+=pts;
 const chain=n>=2?s.combo.slice(-3).join('-')+' x'+mult+'!':mv+'!';
 pop(word||'MISSED TACKLE!',300,470,{c:'#3ddc84',s:word?48:44,life:1});pop(chain,300,525,{c:accent(),s:n>=2?40:38,life:1.1});pop('+'+pts,300+r.X+70,600,{c:'#ffe066',s:30,life:.8});
 sfx(mv=='STIFF ARM'?'boom':'swish');if(n>=2)sfx('combo');shake(mv=='STIFF ARM'?7:3);const zr=t.z-r.z;burst(300+t.X*rS(zr),rY(zr)-40,[s.r.p,s.r.s,'#fff'],12);puff(300+t.X*rS(zr),rY(zr),8,rS(zr))}
function rbTackle(t,word){const r=s.run;
 if(t&&s.shield>0&&t.type!='wall'&&t.type!='gang'){s.shield=0;s.stum=.55;t.st='fall';t.ft=0;t.beat=1;t.fdir=sgn(t.X-r.X||1);pop('STAY UP!',300+r.X,520,{c:'#ffcf4d',s:46});sfx('hit');shake(5);return}
 s.ph='down';s.end=1.8;r.down=1;r.ddir=t?sgn(r.X-t.X||pick([-1,1])):(s.oob||1);
 if(t){t.st='fall';t.ft=.6;t.fdir=-r.ddir;t.X=r.X-r.ddir*34;t.z=r.z+(t.type=='chase'?-.3:.25);t.beat=1}
 E.lives--;E.streak=0;s.combo=[];
 const y=Math.round(r.z-s.los);s.stats.long=Math.max(s.stats.long,y);
 pop(word,300,430,{c:'#ff6b6b',s:word.length>12?42:56,life:1.4});pop((y>0?'+':'')+y+(Math.abs(y)==1?' yard':' yards'),300,490,{c:y>=10?'#3ddc84':'#fff',s:38,life:1.3});
 sfx('boom');shake(12);puff(300+r.X,RRY,18,1.5);burst(300+r.X,RRY-20,['#7cc46a','#c9e7b5','#fff'],20,220);setTimeout(()=>{if(E.on)whistle()},400);
 s.next=clamp(r.z,s.los-3,DRIVE-1)}
/* ---- drawing ---- */
let rbStands=null;
function rbField(c,V,cz,o){
 const zf=150,yf=rY(zf);
 if(yf>V.y0){const k=SC*dpr,key=[V.x0,V.x1,V.y0,yf,k,o.crowd?o.crowd.p+o.crowd.s:''].join('|');
  if(!rbStands||rbStands.key!==key){const oc=document.createElement('canvas');oc.width=Math.max(1,Math.round((V.x1-V.x0)*k));oc.height=Math.max(1,Math.round((yf-V.y0+1)*k));const x=oc.getContext('2d');x.setTransform(k,0,0,k,-V.x0*k,-V.y0*k);
   const g=x.createLinearGradient(0,V.y0,0,yf);g.addColorStop(0,'#070a10');g.addColorStop(1,'#1c2636');x.fillStyle=g;x.fillRect(V.x0,V.y0,V.x1-V.x0,yf-V.y0+1);
   if(o.crowd){x.globalAlpha=.55;crowdBand(x,{x0:V.x0,x1:V.x1,y0:yf-100},o.crowd);x.globalAlpha=1;crowdBand(x,{x0:V.x0,x1:V.x1,y0:yf-54},o.crowd)}
   rbStands={key,oc};toBitmap(rbStands,'oc')}
  c.drawImage(rbStands.oc,V.x0,V.y0,V.x1-V.x0,yf-V.y0+1)}
 // beyond the sidelines, then one pass for the light stripes and one for the dark (each pixel filled once)
 const yN0=rY(-4.9);c.fillStyle='#1a5230';c.fillRect(V.x0,yf,V.x1-V.x0,V.y1-yf);
 const zA=Math.floor((cz-5)/5)*5,P={};
 for(let z=zA;z<cz+zf;z+=5){const a=Math.max(z,cz-4.9)-cz,b=Math.min(z+5,cz+zf)-cz;if(b<=a)continue;const ya=a<=-4.89?V.y1:rY(a),yb=rY(b),sa=rS(a),sb=rS(b);
  let col=((z/5)%2+2)%2?'#2f8a43':'#2a7f3d';if(z>=o.goal&&z<o.goal+10)col=o.ez.p;else if(z>=o.goal+10)col='#1f5a31';
  const pa=P[col]||(P[col]=new Path2D()),wa=a<=-4.89?RW*rS(-4.9)*(V.y1-yf)/(yN0-yf):RW*sa;pa.moveTo(300-wa,ya);pa.lineTo(300+wa,ya);pa.lineTo(300+RW*sb,yb);pa.lineTo(300-RW*sb,yb);pa.closePath()}
 for(const col in P){c.fillStyle=col;c.fill(P[col])}
 for(let z=Math.ceil(cz-4.9);z<cz+Math.min(zf,90);z++){const zr=z-cz,sv=rS(zr),y=rY(zr),yl=30+z;if(yl<0||yl>100||z>o.goal+10)continue;c.fillStyle='#fff';
  if(yl%5==0){c.globalAlpha=z==o.goal?1:.8;const h=Math.max(1,(z==o.goal?6:3.2)*sv);c.fillRect(300-RW*sv,y-h/2,RW*2*sv,h)}
  else if(zr<55){c.globalAlpha=.65;const h=Math.max(1,2.2*sv),w=12*sv;for(const X of[-RW+8,-62,62,RW-20])c.fillRect(300+X*sv,y-h/2,w,h)}
  c.globalAlpha=1;
  if(yl%10==0&&yl>0&&yl<100&&zr<70){const n=yl<=50?yl:100-yl,zn=zr-1.6,sn=rS(zn),yn=rY(zn);c.save();c.font=`800 66px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
   for(const X of[-190,190]){c.save();c.translate(300+X*sn,yn);c.scale(sn,sn*.55);c.fillStyle='rgba(255,255,255,.88)';c.fillText(n,0,0);c.restore()}c.restore()}}
 if(o.goal-cz<zf){const zr=o.goal+5-cz,sv=rS(zr);if(zr>-4){c.save();c.translate(300,rY(zr));c.scale(sv,sv*.5);c.font=`800 120px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=18;c.strokeStyle='rgba(0,0,0,.4)';const tx=String(o.ez.name).toUpperCase();c.strokeText(tx,0,0);c.fillStyle=o.ez.s;c.fillText(tx,0,0);c.restore()}}
 const sN=rS(-4.9),yN=rY(-4.9),sF=rS(zf),yF2=rY(zf);c.fillStyle='#ffffff';
 for(const L of[-1,1]){c.beginPath();c.moveTo(300+L*RW*sN,yN);c.lineTo(300+L*(RW+8)*sN,yN);c.lineTo(300+L*(RW+8)*sF,yF2);c.lineTo(300+L*RW*sF,yF2);c.closePath();c.fill()}
 if(o.lanes){c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=2;c.setLineDash([10,14]);for(const X of[-150,-50,50,150]){c.beginPath();c.moveTo(300+X*sN,yN);c.lineTo(300+X*sF,yF2);c.stroke()}c.setLineDash([])}
 const band=(z,col,al,th)=>{const zr=z-cz;if(zr<-4.9||zr>zf)return;const sv=rS(zr),y=rY(zr),h=Math.max(2,th*sv);c.globalAlpha=al;c.fillStyle=col;c.fillRect(300-RW*sv,y-h/2,RW*2*sv,h);c.globalAlpha=1};
 if(o.los!=null)band(o.los,'#4aa3ff',.85,5);if(o.fd!=null&&o.fd<o.goal)band(o.fd,'#ffd84d',o.fdF?.6+.4*Math.sin(E.t*30):.9,6)}
function bolt(c,x,y,k){c.save();c.translate(x,y);c.scale(k,k);const g=c.createRadialGradient(0,0,4,0,0,46);g.addColorStop(0,'rgba(255,230,90,.75)');g.addColorStop(1,'rgba(255,230,90,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,46,0,TAU);c.fill();
 c.beginPath();c.moveTo(6,-34);c.lineTo(-16,4);c.lineTo(-2,4);c.lineTo(-8,34);c.lineTo(16,-6);c.lineTo(2,-6);c.closePath();c.lineJoin='round';c.lineWidth=6;c.strokeStyle=OL;c.stroke();c.fillStyle='#ffd84d';c.fill();c.restore()}
function rbMan(c,X,z,cz,o){const zr=z-cz;if(zr>88||zr<-4.8)return;const sv=rS(zr);if(sv<.6)o.nonum=1;if(sv<.5&&o.ph!=null)o.ph=Math.floor(o.ph/(TAU/4))*(TAU/4);o.sc=sv;o.kq=1;man(c,300+X*sv,rY(zr),o)}
function rbDraw(c){
 const r=s.run,cz=r.z,lv=E.lv,K=(o,num)=>Object.assign({},o,{num});
 rbField(c,V,cz,{goal:DRIVE,ez:{p:s.k.p,s:s.k.s,name:tn(s.mt)},los:s.los,fd:s.fd,fdF:s.fdF,crowd:s.k,lanes:lv<2});
 // speed lines
 if(s.ph=='run'&&(s.burst>0||r.v>RP.v[lv]*1.05)){c.strokeStyle=s.burst>0?'rgba(255,224,102,.55)':'rgba(255,255,255,.25)';c.lineWidth=3;for(let i=0;i<10;i++){const u=((E.t*2.4+i*.37)%1),side=i%2?1:-1,x=300+side*(180+i*14+u*140),y=250+u*560;c.beginPath();c.moveTo(x,y);c.lineTo(x+side*u*40,y+60+u*80);c.stroke()}}
 if(s.ph=='pre'){const pts=[[300+r.X,RRY]];for(let i=r.wi;i<s.path.length;i++){const P=s.path[i],zr=P.z-cz;pts.push([300+P.X*rS(zr),rY(zr)])}const e=s.path[s.path.length-1],ez=Math.max(e.z,s.los+1)+5-cz;pts.push([300+rLane(Math.round(e.X/100))*100*rS(ez),rY(ez)]);
  c.globalAlpha=.9;arrow(c,pts,'#ffd84d',8,[14,10]);c.globalAlpha=1}
 for(const it of s.items)if(!it.got){const zr=it.z-cz;if(zr<-4||zr>100)continue;const sv=rS(zr);c.fillStyle='rgba(0,0,0,.3)';ell(c,300+it.X*sv,rY(zr),26*sv,9*sv);c.fill();bolt(c,300+it.X*sv,rY(zr)-(52+8*Math.sin(E.t*6))*sv,sv)}
 const ents=[],near=d=>d.z-cz;
 for(const d of s.dfn){const dz=near(d),beat=d.st=='fall';
  const ring=lv<2&&!beat&&!d.passed&&CUE[d.type]&&dz<26&&dz>-1&&s.ph!='pre'?CUE[d.type][1]:null;
  if(d.type=='dive'&&!beat&&!d.go&&dz<20&&dz>0)ents.push([d.z+.01,()=>{const sv=rS(dz),y=rY(dz);c.fillStyle='rgba(0,0,0,.34)';c.beginPath();c.moveTo(300+(d.X-34)*sv,y);c.lineTo(300+(d.X+34)*sv,y);c.lineTo(300+(r.X+26)*rS(Math.max(-2,dz-4)),rY(Math.max(-2,dz-4)));c.lineTo(300+(r.X-26)*rS(Math.max(-2,dz-4)),rY(Math.max(-2,dz-4)));c.closePath();c.globalAlpha=.55;c.fill();c.globalAlpha=1}]);
  const body=(X,o)=>ents.push([d.z,()=>rbMan(c,X,d.z,cz,Object.assign({k:K(s.r,d.num),ph:d.ph,mv:d.mv,view:'f',ring},o))]);
  if(beat){const up=d.ft<.25;body(d.X,{down:!up,dive:up?Math.min(1,.3+d.ft*3):0,dir:d.fdir||1,mv:0,ring:null});continue}
  if(d.type=='pile'){body(d.X-18,{down:true,dir:1,mv:0});ents.push([d.z-.05,()=>rbMan(c,d.X+16,d.z-.05,cz,{k:K(s.r,d.num),down:true,dir:-1,mv:0,ring})]);if(d.ref)ents.push([d.z+.05,()=>rbMan(c,d.X+2,d.z+.05,cz,{k:K(REF,''),down:true,dir:1,mv:0})]);continue}
  if(d.type=='gang'||(d.type=='wall'&&!d.front)){for(const L of[-1,1])ents.push([d.z+(L>0?.02:0),()=>rbMan(c,d.X+L*Math.max(d.w,17),d.z+(L>0?.02:0),cz,{k:K(s.r,L>0?d.num:s.dg[(d.num.length+3)%s.dg.length]),view:'f',ph:d.ph+L,mv:0,arms:d.type=='gang'?'up':'block',ring})]);continue}
  if(d.type=='chase'){body(d.X,{view:'b',mv:1});continue}
  if(d.type=='dive'&&d.go){body(d.X,{dive:Math.max(.05,d.dv),dir:sgn(r.X-d.X||1),mv:0,ring:null});continue}
  if(d.type=='arm'){body(d.X,{view:'s',mir:sgn(r.X-d.X||1),arms:dz<7?'stiff':null,adir:sgn(r.X-d.X||1)});continue}
  const blk=d.type=='hit'||d.st=='blk'||d.front;body(d.X,{arms:blk?'block':null,mv:blk?0:d.mv,lean:d.type=='dive'?.1:0})}
 for(const b of s.blk)ents.push([b.z,()=>rbMan(c,b.X,b.z,cz,{k:K(s.k,b.num),view:'b',ph:b.ph,mv:b.qb||s.ph=='pre'||b.eng||!b.go?0:.6,arms:b.qb?null:s.ph=='pre'?null:'block'})]);
 for(const g of s.ghosts)ents.push([g.z+.001,()=>rbMan(c,g.X,g.z,cz,{k:K(s.k,r.g.num),view:'b',ph:g.ph,mv:1,al:g.a,ball:1})]);
 const td=s.ph=='td',dn=s.ph=='down',u=s.air;
 ents.push([r.z,()=>man(c,300+r.X,RRY,{k:K(s.k,r.g.num),kq:1,view:'b',ph:r.ph,mv:dn||s.ph=='pre'?0:1,ball:td?0:1,sc:1,hurdle:u>0&&!dn,hop:u>0&&!dn?4*u*(1-u)*92:td?Math.abs(Math.sin(r.ph))*30:0,spin:s.spin>0?s.spin:0,
  arms:td?'up':s.arm>0?'stiff':null,adir:1,down:dn,dir:r.ddir,lean:dn?0:clamp((r.tX-r.X)/900,-.16,.16)+(s.stum>0?Math.sin(E.t*30)*.15:0),ring:s.burst>0?'#ffd84d':null})]);
 ents.sort((a,b)=>b[0]-a[0]).forEach(e=>e[1]());
 // Easy names the move above each threat in his way
 if(lv==0&&s.ph=='run')for(const d of s.dfn){const dz=near(d);if(d.st=='fall'||d.passed||!CUE[d.type]||dz>16||dz<.6||Math.abs(d.X-r.X)>150)continue;const sv=rS(dz);tag(c,300+d.X*sv,rY(dz)-132*PS*sv-24,CUE[d.type][0]+'!',CUE[d.type][1]+'dd')}
 const ch=s.dfn.find(d=>d.type=='chase'&&d.st!='fall');if(ch&&s.ph=='run'&&ch.z-cz<-4.6){const x=clamp(300+ch.X,60,540);bigText2(c,'!',x,770,'#ff4d4d',56);tag(c,x,712,'CHASED!','#b91c1cdd')}
 if(s.ph=='pre')bigText(c,playName(s.play),250,'#ffd84d',36);
 if(s.ph=='pre'&&s.n<=2)bigText(c,'Your play! Follow the gold arrow.',785,'#fff',30);
 else if(s.ph=='run'&&s.n<=2&&s.t-s.t0<4){bigText(c,'Swipe left or right = JUKE',742,'#fff',30);bigText(c,'Up = HURDLE    Down = SPIN',782,'#fff',30)}
 if(s.shield>0&&s.ph=='run')tag(c,60,236,'SHIELD','#2563ebcc');
}

/* ============ 3. WR: Make the Catch ============
   He is the play's target and runs its route. The ball is thrown to where the
   route ends (sometimes the break); drag to fix a throw that is off, tap on green. */
const WR={id:'wr',pos:'WR',title:'Make the Catch',len:60,ps:.72,label:'CATCH',xpDiv:11,exLabel:'Catches',
 how:['Run your route. The ball comes at the end of it.','Drag to the dark spot if the throw is off.','Tap CATCH when the ring turns green!'],
 who:()=>{const w=mine('X');return`Your WR: #${w.num} ${w.name}`},
 init(){const rt=rivalT();s={qbg:mine('QB'),k:kit(myT()),r:kit(rt),dg:grpGuy(rt,['DB'],0,'CB',24),sg:grpGuy(rt,['DB'],2,'S',31),dl:['9','93','97','91'],n:0,stats:{cat:0,thr:0,dive:0}};wrRep()},
 kits:()=>[s.k,s.r],
 extra:()=>String(s.stats.cat),
 stats:()=>[`Catches: <b>${s.stats.cat}</b> of ${s.stats.thr}`,`Diving catches: <b>${s.stats.dive}</b>`],
 down(p,n){if(n>=2){p.acted=true;wrTry(p.t)}},
 move(p){const q=s.p;if(!q.dive){q.tox=clamp(q.tox+p.dx*1.3,-170,170);q.toy=clamp(q.toy+p.dy*1.3,-170,170)}},
 tap(p){wrTry(p.t)},
 act(){wrTry(E.t)},
 key(k,d){if(d&&k==' ')wrTry(E.t)},
 update(dt){
  const lv=E.lv,p=s.p,q=s.qb;s.t+=dt;s.lock=Math.max(0,s.lock-dt);p.jump=Math.max(0,p.jump-dt);
  if(!s.snap&&s.t>=s.pre){s.snap=true;sfx('beep');pop('HUT!',300,QLOS-250,{c:accent(),s:60,life:.6})}
  const st=s.snap?s.t-s.pre:0,b=s.b;
  if(s.snap){if(s.jam>0){s.jam-=dt;if(!s.jamPop){s.jamPop=1;pop('JAM!',p.x,p.y-120,{c:'#ff6b6b',s:38,life:.7});sfx('hit');shake(3)}}else if(!(b&&s.ci<p.b.path.length-1&&p.b.wi>s.ci))follow(p.b,s.spd,dt);follow(q,85,dt);for(const o of s.others)follow(o,s.spd*.92,dt)}
  const k=keyDir();if(k.x||k.y){p.tox=clamp(p.ox+k.x*90,-170,170);p.toy=clamp(p.oy+k.y*90,-170,170)}
  if(p.dive>0){const pd=p.dive;p.dive+=dt;if(pd<.25){const f=Math.min(dt,.25-pd)/.25;p.ox+=p.dv.x*f;p.oy+=p.dv.y*f}if(pd<.25&&p.dive>=.25){puff(p.x+p.dir*40,p.y,12,1.1);shake(3)}if(p.dive>.95){p.dive=0;p.tox=p.ox;p.toy=p.oy}}
  else{const dx=p.tox-p.ox,dy=p.toy-p.oy,d=hyp(dx,dy),sp=[430,370,330][lv];if(d>1){const m=Math.min(d,sp*dt);p.ox+=dx/d*m;p.oy+=dy/d*m}}
  p.x=clamp(p.b.x+p.ox,30,570);p.y=clamp(p.b.y+p.oy,90,760);track(p,dt,'f');
  for(const o of[...s.others,q,...s.ol,...s.dl])track(o,dt,o.dl?'f':'b');
  s.dl.forEach((o,i)=>{if(s.snap){o.y=lerp(o.y,o.y0+30,.02);o.x=o.x0+Math.sin(E.t*3+i)*3}});
  if(s.snap&&!b&&st>=s.rel){wrThrow()}
  if(b){b.t=E.t-b.t0;tickClock(b.T-b.t,'lastQ');if(!b.res&&b.t>=b.T+wrWin()+(E.ptr.size?.14:0))wrResolve(null)}
  const d=s.def;if(d){let tx,ty;if(b&&!b.res){tx=b.lx+d.side*16;ty=b.ly-10}else{tx=p.x+d.side*30;ty=p.y-40}const dx=tx-d.x,dy=ty-d.y,dd=hyp(dx,dy);if(dd>3&&s.snap&&!(b&&b.res)){const m=Math.min(dd,d.spd*(b?1:.95)*dt);d.x+=dx/dd*m;d.y+=dy/dd*m}d.jump=Math.max(0,d.jump-dt);track(d,dt,'f')}
  const f=s.saf;if(f){let tx=f.x,ty=f.y,sp=f.spd*.35;if(b&&!b.res&&b.t>.12){tx=b.lx;ty=b.ly-8;sp=f.spd}else if(s.snap)tx=lerp(f.x,p.x,.03);const dx=tx-f.x,dy=ty-f.y,dd=hyp(dx,dy);if(dd>3&&s.snap&&!(b&&b.res)){const m=Math.min(dd,sp*dt);f.x+=dx/dd*m;f.y+=dy/dd*m}f.jump=Math.max(0,f.jump-dt);track(f,dt,'f')}
  q.tt=Math.min(1,(q.tt==null?1:q.tt)+dt/.3);
  if(b&&b.res){s.wait-=dt;if(s.wait<=0)wrRep()}
 },
 draw(c){
  field(c,V,{off:-GOAL,ez:{p:s.k.p,s:s.k.s,name:tn(myT())},los:QLOS,cache:1,crowd:s.k});puffDraw(c);
  const b=s.b,lv=E.lv,R=wrR(),p=s.p,pre=!s.snap;
  if(!b||!b.res){const path=p.b.path.slice(p.b.wi,s.ci+1),pts=[[p.b.x,p.b.y],...path.map(w=>[w.x,w.y])];if(pts.length>1){c.globalAlpha=pre?.9:.35;arrow(c,pts,'#ffd84d',pre?7:5,[12,10]);c.globalAlpha=1}}
  if(b&&!b.res){const u=Math.min(1,b.t/b.T);
   if(lv<2){c.strokeStyle='#ffffff66';c.lineWidth=3;c.setLineDash([8,8]);ell(c,b.lx,b.ly,R,R*.55);c.stroke();c.setLineDash([])}
   c.fillStyle=`rgba(0,0,0,${.18+.4*u})`;ell(c,b.lx,b.ly,10+14*u,5+7*u);c.fill();
   const good=Math.abs(b.t-b.T)<=wrWin(),rg=Math.max(16,16+120*(1-u)),left=b.T-b.t,col=good?'#3ddc84':left<.6?'#ffcf4d':'#ffffff';
   if(good){c.fillStyle='#3ddc8440';ell(c,b.lx,b.ly,rg+12,(rg+12)*.55);c.fill()}
   c.strokeStyle=OL;c.lineWidth=(good?8:5)+4;ell(c,b.lx,b.ly,rg,rg*.55);c.stroke();c.strokeStyle=col;c.lineWidth=good?8:5;c.stroke()}
  const ents=[],reach=b&&!b.res&&b.t>b.T-.5,q=s.qb;
  s.ol.forEach(o=>ents.push([o.y,()=>man(c,o.x,o.y,{k:Object.assign({},s.k,{num:o.num}),view:'b',mv:s.snap?.5:0,ph:o.ph,arms:s.snap?'block':null})]));
  s.dl.forEach(o=>ents.push([o.y,()=>man(c,o.x,o.y,{k:Object.assign({},s.r,{num:o.num}),view:'f',mv:s.snap?.6:0,ph:o.ph+E.t*4,arms:s.snap?'up':null})]));
  s.others.forEach(o=>ents.push([o.y,()=>man(c,o.x,o.y,{k:Object.assign({},s.k,{num:o.g.num}),...pose(o)})]));
  ents.push([p.y,()=>man(c,p.x,p.y,{k:Object.assign({},s.k,{num:s.me.num}),...pose(p),dive:p.dive>0?Math.min(1,p.dive/.2):0,dir:p.dir,arms:p.dive>0||p.jump>0||reach?'up':null,hop:p.jump>0?Math.sin(p.jump/.6*Math.PI)*26:0,ball:b&&b.caught&&p.jump<=0&&!p.dive?1:0,ring:pre?'#ffd84d':null})]);
  if(s.saf){const f=s.saf;ents.push([f.y,()=>man(c,f.x,f.y,{k:Object.assign({},s.r,{num:s.sg.num}),...pose(f),arms:reach||f.jump>0?'up':null,hop:f.jump>0?Math.sin(f.jump/.6*Math.PI)*22:0})])}
  if(s.def){const d=s.def;ents.push([d.y,()=>man(c,d.x,d.y,{k:Object.assign({},s.r,{num:s.dg.num}),...pose(d),arms:s.jam>0?'block':reach||d.jump>0?'up':null,hop:d.jump>0?Math.sin(d.jump/.6*Math.PI)*22:0})])}
  ents.push([q.y,()=>man(c,q.x,q.y,{k:Object.assign({},s.k,{num:s.qbg.num}),view:'b',mv:0,arms:q.tt<1||(s.snap&&!b)?'throw':null,tt:s.snap&&!b?0:q.tt,ball:!b?1:0})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  tag(c,p.x,p.y+12,`#${s.me.num} ${s.me.last}`);
  if(b){const air=!b.caught&&b.t<b.T,u=Math.min(1,b.t/b.T);
   if(!b.res||air){const x=lerp(b.sx,b.lx,u),y=lerp(b.sy,b.ly,u),h=lerp(90,48,u)+4*b.peak*u*(1-u);ball(c,x,y,Math.max(0,h-(b.t>b.T?(b.t-b.T)*240:0)),b.t*12,false)}
   else if(b.caught){if(p.dive>0||p.jump>0)ball(c,p.x+(p.dive?p.dir*30:0),p.y,p.dive?20:80+(p.jump>0?Math.sin(p.jump/.6*Math.PI)*26:0),0,false)}
   else{const t=b.t-b.T;if(t<.9){c.globalAlpha=1-t/.9;ball(c,b.lx+b.dx*t*.12,b.ly+b.dy*t*.12,Math.abs(Math.sin(t*9))*24*(1-t),t*20);c.globalAlpha=1}}}
  if(pre||s.t<s.pre+.8)bigText(c,playName(s.play),175,'#ffd84d',34,pre?1:(s.pre+.8-s.t)/.8);
  if(s.stats.thr<=2&&!pre&&E.t<12)bigText(c,'Drag to the spot. Tap on green!',785,'#fff',32);
 }
};
const wrWin=()=>Math.max(.08,[.32,.21,.14][E.lv]/rampM()),wrR=()=>Math.max(32,[64,50,42][E.lv]/Math.sqrt(rampM()));
function wrRep(){
 const lv=E.lv,m=rampM(),p=choosePlay('wr');s.play=p;const F=pForm(p),k=p.to,mt=myT();
 s.t=0;s.pre=s.n?1.0:1.4;s.n++;s.snap=false;s.b=null;s.def=null;s.wait=1.1;s.lock=0;s.lastQ=99;
 const [x,y]=wStart(F,k,QLOS,1),path=wPath(p,k,QLOS,1,KY,110,QLOS+60);s.me=slotGuy(mt,k);
 s.p={x,y,b:{x,y,path,wi:0,wt:0},ox:0,oy:0,tox:0,toy:0,ph:0,mv:0,lean:0,dive:0,dir:1,jump:0,view:'b'};
 s.spd=[118,130,142][lv]*m;s.T=Math.max(.6,[1.3,1.12,.98][lv]/Math.sqrt(m));
 let ci=path.length-1;if(path.length>=2&&Math.random()<.35)ci=0;
 let tA=wLen(x,y,path,ci)/s.spd;if(ci<path.length-1&&tA<s.T+.35){ci=path.length-1;tA=wLen(x,y,path,ci)/s.spd}s.ci=ci;
 const dev=[[0,16],[16,44],[28,64]][lv],a=rnd(0,TAU),dd=rnd(dev[0],dev[1])*Math.min(1.4,m);
 s.spot={x:clamp(path[ci].x+Math.cos(a)*dd,50,550),y:clamp(path[ci].y+Math.sin(a)*dd*.7,110,640)};
 s.rel=Math.max(.3,tA-s.T+rnd(-.05,.12));
 const [qx,qy]=wStart(F,'QB',QLOS,1);s.qb={x:qx,y:qy,path:wPath(p,'QB',QLOS,1),wi:0,wt:0,tt:1};
 s.others=recvKeys(p).filter(q=>q!=k).map(q=>{const [ox,oy]=wStart(F,q,QLOS,1);return{x:ox,y:oy,path:wPath(p,q,QLOS,1,KY,110,QLOS+60),wi:0,wt:0,g:slotGuy(mt,q),ph:rnd(0,6),view:'b'}});
 s.ol=OLX.map((x,i)=>({x:PXf(x),y:QLOS+16,num:String([71,65,60,62,74][i]),ph:i,view:'b'}));
 s.dl=[255,300,345].map((x,i)=>({dl:1,x,y:QLOS-20,x0:x,y0:QLOS-20,num:s.dl&&s.dl[i]&&s.dl[i].num||['9','93','97'][i],ph:i,view:'f'}));
 // a corner on every level (pressing on Hard), a safety over the top on Medium and Hard
 const side=Math.random()<.5?-1:1,press=lv==2;s.def={x:x+side*(press?6:24),y:y-(press?32:[115,92,0][lv]),side:-side,spd:s.spd*[.9,1.05,1.12][lv]*rnd(.96,1.04),ph:0,mv:0,jump:0};
 s.jam=press?.32:0;s.jamPop=0;if(press)s.rel+=.32;
 s.saf=lv?{x:clamp(s.spot.x+rnd(-90,90),60,540),y:Math.max(70,s.spot.y-200),spd:[0,150,185][lv]*Math.sqrt(m),ph:0,mv:0,jump:0}:null;
}
function wrThrow(){const q=s.qb,sp=s.spot;s.b={sx:q.x+12,sy:q.y,lx:sp.x,ly:sp.y,t0:E.t,t:0,T:s.T,peak:140+hyp(sp.x-q.x,sp.y-q.y)*.15,res:0,caught:false,dx:sp.x-q.x,dy:sp.y-q.y};s.stats.thr++;q.tt=0;sfx('throw')}
function wrTry(tDown){const b=s&&s.b;if(!b||b.res||s.lock>0||s.p.dive)return;const win=wrWin(),dt0=(tDown??E.t)-b.t0-b.T;
 if(dt0<-win){if(E.lv==0){pop('Wait for green!',b.lx,b.ly-60,{c:'#ffcf4d',s:34});s.lock=.3;return}b.res=1;s.wait=1.1;pop('Too early!',b.lx,b.ly-60,{c:'#ffcf4d',s:40});sfx('miss');streakEnd();return}
 wrResolve({dt:Math.abs(dt0)})}
function wrResolve(tap){
 const b=s.b,lv=E.lv,R=wrR(),DV=[100,82,70][lv],p=s.p;b.res=1;s.wait=1.2;
 const d=hyp(p.x-b.lx,p.y-b.ly),df=s.def?hyp(s.def.x-b.lx,s.def.y-b.ly):1e9;
 if(!tap){if(lv==0&&d<=R){wrCatch(5,'CAUGHT!',false);pop('Tap on green = more!',300,150,{c:'#fff',s:30,life:1.6})}else{pop('Missed!',b.lx,b.ly-60,{c:'#d6dde6',s:40});sfx('bounce');streakEnd()}return}
 if(d>R+DV){pop('Too far!',b.lx,b.ly-60,{c:'#d6dde6',s:40});sfx('miss');streakEnd();return}
 const dS=s.saf?hyp(s.saf.x-b.lx,s.saf.y-b.ly):1e9,perfect=tap.dt<wrWin()*.4,dive=d>R,cont=(s.def&&df<[34,50,56][lv])||dS<[0,48,54][lv];
 if(cont&&!perfect&&(lv==2||Math.min(df,dS)<d)){pop('KNOCKED AWAY!',b.lx,b.ly-60,{c:'#ff6b6b',s:44});(dS<df?s.saf:s.def).jump=.6;sfx('hit');shake(5);streakEnd();return}
 if(dive){p.dive=.001;p.dir=sgn(b.lx-p.x||1);p.dv={x:b.lx-p.x,y:b.ly-p.y};s.stats.dive++}
 let pts=10,word=pick(['GOT IT!','NICE!','CAUGHT!']);if(perfect){pts+=5;word=pick(['SNAG!','PERFECT!'])}if(dive){pts+=10;word='DIVING CATCH!'}if(cont){pts+=10;word='WHAT A CATCH!'}
 wrCatch(pts,word,true)}
function wrCatch(pts,word,good){const b=s.b;b.caught=true;s.stats.cat++;if(!s.p.dive)s.p.jump=.6;pts+=streakUp();award(pts,b.lx,b.ly-70,word,accent());sfx('catch');sfx('ding');burst(b.lx,b.ly-60,[s.k.s,'#fff'],14);shake(good?3:1);win()}

/* ============ 4. Defense: Make the Tackle ============
   The other team runs HIS plays (and playbook plays) at him: run plays come as
   a runner on the drawn lane, pass plays as a catch he can break up or tackle. */
const DLOS=250,DGOAL=720,KYD=dy=>KY(dy)*.8;
const DF={id:'df',pos:'D',title:'Make the Tackle',len:90,lives:3,ps:.72,label:'TACKLE',xpDiv:9,exLabel:'Lives',
 how:['They run YOUR plays at you! Watch the arrows.','Drag to chase. Tap TACKLE when his ring is green.','Get him before the clock runs out!'],
 who:()=>{const g=grpGuy(myT(),['LB'],0,'LB',54);return`You are: #${g.num} ${g.name}`},
 init(){const rt=rivalT();s={me:grpGuy(myT(),['LB'],0,'LB',54),rt,k:kit(myT()),r:kit(rt),my:byGrp(myT(),['DL']).slice(0,3).map(r=>String(r[2]||'90')),p:{x:300,y:DLOS+100,tx:300,ty:DLOS+100,ph:0,mv:0,lean:0,lunge:0,ldx:0,ldy:0,stum:0,down:0,ymin:200,ymax:770},c:null,n:0,stats:{tk:0,tfl:0,pbu:0,miss:0}};if(s.my.length<3)s.my=['90','94','98'];dfRep()},
 kits:()=>[s.k,s.r],
 extra:()=>hearts(),
 stats:()=>[`Tackles: <b>${s.stats.tk}</b>`,`Tackles for loss: <b>${s.stats.tfl}</b>`,`Passes broken up: <b>${s.stats.pbu}</b>`,`Got away: <b>${s.stats.miss}</b>`],
 move(p){if(!s.p.lunge&&!s.p.stum)dragTarget(p,s.p,1.3)},
 down(p,n){if(n>=2){p.acted=true;dfLunge()}},
 tap(){dfLunge()},act(){dfLunge()},
 key(k,d){if(d&&k==' ')dfLunge()},
 update(dt){
  const lv=E.lv,p=s.p,R=dfR(),m=rampM();s.t+=dt;
  if(!s.snap&&s.t>=s.pre){s.snap=true;s.st0=s.t;sfx('beep');pop('HUT!',300,DLOS-110,{c:'#ffcf4d',s:56,life:.6})}
  const st=s.snap?s.t-s.st0:0;let c=s.c;
  p.stum=Math.max(0,p.stum-dt);p.down=Math.max(0,p.down-dt);p.jump=Math.max(0,(p.jump||0)-dt);
  if(p.lunge>0){p.lunge-=dt;const ls=[430,380,340][lv];p.x=clamp(p.x+p.ldx*ls*dt,30,570);p.y=clamp(p.y+p.ldy*ls*dt,140,770);p.tx=p.x;p.ty=p.y;
   for(const L of s.lead)if(L.st=='go'&&hyp(L.x-p.x,L.y-p.y)<40){L.st='down';L.fd=sgn(L.x-p.x||1);award(3,L.x,L.y-90,'SHED!','#ffcf4d');sfx('hit');shake(4);puff(L.x,L.y,10)}
   if(c&&live(c)&&hyp(c.x-p.x,c.y-p.y)<=R){if(lv>0&&p.ld>R*[1,.86,.74][lv]&&Math.random()<[0,.55,.8][lv]){c.sa=.45;p.lunge=0;p.stum=.75;p.x-=p.ldx*36;p.y-=p.ldy*36;p.tx=p.x;p.ty=p.y;pop('STIFF ARM!',c.x,c.y-120,{c:'#ff6b6b',s:40});if(!s.saHint){s.saHint=1;pop('Get close, then tackle!',300,DLOS+40,{c:'#fff',s:32,life:1.8})}sfx('boom');shake(6)}else dfTackle(p.lunge>.2)}
   else if(p.lunge<=0){p.lunge=0;p.stum=.55;pop('WHIFF!',p.x,p.y-120,{c:'#d6dde6',s:40});puff(p.x+sgn(p.ldx||1)*40,p.y,10,1.1);sfx('miss')}}
  else if(!p.stum&&!p.down)moveToTarget(p,[340,320,300][lv],dt);
  track(p,dt,'b');c=s.c;
  // lead blockers: they get between him and the runner; go around them or knock them over
  for(const L of s.lead){if(L.st=='go'&&c&&live(c)){const tx=lerp(c.x,p.x,.42),ty=lerp(c.y,p.y,.42),dx=tx-L.x,dy=ty-L.y,dd=hyp(dx,dy);if(dd>2){const m=Math.min(dd,c.spd*1.15*dt);L.x+=dx/dd*m;L.y+=dy/dd*m}
    if(!p.lunge&&!p.stum&&!p.down&&hyp(L.x-p.x,L.y-p.y)<36){L.st='eng';L.t=.6;p.stum=.6;pop('BLOCKED!',p.x,p.y-120,{c:'#ff6b6b',s:38});sfx('hit');shake(4)}}
   else if(L.st=='eng'){L.t-=dt;if(L.t<=0)L.st='done'}track(L,dt,'f')}
  if(c&&c.sa>0)c.sa-=dt;
  if(s.snap)for(const o of s.off){if(o===c&&o.st!='path')continue;if(o.wi<o.path.length||o.wt>0){const done=follow(o,o.k=='QB'?65:s.ospd,dt);if(o===c&&done)dfFree(o)}}
  for(const o of s.off)track(o,dt,'f');
  s.ol.forEach((o,i)=>{if(s.snap){o.y=lerp(o.y,o.y0+8,.03);o.x=o.x0+Math.sin(E.t*3+i)*2}track(o,dt,'f')});
  s.mine.forEach((o,i)=>{if(s.snap){o.y=lerp(o.y,o.y0-6,.03);o.x=o.x0+Math.sin(E.t*3+i+1)*2}});
  if(s.snap&&s.type=='run'&&!c&&!s.done&&st>=s.at)dfGive(s.to,'run');
  if(s.snap&&s.type=='pass'&&!s.ball&&!c&&!s.done&&st>=s.rel){const q=s.qb,e=s.to.path[s.to.path.length-1]||s.to;s.ball={sx:q.x,sy:q.y,lx:e.x,ly:e.y,t0:st,T:s.T,peak:130+hyp(e.x-q.x,e.y-q.y)*.15};q.tt=0;sfx('throw')}
  const b=s.ball;if(b&&!b.done&&st>=b.t0+b.T){b.done=true;
   if(hyp(p.x-b.lx,p.y-b.ly)<52&&!p.down){s.done=true;s.wait=1.3;s.stats.pbu++;p.jump=.5;award(15+streakUp(),b.lx,b.ly-80,'BROKEN UP!','#ffcf4d');sfx('hit');shake(6);burst(b.lx,b.ly-60,['#fff',s.k.s],16);b.knock=1;win()}
   else{s.to.x=b.lx;s.to.y=b.ly;dfGive(s.to,'pass');pop('Caught it!',b.lx,b.ly-110,{c:'#fff',s:32,life:.8})}}
  if(s.qb)s.qb.tt=Math.min(1,(s.qb.tt==null?1:s.qb.tt)+dt/.3);
  c=s.c;
  if(c&&live(c)){
   if(c.st!='path'){c.y+=c.spd*dt;
    if(c.st=='run'){c.cut-=dt;if(c.tell>0){c.tell-=dt;if(c.tell<=0)c.lane=c.next}
     else if(c.cut<=0){const near=hyp(c.x-p.x,c.y-p.y)<270,away=sgn(c.x-p.x||rnd(-1,1)),dir=near?(Math.random()<[.62,.78,.9][lv]?away:-away):pick([-1,1]),fake=Math.random()<[0,.18,.3][lv]+(m-1)*.4;c.tdir=dir;const go=fake?-dir:dir;c.next=clamp(c.x+go*rnd(110,200),60,540);if(Math.abs(c.next-c.x)<60)c.next=clamp(c.x-go*150,60,540);c.tell=Math.max(.07,[.4,.26,.16][lv]/m);c.cut=[1.3,.95,.72][lv]*rnd(.8,1.2)/m}}
    c.x+=clamp(c.lane-c.x,-c.lat*dt,c.lat*dt)}
   c.spun=Math.max(0,c.spun-dt);
   if(c.st!='free'&&!p.lunge){const dd=hyp(c.x-p.x,c.y-p.y);if(dd<34){if(lv==0)dfTackle(false,true);else if(c.spun<=0){c.spun=.7;c.st=c.st=='path'?'run':c.st;c.lane=clamp(c.x+sgn(c.x-p.x||1)*140,60,540);pop('SPIN!',c.x,c.y-120,{c:'#ff6b6b',s:36});sfx('swish')}}}
   if(s.c&&live(c)&&c.st!='free'){s.clk-=dt;tickClock(s.clk,'lastQ');if(s.clk<=0){c.st='free';c.spd*=1.3;c.lane=c.x;pop("HE'S LOOSE!",300,c.y-130,{c:'#ff6b6b',s:46});sfx('miss')}}
   if(live(c)&&c.y>=DGOAL){c.st='scored';E.lives--;s.stats.miss++;streakEnd();shake(5);pop('He scored!',300,DGOAL-120,{c:'#ff6b6b',s:48});sfx('miss');s.wait=1.3;s.done=true}}
  if(s.done||(c&&(c.st=='down'||c.st=='scored'))){s.wait-=dt;if(s.wait<=0&&E.lives>0)dfRep()}
 },
 draw(c){
  field(c,V,{off:-80,flip:true,ez:{p:s.k.p,s:s.k.s,name:tn(myT())},los:DLOS,cache:1,crowd:s.k});puffDraw(c);
  const p=s.p,car=s.c,lv=E.lv,R=dfR(),pre=!s.snap;
  if(pre||(!s.c&&!s.ball)){for(const o of s.off){if(o.k=='QB'||!o.path.length)continue;const hot=o===s.to,deep=o.path[o.path.length-1].y>DLOS+30;if(!hot&&!deep)continue;
   c.globalAlpha=pre?(hot?.9:.5):.3;arrow(c,[[o.x,o.y],...o.path.slice(o.wi).map(w=>[w.x,w.y])],hot?'#ffd84d':'#ffffff',hot?6:4,[12,10]);c.globalAlpha=1}}
  if(car&&car.st=='run'&&lv==0){c.strokeStyle='#ffffff77';c.lineWidth=4;c.setLineDash([6,10]);c.beginPath();c.moveTo(car.x,car.y);const nx=car.tell>0?car.next:car.lane;c.lineTo(lerp(car.x,nx,.9),car.y+car.spd*.9);c.stroke();c.setLineDash([])}
  if(!p.lunge&&!p.down&&lv<2){c.strokeStyle='#ffffff33';c.lineWidth=3;ell(c,p.x,p.y,R,R*.55);c.stroke()}
  const b=s.ball;if(b&&!b.done){c.fillStyle='rgba(0,0,0,.35)';ell(c,b.lx,b.ly,18,9);c.fill()}
  const ents=[];
  s.ol.forEach(o=>ents.push([o.y,()=>man(c,o.x,o.y,{k:Object.assign({},s.r,{num:o.num}),view:'f',mv:s.snap?.5:0,ph:o.ph+E.t*3,arms:s.snap?'block':null})]));
  s.mine.forEach(o=>ents.push([o.y,()=>man(c,o.x,o.y,{k:Object.assign({},s.k,{num:o.num}),view:'b',mv:s.snap?.5:0,ph:o.ph+E.t*3,arms:s.snap?'block':null})]));
  for(const o of s.off){const isC=o===car,inR=isC&&live(o)&&hyp(o.x-p.x,o.y-p.y)<=R;
   ents.push([o.y,()=>{man(c,o.x,o.y,{k:Object.assign({},s.r,{num:o.g.num}),...pose(o),lean:(o.view=='s'?0:o.lean)+(isC&&o.tell>0?(o.tdir||sgn(o.next-o.x))*.22:0),
     ball:(isC&&o.st!='scored')||(o.k=='QB'&&!s.c&&!s.ball&&!s.done)?-1:0,arms:isC&&o.sa>0?'stiff':o.st=='scored'?'up':o.k=='QB'&&s.ball&&o.tt<1?'throw':(o===s.to&&b&&!b.done&&b.t0+b.T-(s.t-s.st0)<.45)?'up':null,tt:o.tt,
     adir:sgn(p.x-o.x||1),down:o.st=='down',dir:o.fdir||1,ring:isC&&live(o)?(inR?'#3ddc84':'#ff6b6b'):null});
    if(isC&&o.st=='run'&&o.tell>0&&lv<2){const td=o.tdir||sgn(o.next-o.x);arrow(c,[[o.x,o.y-118*PS],[o.x+td*48,o.y-118*PS]],'#fff',6)}}])}
  s.lead.forEach(L=>ents.push([L.y,()=>man(c,L.x,L.y,{k:Object.assign({},s.r,{num:L.num}),...pose(L),view:L.st=='down'?'s':L.view,mv:L.st=='go'?L.mv:0,arms:L.st=='down'?null:'block',down:L.st=='down',dir:L.fd||1})]));
  ents.push([p.y,()=>man(c,p.x,p.y,{k:Object.assign({},s.k,{num:s.me.num}),...pose(p),lean:p.lean+(p.stum?Math.sin(E.t*30)*.15:0),dive:p.lunge>0?Math.min(1,(.3-p.lunge)/.12):0,dir:sgn(p.ldx||1),down:p.down>0,arms:p.lunge>0||p.jump>0?'up':null,hop:p.jump>0?Math.sin(p.jump/.5*Math.PI)*24:0})]);
  ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  if(b&&!b.done){const u=clamp((s.t-s.st0-b.t0)/b.T,0,1),x=lerp(b.sx,b.lx,u),y=lerp(b.sy,b.ly,u);ball(c,x,y,lerp(80,60,u)+4*b.peak*u*(1-u),u*14,false)}
  else if(b&&b.knock){const t=s.t-s.st0-b.t0-b.T;if(t<.9){c.globalAlpha=1-t/.9;ball(c,b.lx+30*t,b.ly+60*t,Math.abs(Math.sin(t*9))*30*(1-t),t*20);c.globalAlpha=1}}
  if(car&&live(car)&&car.st!='free')clockRing(c,p.x,p.y-48*PS,66*PS,s.clk/s.cl,s.clk);
  if(E.t<5)tag(c,p.x,p.y+12,`#${s.me.num} ${s.me.last}`);
  if(pre||s.t<s.pre+.8){bigText(c,'They run: '+(s.play.n||'a play'),665,'#ffd84d',34,pre?1:(s.pre+.8-s.t)/.8);if(s.play.mine)bigText(c,'Your own play!',625,'#fff',28,pre?1:(s.pre+.8-s.t)/.8)}
  else if(s.n<=1&&E.t<9)bigText(c,'Drag to cut him off. Tap on green!',665,'#fff',32);
 }
};
const live=c=>c&&(c.st=='path'||c.st=='run'||c.st=='free');
const dfR=()=>[95,76,62][E.lv];
function dfRep(){
 const lv=E.lv,m=rampM(),p=choosePlay('df');s.play=p;const F=pForm(p);
 s.t=0;s.pre=s.n?1.1:1.6;s.n++;s.snap=false;s.c=null;s.ball=null;s.wait=0;s.done=false;s.lastQ=99;s.type=p.t=='pass'?'pass':'run';s.lead=[];
 s.ospd=[115,128,140][lv]*m;
 s.off=Object.keys(F).map(k=>{const [x,y]=wStart(F,k,DLOS,-1,KYD);return{k,x,y,path:wPath(p,k,DLOS,-1,KYD,60,DGOAL-60),wi:0,wt:0,g:slotGuy(s.rt,k),ph:rnd(0,6),mv:0,view:'f',tt:1}});
 s.qb=s.off.find(o=>o.k=='QB')||null;s.to=s.off.find(o=>o.k==p.to);
 s.ol=OLX.map((x,i)=>({x:PXf(x),y:DLOS-14,x0:PXf(x),y0:DLOS-14,num:String([71,65,60,62,74][i]),ph:i,view:'f'}));
 s.mine=[255,300,345].map((x,i)=>({x,y:DLOS+18,x0:x,y0:DLOS+18,num:s.my[i],ph:i}));
 s.at=clamp(p.at==null?.5:p.at,0,1.1);
 if(s.type=='pass'){s.T=Math.max(.55,.9/Math.sqrt(m));s.rel=Math.max(.45,wLen(s.to.x,s.to.y,s.to.path)/s.ospd-s.T)}
 const P=s.p;Object.assign(P,{x:300,y:DLOS+100,tx:300,ty:DLOS+100,lunge:0,stum:0,down:0,jump:0});
}
function dfGive(o,how){s.c=o;const nl=Math.min(2,[1,1,2][E.lv]+(E.rl>=4?1:0)-(how=='pass'&&E.lv==0?1:0));for(let i=0;i<nl;i++)s.lead.push({x:o.x+(i?-1:1)*rnd(20,40),y:o.y+40,num:String([44,88,71,65][i]),st:'go',ph:0,mv:0,view:'f'});Object.assign(o,{st:'path',lane:o.x,next:o.x,cut:rnd(.4,.8),tell:0,spd:[135,158,180][E.lv]*(1+(rampM()-1)*.8),lat:[150,205,255][E.lv],spun:0});
 if(how=='pass'||o.wi>=o.path.length)dfFree(o);s.cl=s.clk=Math.max([2.2,1.8,1.4][E.lv],[4.0,3.2,2.5][E.lv]-.1*E.wins);sfx('beep')}
function dfFree(o){if(o.st=='path'){o.st='run';o.lane=o.x;o.next=o.x;o.cut=rnd(.3,.6)}}
function dfLunge(){if(!s)return;const p=s.p,c=s.c;if(!c||!live(c)||p.lunge>0||p.stum>0||p.down>0)return;const dx=c.x-p.x,dy=c.y-p.y,d=hyp(dx,dy)||1;p.lunge=.3;p.ld=d;p.ldx=dx/d;p.ldy=dy/d;sfx('swish')}
function dfTackle(big,auto){const c=s.c,p=s.p,free=c.st=='free';c.st='down';c.fdir=sgn(c.x-p.x||1);p.lunge=0;p.down=.9;p.ldx=c.fdir;s.stats.tk++;s.wait=1.3;
 const tfl=c.y<DLOS;let pts=auto?5:free?6:10,word=auto?'STOPPED!':free?'CAUGHT HIM!':pick(['TACKLE!','GOT HIM!','BOOM!']);
 if(big&&!auto){pts+=5;word='BIG HIT!'}if(tfl){pts+=15;word='TACKLE FOR LOSS!';s.stats.tfl++;crowd();flash(s.k.s,.25)}
 pts+=streakUp();award(pts,c.x,c.y-80,word,tfl?'#ffcf4d':accent());sfx(big||tfl?'boom':'hit');shake(big||tfl?12:7);burst(c.x,c.y-20,['#7cc46a','#c9e7b5',s.k.p,s.k.s],22,260);puff(c.x,c.y,16,1.4);puff(p.x,p.y,8,1);setTimeout(()=>{if(E.on)whistle()},450);win()}

const GAMES=[QB,RB,WR,DF];

/* ---------- pictures for the tiles and the how-to card ---------- */
let PR=1;
function picFrame(c,w,h,rx,ry,rw,rh){const k=Math.max(w/rw,h/rh),ox=(w-rw*k)/2-rx*k,oy=(h-rh*k)/2-ry*k;c.setTransform(k*PR,0,0,k*PR,ox*PR,oy*PR);return{x0:-ox/k,x1:(w-ox)/k,y0:-oy/k,y1:(h-oy)/k}}
let rivalPick=null;function rivalT0(){if(rivalPick==null||rivalPick==myT())rivalPick=rivalT();return rivalPick}
const PICS={
 qb(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),q=mine('QB'),x=mine('X');
  field(c,V2,{off:-GOAL,ez:{p:k.p,s:k.s,name:''},los:QLOS});target(c,430,470,56);
  arrow(c,[[170,640],[170,520],[245,455]],'#ffffffcc',6,[10,10]);
  man(c,215,490,{k:Object.assign({},k,{num:x.num}),ph:1,lean:.08});
  c.fillStyle='#fff';for(let i=1;i<14;i++){const u=i/14,px=lerp(314,262,u),py=lerp(690,415,u)-(lerp(96,40,u)+4*90*u*(1-u));c.globalAlpha=.9-u*.4;c.beginPath();c.arc(px,py,4.5,0,TAU);c.fill()}c.globalAlpha=1;
  man(c,300,700,{k:Object.assign({},k,{num:q.num}),mv:0,arms:'throw',ballUp:true,lean:-.08});
  c.strokeStyle='#ffffffaa';c.lineWidth=4;c.setLineDash([6,8]);c.beginPath();c.moveTo(310,650);c.lineTo(355,712);c.stroke();c.setLineDash([]);finger(c,358,715,24)},
 rb(c,w,h){const V2=picFrame(c,w,h,40,380,520,400),k=kit(myT()),r=kit(rivalT0()),b=mine('RB');
  rbField(c,V2,0,{goal:DRIVE,ez:{p:k.p,s:k.s,name:''},los:null,fd:null,lanes:true});
  const at=(X,zr,o)=>{const sv=rS(zr);man(c,300+X*sv,rY(zr),Object.assign({sc:sv},o))};
  at(-100,13,{k:Object.assign({},r,{num:'31'}),view:'s',mir:1,arms:'stiff',ph:2});
  at(100,9,{k:Object.assign({},r,{num:'54'}),view:'f',arms:'block',ph:1,ring:'#ffd84d'});
  at(0,4.2,{k:Object.assign({},r,{num:'24'}),dive:.7,dir:1,mv:0});
  man(c,300,RRY,{k:Object.assign({},k,{num:b.num}),view:'b',hurdle:true,hop:62,ball:1,ph:1,mv:1});
  bigText2(c,'HURDLE!',150,560,'#4aa3ff',44);finger(c,470,720,24);arrow(c,[[470,705],[470,610]],'#ffffffcc',5)},
 wr(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),x=mine('X');
  field(c,V2,{off:-GOAL,ez:{p:k.p,s:k.s,name:''}});
  c.fillStyle='#3ddc8440';ell(c,390,480,52,29);c.fill();c.fillStyle='rgba(0,0,0,.5)';ell(c,390,480,22,12);c.fill();c.strokeStyle='#3ddc84';c.lineWidth=8;ell(c,390,480,40,22);c.stroke();
  ball(c,385,480,120,-.5,false);arrow(c,[[235,640],[335,535]],'#ffffffcc',6,[10,10]);
  man(c,220,665,{k:Object.assign({},k,{num:x.num}),ph:1,arms:'up',lean:.1});tag(c,220,675,`#${x.num} ${x.last}`);
  finger(c,480,650,26);bigText2(c,'TAP!',480,595,'#3ddc84',40)},
 df(c,w,h){const V2=picFrame(c,w,h,40,330,520,400),k=kit(myT()),r=kit(rivalT0()),m=grpGuy(myT(),['LB'],0,'LB',54);
  field(c,V2,{off:-80,flip:true,ez:{p:k.p,s:k.s,name:''},los:DLOS});
  man(c,360,490,{k:Object.assign({},r,{num:'28'}),face:true,ball:-1,ph:1,ring:'#3ddc84'});
  arrow(c,[[255,650],[325,520]],'#ffffffcc',6,[10,10]);
  man(c,240,675,{k:Object.assign({},k,{num:m.num}),ph:2});finger(c,470,660,26);bigText2(c,'TAP!',470,605,'#3ddc84',40)}
};
function paint(cvs,id){const w=cvs.clientWidth,h=cvs.clientHeight;if(!w||!h)return;PR=Math.min(2,window.devicePixelRatio||1);cvs.width=Math.round(w*PR);cvs.height=Math.round(h*PR);const c=cvs.getContext('2d'),ps=PS;PS=.9;try{PICS[id](c,w,h)}catch(e){console.error('arcade pic',e)}PS=ps;PR=1}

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
.ar-pk{margin-top:12px}
.ar-pkh{display:flex;align-items:baseline;gap:10px;margin-bottom:6px}.ar-pkh b{font:800 24px var(--cond)}.ar-pkh .mut{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-pks{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 10px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
.ar-pc{flex:0 0 128px;display:grid;grid-template-rows:auto 1fr;gap:4px;padding:6px;border-radius:14px;background:var(--card2,#1b2330);border:2px solid var(--line);color:var(--ink);text-align:center;height:auto;min-height:0;scroll-snap-align:start}
.ar-pc svg{display:block;width:100%;aspect-ratio:533/380;border-radius:9px;background:#2a7f3d}
.ar-pc.ar-rand svg{background:#2a3442}
.ar-pc span{font:700 15px/1.15 var(--cond);letter-spacing:.2px}
.ar-pc[aria-pressed="true"]{border-color:var(--acc);box-shadow:0 0 0 2px var(--acc) inset}
.ar-pc.ar-mine span{color:var(--acc2,#ffd84d)}
.ar-pc.ar-draw{place-content:center;gap:8px;padding:10px;border-style:dashed}.ar-pc.ar-draw button{min-height:40px;font-size:15px;padding:0 10px;border-radius:12px}
.ar-pgl{flex:0 0 auto;writing-mode:vertical-rl;transform:rotate(180deg);font:800 13px var(--cond);letter-spacing:1px;text-transform:uppercase;color:var(--mut);text-align:center;padding:4px 0}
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
 ${pickHTML(g.id)}
 <div class="row"><span class="mut" style="font-weight:700">Level</span><div class="seg ar-lv2">${LV.map((l,i)=>`<button data-lv="${i}" aria-pressed="${i===d.lv}">${l}</button>`).join('')}</div></div>
 <div class="ar-btns"><button class="ghost" data-a="close">Back</button><button class="acc" data-a="play" data-g="${g.id}">Play!</button></div>`;
 h.hidden=false;requestAnimationFrame(()=>{paint(qs('canvas.ar-pic',h),g.id);const sc=qs('.ar-pks',h),on=qs('.ar-pc[aria-pressed="true"]',h);if(sc&&on)sc.scrollLeft=Math.max(0,on.offsetLeft-sc.offsetLeft-40)})}
/* the Pick a Play strip: Random, then his own drawn plays, then the playbook */
const DICE='<svg viewBox="0 0 100 70" aria-hidden="true"><rect x="27" y="8" width="46" height="46" rx="10" fill="#fff" stroke="#0b0f16" stroke-width="4" transform="rotate(-10 50 31)"/><g fill="#0b0f16" transform="rotate(-10 50 31)"><circle cx="38" cy="19" r="5"/><circle cx="50" cy="31" r="5"/><circle cx="62" cy="43" r="5"/></g></svg>';
function miniSVG(p){const F=pForm(p),Lo=400,hot=new Set([p.to,p.alt]);
 let o=`<svg viewBox="0 100 533 380" aria-hidden="true"><line x1="0" x2="533" y1="${Lo}" y2="${Lo}" stroke="#ffffff55" stroke-width="5"/>`;
 for(const k in F){const r=(p.r||{})[k];if(!r||!r.length||(k=='QB'&&p.to!='QB'))continue;const pts=[[F[k][0],Lo+F[k][1]],...r.map(a=>[a[0],Lo+a[1]])].map(a=>a.join(',')).join(' ');
  o+=`<polyline points="${pts}" fill="none" stroke="${hot.has(k)?'#ffd84d':'#fff'}" stroke-width="${hot.has(k)?13:8}" stroke-linejoin="round" stroke-linecap="round" opacity="${hot.has(k)?1:.75}"/>`}
 OLX.forEach(x=>o+=`<circle cx="${x}" cy="${Lo+12}" r="11" fill="#c3c9d2"/>`);
 for(const k in F)o+=`<circle cx="${F[k][0]}" cy="${Lo+F[k][1]}" r="15" fill="${hot.has(k)?'#ffd84d':'#fff'}" stroke="#0b0f16" stroke-width="4"/>`;
 return o+'</svg>'}
function pickHTML(gid){const cur=db().pick[gid]||'rand',L=playLists(gid),sel=cur=='rand'?null:findPlay(gid,cur);
 const card=(id,name,svg,cls)=>`<button class="ar-pc${cls?' '+cls:''}" data-pid="${esc(id)}" aria-pressed="${id==(sel?sel.id:'rand')}">${svg}<span>${esc(name)}</span></button>`;
 let h=card('rand','Random',DICE,'ar-rand')+'<div class="ar-pgl">My Plays</div>';
 h+=L.mine.length?L.mine.map(p=>card(p.id,p.n||'My play',miniSVG(p),'ar-mine')).join(''):'<div class="ar-pc ar-draw"><span>Draw your own in the Playbook!</span><button class="acc" data-a="draw">Playbook</button></div>';
 h+='<div class="ar-pgl">Playbook</div>'+L.book.map(p=>card(p.id,p.n,miniSVG(p))).join('');
 return`<div class="ar-pk"><div class="ar-pkh"><b>Pick a Play</b><span class="mut">${esc(sel?sel.n:'Random')}</span></div><div class="ar-pks">${h}</div></div>`}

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
  if(b.dataset.pid!=null){const gid=qs('.ar-howc [data-a="play"]',root).dataset.g;d.pick[gid]=b.dataset.pid;HUD.save();b.parentElement.querySelectorAll('.ar-pc[data-pid]').forEach(x=>x.setAttribute('aria-pressed',x===b));const n=qs('.ar-pkh .mut',root);if(n)n.textContent=b.textContent.trim();return}
  if(b.dataset.a=='draw'){qs('.ar-how',root).hidden=true;try{HUD.show('play')}catch(e){}return}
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
 window.__arcade={E,start,quit,pause,resume,get s(){return s},GAMES,get spr(){return{size:SPR.size,made:SPRN,keys:()=>[...SPR.keys()]}}};
}
try{mount()}catch(e){console.error('arcade',e)}
})();
