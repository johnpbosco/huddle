/* filmroom.js: the Film Room (highlights, chalk talk, Coach's Corner, football words)
   and the "Coach says" card on Home. Reaches the app only through window.HUD. */
(function(){
if(!window.HUD||typeof PLAYS=='undefined')return;
const $=(s,r=document)=>r.querySelector(s);
const ST=()=>HUD.store('film');
const yt=q=>'https://www.youtube.com/@NFL/search?query='+encodeURIComponent(q);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dayNo=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const fmtDay=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})};
const GAMES=()=>(window.HD&&HD.games)||[];

/* ---------------- words ---------------- */
const SAYINGS=[
 'Win the next play.','Short memory. Big heart.','Do your job. Then help a friend.','Practice like it is game day.',
 'Eyes up. Feet fast.','Every yard counts.','A team is stronger than one star.','Mistakes help us learn. Fix it and go.',
 'Talk on defense. Loud is good.','Be where you are supposed to be.','Hustle is free.','Play hard until the whistle.',
 'Good teams cheer for each other.','Hold the ball like it is gold.','Know the down. Know the distance.','Be a good sport. Win or lose.',
 'Little things win big games.','Listen first. Then lead.','Take what the defense gives you.','Breathe. Then call the next play.',
 'Everybody runs to the ball.','Smart and fast beats just fast.','Be the first one up after every play.','Great coaches ask why.',
 'One play at a time.','Effort is a choice. Pick it.','High fives are part of the plan.','Bad plays happen. Bounce back.',
 'Look at the defense before the snap.','A punt is not a bad play.'];
const POS=[
 ['QB','Quarterback',['Look at the safeties before the snap. One deep or two deep?','Throw fast when they blitz.','Throw it where only your guy can catch it.','Fake the handoff all the way, even after the ball is gone.']],
 ['RB','Running back',['Two hands on the ball in a crowd.','Be patient. Let the hole open.','Follow your blockers. Then cut.','Block a blitzer to keep your QB safe.']],
 ['WR','Receiver',['Run your route the same way every time. The QB counts on it.','Catch with your hands, not your chest.','Watch the ball all the way into your hands.','Block for your friends on run plays.']],
 ['TE','Tight end',['You have two jobs: block and catch.','Find the open spot in a zone and sit in it.','Use your big body to keep the ball away from defenders.']],
 ['OL','O-line',['Low man wins. Bend your knees.','Hands inside. Feet moving.','Talk! Say who you will block.','Move together, like one big wall.']],
 ['DL','D-line',['Watch the ball. Go on the snap.','Use your hands. Keep blockers off your body.','Hands up when the QB throws.']],
 ['LB','Linebacker',['Watch the running back. He shows you where the play goes.','Fill the hole fast on a run.','On a pass, drop to your spot and watch the QB’s eyes.']],
 ['DB','Defensive back',['Never let anyone get behind you.','Watch the receiver’s hips. Hips do not lie.','When the ball is in the air, go get it.','Talk to your safety before every snap.']],
 ['K','Kicker',['Take the same steps every time.','Head down. Kick through the ball.','Forget the last kick. Make the next one.','Punters: kick it high so your team can run down and tackle.']]];
const SITS=[
 ['3rd and long','You need a lot of yards.',['Throw past the sticks. That is the first down line.','The defense may blitz. A screen can fool them.','Do not take a sack. A punt is better than a big loss.']],
 ['Red zone','Inside their 20-yard line.',['The field gets small. There is less room to throw deep.','Fades and slants work near the goal line.','Never throw a pick here. Kick the field goal if you must.']],
 ['Two-minute drill','Time is almost up!',['Hurry. No huddle.','Throw near the sideline. Run out of bounds to stop the clock.','No timeouts left? Spike the ball to stop the clock.']],
 ['4th down','Go for it, or kick?',['Ask two things: How many yards? Where are we?','Short yards near midfield? Lots of coaches go for it.','Far from their end zone? Punt and pin them deep.','In field goal range? Take the 3 points, unless you need 7.']]];

