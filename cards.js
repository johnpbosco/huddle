/* cards.js: player cards to collect. Packs, the pack-opening moment, the binder.
   Reaches the app only through window.HUD. Saved compactly in HUD.store('cards'):
     p  unopened packs     m  the XP mark that earns the next pack
     o  packs opened       c  {cardId: count}, cardId = ESPN id */
(()=>{
if(!window.HUD)return;
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const RN=['Common','Rare','Epic','Legendary'];
const RCOL=['#d6dde6','#7cbcff','#d19bff','#ffd75e'];
const GRP=[['QB','Quarterbacks'],['RB','Running Backs'],['WR','Wide Receivers'],['TE','Tight Ends'],['DL','Defensive Line'],['LB','Linebackers'],['DB','Secondary'],['K','Kickers']];
const SKILL={QB:1,RB:1,WR:1,TE:1};
/* the stars: a few of the league's best, plus the top starting QBs */
const LEG=new Set(['Josh Allen','Joe Burrow','Patrick Mahomes','Justin Herbert','Matthew Stafford','Jayden Daniels','Sam Darnold','Brock Purdy','Dak Prescott','Jared Goff',
 'Justin Jefferson',"Ja'Marr Chase",'Saquon Barkley','Jaxon Smith-Njigba','Micah Parsons','Myles Garrett','T.J. Watt','CeeDee Lamb','Christian McCaffrey','Travis Kelce',
 'Derrick Henry','Amon-Ra St. Brown','Bijan Robinson','Brock Bowers','Trey McBride','Devon Witherspoon','Nick Bosa','Malik Nabers','Jonathan Taylor','Kyle Hamilton','Ashton Jeanty']);
const POS={
 QB:['Quarterback','The quarterback is the leader of the offense. He calls the play, then throws the ball or hands it off.'],
 RB:['Running Back','The running back takes the handoff and runs. He finds a hole and bursts through it!'],
 FB:['Fullback','The fullback runs in front of the running back and blocks to make a path. Sometimes he runs the ball too.'],
 WR:['Wide Receiver','The wide receiver runs a route to get open. Then he catches the ball and runs!'],
 TE:['Tight End','The tight end has two jobs. He blocks like a big lineman and catches passes like a receiver.'],
 DT:['Defensive Tackle','The defensive tackle plays in the middle of the line. He pushes past blockers to stop the run.'],
 NT:['Nose Tackle','The nose tackle lines up right over the ball. He is big and strong and plugs up the middle.'],
 DE:['Defensive End','The defensive end rushes from the edge. His big goal is to sack the quarterback!'],
 OLB:['Outside Linebacker','The outside linebacker plays near the edge. He chases the QB and stops runs to the outside.'],
 ILB:['Inside Linebacker','The inside linebacker reads the play fast. He makes lots of tackles in the middle of the field.'],
 MLB:['Middle Linebacker','The middle linebacker is the leader of the defense. He calls the play and makes lots of tackles.'],
 CB:['Cornerback','The cornerback covers a wide receiver. He tries to knock the ball away or pick it off!'],
 FS:['Free Safety','The free safety plays deep. He is the last guy back and stops the long pass.'],
 SS:['Strong Safety','The strong safety plays closer to the line. He helps stop runs and covers tight ends.'],
 K:['Kicker','The kicker kicks field goals and extra points. One good kick can win the game!'],
 P:['Punter','The punter kicks the ball far away on fourth down, so the other team starts way back.']
};
const posOf=r=>POS[r[4]]||POS[r[1]]||[r[4]||r[1],'This player helps his team win!'];

/* ---------- the catalog: every player on every team, with a fixed rarity ---------- */
let CAT=null;
function catalog(){
 if(CAT)return CAT;
 const all=[],byId={},byTeam=[],gi=g=>{const k=GRP.findIndex(x=>x[0]==g);return k<0?9:k};
 for(let t=0;t<TEAMS.length;t++){
  const rows=ROS(t).slice().sort((a,b)=>gi(a[1])-gi(b[1])||a[3]-b[3]||(+a[2]||0)-(+b[2]||0));
  byTeam[t]=[];
  rows.forEach(r=>{
   const id=r[5]?String(r[5]):`t${t}-${r[2]}-${r[0].replace(/\W/g,'')}`;
   if(byId[id])return;
   const rar=LEG.has(r[0])?3:r[3]==1&&SKILL[r[1]]?2:r[3]==1?1:0;
   const c={id,t,r,rar};all.push(c);byId[id]=c;byTeam[t].push(c)});
 }
 return CAT={all,byId,byTeam};
}

/* ---------- saved state ---------- */
function st(){
 const s=HUD.store('cards'),xp=HUD.state().xp||0;
 if(!s.c)s.c={};
 if(s.m==null){s.p=(s.p||0)+1;s.o=s.o||0;s.m=xp-xp%100+100;HUD.save()} /* the free starter pack */
 return s;
}
/* idempotent: a pack is earned when XP passes the mark, and the mark moves past it */
function award(){
 const s=st(),xp=HUD.state().xp||0;let n=0;
 if(xp<s.m-100)s.m=xp-xp%100+100; /* XP was reset: start the count again, no free packs */
 while(xp>=s.m){s.p++;s.m+=100;n++}
 if(n)HUD.save();return n;
}
const have=id=>st().c[id]||0;

/* ---------- drawing a pack ---------- */
function rollRar(last){const x=Math.random();let r=x<.02?3:x<.12?2:x<.42?1:0;if(last&&r<1)r=1;return r}
function pickFrom(list){
 if(!list.length)return null;
 const a=list[Math.random()*list.length|0],b=list[Math.random()*list.length|0];
 return have(a.id)&&!have(b.id)?b:a; /* a gentle nudge toward cards he does not have yet */
}
function draw(team,starter){
 const C=catalog(),out=[],used=new Set();
 for(let k=0;k<5;k++){
  const gift=starter&&k==4,mine=gift||Math.random()<1/3;
  const want=gift?Math.max(2,rollRar(true)):rollRar(k==4);
  const base=(mine?C.byTeam[team]:C.all).filter(c=>!used.has(c.id));
  let c=null;
  for(let r=want;r>=0&&!c;r--)c=pickFrom(base.filter(x=>x.rar==r));
  for(let r=want+1;r<=3&&!c;r++)c=pickFrom(base.filter(x=>x.rar==r));
  if(!c)c=pickFrom(C.all.filter(x=>!used.has(x.id)));
  if(!c)continue;used.add(c.id);out.push(c);
 }
 return out.sort((a,b)=>a.rar-b.rar); /* save the best for last */
}

/* ---------- sound ---------- */
function A(){try{return HUD.audio()}catch(e){return null}}
function tone(f,t,d,type='triangle',v=.12){const ac=A();if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const now=()=>{const ac=A();return ac?ac.currentTime:0};
function rip(){const ac=A();if(!ac)return;try{const t=ac.currentTime,len=ac.sampleRate*.45|0,b=ac.createBuffer(1,len,ac.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)*(Math.random()<.35?1:.3);
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(1200,t);f.frequency.linearRampToValueAtTime(4200,t+.4);f.Q.value=.8;g.gain.value=.5;s.connect(f).connect(g).connect(ac.destination);s.start(t)}catch(e){}}
function flipSnd(){const t=now();tone(700,t,.06,'square',.05);tone(1100,t+.05,.07,'square',.04)}
/* filtered noise: a crowd, a roar, a camera shutter */
function noise(t,len,{f=900,q=.6,type='bandpass',v=.12,att=.4,shape}={}){const ac=A();if(!ac)return;try{const b=ac.createBuffer(1,ac.sampleRate*len|0,ac.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(shape?shape(i/d.length):1);
 const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(fl).connect(g).connect(ac.destination);s.start(t)}catch(e){}}
/* a brass note: two detuned saws through a low-pass that opens as it blows */
function brass(f,t,d,v=.06){const ac=A();if(!ac)return;try{const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=2;lp.frequency.setValueAtTime(500,t);lp.frequency.linearRampToValueAtTime(2600,t+.06);lp.frequency.exponentialRampToValueAtTime(1400,t+d);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.setValueAtTime(v,t+d*.7);g.gain.exponentialRampToValueAtTime(.001,t+d);lp.connect(g).connect(ac.destination);
 [-6,6].forEach(dt=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(lp);o.start(t);o.stop(t+d+.05)})}catch(e){}}
function chime(f,t,v=.12,d=1.1){tone(f,t,d,'sine',v);tone(f*2.76,t,d*.4,'sine',v*.25);tone(f*5.4,t,d*.2,'sine',v*.1)}
function pop(t){const ac=A();if(!ac)return;try{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(110,t+.09);g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.15)}catch(e){}}
function sparkle(t,n=10,len=.7){for(let i=0;i<n;i++)tone(2400+Math.random()*2400,t+Math.random()*len,.12,'sine',.035)}
function shutter(t){noise(t,.05,{f:3500,q:.7,v:.35,att:.002});noise(t+.07,.06,{f:2200,q:.7,v:.3,att:.002})}
function flash(){if(RM())return;const f=document.createElement('div');f.className='cd-flashx';document.body.appendChild(f);setTimeout(()=>f.remove(),900)}
/* one sound per rarity, each a clear step up from the last */
function revealSnd(r,c){const t=now()+.02;
 /* real recorded crowd and impacts under the synthesized chimes (sounds.js) */
 if(window.HUD&&HUD.sfx)try{HUD.sfx(['reward_common','reward_rare','reward_epic','reward_legendary'][Math.min(r,3)])}catch(e){}
 if(r==0){pop(t);chime(1047,t+.06,.1,.9);return}
 if(r==1){chime(1319,t,.13,1);chime(1760,t+.14,.13,1.3);sparkle(t+.2,10,.8);return}
 if(r==2){const N=[[392,.0,.12],[523,.12,.12],[659,.24,.12],[784,.36,.75]];N.forEach(([f,o,d])=>{brass(f,t+o,d,.055);brass(f/2,t+o,d,.03)});
  noise(t+.3,2.4,{f:1000,q:.5,v:.16,att:.5});sparkle(t+.4,8,.9);return}
 /* Legendary: fanfare, a roar and the camera flashes */
 const F=[[523,0,.16],[523,.18,.16],[523,.36,.16],[784,.54,.9],[659,1.5,.2],[784,1.72,1.4]];
 F.forEach(([f,o,d])=>{brass(f,t+o,d,.06);brass(f*1.5,t+o,d,.025);brass(f/2,t+o,d,.035)});
 [523,659,784,1047].forEach(f=>tone(f,t+1.72,1.6,'triangle',.03));
 noise(t+.2,4.2,{f:700,q:.4,v:.28,att:.9});noise(t+.5,3.4,{f:2000,q:.8,v:.08,att:.6});
 [0,.25,.4,.8,1.1,1.6].forEach((o,i)=>{shutter(t+o);setTimeout(flash,(o*1000)|0)});
 sparkle(t+.5,18,1.8);
 try{const S=HUD.state();if(S.tts&&c){const line='LEGENDARY! '+c.r[0]+'!';if(HUD.announcer)HUD.announcer(line);else if(HUD.speakRaw)HUD.speakRaw(line)}}catch(e){}
}

/* ---------- the card ---------- */
const SIL='<svg class="cd-sil" viewBox="0 0 100 80" aria-hidden="true"><circle cx="50" cy="28" r="15"/><path d="M18 80c2-20 14-30 32-30s30 10 32 30z"/></svg>';
const GEM=['<circle cx="8" cy="8" r="5"/>','<path d="M8 2l6 6-6 6-6-6z"/>','<path d="M8 1.5l1.9 4.2 4.6.5-3.4 3.1 1 4.5L8 11.5l-4.1 2.3 1-4.5-3.4-3.1 4.6-.5z"/>','<path d="M2 12h12l1-8-4 3-3-5-3 5-4-3z"/>'];
/* a photo that fails through ESPN's resizer gets one try at the plain file, then the silhouette shows */
window.__cdShotErr=img=>{if(!img.dataset.retry&&img.dataset.id){img.dataset.retry=1;img.src=`https://a.espncdn.com/i/headshots/nfl/players/full/${img.dataset.id}.png`}else img.remove()};
const gem=r=>`<svg viewBox="0 0 16 16" aria-hidden="true">${GEM[r]}</svg>`;
function cardHTML(c,o={}){
 const [city,name,p,s]=TEAMS[c.t],r=c.r,[pn,pd]=posOf(r),n=o.count||0,nm=r[0];
 const front=`<div class="cd-face cd-front">
   <div class="cd-top"><span class="cd-lw"><img class="cd-logo" src="${logoUrl(c.t,80)}" alt="" onerror="this.remove()"></span><span class="cd-num">#${esc(r[2])}</span></div>
   <div class="cd-pic">${SIL}<b class="cd-bign">${esc(r[2])}</b>${r[5]?`<img class="cd-shot" src="${shotUrl(r[5])}" alt="" data-id="${esc(r[5])}" onerror="__cdShotErr(this)">`:''}</div>
   <div class="cd-plate"><div class="cd-nm${nm.length>15?' cd-long':''}">${esc(nm)}</div><div class="cd-pos">${esc(r[4])} · ${esc(name)}</div></div>
   <span class="cd-gem">${gem(c.rar)}${RN[c.rar]}</span>${n>1?`<span class="cd-cnt">x${n}</span>`:''}${o.isNew?'<span class="cd-new">NEW!</span>':''}</div>`;
 const back=o.back=='full'?`<div class="cd-face cd-back cd-fullb"><div class="cd-fb">${fullBack(c,null,'load')}</div></div>`:o.back=='pack'?`<div class="cd-face cd-back cd-pback"><div class="cd-pbi"><b>HUDDLE</b><small>CARDS</small></div></div>`
  :`<div class="cd-face cd-back"><div class="cd-bk"><span class="cd-lw"><img class="cd-logo" src="${logoUrl(c.t,80)}" alt="" onerror="this.remove()"></span>
   <div class="cd-bpos">${esc(pn)}</div><p>${esc(pd)}</p><div class="cd-bmeta">${esc(nm)} · #${esc(r[2])}<br>${esc(city)} ${esc(name)}</div>${n?`<div class="cd-bown">You have ${n}</div>`:''}</div></div>`;
 return `<div class="cd-card cd-r${c.rar}${o.flip?' cd-flip':''}" data-cid="${esc(c.id)}" style="--tp:${p};--ts:${s}"${o.tap?` role="button" tabindex="0" aria-label="${esc(nm+', '+RN[c.rar])}"`:''}><div class="cd-in">${front}${back}</div></div>`;
}
function slotHTML(c){const r=c.r,[,,p]=TEAMS[c.t];
 return `<div class="cd-card cd-slot" style="--tp:${p}" aria-label="${esc(r[0])}, not found yet"><div class="cd-in"><div class="cd-face"><div class="cd-pic">${SIL}<b class="cd-bign">${esc(r[2])}</b></div><div class="cd-plate"><div class="cd-nm${r[0].length>15?' cd-long':''}">${esc(r[0])}</div><div class="cd-pos">${esc(r[4])} · Not found yet</div></div></div></div></div>`}


/* ---------- the real card back: bio, year-by-year stats, this season ---------- */
const SEASON=(()=>{const a=String((window.HD&&HD.asof)||new Date().toISOString().slice(0,10));const y=+a.slice(0,4),m=+a.slice(5,7);return m<3?y-1:y})();
const LGD={GP:'games played',CMP:'completions (passes caught)',ATT:'passes thrown',YDS:'yards',TD:'touchdowns',INTt:'interceptions (passes the defense caught)',
 CAR:'carries (runs)',REC:'catches',AVG:'average yards',LNG:'longest play',TKL:'tackles',SACK:'sacks (tackling the QB)',INTd:'interceptions (passes he caught)',
 PD:'passes he knocked away',FF:'fumbles he forced',FG:'field goals made-tried','FG%':'field goal percent',XPM:'extra points made',PTS:'points',PUNTS:'punts',
 IN20:'punts inside the 20',NET:'net yards per punt',RTG:'passer rating'};
/* [category, column index in ESPN's labels, heading, group, legend key] */
const SPEC={
 QB:[['passing',0,'GP','','GP'],['passing',1,'CMP','Passing','CMP'],['passing',4,'YDS','Passing','YDS'],['passing',6,'TD','Passing','TD'],['passing',7,'INT','Passing','INTt'],['rushing',2,'YDS','Rushing','YDS'],['rushing',4,'TD','Rushing','TD']],
 RB:[['rushing',0,'GP','','GP'],['rushing',1,'CAR','Rushing','CAR'],['rushing',2,'YDS','Rushing','YDS'],['rushing',4,'TD','Rushing','TD'],['receiving',1,'REC','Receiving','REC'],['receiving',3,'YDS','Receiving','YDS'],['receiving',5,'TD','Receiving','TD']],
 WR:[['receiving',0,'GP','','GP'],['receiving',1,'REC','Receiving','REC'],['receiving',3,'YDS','Receiving','YDS'],['receiving',4,'AVG','Receiving','AVG'],['receiving',5,'TD','Receiving','TD'],['receiving',6,'LNG','Receiving','LNG']],
 DEF:[['defensive',0,'GP','','GP'],['defensive',1,'TKL','Defense','TKL'],['defensive',4,'SACK','Defense','SACK'],['defensive',8,'INT','Defense','INTd'],['defensive',13,'PD','Defense','PD'],['defensive',5,'FF','Defense','FF']],
 K:[['kicking',0,'GP','','GP'],['kicking',1,'FG','Kicking','FG'],['kicking',2,'FG%','Kicking','FG%'],['kicking',8,'LNG','Kicking','LNG'],['kicking',9,'XPM','Kicking','XPM'],['kicking',11,'PTS','Kicking','PTS']],
 P:[['punting',0,'GP','','GP'],['punting',1,'PUNTS','Punting','PUNTS'],['punting',2,'AVG','Punting','AVG'],['punting',3,'LNG','Punting','LNG'],['punting',7,'IN20','Punting','IN20'],['punting',12,'NET','Punting','NET']]
};
const specKey=r=>r[4]=='P'?'P':r[1]=='K'?'K':r[1]=='QB'?'QB':r[1]=='RB'?'RB':r[1]=='WR'||r[1]=='TE'?'WR':'DEF';
/* the table as it will be drawn, so the cache holds only what the card shows */
function buildTable(r,st){
 const sp=SPEC[specKey(r)],cats={};(st&&st.categories||[]).forEach(c=>cats[c.name]=c);
 const ab=slug=>{const t=st&&st.teams&&st.teams[slug];return t&&t.abbreviation||String(slug||'').split('-').pop().slice(0,3).toUpperCase()};
 const rows={},order=[];
 sp.forEach(([cn,ix],j)=>{const c=cats[cn];if(!c)return;(c.statistics||[]).forEach(x=>{const y=x.season&&x.season.year;if(!y)return;const k=y+'|'+x.teamSlug;
  if(!rows[k]){rows[k]={y,a:ab(x.teamSlug),v:sp.map(()=>'-')};order.push(k)}const v=(x.stats||[])[ix];if(v!=null&&v!=='')rows[k].v[j]=v})});
 if(!order.length)return null;
 const list=order.map(k=>rows[k]).sort((a,b)=>a.y-b.y).slice(-6).map(o=>[o.y,o.a,...o.v]);
 let tot=null;if(sp.some(([cn])=>cats[cn]&&cats[cn].totals))tot=sp.map(([cn,ix])=>{const t=cats[cn]&&cats[cn].totals;return t&&t[ix]!=null?t[ix]:'-'});
 return {k:specKey(r),rows:list,tot};
}
function compact(a,st,r){
 const A=a&&a.athlete||{},ss=A.statsSummary||{};
 return {b:{h:A.displayHeight,w:A.displayWeight,age:A.age,dob:A.displayDOB,bp:A.displayBirthPlace,col:A.college&&A.college.name,dr:A.displayDraft||'',exp:A.displayExperience,deb:A.debutYear},
  sn:ss.displayName||'',sum:(ss.statistics||[]).slice(0,4).map(x=>[x.displayName,x.displayValue,x.rankDisplayValue||'']),tb:buildTable(r,st),ok:!!a};
}
/* its own localStorage key, never the synced store: {espnId: {t, d}}, 24 hours, about 300 players */
const IKEY='huddle.cardinfo',IMAX=300,IDAY=864e5;
function icRead(){try{return JSON.parse(localStorage.getItem(IKEY))||{}}catch(e){return {}}}
function icWrite(m){let ks=Object.keys(m);if(ks.length>IMAX){ks.sort((a,b)=>m[a].t-m[b].t).slice(0,ks.length-IMAX).forEach(k=>delete m[k])}
 for(let n=0;n<4;n++){try{localStorage.setItem(IKEY,JSON.stringify(m));return}catch(e){ks=Object.keys(m).sort((a,b)=>m[a].t-m[b].t);ks.slice(0,Math.ceil(ks.length/2)).forEach(k=>delete m[k])}}}
function icGet(id){const e=icRead()[id];return e||null}
function icPut(id,d){const m=icRead();m[id]={t:Date.now(),d};icWrite(m)}
const API='https://site.web.api.espn.com/apis/common/v3/sports/football/nfl/athletes/';
function getJ(u){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),9000);return fetch(u,{signal:ac.signal}).then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>clearTimeout(tm))}
const inflight={};
function loadInfo(c){const id=c.r[5];if(!id)return Promise.resolve(null);
 return inflight[id]=inflight[id]||Promise.all([getJ(API+id),getJ(API+id+'/stats')]).then(([a,st])=>{delete inflight[id];if(!a&&!st)return null;const d=compact(a,st,c.r);icPut(id,d);return d})}
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDob(s){const m=String(s||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m&&+m[2]>=1&&+m[2]<=12?`${MON[+m[2]-1]} ${+m[1]}, ${m[3]}`:(s||'')}
function fmtDraft(s){const m=String(s||'').match(/(\d{4}).*?Rd\s*(\d+).*?Pk\s*(\d+)(?:.*?\((\w+)\))?/);return m?`${m[1]} · Round ${m[2]}, Pick ${m[3]}${m[4]?' · '+m[4]:''}`:'Undrafted'}
function fmtRank(s){s=String(s||'');if(!s)return '';const t=/^Tied-/i.test(s);return (t?'Tied ':'')+s.replace(/^Tied-/i,'')+' in NFL'}
function fullBack(c,d,state){
 const r=c.r,[city,name]=TEAMS[c.t],[pn,pd]=posOf(r);
 const head=`<div class="cd-fh"><span class="cd-lw"><img class="cd-logo" src="${logoUrl(c.t,80)}" alt="" onerror="this.remove()"></span><div class="cd-fhn"><b>${esc(r[0])}</b><small>#${esc(r[2])} · ${esc(r[4])} · ${esc(city)} ${esc(name)}</small></div><span class="cd-yr">${SEASON}</span></div>`;
 const blurb=`<div class="cd-fpos"><b>${esc(pn)}</b> ${esc(pd)}</div>`;
 if(state=='load')return head+`<div class="cd-shim"><i style="height:26cqw"></i><i style="height:20cqw"></i><i style="height:6cqw"></i><i></i><i></i><i></i><i></i><i></i></div>`+blurb;
 if(!d)return head+`<div class="cd-off"><b>Connect to the internet to see stats</b>Stats and facts come from ESPN when you are online.</div>`+blurb;
 const b=d.b||{},bio=[['Height',b.h],['Weight',b.w],['Age',b.age],['Birthday',fmtDob(b.dob)],['Born',b.bp],['College',b.col],['Experience',b.exp],['Draft',d.ok?fmtDraft(b.dr):'']].filter(x=>x[1]!=null&&x[1]!=='');
 let html=head+(bio.length?`<dl class="cd-bio">${bio.map(([k,v])=>`<div${k=='Draft'?' class="w"':''}><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:'');
 if(d.sum&&d.sum.length)html+=`<div class="cd-sea"><div class="cd-seh">This season</div>${d.sum.map(([n,v,rk])=>`<div><b>${esc(v)}</b><span>${esc(String(n).toLowerCase())}</span>${rk?`<i>${esc(fmtRank(rk))}</i>`:''}</div>`).join('')}</div>`;
 const tb=d.tb;
 if(tb&&tb.rows.length){
  const sp=SPEC[tb.k],groups=[];sp.forEach(x=>{const g=groups[groups.length-1];if(g&&g[0]==x[3])g[1]++;else groups.push([x[3],1])});
  html+=`<table class="cd-st"><thead><tr><th colspan="2"></th>${groups.map(([g,n])=>`<th colspan="${n}" class="g">${esc(g)}</th>`).join('')}</tr><tr><th>Year</th><th>Team</th>${sp.map(x=>`<th>${esc(x[2])}</th>`).join('')}</tr></thead><tbody>`+
   tb.rows.map(row=>`<tr${row[0]==SEASON?' class="now"':''}>${row.map((v,i)=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')+
   (tb.tot?`<tr class="tot"><td colspan="2">Career</td>${tb.tot.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`:'')+`</tbody></table>`;
  const seen=new Set(),lg=[];sp.forEach(x=>{if(!seen.has(x[4])){seen.add(x[4]);lg.push(`<span><b>${esc(x[2])}</b> = ${esc(LGD[x[4]]||'')}</span>`)}});
  html+=`<div class="cd-lg">${lg.join('')}</div>`;
 }else html+=`<div class="cd-off"><b>No NFL stats yet</b>He has not played in an NFL game yet. Stay tuned!</div>`;
 return html+blurb;
}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.cd-hdr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center;padding:20px 22px;border-radius:24px;background:linear-gradient(135deg,var(--p),color-mix(in srgb,var(--p) 50%,#000));border:1px solid #ffffff1a;color:var(--pt);margin-bottom:16px}
.cd-hdr h2{font:800 clamp(30px,4vw,44px)/1 var(--cond);letter-spacing:.3px;margin-bottom:6px}
.cd-hdr p{margin:0 0 14px;opacity:.9;font-weight:600}
.cd-hdr .cd-go{min-height:56px;font:800 22px var(--cond);letter-spacing:.5px;padding:0 26px;background:var(--acc2);color:var(--acct);border:0}
.cd-bar{height:12px;border-radius:99px;background:#00000045;overflow:hidden;max-width:460px}
.cd-bar i{display:block;height:100%;border-radius:99px;background:var(--acc2)}
.cd-bar.lt{background:var(--bg2);max-width:none}
.cd-bar.lt i{background:var(--acc)}
.cd-packart{width:110px;flex:none;filter:drop-shadow(0 12px 22px #0008);border:0;background:none;padding:0;min-height:0}
.cd-packart svg{display:block;width:100%;height:auto}
button.cd-packart:active{transform:scale(.95)}
.cd-bob{animation:cdbob 2.2s ease-in-out infinite}
@keyframes cdbob{50%{transform:translateY(-6px) rotate(3deg)}}
.side button[data-v=cards]{position:relative}
.cd-nb{position:absolute;top:2px;right:12px;min-width:22px;height:22px;border-radius:99px;background:var(--bad);color:#fff;font:800 13px/22px Inter,system-ui,sans-serif;padding:0 6px;box-shadow:0 0 0 2px var(--bg2)}
.cd-nb[hidden]{display:none}
.cd-tot{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin-bottom:10px}
.cd-tot h3{font-size:22px;margin-inline-end:auto}
.cd-tot b{font:800 22px var(--cond)}
.cd-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:16px}
.cd-team{display:grid;justify-items:center;gap:6px;padding:14px 10px 12px;border-radius:18px;background:var(--card2);border:1px solid var(--line);height:auto;font-weight:700;text-align:center}
.cd-team.mine{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,var(--card2))}
.cd-tl{width:66px;height:66px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,color-mix(in srgb,var(--tp) 70%,transparent) 0,transparent 70%)}
.cd-tl img{width:60px;height:60px}
.cd-tn{font:800 20px/1 var(--cond);letter-spacing:.3px}
.cd-tc{font-size:14px;color:var(--mut)}
.cd-team .cd-bar{width:100%;height:7px;background:var(--bg)}
.cd-team .cd-bar i{background:var(--tp)}
.cd-team.mine .cd-bar i{background:var(--acc)}
.cd-team.full .cd-tc{color:var(--warn)}
.cd-thead{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.cd-thead img{width:60px;height:60px}
.cd-thead h2{font:800 34px/1 var(--cond);margin-inline-end:auto}
.cd-thead b{font:800 24px var(--cond)}
.cd-gh{font:800 17px var(--cond);letter-spacing:1.4px;text-transform:uppercase;color:var(--mut);margin:20px 0 8px}
.cd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
@media(max-width:500px){.cd-grid,.cd-teams{grid-template-columns:repeat(2,minmax(0,1fr))}.cd-packart{width:76px}}

/* the card: every size is in cqw so one card works from a binder slot to a full-screen reveal */
.cd-card{container-type:inline-size;width:100%;aspect-ratio:5/7;perspective:1200px;position:relative;-webkit-user-select:none;user-select:none;transition:transform .12s}
.cd-card[role=button]{cursor:pointer}
.cd-grid .cd-card[role=button]:active{transform:scale(.96)}
.cd-in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,1.3,.5,1)}
.cd-flip .cd-in{transform:rotateY(180deg)}
.cd-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:7cqw;overflow:hidden;display:flex;flex-direction:column;
 background:linear-gradient(160deg,color-mix(in srgb,var(--tp) 80%,#fff) 0,var(--tp) 45%,color-mix(in srgb,var(--tp) 55%,#000) 100%);
 border:3cqw solid var(--rc,#b9c2cf);box-shadow:0 2cqw 6cqw #0007,inset 0 0 0 .8cqw #0005;color:#fff}
.cd-back{transform:rotateY(180deg)}
.cd-r0{--rc:#aeb7c4}.cd-r1{--rc:#4da3ff}.cd-r2{--rc:#b56cff}.cd-r3{--rc:#ffc93c}
.cd-r3 .cd-front{border-color:#ffc93c;box-shadow:0 0 6cqw #ffc93c66,0 2cqw 6cqw #0007,inset 0 0 0 .8cqw #fff5}
.cd-r2 .cd-front{box-shadow:0 0 5cqw #b56cff55,0 2cqw 6cqw #0007,inset 0 0 0 .8cqw #0005}
.cd-r3 .cd-front::after,.cd-r2 .cd-front::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,#ffffff48 45%,transparent 60%);background-size:250% 100%;animation:cdshine 3.2s linear infinite;pointer-events:none;z-index:2}
.cd-r2 .cd-front::after{background-image:linear-gradient(115deg,transparent 35%,#ffffff26 45%,transparent 55%)}
@keyframes cdshine{from{background-position:150% 0}to{background-position:-100% 0}}
.cd-top{display:flex;align-items:center;justify-content:space-between;padding:3cqw 4cqw 0;height:17cqw;position:relative;z-index:1}
.cd-lw{width:14cqw;height:14cqw;border-radius:50%;background:#00000033;display:grid;place-items:center}
.cd-logo{width:12.5cqw;height:12.5cqw;display:block}
.cd-num{font:800 13cqw/1 var(--cond);text-shadow:0 .6cqw 0 #0008;color:#fff}
.cd-pic{flex:1;position:relative;margin:2cqw 4cqw 0;border-radius:5cqw 5cqw 0 0;overflow:hidden;background:radial-gradient(circle at 50% 38%,#ffffff45,#ffffff08 70%),linear-gradient(180deg,color-mix(in srgb,var(--ts,#fff) 35%,transparent),transparent);display:grid;place-items:end center}
.cd-sil{position:absolute;inset:auto 0 0 0;width:100%;height:68%;fill:#ffffff30}
.cd-bign{position:absolute;inset:0 0 50% 0;display:grid;place-items:center;font:800 32cqw/1 var(--cond);color:#ffffff22;letter-spacing:-1cqw}
.cd-shot{position:relative;width:120%;max-width:none;height:100%;object-fit:cover;object-position:50% 100%;display:block}
.cd-plate{position:relative;z-index:1;margin:0 4cqw;padding:3cqw 3cqw 9cqw;background:linear-gradient(180deg,#000b,#000e);border-radius:0 0 5cqw 5cqw}
.cd-nm{font:800 10.5cqw/1.02 var(--cond);letter-spacing:.2cqw;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cd-nm.cd-long{font-size:8.4cqw}
.cd-pos{font:700 6cqw/1.2 Inter,system-ui,sans-serif;opacity:.8;margin-top:.8cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cd-gem{position:absolute;left:0;right:0;bottom:3.2cqw;z-index:4;display:flex;justify-content:center;align-items:center;gap:1.2cqw;font:800 5.4cqw/1 Inter,system-ui,sans-serif;letter-spacing:.6cqw;text-transform:uppercase;color:var(--rc)}
.cd-gem svg{width:5.6cqw;height:5.6cqw;fill:currentColor}
.cd-cnt{position:absolute;top:19cqw;right:6cqw;z-index:4;background:#000c;color:#fff;font:800 8cqw/1 var(--cond);padding:1.4cqw 3cqw;border-radius:99px;border:.6cqw solid var(--rc)}
.cd-new{position:absolute;top:19cqw;left:5cqw;z-index:4;background:var(--bad);color:#fff;font:800 8cqw/1 var(--cond);padding:1.4cqw 3cqw;border-radius:99px;transform:rotate(-8deg);box-shadow:0 1cqw 3cqw #0007}
.cd-bk{flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;padding:6cqw 7cqw;gap:3cqw;background:repeating-linear-gradient(135deg,#ffffff08 0 4cqw,transparent 4cqw 8cqw),#0004}
.cd-bk .cd-lw{width:22cqw;height:22cqw;flex:none}.cd-bk .cd-logo{width:19cqw;height:19cqw}
.cd-bpos{font:800 11cqw/1 var(--cond);text-transform:uppercase;color:var(--rc)}
.cd-bk p{margin:0;font:600 6.6cqw/1.4 Inter,system-ui,sans-serif}
.cd-bmeta{margin-top:auto;font:700 5.4cqw/1.4 Inter,system-ui,sans-serif;opacity:.75}
.cd-bown{font:800 7cqw/1 var(--cond);background:#0006;padding:2cqw 4cqw;border-radius:99px}
.cd-pback{background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--acc) 30%,#0b1018) 0 5cqw,#0b1018 5cqw 10cqw);border-color:var(--acc);display:grid;place-items:center}
.cd-pbi{display:grid;place-items:center;align-content:center;gap:2cqw;width:60cqw;height:60cqw;border-radius:50%;background:#0b1018;border:2cqw solid var(--acc)}
.cd-pbi b{font:800 13cqw/1 var(--cond);letter-spacing:.6cqw;color:#fff}
.cd-pbi small{font:800 7cqw/1 var(--cond);letter-spacing:2cqw;color:var(--acc)}
.cd-slot .cd-face{background:var(--card2);border:2cqw dashed #ffffff26;box-shadow:none;color:var(--mut)}
.cd-slot .cd-pic{background:#ffffff06}
.cd-slot .cd-sil{fill:#ffffff14}.cd-slot .cd-bign{color:#ffffff12}
.cd-slot .cd-plate{background:none;padding-bottom:5cqw}
.cd-slot .cd-nm{opacity:.75}

/* the big card in the sheet */
.cd-big{width:min(460px,84vw,calc((92dvh - 170px)*5/7.6));margin:6px auto 0}
.cd-big .cd-card{aspect-ratio:5/7.6}
.cd-fullb{background:linear-gradient(180deg,color-mix(in srgb,var(--tp) 70%,#000),#0b1018 60%)}
.cd-fb{flex:1;overflow-y:auto;overflow-x:hidden;padding:2.8cqw 3.4cqw;display:flex;flex-direction:column;gap:1.9cqw;font:500 max(10px,3.1cqw)/1.3 Inter,system-ui,sans-serif;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.cd-fh{display:flex;align-items:center;gap:2.4cqw;padding-bottom:1.6cqw;border-bottom:.6cqw solid var(--ts,#fff)}
.cd-fh .cd-lw{width:12cqw;height:12cqw;flex:none;background:#fff1}.cd-fh .cd-logo{width:10.5cqw;height:10.5cqw}
.cd-fhn{flex:1;min-width:0;display:grid}
.cd-fhn b{font:800 max(15px,6.4cqw)/1 var(--cond);text-transform:uppercase;letter-spacing:.2cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cd-fhn small{font:600 max(10px,3cqw)/1.3 Inter,system-ui,sans-serif;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cd-yr{font:800 max(13px,5cqw)/1 var(--cond);background:var(--ts,#fff);color:var(--tp);padding:1cqw 2cqw;border-radius:1.6cqw;flex:none}
.cd-bio{display:grid;grid-template-columns:1fr 1fr;gap:.8cqw 3cqw;margin:0;padding:1.8cqw 2.8cqw;background:#ffffff0d;border:.4cqw solid #ffffff1c;border-radius:3cqw}
.cd-bio div{display:flex;gap:1.6cqw;align-items:baseline;min-width:0}.cd-bio .w{grid-column:1/-1}
.cd-bio dt{font-weight:800;color:var(--rc);text-transform:uppercase;font-size:max(9px,2.5cqw);letter-spacing:.2cqw;flex:none}
.cd-bio dd{margin:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cd-sea{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1.4cqw;background:color-mix(in srgb,var(--rc) 16%,transparent);border-radius:3cqw;padding:1.8cqw 2cqw}
.cd-seh{grid-column:1/-1;font:800 max(11px,3.4cqw)/1 var(--cond);letter-spacing:.5cqw;text-transform:uppercase;color:var(--rc)}
.cd-sea div{display:grid;align-content:start;text-align:center;line-height:1.15}
.cd-sea b{font:800 max(15px,5.6cqw)/1 var(--cond)}
.cd-sea span{font-size:max(9px,2.5cqw);font-weight:600;opacity:.85}
.cd-sea i{font-style:normal;font-size:max(9px,2.4cqw);font-weight:800;color:var(--warn);margin-top:.4cqw}
.cd-st{width:100%;border-collapse:collapse;table-layout:auto;font:600 max(9.5px,2.9cqw)/1.2 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.cd-st th,.cd-st td{padding:.75cqw .5cqw;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:clip}
.cd-st th{font-weight:800;color:var(--mut);font-size:max(8.5px,2.5cqw)}
.cd-st th.g{color:var(--rc);text-transform:uppercase;letter-spacing:.3cqw;border-bottom:.4cqw solid #ffffff22}
.cd-st tbody tr:nth-child(odd){background:#ffffff08}
.cd-st tr.now{background:color-mix(in srgb,var(--rc) 30%,transparent)!important;font-weight:800}
.cd-st tr.tot{border-top:.5cqw solid #ffffff44;font-weight:800}
.cd-lg{display:flex;flex-wrap:wrap;gap:.6cqw 2.4cqw;font-size:max(9px,2.5cqw);opacity:.85}
.cd-lg b{color:var(--rc)}
.cd-fpos{margin-top:auto;padding-top:1.4cqw;border-top:.4cqw solid #ffffff1c;font-size:max(10px,2.9cqw);line-height:1.35}
.cd-fpos b{color:var(--rc);text-transform:uppercase;font-size:max(9px,2.5cqw);letter-spacing:.3cqw;margin-right:1cqw}
.cd-off{display:grid;gap:1cqw;text-align:center;padding:5cqw 3cqw;background:#ffffff0a;border-radius:3cqw;font-weight:600}
.cd-off b{font:800 max(15px,5.2cqw)/1.1 var(--cond)}
.cd-shim{display:flex;flex-direction:column;gap:1.6cqw}
.cd-shim i{display:block;flex:none;height:5cqw;border-radius:2cqw;background:linear-gradient(90deg,#ffffff0d 0,#ffffff26 50%,#ffffff0d 100%) 0 0/200% 100%;animation:cdshim 1.1s linear infinite}
@keyframes cdshim{from{background-position:150% 0}to{background-position:-50% 0}}
.cd-flashx{position:fixed;inset:0;z-index:52;background:#fff;pointer-events:none;animation:cdflash .45s ease-out forwards}
@keyframes cdflash{from{opacity:.85}to{opacity:0}}
.cd-hint{text-align:center;color:var(--mut);font-weight:600;margin:14px 0 0!important}

/* pack opening */
.cd-ov{position:fixed;inset:0;z-index:45;display:grid;grid-template-rows:auto minmax(0,1fr) auto;justify-items:center;gap:8px;padding:calc(18px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));
 background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--p) 75%,#000) 0,#05070b 78%);color:#fff;overflow:hidden;animation:cdfade .3s}
@keyframes cdfade{from{opacity:0}}
.cd-msg{font:800 clamp(28px,4vw,42px)/1.1 var(--cond);letter-spacing:.4px;text-align:center;min-height:46px;padding:0 56px}
.cd-x{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;width:48px;height:48px;padding:0;border-radius:50%;font-size:26px;background:#ffffff1c;border:0;color:#fff}
.cd-stage{position:relative;display:grid;place-items:center;width:100%;min-height:0}
.cd-pack{position:relative;width:min(280px,58vw,calc((100dvh - 330px)*.6));aspect-ratio:3/5;border:0;padding:0;background:none;min-height:0;border-radius:18px}
.cd-pack:active{transform:scale(.98)}
.cd-pk,.cd-pt{position:absolute;left:0;right:0;border-radius:18px;border:4px solid var(--acc);
 background:linear-gradient(115deg,transparent 20%,#ffffff50 32%,transparent 44%) 0 0/300% 100%,linear-gradient(160deg,color-mix(in srgb,var(--p) 75%,#fff),var(--p) 45%,color-mix(in srgb,var(--p) 50%,#000));
 box-shadow:0 20px 60px #000a,inset 0 0 30px #0006;animation:cdfoil 2.4s linear infinite}
@keyframes cdfoil{from{background-position:120% 0,0 0}to{background-position:-120% 0,0 0}}
.cd-pk{top:16%;bottom:0;border-top:3px dashed #ffffffaa;border-top-left-radius:0;border-top-right-radius:0;display:grid;place-items:center;align-content:center;gap:10px}
.cd-pt{top:0;height:16%;border-bottom:0;border-bottom-left-radius:0;border-bottom-right-radius:0;transform-origin:100% 100%;transition:transform .55s cubic-bezier(.5,-.3,.7,1),opacity .55s}
.cd-pk img{width:50%;filter:drop-shadow(0 6px 10px #0008)}
.cd-pkw{font:800 clamp(32px,6vw,48px)/1 var(--cond);letter-spacing:2px;color:#fff;text-shadow:0 2px 0 #0007}
.cd-pkn{font:800 18px/1 var(--cond);letter-spacing:4px;color:var(--acc)}
.cd-wig{animation:cdwig 1.4s ease-in-out infinite}
@keyframes cdwig{0%,55%,100%{transform:rotate(0)}65%{transform:rotate(-4deg)}75%{transform:rotate(4deg)}85%{transform:rotate(-2deg)}}
.cd-pack.torn .cd-pt{transform:translate(60%,-120%) rotate(28deg);opacity:0}
.cd-pack.gone{transition:transform .45s cubic-bezier(.5,0,.8,.4),opacity .45s;transform:translateY(70vh) scale(.8);opacity:0}
.cd-cur{width:min(340px,64vw,calc((100dvh - 360px)*5/7));position:relative}
.cd-cur .cd-card{animation:cdin .45s cubic-bezier(.2,1.2,.4,1)}
@keyframes cdin{from{transform:translateY(-40vh) rotate(-12deg) scale(.6);opacity:0}}
.cd-glow{position:absolute;inset:-35%;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .4s}
.cd-cur.on .cd-glow{opacity:1}
.cd-g0{background:radial-gradient(circle,#ffffff22 0,transparent 60%)}
.cd-g1{background:radial-gradient(circle,#4da3ff99 0,transparent 62%)}
.cd-g2{background:radial-gradient(circle,#b56cffbb 0,transparent 62%);animation:cdpulse 1.4s ease-in-out infinite}
.cd-g3{background:repeating-conic-gradient(from 0deg,#ffc93ccc 0 6deg,#ffc93c00 6deg 30deg);-webkit-mask:radial-gradient(circle,#000 25%,transparent 70%);mask:radial-gradient(circle,#000 25%,transparent 70%);animation:cdspin 8s linear infinite}
@keyframes cdpulse{50%{transform:scale(1.08)}}
@keyframes cdspin{to{transform:rotate(360deg)}}
.cd-cur.cd-shake .cd-card{animation:cdshake .5s ease-in-out}
@keyframes cdshake{20%{transform:rotate(-5deg) scale(1.03)}40%{transform:rotate(5deg) scale(1.05)}60%{transform:rotate(-4deg) scale(1.06)}80%{transform:rotate(3deg) scale(1.04)}}
.cd-rlab{position:absolute;left:50%;bottom:-10px;transform:translate(-50%,100%);font:800 clamp(26px,4vw,36px)/1 var(--cond);letter-spacing:3px;text-transform:uppercase;white-space:nowrap;opacity:0;transition:opacity .3s .2s;text-shadow:0 0 18px currentColor}
.cd-cur.on .cd-rlab{opacity:1}
.cd-tray{display:flex;gap:10px;justify-content:center;align-items:end;min-height:110px;width:100%;max-width:760px;margin-top:40px}
.cd-tray>div{width:min(100px,17vw)}
.cd-tray .cd-card{animation:cdin2 .35s cubic-bezier(.2,1.2,.4,1)}
@keyframes cdin2{from{transform:translateY(-30vh) scale(1.6);opacity:0}}
.cd-end{grid-template-rows:auto minmax(0,1fr) auto}
.cd-end .cd-stage{display:none}
.cd-end .cd-bot{grid-row:2;align-self:center}
.cd-end .cd-tray{flex-wrap:wrap;align-content:center;align-self:center;max-width:1140px;gap:14px;margin:0}
.cd-end .cd-tray>div{width:min(200px,17.4vw,calc((100dvh - 250px)*5/7))}
@media(max-width:640px){.cd-end .cd-tray>div{width:min(150px,28vw)}}
.cd-acts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px;min-height:56px}
.cd-acts button{min-height:56px;font:800 22px var(--cond);letter-spacing:.5px;padding:0 26px}
.cd-acts .acc{background:var(--acc2);color:var(--acct)}
.cd-tap{font:600 16px Inter,system-ui,sans-serif;color:#ffffffb0;text-align:center;min-height:22px}
`;document.head.appendChild(css);

/* ---------- the screen ---------- */
const ICON='<rect x="3" y="6" width="11" height="15" rx="2" transform="rotate(-8 8.5 13.5)"/><rect x="10" y="3" width="11" height="15" rx="2"/><path d="M15.5 7.5l1 2 2 .2-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2-.2z"/>';
const PACKSVG=`<svg viewBox="0 0 120 170" aria-hidden="true"><defs><linearGradient id="cdpg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--p) 65%,#fff)"/><stop offset=".55" style="stop-color:var(--p)"/><stop offset="1" style="stop-color:#05070b"/></linearGradient></defs><rect x="6" y="6" width="108" height="158" rx="12" fill="url(#cdpg)" style="stroke:var(--acc)" stroke-width="4"/><path d="M6 32h108" stroke="#ffffffaa" stroke-width="2" stroke-dasharray="5 4"/><text x="60" y="98" text-anchor="middle" font-family="Barlow Condensed,system-ui" font-weight="800" font-size="27" fill="#fff" letter-spacing="1">HUDDLE</text><text x="60" y="120" text-anchor="middle" font-family="Barlow Condensed,system-ui" font-weight="800" font-size="14" style="fill:var(--acc)" letter-spacing="4">CARDS</text></svg>`;
let sec=null,binder=null;
function nb(){const b=document.querySelector('.side button[data-v="cards"]');if(!b)return;let s=b.querySelector('.cd-nb');if(!s){s=document.createElement('span');s.className='cd-nb';b.appendChild(s)}const p=st().p;s.textContent=p;s.hidden=!p;b.setAttribute('aria-label',p?`Cards, ${p} pack${p>1?'s':''} to open`:'Cards')}
function render(){
 if(!sec)return;const s=st(),C=catalog(),me=HUD.state().team,xp=HUD.state().xp||0;nb();
 const toNext=Math.max(1,s.m-xp),pct=Math.max(0,Math.min(100,100-toNext));
 const hdr=s.p?`<div class="cd-hdr"><div><h2>${s.p==1?'1 pack to open!':s.p+' packs to open!'}</h2><p>Five cards in every pack. Who will you get?</p><button class="cd-go" data-open>Open a pack</button></div><button class="cd-packart cd-bob" data-open aria-label="Open a pack">${PACKSVG}</button></div>`
  :`<div class="cd-hdr"><div><h2>Earn your next pack</h2><p>${toNext} more XP to go. Run drives, call games and do lessons!</p><div class="cd-bar"><i style="width:${pct}%"></i></div></div><div class="cd-packart" style="opacity:.5">${PACKSVG}</div></div>`;
 let body;
 if(binder==null){
  const order=[me,...TEAMS.map((_,i)=>i).filter(i=>i!=me)];
  let got=0,cards=0;const tot=C.all.length;C.all.forEach(c=>{const n=s.c[c.id]||0;if(n){got++;cards+=n}});
  body=`<div class="card"><div class="cd-tot"><h3>My Binder</h3><b>${got} / ${tot}</b><span class="mut">${cards} card${cards==1?'':'s'} in all</span></div><div class="cd-bar lt"><i style="width:${tot?got/tot*100:0}%"></i></div>
   <div class="cd-teams">${order.map(t=>{const L=C.byTeam[t],g=L.filter(c=>s.c[c.id]).length;
    return `<button class="cd-team${t==me?' mine':''}${g&&g==L.length?' full':''}" data-team="${t}" style="--tp:${TEAMS[t][2]}" aria-label="${esc(tn(t))}, ${g} of ${L.length}"><span class="cd-tl"><img src="${logoUrl(t,120)}" alt="" loading="lazy" onerror="this.remove()"></span><span class="cd-tn">${esc(tn(t))}</span><span class="cd-tc">${g} / ${L.length}</span><span class="cd-bar"><i style="width:${L.length?g/L.length*100:0}%"></i></span></button>`}).join('')}</div></div>`;
 }else{
  const t=binder,L=C.byTeam[t],g=L.filter(c=>s.c[c.id]).length;
  body=`<div class="card"><div class="cd-thead"><button data-back>‹ All teams</button><img src="${logoUrl(t,120)}" alt="" onerror="this.remove()"><h2>${esc(TEAMS[t][0]+' '+TEAMS[t][1])}</h2><b>${g} / ${L.length}</b></div>
   <div class="cd-bar lt"><i style="width:${L.length?g/L.length*100:0}%"></i></div>
   ${GRP.map(([k,lab])=>{const G=L.filter(c=>c.r[1]==k);if(!G.length)return '';
    return `<div class="cd-gh">${lab}</div><div class="cd-grid">${G.map(c=>s.c[c.id]?cardHTML(c,{count:s.c[c.id],tap:1}):slotHTML(c)).join('')}</div>`}).join('')}</div>`;
 }
 sec.innerHTML=`<div class="vh"><h1>Cards</h1></div>${hdr}${body}`;
}
function bigCard(id){
 const c=catalog().byId[id];if(!c)return;
 HUD.sheet(`<h2>${esc(c.r[0])}</h2><div class="cd-big">${cardHTML(c,{count:have(id),tap:1,back:'full'})}</div><p class="cd-hint">Tap the card to flip it</p>`,el=>{
  const cd=el.querySelector('.cd-card'),fb=el.querySelector('.cd-fb');let asked=false;
  const paint=(d,st)=>{if(fb.isConnected)fb.innerHTML=fullBack(c,d,st)};
  const fill=()=>{if(asked)return;asked=true;const e=c.r[5]&&icGet(c.r[5]);
   if(e)paint(e.d);
   if(!e||Date.now()-e.t>IDAY)loadInfo(c).then(d=>{if(d)paint(d);else if(!e)paint(null)})};
  const f=()=>{A();cd.classList.toggle('cd-flip');flipSnd();if(cd.classList.contains('cd-flip'))fill()};
  cd.onclick=f;cd.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();f()}}});
}

/* ---------- opening a pack ---------- */
let ov=null;
function openPack(){
 if(ov)return;const s=st();if(s.p<1)return;
 A();
 const me=HUD.state().team,starter=!s.o,cards=draw(me,starter);
 /* save first: closing halfway never loses a card */
 const isNew=cards.map(c=>!s.c[c.id]);
 cards.forEach(c=>s.c[c.id]=(s.c[c.id]||0)+1);s.p--;s.o=(s.o||0)+1;HUD.save();nb();
 ov=document.createElement('div');ov.className='cd-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Open a pack');
 ov.innerHTML=`<div class="cd-msg">${starter?'Your first pack! It is free!':'Tap the pack to rip it open!'}</div><button class="cd-x" aria-label="Close">×</button>
  <div class="cd-stage"><button class="cd-pack cd-wig" aria-label="Rip the pack open"><div class="cd-pt"></div><div class="cd-pk"><img src="${logoUrl(me,160)}" alt="" onerror="this.remove()"><span class="cd-pkw">HUDDLE</span><span class="cd-pkn">5 CARDS</span></div></button></div>
  <div class="cd-bot" style="width:100%"><div class="cd-tap">Tap the pack!</div><div class="cd-tray"></div><div class="cd-acts"></div></div>`;
 document.body.appendChild(ov);document.body.style.overflow='hidden';
 const $o=q=>ov.querySelector(q),msg=$o('.cd-msg'),stage=$o('.cd-stage'),tray=$o('.cd-tray'),acts=$o('.cd-acts'),tap=$o('.cd-tap');
 let i=-1,busy=false;
 const close=()=>{if(!ov)return;ov.remove();ov=null;document.body.style.overflow='';render()};
 $o('.cd-x').onclick=close;
 const W=ms=>new Promise(r=>setTimeout(r,RM()?Math.min(ms,60):ms));
 $o('.cd-pack').onclick=async e=>{
  if(busy)return;busy=true;const pk=e.currentTarget;A();rip();pk.classList.remove('cd-wig');pk.classList.add('torn');msg.textContent='';tap.textContent='';
  await W(550);pk.classList.add('gone');await W(420);busy=false;next()};
 function next(){
  if(!ov)return;i++;if(i>=cards.length)return finish();
  const c=cards[i];msg.textContent=`Card ${i+1} of ${cards.length}`;tap.textContent='Tap the card to flip it!';
  stage.innerHTML=`<div class="cd-cur"><div class="cd-glow cd-g${c.rar}"></div>${cardHTML(c,{back:'pack',flip:true,tap:1,isNew:isNew[i]})}<div class="cd-rlab" style="color:${RCOL[c.rar]}">${RN[c.rar]}!</div></div>`;
  const cur=stage.firstChild,cd=cur.querySelector('.cd-card');cd.setAttribute('aria-label',`Card ${i+1}. Tap to flip it`);cd.focus({preventScroll:true});
  let shown=false;
  const go=async()=>{
   if(busy||!ov)return;busy=true;
   if(!shown){
    tap.textContent='';
    if(c.rar>=2){cur.classList.add('cd-shake');tone(220,now(),.45,'sawtooth',.05);await W(520);cur.classList.remove('cd-shake')}
    flipSnd();cd.classList.remove('cd-flip');await W(300);cur.classList.add('on');revealSnd(c.rar,c);
    const [,,p,s2]=TEAMS[c.t];
    if(c.rar==3){HUD.confetti(p,'#ffc93c');setTimeout(()=>HUD.confetti('#ffc93c',s2),700)}else if(c.rar==2)HUD.confetti(p,s2);
    msg.textContent=c.rar==3?'WOW! A Legendary card!':c.rar==2?'An Epic card!':isNew[i]?'New card!':'Another one! It stacks.';
    cd.setAttribute('aria-label',`${c.r[0]}, ${RN[c.rar]}. Tap for the next card`);
    shown=true;await W(c.rar>=2?700:300);tap.textContent=i<cards.length-1?'Tap for the next card':'Tap to see your pack';
   }else{
    const m=document.createElement('div');m.innerHTML=cardHTML(c,{isNew:isNew[i]});tray.appendChild(m);busy=false;return next();
   }
   busy=false};
  cd.onclick=go;cd.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();go()}};
 }
 function finish(){
  ov.classList.add('cd-end');stage.innerHTML='';
  const best=Math.max(...cards.map(c=>c.rar)),nn=isNew.filter(Boolean).length;
  msg.textContent=nn?`${nn} new card${nn>1?'s':''} for your binder!`:'Nice pack!';
  tap.textContent='Tap a card to flip it';
  tray.innerHTML=cards.map((c,k)=>`<div>${cardHTML(c,{isNew:isNew[k],tap:1,count:st().c[c.id]})}</div>`).join('');
  tray.querySelectorAll('.cd-card').forEach(el=>el.onclick=()=>{el.classList.toggle('cd-flip');flipSnd()});
  const more=st().p;
  acts.innerHTML=(more?`<button class="acc" data-more>Open another (${more})</button>`:'')+`<button ${more?'':'class="acc"'} data-done>Put them in my binder</button>`;
  acts.querySelector('[data-done]').onclick=()=>{binder=null;close()};
  const mb=acts.querySelector('[data-more]');if(mb)mb.onclick=()=>{close();openPack()};
  if(best<2)HUD.confetti(TEAMS[me][2],TEAMS[me][3],80);
 }
}

/* ---------- wiring ---------- */
sec=HUD.addView({id:'cards',label:'Cards',icon:ICON,html:'',onShow:()=>render()});
sec.addEventListener('click',e=>{
 const t=e.target;
 if(t.closest('[data-open]'))return openPack();
 if(t.closest('[data-back]')){binder=null;render();scrollTo(0,0);return}
 const tm=t.closest('[data-team]');if(tm){binder=+tm.dataset.team;render();scrollTo(0,0);return}
 const cd=t.closest('.cd-card[data-cid]');if(cd)bigCard(cd.dataset.cid);
});
sec.addEventListener('keydown',e=>{if(e.key!='Enter'&&e.key!=' ')return;const cd=e.target.closest&&e.target.closest('.cd-card[data-cid]');if(cd){e.preventDefault();bigCard(cd.dataset.cid)}});
HUD.on('xp',()=>{const n=award();if(n){HUD.toast(`<b>New card pack!</b> Open it on the Cards screen.`);nb();if(!sec.hidden)render()}});
HUD.on('view',v=>{if(v=='cards')award()});
award();nb();
window.__cards={st,draw,catalog,openPack,award,bigCard,revealSnd};
})();
