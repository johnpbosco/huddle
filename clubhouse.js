/* clubhouse.js: the Clubhouse, one screen that holds the learning games (Huddle Word, Word Search,
   Scoreboard Math, Coloring, Helmet Create). Each game lives in its own file and plugs in through
   window.__club.add(spec). Reaches the app only through window.HUD.
   Shared here so every game feels the same:
     club.sfx(kind)          short synthesized sounds; silent when Settings > Arcade sounds is off
     club.levelUp(o)         the big "Level Up!" moment when something unlocks
     club.bump(key,n)        cross-game counters (wins, finished pictures...) the Helmet unlocks read
     club.rng(seed)          seeded random, so a day's puzzle is the same all day
   Saved state: HUD.store('club') = {n:{counter:value}} plus each game's own HUD.store(name). */
(()=>{
'use strict';
if(!window.HUD||typeof TEAMS==='undefined')return;
const H=window.HUD;

const css=document.createElement('style');css.textContent=`
.cl-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;margin:4px 0 20px}
.cl-tile{position:relative;height:auto;min-height:170px;padding:18px 20px;text-align:left;display:grid;align-content:start;gap:6px;border:0;border-radius:var(--r);background:linear-gradient(140deg,var(--m1),var(--m2));color:#fff;box-shadow:0 6px 20px #0005;overflow:hidden}
.cl-tile svg.cl-ic{position:absolute;right:-8px;bottom:-10px;width:120px;height:120px;opacity:.22;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.cl-tile b{font:800 32px/1 var(--cond);letter-spacing:.3px;text-transform:uppercase}
.cl-tile span{font-size:16px;font-weight:600;opacity:.95;max-width:80%}
.cl-tile small{margin-top:auto;font-size:14px;font-weight:800;background:#0004;border-radius:999px;padding:5px 12px;justify-self:start}
.cl-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.cl-top .cl-back{min-height:48px;font-weight:800;font-size:16px}
.cl-top h1{font-size:28px;font-weight:800;margin:0 auto 0 4px;letter-spacing:-.4px}
.cl-pill{background:var(--card2);border-radius:999px;padding:8px 14px;font-weight:800;font-size:16px;white-space:nowrap}
.cl-ladder{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}
.cl-ladder button{min-height:52px;padding:6px 14px;border-radius:14px;font-weight:800;font-size:15px;display:grid;line-height:1.15;text-align:left}
.cl-ladder button small{font-weight:600;font-size:12px;color:var(--mut)}
.cl-ladder button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
.cl-ladder button[aria-pressed=true] small{color:inherit;opacity:.8}
.cl-ladder button:disabled{opacity:.45}
.cl-prog{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 16px;margin:0 0 14px;font-weight:700;font-size:16px}
.cl-prog .bar{height:12px;border-radius:99px;background:var(--card2);overflow:hidden;margin-top:8px}
.cl-prog .bar i{display:block;height:100%;background:var(--acc);border-radius:99px;transition:width .4s}
.cl-up{position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:#000a;padding:20px}
.cl-up[hidden]{display:none}
.cl-upc{max-width:520px;width:100%;text-align:center;border-radius:28px;padding:30px 24px;color:#fff;background:linear-gradient(150deg,var(--u1),var(--u2));box-shadow:0 20px 60px #000a;animation:clpop .5s cubic-bezier(.2,1.6,.4,1)}
.cl-upc .cl-ey{font:800 22px var(--cond);letter-spacing:3px;text-transform:uppercase;opacity:.9}
.cl-upc h2{font:800 60px/1 var(--cond);text-transform:uppercase;margin:6px 0 8px;text-shadow:0 4px 0 #0004}
.cl-upc p{font-size:19px;font-weight:600;margin:6px 0;line-height:1.35}
.cl-upc .cl-star{width:96px;height:96px;margin:4px auto 0;animation:clspin 1.4s ease-out}
.cl-upc button{margin-top:18px;min-height:60px;padding:0 34px;font:800 24px var(--cond);text-transform:uppercase;border:0;border-radius:18px;background:#fff;color:#111}
@keyframes clpop{from{transform:scale(.5);opacity:0}}
@keyframes clspin{from{transform:rotate(-200deg) scale(.2)}}
.cl-school{display:flex;align-items:center;gap:16px;width:100%;height:auto;min-height:96px;margin:0 0 18px;padding:16px 20px;border:0;border-radius:var(--r);text-align:left;color:#fff;background:linear-gradient(120deg,#1f8f84,#2f6fe0 55%,#7a4bd6);box-shadow:0 6px 22px #0006}
.cl-school .cl-qm{flex:none;width:62px;height:62px;border-radius:50%;background:#fff3;display:grid;place-items:center;font:800 30px var(--cond)}
.cl-school b{display:block;font:800 30px/1 var(--cond);text-transform:uppercase}
.cl-school span{font-size:16px;font-weight:600;opacity:.95}
.cl-school .cl-arr{margin-left:auto;font:800 34px var(--cond)}
.cl-foot{display:flex;gap:10px;align-items:center;color:var(--mut);flex-wrap:wrap}
/* thirteen side bar buttons on a short iPad screen: pull them a little closer so all of them fit */
@media(min-width:761px) and (max-height:900px){.side{gap:1px}.side button{padding:7px 0 6px;gap:3px}.side .logo{width:52px;height:52px;margin-bottom:4px}.wmk{margin-bottom:10px}}
@media(max-width:560px){.cl-tile b{font-size:28px}.cl-upc h2{font-size:46px}.cl-top h1{font-size:23px}}
@media(prefers-reduced-motion:reduce){.cl-upc,.cl-upc .cl-star{animation:none}}`;
document.head.appendChild(css);

const ICON='<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/><circle cx="12" cy="10" r="1.3"/>';
const GAMES=[];let cur=null;
const root=H.addView({id:'club',label:'Clubhouse',icon:ICON,before:'games',html:'<div class="cl-home"></div><div class="cl-game" hidden></div>',onShow:()=>{if(!cur)home()}});
const homeEl=root.querySelector('.cl-home'),gameEl=root.querySelector('.cl-game');

/* ---------- shared helpers ---------- */
const st=()=>{const s=H.store('club');s.n=s.n||{};return s};
const muted=()=>!!H.store('arcade').mute;
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>{let a=typeof seed=='string'?hash(seed):seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const shuf=(arr,r=Math.random)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dayNum=d=>Math.round(new Date(d+'T12:00:00')/864e5);
const myTeam=()=>{const t=+(H.state()&&H.state().team);return t>=0&&t<TEAMS.length?t:28};
const tcol=h=>{const n=parseInt(String(h).slice(1),16),l=(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255));return l>150?'#101820':'#fff'};

function tone(ac,f,t,dur,type,vol,f2){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.05)}
function sfx(kind){if(muted())return;
 const REC={win:'reward_rare',level:'reward_epic',found:'reward_common'};
 try{if(REC[kind]&&H.sfx&&H.sfx.ok&&H.sfx.ok('pop')){H.sfx(REC[kind]);return}}catch(e){}
 try{const ac=H.audio&&H.audio();if(!ac)return;const t=ac.currentTime;
  if(kind=='tap')tone(ac,880,t,.05,'triangle',.06);
  else if(kind=='ok'||kind=='found'){tone(ac,660,t,.12,'triangle',.16);tone(ac,990,t+.1,.2,'triangle',.16)}
  else if(kind=='no')tone(ac,220,t,.3,'sawtooth',.07,110);
  else if(kind=='flip')tone(ac,520+Math.random()*80,t,.07,'square',.03);
  else if(kind=='win'||kind=='level'||kind=='big')[523,659,784,1047].forEach((f,i)=>tone(ac,f,t+i*.11,i==3?.5:.14,'triangle',.15));
 }catch(e){}}
const BUMPS=[];
function bump(key,n=1){const s=st();s.n[key]=(s.n[key]|0)+n;H.save();BUMPS.forEach(f=>{try{f(key,s.n[key])}catch(e){console.error('club bump',e)}});return s.n[key]}
const onBump=fn=>BUMPS.push(fn);
const count=key=>st().n[key]|0;

/* the level-up moment */
const up=document.createElement('div');up.className='cl-up';up.hidden=true;document.body.appendChild(up);
const STAR='<svg class="cl-star" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#ffcf4d" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>';
let upQ=[];
function levelUp(o){upQ.push(o);if(up.hidden)nextUp()}
function nextUp(){const o=upQ.shift();if(!o){up.hidden=true;return}
 const t=myTeam(),[,,p,s2]=TEAMS[t];
 up.innerHTML=`<div class="cl-upc" style="--u1:${p};--u2:${s2};color:${tcol(p)}">${STAR}<div class="cl-ey">${escH(o.eyebrow||'Level Up!')}</div><h2>${escH(o.title)}</h2>${(o.lines||[]).map(l=>`<p>${escH(l)}</p>`).join('')}<button type="button">${escH(o.button||'Keep Going')}</button></div>`;
 up.hidden=false;sfx('level');try{H.confetti(p,s2)}catch(e){}
 up.querySelector('button').onclick=()=>{nextUp();if(o.then)try{o.then()}catch(e){}}}
const escH=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- the hub ---------- */
function home(){
 if(cur&&cur.leave)try{cur.leave()}catch(e){}
 cur=null;gameEl.hidden=true;gameEl.innerHTML='';homeEl.hidden=false;
 homeEl.innerHTML=`<div class="vh"><h1>Clubhouse</h1><span class="mut">Word games, math, coloring and your own helmet</span></div>
 <div class="cl-tiles">${GAMES.map(g=>`<button class="cl-tile" data-g="${g.id}" style="--m1:${g.c1};--m2:${g.c2}"><svg class="cl-ic" viewBox="0 0 24 24">${g.icon}</svg><b>${escH(g.title)}</b><span>${escH(g.tag)}</span><small>${escH(g.progress?g.progress():'')}</small></button>`).join('')}</div>
 <div class="cl-foot"><button id="clMute" aria-pressed="${!muted()}">Sounds: ${muted()?'off':'on'}</button><span>The same switch as Arcade sounds in Settings.</span></div>`;
 homeEl.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>open(b.dataset.g));
 homeEl.querySelector('#clMute').onclick=()=>{const a=H.store('arcade');a.mute=!a.mute;H.save();home()};
}
function open(id){const g=GAMES.find(x=>x.id==id);if(!g)return;
 try{H.audio()}catch(e){}
 if(cur&&cur!==g&&cur.leave)try{cur.leave()}catch(e){}
 cur=g;homeEl.hidden=true;gameEl.hidden=false;gameEl.innerHTML='';g.open(gameEl);scrollTo(0,0)}