/* trick plays: players [x,dy,label,key], paths [points, 'run'|'ball'] in field units (x 0-533, dy<0 is downfield) */
const TRICKS=[
 {n:'Flea flicker',what:'The QB hands off. The running back runs, then tosses it BACK to the QB. The QB throws deep.',why:'The defense thinks run and runs forward. The receiver gets behind them.',
  pl:[[266,30,'QB',1],[266,70,'RB',1],[60,10,'WR',1],[470,10,'WR']],
  pa:[[[[266,30],[266,60]],'ball'],[[[266,70],[266,10]],'run'],[[[266,10],[266,36]],'ball'],[[[60,10],[60,-100],[120,-230]],'run'],[[[266,36],[120,-230]],'ball']]},
 {n:'Reverse',what:'The running back runs one way. A receiver runs the other way behind him and takes the ball.',why:'The whole defense chases the first runner. The other side is empty.',
  pl:[[266,30,'QB'],[266,70,'RB',1],[470,10,'WR',1],[60,10,'WR']],
  pa:[[[[266,30],[266,62]],'ball'],[[[266,70],[350,50]],'run'],[[[350,50],[344,48]],'ball'],[[[470,10],[400,44],[150,50],[70,-40],[60,-180]],'run']]},
 {n:'Halfback pass',what:'The QB tosses to the running back. He runs like it is a run play. Then he stops and throws deep!',why:'Defenders run up to tackle him. Now nobody is guarding the deep receiver.',
  pl:[[266,30,'QB'],[266,70,'RB',1],[470,10,'WR',1],[60,10,'WR']],
  pa:[[[[266,30],[400,60]],'ball'],[[[266,70],[400,60],[430,30]],'run'],[[[470,10],[470,-120],[400,-230]],'run'],[[[430,30],[400,-230]],'ball']]},
 {n:'Hook and lateral',what:'A receiver runs out and turns back to catch. A friend runs past him and gets a toss. Then he runs!',why:'Defenders tackle the catcher. The ball is already gone to a runner with speed.',
  pl:[[266,30,'QB'],[80,10,'WR',1],[170,18,'S',1],[470,10,'WR']],
  pa:[[[[80,10],[80,-130],[94,-112]],'run'],[[[266,30],[94,-112]],'ball'],[[[170,18],[150,-60],[130,-130],[90,-250]],'run'],[[[94,-112],[128,-138]],'ball']]},
 {n:'Fake punt',what:'It looks like a punt. But the ball is snapped to the up-back, and he runs for a first down.',why:'The defense gets ready to block a kick or catch a punt. Nobody gets ready for a run.',
  pl:[[266,90,'P'],[266,45,'UB',1],[60,10,'G'],[470,10,'G']],
  pa:[[[[266,10],[266,40]],'ball'],[[[266,45],[300,12],[310,-90]],'run'],[[[60,10],[60,-200]],'run'],[[[470,10],[470,-200]],'run']]}];

