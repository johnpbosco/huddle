/* wsearch.js: Word Search, in the Clubhouse. Find football words hidden in a grid of letters, in all
   eight directions, backwards and diagonals included. Drag a finger (or the mouse) along a straight
   line, or tap the first letter and then the last.
   A ladder of eight levels: the grid grows 10 -> 12 -> 14 -> 16, with more words, longer words and
   more of them backwards. From level 5 the filler letters plant near-miss decoys. Each level has a
   par time: finish for 1 star, beat par for 2, beat two-thirds of par for 3. Finishing a level
   unlocks the next, and harder themes unlock as he climbs.
   Saved in HUD.store('wsearch'): {top, lv, theme, best{lv:sec}, stars{lv:n}, done{lv:n}} */
(()=>{
'use strict';
const C=window.__club;if(!window.HUD||!C||typeof TEAMS==='undefined')return;
const H=window.HUD,esc=C.esc;

/* ---------- the ladder ---------- */
const LEVELS=[
 {n:10,w:8, min:3,max:7, back:.25,par:240},
 {n:10,w:10,min:4,max:8, back:.35,par:300},
 {n:12,w:12,min:4,max:9, back:.4, par:420},
 {n:12,w:13,min:4,max:10,back:.5, par:480},
 {n:14,w:13,min:5,max:11,back:.55,par:600,decoy:3},
 {n:14,w:15,min:5,max:12,back:.6, par:720,decoy:4},
 {n:16,w:16,min:5,max:13,back:.65,par:840,decoy:5},
 {n:16,w:18,min:6,max:14,back:.7, par:960,decoy:6}];
const lvName=i=>`Level ${i+1}`;
const lvBlurb=L=>`${L.n}×${L.n} grid, ${L.w} words${L.decoy?', decoys':''}`;
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

/* ---------- themes ---------- */
const clean=s=>String(s).toUpperCase().replace(/[^A-Z]/g,'');
const SUF=/^(jr\.?|sr\.?|ii|iii|iv|v)$/i;
const lastName=n=>{const w=String(n).split(' ').filter(x=>!SUF.test(x));return w.length>1?w.slice(1).join(''):(w[0]||'')};
const LONG_TERMS='TOUCHDOWN FIELDGOAL ENDZONE SIDELINE KICKOFF FUMBLE INTERCEPTION SCRIMMAGE HUDDLE BLITZ PLAYBOOK HALFTIME OVERTIME PENALTY OFFSIDE TOUCHBACK SUPERBOWL QUARTER TIMEOUT AUDIBLE SHOTGUN HANDOFF LATERAL SPIRAL SAFETY TACKLE GRIDIRON GOALPOST UPRIGHTS FIRSTDOWN REDZONE TWOMINUTE FACEMASK CHINSTRAP SHOULDERPADS REFEREE CHAINGANG PLAYCLOCK FLEAFLICKER HAILMARY BOOTLEG SCREENPASS ONSIDEKICK FAIRCATCH COINTOSS EXTRAPOINT'.split(' ');
const POSITIONS='QUARTERBACK RUNNINGBACK FULLBACK HALFBACK WIDERECEIVER TIGHTEND CENTER GUARD TACKLE LINEMAN LINEBACKER CORNERBACK SAFETY FREESAFETY STRONGSAFETY NICKELBACK DEFENSIVEEND NOSETACKLE EDGERUSHER KICKER PUNTER HOLDER LONGSNAPPER RETURNER GUNNER SLOT WINGBACK COACH COORDINATOR'.split(' ');
function termWords(){const h=window.__hword;const base=h?[].concat(h.L4,h.L5,h.L6,h.L7).map(x=>x.w):[];return[...new Set(base.concat(LONG_TERMS))]}
const teamWords=()=>TEAMS.map(t=>t[1]=='49ers'?'NINERS':clean(t[1]));
const cityWords=()=>[...new Set(TEAMS.map(t=>clean(t[0])))];
function rosterOf(t){const r=window.HD&&HD.ros&&HD.ros[t];return Array.isArray(r)?r:[]}
function myWords(){const t=C.myTeam(),r=rosterOf(t).slice().sort((a,b)=>(a[3]|0)-(b[3]|0));return[...new Set(r.map(p=>clean(lastName(p[0]))).filter(w=>w.length>=3))]}
function qbWords(){const out=[];TEAMS.forEach((_,t)=>{const q=rosterOf(t).filter(p=>p[1]=='QB'||p[4]=='QB').sort((a,b)=>(a[3]|0)-(b[3]|0))[0];if(q)out.push(clean(lastName(q[0])))});return[...new Set(out.filter(w=>w.length>=3))]}
const THEMES=[
 {k:'terms',t:'Football Terms',at:0,words:termWords},
 {k:'teams',t:'NFL Teams',at:0,words:teamWords},
 {k:'pos',t:'Positions',at:0,words:()=>POSITIONS},
 {k:'cities',t:'NFL Cities',at:2,words:cityWords},
 {k:'mine',t:'My Team',at:4,words:myWords,label:()=>`My Team: ${TEAMS[C.myTeam()][1]}`},
 {k:'qbs',t:'NFL Quarterbacks',at:6,words:qbWords}];
const themeLabel=T=>T.label?T.label():T.t;
const themeOk=T=>T.words().length>=8;

/* ---------- the puzzle ---------- */
const DIRS=[[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]];/* first four read forward */
function pickWords(T,L,r){
 let pool=T.words().filter(w=>w.length<=L.n);
 let fit=pool.filter(w=>w.length>=L.min&&w.length<=L.max);
 if(fit.length<L.w)fit=pool.filter(w=>w.length>=Math.min(L.min,4));
 if(fit.length<L.w)fit=pool;
 /* lean long: about half the picks from the longer end of what fits; no word hiding inside another */
 const rev=w=>[...w].reverse().join(''),clash=(w,set)=>[...set].some(x=>x.includes(w)||w.includes(x)||x.includes(rev(w))||w.includes(rev(x)));
 const sorted=fit.slice().sort((a,b)=>b.length-a.length),longs=C.shuf(sorted.slice(0,Math.max(L.w,sorted.length>>1)),r);
 const pick=new Set();
 for(const w of longs){if(pick.size>=Math.ceil(L.w/2))break;if(!clash(w,pick))pick.add(w)}
 for(const w of C.shuf(fit,r)){if(pick.size>=L.w)break;if(!clash(w,pick))pick.add(w)}
 return[...pick].sort((a,b)=>b.length-a.length)}
function count(g,n,w){/* how many separate places the word can be read */
 let c=0;const rv=[...w].reverse().join(''),pal=rv==w;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let d=0;d<8;d++){const[dx,dy]=DIRS[d];
  let ok=true;for(let i=0;i<w.length;i++){const X=x+dx*i,Y=y+dy*i;if(X<0||Y<0||X>=n||Y>=n||g[Y*n+X]!=w[i]){ok=false;break}}
  if(ok)c++}
 return pal?c/2:c}
function build(T,L,seed){
 const r=C.rng(seed),n=L.n,AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 for(let attempt=0;attempt<60;attempt++){
  const words=pickWords(T,L,r),g=Array(n*n).fill(''),own=Array(n*n).fill(false),placed=[];
  let fail=false;
  for(const w of words){let done=false;
   const back=r()<L.back;
   for(let t=0;t<400&&!done;t++){const d=back?4+(r()*4|0):(r()*4|0),[dx,dy]=DIRS[d];
    const x=r()*n|0,y=r()*n|0,ex=x+dx*(w.length-1),ey=y+dy*(w.length-1);
    if(ex<0||ey<0||ex>=n||ey>=n)continue;
    let ok=true;for(let i=0;i<w.length;i++){const c=g[(y+dy*i)*n+x+dx*i];if(c&&c!=w[i]){ok=false;break}}
    if(!ok)continue;
    for(let i=0;i<w.length;i++){const k=(y+dy*i)*n+x+dx*i;g[k]=w[i];own[k]=true}
    placed.push({w,x,y,d,found:false});done=true}
   if(!done){fail=true;break}}
  if(fail||placed.length<Math.min(L.w,words.length))continue;
  /* filler: mostly letters the hidden words use, so nothing stands out */
  const bag=placed.map(p=>p.w).join('');
  const fill=()=>r()<.7?bag[r()*bag.length|0]:AZ[r()*26|0];
  /* decoys: the start of a real word, left lying around where it does not finish */
  for(let k=0;k<(L.decoy||0);k++){const p=placed[r()*placed.length|0],part=p.w.slice(0,Math.max(3,p.w.length-2));
   for(let t=0;t<80;t++){const d=r()*8|0,[dx,dy]=DIRS[d],x=r()*n|0,y=r()*n|0,ex=x+dx*(part.length-1),ey=y+dy*(part.length-1);
    if(ex<0||ey<0||ex>=n||ey>=n)continue;let ok=true;
    for(let i=0;i<part.length;i++){const kk=(y+dy*i)*n+x+dx*i;if(own[kk]||g[kk]&&g[kk]!=part[i]){ok=false;break}}
    if(!ok)continue;for(let i=0;i<part.length;i++){g[(y+dy*i)*n+x+dx*i]=part[i]}break}}
  for(let k=0;k<n*n;k++)if(!g[k])g[k]=fill();
  /* every listed word must appear exactly once: re-roll filler that forms an extra copy */
  let clean=false;
  for(let pass=0;pass<200&&!clean;pass++){clean=true;
   for(const p of placed){if(count(g,n,p.w)<=1)continue;clean=false;
    const free=[];for(let k=0;k<n*n;k++)if(!own[k])free.push(k);
    /* re-roll free cells that hold this word's letters */
    free.filter(k=>p.w.includes(g[k])).forEach(k=>{if(r()<.5)g[k]=AZ[r()*26|0]})}}
  if(!clean)continue;
  return{n,g,words:placed}}
 return null}

/* ---------- saved state ---------- */
function db(){const d=H.store('wsearch');d.top=d.top|0;d.lv=Math.min(d.lv|0,d.top);d.best=d.best||{};d.stars=d.stars||{};d.done=d.done||{};if(!d.theme)d.theme='terms';return d}
const starsFor=(sec,L)=>sec<=L.par*2/3?3:sec<=L.par?2:1;

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.ws{max-width:1150px;margin:0 auto}
.ws-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.ws-bar button{min-height:46px;font-weight:800;font-size:15px}
.ws-time{font:800 26px var(--cond);min-width:86px;text-align:center}
.ws-time.over{background:var(--bad);color:#fff}
.ws-main{display:grid;gap:16px}
@media(min-width:900px){.ws-main{grid-template-columns:auto minmax(240px,1fr);align-items:start}}
.ws-gridw{position:relative;margin:0 auto;touch-action:none;user-select:none;-webkit-user-select:none}
.ws-grid{display:grid;grid-template-columns:repeat(var(--n),var(--cs));grid-auto-rows:var(--cs);background:var(--card);border:1px solid var(--line);border-radius:16px;padding:6px;position:relative;z-index:1}
.ws-grid span{display:grid;place-items:center;font:800 calc(var(--cs)*.62)/1 var(--cond);color:var(--ink);pointer-events:none}
.ws-grid span.anc{color:var(--acct);background:var(--acc);border-radius:50%}
.ws-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
.ws-svg line{stroke-linecap:round;opacity:.45}
.ws-svg line.cur{opacity:.6}
.ws-list{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px}
.ws-list h3{margin:0 0 8px;font-size:19px}
.ws-words{display:flex;flex-wrap:wrap;gap:8px}
.ws-words span{padding:6px 12px;border-radius:999px;background:var(--card2);font:800 19px var(--cond);letter-spacing:.8px}
.ws-words span.f{text-decoration:line-through;text-decoration-thickness:3px;color:var(--mut);background:color-mix(in srgb,var(--wc) 30%,var(--card2))}
.ws-par{margin-top:12px;color:var(--mut);font-weight:600;font-size:15px;line-height:1.5}
.ws-par b{color:var(--ink)}
.ws-stars{display:inline-flex;gap:2px;vertical-align:middle}.ws-stars svg{width:20px;height:20px}
.ws-done{text-align:center;background:var(--card);border-radius:var(--r);padding:20px;margin-top:14px}
.ws-done h2{font:800 40px var(--cond);text-transform:uppercase;margin:0}
.ws-done .ws-stars svg{width:60px;height:60px}
.ws-done p{font-size:18px;margin:6px 0}
.ws-done .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.ws-done .row button{min-height:58px;padding:0 24px;font-size:18px;font-weight:800;border-radius:16px}
.ws-pick{display:grid;gap:10px;margin-top:10px}
.ws-pick button{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;text-align:left;height:auto;min-height:68px;padding:10px 14px;border-radius:16px}
.ws-pick button .n{font:800 28px var(--cond);width:40px;text-align:center}
.ws-pick button b{display:block;font-size:18px}.ws-pick button small{color:var(--mut);font-size:14px}
.ws-pick button[aria-pressed=true]{border-color:var(--acc);box-shadow:inset 0 0 0 2px var(--acc)}
.ws-pick button:disabled{opacity:.5}
.ws-flash{animation:wsfl .5s}
@keyframes wsfl{50%{transform:scale(1.15)}}
@media(max-width:560px){.ws-words span{font-size:16px;padding:5px 9px}.ws-bar button{font-size:14px;padding:0 10px}.ws-time{font-size:22px;min-width:70px}}`;
document.head.appendChild(css);

const COLORS=['#ffcf4d','#4f8cff','#3ddc84','#ff7a3d','#b07cff','#2ec4b6','#ff6b9a','#f2d03b','#69be28','#5fa8d3','#e05d5d','#c0e05d'];
const STAR=on=>`<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="${on?'#ffcf4d':'none'}" stroke="${on?'#ffcf4d':'#5b6676'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const stars=n=>`<span class="ws-stars">${[0,1,2].map(i=>STAR(i<n)).join('')}</span>`;
const ICON='<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M7 7l10 10M7 12h6M12 7v4"/>';

/* ---------- the game ---------- */
let el=null,P=null,timer=0,sel=null,anchor=null;
function newPuzzle(){const d=db(),L=LEVELS[d.lv];let T=THEMES.find(t=>t.k==d.theme);
 if(!T||T.at>d.top||!themeOk(T)){T=THEMES[0];d.theme='terms'}
 const pz=build(T,L,'ws'+Date.now()+Math.random());
 P={...pz,lv:d.lv,theme:T.k,t0:0,el:0,running:false,finished:false,ci:0};}
function elapsed(){return P?P.el+(P.running?(Date.now()-P.t0)/1000:0):0}
function startClock(){if(!P||P.running||P.finished)return;P.t0=Date.now();P.running=true;clearInterval(timer);timer=setInterval(tick,500)}
function stopClock(){if(P&&P.running){P.el=elapsed();P.running=false}clearInterval(timer)}
function tick(){const t=el&&el.querySelector('#wsTime');if(!t||!P)return;const s=elapsed(),L=LEVELS[P.lv];t.textContent=fmt(s);t.classList.toggle('over',s>L.par)}

function cellSize(){const n=P.n,w=Math.min(el.clientWidth,1150);const wide=innerWidth>=900;
 const availW=wide?w-280:w,gw=el.querySelector('#wsW'),top=gw?gw.getBoundingClientRect().top+scrollY:210,nav=innerWidth<=760?80:16;
 const availH=wide?innerHeight-top-nav-14:innerHeight*.62;
 return Math.max(18,Math.min(54,Math.floor((Math.min(availW,availH)-14)/n)))}

function render(){if(!el)return;const d=db(),L=LEVELS[P.lv],T=THEMES.find(t=>t.k==P.theme);
 el.innerHTML=C.top('Word Search')+`<div class="ws">
 <div class="ws-bar"><button data-a="levels">${lvName(P.lv)} ▾</button><button data-a="themes">${esc(themeLabel(T))} ▾</button><span class="cl-pill ws-time" id="wsTime">${fmt(elapsed())}</span><button data-a="new">New Puzzle</button></div>
 ${progressHTML()}
 <div class="ws-main"><div class="ws-gridw" id="wsW"><div class="ws-grid" id="wsG" style="--n:${P.n};--cs:${cellSize()}px">${P.g.map(c=>`<span>${c}</span>`).join('')}</div><svg class="ws-svg" id="wsS"></svg></div>
 <div class="ws-side"><div class="ws-list"><h3>Find ${P.words.length} words</h3><div class="ws-words">${P.words.map((p,i)=>`<span data-i="${i}" class="${p.found?'f':''}" style="--wc:${COLORS[p.ci%COLORS.length]}">${p.w}</span>`).join('')}</div>
 <div class="ws-par">Par: <b>${fmt(L.par)}</b> · beat par for 2 stars, two-thirds of par for 3.<br>Best at ${lvName(P.lv)}: <b>${d.best[P.lv]!=null?fmt(d.best[P.lv]):'none yet'}</b> ${d.stars[P.lv]?stars(d.stars[P.lv]):''}<br>Words hide in all 8 directions, even backwards.</div></div>
 <div id="wsDone"></div></div></div></div>`;
 const g=el.querySelector('#wsG');g.style.setProperty('--cs',cellSize()+'px');
 drawBands();bind();if(P.finished)showDone(false);else startClock();
}
function progressHTML(){const d=db();if(d.top>=LEVELS.length-1)return`<div class="cl-prog">Top of the ladder: all ${LEVELS.length} levels unlocked. Go for 3 stars on every one!</div>`;
 const got=Object.keys(d.done).length;
 const nextTheme=THEMES.find(t=>t.at>d.top);
 return`<div class="cl-prog">Finish ${lvName(d.top)} to unlock ${lvName(d.top+1)} (${lvBlurb(LEVELS[d.top+1])}).${nextTheme?` ${esc(nextTheme.t)} unlocks at ${lvName(nextTheme.at)}.`:''}<div class="bar"><i style="width:${(d.top)/(LEVELS.length-1)*100}%"></i></div></div>`}

function geom(){const g=el.querySelector('#wsG'),r=g.getBoundingClientRect(),cs=parseFloat(getComputedStyle(g).getPropertyValue('--cs')),pad=7;return{r,cs,pad,n:P.n}}
function cellAt(e){const{r,cs,pad,n}=geom();const x=Math.floor((e.clientX-r.left-pad)/cs),y=Math.floor((e.clientY-r.top-pad)/cs);return x<0||y<0||x>=n||y>=n?null:{x,y}}
function lineTo(a,b){const dx=b.x-a.x,dy=b.y-a.y;if(!dx&&!dy)return{d:0,len:1,a};
 const ang=Math.round(Math.atan2(dy,dx)/(Math.PI/4));const v=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]][(ang+8)%8];
 let len=Math.max(Math.abs(dx),Math.abs(dy))+1;
 while(len>1){const ex=a.x+v[0]*(len-1),ey=a.y+v[1]*(len-1);if(ex>=0&&ey>=0&&ex<P.n&&ey<P.n)break;len--}
 return{v,len,a}}
