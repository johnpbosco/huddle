/* broadcast.js: the broadcast package and the announcer.
   Three intro themes, the kickoff splash, stingers on Broadcast Booth calls, a sound board
   for backyard games, and an excited announcer voice. Reaches the app only through window.HUD.
   The music is Web Audio synthesis and every melody here is original. The crowd, horns, whistles,
   hits and booms are real recordings played through HUD.sfx (sounds.js); without sounds.js every
   one of them falls back to its synthesized version. */
(()=>{
'use strict';
if(!window.HUD)return;
const H=window.HUD;
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=s=>{const m=/^([A-G])([#b]?)(-?\d)$/.exec(s);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]=='#'?1:m[2]=='b'?-1:0)};
const f=s=>typeof s=='number'?s:440*Math.pow(2,(midi(s)-69)/12);
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- settings (never cache HUD.store: sync can replace the state) ---------- */
function cfg(){const s=H.store('broadcast');if(!THEMES[s.theme])s.theme='prime';if(s.splash==null)s.splash=true;if(s.stingers==null)s.stingers=true;
 if(!s.games||typeof s.games!='object')s.games={};return s}

/* ---------- audio core: master bus, compressor, generated reverb ---------- */
let A=null;
function core(){let c=null;try{c=H.audio()}catch(e){}if(!c)return null;if(A&&A.ctx===c)return A;
 const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=10;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.25;
 const master=c.createGain();master.gain.value=.85;master.connect(comp).connect(c.destination);
 const verb=c.createConvolver();verb.buffer=impulse(c,2.6,2.6);const vg=c.createGain();vg.gain.value=.55;verb.connect(vg).connect(master);
 const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 A={ctx:c,master,verb,noise:nb};return A}
function impulse(c,sec,decay){const len=c.sampleRate*sec|0,b=c.createBuffer(2,len,c.sampleRate);
 for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<len;i++){const p=i/len;lp+=(Math.random()*2-1-lp)*(.12+.75*(1-p));d[i]=lp*Math.pow(1-p,decay)*(i<c.sampleRate*.012?.3:1)}}return b}
function bus(vol=1,wet=.3){const a=core();if(!a)return null;const g=a.ctx.createGain();g.gain.value=vol;g.connect(a.master);const s=a.ctx.createGain();s.gain.value=wet;g.connect(s).connect(a.verb);return g}
const now=()=>A.ctx.currentTime;
function osc(type,fr,t,end){const o=A.ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(fr,t);o.start(t);o.stop(end);return o}
function amp(v){const g=A.ctx.createGain();g.gain.value=v;return g}
function noise(t,end){const s=A.ctx.createBufferSource();s.buffer=A.noise;s.loop=true;s.start(t,Math.random()*1.5);s.stop(end);return s}
function filt(type,fr,q=.7){const b=A.ctx.createBiquadFilter();b.type=type;b.frequency.value=fr;b.Q.value=q;return b}
function shaper(k){const w=A.ctx.createWaveShaper(),n=1024,cv=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;cv[i]=(1+k)*x/(1+k*Math.abs(x))}w.curve=cv;return w}
/* a decaying hit: attack a, then an exponential fall to silence at t+len */
function hitEnv(g,t,peak,len,a=.004){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0005,t+len)}

/* ---------- instruments ---------- */
/* Brass: detuned saws with a lip scoop, a filter that blats open, delayed vibrato.
   o.v voices (1-3), o.dark (lower = darker), o.swell (a crescendo instead of an attack). */
function brass(out,t,fq,dur,vel=1,o={}){fq=f(fq);const v=o.v||3,end=t+dur+.3,g=amp(0),lp=filt('lowpass',fq,1.1),bright=o.dark==null?1:o.dark,pk=.075*vel;
 const top=Math.min(fq*7*bright,9500)*(.55+.45*vel);
 if(o.swell){lp.frequency.setValueAtTime(fq*1.2,t);lp.frequency.linearRampToValueAtTime(top,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(pk,t+dur)}
 else{lp.frequency.setValueAtTime(fq*1.3,t);lp.frequency.linearRampToValueAtTime(top,t+.06);lp.frequency.exponentialRampToValueAtTime(Math.max(top*.55,fq*2),t+.4);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk*1.25,t+.035);g.gain.linearRampToValueAtTime(pk,t+.22);g.gain.setValueAtTime(pk,t+dur)}
 g.gain.exponentialRampToValueAtTime(.0005,end);
 const vib=osc('sine',5.3,t,end),vg=amp(0);vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+Math.min(dur*.5,.35));vg.gain.linearRampToValueAtTime(fq*.007,t+Math.min(dur,.9)+.01);vib.connect(vg);
 [-8,7,0].slice(0,v).forEach(c=>{const x=osc('sawtooth',fq,t,end);x.detune.setValueAtTime(c-40,t);x.detune.linearRampToValueAtTime(c,t+.07);vg.connect(x.frequency);x.connect(lp)});
 const sq=osc('square',fq/2,t,end),sg=amp(.22);sq.connect(sg).connect(lp);
 lp.connect(g).connect(out)}
function chord(out,t,notes,dur,vel,o){notes.forEach(n=>brass(out,t,n,dur,vel,o))}
/* Synth brass: fat saws through a resonant filter sweep, a big stadium stab. */
function sbrass(out,t,fq,dur,vel=1){fq=f(fq);const end=t+dur+.18,g=amp(0),lp=filt('lowpass',300,5);
 lp.frequency.setValueAtTime(260,t);lp.frequency.exponentialRampToValueAtTime(Math.min(fq*9,10000),t+.05);lp.frequency.exponentialRampToValueAtTime(Math.min(fq*3,5000),t+.3);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06*vel,t+.01);g.gain.setValueAtTime(.05*vel,t+dur);g.gain.exponentialRampToValueAtTime(.0005,end);
 [-12,12].forEach(c=>{const x=osc('sawtooth',fq,t,end);x.detune.value=c;x.connect(lp)});const s=osc('sawtooth',fq/2,t,end),sg=amp(.5);s.connect(sg).connect(lp);lp.connect(g).connect(out)}
function schord(out,t,notes,dur,vel){notes.forEach(n=>sbrass(out,t,n,dur,vel))}
function timpani(out,t,fq,vel=1,len=1.6){fq=f(fq);const g=amp(0);hitEnv(g,t,.42*vel,len,.005);
 const o=osc('sine',fq*1.22,t,t+len+.05);o.frequency.exponentialRampToValueAtTime(fq,t+.07);o.connect(g);
 const o2=osc('sine',fq*1.5,t,t+len),g2=amp(0);hitEnv(g2,t,.14*vel,len*.55);o2.connect(g2).connect(out);
 const o3=osc('triangle',fq*1.99,t,t+.5),g3=amp(0);hitEnv(g3,t,.06*vel,.35);o3.connect(g3).connect(out);
 const n=noise(t,t+.2),nf=filt('lowpass',1200),ng=amp(0);hitEnv(ng,t,.3*vel,.12,.002);n.connect(nf).connect(ng).connect(out);g.connect(out)}
function timpRoll(out,t,fq,dur,v0,v1){for(let x=0,i=0;x<dur;x+=.055,i++)timpani(out,t+x,f(fq)*(i%2?1.004:1),v0+(v1-v0)*(x/dur),.5)}
function cymbal(out,t,len=2,vel=1){const end=t+len,g=amp(0);hitEnv(g,t,.22*vel,len,.002);
 const n=noise(t,end),hp=filt('highpass',5200,.6),pk=filt('peaking',8500,1.2);pk.gain.value=5;n.connect(hp).connect(pk).connect(g);
 const mg=amp(.05),mh=filt('highpass',7000,.8);[205.3,304.4,369.6,522.7,540,800].forEach(r=>{const x=osc('square',r*1.7,t,end);x.connect(mg)});mg.connect(mh).connect(g);g.connect(out)}
function cymSwell(out,t,len,vel=1){const end=t+len,g=amp(0);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2*vel,end-.02);g.gain.linearRampToValueAtTime(0,end);
 const n=noise(t,end),hp=filt('highpass',3000,.6);n.connect(hp).connect(g).connect(out)}