const WORDS=[
 ['Audible','The QB changes the play at the line by calling out a new one.'],
 ['Blitz','Extra defenders rush to sack the QB.'],
 ['Block','Using your body to keep a defender away from the ball carrier.'],
 ['Coverage','How the defense guards the receivers.'],
 ['Down','One play. You get 4 downs to go 10 yards.'],
 ['End zone','The area at each end. Get the ball in there to score a touchdown.'],
 ['Extra point','A short kick after a touchdown. It is worth 1 point.'],
 ['Fair catch','The punt returner waves his hand. He catches it and nobody can hit him.'],
 ['False start','A blocker moves before the snap. Back 5 yards.'],
 ['Field goal','Kicking the ball through the tall posts. It is worth 3 points.'],
 ['First down','You went 10 yards! You get 4 new downs.'],
 ['Flat','The short area near the sideline.'],
 ['Formation','Where the players line up before the snap.'],
 ['Fumble','A player drops the ball. Anyone can grab it.'],
 ['Gap','The space between two blockers. Runners run through gaps.'],
 ['Handoff','The QB hands the ball to a runner.'],
 ['Hash marks','Little lines in the middle of the field. The ball starts on or between them.'],
 ['Holding','Grabbing a player to stop him. It is a penalty.'],
 ['Huddle','The team gets close together to hear the play.'],
 ['Interception','The defense catches a pass. Now they have the ball. Also called a pick.'],
 ['Kickoff','A kick to start each half and after every score.'],
 ['Line of scrimmage','The line where the ball sits. Nobody can cross it before the snap.'],
 ['Man coverage','Each defender follows one receiver everywhere.'],
 ['Offside','A defender crosses the line before the snap. Back 5 yards.'],
 ['Onside kick','A short kickoff the kicking team tries to get back.'],
 ['Penalty','Breaking a rule. A flag is thrown and the team loses yards.'],
 ['Personnel','Which players are on the field. 11 means 1 running back and 1 tight end.'],
 ['Pick six','An interception run back for a touchdown.'],
 ['Play action','The QB fakes a handoff, then throws.'],
 ['Pocket','The safe space the blockers make around the QB.'],
 ['Punt','Kicking the ball far away on 4th down.'],
 ['Read','Looking at the defense to decide what to do.'],
 ['Red zone','Inside the other team’s 20-yard line.'],
 ['Route','The path a receiver runs.'],
 ['RPO','Run-pass option. The QB looks at one defender. Then he hands off or throws.'],
 ['Sack','Tackling the QB behind the line before he throws.'],
 ['Safety (player)','A defender who plays deep, far from the line.'],
 ['Safety (score)','Tackling the ball carrier in his own end zone. It is worth 2 points.'],
 ['Scramble','The QB runs around to get away from the rush.'],
 ['Screen','A short pass to a player with blockers in front of him.'],
 ['Seam','The open lane between two zone defenders.'],
 ['Shotgun','The QB stands a few steps back to get the snap.'],
 ['Slot','The receiver lined up inside, between the wide receiver and the line.'],
 ['Snap','The center hikes the ball to start the play.'],
 ['Spike','The QB throws the ball at the ground on purpose to stop the clock.'],
 ['Sticks','The first down markers on the sideline.'],
 ['Timeout','Stopping the clock. Each team gets 3 a half.'],
 ['Touchback','The ball goes into the end zone and nobody runs it out. The other team starts farther up the field.'],
 ['Touchdown','Getting the ball into the end zone. It is worth 6 points.'],
 ['Turnover','The other team gets the ball from a fumble or a pick.'],
 ['Two-point try','After a touchdown, run one play from close in. Score again for 2 points.'],
 ['Under center','The QB stands right behind the center to get the snap.'],
 ['Zone coverage','Each defender guards a space, not a person.']];

/* chalk talk concepts; the first play name found in PLAYS wins, and a concept with none is skipped */
const CHALK=[
 {id:'4v3',t:'Four Verticals vs Cover 3',names:['Four Verticals'],cov:'c3',w:['Four players run deep. Only three defenders play deep.','Watch the middle receivers split the deep zones.']},
 {id:'smash2',t:'Smash vs Cover 2',names:['Smash','Double Smash'],cov:'c2',w:['One receiver runs short. One runs a corner route.','Watch the corner route get open behind the cornerback.']},
 {id:'iz',t:'Inside Zone',names:['Inside Zone','Inside Zone Right'],cov:'c4',w:['All the blockers step the same way.','Watch the running back pick the open hole.']},
 {id:'scr',t:'Screen vs the blitz',names:['RB Screen','HB Screen','Screen','WR Screen','Tunnel Screen','Bubble Screen','Jailbreak Screen'],cov:'blitz',w:['Let the rushers come. Then pop a short pass over them.','Watch the blockers lead the way.']},
 {id:'sl0',t:'Slants vs the blitz',names:['Slants'],cov:'blitz',w:['Quick throw, before the rush gets there.','Watch the ball come out fast.']},
 {id:'mesh',t:'Mesh vs man',names:['Mesh','Spread Mesh'],cov:'man',w:['Two receivers cross close together.','Watch the defenders bump into traffic.']},
 {id:'cf3',t:'Curl Flats vs Cover 3',names:['Curl Flats'],cov:'c3',w:['One defender has to guard two receivers.','Watch who he picks. Throw to the other one.']},
 {id:'hit4',t:'Hitches vs Cover 4',names:['Hitches'],cov:'c4',w:['The defenders play way back. Short throws are open.','Watch the receivers stop and turn.']},
 {id:'pow',t:'Power O',names:['Power O','Power Right'],cov:'man',w:['A guard pulls and runs to the play side.','Watch him lead the running back through the hole.']},
 {id:'pa1',t:'Play Action Post vs Cover 1',names:['PA Post'],cov:'man',w:['The QB fakes a handoff first.','Watch the safety step up. The post goes over him.']}];