function lineCells(l){const v=l.v||[0,0];return Array.from({length:l.len},(_,i)=>({x:l.a.x+v[0]*i,y:l.a.y+v[1]*i}))}
function svgLine(x1,y1,x2,y2,color,cls){const{cs,pad}=geom();const c=k=>pad+k*cs+cs/2;
 return`<line class="${cls||''}" x1="${c(x1)}" y1="${c(y1)}" x2="${c(x2)}" y2="${c(y2)}" stroke="${color}" stroke-width="${cs*.78}"/>`}
function drawBands(){const s=el&&el.querySelector('#wsS');if(!s)return;let h='';
 P.words.forEach(p=>{if(!p.found)return;const[dx,dy]=DIRS[p.d],L=p.w.length-1;h+=svgLine(p.x,p.y,p.x+dx*L,p.y+dy*L,COLORS[p.ci%COLORS.length])});
 if(sel){const cs=lineCells(sel),e=cs[cs.length-1];h+=svgLine(sel.a.x,sel.a.y,e.x,e.y,'var(--acc)','cur')}
 s.innerHTML=h;
 el.querySelectorAll('#wsG span.anc').forEach(x=>x.classList.remove('anc'));
 if(anchor&&!sel){const sp=el.querySelectorAll('#wsG span')[anchor.y*P.n+anchor.x];if(sp)sp.classList.add('anc')}}