function kick(out,t,vel=1){const g=amp(0);hitEnv(g,t,.9*vel,.45,.003);const o=osc('sine',160,t,t+.5);o.frequency.exponentialRampToValueAtTime(42,t+.13);o.connect(g).connect(out);
 const n=noise(t,t+.03),ng=amp(0),nf=filt('lowpass',3500);hitEnv(ng,t,.2*vel,.02,.001);n.connect(nf).connect(ng).connect(out)}
function boom(out,t,vel=1,len=1.4){const g=amp(0);hitEnv(g,t,.7*vel,len,.004);const o=osc('sine',90,t,t+len);o.frequency.exponentialRampToValueAtTime(34,t+len*.7);o.connect(g).connect(out)}
function snare(out,t,vel=1){const g=amp(0);hitEnv(g,t,.3*vel,.13,.002);const o=osc('triangle',190,t,t+.15);o.frequency.exponentialRampToValueAtTime(150,t+.1);o.connect(g).connect(out);
 const n=noise(t,t+.25),hp=filt('highpass',1400),bp=filt('peaking',4200,1),ng=amp(0);bp.gain.value=6;hitEnv(ng,t,.32*vel,.2,.001);n.connect(hp).connect(bp).connect(ng).connect(out)}
function tom(out,t,fq,vel=1){fq=f(fq);const g=amp(0);hitEnv(g,t,.45*vel,.4,.003);const o=osc('sine',fq*1.5,t,t+.45);o.frequency.exponentialRampToValueAtTime(fq,t+.08);o.connect(g).connect(out);
 const n=noise(t,t+.06),nf=filt('bandpass',fq*4,1),ng=amp(0);hitEnv(ng,t,.12*vel,.05,.001);n.connect(nf).connect(ng).connect(out)}
function hat(out,t,open=false,vel=1){const len=open?.32:.05,g=amp(0);hitEnv(g,t,.12*vel,len,.001);const n=noise(t,t+len+.02),hp=filt('highpass',7500);n.connect(hp).connect(g).connect(out)}
function clap(out,t,vel=1,fc=1150){const g=amp(0),n=noise(t,t+.25),bp=filt('bandpass',fc,1.3);
 g.gain.setValueAtTime(0,t);[0,.011,.022].forEach(d=>{g.gain.setValueAtTime(.5*vel,t+d);g.gain.exponentialRampToValueAtTime(.05*vel,t+d+.009)});g.gain.setValueAtTime(.35*vel,t+.031);g.gain.exponentialRampToValueAtTime(.0005,t+.2);
 n.connect(bp).connect(g).connect(out)}
function crowdClap(out,t,vel=1){for(let i=0;i<9;i++)clap(out,Math.max(t+rnd(-.02,.03),now()),vel*rnd(.25,.45),rnd(850,1600))}
function bell(out,t,fq,dur=1.3,vel=1){fq=f(fq);[[1,1],[2.76,.45],[5.4,.22],[8.93,.1]].forEach(([r,v],i)=>{const g=amp(0);hitEnv(g,t,.09*vel*v,dur/(1+i*.6),.002);osc('sine',fq*r,t,t+dur+.05).connect(g).connect(out)})}
function organ(out,t,fq,dur,vel=1){fq=f(fq);const end=t+dur+.1,g=amp(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11*vel,t+.012);g.gain.setValueAtTime(.11*vel,t+dur);g.gain.linearRampToValueAtTime(0,end);
 const tr=amp(.8),l=osc('sine',6.6,t,end),lg=amp(.2);l.connect(lg).connect(tr.gain);
 [[1,1],[2,.75],[3,.5],[4,.4],[6,.22],[8,.18]].forEach(([r,v])=>{const x=osc('sine',fq*r,t,end),xg=amp(v);x.connect(xg).connect(tr)});
 const sh=shaper(2.5);tr.connect(sh).connect(g).connect(out)}
function bassNote(out,t,fq,dur,vel=1){fq=f(fq);const end=t+dur,g=amp(0),lp=filt('lowpass',900,2);hitEnv(g,t,.2*vel,dur,.004);lp.frequency.setValueAtTime(1400,t);lp.frequency.exponentialRampToValueAtTime(260,t+dur*.8);
 const x=osc('sawtooth',fq,t,end+.02);x.connect(lp);const s=osc('sine',fq,t,end+.02),sg=amp(.8);s.connect(sg).connect(g);lp.connect(g).connect(out)}
function riser(out,t,len,vel=1){const end=t+len,g=amp(0);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3*vel,end-.01);g.gain.linearRampToValueAtTime(0,end+.02);
 const n=noise(t,end+.03),bp=filt('bandpass',400,3);bp.frequency.setValueAtTime(350,t);bp.frequency.exponentialRampToValueAtTime(7000,end);n.connect(bp).connect(g).connect(out);
 const s=osc('sawtooth',f('E3'),t,end+.03),sg=amp(.18),sl=filt('lowpass',800,4);s.frequency.exponentialRampToValueAtTime(f('E5'),end);sl.frequency.setValueAtTime(500,t);sl.frequency.exponentialRampToValueAtTime(5000,end);s.connect(sl).connect(sg).connect(g)}
function whistleBlast(out,t,len,vel=1){const g=amp(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.24*vel,t+.02);g.gain.setValueAtTime(.24*vel,t+len-.04);g.gain.linearRampToValueAtTime(0,t+len);
 const o=osc('sine',2950,t,t+len+.02),l=osc('sine',31,t,t+len+.02),lg=amp(110);l.connect(lg).connect(o.frequency);o.connect(g);
 const n=noise(t,t+len),bp=filt('bandpass',2950,6),ng=amp(.25);n.connect(bp).connect(ng).connect(g);g.connect(out)}
function airhorn(out,t,len,vel=1){const end=t+len,g=amp(0),bp=filt('bandpass',1300,.8),sh=shaper(6);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32*vel,t+.03);g.gain.setValueAtTime(.32*vel,end-.05);g.gain.linearRampToValueAtTime(0,end);
 [370,466,555,277].forEach(fr=>{const x=osc('sawtooth',fr*.94,t,end+.02);x.frequency.exponentialRampToValueAtTime(fr,t+.08);x.connect(sh)});sh.connect(bp).connect(g).connect(out)}

/* The crowd: filtered noise in three bands plus a few voiced "yeah" saws, with a slow surge.
   Returns {g, stop} so the announcer can ride its level. */
function crowdRaw(out,t,o={}){const end=t+(o.max||30),pitch=o.pitch||1,bright=o.bright||1,g=amp(0),sg=amp(.8),srcs=[];
 const l=osc('sine',rnd(.25,.5),t,end),lg=amp(.2);l.connect(lg).connect(sg.gain);srcs.push(l);
 [[420,.9,1],[1050,.8,.75],[2500*bright,1.1,.38*bright]].forEach(([fr,q,v])=>{const s=noise(t,end),b=filt('bandpass',fr*Math.min(pitch,1.2),q),x=amp(v);s.connect(b).connect(x).connect(sg);srcs.push(s)});
 for(let i=0;i<7;i++){const fr=rnd(190,430)*pitch,x=osc('sawtooth',fr,t,end),j=osc('sine',rnd(3,6),t,end),jg=amp(fr*.03),b=filt('bandpass',rnd(650,1300)*Math.min(pitch,1.1),2.5),xg=amp(.035);
  x.frequency.linearRampToValueAtTime(fr*rnd(.97,1.12),t+1.5);j.connect(jg).connect(x.frequency);x.connect(b).connect(xg).connect(sg);srcs.push(x,j)}
 sg.connect(g).connect(out);
 return{g,stop(at){srcs.forEach(s=>{try{s.stop(at)}catch(e){}})}}}