const findPlay=names=>{for(const n of names){const p=PLAYS.find(x=>x&&x.n&&x.n.toLowerCase()==n.toLowerCase());if(p)return p}return null};
const COVNAME=k=>(typeof COVL!='undefined'&&COVL[k]&&COVL[k].name)||k;

/* ---------------- drawing ---------------- */
function arrowHead(a,b,col){const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),s=16,p=[[b[0],b[1]],[b[0]-s*Math.cos(ang-.45),b[1]-s*Math.sin(ang-.45)],[b[0]-s*Math.cos(ang+.45),b[1]-s*Math.sin(ang+.45)]];return `<polygon points="${p.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}" style="fill:${col}"/>`}
const LINE=[222,244,266,288,310];
function fieldSVG(cls,inner){
 return `<svg class="${cls}" viewBox="0 -270 533 380" aria-hidden="true"><rect x="0" y="-400" width="533" height="600" fill="#1d5a2e"/>${[-250,-200,-150,-100,-50].map(y=>`<line x1="0" x2="533" y1="${y}" y2="${y}" stroke="#ffffff1c" stroke-width="2"/>`).join('')}<line x1="0" x2="533" y1="0" y2="0" stroke="#ffffff70" stroke-width="3"/>${inner}</svg>`}
function dot(x,y,lbl,hot){return `<g><circle cx="${x}" cy="${y}" r="17" style="fill:${hot?'var(--acc)':'#f3f6fa'};stroke:#0b1220;stroke-width:3"/>${lbl?`<text x="${x}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="800" font-family="Inter,sans-serif" style="fill:${hot?'var(--acct)':'#0b1220'}">${esc(lbl)}</text>`:''}</g>`}
function lineMen(){return LINE.map(x=>`<rect x="${x-9}" y="1" width="18" height="18" rx="4" style="fill:#c9d3df;stroke:#0b1220;stroke-width:2"/>`).join('')}
/* a play from PLAYS, drawn from its own formation and paths */
function playSVG(p){
 const F=FORMS[p.f];if(!F||!p.r)return '';const P={...F.p,...(p.pos||{})};let g='';
 for(const k in p.r){const st=P[k];if(!st)continue;const pts=[st,...(p.r[k]||[])].map(q=>[q[0],q[1]]);if(pts.length<2)continue;
  const hot=k==p.to||k==p.alt,col=hot?'var(--acc)':'#ffffffb0',end=pts[pts.length-1],short=!hot&&Math.hypot(end[0]-st[0],end[1]-st[1])<30;
  g+=`<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" style="stroke:${col}" stroke-width="${hot?7:4}" stroke-linecap="round" stroke-linejoin="round"${short?' stroke-opacity=".5"':''}/>`;
  if(!short)g+=arrowHead(pts[pts.length-2],end,col)}
 g+=lineMen();for(const k in P)g+=dot(P[k][0],P[k][1],k.length<3?k:'',k==p.to||k==p.alt);
 return fieldSVG('fr-dia',g)}
function trickSVG(t){
 let g=lineMen(),i=0;
 t.pa.forEach(([pts,kind])=>{const ball=kind=='ball',col=ball?'#ffd257':'#f3f6fa',d='M'+pts.map(q=>q.join(' ')).join(' L');
  g+=`<path class="${ball?'fr-ball':'fr-run'}" style="animation-delay:${(i*.7).toFixed(1)}s;stroke:${col}" d="${d}" pathLength="1" fill="none" stroke-width="${ball?5:6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  g+=`<g class="fr-ah" style="animation-delay:${(i*.7+.55).toFixed(2)}s">${arrowHead(pts[pts.length-2],pts[pts.length-1],col)}</g>`;i++});
 t.pl.forEach(([x,y,l,h])=>g+=dot(x,y,l,h));
 return fieldSVG('fr-dia fr-trk',g)}

/* ---------------- styles ---------------- */
const css=document.createElement('style');css.textContent=`
.fr-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}
.fr-tabs button{min-height:48px;font-size:16px;border-radius:14px;background:var(--card2);color:var(--mut)}
.fr-tabs button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:transparent}
.fr-pane{display:grid;gap:14px}
.fr-pane h2{font:800 26px/1.05 var(--cond);letter-spacing:.2px}
.fr-sub{margin:4px 0 12px;color:var(--mut);font-size:15px}
.fr-team{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:center;background:linear-gradient(135deg,var(--p),color-mix(in srgb,var(--p) 55%,#000));color:var(--pt);border-color:#ffffff1a}
.fr-team img{width:84px;height:84px;object-fit:contain}
.fr-team h2{color:inherit}
.fr-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
a.fr-btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px;border-radius:14px;font-weight:700;font-size:15px;text-decoration:none;background:var(--card2);color:var(--ink);border:1px solid var(--line)}
a.fr-btn.acc{background:var(--acc2);color:var(--acct);border-color:transparent}
.fr-team a.fr-btn{background:#ffffff1c;color:var(--pt);border-color:transparent}.fr-team a.fr-btn.acc{background:var(--acc2);color:var(--acct)}
a.fr-btn svg{width:18px;height:18px;flex:none}
.fr-wk{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}
.fr-wk .fr-wn{display:flex;align-items:center;gap:6px}
.fr-wk button{width:48px;padding:0;font-size:22px}
.fr-wk b{font:800 22px var(--cond);min-width:84px;text-align:center}
.fr-games{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:12px}
.fr-g{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:4px 10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--card2);border:1px solid var(--line);color:var(--ink);text-decoration:none;font-weight:600;font-size:15px;min-height:44px}
.fr-g img{width:30px;height:30px;object-fit:contain}
.fr-g b{font:800 20px var(--cond)}
.fr-g .w{opacity:.5}
.fr-g small{grid-column:1/-1;font-size:13px;color:var(--mut)}
a.fr-g small{color:var(--acc2);font-weight:700}
.fr-g.me{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.fr-g.soon{opacity:.75}
.fr-note{font-size:13px;color:var(--dim);margin:10px 0 0}
.fr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}
.fr-grid.fr-4{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}
@media(max-width:400px){.fr-grid{grid-template-columns:minmax(0,1fr)}}
.fr-ck{display:flex;flex-direction:column;gap:8px}
.fr-ck h3{font:800 22px/1.05 var(--cond)}
.fr-ck .fr-meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px;color:var(--mut)}
.fr-ck ul{margin:0;padding-left:18px;font-size:15px}
.fr-ck .fr-go{margin-top:auto;min-height:50px;font-size:16px}
.fr-done{color:var(--good);font-weight:700;font-size:13px}
.fr-dia{display:block;width:100%;height:auto;border-radius:14px;background:#1d5a2e;aspect-ratio:533/380}
.fr-quote{font:800 clamp(30px,5vw,46px)/1.05 var(--cond);letter-spacing:.2px;margin:4px 0 12px}
.fr-chips{display:flex;flex-wrap:wrap;gap:6px}
.fr-chips button{min-width:56px;min-height:48px}
.fr-chips button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:transparent}
.fr-tips{margin:12px 0 0;padding:0;list-style:none;display:grid;gap:8px}
.fr-tips li{padding:12px 14px;border-radius:12px;background:var(--card2);font-size:16px;display:flex;gap:10px;align-items:flex-start}
.fr-tips li::before{content:"";flex:none;width:10px;height:10px;border-radius:3px;background:var(--acc);margin-top:7px}
.fr-sit h3{font:800 22px/1.05 var(--cond)}
.fr-sit ul{margin:8px 0 0;padding-left:18px;font-size:15px;display:grid;gap:4px}
.fr-trk .fr-run{stroke-dasharray:1 1;animation:frdraw .7s ease-out both}
.fr-trk .fr-ball{stroke-dasharray:.035 .035;animation:frfade .5s ease-out both}
.fr-trk .fr-ah{animation:frfade .2s both}
@keyframes frdraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes frfade{from{opacity:0}}
.fr-key{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;color:var(--mut)}
.fr-key i{display:inline-block;width:22px;height:0;border-top:4px solid #f3f6fa;vertical-align:middle;margin-right:6px}
.fr-key i.b{border-top:4px dashed #ffd257}
.fr-trick p{margin:6px 0;font-size:15px}
.fr-trick .row{justify-content:space-between;margin-bottom:8px}
.fr-words{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:12px}
.fr-words div{background:var(--card2);border-radius:14px;padding:12px 14px}
.fr-words b{display:block;font:800 20px/1.1 var(--cond);color:var(--acc2);margin-bottom:3px}
.fr-words span{font-size:15px}
.fr-home{display:block;width:100%;margin-top:14px;text-align:left;padding:18px 20px;border-radius:var(--r);background:linear-gradient(120deg,color-mix(in srgb,var(--acc) 16%,var(--card)),var(--card));border:1px solid color-mix(in srgb,var(--acc) 45%,var(--line));min-height:44px;height:auto}
.fr-home small{display:block;font-size:12px;font-weight:800;letter-spacing:1.2px;color:var(--acc2);text-transform:uppercase}
.fr-home strong{display:block;font:800 clamp(26px,4vw,36px)/1.05 var(--cond);margin:4px 0 6px;color:var(--ink)}
.fr-home span{font-size:14px;color:var(--mut);font-weight:600}
@media(max-width:520px){.fr-tabs button{flex:1 1 40%;padding:0 10px}.fr-team{grid-template-columns:minmax(0,1fr)}.fr-team img{width:64px;height:64px}}
`;document.head.appendChild(css);

const ICON_YT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg>';
const link=(q,label,cls='')=>`<a class="fr-btn ${cls}" href="${esc(yt(q))}" target="_blank" rel="noopener">${ICON_YT}${esc(label)}</a>`;

/* ---------------- panes ---------------- */
function latestWeek(){const t=today(),g=GAMES().filter(x=>x[1]<=t);return g.length?Math.max(...g.map(x=>x[0])):(GAMES()[0]||[1])[0]}
function weekRange(){const w=GAMES().map(g=>g[0]);return w.length?[Math.min(...w),Math.max(...w)]:[1,1]}
function curWeek(){const st=ST(),[w0,w1]=weekRange();return st.wk!=null&&st.wk>=w0&&st.wk<=w1?st.wk:latestWeek()}
function gameTitle(g){return `${tn(g[2])} vs ${tn(g[3])} highlights week ${g[0]}`}
function paneWatch(){
 const t=HUD.state().team,[w0,w1]=weekRange(),wk=curWeek();
 const mine=GAMES().filter(g=>(g[2]==t||g[3]==t)&&g[4]!=null),last=mine[mine.length-1];
 const gs=GAMES().filter(g=>g[0]==wk);
 const tiles=gs.map(g=>{const f=g[4]!=null,aw=f&&g[4]>g[5],hw=f&&g[5]>g[4],me=g[2]==t||g[3]==t;
  const inner=`<img src="${logoUrl(g[2],60)}" alt="" onerror="this.style.visibility='hidden'"><span class="${hw?'w':''}">${esc(tn(g[2]))}</span><b class="${hw?'w':''}">${f?g[4]:''}</b><img src="${logoUrl(g[3],60)}" alt="" onerror="this.style.visibility='hidden'"><span class="${aw?'w':''}">${esc(tn(g[3]))}</span><b class="${aw?'w':''}">${f?g[5]:''}</b>`;
  return f?`<a class="fr-g${me?' me':''}" href="${esc(yt(gameTitle(g)))}" target="_blank" rel="noopener" aria-label="${esc(gameTitle(g))}">${inner}<small>Final · Watch highlights ›</small></a>`
   :`<div class="fr-g soon${me?' me':''}">${inner}<small>${esc(fmtDay(g[1]))} · Not played yet</small></div>`}).join('')||'<p class="mut">No games this week.</p>';
 const learn=[['Cover 2 explained','Cover 2'],['Cover 3 defense explained','Cover 3'],['Blitz explained','The blitz'],['Zone run explained','Zone runs'],['Screen pass','Screens'],['Best trick plays','Trick plays'],['Two minute drill','Two-minute drill'],['Goal line stand','Goal line stands'],['Best catches','Best catches'],['Game winning field goals','Big kicks']];
 return `<div class="card fr-team"><img src="${logoUrl(t,200)}" alt="" onerror="this.style.visibility='hidden'"><div><h2>${esc(tn(t))} highlights</h2><div class="fr-links">${link(tn(t)+' highlights','Watch the '+tn(t),'acc')}${last?link(gameTitle(last),'Last game: '+(last[3]==t?'vs ':'at ')+tn(last[3]==t?last[2]:last[3])):''}${link(tn(t)+' top plays','Top plays')}</div></div></div>
 <div class="card"><div class="fr-wk"><h2>Games by week</h2><div class="fr-wn"><button data-wk="-1" aria-label="Week before" ${wk<=w0?'disabled':''}>‹</button><b>Week ${wk}</b><button data-wk="1" aria-label="Week after" ${wk>=w1?'disabled':''}>›</button></div></div><div class="fr-games">${tiles}</div></div>
 <div class="card"><h2>Learn from the pros</h2><p class="fr-sub">Videos about how plays work.</p><div class="fr-links">${learn.map(([q,l])=>link(q,l)).join('')}</div>
 <p class="fr-note">Videos come from the NFL on YouTube. Ask a grown-up before you watch.</p></div>`}
function paneChalk(){
 const seen=ST().seen||{},items=CHALK.map(c=>({c,p:findPlay(c.names)})).filter(x=>x.p);
 return `<div><h2>Chalk talk</h2><p class="fr-sub">Our own plays. Read what to watch for. Then tap Watch it.</p></div><div class="fr-grid">${items.map(({c,p})=>`<div class="card fr-ck">
  <h3>${esc(c.t)}</h3><div class="fr-meta"><span>Play: <b style="color:var(--ink)">${esc(p.n)}</b></span><span class="cov">${esc(COVNAME(c.cov))}</span>${seen[c.id]?'<span class="fr-done">✓ Watched</span>':''}</div>
  ${playSVG(p)}<div><b style="font-size:13px;color:var(--mut)">WATCH FOR</b><ul>${c.w.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  <button class="acc fr-go" data-ck="${c.id}">Watch it</button></div>`).join('')}</div>`}
function sayingIdx(){return dayNo()%SAYINGS.length}
function paneCoach(){
 const st=ST(),pos=POS.find(p=>p[0]==st.pos)||POS[0],si=st.say!=null&&st.sayDay==dayNo()?st.say:sayingIdx();
 return `<div class="card"><small class="lbl" style="color:var(--acc2);font-weight:800;letter-spacing:1px">COACH SAYS</small><div class="fr-quote" id="frQuote">“${esc(SAYINGS[si%SAYINGS.length])}”</div><button id="frNext">Another one</button></div>
 <div class="card"><h2>Tips by position</h2><p class="fr-sub">Pick a spot on the field.</p><div class="fr-chips" role="group" aria-label="Positions">${POS.map(p=>`<button data-pos="${p[0]}" aria-pressed="${p==pos}" title="${esc(p[1])}">${p[0]}</button>`).join('')}</div>
  <h3 style="margin-top:14px;font:800 24px var(--cond)">${esc(pos[1])}</h3><ul class="fr-tips">${pos[2].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
 <div><h2>Big moments</h2><p class="fr-sub">What smart coaches think about.</p><div class="fr-grid fr-4">${SITS.map(s=>`<div class="card fr-sit"><h3>${esc(s[0])}</h3><p class="mut" style="margin:4px 0 0;font-size:14px">${esc(s[1])}</p><ul>${s[2].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div></div>
 <div><h2>Trick plays</h2><p class="fr-sub">Fool the defense! Use them once in a while, or the defense will know.</p>
  <div class="fr-key" style="margin-bottom:10px"><span><i></i>Player runs</span><span><i class="b"></i>Ball goes</span><span><b style="color:var(--acc)">●</b> Key players</span></div>
  <div class="fr-grid">${TRICKS.map((t,i)=>`<div class="card fr-trick"><div class="row"><h3 style="font:800 22px var(--cond)">${esc(t.n)}</h3><button data-replay="${i}" aria-label="Play ${esc(t.n)} again">↻ Again</button></div><div data-trk="${i}">${trickSVG(t)}</div><p>${esc(t.what)}</p><p class="mut"><b style="color:var(--ink)">Why it works:</b> ${esc(t.why)}</p></div>`).join('')}</div></div>`}
function paneWords(){
 return `<div class="card"><h2>Football words</h2><p class="fr-sub">Every word a coach needs.</p><input id="frFind" type="search" placeholder="Find a word" aria-label="Find a word" autocomplete="off"><div class="fr-words" id="frWords"></div></div>`}
function fillWords(el,q){q=(q||'').trim().toLowerCase();const ws=WORDS.slice().sort((a,b)=>a[0].localeCompare(b[0])).filter(w=>!q||w[0].toLowerCase().includes(q)||w[1].toLowerCase().includes(q));
 el.innerHTML=ws.map(w=>`<div><b>${esc(w[0])}</b><span>${esc(w[1])}</span></div>`).join('')||'<p class="mut">No word found. Try another one.</p>'}

const TABS=[['watch','Watch',paneWatch],['chalk','Chalk talk',paneChalk],['coach','Coach’s Corner',paneCoach],['words','Words',paneWords]];
let root=null;
function render(){
 if(!root)return;const tab=TABS.find(t=>t[0]==ST().tab)||TABS[0];
 root.innerHTML=`<div class="vh"><h1>Film Room</h1></div><div class="fr-tabs" role="tablist">${TABS.map(t=>`<button role="tab" data-tab="${t[0]}" aria-pressed="${t==tab}" aria-selected="${t==tab}">${t[1]}</button>`).join('')}</div><div class="fr-pane">${tab[2]()}</div>`;
 const wl=$('#frWords',root);if(wl){fillWords(wl,'');$('#frFind',root).oninput=e=>fillWords(wl,e.target.value)}}
function setTab(t){ST().tab=t;HUD.save();render();scrollTo(0,0)}

const ICON='<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M16 3v18M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4"/>';
root=HUD.addView({id:'film',label:'Film',icon:ICON,html:'',onShow:()=>render()});
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!root.contains(b))return;const st=ST();
 if(b.dataset.tab)return setTab(b.dataset.tab);
 if(b.dataset.wk){const [w0,w1]=weekRange();st.wk=Math.max(w0,Math.min(w1,curWeek()+ +b.dataset.wk));HUD.save();return render()}
 if(b.dataset.pos){st.pos=b.dataset.pos;HUD.save();return render()}
 if(b.id=='frNext'){const cur=st.say!=null&&st.sayDay==dayNo()?st.say:sayingIdx();st.say=(cur+1+Math.floor(Math.random()*(SAYINGS.length-1)))%SAYINGS.length;st.sayDay=dayNo();HUD.save();$('#frQuote',root).textContent=`“${SAYINGS[st.say]}”`;return}
 if(b.dataset.replay!=null){const i=+b.dataset.replay,box=$(`[data-trk="${i}"]`,root);if(box)box.innerHTML=trickSVG(TRICKS[i]);return}
 if(b.dataset.ck){const c=CHALK.find(x=>x.id==b.dataset.ck),p=c&&findPlay(c.names);if(!p)return;st.seen=st.seen||{};const first=!st.seen[c.id];st.seen[c.id]=1;HUD.save();
  HUD.goPlay(p,c.cov);if(first)setTimeout(()=>HUD.addXP(10,'Chalk talk: '+c.t),400)}
});

/* ---------------- Home card ---------------- */
function homeCard(){
 const home=document.getElementById('v-home');if(!home)return;let c=$('#frHome',home);
 if(!c){c=document.createElement('button');c.id='frHome';c.className='fr-home';c.type='button';home.appendChild(c);
  c.addEventListener('click',e=>{e.stopPropagation();ST().tab='coach';HUD.save();HUD.show('film')})}
 c.innerHTML=`<small>Coach says</small><strong>“${esc(SAYINGS[sayingIdx()])}”</strong><span>Tap for tips, trick plays and more ›</span>`}
homeCard();HUD.on('view',v=>{if(v=='home')homeCard()});
})();
