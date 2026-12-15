/* music.js: real recorded background music that follows the kickoff music choice.
   One track per kickoff theme (broadcast.js THEMES), looping quietly under every screen. It is a
   single-page app, so the song never restarts on navigation; changing the kickoff music crossfades.

   The chain is <audio> -> MediaElementSource -> track gain -> volume -> duck -> run -> speakers,
   all inside HUD.audio()'s AudioContext, because iPad Safari ignores audio.volume.
     volume  the slider in Settings (stored in HUD.store('music'))
     duck    drops to 25% under the announcer, a stinger, the kickoff splash and celebrations
     run     fades to 0 and pauses for an Arcade round, a hidden page, or music switched off
   Credits: music/ and sounds/CREDITS.md. Every track is CC BY, with the credit shown in Settings. */
(()=>{
'use strict';
if(!window.HUD)return;
const H=window.HUD;
const BASE=(()=>{try{const s=document.currentScript;if(s&&s.src)return new URL('music/',s.src).href}catch(e){}return 'music/'})();

/* lvl evens out the loudness (measured RMS from start to end: prime -10.1, kickoff -9.9, highlight -18.6 dBFS);
   start skips any lead-in (prime has a 3 s riser); end is where the music stops before the decaying tail,
   so the loop does not sit in silence */
const TRACKS={
 prime:{file:'prime.mp3',title:'Sports Action',artist:'Jason Shaw',lvl:.38,start:3.0,end:110.38,
  src:'https://commons.wikimedia.org/wiki/File:Audionautix-com-ccby-sportsaction.mp3',license:'CC BY 3.0',lurl:'https://creativecommons.org/licenses/by/3.0/',
  credit:'"Sports Action" by Jason Shaw. Music by audionautix.com. Licensed under Creative Commons Attribution 3.0.'},
 kickoff:{file:'kickoff.mp3',title:'Volatile Reaction',artist:'Kevin MacLeod',lvl:.37,start:.05,end:160.75,
  src:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400039',license:'CC BY 4.0',lurl:'http://creativecommons.org/licenses/by/4.0/',
  credit:'"Volatile Reaction" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License. http://creativecommons.org/licenses/by/4.0/'},
 highlight:{file:'highlight.mp3',title:'Mistake the Getaway',artist:'Kevin MacLeod',lvl:1,start:.05,end:117.8,
  src:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100699',license:'CC BY 4.0',lurl:'http://creativecommons.org/licenses/by/4.0/',
  credit:'"Mistake the Getaway" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License. http://creativecommons.org/licenses/by/4.0/'}};
const NAMES={prime:'Prime Time',kickoff:'Sunday Kickoff',highlight:'Highlight Show'};
const DUCK=.25,XFADE=2.2;

function cfg(){const m=H.store('music');if(m.on==null)m.on=true;if(!(m.vol>=0&&m.vol<=100))m.vol=35;return m}
function theme(){const b=H.store('broadcast');return TRACKS[b.theme]?b.theme:'prime'}
const volGain=v=>Math.pow(Math.max(0,Math.min(100,v))/100,1.5);

let ac=null,volG=null,duckG=null,runG=null,started=false,cur=null,decks={},wantRun=false,ducked=false;
const until={};            // duck reason -> performance.now() deadline
const nowA=()=>ac?ac.currentTime:0;
function ramp(p,v,sec){if(!ac)return;const t=nowA();try{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(v,t+Math.max(.02,sec))}catch(e){}}

function graph(){
 if(volG)return true;
 try{ac=H.audio()}catch(e){ac=null}
 if(!ac)return false;
 volG=ac.createGain();duckG=ac.createGain();runG=ac.createGain();
 volG.gain.value=volGain(cfg().vol);duckG.gain.value=1;runG.gain.value=0;
 volG.connect(duckG);duckG.connect(runG);runG.connect(ac.destination);return true}

function deck(k){
 if(decks[k])return decks[k];
 const T=TRACKS[k],el=new Audio();
 el.preload='auto';el.loop=true;el.setAttribute('playsinline','');el.setAttribute('webkit-playsinline','');el.src=BASE+T.file;
 const d={k,el,g:ac.createGain(),src:null};d.g.gain.value=0;
 try{d.src=ac.createMediaElementSource(el);d.src.connect(d.g)}catch(e){}
 d.g.connect(volG);
 /* end the loop where the music ends, not after the silent tail */
 el.addEventListener('timeupdate',()=>{if(el.currentTime>=T.end)try{el.currentTime=T.start}catch(e){}});
 return decks[k]=d}

function play(d){const p=d.el.play();if(p&&p.catch)p.catch(()=>{})}

/* bring the selected theme's track in; fade the old one out */
function switchTo(k,fade){
 if(!graph())return;
 if(cur&&cur.k==k)return;
 const old=cur,d=deck(k);cur=d;
 if(wantRun){try{if(d.el.currentTime<TRACKS[k].start)d.el.currentTime=TRACKS[k].start}catch(e){}play(d)}
 ramp(d.g.gain,TRACKS[k].lvl,fade);
 if(old){ramp(old.g.gain,0,fade);setTimeout(()=>{if(cur!==old)try{old.el.pause()}catch(e){}},fade*1000+150)}}

function arcadeRunning(){const A=window.__arcade;if(A&&A.E)return !!A.E.on;
 const st=document.querySelector('.ar-stage');return !!(st&&!st.hidden&&st.offsetParent)}
function splashUp(){return !!document.querySelector('.bc-splash:not(.bc-out)')}
function speaking(){try{return !!(window.speechSynthesis&&speechSynthesis.speaking)}catch(e){return false}}

/* the one place that decides: playing or not, ducked or not */
function tick(){
 if(!started)return;
 const m=cfg(),run=m.on&&!document.hidden&&!arcadeRunning();
 if(run!==wantRun){wantRun=run;
  if(run){graph();if(ac&&ac.state=='suspended')try{ac.resume()}catch(e){}
   if(cur){play(cur)}ramp(runG.gain,1,1.4)}
  else{ramp(runG.gain,0,.4);const c=cur;setTimeout(()=>{if(!wantRun&&c)try{c.el.pause()}catch(e){}},500)}}
 const k=theme();if(!cur||cur.k!=k)switchTo(k,cur?XFADE:1.2);
 const t=performance.now(),duck=speaking()||splashUp()||Object.values(until).some(x=>x>t);
 if(duck!==ducked){ducked=duck;if(duckG)ramp(duckG.gain,duck?DUCK:1,duck?.3:.9)}}

function duckFor(reason,sec){until[reason]=Math.max(until[reason]||0,performance.now()+sec*1000);tick()}

/* iPad Safari: nothing plays until a tap. Start on the first one; later taps re-kick a paused track. */
function kick(){
 if(!cfg().on)return;
 if(!graph())return;
 if(ac.state=='suspended')try{ac.resume()}catch(e){}
 if(!started){started=true;tick()}
 else if(wantRun&&cur&&cur.el.paused)play(cur)}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,kick,{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ac&&ac.state=='suspended')try{ac.resume()}catch(e){}tick()});