/* a game's header: back to the Clubhouse, the title, and any pills */
function top(title,pills=''){return`<div class="cl-top"><button class="cl-back" data-club-back>← Clubhouse</button><h1>${escH(title)}</h1>${pills}</div>`}
gameEl.addEventListener('click',e=>{if(e.target.closest('[data-club-back]'))home()});
H.on('view',v=>{if(v!='club'&&cur){if(cur.leave)try{cur.leave()}catch(e){}cur=null}});

function add(spec){GAMES.push(spec);if(!root.hidden&&!cur)home()}

/* a card on Coach School, next to Play Trivia */
function schoolCard(){
 const sec=document.getElementById('v-school');if(!sec||sec.querySelector('.cl-school'))return;
 const b=document.createElement('button');b.className='cl-school';
 b.innerHTML=`<span class="cl-qm">Aa</span><span><b>Clubhouse Games</b><span>Football word puzzles, word search, scoreboard math, coloring and helmet design.</span></span><span class="cl-arr">›</span>`;
 b.onclick=()=>H.show('club');
 const tv=sec.querySelector('.tv-school'),vh=sec.querySelector('.vh');tv?tv.after(b):vh?vh.after(b):sec.prepend(b);
}
schoolCard();

window.__club={add,open,home,top,sfx,levelUp,bump,onBump,count,rng,shuf,hash,today,dayNum,myTeam,tcol,esc:escH,muted,get cur(){return cur},GAMES};
})();