function tryWord(cells){const str=cells.map(c=>P.g[c.y*P.n+c.x]).join(''),rev=[...str].reverse().join('');
 const i=P.words.findIndex(p=>!p.found&&(p.w==str||p.w==rev));
 if(i<0){if(cells.length>2)C.sfx('no');return false}
 const p=P.words[i];
 /* band the cells he actually swiped (they spell the word, even if it is not where it was placed) */
 const a=cells[0],b=cells[cells.length-1],dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y),d=DIRS.findIndex(v=>v[0]==dx&&v[1]==dy);
 if(p.w==str){p.x=a.x;p.y=a.y;p.d=d}else{p.x=b.x;p.y=b.y;p.d=DIRS.findIndex(v=>v[0]==-dx&&v[1]==-dy)}
 p.found=true;p.ci=P.ci++;C.sfx('found');
 const chip=el.querySelector(`.ws-words span[data-i="${i}"]`);if(chip){chip.classList.add('f','ws-flash');chip.style.setProperty('--wc',COLORS[p.ci%COLORS.length])}
 if(P.words.every(w=>w.found))finish();
 return true}
let ptr=null;
function bind(){const w=el.querySelector('#wsW');if(!w)return;
 w.onpointerdown=e=>{if(P.finished)return;const c=cellAt(e);if(!c)return;e.preventDefault();try{w.setPointerCapture(e.pointerId)}catch(_){}
  if(anchor&&!(anchor.x==c.x&&anchor.y==c.y)){const l=lineTo(anchor,c);anchor=null;sel=null;tryWord(lineCells(l));drawBands();return}
  ptr={id:e.pointerId,start:c,moved:false};sel={a:c,len:1,v:[0,0]};drawBands()};
 w.onpointermove=e=>{if(!ptr||e.pointerId!=ptr.id)return;const c=cellAt(e);if(!c)return;
  if(c.x!=ptr.start.x||c.y!=ptr.start.y)ptr.moved=true;sel=lineTo(ptr.start,c);drawBands()};
 const end=e=>{if(!ptr||e.pointerId!=ptr.id)return;const moved=ptr.moved,st=ptr.start;ptr=null;
  if(!moved){sel=null;anchor=anchor&&anchor.x==st.x&&anchor.y==st.y?null:st;drawBands();return}
  const cells=lineCells(sel);sel=null;anchor=null;tryWord(cells);drawBands()};
 w.onpointerup=end;w.onpointercancel=e=>{ptr=null;sel=null;drawBands()}}