setInterval(tick,200);

/* ---------- ducking hooks ---------- */
function wrapSpeech(){
 ['speakRaw','announcer'].forEach(n=>{const f=H[n];if(typeof f=='function'&&!f.__mu){const w=function(){duckFor('speech',1.5);return f.apply(this,arguments)};w.__mu=1;H[n]=w}})}
function wrapBroadcast(){const B=window.__broadcast;if(!B||B.__mu)return;B.__mu=1;
 if(B.playTheme){const f=B.playTheme;B.playTheme=function(){const info=f.apply(this,arguments);duckFor('theme',info&&info.len?info.len+.5:7);return info}}
 if(B.stinger){const f=B.stinger;B.stinger=function(){duckFor('stinger',4);return f.apply(this,arguments)}}}
wrapSpeech();wrapBroadcast();
setInterval(()=>{wrapSpeech();wrapBroadcast()},2000);   // broadcast.js sets HUD.announcer; catch it if it is replaced
H.on('celebrate',()=>duckFor('celebrate',6));
/* broadcast.js plays these through its own closure, so watch what triggers them too */
H.on('call',()=>{const b=H.store('broadcast');if(b.stingers!==false)duckFor('stinger',4)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-def],[data-thm],[data-th]');if(!b)return;
 if(b.dataset.def||b.dataset.thm||b.dataset.th)duckFor('theme',7);
 setTimeout(()=>{tick();const el=document.getElementById('stMu');if(el&&el.isConnected&&!el.contains(b))renderSettings(el)},0)},true);

