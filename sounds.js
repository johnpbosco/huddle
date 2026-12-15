/* sounds.js: real recorded sound effects for Huddle (crowd, stadium, game feel, rewards).
   Every file in sounds/ is CC0, public domain or CC BY; see sounds/CREDITS.md.

   HUD.sfx(name, {volume, rate, loop, delay, when, dur, fade, dest}) -> handle {stop(fadeSec), gain, done}
     name    one of HUD.sfx.names (a file or a layered combo such as 'touchdown' or 'reward_epic')
     volume  1 = the clip's own level        rate   playback rate (pitch and speed)
     loop    loop seamlessly (use for 'bed')   delay  seconds from now   when  an AudioContext time
     dur     stop after this many seconds      fade   fade-in seconds   dest  an AudioNode to play into
   Files load and decode once, lazily, on the first call. A missing file or an offline device just
   plays nothing. Sounds layer freely; the master bus has a compressor so stacks never clip. */
(()=>{
'use strict';
if(!window.HUD)return;
const H=window.HUD;
const BASE=(()=>{try{const s=document.currentScript;if(s&&s.src)return new URL('sounds/',s.src).href}catch(e){}return 'sounds/'})();
/* file -> default gain (all files are loudness-matched; these set the mix between them) */
const FILES={roar:.9,cheer:.85,bed:.55,ooh:.85,boo:.85,airhorn:.7,whistle:.42,charge:.85,drumline:.8,drumroll:.75,
 cannon:.8,boom:.85,clap:.75,catch:.8,tackle:.85,kick:.8,pop:.8,sparkle:.9,whoosh:.6};
/* layered moments: [part, offsetSec, gain, rate] or a function(ctx, out, t) for synthesized parts */
const B4=.42;
const COMBO={
 touchdown:[['boom',0,1],['cannon',0,.5],['roar',.04,1],['airhorn',.3,.75],['cheer',2.2,.6]],
 turnover:[['ooh',0,1]],
 groan:[['ooh',0,1,.9]],
 flag:[['whistle',0,1]],
 fieldgoal:[['kick',0,1],['cheer',.3,.95]],
 sack:[['tackle',0,1],['cheer',.12,.9]],
 bigplay:[['cheer',0,1],['airhorn',.25,.5]],
 defense:[['bed',0,.45],...[0,1,2,3].flatMap(r=>[['clap',r*4*B4+2*B4,1],['clap',r*4*B4+3*B4,1,1.03]])],
 reward_common:[['pop',0,1]],
 reward_rare:[['pop',0,.7],['sparkle',.04,1]],
 reward_epic:[['whoosh',0,1],['sparkle',.3,.7],['cheer',.32,.9],(c,o,t)=>fanfare(c,o,t+.3,['C5','E5','G5'],.55)],
 reward_legendary:[['whoosh',0,.8],['boom',.35,1],['cannon',.35,.6],['roar',.38,1],['airhorn',.9,.6],['sparkle',.4,.6],
  (c,o,t)=>fanfare(c,o,t+.35,['C5','E5','G5','C6'],1)]
};
/* the same combo asked for twice at once (e.g. the celebration and a broadcast stinger) plays once */
const ONCE={touchdown:1500,turnover:900,fieldgoal:900,sack:700,flag:500};

let ctx=null,out=null;const BUF={},FAIL={};let warmed=false;const last={};
function getCtx(){let c=null;try{c=H.audio()}catch(e){}if(!c)return null;
 if(c!==ctx){ctx=c;out=null;for(const k in BUF)delete BUF[k]}
 if(!out){try{const comp=c.createDynamicsCompressor();comp.threshold.value=-10;comp.knee.value=6;comp.ratio.value=8;comp.attack.value=.002;comp.release.value=.2;
  const g=c.createGain();g.gain.value=.9;g.connect(comp).connect(c.destination);out=g}catch(e){out=c.destination}}
 return c}
function decode(c,ab){return new Promise((res,rej)=>{try{const p=c.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)}catch(e){rej(e)}})}
function load(name){const c=ctx;if(!c||!(name in FILES))return Promise.resolve(null);
 if(!BUF[name]){const p=BUF[name]=fetch(BASE+name+'.wav').then(r=>r.ok?r.arrayBuffer():null).then(ab=>ab?decode(c,ab):null).catch(()=>null)
  .then(b=>{if(!b){FAIL[name]=1;setTimeout(()=>{if(BUF[name]===p){delete BUF[name];delete FAIL[name]}},30000)}return b})}  /* a failed load (offline) may be retried later */
 return BUF[name]}
function preload(list){if(!getCtx())return Promise.resolve([]);return Promise.all((list||Object.keys(FILES)).map(load))}

const noop={stop(){},gain:null,done:Promise.resolve(),name:''};
function one(name,o,t0){
 const c=ctx,g=c.createGain(),vol=(o.volume==null?1:o.volume)*FILES[name];let src=null,stopped=false,endT=0,resolve;
 const h={name,gain:g.gain,done:new Promise(r=>resolve=r),
  stop(f=.12){if(stopped)return;stopped=true;const t=c.currentTime;try{g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+f);if(src)src.stop(t+f+.02)}catch(e){}setTimeout(()=>{try{g.disconnect()}catch(e){}resolve()},f*1000+80)}};
 g.gain.value=0;try{g.connect(o.dest||out)}catch(e){g.connect(out)}
 load(name).then(buf=>{if(stopped)return;if(!buf){resolve();return}
  const now=c.currentTime;let t=Math.max(t0,now);
  if(!o.loop&&now-t0>1.2){resolve();return}          /* arrived far too late: skip rather than play out of step */
  src=c.createBufferSource();src.buffer=buf;src.loop=!!o.loop;src.playbackRate.value=o.rate||1;src.connect(g);
  const fi=o.fade||0;if(fi){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+fi)}else g.gain.setValueAtTime(vol,t);
  src.start(t);
  if(o.dur){endT=t+o.dur;g.gain.setValueAtTime(vol,Math.max(t+fi,endT-.04));g.gain.linearRampToValueAtTime(0,endT);src.stop(endT+.02)}
  src.onended=()=>{try{g.disconnect()}catch(e){}resolve()}});
 return h}