function finish(){if(P.finished)return;stopClock();P.finished=true;const d=db(),L=LEVELS[P.lv],sec=Math.round(elapsed());
 const st=starsFor(sec,L),prevBest=d.best[P.lv],newBest=prevBest==null||sec<prevBest;
 if(newBest)d.best[P.lv]=sec;d.stars[P.lv]=Math.max(d.stars[P.lv]|0,st);d.done[P.lv]=(d.done[P.lv]|0)+1;
 C.bump('wsDone');if(st==3)C.bump('ws3');
 const xp=15+P.lv*5+st*5;
 let unlocked=null;if(P.lv==d.top&&d.top<LEVELS.length-1){d.top++;unlocked=d.top}
 H.save();try{H.addXP(xp,'Word Search')}catch(e){}
 C.sfx('win');P.res={sec,st,newBest,xp};
 showDone(true);
 if(unlocked!=null){const N=LEVELS[unlocked],th=THEMES.filter(t=>t.at==unlocked&&themeOk(t));
  setTimeout(()=>C.levelUp({title:lvName(unlocked),lines:[`You unlocked ${lvName(unlocked)}: a ${lvBlurb(N)}.`,`Par time: ${fmt(N.par)}.`].concat(th.map(t=>`New theme: ${themeLabel(t)}!`)),button:'Play '+lvName(unlocked),
   then:()=>{const d2=db();d2.lv=unlocked;H.save();newPuzzle();render()}}),900)}
}
function showDone(){const box=el.querySelector('#wsDone');if(!box||!P.res)return;const{sec,st,newBest,xp}=P.res,L=LEVELS[P.lv];
 box.innerHTML=`<div class="ws-done"><h2>${st==3?'Superstar!':st==2?'Beat Par!':'All Found!'}</h2>${stars(st)}<p>${fmt(sec)} · par ${fmt(L.par)}${newBest?' · New best!':''}</p><p><b style="color:var(--acc)">+${xp} XP</b></p>
 <div class="row"><button class="acc" data-a="new">New Puzzle</button>${P.lv<db().top?`<button data-a="up">Next Level</button>`:''}</div></div>`;
 box.scrollIntoView({block:'nearest',behavior:'smooth'})}