/* ---------- Settings ---------- */
const css=document.createElement('style');
css.textContent=`#stMu .st-row:first-of-type{border-top:1px solid var(--line)}
.mu-vol{display:flex;align-items:center;gap:12px;width:min(320px,52vw)}
.mu-vol input{flex:1;height:44px;margin:0;accent-color:var(--acc)}.mu-vol output{min-width:3ch;text-align:right;font-weight:800;font-variant-numeric:tabular-nums}
.mu-song{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}
.mu-song button{min-height:48px;font-weight:800;padding:6px 8px;line-height:1.15}.mu-song button small{display:block;font-weight:600;font-size:12px;color:var(--mut);margin-top:2px}
.mu-song button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}.mu-song button[aria-pressed=true] small{color:inherit;opacity:.85}
.mu-cr{background:none;border:0;padding:10px 0 0;min-height:44px;color:var(--acc);font-weight:700;text-decoration:underline;cursor:pointer}
.mu-list{margin:8px 0 0;padding:0;list-style:none}.mu-list li{padding:12px 0;border-top:1px solid var(--line)}.mu-list li:first-child{border-top:0}
.mu-list b{display:block;font-size:17px}.mu-list p{margin:4px 0 0;font-size:14px;line-height:1.4}.mu-list a{color:var(--acc);word-break:break-all}`;
document.head.appendChild(css);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function renderSettings(into){
 if(!into)return;const m=cfg(),k=theme();
 into.innerHTML=`<div class="st-row"><div><b>Background music</b><small>Real music plays quietly on every screen. It stops during Arcade games.</small></div><button data-mu="on" aria-pressed="${m.on}">${m.on?'On':'Off'}</button></div>
 <div class="st-row"><div><b>Music volume</b><small>How loud the background music is.</small></div><label class="mu-vol"><input type="range" min="0" max="100" step="1" value="${m.vol}" aria-label="Music volume" data-mu="vol"><output>${m.vol}</output></label></div>
 <div class="st-row" style="display:block"><div><b>Song: follows the kickoff music</b><small>Pick one here or in Broadcast below. They are the same choice.</small></div>
 <div class="mu-song" role="group" aria-label="Song">${Object.keys(TRACKS).map(t=>`<button data-song="${t}" aria-pressed="${t==k}">${NAMES[t]}<small>${esc(TRACKS[t].title)}</small></button>`).join('')}</div>
 <button class="mu-cr" data-mu="credits">Music credits</button></div>`}

function credits(){
 const items=Object.keys(TRACKS).map(t=>{const T=TRACKS[t];return `<li><b>${esc(NAMES[t])}: "${esc(T.title)}"</b><p>${esc(T.credit)}</p>
  <p>By ${esc(T.artist)} · <a href="${esc(T.src)}" target="_blank" rel="noopener">source</a> · <a href="${esc(T.lurl)}" target="_blank" rel="noopener">${esc(T.license)}</a></p></li>`}).join('');
 H.sheet(`<h2>Music credits</h2><p class="mut" style="margin:4px 0 0;font-size:15px">The background music is free to use as long as the people who made it get credit. Thank you to them!</p><ul class="mu-list">${items}</ul>`)}

function save(){try{H.save()}catch(e){}}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('#stMu [data-mu],#stMu [data-song]');if(!b)return;
 const m=cfg(),into=document.getElementById('stMu');
 if(b.dataset.mu=='on'){m.on=!m.on;save();if(m.on)kick();tick();renderSettings(into)}
 else if(b.dataset.mu=='credits')credits();
 else if(b.dataset.song){const s=H.store('broadcast');s.theme=b.dataset.song;save();kick();tick();renderSettings(into);
  const bc=document.getElementById('stBc');if(bc&&window.__broadcast&&__broadcast.renderSettings)__broadcast.renderSettings(bc)}});
document.addEventListener('input',e=>{const r=e.target;if(!r.matches||!r.matches('#stMu [data-mu=vol]'))return;
 const m=cfg();m.vol=+r.value;const o=r.parentNode.querySelector('output');if(o)o.textContent=m.vol;if(volG)ramp(volG.gain,volGain(m.vol),.08)});
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('#stMu [data-mu=vol]'))save()});

window.__music={TRACKS,renderSettings,credits,tick,_seek(t){if(cur)try{cur.el.currentTime=t}catch(e){}},
 get state(){return{started,playing:!!(cur&&!cur.el.paused),track:cur&&cur.k,want:wantRun,ducked,
  vol:volG&&volG.gain.value,duck:duckG&&duckG.gain.value,run:runG&&runG.gain.value,
  decks:Object.fromEntries(Object.values(decks).map(d=>[d.k,{gain:d.g.gain.value,paused:d.el.paused,t:d.el.currentTime}]))}}};
})();