function sfx(name,o){o=o||{};try{
  if(!getCtx())return noop;
  if(!warmed){warmed=true;setTimeout(()=>preload(),0)}
  const c=ctx,t0=o.when!=null?o.when:c.currentTime+(o.delay||0)+.01;
  if(FILES[name]!=null)return one(name,o,t0);
  const parts=COMBO[name];if(!parts)return noop;
  if(ONCE[name]&&!o.force){const n=performance.now();if(last[name]&&n-last[name]<ONCE[name])return noop;last[name]=n}
  const vol=o.volume==null?1:o.volume,kids=[],bus=c.createGain();bus.gain.value=.85;
  /* a combo stacks several full-level clips: its own limiter keeps the stack under full scale */
  let lim=null;try{lim=c.createDynamicsCompressor();lim.threshold.value=-6;lim.knee.value=3;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.15;bus.connect(lim).connect(o.dest||out)}catch(e){bus.connect(o.dest||out)}
  parts.forEach(p=>{if(typeof p=='function'){try{p(c,bus,t0,vol)}catch(e){}return}
   const [n,off,gn,r]=p;kids.push(one(n,{volume:vol*(gn==null?1:gn),rate:(r||1)*(o.rate||1),dest:bus,loop:false,dur:n=='bed'?7.5:undefined,fade:n=='bed'?.6:0},t0+off))});
  return{name,gain:bus.gain,done:Promise.all(kids.map(k=>k.done)),stop(f=.15){kids.forEach(k=>k.stop(f));setTimeout(()=>{try{bus.disconnect();lim&&lim.disconnect()}catch(e){}},f*1000+150)}};
 }catch(e){return noop}}

/* a short synthesized brass fanfare that rides on top of the real crowd for the big reveals */
const hz=n=>{const m=/^([A-G])(#?)(\d)$/.exec(n);const k={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]?1:0);return 440*Math.pow(2,(12*(+m[3]+1)+k-69)/12)};
function fanfare(c,o,t,notes,size){const step=.11;notes.forEach((n,i)=>{const s=t+i*step,last=i==notes.length-1,len=last?.9+size*.5:.1,f0=hz(n);
 const g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=1.2;lp.frequency.setValueAtTime(f0*1.5,s);lp.frequency.linearRampToValueAtTime(f0*6,s+.05);lp.frequency.exponentialRampToValueAtTime(f0*3,s+len);
 g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.08*size+.04,s+.02);g.gain.setValueAtTime(.07*size+.03,s+len);g.gain.exponentialRampToValueAtTime(.0005,s+len+.35);
 [-9,0,8].forEach(d=>{const x=c.createOscillator();x.type='sawtooth';x.frequency.value=f0;x.detune.value=d;x.connect(lp);x.start(s);x.stop(s+len+.4)});
 if(last){const x=c.createOscillator();x.type='sawtooth';x.frequency.value=f0/2;x.connect(lp);x.start(s);x.stop(s+len+.4)}
 lp.connect(g).connect(o)})}

sfx.names=Object.keys(FILES).concat(Object.keys(COMBO));
sfx.files=Object.keys(FILES);
sfx.has=n=>n in FILES||n in COMBO;
sfx.preload=preload;
sfx.loaded=n=>!!BUF[n];
/* false once a file (or any file of a combo) has failed to load, so a caller can fall back to synthesis */
sfx.ok=n=>{if(n in FILES)return !FAIL[n];const p=COMBO[n];return !!p&&p.every(x=>typeof x=='function'||!FAIL[x[0]])};
H.sfx=sfx;
})();