function levelSheet(){const d=db();
 H.sheet(`<h2 style="font-size:26px">Word Search Levels</h2><p class="mut">Finish a level to unlock the next one. Replay any level you have unlocked and go for 3 stars.</p>
 <div class="ws-pick">${LEVELS.map((L,i)=>`<button data-lv="${i}" aria-pressed="${P&&P.lv==i}"${i>d.top?' disabled':''}><span class="n">${i>d.top?'🔒':i+1}</span><span><b>${lvName(i)}</b><small>${lvBlurb(L)} · par ${fmt(L.par)}${d.best[i]!=null?` · best ${fmt(d.best[i])}`:''}</small></span><span>${d.stars[i]?stars(d.stars[i]):''}</span></button>`).join('')}</div>`,
 s=>s.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{d.lv=+b.dataset.lv;H.save();H.closeSheet();stopClock();newPuzzle();render()}))}
function themeSheet(){const d=db();
 H.sheet(`<h2 style="font-size:26px">Pick a Theme</h2><p class="mut">Harder themes unlock as you climb the levels.</p>
 <div class="ws-pick">${THEMES.map(T=>{const lock=T.at>d.top,ok=themeOk(T);return`<button data-th="${T.k}" aria-pressed="${P&&P.theme==T.k}"${lock||!ok?' disabled':''}><span class="n">${lock?'🔒':'Aa'}</span><span><b>${esc(themeLabel(T))}</b><small>${lock?`Unlocks at ${lvName(T.at)}`:ok?`${T.words().length} words`:'No roster loaded yet'}</small></span><span></span></button>`}).join('')}</div>`,
 s=>s.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{d.theme=b.dataset.th;H.save();H.closeSheet();stopClock();newPuzzle();render()}))}

