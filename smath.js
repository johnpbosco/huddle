/* smath.js: Scoreboard Math, in the Clubhouse. Football math with his own team: add up scoring plays,
   work out who is winning and by how much, follow the ball down the field, multiply stats, then
   solve whole game situations. Answers go in on a big number pad (or the keyboard's number keys).
   Six levels. A round is 10 questions; get 8 or more right to pass. Pass 2 rounds at your highest
   level to unlock the next one. A wrong answer shows how to work it out.
   Saved in HUD.store('smath'): {top, lv, pass[], best[], streak, bestStreak, timer} */
(()=>{
'use strict';
const C=window.__club;if(!window.HUD||!C||typeof TEAMS==='undefined')return;
const H=window.HUD,esc=C.esc;

const LEVELS=[
 {t:'Scoring Plays',d:'Add up touchdowns, kicks, field goals and safeties'},
 {t:'Who’s Winning?',d:'Read the scoreboard: who leads and by how much'},
 {t:'Field Position',d:'Follow the ball: yard lines and yards to a first down'},
 {t:'Stat Sheet',d:'Multiply: catches, carries and points'},
 {t:'Game Situations',d:'Two and three steps at a time'},
 {t:'Two-Minute Drill',d:'Everything mixed, bigger numbers, on the clock',timed:true}];
const NEED=2,PASS=8,ROUND=10,SECS=25;

/* ---------- names ---------- */
const pick=a=>a[Math.random()*a.length|0],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const nick=t=>TEAMS[t][1];
function oppT(){const me=C.myTeam();let o;do{o=Math.random()*32|0}while(o==me);return o}
function rosterNames(grp){const t=C.myTeam(),r=(window.HD&&HD.ros&&HD.ros[t])||[];const n=r.filter(p=>grp.includes(p[1])||grp.includes(p[4])).sort((a,b)=>(a[3]|0)-(b[3]|0)).map(p=>p[0]);return n.length?n:null}
const qb=()=>(rosterNames(['QB'])||['Your quarterback'])[0];
const wr=()=>pick((rosterNames(['WR','TE'])||['Your receiver']).slice(0,4));
const rb=()=>pick((rosterNames(['RB'])||['Your running back']).slice(0,2));
const K=()=>(rosterNames(['K'])||['Your kicker'])[0];

/* ---------- question makers: each returns {q, a, why, bug?, field?} ---------- */
const PLAYS=[['a touchdown',6],['a field goal',3],['a safety',2],['an extra point',1],['a two-point conversion',2]];
function lv0(){const me=nick(C.myTeam()),k=Math.random();
 if(k<.35){const n=ri(2,3),tds=n;return{q:`The ${me} score ${tds} touchdowns and miss every kick. How many points is that?`,a:tds*6,why:`Each touchdown is 6. ${Array(tds).fill(6).join(' + ')} = ${tds*6}.`}}
 if(k<.7){const parts=[pick([['a touchdown',6]]),pick([['the extra point',1],['a two-point conversion',2]]),pick([['a field goal',3],['a safety',2]])];
  const s=parts.reduce((a,p)=>a+p[1],0);return{q:`The ${me} get ${parts[0][0]}, ${parts[1][0]}, and then ${parts[2][0]}. How many points did they score?`,a:s,why:parts.map((p,i)=>{const w=p[0].replace(/^(a|an|the) /,'');return`${i?w:w[0].toUpperCase()+w.slice(1)} ${p[1]}`}).join(', ')+` → ${parts.map(p=>p[1]).join(' + ')} = ${s}.`}}
 const start=ri(3,24),p=pick(PLAYS);return{q:`The ${me} have ${start} points. Then they get ${p[0]}. How many points do they have now?`,a:start+p[1],why:`${p[0][0].toUpperCase()+p[0].slice(1)} is worth ${p[1]}. ${start} + ${p[1]} = ${start+p[1]}.`,bug:[start,null]}}
function lv1(){const me=nick(C.myTeam()),o=oppT(),on=nick(o),k=Math.random();
 let a=ri(3,35),b=ri(0,35);if(a==b)b+=3;
 if(k<.45){const hi=Math.max(a,b),lo=Math.min(a,b),lead=a>b?me:on;return{q:`The ${me} have ${a} and the ${on} have ${b}. How many points are the ${lead} winning by?`,a:hi-lo,why:`Take the smaller score away from the bigger one: ${hi} − ${lo} = ${hi-lo}.`,bug:[a,b,o]}}
 if(k<.75){if(a>b)[a,b]=[b,a];return{q:`The ${me} are behind ${a} to ${b}. How many points do they need just to tie?`,a:b-a,why:`To tie, they need the same as the ${on}: ${b} − ${a} = ${b-a}.`,bug:[a,b,o]}}
 if(a>b)[a,b]=[b,a];const tie=b-a;return{q:`The ${on} lead the ${me} ${b} to ${a}. How many points do the ${me} need to win by 1?`,a:tie+1,why:`${b} − ${a} = ${tie} to tie, then 1 more to be ahead: ${tie} + 1 = ${tie+1}.`,bug:[a,b,o]}}
function lv2(){const me=nick(C.myTeam()),k=Math.random();
 if(k<.3){const s=ri(10,40),g=ri(3,9);return{q:`The ball is on the ${me}' own ${s}-yard line. ${rb()} runs for ${g} yards. What yard line is the ball on now?`,a:s+g,why:`Going forward from your own side, the number gets bigger: ${s} + ${g} = ${s+g}.`,field:[s,s+g]}}
 if(k<.5){const s=ri(30,48),g=ri(Math.max(8,51-s),25),to=s+g;return{q:`The ball is on the ${me}' own ${s}. ${wr()} catches a pass for ${g} yards and crosses midfield. What yard line is he on now?`,a:100-to,why:`${s} + ${g} = ${to} yards from your goal line. The field is 100 yards, so that is the other team's ${100-to}: 100 − ${to} = ${100-to}.`,field:[s,to]}}
 if(k<.75){const togo=ri(4,10),g=ri(1,togo-1);return{q:`It is 2nd and ${togo}. ${rb()} runs for ${g} yards. How many yards do the ${me} need now for a first down?`,a:togo-g,why:`They needed ${togo}. They got ${g}. ${togo} − ${g} = ${togo-g} to go.`}}
 const s=ri(5,45);return{q:`The ${me} are on the other team's ${s}-yard line. How many yards to the end zone?`,a:s,why:`On the other team's side, the yard line tells you how far it is to the goal line: ${s} yards.`,field:[100-s,100]}}
function lv3(){const me=nick(C.myTeam()),k=Math.random();
 if(k<.35){const n=ri(2,9),y=ri(3,12);return{q:`${wr()} catches ${n} passes for ${y} yards each. How many yards is that?`,a:n*y,why:`${n} catches × ${y} yards = ${n*y}. That is ${y} added up ${n} times.`}}
 if(k<.6){const n=ri(2,6);return{q:`The ${me} score ${n} touchdowns and make every extra point. How many points is that?`,a:n*7,why:`A touchdown and an extra point make 7. ${n} × 7 = ${n*7}.`}}
 if(k<.8){const n=ri(2,6);return{q:`${K()} kicks ${n} field goals. How many points?`,a:n*3,why:`Each field goal is 3. ${n} × 3 = ${n*3}.`}}
 const n=ri(3,10),y=ri(2,9);return{q:`${rb()} carries the ball ${n} times and gains ${y} yards every time. How many rushing yards?`,a:n*y,why:`${n} × ${y} = ${n*y}.`}}
function lv4(){const me=nick(C.myTeam()),o=oppT(),on=nick(o),k=Math.random();
 if(k<.3){let a=ri(7,24),b=a+ri(1,10);const p=pick([['a touchdown and the extra point',7],['a field goal',3],['a touchdown and a two-point conversion',8]]);const na=a+p[1],diff=Math.abs(na-b);
  return{q:`The ${me} trail the ${on} ${a} to ${b}. Then they get ${p[0]}. Now how far apart are the two scores? (Type 0 if it is tied.)`,a:diff,why:`${a} + ${p[1]} = ${na}. Compare with ${b}: ${Math.max(na,b)} − ${Math.min(na,b)} = ${diff}${na==b?', a tie':na>b?`, so the ${me} lead`:`, so the ${on} still lead`}.`,bug:[a,b,o]}}
 if(k<.55){const td=ri(1,4),fg=ri(1,3),s=td*7+fg*3;return{q:`The ${me} score ${td} touchdown${td>1?'s':''} with extra points and ${fg} field goal${fg>1?'s':''}. How many points?`,a:s,why:`${td} × 7 = ${td*7}. ${fg} × 3 = ${fg*3}. ${td*7} + ${fg*3} = ${s}.`}}
 if(k<.8){const s=ri(15,35),a=ri(5,15),b=ri(5,15),pen=pick([5,10]);const e=s+a+b-pen;return{q:`The ball is on the ${me}' own ${s}. ${rb()} runs for ${a}, then ${wr()} catches one for ${b}, then a ${pen}-yard penalty pushes them back. What yard line now?`,a:e,why:`${s} + ${a} + ${b} = ${s+a+b}. Back ${pen}: ${s+a+b} − ${pen} = ${e}.`,field:[s,e]}}
 const togo=10,a=ri(2,5),b=ri(1,4),left=togo-a-b;return{q:`1st and 10. The ${me} gain ${a} yards, then ${b} yards. How many yards to go on 3rd down?`,a:left,why:`10 − ${a} − ${b} = ${left}.`}}
function lv5(){const k=Math.random();const g=[lv1,lv2,lv3,lv4][Math.random()*4|0];
 if(k<.35){const me=nick(C.myTeam()),td=ri(2,5),fg=ri(1,4),sf=ri(0,1),s=td*7+fg*3+sf*2;return{q:`Final drive math: the ${me} scored ${td} touchdowns (all with extra points), ${fg} field goals${sf?' and a safety':''}. How many points?`,a:s,why:`${td} × 7 = ${td*7}, ${fg} × 3 = ${fg*3}${sf?', safety 2':''}. Total ${s}.`}}
 if(k<.6){const n=ri(6,12),y=ri(6,15);return{q:`${wr()} has ${n} catches for ${y} yards each. How many receiving yards?`,a:n*y,why:`${n} × ${y} = ${n*y}.`}}
 return g()}
const MAKERS=[lv0,lv1,lv2,lv3,lv4,lv5];

/* ---------- saved state ---------- */
function db(){const d=H.store('smath');d.top=d.top|0;d.lv=Math.min(d.lv|0,d.top);d.pass=d.pass||[0,0,0,0,0,0];d.best=d.best||[0,0,0,0,0,0];d.streak=d.streak|0;d.bestStreak=d.bestStreak|0;return d}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.sm{max-width:1100px;margin:0 auto}
.sm-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.sm-bar button{min-height:46px;font-weight:800}
.sm-bar button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
.sm-main{display:grid;gap:16px}
@media(min-width:900px){.sm-main{grid-template-columns:1fr 380px;align-items:start}}
.sm-card{background:var(--card);border:3px solid transparent;border-radius:var(--r);padding:20px}
.sm-card.ok{border-color:var(--good)}.sm-card.no{border-color:var(--bad)}
.sm-q{font-size:25px;line-height:1.35;font-weight:700;margin:6px 0 12px}
.sm-tag{display:inline-block;font-weight:800;font-size:13px;letter-spacing:.5px;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:var(--acc);color:var(--acct)}
.sm-bug{display:inline-flex;border-radius:12px;overflow:hidden;font:800 26px var(--cond);margin:4px 0 8px;box-shadow:0 4px 14px #0006}
.sm-bug span{padding:6px 14px;display:flex;gap:10px;align-items:center}
.sm-bug b{font-size:30px}
.sm-field{margin:6px 0 10px}.sm-field svg{width:100%;max-width:560px;height:auto;display:block}
.sm-ans{display:flex;align-items:center;gap:12px;margin-top:8px}
.sm-ans output{flex:1;min-height:64px;border-radius:16px;background:var(--bg2);border:2px solid var(--line);display:flex;align-items:center;padding:0 18px;font:800 40px var(--cond);letter-spacing:2px}
.sm-why{margin-top:14px;font-size:19px;line-height:1.4;padding:12px 16px;border-radius:14px;background:var(--card2)}
.sm-why b{display:block;font:800 24px var(--cond);text-transform:uppercase}
.sm-why.ok b{color:var(--good)}.sm-why.no b{color:var(--bad)}
.sm-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;user-select:none;touch-action:manipulation}
.sm-pad button{min-height:74px;font:800 36px var(--cond);border-radius:18px;background:var(--card3);border:0}
.sm-pad button.go{background:var(--acc);color:var(--acct);font-size:26px;text-transform:uppercase}
.sm-pad button.del{font-size:28px}
.sm-top{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.sm-time{font:800 24px var(--cond);min-width:70px;text-align:center}.sm-time.low{background:var(--bad);color:#fff}
.sm-prog{height:8px;border-radius:99px;background:var(--card2);overflow:hidden;margin-bottom:12px}.sm-prog i{display:block;height:100%;background:var(--acc);transition:width .3s}
.sm-sum{text-align:center;background:var(--card);border-radius:var(--r);padding:26px 18px}
.sm-sum h2{font:800 42px var(--cond);text-transform:uppercase;margin:0}
.sm-sum .big{font:800 70px/1 var(--cond);margin:8px 0}
.sm-sum p{font-size:18px;margin:6px 0}
.sm-sum .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px}
.sm-sum .row button{min-height:60px;padding:0 26px;font-size:19px;font-weight:800;border-radius:16px}
.sm-pick{display:grid;gap:10px;margin-top:10px}
.sm-pick button{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;text-align:left;height:auto;min-height:70px;padding:10px 14px;border-radius:16px}
.sm-pick button .n{font:800 28px var(--cond);width:40px;text-align:center}
.sm-pick button b{display:block;font-size:18px}.sm-pick button small{color:var(--mut);font-size:14px}
.sm-pick button[aria-pressed=true]{border-color:var(--acc);box-shadow:inset 0 0 0 2px var(--acc)}
.sm-pick button:disabled{opacity:.5}
@media(max-width:560px){.sm-q{font-size:21px}.sm-pad button{min-height:60px;font-size:30px}.sm-ans output{min-height:56px;font-size:34px}.sm-card{padding:16px}}`;
document.head.appendChild(css);
const ICON='<rect x="3" y="4" width="18" height="14" rx="2.5"/><path d="M7 9h3M8.5 7.5v3M14 9h3M7 14.5h3M14 13.5h3M14 15.5h3"/>';

/* ---------- the game ---------- */
let el=null,R=null,clock=0;
function newRound(lv){const d=db();lv=lv==null?d.lv:lv;R={lv,i:0,right:0,qs:[],cur:'',q:null,lock:false,timed:!!(LEVELS[lv].timed||(lv>=3&&d.timer)),left:SECS,start:Date.now()};nextQ()}
function nextQ(){if(R.i>=ROUND)return summary();let q,tries=0;do{q=MAKERS[R.lv]();tries++}while(tries<20&&R.qs.some(x=>x.q==q.q));R.q=q;R.qs.push(q);R.cur='';R.lock=false;R.left=SECS+(R.lv>=4?10:0);render();startClock()}
function startClock(){clearInterval(clock);if(!R.timed)return;clock=setInterval(()=>{if(!R||R.lock)return;R.left--;const t=el&&el.querySelector('#smTime');if(t){t.textContent=R.left;t.classList.toggle('low',R.left<=5)}if(R.left<=5&&R.left>0)C.sfx('tap');if(R.left<=0)answer(true)},1000)}

function bugHTML(b){if(!b)return'';const me=C.myTeam(),[,,p,s]=TEAMS[me];
 if(b[1]==null)return`<div class="sm-bug"><span style="background:${p};color:${C.tcol(p)}">${esc(nick(me))} <b>${b[0]}</b></span></div>`;
 const o=b[2],[,,p2]=TEAMS[o];return`<div class="sm-bug"><span style="background:${p};color:${C.tcol(p)}">${esc(nick(me))} <b>${b[0]}</b></span><span style="background:${p2};color:${C.tcol(p2)}">${esc(nick(o))} <b>${b[1]}</b></span></div>`}
function fieldHTML(f){if(!f)return'';const[a,b]=f,X=v=>40+v*5.2;let lines='';
 for(let y=10;y<100;y+=10){const n=y<=50?y:100-y;lines+=`<line x1="${X(y)}" x2="${X(y)}" y1="8" y2="62" stroke="#ffffff66" stroke-width="2"/><text x="${X(y)}" y="80" fill="#c9d3df" font-size="14" font-weight="800" text-anchor="middle">${n}</text>`}
 return`<div class="sm-field"><svg viewBox="0 0 600 90" aria-label="Field"><rect x="0" y="6" width="600" height="58" rx="8" fill="#2f7a3a"/><rect x="0" y="6" width="40" height="58" fill="${TEAMS[C.myTeam()][2]}"/><rect x="560" y="6" width="40" height="58" fill="#3a4352"/>${lines}
 <line x1="${X(a)}" x2="${X(b)}" y1="35" y2="35" stroke="#ffd84d" stroke-width="5" stroke-dasharray="${R.lock?'0':'8 6'}" marker-end="url(#ar)"/><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0 0L8 4 0 8z" fill="#ffd84d"/></marker></defs>
 <ellipse cx="${X(a)}" cy="35" rx="9" ry="6" fill="#8b4a1f" stroke="#fff" stroke-width="1.5"/></svg></div>`}

function render(){if(!el||!R)return;const d=db(),L=LEVELS[R.lv],q=R.q;
 el.innerHTML=C.top('Scoreboard Math')+`<div class="sm">
 <div class="sm-bar"><button data-a="levels">Level ${R.lv+1}: ${esc(L.t)} ▾</button>${R.lv>=3&&!L.timed?`<button data-a="timer" aria-pressed="${!!d.timer}">Timer: ${d.timer?'On':'Off'}</button>`:''}<span class="cl-pill">Streak ${d.streak}</span></div>
 ${progressHTML()}
 <div class="sm-main"><div><div class="sm-top"><span class="cl-pill">Question ${R.i+1} of ${ROUND}</span><span class="cl-pill">${R.right} right</span>${R.timed?`<span class="cl-pill sm-time" id="smTime">${R.left}</span>`:''}</div>
 <div class="sm-prog"><i style="width:${R.i/ROUND*100}%"></i></div>
 <div class="sm-card" id="smCard"><span class="sm-tag">${esc(L.t)}</span>${bugHTML(q.bug)}<div class="sm-q">${esc(q.q)}</div>${fieldHTML(q.field)}
 <div class="sm-ans"><output id="smOut">${R.cur||'?'}</output></div><div id="smWhy"></div></div></div>
 <div class="sm-pad" id="smPad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-n="${n}">${n}</button>`).join('')}<button class="del" data-n="del" aria-label="Delete">⌫</button><button data-n="0">0</button><button class="go" data-n="go">Go</button></div></div></div>`}
function progressHTML(){const d=db();if(d.top>=LEVELS.length-1)return`<div class="cl-prog">Every level unlocked! Best at Two-Minute Drill: ${d.best[5]} of 10.</div>`;
 const p=Math.min(d.pass[d.top],NEED);return`<div class="cl-prog">${p} of ${NEED} rounds passed at Level ${d.top+1} to unlock <b>${esc(LEVELS[d.top+1].t)}</b> (pass = ${PASS} of ${ROUND} right)<div class="bar"><i style="width:${p/NEED*100}%"></i></div></div>`}
function press(n){if(!R||!el)return;if(R.lock){if(n=='go')next();return}
 if(n=='del')R.cur=R.cur.slice(0,-1);else if(n=='go'){if(R.cur!=='')answer(false);return}else if(R.cur.length<4)R.cur=(R.cur=='0'?'':R.cur)+n;
 const o=el.querySelector('#smOut');if(o)o.textContent=R.cur||'?';C.sfx('tap')}
function answer(timeout){if(R.lock)return;R.lock=true;clearInterval(clock);const d=db(),q=R.q,ok=!timeout&&+R.cur===q.a;
 if(ok){R.right++;d.streak++;d.bestStreak=Math.max(d.bestStreak,d.streak);C.sfx('ok')}else{d.streak=0;C.sfx('no')}
 R.i++;H.save();
 const card=el.querySelector('#smCard');card.classList.add(ok?'ok':'no');
 el.querySelector('#smWhy').innerHTML=`<div class="sm-why ${ok?'ok':'no'}"><b>${ok?pick(['Touchdown!','First down!','Nailed it!','Right on!']):timeout?'Time!':'Not quite!'}</b>${ok?esc(q.why):`The answer is ${q.a}. ${esc(q.why)}`}</div>`;
 const go=el.querySelector('.sm-pad .go');if(go)go.textContent=R.i>=ROUND?'Score':'Next';
 const pr=el.querySelector('.sm-prog i');if(pr)pr.style.width=`${R.i/ROUND*100}%`;
 if(innerWidth<900)el.querySelector('#smWhy').scrollIntoView({block:'nearest',behavior:'smooth'})}
function next(){nextQ()}
function summary(){clearInterval(clock);const d=db(),lv=R.lv,passed=R.right>=PASS;
 d.best[lv]=Math.max(d.best[lv],R.right);let unlocked=null;
 if(passed){d.pass[lv]++;C.bump('smPass');if(lv==d.top&&d.top<LEVELS.length-1&&d.pass[lv]>=NEED){d.top++;d.lv=d.top;unlocked=d.top}}
 const xp=R.right*3+(passed?10:0)+lv*2;H.save();if(xp)try{H.addXP(xp,'Scoreboard Math')}catch(e){}
 C.sfx(passed?'win':'ok');
 el.innerHTML=C.top('Scoreboard Math')+`<div class="sm"><div class="sm-sum"><h2>${R.right==ROUND?'Perfect Game!':passed?'Round Passed!':'Good Try!'}</h2><div class="big">${R.right} / ${ROUND}</div>
 <p>${passed?`That counts toward the next level.`:`Get ${PASS} right to pass the round.`} Best streak: ${d.bestStreak}.</p><p><b style="color:var(--acc)">+${xp} XP</b></p>${progressHTML()}
 <div class="row"><button class="acc" data-a="again">Play Again</button><button data-a="levels">Levels</button></div></div></div>`;
 if(R.right==ROUND)try{const t=C.myTeam();H.confetti(TEAMS[t][2],TEAMS[t][3])}catch(e){}
 R=null;
 if(unlocked!=null){const N=LEVELS[unlocked];setTimeout(()=>C.levelUp({title:N.t,lines:[`Level ${unlocked+1} is open: ${N.d}.`,N.timed?'Every question is on the clock. Think fast, Coach!':'Tougher numbers, bigger plays.'],button:'Play '+N.t,then:()=>{newRound(unlocked)}}),700)}}
function levelSheet(){const d=db();
 H.sheet(`<h2 style="font-size:26px">Scoreboard Math Levels</h2><p class="mut">Pass ${NEED} rounds (${PASS} of ${ROUND} right) to unlock the next level. Replay any level you have unlocked.</p>
 <div class="sm-pick">${LEVELS.map((L,i)=>`<button data-lv="${i}" aria-pressed="${d.lv==i}"${i>d.top?' disabled':''}><span class="n">${i>d.top?'🔒':i+1}</span><span><b>${esc(L.t)}</b><small>${esc(L.d)}${i<=d.top?` · best ${d.best[i]} of 10`:''}</small></span><span>${i<d.top?'✓':''}</span></button>`).join('')}</div>`,
 s=>s.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{d.lv=+b.dataset.lv;H.save();H.closeSheet();newRound(d.lv)}))}

function onClick(e){const b=e.target.closest('button');if(!b||!el||!el.contains(b))return;
 if(b.dataset.n){press(b.dataset.n);return}const a=b.dataset.a;
 if(a=='levels')levelSheet();else if(a=='again')newRound();
 else if(a=='timer'){const d=db();d.timer=!d.timer;H.save();if(R){R.timed=!!d.timer;R.left=SECS+(R.lv>=4?10:0);render();if(!R.lock)startClock()}}}
function onKey(e){if(!el||!R||e.metaKey||e.ctrlKey||e.altKey)return;if(document.querySelector('#sheet:not([hidden])'))return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
 if(/^[0-9]$/.test(e.key))press(e.key);else if(e.key=='Backspace'){e.preventDefault();press('del')}else if(e.key=='Enter'){e.preventDefault();press('go')}}
addEventListener('keydown',onKey);

C.add({id:'smath',title:'Scoreboard Math',tag:'Add the points, read the scoreboard, move the chains.',c1:'#b8521c',c2:'#ff8a3d',icon:ICON,
 progress:()=>{const d=db();return`Level ${d.top+1}: ${LEVELS[d.top].t}`},
 open(root){el=root;el.addEventListener('click',onClick);newRound()},
 leave(){clearInterval(clock);if(el)el.removeEventListener('click',onClick);el=null;R=null}});

window.__smath={LEVELS,MAKERS,db,get R(){return R},press,newRound};
})();