function crowd(out,t,dur,peak,att=.4,rel=1.2,o){const c=crowdRaw(out,t,Object.assign({max:dur+rel+.2},o));c.g.gain.setValueAtTime(.0001,t);c.g.gain.linearRampToValueAtTime(peak,t+att);c.g.gain.setValueAtTime(peak,t+dur);c.g.gain.exponentialRampToValueAtTime(.0005,t+dur+rel);return c}
function boo(out,t,dur=2.6){const g=amp(0);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(1,t+.35);g.gain.setValueAtTime(1,t+dur-.6);g.gain.exponentialRampToValueAtTime(.0005,t+dur+.4);const end=t+dur+.5;
 const f1=filt('bandpass',330,2.2),f2=filt('bandpass',780,4),f2g=amp(.35),mix=amp(1);f1.connect(mix);f2.connect(f2g).connect(mix);
 for(let i=0;i<14;i++){const fr=rnd(105,175),x=osc('sawtooth',fr,t+rnd(0,.15),end),j=osc('sine',rnd(4,7),t,end),jg=amp(fr*.025),xg=amp(.06);x.frequency.linearRampToValueAtTime(fr*.86,t+dur);j.connect(jg).connect(x.frequency);x.connect(xg);xg.connect(f1);xg.connect(f2)}
 const n=noise(t,end),nl=filt('lowpass',600),ng=amp(.35);n.connect(nl).connect(ng).connect(mix);mix.connect(g).connect(out)}
/* a crowd singing one vowel: many slightly detuned voices through two formant filters */
function chorusVowel(out,t,dur,f0,F1,F2,vel=1,glide=1){const end=t+dur+.12,g=amp(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5*vel,t+.04);g.gain.setValueAtTime(.45*vel,t+dur-.03);g.gain.linearRampToValueAtTime(0,end);
 const a=filt('bandpass',F1,5),b=filt('bandpass',F2,8),bg=amp(.55),lp=filt('lowpass',3200);a.connect(lp);b.connect(bg).connect(lp);
 for(let i=0;i<12;i++){const fr=f0*rnd(.96,1.04),x=osc('sawtooth',fr,t+rnd(0,.03),end),xg=amp(.05);x.frequency.linearRampToValueAtTime(fr*glide,t+dur);x.connect(xg);xg.connect(a);xg.connect(b)}
 lp.connect(g).connect(out)}
function hiss(out,t,len,fc,vel=1){const g=amp(0);hitEnv(g,t,.18*vel,len,.01);const n=noise(t,t+len+.02),hp=filt('highpass',fc);n.connect(hp).connect(g).connect(out)}

/* ---------- the three intro themes (original melodies) ---------- */
/* Prime Time: a night-game brass fanfare in B-flat over timpani. */
function primeTime(o,t){const B=.517,T=t+1.25,at=b=>T+b*B;
 timpRoll(o,t,'F2',1.2,.12,.95);cymSwell(o,t+.15,1.1,.8);brass(o,t+.1,'F2',1.1,.6,{v:2,swell:1,dark:.5});brass(o,t+.1,'F3',1.1,.45,{v:2,swell:1,dark:.6});
 const mel=[[0,'Bb4',.5],[.5,'Bb4',.25],[.75,'D5',.25],[1,'F5',1.25],[2.25,'Eb5',.25],[2.5,'D5',.25],[2.75,'C5',.25],[3,'D5',.75],[3.75,'Bb4',.25],[4,'F4',1],
  [5,'G4',.5],[5.5,'Bb4',.25],[5.75,'Eb5',.25],[6,'G5',1],[7,'F5',.5],[7.5,'Eb5',.25],[7.75,'D5',.25],[8,'C5',.5],[8.5,'D5',.25],[8.75,'Eb5',.25],[9,'F5',.75],[9.75,'A4',.25],[10,'Bb5',2.6]];
 mel.forEach(([b,n,l])=>{brass(o,at(b),n,l*B*.92,.95);brass(o,at(b),f(n)/2,l*B*.92,.5,{v:2,dark:.55})});
 const ch=[[0,['Bb2','F3','Bb3','D4'],2],[2,['A2','F3','C4','Eb4'],1],[3,['Bb2','F3','Bb3','D4'],1],[4,['F2','C3','F3','A3'],1],[5,['Eb3','G3','Bb3','Eb4'],2],[7,['D3','F3','Bb3','D4'],1],[8,['C3','F3','A3','Eb4'],1],[9,['F2','C3','F3','A3'],1],[10,['Bb1','F2','Bb2','D3','F3','Bb3','D4'],2.6]];
 ch.forEach(([b,ns,l])=>chord(o,at(b),ns,l*B*.95,.5,{v:2,dark:.5}));
 [[0,'Bb2',1],[2,'F2',.7],[3,'Bb2',.75],[4,'F2',.8],[5,'Eb3',.75],[7,'Bb2',.7],[8,'C3',.8]].forEach(([b,n,v])=>timpani(o,at(b),n,v));
 timpRoll(o,at(9),'F2',B*.95,.3,.9);timpani(o,at(10),'Bb2',1.1,2.2);timpani(o,at(10),'F2',.8,2);
 boom(o,T,.9);cymbal(o,T,2.4,1);cymSwell(o,at(9),B,.6);boom(o,at(10),1);cymbal(o,at(10),3,1.1);
 bell(o,at(10),'Bb6',2,.5);bell(o,at(10)+.05,'F6',2,.4);
 return{len:at(12.6)-t+.6,hit:1.25,end:at(10)-t}}
/* Sunday Kickoff: driving drums, an octave bass and bold synth brass stabs in D minor. */
function sundayKickoff(o,t){const B=.4545,at=b=>t+b*B;
 for(let b=0;b<12;b++){kick(o,at(b),b%4==0?1:.8);if(b%2)snare(o,at(b),.9);hat(o,at(b),false,.8);hat(o,at(b+.5),b%4==3,.6)}
 [11,11.25,11.5,11.75].forEach((b,i)=>tom(o,at(b),['A3','F3','D3','A2'][i],.8));
 [12,12.25,12.5,12.75,13,13.25].forEach((b,i)=>snare(o,at(b),.45+i*.1));[13.5,13.75].forEach((b,i)=>tom(o,at(b),['F3','C3'][i],1));
 cymbal(o,at(0),2,1);boom(o,at(0),.7);
 const roots=['D2','Bb1','C2'];for(let b=0;b<12;b+=.5){const r=f(roots[b/4|0]);bassNote(o,at(b),b%1?r*2:r,B*.45,b%1?.75:1)}
 for(let b=12;b<14;b+=.5)bassNote(o,at(b),b%1?f('A2'):f('A1'),B*.45,.9);
 const rh=[[0,.5],[.75,.25],[1.5,.5],[2.5,.25],[3,1]],tops=[['A4','A4','C5','D5','F5'],['F5','E5','D5','C5','D5'],['E5','E5','G5','A5','G5']],chs=[['D4','F4','A4'],['D4','F4','Bb4'],['E4','G4','C5']];
 for(let bar=0;bar<3;bar++)rh.forEach(([b,l],i)=>{const s=at(bar*4+b);schord(o,s,chs[bar],l*B*.8,.9);brass(o,s,tops[bar][i],l*B*.8,.85)});
 [[12,.5,'A5'],[12.75,.25,'G5'],[13.5,.5,'E5']].forEach(([b,l,n])=>{schord(o,at(b),['E4','A4','C#5'],l*B*.8,.9);brass(o,at(b),n,l*B*.8,.85)});
 const F=at(14);kick(o,F,1);boom(o,F,1);cymbal(o,F,2.6,1.1);timpani(o,F,'D3',1,2);timpani(o,F,'A2',.8,2);
 schord(o,F,['D3','A3','D4','F#4','A4'],1.5,1);chord(o,F,['D5','F#5','A5'],1.5,.9);brass(o,F,'D3',1.5,.6,{v:2,dark:.5});
 return{len:14*B+2.6,hit:0,end:14*B}}