function onClick(e){const b=e.target.closest('button');if(!b||!el||!el.contains(b))return;const a=b.dataset.a;
 if(a=='levels')levelSheet();else if(a=='themes')themeSheet();
 else if(a=='new'){stopClock();newPuzzle();render()}
 else if(a=='up'){const d=db();d.lv=Math.min(d.top,P.lv+1);H.save();stopClock();newPuzzle();render()}}
let rsT=0;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{if(!el||!P)return;const g=el.querySelector('#wsG');if(g){g.style.setProperty('--cs',cellSize()+'px');drawBands()}},150)});
document.addEventListener('visibilitychange',()=>{if(!el||!P)return;if(document.hidden)stopClock();else if(!P.finished)startClock()});

C.add({id:'wsearch',title:'Word Search',tag:'Find football words hidden every which way, even backwards.',c1:'#2f4fb0',c2:'#4f8cff',icon:ICON,
 progress:()=>{const d=db(),s=Object.values(d.stars).reduce((a,b)=>a+b,0);return`${lvName(d.top)} · ${s} stars`},
 open(root){el=root;el.addEventListener('click',onClick);if(!P||P.finished)newPuzzle();render()},
 leave(){stopClock();if(el)el.removeEventListener('click',onClick);el=null;sel=null;anchor=null}});

window.__wsearch={LEVELS,THEMES,build,count,db,get P(){return P},newPuzzle,render,finish,tryWord,elapsed};
})();