/* Highlight Show: a punchy studio sting in E major. */
function highlightShow(o,t){riser(o,t,1);cymSwell(o,t+.1,.9,.8);const H1=t+1;
 kick(o,H1,1);snare(o,H1,1);cymbal(o,H1,2,1);boom(o,H1,1,1);schord(o,H1,['E3','B3','E4','G#4','B4'],.3,1);brass(o,H1,'E5',.3,.9);
 schord(o,H1+.375,['E3','B3','E4','G#4','B4'],.15,.8);brass(o,H1+.375,'E5',.15,.8);kick(o,H1+.375,.7);
 schord(o,H1+.75,['F#3','C#4','F#4','A4','C#5'],.2,.85);brass(o,H1+.75,'F#5',.2,.85);snare(o,H1+.75,.8);
 ['E5','G#5','B5','E6','B5','G#5','B5','E6'].forEach((n,i)=>bell(o,H1+1+i*.125,n,.5,.8));
 [1,1.5].forEach(d=>kick(o,H1+d,.9));clap(o,H1+1.5,.7);hat(o,H1+1.25,false,.7);hat(o,H1+1.75,true,.6);
 [[2,['A3','E4','A4','C#5'],.18],[2.25,['A3','E4','A4','C#5'],.18],[2.5,['B3','F#4','B4','D#5'],.4]].forEach(([d,ns,l])=>{schord(o,H1+d,ns,l,.95);brass(o,H1+d,ns[3],l,.85);kick(o,H1+d,.8)});
 snare(o,H1+2.75,.6);snare(o,H1+2.82,.8);snare(o,H1+2.9,1);
 const F=H1+3;kick(o,F,1);boom(o,F,1.1,1.6);cymbal(o,F,2.4,1.1);timpani(o,F,'E2',1,2);schord(o,F,['E3','B3','E4','G#4','B4','E5'],1.2,1);chord(o,F,['E4','G#4','B4'],1.2,.8,{v:2});
 bell(o,F,'E6',1.8,.9);bell(o,F+.06,'B6',1.8,.7);
 return{len:4+2.2,hit:1,end:4}}
const THEMES={prime:{name:'Prime Time',banner:'TONIGHT',fn:primeTime},kickoff:{name:'Sunday Kickoff',banner:'THIS AFTERNOON',fn:sundayKickoff},highlight:{name:'Highlight Show',banner:'GAME DAY',fn:highlightShow}};

/* ---------- the real recordings (sounds.js) ---------- */
const REAL=()=>typeof H.sfx=='function';
function rs(name,o,t,opts){if(!REAL()||(H.sfx.ok&&!H.sfx.ok(name)))return null;try{return H.sfx(name,Object.assign({dest:o,when:t},opts||{}))}catch(e){return null}}
function warm(){if(REAL()&&H.sfx.preload)try{H.sfx.preload()}catch(e){}}

let cur=null;
function stopTheme(fade=.4){if(!cur||!A)return;if(cur.bed)cur.bed.stop(fade);const b=cur.b,t=now();try{b.gain.cancelScheduledValues(t);b.gain.setValueAtTime(b.gain.value,t);b.gain.linearRampToValueAtTime(0,t+fade);setTimeout(()=>{try{b.disconnect()}catch(e){}},fade*1000+100)}catch(e){}cur=null}
/* every theme plays over a real stadium crowd: the bed loop under it, a cheer on the hit, a roar on the last chord */
function playTheme(k){if(!THEMES[k])k='prime';stopTheme(.15);const b=bus(.8,.35);if(!b)return null;const t=now()+.06,info=THEMES[k].fn(b,t);cur={b,k,end:t+info.len};
 if(REAL()){const cb=bus(1,.12),bed=rs('bed',cb,t,{loop:true,fade:1,volume:.9}),hs=[bed,rs('cheer',cb,t+info.hit,{volume:.55}),rs('roar',cb,t+info.end-.05,{volume:.7})];
  cur.bed={stop:f=>hs.forEach(h=>h&&h.stop(f))};setTimeout(()=>{if(bed)bed.stop(1.6)},Math.max(0,info.len-1.4)*1000)}
 setTimeout(()=>{if(cur&&cur.b===b)cur=null},info.len*1000+200);return info}

/* ---------- stingers on Broadcast Booth calls ---------- */
function play(fn){const b=bus(.85,.3);if(!b)return;fn(b,now()+.03)}
/* Each stinger keeps its original synthesized music and puts the real stadium on top of it.
   rs() returns null without sounds.js, and then the synthesized crowd, whistle and hits play instead. */
const STING={
 /* The celebration is on screen: a TD is the boom, the roar and the air horn (the 'touchdown' combo
    plays once even if the celebration asks for it too), with the timpani and brass under it. */
 tdUnder:(o,t)=>{if(!rs('touchdown',o,t))boom(o,t,.6);timpani(o,t,'C3',.7,.8);timpani(o,t+.6,'G2',.7,.8);timpani(o,t+.75,'C3',1,1.6);cymbal(o,t+.75,2,.8);chord(o,t+.72,['C3','G3','C4','E4'],.9,.55,{v:2,dark:.5})},
 /* No celebration (a quiet TD), so the stinger carries the moment on its own. */
 tdFull:(o,t)=>{['C5','C5','C5'].forEach((n,i)=>{brass(o,t+i*.12,n,.09,.9);timpani(o,t+i*.12,'G2',.5+i*.15,.5)});
  const T=t+.36;brass(o,T,'G5',1,1);chord(o,T,['C4','E4','G4'],1,.7);brass(o,T,'C3',1,.6,{v:2,dark:.5});timpani(o,T,'C3',1,1.6);cymbal(o,T,2,1);
  if(!rs('touchdown',o,T-.05)){boom(o,T,.9);crowd(o,t,1.2,.25,.3,1.2)}},
 xp:(o,t)=>{bell(o,t,'E6',1,1.6);bell(o,t+.12,'A6',1.1,1.4);rs('cheer',o,t+.05,{volume:.45})},
 two:(o,t)=>{brass(o,t,'G4',.1,.8);brass(o,t+.12,'C5',.6,.9);chord(o,t+.12,['E4','G4'],.6,.6);timpani(o,t+.12,'C3',.9,1);cymbal(o,t+.12,1.2,.6);
  if(!rs('cheer',o,t,{volume:.85}))crowd(o,t,.8,.2,.25,1);else rs('airhorn',o,t+.4,{volume:.45})},
 fg:(o,t)=>{const r=rs('fieldgoal',o,t),d=r?.22:0;brass(o,t+d,'D5',.13,.85);brass(o,t+d+.16,'G5',.13,.9);brass(o,t+d+.32,'B5',.75,1);chord(o,t+d+.32,['G3','D4','G4'],.75,.6);timpani(o,t+d+.32,'G2',1,1.2);bell(o,t+d+.32,'G6',1.2,.6);cymbal(o,t+d+.32,1.4,.6);
  if(!r)crowd(o,t+.2,.9,.22,.3,1)},
 saf:(o,t)=>{timpani(o,t,'G2',.9,.6);timpani(o,t+.18,'G2',1,.6);chord(o,t,['G3','Bb3','D4'],.2,.7);chord(o,t+.3,['G3','B3','D4','G4'],.8,.85);brass(o,t+.3,'D5',.8,.9);cymbal(o,t+.3,1.5,.8);
  if(rs('tackle',o,t)){rs('boom',o,t+.3,{volume:.6});rs('roar',o,t+.15,{volume:.75,dur:2.6,})}else{boom(o,t+.3,.7);crowd(o,t+.1,1,.24,.3,1)}},
 turnover:(o,t)=>{for(let i=0;i<10;i++)snare(o,t+i*.045,.3+i*.06);const T=t+.48;kick(o,T,1);cymbal(o,T,1.6,1);chord(o,T,['Bb3','D4','F4','Bb4'],.2,.9);chord(o,T+.25,['C4','E4','G4','C5'],.8,1);brass(o,T+.25,'C3',.8,.6,{v:2,dark:.5});
  if(!rs('turnover',o,t+.3))crowd(o,t+.3,.9,.28,.25,1.1)},
 pen:(o,t)=>{if(rs('whistle',o,t,{dur:.2}))rs('whistle',o,t+.3,{dur:.62});else{whistleBlast(o,t,.16);whistleBlast(o,t+.24,.4)}
  brass(o,t+.75,'Eb3',.22,.6,{v:2,dark:.25});brass(o,t+1.02,'D3',.45,.55,{v:2,dark:.2})},
 sack:(o,t)=>{kick(o,t,1);tom(o,t,'A1',1);chord(o,t+.05,['C3','F#3'],.35,.6,{v:2,dark:.4});
  if(rs('sack',o,t)){rs('boom',o,t,{volume:.55})}else{boom(o,t,1,1);const g=amp(0),n=noise(t,t+.4),lp=filt('lowpass',380);hitEnv(g,t,.6,.35,.002);n.connect(lp).connect(g).connect(o);chorusVowel(o,t+.25,.7,170,320,800,.5,.85)}},
 big:(o,t)=>{riser(o,t,.45,.8);const T=t+.45;kick(o,T,1);cymbal(o,T,1.5,.9);schord(o,T,['D4','F#4','A4','D5'],.5,.9);brass(o,T,'A5',.5,.85);
  if(!rs('bigplay',o,T-.1))crowd(o,t+.2,1,.25,.3,1.1)}
};
const EVSTING={rtd:'td',ptd:'td',dtd:'td',xp:'xp',two:'two',fg:'fg',saf:'saf',safety:'saf',int:'turnover',fum:'turnover',pen:'pen',sack:'sack',big:'big'};
function stinger(ev,quiet){let k=EVSTING[ev];if(!k)return;if(k=='td')k=quiet?'tdFull':'tdUnder';play(STING[k])}

/* ---------- sound board sounds ---------- */
/* Every pad plays the real recording; the synthesized version is the fallback without sounds.js. */
const BOARD={
 roar:(o,t)=>{if(!rs('roar',o,t))crowd(o,t,3,.38,.5,1.6,{bright:1.2})},
 /* the chant is synthesized; the claps (B=.42, the same beat as the 'defense' combo) and the crowd are real */
 defense:(o,t)=>{const B=.42,real=rs('defense',o,t);if(!real)crowd(o,t,6.6,.12,.6,1);for(let r=0;r<4;r++){const s=t+r*4*B;
  hiss(o,s,.03,300,.6);chorusVowel(o,s,B*.8,240,300,2300,1);hiss(o,s+B-.06,.07,2400,.8);chorusVowel(o,s+B,B*.75,190,560,1750,1,.95);hiss(o,s+B*1.7,.14,4800,.9);
  if(!real){crowdClap(o,s+2*B,1);crowdClap(o,s+3*B,1)}kick(o,s+2*B,.35);kick(o,s+3*B,.35)}},
 whistle:(o,t)=>{if(rs('whistle',o,t,{dur:.2}))rs('whistle',o,t+.3,{dur:.7});else{whistleBlast(o,t,.18);whistleBlast(o,t+.28,.55)}},
 first:(o,t)=>{bell(o,t,'C6',1.2,1.5);bell(o,t+.14,'G6',1.2,1.4);bell(o,t+.28,'C7',1.6,1.3);cymSwell(o,t,.3,.3);if(!rs('cheer',o,t+.2))crowd(o,t+.2,1,.18,.3,1)},
 horn:(o,t)=>{if(!rs('airhorn',o,t)){airhorn(o,t,.22);airhorn(o,t+.32,.22);airhorn(o,t+.64,1)}},
 td:(o,t)=>{if(!rs('touchdown',o,t,{force:true})){boom(o,t,1);crowd(o,t,3,.38,.4,1.6,{bright:1.2});airhorn(o,t+.3,1)}},
 drums:(o,t)=>{if(rs('drumline',o,t)){rs('drumroll',o,t+3.55);return}const S=.107,pat='x.x.xxx.x.x.xxxx'+'x..xx..xx.xxrrrr'+'x.x.xxx.x.x.xxxx'+'rrrrrrrrxxxxXX.X';
  for(let i=0;i<pat.length;i++){const c=pat[i],s=t+i*S;if(c=='x')snare(o,s,i%4==0?1:.6);if(c=='X')snare(o,s,1.1);if(c=='r'){snare(o,s,.5);snare(o,s+S/2,.45)}
   if(i%8==0)kick(o,s,.9);if(i%16==6||i%16==14)tom(o,s,i%32<16?'D3':'A2',.8);if(i>=56&&i%2==0)tom(o,s,['E3','C3','A2','F2'][(i/2)%4],.9)}
  cymbal(o,t+pat.length*S,1.6,1);kick(o,t+pat.length*S,1)},
 /* the traditional bugle "charge" call (public domain): the U.S. Air Force band recording, then the real crowd;
    without sounds.js, a synthesized ballpark organ */
 charge:(o,t)=>{if(rs('charge',o,t)){rs('roar',o,t+5.3,{volume:.8});return}const T=.17;[['G4',0,.15],['C5',T,.15],['E5',2*T,.15],['G5',3*T,.3],['E5',5*T,.15],['G5',6*T,.9]].forEach(([n,d,l])=>{organ(o,t+d,n,l);organ(o,t+d,f(n)/2,l,.6)});
  const C=t+6*T+1;chorusVowel(o,C,.55,210,760,1250,1.1,.92);hiss(o,C-.04,.06,2500,.7);crowd(o,C+.1,1.6,.32,.25,1.4)},
 boo:(o,t)=>{if(!rs('boo',o,t))boo(o,t,2.6)}
};
function board(k){const b=bus(.9,.28);if(!b)return;BOARD[k](b,now()+.03)}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.bc-splash{position:fixed;inset:0;z-index:58;overflow:hidden;background:#05070b;color:#fff;cursor:pointer;font-family:var(--cond);-webkit-user-select:none;user-select:none;transition:opacity .45s}
.bc-splash.bc-out{opacity:0;pointer-events:none}
.bc-side{position:absolute;inset:0;display:flex;align-items:center}
.bc-a{background:radial-gradient(circle at 25% 45%,color-mix(in srgb,var(--ta) 88%,#fff),var(--ta) 45%,color-mix(in srgb,var(--ta) 40%,#000));clip-path:polygon(0 0,57% 0,43% 100%,0 100%);animation:bc-inl .5s cubic-bezier(.2,.9,.2,1) both}
.bc-b{background:radial-gradient(circle at 75% 45%,color-mix(in srgb,var(--tb) 88%,#fff),var(--tb) 45%,color-mix(in srgb,var(--tb) 40%,#000));clip-path:polygon(57% 0,100% 0,100% 100%,43% 100%);justify-content:flex-end;animation:bc-inr .5s cubic-bezier(.2,.9,.2,1) both}
.bc-seam{position:absolute;inset:0;background:#fff;clip-path:polygon(56.4% 0,57.6% 0,43.6% 100%,42.4% 100%);animation:bc-fade .3s .45s both;pointer-events:none}
.bc-team{width:43%;display:grid;justify-items:center;text-align:center;gap:2px;padding:0 2%}
.bc-logo{width:min(30vw,300px);height:min(30vw,300px);object-fit:contain;filter:drop-shadow(0 14px 26px #000a);animation:bc-slam .55s cubic-bezier(.3,1.4,.5,1) both}
.bc-a .bc-logo{animation-delay:.45s}.bc-b .bc-logo{animation-delay:.75s}
.bc-ab{display:grid;place-items:center;font-size:min(14vw,130px);font-weight:800}
.bc-city{font-weight:700;font-size:clamp(15px,2.4vw,28px);letter-spacing:3px;text-transform:uppercase;opacity:.9;margin-top:8px}
.bc-name{font-weight:800;font-size:clamp(30px,6.6vw,84px);line-height:.92;text-transform:uppercase;letter-spacing:.5px;text-shadow:0 4px 0 #0007,0 0 30px #0006;overflow-wrap:anywhere}
.bc-tag{font:700 clamp(12px,1.6vw,16px) Inter,system-ui,sans-serif;letter-spacing:2px;text-transform:uppercase;opacity:.75;margin-top:6px}
.bc-banner{position:absolute;left:0;right:0;top:calc(7% + env(safe-area-inset-top));display:grid;justify-items:center;gap:10px;pointer-events:none}
.bc-banner span{background:var(--acc);color:var(--acct);font-weight:800;font-size:clamp(28px,6vw,68px);line-height:1;letter-spacing:4px;padding:10px 30px 8px;transform:skewX(-12deg);box-shadow:0 14px 34px #000a;animation:bc-drop .5s cubic-bezier(.3,1.5,.5,1) both}
.bc-banner small{font:700 clamp(13px,1.7vw,18px) Inter,system-ui,sans-serif;letter-spacing:2px;text-transform:uppercase;background:#000b;padding:6px 14px;border-radius:99px;animation:bc-fade .4s both}
.bc-vs{--d:clamp(68px,11vw,124px);position:absolute;left:50%;top:50%;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;background:#0b0f16;border:4px solid #fff;display:grid;place-items:center;font-weight:800;font-size:clamp(28px,4.6vw,54px);box-shadow:0 10px 30px #000b;animation:bc-pop .45s 1.1s cubic-bezier(.3,1.6,.5,1) both}
.bc-sweep{position:absolute;top:-20%;bottom:-20%;left:-40%;width:30%;background:linear-gradient(90deg,transparent,#ffffff40,transparent);transform:skewX(-20deg);animation:bc-sweep 1.1s 1.25s ease-out both;pointer-events:none}
.bc-foot{position:absolute;left:0;right:0;bottom:calc(20px + env(safe-area-inset-bottom));display:grid;justify-items:center;gap:10px;padding:0 16px;animation:bc-fade .4s 1.4s both}
.bc-chips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.bc-chips .bc-l{font:700 14px Inter,system-ui,sans-serif;opacity:.85}
.bc-chips button{background:#000b;border:1px solid #ffffff55;color:#fff;border-radius:99px;min-height:44px;font:700 15px Inter,system-ui,sans-serif;padding:0 16px}
.bc-chips button[aria-pressed=true]{background:#fff;color:#111;border-color:#fff}
.bc-skip{font:600 14px Inter,system-ui,sans-serif;background:#000b;color:#fffd;padding:5px 12px;border-radius:99px}
.bc-bar{position:absolute;left:0;right:0;bottom:0;height:5px;background:#ffffff22}.bc-bar i{display:block;height:100%;width:100%;background:var(--acc);transform-origin:left;animation:bc-bar linear both}
.bc-splash.bc-shake{animation:bc-shake .32s}
@keyframes bc-inl{from{transform:translateX(-100%)}}@keyframes bc-inr{from{transform:translateX(100%)}}
@keyframes bc-slam{0%{transform:scale(3.2) rotate(-10deg);opacity:0}55%{transform:scale(.9) rotate(1deg);opacity:1}78%{transform:scale(1.06)}100%{transform:scale(1)}}
@keyframes bc-drop{from{transform:translateY(-500%) skewX(-12deg)}}
@keyframes bc-pop{0%{transform:scale(0)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
@keyframes bc-fade{from{opacity:0}}
@keyframes bc-sweep{from{left:-40%}to{left:120%}}
@keyframes bc-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes bc-shake{0%,100%{transform:none}20%{transform:translate(-8px,4px)}40%{transform:translate(7px,-5px)}60%{transform:translate(-5px,3px)}80%{transform:translate(3px,-2px)}}
@media(max-width:600px){.bc-logo{width:34vw;height:34vw}.bc-team{width:46%}}
@media (prefers-reduced-motion:reduce){.bc-splash,.bc-splash *{animation:none!important}.bc-sweep{display:none}}
.bc-fab{position:fixed;right:calc(20px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));z-index:30;min-height:60px;padding:0 22px 0 16px;border-radius:99px;background:var(--acc);color:var(--acct);border:0;font:800 22px/1 var(--cond);letter-spacing:.5px;display:flex;align-items:center;gap:8px;box-shadow:0 14px 30px -8px #000d,0 0 0 4px color-mix(in srgb,var(--acc) 25%,transparent)}
.bc-fab[hidden]{display:none}
.bc-fab svg,.bc-pad svg,.bc-ico{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.bc-fab svg{width:28px;height:28px}
.bc-ico{width:20px;height:20px;vertical-align:-4px}
@media(max-width:760px){.bc-fab{bottom:calc(84px + env(safe-area-inset-bottom));right:14px;min-height:56px}}
.bc-pads{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-top:12px}
.bc-pad{position:relative;overflow:hidden;min-height:100px;height:auto;display:grid;place-items:center;align-content:center;gap:8px;padding:12px 8px;background:var(--card2);border:1px solid var(--line);border-radius:18px;font:800 22px/1 var(--cond);letter-spacing:.5px;text-transform:uppercase}
.bc-pad svg{width:34px;height:34px;color:var(--acc)}
.bc-pad.bc-th{background:color-mix(in srgb,var(--p) 60%,var(--card2));color:#fff}
.bc-pad.bc-th svg{color:#fff}
.bc-pad.bc-on::after{content:"";position:absolute;inset:0;background:var(--acc);animation:bc-flash .6s forwards}
@keyframes bc-flash{from{opacity:.45}to{opacity:0}}
.bc-h3{font-size:18px;margin:20px 0 0}
.bc-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.bc-tog{display:flex;justify-content:space-between;align-items:center;gap:12px;background:var(--card2);border-radius:14px;padding:8px 8px 8px 14px;margin-top:8px;font-weight:600}
.bc-tog button{min-width:72px}
.bc-tog button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:transparent}
.bc-vl{display:grid;gap:6px;margin-top:10px;max-height:44dvh;overflow:auto}
.bc-v{display:flex;align-items:center;gap:10px;background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:6px 6px 6px 12px;min-height:56px}
.bc-v[aria-checked=true]{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,var(--card2))}
.bc-v .bc-pick{flex:1;text-align:left;background:none;border:0;padding:0;display:grid;gap:2px;min-height:44px;align-content:center}
.bc-v small{color:var(--mut);font-weight:500;font-size:12px}
.bc-best{display:inline-block;background:var(--acc);color:var(--acct);border-radius:6px;font-size:11px;font-weight:800;padding:1px 6px;margin-left:6px;vertical-align:2px}
.bc-help{background:#ffcf4d12;border:1px solid #ffcf4d40;color:#ffe08a;border-radius:12px;padding:10px 12px;font-size:14px;margin-top:12px}
`;document.head.appendChild(css);

/* ---------- matchup splash ---------- */
const lumOf=h=>{const c=(h||'#000').replace('#','');const v=[0,2,4].map(i=>{const x=parseInt(c.substr(i,2),16)/255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const contrast=(a,b)=>{const x=lumOf(a),y=lumOf(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function nameColor(i){const T=TEAMS[i];return contrast(T[2],T[3])>=2.6?T[3]:txt(T[2])}
let SP=null;
function closeSplash(skip){if(!SP)return;const s=SP;SP=null;clearTimeout(s.timer);s.el.classList.add('bc-out');setTimeout(()=>s.el.remove(),500);if(skip)stopTheme(.6);document.removeEventListener('keydown',s.key)}
function splash(g,themeKey){if(!g||!TEAMS[g.a]||!TEAMS[g.b])return;if(SP)closeSplash(true);
 const k=THEMES[themeKey]?themeKey:(cfg().games[g.id]||cfg().theme),th=THEMES[k];
 const side=(i,cls,tag)=>{const T=TEAMS[i];return `<div class="bc-side ${cls}" style="--t${cls.slice(-1)}:${T[2]}"><div class="bc-team">
  <img class="bc-logo" src="${logoUrl(i,500)}" alt="" onerror="this.outerHTML='<div class=&quot;bc-logo bc-ab&quot; style=&quot;color:${nameColor(i)}&quot;>${esc(T[1][0])}</div>'">
  <div class="bc-city" style="color:${txt(T[2])}">${esc(T[0])}</div><div class="bc-name" style="color:${nameColor(i)}">${esc(T[1])}</div><div class="bc-tag" style="color:${txt(T[2])}">${tag}</div></div></div>`};
 const el=document.createElement('div');el.className='bc-splash';el.setAttribute('role','dialog');el.setAttribute('aria-label',`${tn(g.a)} at ${tn(g.b)}`);
 const sub=[g.kind=='Real'?'Real game':g.kind=='Imagined'?'Made-up game':g.kind,g.wk?'Week '+g.wk:''].filter(Boolean).join(' · ');
 el.innerHTML=side(g.a,'bc-a','Away')+side(g.b,'bc-b','Home')+`<div class="bc-seam"></div><div class="bc-sweep"></div>
  <div class="bc-banner"><span>${th.banner}</span><small>${esc(sub)}</small></div><div class="bc-vs">AT</div>
  <div class="bc-foot"><div class="bc-chips"><span class="bc-l">Music:</span>${Object.entries(THEMES).map(([key,t])=>`<button data-th="${key}" aria-pressed="${key==k}">${t.name}</button>`).join('')}</div>
  <div class="bc-chips"><button data-def aria-pressed="${cfg().theme==k}">${cfg().theme==k?'Every game uses this':'Use for every game'}</button></div><div class="bc-skip">Tap anywhere to skip</div></div><div class="bc-bar"><i></i></div>`;
 document.body.appendChild(el);
 /* playTheme puts the real crowd under the music (and an air horn after the last chord); without sounds.js the synthesized crowd does it */
 const info=playTheme(k);if(A&&info){const b=bus(.9,.25);if(!REAL()||!H.sfx.ok('bed'))crowd(b,now()+.05,Math.max(3.5,info.end-.2),.16,1.8,2);else rs('airhorn',b,now()+.06+info.end+.2,{volume:.5})}
 const hit=info?info.hit:1,close=Math.min(7.6,Math.max(5.6,(info?info.end:5)+.7));
 el.querySelector('.bc-banner span').style.animationDelay=hit+'s';el.querySelector('.bc-banner small').style.animationDelay=(hit+.3)+'s';el.querySelector('.bc-bar i').style.animationDuration=close+'s';
 if(!RM())setTimeout(()=>{if(SP&&SP.el===el)el.classList.add('bc-shake')},hit*1000+80);
 const key=e=>{if(e.key=='Escape'||e.key==' '||e.key=='Enter'){e.preventDefault();closeSplash(true)}};document.addEventListener('keydown',key);
 SP={el,g,timer:setTimeout(()=>closeSplash(false),close*1000),key};
 el.addEventListener('click',e=>{const b=e.target.closest('button');
  if(b&&b.dataset.th){e.stopPropagation();const s=cfg();s.games[g.id]=b.dataset.th;trimGames(s);H.save();splash(g,b.dataset.th);return}
  if(b&&b.hasAttribute('data-def')){e.stopPropagation();const s=cfg();s.theme=k;H.save();b.setAttribute('aria-pressed','true');b.textContent='Every game uses this';return}
  closeSplash(true)})}
function trimGames(s){const ids=new Set((H.state().games||[]).map(x=>x.id));Object.keys(s.games).forEach(id=>{if(!ids.has(id))delete s.games[id]})}

/* ---------- the announcer ---------- */
const TTS=('speechSynthesis' in window)?window.speechSynthesis:null;
const NOVELTY=/albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|kathy|princess|grandma|grandpa|rocko|shelley|\bflo\b|eddy|reed|sandy/i;
function voiceScore(v){let s=0;const n=v.name;if(!/^en/i.test(v.lang))return -999;if(NOVELTY.test(n))s-=200;
 if(/premium/i.test(n))s+=100;if(/enhanced/i.test(n))s+=90;if(/neural|natural/i.test(n))s+=70;
 if(/\b(evan|nathan|ava|zoe|tom|allison|susan|samantha|noelle|joelle|aaron|nicky)\b/i.test(n))s+=40;
 if(/google/i.test(n))s+=30;if(/microsoft (aria|guy|jenny|davis|andrew|brian|emma)/i.test(n))s+=35;
 if(/en[-_]US/i.test(v.lang))s+=10;else if(/en[-_](GB|AU|CA|IE)/i.test(v.lang))s+=5;if(v.default)s+=2;return s}
function voices(){if(!TTS)return[];return TTS.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>voiceScore(b)-voiceScore(a)||a.name.localeCompare(b.name))}
function pickVoice(){const vs=voices(),want=cfg().voice;return(want&&vs.find(v=>v.voiceURI==want||v.name==want))||vs.find(v=>voiceScore(v)>-100)||null}
let bed=null,bedT=0;
/* the crowd under the announcer: the real stadium bed loop when sounds.js has it (c.g is what bedLevel rides) */
function bedStart(){const b=bus(.9,.25);if(!b)return null;const t=now();let c;
 if(REAL()&&H.sfx.ok('bed')){const g=amp(0),k=amp(2.4);g.connect(k).connect(b);const h=rs('bed',g,t,{loop:true});c={g,stop(at){if(h)h.stop(Math.max(.05,at-now()))}}}
 else c=crowdRaw(b,t,{max:40});
c.g.gain.setValueAtTime(.0001,t);c.g.gain.linearRampToValueAtTime(.05,t+.6);return c}
function bedLevel(v,sec){if(!bed||!A)return;const t=now(),g=bed.g.gain;g.cancelScheduledValues(t);g.setValueAtTime(Math.max(g.value,.0001),t);g.linearRampToValueAtTime(v,t+sec)}
function bedOff(){if(!bed||!A)return;const c=bed,t=now(),g=c.g.gain;bed=null;clearTimeout(bedT);g.cancelScheduledValues(t);g.setValueAtTime(Math.max(g.value,.0001),t);g.exponentialRampToValueAtTime(.0005,t+1.8);c.stop(t+2)}
let ctx=null;
function noteCtx(c){ctx=Object.assign({at:performance.now()},c)}
function takeCtx(){const c=ctx;ctx=null;return c&&performance.now()-c.at<400?c:null}
const BIG=/touchdown|picked off|intercept|fumble|safety|sack|it's good|breaks free|all the way|end zone/i;
/* Split a call into short spoken pieces; a piece that ends in "!" or names a big moment is said with more energy. */
function segments(text){let t=String(text).replace(/[’‘]/g,"'").replace(/…/g,'...').replace(/\s+/g,' ').trim();
 t=t.replace(/\b([A-Z]{3,})\b/g,w=>/^[IVXL]+$/.test(w)?w:w[0]+w.slice(1).toLowerCase());
 const parts=t.match(/[^.!?]+(?:\.\.\.|[.!?]+)?/g)||[],out=[];
 parts.forEach(p=>{p=p.trim();if(!p)return;if(p.length>110)p.split(/,\s+/).forEach((q,i,arr)=>out.push(q+(i<arr.length-1?',':'')));else out.push(p)});
 return out.map(s=>({t:s,hype:/!$/.test(s)||BIG.test(s)}))}
/* "He's at the 30... the 20... the 10..." before the touchdown line */
function buildUp(segs,yards){const i=segs.findIndex(s=>/touchdown|end zone/i.test(s.t));if(i<0)return segs;
 const start=yards>=20?Math.min(50,Math.floor((yards-1)/10)*10):yards>0?0:30;if(!start)return segs;
 const marks=[];for(let m=start;m>=10;m-=10)marks.push(m);
 const add=marks.slice(-3).map((m,j)=>({t:(j==0?"He's at the ":'the ')+m+'...',hype:true,step:j+1}));
 return segs.slice(0,i).concat(add,segs.slice(i))}
function announce(text,c){if(!TTS||!text)return;try{TTS.cancel()}catch(e){}
 let segs=segments(text);if(!segs.length)return;
 const td=c?(['rtd','ptd','dtd'].includes(c.ev)||c.kind=='td'):/touchdown/i.test(text);
 if(td){const m=/(\d{1,3})[- ]?(?:yards?|yd)/i.exec(text);const y=(c&&(c.y||c.yds))||(m?+m[1]:0);segs=buildUp(segs,y)}
 const big=td||BIG.test(text)||!!(c&&['int','fum','saf','safety','sack','big','fg'].includes(c.ev||c.kind));
 const climax=Math.max(0,segs.findIndex(s=>BIG.test(s.t)&&!s.step));
 const v=pickVoice();bedOff();
 if(big&&cfg().stingers){bed=bedStart();clearTimeout(bedT);bedT=setTimeout(bedOff,15000)}
 segs.forEach((s,i)=>{try{const u=new SpeechSynthesisUtterance(s.t);if(v){try{u.voice=v;u.lang=v.lang}catch(e){}}
  u.rate=s.step?1.18:s.hype?1.15:1.1;u.pitch=s.step?1+.08*s.step:s.hype?1.15:1;u.volume=1;
  if(bed){if(s.step)u.onstart=()=>bedLevel(.07+.04*s.step,.4);if(i==climax)u.onstart=()=>bedLevel(.26,.25)}
  if(i==segs.length-1)u.onend=u.onerror=()=>setTimeout(bedOff,400);
  TTS.speak(u)}catch(e){}})}
/* The app speaks before its 'call'/'play' event fires (that event is a microtask), so wait one microtask:
   still inside the tap, which iPad Safari needs for speech, and the call's details have arrived. */
H.announcer=text=>{queueMicrotask(()=>announce(text,takeCtx()))};

/* ---------- HUD hooks ---------- */
H.on('call',d=>{if(!d)return;warm();noteCtx({ev:d.ev,y:d.y});if(cfg().stingers)stinger(d.ev,d.quiet)});
H.on('play',d=>{if(d)noteCtx({kind:d.kind,yds:d.yds})});
H.on('gamestart',g=>{warm();if(cfg().splash)splash(g)});

/* ---------- sound board (Broadcast Booth) ---------- */
const IC={
 roar:'<path d="M3 20c0-3 2-5 4-5s4 2 4 5M13 20c0-3 2-5 4-5s4 2 4 5"/><circle cx="7" cy="10" r="2.5"/><circle cx="17" cy="10" r="2.5"/><path d="M12 3v3M8.5 4l1 2M15.5 4l-1 2"/>',
 defense:'<path d="M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M8 12h8"/>',
 whistle:'<circle cx="9" cy="14" r="5"/><path d="M12 10l9-4v5l-7 2"/><circle cx="9" cy="14" r="1.5"/>',
 first:'<path d="M6 16V9a6 6 0 0 1 12 0v7l2 2H4z"/><path d="M10 21h4"/>',
 horn:'<path d="M3 10v4h4l9 5V5L7 10z"/><path d="M19 9c1 1.5 1 4.5 0 6"/>',
 drums:'<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v7c0 1.7 3.6 3 8 3s8-1.3 8-3V9M3 3l7 5M21 3l-7 5"/>',
 charge:'<rect x="3" y="7" width="18" height="12" rx="1.5"/><path d="M7 7v7M11 7v7M15 7v7M19 7v7M3 3h18"/>',
 boo:'<path d="M7 14V4M7 14l4 6c1 1 3 .5 3-1v-4h5a2 2 0 0 0 2-2.3l-1-6A2 2 0 0 0 18 5H7"/><path d="M3 4h4v10H3z"/>',
 note:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
 td:'<path d="M4 4l16 16M20 4L4 20"/><path d="M7 21h10M7 3h10"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'
};
const PADS=[['roar','Crowd roar'],['defense','DE-FENSE!'],['whistle','Whistle'],['first','First down'],['horn','Air horn'],['drums','Drum line'],['charge','Charge!'],['td','Touchdown!'],['boo','Boo']];
const fab=document.createElement('button');fab.className='bc-fab';fab.setAttribute('aria-label','Open the sound board');
fab.innerHTML=`<svg viewBox="0 0 24 24">${IC.horn}</svg>Sounds`;document.body.appendChild(fab);
const gamesShown=()=>{const v=document.getElementById('v-games');return!!v&&!v.hidden};
fab.hidden=!gamesShown();
H.on('view',v=>{fab.hidden=v!='games';if(v!='games'&&SP)closeSplash(true)});
let sheetOpen=null;
const sheetVisible=()=>{const s=document.getElementById('sheet');return!!s&&!s.hidden};
const flash=b=>{b.classList.remove('bc-on');void b.offsetWidth;b.classList.add('bc-on')};
function openBoard(){sheetOpen='board';
 H.sheet(`<h2>Sound Board</h2><p class="mut">Tap a button to play it. Great for backyard games!</p>
 <div class="bc-pads">${PADS.map(([k,l])=>`<button class="bc-pad" data-snd="${k}"><svg viewBox="0 0 24 24">${IC[k]}</svg>${l}</button>`).join('')}</div>
 <h3 class="bc-h3">Theme songs</h3>
 <div class="bc-pads">${Object.entries(THEMES).map(([k,t])=>`<button class="bc-pad bc-th" data-thm="${k}"><svg viewBox="0 0 24 24">${IC.note}</svg>${t.name}</button>`).join('')}<button class="bc-pad" data-stop><svg viewBox="0 0 24 24">${IC.stop}</svg>Stop</button></div>
 <div class="bc-row"><button class="acc" data-set><svg class="bc-ico" viewBox="0 0 24 24">${IC.mic}</svg> Voice and settings</button></div>`,r=>{
  r.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.snd){flash(b);board(b.dataset.snd)}
   else if(b.dataset.thm){flash(b);playTheme(b.dataset.thm)}
   else if(b.hasAttribute('data-stop')){flash(b);stopTheme(.5);if(TTS)TTS.cancel();bedOff()}
   else if(b.hasAttribute('data-set'))renderSettings()})})}
let inlineAt=null;
function renderSettings(into){if(into)inlineAt=into;else sheetOpen='voice';const s=cfg(),vs=voices(),chosen=pickVoice(),best=vs.find(v=>voiceScore(v)>-100);
 const tog=(k,l)=>`<div class="bc-tog"><span>${l}</span><button data-tog="${k}" aria-pressed="${!!s[k]}">${s[k]?'On':'Off'}</button></div>`;
 const row=(label,sub,isBest,checked,uri)=>`<div class="bc-v" role="radio" aria-checked="${checked}"><button class="bc-pick" data-voice="${esc(uri)}"><b>${esc(label)}${isBest?'<span class="bc-best">BEST</span>':''}</b><small>${esc(sub)}</small></button><button data-test="${esc(uri)}">Test</button></div>`;
 const html=(into?'':`<h2>Voice and Settings</h2><button data-back>‹ Back to sounds</button>`)+`
 <h3 class="bc-h3">Kickoff music</h3><p class="mut" style="font-size:14px;margin:4px 0 0">Plays when a new game starts. A game can pick its own.</p>
 <div class="seg" style="margin-top:8px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%">${Object.entries(THEMES).map(([k,t])=>`<button data-def="${k}" aria-pressed="${s.theme==k}" style="min-height:44px">${t.name}</button>`).join('')}</div>
 ${tog('splash','Show the kickoff screen')}${tog('stingers','Play sounds on big calls')}
 <h3 class="bc-h3">Announcer voice</h3>
 ${TTS?(vs.length?`<div class="bc-vl">${row('Best voice','Picks the best one for you'+(best?': '+best.name:''),false,!s.voice,'')}${vs.map(v=>row(v.name,v.lang+(v.localService?'':' · needs internet'),v===best,!!s.voice&&chosen===v,v.voiceURI||v.name)).join('')}</div>`:'<p class="mut">No voices yet. They may still be loading.</p>'):'<p class="mut">This device has no voices.</p>'}
 <div class="bc-help"><b>Get a better voice on iPad:</b> Settings, Accessibility, Spoken Content, Voices, English. Pick one that says Enhanced or Premium.</div>`;
 const bind=r=>{
  r.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=cfg();
   if(b.hasAttribute('data-back'))return openBoard();
   if(b.dataset.def){s.theme=b.dataset.def;H.save();renderSettings(into);playTheme(s.theme);return}
   if(b.dataset.tog){s[b.dataset.tog]=!s[b.dataset.tog];H.save();renderSettings(into);return}
   if(b.dataset.voice!=null){if(b.dataset.voice)s.voice=b.dataset.voice;else delete s.voice;H.save();renderSettings(into);sample();return}
   if(b.dataset.test!=null){const keep=s.voice;if(b.dataset.test)s.voice=b.dataset.test;else delete s.voice;sample();if(keep)s.voice=keep;else delete s.voice}})};
 if(into){into.innerHTML='';const d=document.createElement('div');into.appendChild(d);d.innerHTML=html;bind(d)}else H.sheet(html,bind)}
function sample(){const team=TEAMS[H.state().team]||TEAMS[28];core();announce(`Here he comes, 35 yards out... TOUCHDOWN, ${team[1]}!`,{ev:'rtd',y:35})}
if(TTS&&TTS.addEventListener)TTS.addEventListener('voiceschanged',()=>{if(sheetOpen=='voice'&&sheetVisible())renderSettings();if(inlineAt&&inlineAt.isConnected)renderSettings(inlineAt)});
fab.onclick=()=>{core();warm();openBoard()};

/* handy for tests and for other feature files */
window.__broadcast={renderSettings,playTheme,stopTheme,stinger,board,splash,announce,voices,segments,buildUp,THEMES};
})();
