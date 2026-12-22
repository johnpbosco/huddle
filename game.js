/* game.js: Play a Game (a full game against the computer) and Season mode.
   1. Full game: coin toss, kickoffs, four quarters with a game clock, downs and distance,
      touchdowns, extra points and two-point tries, field goals, punts, turnovers, halftime,
      the two-minute warning, sudden-death overtime and a final box score.
      His offense runs on the Playbook field (HUD.goPlay, result from HUD.on('play')) or as
      a Quick Snap; the computer's offense runs against the defense he calls.
   2. Season: a 17-game schedule from the real divisions, standings, a 7-team-per-conference
      playoff bracket, the Big Game, a trophy case and season history.
   Reaches the app only through window.HUD. Saved in HUD.store('game') and HUD.store('season'). */
(function(){
'use strict';
if(!window.HUD)return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
let SIM=false;

/* ---------- engine access, defensively (engine.js is being expanded) ---------- */
const TM=()=>typeof TEAMS!=='undefined'?TEAMS:[];
const FM=()=>typeof FORMS!=='undefined'?FORMS:{};
const PL=()=>typeof PLAYS!=='undefined'?PLAYS:[];
const COVS=()=>{const k=typeof COVN!=='undefined'?Object.keys(COVN):[];const base=['c2','c3','c4','man','blitz'];const o=base.filter(c=>!k.length||k.includes(c));return o.length?o:base};
const covName=c=>(typeof COVN!=='undefined'&&COVN[c])||({c2:'Cover 2',c3:'Cover 3',c4:'Cover 4',man:'Cover 1 (man)',blitz:'Cover 0 blitz'})[c]||c;
const TN=i=>{try{return tn(i)}catch(e){return (TM()[i]||[])[1]||'Team'}};
const CITY=i=>(TM()[i]||[])[0]||'';
const AB=i=>{try{return ESPN[i].toUpperCase()}catch(e){return TN(i).slice(0,3).toUpperCase()}};
const LOGO=(i,w=100)=>{try{return logoUrl(i,w)}catch(e){return ''}};
const PC=i=>(TM()[i]||[])[2]||'#334';
const AC=i=>{try{return accOf(i)}catch(e){return (TM()[i]||[])[3]||'#ccc'}};
const ROSx=i=>(window.HD&&HD.ros&&HD.ros[i])||[];
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ORD=n=>['','1st','2nd','3rd','4th'][n]||n+'th';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const R=()=>Math.random();
const pickOne=a=>a[Math.random()*a.length|0];
const gauss=()=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const other=s=>s=='me'?'cpu':'me';
const LOS=400;
const S=()=>HUD.state();
const save=()=>{try{HUD.save()}catch(e){}};
const toast=h=>{if(SIM)return;try{HUD.toast(h)}catch(e){}};
function sfx(n){if(SIM)return;try{HUD.audio&&HUD.audio()}catch(e){}
 try{if(typeof HUD.sfx=='function'){HUD.sfx(n);return}}catch(e){}
 try{if(n=='horn')HUD.horn();else if(n=='whistle')HUD.whistle();else if(n=='roar'||n=='cheer'||n=='crowd')HUD.crowd()}catch(e){}}
function say(t){if(!t||SIM||!S().tts)return;try{if(HUD.announcer)HUD.announcer(t);else if(HUD.speakRaw)HUD.speakRaw(t)}catch(e){}}

/* ---------- league: divisions, ratings, names ---------- */
const DIV={AFC:[[3,19,21,24],[2,6,7,26],[12,13,14,30],[9,15,16,17]],NFC:[[8,23,25,31],[5,10,11,20],[1,4,22,29],[0,18,27,28]]};
const DN=['East','North','South','West'];
const confOf=t=>DIV.AFC.some(d=>d.includes(t))?'AFC':'NFC';
const divOf=t=>{for(const c in DIV)for(let i=0;i<4;i++)if(DIV[c][i].includes(t))return c+' '+DN[i];return ''};
let _RT=null;
function ratings(){if(_RT)return _RT;const pd=Array(32).fill(0),n=Array(32).fill(0);
 try{(window.HD&&HD.games||[]).forEach(g=>{const [,,a,h,sa,sh,ty]=g;if(sa==null||sh==null||sa===''||sh===''||(ty&&ty!='REG'))return;pd[a]+=sa-sh;pd[h]+=sh-sa;n[a]++;n[h]++})}catch(e){}
 return _RT=pd.map((v,i)=>v/(n[i]+3))}
function depth(t){let d={};try{d={...(realDepth(t)||{})}}catch(e){}const s=S();if(s.depth&&s.depth[t])d={...d,...s.depth[t]};return d}
const POSW={QB:'quarterback',RB:'running back',FB:'fullback',X:'receiver',Z:'receiver',S:'slot receiver',S2:'receiver',TE:'tight end',T2:'tight end',T3:'tight end'};
function nm(t,k){const d=depth(t);return d[k]||(k=='QB'?'the quarterback':`${TN(t)} ${POSW[k]||'player'}`)}
function defName(t,gs){const all=ROSx(t).filter(x=>gs.includes(x[1]));const top=all.filter(x=>+x[3]<=1);const L2=top.length?top:all;return L2.length?pickOne(L2)[0]:`the ${TN(t)} defense`}
function kicker(t){const k=ROSx(t).find(x=>x[1]=='K');return k?k[0]:`the ${TN(t)} kicker`}

/* ---------- plays ---------- */
const okPlay=p=>!!(p&&p.id!=null&&p.r&&p.f&&FM()[p.f]&&FM()[p.f].p&&(p.t=='run'||p.t=='pass'||p.t=='rpo')&&p.to);
const stockPlays=()=>PL().filter(okPlay);
function myPlays(){const out=stockPlays().slice();(S().mine||[]).forEach(p=>{if(okPlay(p))out.push(p)});return out}
const findPlay=id=>myPlays().find(p=>String(p.id)==String(id));
function routeDepth(p,k){k=k||p.to;const r=p.r&&p.r[k];if(!r||!r.length)return 0;let m=0;r.forEach(a=>{if(a[1]<m)m=a[1]});return Math.round(-m/10)}
const FIT={};
function fitv(p,c){const key=p.id+'|'+c;if(FIT[key]!=null)return FIT[key];let v=.5;try{v=fit(p,c);if(!isFinite(v))v=.5}catch(e){}return FIT[key]=v}
const isRun=p=>p.t=='run'||p.t=='rpo';

/* ---------- state ---------- */
const GS=()=>HUD.store('game');
const G=()=>GS().cur||null;
const SS=()=>HUD.store('season');
const SE=()=>SS().cur||null;
const newStat=()=>({py:0,ry:0,pa:0,pc:0,ra:0,fd:0,to:0,sk:0,td:0});
function newGame(o){
 const qlen=o.qlen||240;
 return {v:1,id:'gm'+Date.now(),t:{me:o.me,cpu:o.cpu},home:o.home||'me',diff:o.diff||'pro',qlen,q:1,clock:qlen,run:0,ph:'toss',
  pos:'me',ytg:75,down:1,dist:10,sc:{me:0,cpu:0},qs:{me:[0,0,0,0,0],cpu:[0,0,0,0,0]},to:{me:3,cpu:3},kick:'cpu',recv2:'cpu',warned:{},
  log:[],st:{me:newStat(),cpu:newStat()},pl:{},go4:false,ot:false,po:!!o.po,season:o.season||null,snap:null,last:null,covUse:{},free:false,xp:false,ts:Date.now()}}
function persist(){const g=G();if(g)g.ts=Date.now();save()}

/* ---------- log & stats ---------- */
function clk(s){s=Math.max(0,Math.round(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
const qLab=q=>q<=4?ORD(q):q==5?'OT':`${q-4}OT`;
function log(txt,o={}){const g=G();g.lc=(g.lc||0)+1;g.log.unshift({id:g.lc,q:g.q,c:g.clock,side:o.side||g.pos,txt,big:!!o.big,k:o.k||'',y:o.y});if(g.log.length>160)g.log.length=160;if(o.big)say(txt)}
function addPl(side,name,pos,f,n){const g=G();if(!name)return;const key=side+'|'+name;const p=g.pl[key]=g.pl[key]||{side,name,pos,ra:0,ry:0,rec:0,recy:0,pc:0,pa:0,py:0,td:0,int:0,sk:0};p[f]=(p[f]||0)+n}

/* ---------- the quick resolver (computer plays, Quick Snap, sims) ---------- */
function resolve(p,cov,off){
 const g=G(),oT=g.t[off],dT=g.t[other(off)],RT=ratings();
 let e=(RT[oT]-RT[dT])/24;const dm={rookie:.28,pro:0,allpro:-.16}[g.diff]||0;e+=off=='me'?dm:-dm;
 /* the defense gets wise to a play he keeps calling; a big lead makes the other team dig in */
 const l=lead();if(off=='me'){e-=Math.max(0,repeats(p)-1)*.035+(l>=21?.12:l>=14?.06:0)}else e+=l>=21?.16:l>=14?.08:0;
 const fv=fitv(p,cov),ytg=g.ytg;
 let t=p.t;if(t=='rpo')t=(cov=='blitz'||R()<.5)?'pass':'run';
 const who=t=='pass'?(p.t=='rpo'?(p.alt||p.to):p.to):p.to;
 if(t=='run'){let y=3.8+(fv-.5)*5+e*4+gauss()*3.3;if(R()<.07+Math.max(0,e)*.05)y+=8+R()*30;if(cov=='blitz'&&R()<.25)y+=R()<.5?-4:9;if(ytg<=3)y-=2.2;y=Math.round(Math.max(-4,y));
  if(R()<.013+(e<0?.008:0))return {kind:'fumble',yds:Math.min(y,ytg-1),pass:false,who};
  if(y>=ytg)return {kind:'td',yds:ytg,pass:false,who};
  return {kind:R()<.12?'oob':'tackle',yds:y,pass:false,who}}
 const dep=clamp(routeDepth(p,who)||6,1,32);
 if(R()<(cov=='blitz'?.11:.05)-e*.04)return {kind:'sack',yds:-(4+(R()*6|0)),pass:true,who:'QB'};
 if(R()<Math.max(.006,.022+(.5-fv)*.05+dep*.0012-e*.02))return {kind:'int',yds:0,air:Math.min(dep,ytg+5),pass:true,who};
 if(R()>clamp(.73-dep*.009+(fv-.5)*.4+e*.18-(ytg<=3?.2:0),.25,.9))return {kind:'inc',yds:0,pass:true,who};
 let y=Math.round(dep+(R()*5|0)+(R()<.13+Math.max(0,e)*.06?8+R()*25:0)+(cov=='blitz'&&R()<.3?10:0));
 if(y>=ytg)return {kind:'td',yds:ytg,pass:true,who};
 return {kind:R()<.18?'oob':'tackle',yds:y,pass:true,who}}

/* ---------- computer brains ---------- */
const SMART={rookie:.15,pro:.45,allpro:.7};
function cpuCov(p){const g=G(),cs=COVS(),r=R();
 if(p&&r<(SMART[g.diff]||.4))return cs.slice().sort((a,b)=>fitv(p,a)-fitv(p,b))[0];
 if(g.diff!='rookie'){if(g.dist>=8&&cs.includes('c4')&&R()<.5)return 'c4';if(g.dist<=2&&cs.includes('blitz')&&R()<.45)return 'blitz'}
 return pickOne(cs)}
function cpuPlay(){const g=G(),all=stockPlays();if(!all.length)return null;
 if(R()>({rookie:.3,pro:.7,allpro:.92}[g.diff]||.7))return pickOne(all);
 const late=g.q>=4&&g.clock<300,lead=g.sc.cpu-g.sc.me;
 let wp=.55;if(g.dist>=8)wp=.8;if(g.dist<=2)wp=.25;if(g.down==3&&g.dist>=5)wp=.88;if(g.ytg<=3)wp=.35;if(late&&lead<0)wp=.88;if(late&&lead>0)wp=.15;
 const wantPass=R()<wp,pool=all.filter(p=>wantPass?p.t=='pass':isRun(p));const P=pool.length?pool:all;
 let fav=null,mx=0;for(const c in g.covUse)if(g.covUse[c]>mx){mx=g.covUse[c];fav=c}
 const sc=p=>{let s=R()*.6;if(p.t=='pass'){const d=routeDepth(p);if(g.down>=3)s+=d>=g.dist?1:-.5;if(g.ytg<=12&&d>g.ytg+8)s-=.8;if(late&&lead<-8&&d>=15)s+=.6}
  if(fav&&g.diff=='allpro')s+=fitv(p,fav)*1.2;else if(fav&&g.diff=='pro')s+=fitv(p,fav)*.5;return s};
 return P.map(p=>[p,sc(p)]).sort((a,b)=>b[1]-a[1])[Math.random()*Math.min(3,P.length)|0][0]}
function coachCov(){const g=G();
 if(g.dist<=2)return ['blitz',`Only ${g.dist} to go. They will probably run it. Send the blitz and stuff them at the line!`];
 if(g.ytg<=10)return ['man',`They are close to your end zone. The field is short, so stick to every receiver like glue with man coverage.`];
 if(g.down>=3&&g.dist>=7)return ['c4',`${ORD(g.down)} and ${g.dist} is a long way. They have to throw deep. Cover 4 puts four defenders deep so nobody gets behind you.`];
 if(g.dist>=10&&g.down==1)return ['c3',`1st and 10. They could run or pass. Cover 3 is a great all-around call.`];
 return ['c2',`${ORD(g.down)} and ${g.dist}. Watch the short passes by the sideline. Cover 2 guards the flats.`]}
function coachPlay(list){const g=G(),need=g.ph=='pat2'?2:g.dist,ytg=g.ph=='pat2'?2:g.ytg;let best=null,bs=-9;
 for(const p of list){let s=R()*.3;const d=routeDepth(p);
  if(need<=2)s+=isRun(p)?1.2:(d<=6?.5:-.5);
  else if(g.down>=3&&need>=6)s+=p.t=='pass'?(d>=need&&d<=need+10?1.4:d>=need?.8:-.6):-1;
  else s+=p.t=='pass'?(d>=5&&d<=16?.7:.2):.6;
  if(ytg<=12&&p.t=='pass'&&d>ytg+8)s-=.8;if(s>bs){bs=s;best=p}}
 return best}
function coachPlayWhy(p){const g=G(),need=g.ph=='pat2'?2:g.dist;if(!p)return '';
 if(need<=2)return isRun(p)?`Short yardage: a strong run is a smart call.`:`A quick, short throw is hard to stop near the line.`;
 if(g.down>=3&&need>=6)return `${ORD(g.down)} and ${need}: you need a route that runs past the yellow first down line.`;
 return p.t=='pass'?`A medium pass keeps the defense guessing.`:`Run the ball to keep the defense honest.`}

/* ---------- clock ---------- */
function runoff(off){const g=G(),late=(g.q==2||g.q>=4)&&g.clock<=150,lead=g.sc[off]-g.sc[other(off)];
 if(late&&lead<0)return 12;if(g.q>=4&&lead>0)return 34;return 24}
function tick(sec){const g=G(),c0=g.clock;g.clock=Math.max(0,c0-sec);
 if((g.q==2||g.q==4)&&!g.warned[g.q]&&c0>120&&g.clock<=120){g.warned[g.q]=1;g.run=0;log('Two-minute warning! The clock stops. Time for some smart coaching.',{k:'warn'});toast('<b>Two-Minute Warning</b>');sfx('whistle');return true}return false}
/* before every snap: CPU timeouts, the runoff, the two-minute warning. false = no snap this time. */
function preSnap(){const g=G();if(g.ph!='snap'&&g.ph!='pat2')return true;if(g.ph=='pat2')return true;
 const late=(g.q==2||g.q>=4)&&g.clock<=120;
 if(g.run>0&&late&&g.to.cpu>0&&(g.sc.cpu<g.sc.me||(g.q==2&&g.pos=='cpu'))&&g.diff!='rookie'&&g.q>=2){g.to.cpu--;g.run=0;log(`Timeout, ${TN(g.t.cpu)}! They stop the clock at ${clk(g.clock)}.`,{side:'cpu',k:'to'});toast(`<b>Timeout, ${E(TN(g.t.cpu))}</b>`);say(`Timeout, ${TN(g.t.cpu)}.`)}
 if(g.run>0){const c0=g.clock;
  if((g.q==2||g.q==4)&&!g.warned[g.q]&&c0>120&&c0-g.run<=120){g.clock=120;g.run=0;g.warned[g.q]=1;log('Two-minute warning! The clock stops.',{k:'warn'});toast('<b>Two-Minute Warning</b>');sfx('whistle');persist();return false}
  g.clock=Math.max(0,c0-g.run);g.run=0;if(g.clock<=0){log('The clock runs out.',{k:'warn'});endQuarter();persist();return false}}
 return true}
function endQuarter(){const g=G();
 if(g.q==1||g.q==3){log(`End of the ${ORD(g.q)} quarter. ${TN(g.t.me)} ${g.sc.me}, ${TN(g.t.cpu)} ${g.sc.cpu}.`,{k:'q'});g.q++;g.clock=g.qlen;g.run=0;toast(`<b>End of the ${ORD(g.q-1)} Quarter</b>`);return}
 if(g.q==2){log(`Halftime! ${TN(g.t.me)} ${g.sc.me}, ${TN(g.t.cpu)} ${g.sc.cpu}. Each team gets 3 timeouts again.`,{k:'q'});g.q=3;g.clock=g.qlen;g.run=0;g.ph='half';g.to={me:3,cpu:3};g.kick=other(g.recv2);g.go4=false;sfx('horn');return}
 if(g.sc.me!=g.sc.cpu){finalize();return}
 if(g.q==4||g.po){g.q++;g.clock=g.qlen;g.run=0;g.ot=true;g.to={me:2,cpu:2};g.ph='toss';g.go4=false;log(g.q==5?'Tied after four quarters! We are going to OVERTIME. First team to score wins!':'Still tied! Another overtime period.',{k:'q',big:true});toast('<b>Overtime!</b>');sfx('roar');return}
 finalize()}
function checkClock(){const g=G();if(g.ph=='final')return;if(g.clock<=0&&g.ph!='pat'&&g.ph!='pat2'&&g.ph!='half'&&g.ph!='toss'&&g.ph!='tossWin')endQuarter()}

/* ---------- scoring ---------- */
function score(side,pts,why){const g=G();g.sc[side]+=pts;const qi=Math.min(g.q,5)-1;g.qs[side][qi]=(g.qs[side][qi]||0)+pts;
 if(g.ot&&pts>=2){log(`${TN(g.t[side])} win it in overtime!`,{side,big:true});finalize();return true}return false}
function touchdown(side,who,how){const g=G();g.st[side].td++;g.run=0;
 const team=TN(g.t[side]);log(`TOUCHDOWN ${team.toUpperCase()}! ${who} ${how}`,{side,big:true,k:'td'});
 if(side=='me'){sfx('roar');sfx('horn')}else{sfx('groan');toast(`<b>Touchdown, ${E(team)}.</b> Shake it off, Coach!`)}
 if(score(side,6))return;g.ph='pat';g.pos=side;
 if(side=='cpu')cpuPat()}
function safety(defSide){const g=G();log(`SAFETY! ${TN(g.t[defSide])} tackle them in the end zone for 2 points.`,{side:defSide,big:true,k:'sf'});g.run=0;toast('<b>Safety!</b> +2');if(score(defSide,2))return;g.ph='kick';g.kick=other(defSide);g.free=true}
function patDone(side){const g=G();g.ph='kick';g.kick=side;g.go4=false;checkClock()}
function cpuPat(){const g=G(),lead=g.sc.cpu-g.sc.me;const go2=g.diff!='rookie'&&g.q>=4&&[-2,-5,-10,1,5].includes(lead);
 if(go2){const ok=R()<.48;log(ok?`${TN(g.t.cpu)} go for two... and get it! +2.`:`${TN(g.t.cpu)} go for two... no good! Your defense stops them.`,{side:'cpu'});if(ok)score('cpu',2)}
 else{const ok=R()<.94;log(ok?`${kicker(g.t.cpu)} kicks the extra point. It's good.`:`${kicker(g.t.cpu)} misses the extra point!`,{side:'cpu'});if(ok)score('cpu',1)}
 patDone('cpu')}
function myKickPat(){const g=G(),ok=R()<.94;log(ok?`${kicker(g.t.me)} kicks the extra point. It's GOOD!`:`The extra point is NO GOOD! It bounces off the upright.`,{side:'me'});if(ok){score('me',1);sfx('cheer')}patDone('me');after()}
function twoPt(ok,who){const g=G();log(ok?`TWO-POINT TRY IS GOOD! ${who} gets in. +2!`:`The two-point try is stopped short.`,{side:'me',big:ok});if(ok){score('me',2);sfx('roar');toast('<b>Two points!</b>')}patDone('me')}

/* ---------- kicks ---------- */
function doKick(){const g=G(),K=g.kick,Rv=other(K);let txt;
 if(g.free){const st=30+(R()*15|0);g.ytg=100-st;txt=`${TN(g.t[K])} free kick after the safety. ${TN(g.t[Rv])} return it to their own ${st}.`;g.free=false}
 else if(R()<.012){g.pos=Rv;tick(12);const ret=nm(g.t[Rv],'RB');addPl(Rv,ret,'RB','td',1);touchdown(Rv,ret,'takes the kickoff ALL the way back! What a return!');persist();return}
 else if(R()<.62){g.ytg=75;txt=`${kicker(g.t[K])} boots it deep into the end zone. Touchback! ${TN(g.t[Rv])} start at their own 25.`}
 else{const st=12+(R()*30|0);g.ytg=100-st;txt=`${kicker(g.t[K])} kicks off. ${nm(g.t[Rv],'RB')} returns it to the ${st} yard line.`}
 g.pos=Rv;g.down=1;g.dist=10;g.ph='snap';g.go4=false;g.run=0;log(txt,{side:Rv,k:'kick'});sfx('boom');
 tick(5);
 checkClock();persist()}
function fieldGoal(side){const g=G(),d=g.ytg+17,pr=fgProb(d),ok=R()<pr,k=kicker(g.t[side]);tick(5);g.run=0;
 if(ok){log(`${k} lines up a ${d}-yard field goal... IT'S GOOD! +3 for the ${TN(g.t[side])}.`,{side,big:side=='me',k:'fg'});if(side=='me'){sfx('horn');toast(`<b>It's GOOD!</b> ${d}-yard field goal`)}else toast(`${E(TN(g.t[side]))} field goal from ${d}`);if(score(side,3))return;g.ph='kick';g.kick=side}
 else{log(`${k} tries a ${d}-yard field goal... NO GOOD! Wide ${R()<.5?'left':'right'}.`,{side,big:side=='cpu',k:'fgx'});toast(side=='me'?`No good from ${d}. So close!`:`<b>They missed!</b> Your ball.`);if(side=='me')sfx('groan');else sfx('cheer');g.pos=other(side);g.ytg=Math.min(80,100-(g.ytg+7));g.down=1;g.dist=10}
 g.go4=false;checkClock()}
const fgProb=d=>clamp(1.04-(d-20)*.0145,.04,.98);
function punt(side){const g=G(),net=clamp(38+Math.round(gauss()*7),22,60),land=g.ytg-net,o=other(side),p=ROSx(g.t[side]).find(x=>x[4]=='P');tick(9);g.run=0;
 const who=p?p[0]:`The ${TN(g.t[side])} punter`;let txt;
 if(land<=0){g.ytg=80;txt=`${who} punts it into the end zone. Touchback. ${TN(g.t[o])} start at their own 20.`}
 else{g.ytg=100-land;txt=`${who} punts it ${net} yards. ${TN(g.t[o])} take over at their own ${land}.`}
 g.pos=o;g.down=1;g.dist=Math.min(10,g.ytg);g.go4=false;log(txt,{side,k:'punt'});sfx('boom');checkClock()}
function cpuFourth(){const g=G(),d=g.ytg+17,lead=g.sc.cpu-g.sc.me,late=g.q>=4&&g.clock<300;
 if(g.diff=='rookie'){if(d<=45)return 'fg';return g.dist<=1&&R()<.3?'go':'punt'}
 if(late&&lead<-3)return 'go';if(late&&lead<0&&d<=52)return 'fg';
 if(g.dist<=1&&g.ytg<=55&&R()<(g.diff=='allpro'?.75:.45))return 'go';
 if(d<=52)return 'fg';if(g.ytg<=40&&g.dist<=3)return 'go';return 'punt'}

/* ---------- applying a play ---------- */
function apply(res,off){const g=G(),def=other(off),oT=g.t[off],dT=g.t[def],st=g.st[off];
 const qb=nm(oT,'QB'),who=res.who=='QB'?qb:nm(oT,res.who),pos=res.who;
 const y=res.yds|0,prevA=absA();g.prevA=prevA;let txt='',big=false;g.go4=false;
 const coach=res.cov?covNote(res):'';
 if(res.kind=='sack'){st.sk++;g.st[def].sk++;const by=defName(dT,['DL','LB']);addPl(def,by,'D','sk',1);txt=`SACK! ${by} gets through and drops ${qb} for a loss of ${-y}.`;big=true;tick(7);g.run=runoff(off);sfx(off=='me'?'groan':'roar')}
 else if(res.kind=='int'){st.pa++;st.to++;const by=defName(dT,['DB','LB']);addPl(off,qb,'QB','pa',1);addPl(off,qb,'QB','int',1);addPl(def,by,'D','int',1);
  const air=Math.max(0,res.air!=null?res.air:6),spot=g.ytg-air;tick(8);g.run=0;sfx(off=='me'?'groan':'roar');
  if(spot<=0){g.pos=def;g.ytg=80;g.down=1;g.dist=10;txt=`INTERCEPTED! ${by} picks off ${qb} in the end zone. Touchback.`}
  else{const ret=R()<.06?999:(R()*14|0),ny=100-spot-ret;g.pos=def;
   if(ny<=0){log(`INTERCEPTED! ${by} picks off ${qb}...`,{side:def,big:true,k:'int'});touchdown(def,by,'returns it all the way! Pick six!');addPl(def,by,'D','td',1);return endPlay(res,off,prevA)}
   g.ytg=ny;g.down=1;g.dist=Math.min(10,ny);txt=`INTERCEPTED! ${by} jumps the route and picks off ${qb}! ${ret?`He returns it ${ret} yards.`:''}`}
  big=true;toast(off=='me'?`<b>Interception.</b> Your defense has to step up!`:`<b>INTERCEPTION!</b> Great defense, Coach!`)}
 else if(res.kind=='fumble'){st.to++;st.ra++;st.ry+=Math.max(0,y);addPl(off,who,pos,'ra',1);addPl(off,who,pos,'ry',y);const by=defName(dT,['LB','DB','DL']);
  const spot=g.ytg-y;g.pos=def;g.ytg=clamp(100-spot,1,99);g.down=1;g.dist=Math.min(10,g.ytg);tick(8);g.run=0;
  txt=`FUMBLE! ${who} gets hit and the ball pops loose! ${by} recovers for the ${TN(dT)}!`;big=true;sfx(off=='me'?'groan':'roar');toast(off=='me'?'<b>Fumble!</b> They recovered.':'<b>FUMBLE!</b> Your defense has the ball!')}
 else if(res.kind=='inc'){st.pa++;addPl(off,qb,'QB','pa',1);const by=defName(dT,['DB']);txt=`${qb} throws for ${who}... incomplete! ${by} knocks it away.`;tick(6);g.run=0;g.down++}
 else{const passed=!!res.pass;
  if(passed){st.pa++;st.pc++;st.py+=y;addPl(off,qb,'QB','pa',1);addPl(off,qb,'QB','pc',1);addPl(off,qb,'QB','py',y);addPl(off,who,pos,'rec',1);addPl(off,who,pos,'recy',y)}
  else{st.ra++;st.ry+=y;addPl(off,who,pos,'ra',1);addPl(off,who,pos,'ry',y)}
  if(res.kind=='td'){tick(7);if(passed){addPl(off,qb,'QB','td',1)}addPl(off,who,pos,'td',1);
   const how=passed?`catches a ${y}-yard pass from ${qb}!`:`runs it in from ${y} yard${y==1?'':'s'} out!`;
   g.prevA=prevA;touchdown(off,who,how);if(off=='me'&&!res.field&&!SIM){setTimeout(()=>{try{HUD.celebrate(g.t.me,`${who} for the touchdown!`,who)}catch(e){}},250)}
   return endPlay(res,off,prevA,coach)}
  const dir=pickOne(['up the middle','around the edge','off the left side','off the right side']);
  if(passed)txt=y>=20?`${qb} launches it deep... CAUGHT by ${who}! A ${y}-yard bomb!`:`${qb} throws to ${who} for ${y} yard${y==1?'':'s'}.`;
  else txt=y>=15?`${who} breaks a tackle and he's loose! ${y} yards!`:y>0?`${who} runs ${dir} for ${y} yard${y==1?'':'s'}.`:y==0?`${who} is stopped at the line. No gain.`:`${who} is tackled behind the line. Loss of ${-y}.`;
  big=y>=20;if(big)sfx(off=='me'?'roar':'groan');
  if(res.kind=='oob'){txt+=' He steps out of bounds and the clock stops.';tick(7);g.run=0}else{tick(6);g.run=runoff(off)}
  g.ytg-=y;g.dist-=y;
  if(g.ytg>=100){log(txt,{side:off,big,k:res.kind,y});safety(def);return endPlay(res,off,prevA,coach)}
  if(g.dist<=0){g.down=1;g.dist=Math.min(10,g.ytg);st.fd++;txt+=' First down!'}else g.down++}
 if(res.kind=='sack'){g.ytg-=y;g.dist-=y;if(g.ytg>=100){log(txt,{side:off,big,k:res.kind,y});safety(def);return endPlay(res,off,prevA,coach)}g.down++}
 if(g.pos==off&&g.down>4&&g.ph=='snap'){txt+=` Turnover on downs! The ${TN(dT)} take over.`;g.pos=def;g.ytg=100-g.ytg;g.down=1;g.dist=Math.min(10,g.ytg);g.run=0;big=true}
 log(txt+(coach?' '+coach:''),{side:off,big,k:/Turnover on downs/.test(txt)?'downs':res.kind,y});
 return endPlay(res,off,prevA,coach)}
function endPlay(res,off,prevA){const g=G();g.prevA=prevA;checkClock();persist()}
function covNote(res){const g=G();if(!res.play||!res.cov)return '';const f=fitv(res.play,res.cov),cn=covName(res.cov);
 if(res.side=='cpu'){if(f<.3)return `Your ${cn} was a great call against that play!`;if(f>.8)return `That play was built to beat ${cn}.`}
 else{if(f>.8)return `They were in ${cn}, and your play was built to beat it. Smart call!`;if(f<.25)return `They were in ${cn}, a tough defense for that play.`}return ''}
const absA=()=>{const g=G();if(g.ph=='kick')return g.kick=='me'?35:65;return g.pos=='me'?100-g.ytg:g.ytg};

/* ---------- actions ---------- */
function after(){persist();render()}
function snapCpu(cov){const g=G();if(g.ph!='snap'||g.pos!='cpu')return;if(!preSnap())return after();
 g.covUse[cov]=(g.covUse[cov]||0)+1;
 if(g.down==4){const d=cpuFourth();if(d=='fg'){fieldGoal('cpu');return after()}if(d=='punt'){punt('cpu');return after()}log(`${TN(g.t.cpu)} are going for it on 4th down!`,{side:'cpu'})}
 const p=cpuPlay();if(!p){punt('cpu');return after()}
 sfx('whistle');const res=resolve(p,cov,'cpu');res.play=p;res.cov=cov;res.side='cpu';apply(res,'cpu');after()}
function snapQuick(p){const g=G();const pat=g.ph=='pat2';if(!pat&&(g.ph!='snap'||g.pos!='me'))return;if(!preSnap())return after();
 const cov=cpuCov(p);sfx('whistle');
 if(pat){const sv={ytg:g.ytg,down:g.down,dist:g.dist};g.ytg=2;g.dist=2;const res=resolve(p,cov,'me');Object.assign(g,sv);
  const who=res.who=='QB'?nm(g.t.me,'QB'):nm(g.t.me,res.who);twoPt(res.kind=='td',who);if(res.kind=='td')setTimeout(()=>{try{HUD.celebrate(g.t.me,`${who} for two!`,who)}catch(e){}},200);return after()}
 const res=resolve(p,cov,'me');used(p);res.play=p;res.cov=cov;res.side='me';apply(res,'me');after()}
function myFourth(ch){const g=G();if(g.ph!='snap'||g.pos!='me'||g.down!=4)return;if(ch=='go'){g.go4=true;return after()}if(!preSnap())return after();
 if(ch=='fg')fieldGoal('me');else punt('me');after()}
function simToMyBall(){let n=0;const g=G();
 while(n++<300){const h=G();if(!h||h.ph=='final'||h.ph=='toss'||h.ph=='tossWin'||h.ph=='half')break;
  if(h.ph=='pat'){if(h.pos=='cpu')cpuPat();else break;continue}
  if(h.ph=='kick'){if(h.kick=='me')break;doKick();continue}
  if(h.ph=='snap'&&h.pos=='cpu'){const c=R()<.6?coachCov()[0]:pickOne(COVS());snapCpuInner(c);continue}
  break}
 after()}
function snapCpuInner(cov){const g=G();if(!preSnap())return;g.covUse[cov]=(g.covUse[cov]||0)+1;
 if(g.down==4){const d=cpuFourth();if(d=='fg')return fieldGoal('cpu');if(d=='punt')return punt('cpu')}
 const p=cpuPlay();if(!p)return punt('cpu');const res=resolve(p,cov,'cpu');res.play=p;res.cov=cov;res.side='cpu';apply(res,'cpu')}
/* plays the rest of the game out with the coach's picks (used by "Sim to the End" and season sims) */
function simToEnd(){let n=0;SIM=true;try{simToEnd0()}finally{SIM=false}after()}
function simToEnd0(){let n=0;
 while(n++<900){const g=G();if(!g||g.ph=='final')break;
  if(g.ph=='toss'){doToss(R()<.5?'heads':'tails',true);continue}
  if(g.ph=='tossWin'){tossChoice('recv');continue}
  if(g.ph=='half'){g.ph='kick';continue}
  if(g.ph=='kick'){doKick();continue}
  if(g.ph=='pat'){if(g.pos=='cpu')cpuPat();else myKickPat0();continue}
  if(g.ph=='pat2'){g.ph='pat';continue}
  if(g.ph=='snap'){if(g.pos=='cpu'){snapCpuInner(R()<.6?coachCov()[0]:pickOne(COVS()));continue}
   if(g.down==4){const d=g.ytg+17;if(d<=50){if(preSnap())fieldGoal('me');continue}if(g.dist<=1&&g.ytg<=50){g.go4=true}else{if(preSnap())punt('me');continue}}
   if(!preSnap())continue;const L2=myPlays(),p=(TEST.pick?TEST.pick(L2):coachPlay(L2))||L2[0];const cov=cpuCov(p);const res=TEST.field?fieldRes(p,cov):resolve(p,cov,'me');if(!TEST.field)used(p);res.play=p;res.cov=cov;res.side='me';apply(res,'me');continue}
  break}
}
function myKickPat0(){const g=G(),ok=R()<.94;log(ok?`${kicker(g.t.me)} kicks the extra point. Good!`:`The extra point is no good.`,{side:'me'});if(ok)score('me',1);patDone('me')}
function doToss(call,quiet){const g=G();const side=R()<.5?'heads':'tails';const win=side==call;
 log(`Coin toss: ${TN(g.t.me)} call ${call}... it's ${side}! ${win?`${TN(g.t.me)} win the toss.`:`${TN(g.t.cpu)} win the toss.`}`,{side:win?'me':'cpu',k:'toss'});
 if(!quiet)toast(`It's <b>${side.toUpperCase()}</b>! ${win?'You win the toss!':'They win the toss.'}`);
 if(g.ot){const w=win?'me':'cpu';g.kick=other(w);g.ph='kick';log(`${TN(g.t[w])} will receive. Remember: first score wins!`,{side:w});return persist()}
 if(win){g.ph='tossWin';return persist()}
 log(`${TN(g.t.cpu)} defer. ${TN(g.t.me)} will get the ball first!`,{side:'cpu'});g.kick='cpu';g.recv2='cpu';g.ph='kick';persist()}
function tossChoice(c){const g=G();if(c=='recv'){g.kick='cpu';g.recv2='cpu';log(`${TN(g.t.me)} choose to receive.`,{side:'me'})}else{g.kick='me';g.recv2='me';log(`${TN(g.t.me)} choose to kick off. You get the ball first in the 2nd half.`,{side:'me'})}g.ph='kick';persist()}
/* his timeout: legal between plays on offense or defense. It stops the clock, saving the seconds
   that would run off before the next snap. If the clock is already stopped it is not used up. */
function myTimeout(){const g=G();if(!g||g.ph!='snap'||g.to.me<=0)return;
 if(g.run<=0){toast('The clock is already stopped. Save your timeout for later, Coach!');say('The clock is already stopped. Save your timeout for later.');return}
 const saved=g.run;g.to.me--;g.run=0;const team=TN(g.t.me);
 log(`Timeout, ${team}! The clock stops at ${clk(g.clock)}. That saved ${saved} seconds.`,{side:'me',k:'to'});
 toast(`<b>Timeout, ${E(team)}!</b> ${g.to.me} left this half`);say(`Timeout, ${team}!`);sfx('whistle');after()}
function finalize(){const g=G();if(g.ph=='final'&&g.xp)return;g.ph='final';g.run=0;
 const w=g.sc.me>g.sc.cpu?'me':g.sc.me<g.sc.cpu?'cpu':'tie';g.win=w;
 log(`FINAL: ${TN(g.t.me)} ${g.sc.me}, ${TN(g.t.cpu)} ${g.sc.cpu}. ${w=='me'?`The ${TN(g.t.me)} WIN!`:w=='cpu'?`The ${TN(g.t.cpu)} win this one.`:'It ends in a tie!'}`,{side:w=='cpu'?'cpu':'me',big:true,k:'final'});
 if(!g.xp){g.xp=true;try{HUD.addXP(w=='me'?60:w=='tie'?30:20,w=='me'?'Won a full game':w=='tie'?'Played a full game (tie)':'Played a full game')}catch(e){}
  if(w=='me'){sfx('horn');sfx('roar');try{HUD.confetti(PC(g.t.me),AC(g.t.me),260)}catch(e){}}
  const s=GS();s.hist=s.hist||[];s.hist.unshift({me:g.t.me,cpu:g.t.cpu,sm:g.sc.me,sc:g.sc.cpu,d:new Date().toISOString().slice(0,10),diff:g.diff});s.hist.length=Math.min(s.hist.length,30);
  if(g.season)recordSeasonGame(g)}
 persist()}

/* ---------- running his play on the Playbook field ---------- */
function snapField(p,draw){const g=G();const pat=g.ph=='pat2';if(!pat&&(g.ph!='snap'||g.pos!='me'))return;if(!pat&&!preSnap())return after();
 const s=S(),cov=cpuCov(p);HUD.fieldTune=fieldTune(p);
 g.snap={id:p.id,pat,cov,done:false,saved:{mode:s.mode,drive:{...(s.drive||{})},team:s.team}};
 s.mode='drive';s.drive={...(s.drive||{}),ytg:pat?2:g.ytg,down:pat?1:g.down,dist:pat?2:Math.min(g.dist,g.ytg),pts:g.sc.me};
 if(g.t.me!=s.team)s.team=g.t.me;
 persist();document.body.classList.add('gm-snap');snapBar();
 try{HUD.goPlay(p,cov);if(draw)startDraw()}catch(e){console.error(e);restoreSnap(true)}}
/* drawing his own play on the field: the Playbook's designer, run against the game's defense */
function startDraw(){const g=G();if(!g||!g.snap||g.snap.done)return;g.snap.draw=true;try{HUD.startEdit()}catch(e){console.error(e)}snapBar();try{$('#field').scrollIntoView({block:'center'})}catch(e){}}
function stopDraw(){const g=G();if(!g||!g.snap||g.snap.done)return;g.snap.draw=false;try{if(HUD.isEditing())HUD.stopEdit();const p=findPlay(g.snap.id);if(p)HUD.goPlay(p,g.snap.cov)}catch(e){console.error(e)}snapBar()}
function fieldBtn(){let b=$('.gm-fdraw');const box=$('#v-play .fieldbox');if(!b&&box){b=document.createElement('button');b.className='gm-fdraw';box.appendChild(b);b.addEventListener('click',()=>{const g=G();if(!g||!g.snap||g.snap.done)return;g.snap.draw?stopDraw():startDraw()})}
 if(!b)return;const g=G(),on=g&&g.snap&&g.snap.draw;b.classList.toggle('hide',!g||!g.snap||g.snap.done);b.textContent=on?'✓ Use the Play':'✏️ Draw It'}
function endDraw(){HUD.fieldTune=null;try{if(HUD.isEditing&&HUD.isEditing())HUD.stopEdit()}catch(e){}}
function restoreSnap(all){const g=G();if(all)endDraw();if(!g||!g.snap||!g.snap.saved)return;const s=S(),sv=g.snap.saved;s.mode=sv.mode;s.drive={...sv.drive};if(all){s.team=sv.team;g.snap=null;document.body.classList.remove('gm-snap')}save()}
function backToGame(){endDraw();const g=G();if(g&&g.snap){const sv=g.snap.saved;if(sv){const s=S();s.team=sv.team;if(!g.snap.done){s.mode=sv.mode;s.drive={...sv.drive}}}g.snap=null;persist()}
 document.body.classList.remove('gm-snap');clearTimeout(retT);if(curView!='game')HUD.show('game');else render()}
let retT=0,curView='home';
/* balance tests: TEST.field runs his offense through the real field sim, TEST.pick chooses his plays */
const TEST={field:false,pick:null};
function fieldRes(p,cov){const g=G();HUD.fieldTune=fieldTune(p);used(p);let d;try{d=HUD.fieldSim(p,cov,g.ytg)}finally{HUD.fieldTune=null}return toRes({kind:d.kind,yds:d.yds,call:'',play:p},p,cov)}
/* ---------- keeping games close ----------
   The field play is the same one he runs in Practice, so in a game the defense is tuned by the
   difficulty, gets wise to a play he keeps calling, and plays harder when he is way ahead. */
const TUNE={rookie:{sp:1,miss:.22,reach:1,intm:1,incm:1,deep:.008},pro:{sp:1.03,miss:.2,reach:1.06,intm:1.15,incm:1.06,deep:.01},allpro:{sp:1.07,miss:.16,reach:1.14,intm:1.35,incm:1.15,deep:.014}};
const playKey=p=>p.mine||!p.id||String(p.id).startsWith('draw')?'draw:'+p.t+':'+(p.to||''):String(p.id);
/* the defense remembers his last 8 calls */
function used(p){const g=G();g.recent=(g.recent||[]).concat(playKey(p)).slice(-8)}
function repeats(p){const g=G(),k=playKey(p);return (g.recent||[]).filter(x=>x==k).length}
function lead(){const g=G();return g.sc.me-g.sc.cpu}
function fieldTune(p){const g=G(),D=TUNE[g.diff]||TUNE.pro,a=Math.max(0,repeats(p)-1)*.03,l=lead(),rb=l>=21?.1:l>=14?.05:l<=-14?-.05:0;
 return {defSp:D.sp+a+rb,miss:clamp(D.miss-a-rb/2,.04,.3),reach:D.reach*(1+a*2+rb),intm:D.intm*(1+a*3+rb*2),incm:D.incm*(1+a*2+rb),deep:D.deep*(1+a*5+rb*3)}}
function toRes(d,p,cov){let kind=d.kind||'tackle',yds=Math.round(+d.yds||0);const call=d.call||'';
 const passed=p.t=='pass'||kind=='inc'||kind=='int'||(p.t=='rpo'&&/throw/i.test(call));
 const who=kind=='sack'?'QB':(/keeps it/i.test(call)?'QB':(p.t=='rpo'&&passed?(p.alt||p.to):p.to))||'RB';
 if(!['td','tackle','oob','down','inc','int','sack'].includes(kind))kind='tackle';if(kind=='down')kind='tackle';
 if(kind=='tackle'&&!passed&&R()<.012)kind='fumble';
 return {kind,yds:kind=='inc'||kind=='int'?0:yds,pass:passed,who,field:true,air:routeDepth(p,who),play:p,cov,side:'me'}}
HUD.on('play',d=>{const g=G();if(!g||!g.snap||g.snap.done)return;
 const p=d&&d.play||findPlay(g.snap.id)||{};const call=d&&d.call||'';let kind=d&&d.kind||'tackle',yds=Math.round(+(d&&d.yds)||0);
 const passed=p.t=='pass'||kind=='inc'||kind=='int'||(p.t=='rpo'&&/throw/i.test(call));
 let who=kind=='sack'?'QB':(/keeps it/i.test(call)?'QB':(p.t=='rpo'&&passed?(p.alt||p.to):p.to))||'RB';
 if(!['td','tackle','oob','down','inc','int','sack'].includes(kind))kind='tackle';if(kind=='down')kind='tackle';
 if(kind=='tackle'&&!passed&&R()<.012)kind='fumble';
 restoreSnap(false);g.snap.done=true;HUD.fieldTune=null;used(p);
 if(g.snap.pat){const nmw=who=='QB'?nm(g.t.me,'QB'):nm(g.t.me,who);twoPt(kind=='td',nmw)}
 else{const res={kind,yds:kind=='inc'||kind=='int'?0:yds,pass:passed,who,field:true,air:routeDepth(p,who),play:p,cov:g.snap.cov,side:'me'};apply(res,'me')}
 persist();snapBar(true);
 const t0=Date.now();clearTimeout(retT);const wait=()=>{const c=$('#cele');if(curView!='play'){return}if((c&&!c.hidden)||Date.now()-t0<2600){retT=setTimeout(wait,300);return}backToGame()};retT=setTimeout(wait,600)});
HUD.on('view',v=>{curView=v;const g=G();if(v!='play'&&g&&g.snap){backToGameQuiet()}if(v!='play')document.body.classList.remove('gm-snap')});
function backToGameQuiet(){endDraw();const g=G();if(!g||!g.snap)return;const sv=g.snap.saved,s=S();if(sv){s.team=sv.team;if(!g.snap.done){s.mode=sv.mode;s.drive={...sv.drive}}}g.snap=null;persist()}
function snapBar(done){setTimeout(fieldBtn,0);let b=$('#gm-snapbar');if(!b){b=document.createElement('div');b.id='gm-snapbar';document.body.appendChild(b);b.addEventListener('click',e=>{if(e.target.closest('[data-gm-back]'))backToGame();else if(e.target.closest('[data-gm-draw]'))startDraw();else if(e.target.closest('[data-gm-undraw]'))stopDraw()})}
 const g=G();if(!g)return;const p=g.snap&&findPlay(g.snap.id);
 b.innerHTML=`${miniBug(g)}<div class="gm-sbmsg">${done?`<b>${E(g.last&&g.last.kind=='td'?'TOUCHDOWN!':(g.log[0]||{}).txt||'')}</b><small>Back to the game in a moment…</small>`:(g.snap&&g.snap.draw?`<b>${g.snap.pat?'Two-point try! ':''}Draw your play!</b><small>Touch a player and drag your finger to draw his route. Then tap <b>Hike!</b></small>`:`<b>${g.snap&&g.snap.pat?'Two-point try! ':''}Your call: ${E(p?p.n:'')}</b><small>Tap <b>Hike!</b> under the field to run it, or draw it your way.</small>`)}</div>${done?'':g.snap&&g.snap.draw?'<button data-gm-undraw>Use the Play</button>':'<button data-gm-draw>✏️ Draw It</button>'}<button data-gm-back class="${done?'acc':''}">${done?'Back to Game':'Change Play'}</button>`}

/* ---------- styles ---------- */
const css=document.createElement('style');
css.textContent=`
.gm-wrap{max-width:1100px;margin:0 auto}
.gm-tabs{margin-bottom:14px}
.gm-h2{font:800 30px/1.05 var(--cond);letter-spacing:.3px;margin:4px 0 10px}
.gm-h3{font:800 22px/1.1 var(--cond);letter-spacing:.3px;margin:18px 0 8px}
.gm-sub{color:var(--mut);font-size:15px;margin:0 0 12px}
.gm-card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px;margin-bottom:14px}
.gm-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.gm-btn{min-height:52px;font-size:17px;font-weight:800;border-radius:14px;padding:0 20px}
.gm-big{min-height:64px;font-size:22px;font-family:var(--cond);letter-spacing:.5px;flex:1}
.gm-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:330px;overflow:auto;padding:4px}
.gm-teams button{height:auto;min-height:88px;padding:8px 4px;display:grid;justify-items:center;gap:4px;font-size:13px;background:var(--card2)}
.gm-teams button img{width:44px;height:44px;object-fit:contain}
.gm-teams button[aria-pressed=true]{background:var(--card3);border-color:var(--acc);box-shadow:inset 0 0 0 2px var(--acc)}
.gm-vs{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:center;text-align:center;margin:8px 0 14px}
.gm-vs img{width:96px;height:96px;object-fit:contain}
.gm-vs b{display:block;font:800 28px/1 var(--cond);margin-top:6px}
.gm-vs .gm-at{font:800 26px var(--cond);color:var(--mut)}
/* scoreboard bug */
.gm-bug{position:sticky;top:0;z-index:6;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);border-radius:20px;overflow:hidden;border:1px solid #ffffff22;box-shadow:0 14px 34px -18px #000;margin-bottom:12px;background:#0b0f14}
.gm-side{display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(135deg,var(--tp),color-mix(in srgb,var(--tp) 55%,#000));color:#fff;position:relative;min-width:0}
.gm-side.r{flex-direction:row-reverse;text-align:right}
.gm-side img{width:54px;height:54px;object-fit:contain;filter:drop-shadow(0 2px 4px #0008);flex:none}
.gm-side .gm-tn{font:800 22px/1 var(--cond);letter-spacing:.5px;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-side .gm-sc{font:800 58px/1 var(--cond);margin-inline-start:auto;text-shadow:0 2px 0 #0006;min-width:60px;text-align:center}
.gm-side.r .gm-sc{margin-inline-start:0;margin-inline-end:auto}
.gm-side .gm-mid{min-width:0}
.gm-tos{display:flex;gap:4px;margin-top:6px}.gm-side.r .gm-tos{justify-content:flex-end}
.gm-tos i{width:16px;height:5px;border-radius:3px;background:#ffffff33}.gm-tos i.on{background:var(--ta)}
.gm-poss{display:inline-block;width:20px;height:12px;margin:0 4px;vertical-align:1px;background:#8b4513;border-radius:50%;border:1.5px solid #fff;visibility:hidden}
.gm-poss.on{visibility:visible}
.gm-ctr{display:grid;place-content:center;text-align:center;padding:8px 16px;background:#0b0f14;color:#fff;min-width:150px}
.gm-ctr .gm-qc{font:800 30px/1 var(--cond);letter-spacing:1px}
.gm-ctr .gm-qc span{color:var(--warn)}
.gm-ctr .gm-dd{font:800 20px/1.1 var(--cond);color:#ffd84d;margin-top:4px;letter-spacing:.5px}
.gm-ctr .gm-on{font-size:13px;color:#c9d2de;font-weight:700}
.gm-run{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--good);margin-left:6px;vertical-align:4px;animation:gmPulse 1s infinite}
@keyframes gmPulse{50%{opacity:.25}}
@media(max-width:620px){.gm-side img{width:34px;height:34px}.gm-side .gm-sc{font-size:40px;min-width:40px}.gm-side .gm-tn{font-size:15px}.gm-ctr{min-width:96px;padding:6px 8px}.gm-side .gm-full{display:none}.gm-side .gm-abbr{display:none}.gm-cv{min-height:0}.gm-plays{grid-template-columns:repeat(2,minmax(0,1fr))}.gm-big{font-size:18px}.gm-ctr .gm-qc{font-size:22px}.gm-ctr .gm-dd{font-size:15px}.gm-side{padding:8px;gap:6px}}
/* field strip */
.gm-field{border-radius:16px;overflow:hidden;border:1px solid var(--line);margin-bottom:12px;background:#1d5a2e}
.gm-field svg{display:block;width:100%;height:auto}
#gm-ballg{transition:transform .9s cubic-bezier(.3,.8,.3,1)}
.gm-last{font:800 30px/1.05 var(--cond);letter-spacing:.3px;margin:0 0 6px}
.gm-last.td{color:var(--warn)}
.gm-lastt{font-size:17px;line-height:1.45;margin:0 0 14px}
/* play cards */
.gm-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px;-webkit-overflow-scrolling:touch}
.gm-chips button{flex:none;min-height:44px;font-size:14px}
.gm-chips button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:transparent}
.gm-plays{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.gm-pc{height:auto;padding:8px;text-align:left;display:grid;gap:6px;background:var(--card2);border-radius:14px;position:relative}
.gm-pc svg{width:100%;height:auto;background:#1a4a2b;border-radius:10px;display:block}
.gm-pc b{font-size:15px;line-height:1.15}
.gm-pc small{color:var(--mut);font-size:12px;line-height:1.3}
.gm-pc .gm-rt{position:absolute;top:12px;left:12px;font-size:11px;font-weight:800;background:#000a;color:#fff;border-radius:6px;padding:2px 6px}
.gm-pc .gm-star{position:absolute;top:12px;right:12px;font-size:11px;font-weight:800;background:var(--warn);color:#111;border-radius:6px;padding:2px 6px}
.gm-pc[aria-pressed=true]{border-color:var(--acc);box-shadow:inset 0 0 0 3px var(--acc);background:var(--card3)}
.gm-go{position:sticky;bottom:8px;z-index:4;display:flex;gap:10px;margin-top:12px;padding:10px;background:color-mix(in srgb,var(--card) 92%,transparent);backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:18px}
.gm-abbr{display:none}
.gm-covs{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}
.gm-cv{height:auto;min-height:140px;padding:12px;text-align:left;display:grid;gap:6px;align-content:start;background:var(--card2);border-radius:16px;position:relative}
.gm-cv b{font:800 22px/1 var(--cond);letter-spacing:.3px}
.gm-cv small{color:var(--mut);font-size:13px;line-height:1.35}
.gm-cv svg{width:100%;height:46px}
.gm-cv.gm-rec{border-color:var(--warn);box-shadow:inset 0 0 0 2px var(--warn)}
.gm-tip{background:var(--card2);border-radius:14px;padding:12px 14px;margin:0 0 12px;font-size:16px;line-height:1.45;border-left:5px solid var(--warn)}
.gm-dec{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:12px}
.gm-dec button{min-height:76px;font-size:19px;font-weight:800;display:grid;place-content:center;gap:2px;height:auto;padding:10px}
.gm-dec button small{font-size:13px;font-weight:600;color:var(--mut)}
.gm-tools{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
.gm-tools button{min-height:48px}
.gm-feed{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.gm-feed li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:start;padding:10px 12px;border-radius:12px;background:var(--card2);font-size:15px;line-height:1.4}
.gm-feed li.big{background:color-mix(in srgb,var(--warn) 14%,var(--card2));font-weight:700}
.gm-feed li img{width:28px;height:28px;object-fit:contain}
.gm-feed .gm-t{font-size:12px;color:var(--mut);font-weight:700;display:block}
.gm-box{width:100%;border-collapse:collapse;font-size:15px}
.gm-box th,.gm-box td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:center}
.gm-box th:first-child,.gm-box td:first-child{text-align:left}
.gm-box th{color:var(--mut);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.4px}
.gm-box img{width:24px;height:24px;vertical-align:-6px;margin-right:6px;object-fit:contain}
.gm-final{text-align:center;padding:22px;border-radius:22px;background:linear-gradient(135deg,var(--tp),color-mix(in srgb,var(--tp) 50%,#000));color:#fff;margin-bottom:14px}
.gm-final h2{font:800 46px/1 var(--cond);letter-spacing:1px}
.gm-final .gm-fs{font:800 78px/1 var(--cond);margin:10px 0}
.gm-final img{width:80px;height:80px;object-fit:contain;vertical-align:middle;margin:0 14px}
.gm-star2{display:flex;gap:12px;align-items:center;background:var(--card2);border-radius:14px;padding:12px;margin-top:10px}
.gm-star2 b{font:800 24px/1 var(--cond)}
/* snap bar over the Playbook */
#gm-snapbar{display:none}
body.gm-snap #gm-snapbar{display:flex;position:fixed;z-index:30;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(760px,calc(100vw - 24px));gap:10px;align-items:center;padding:8px 10px;border-radius:18px;background:color-mix(in srgb,var(--card) 94%,transparent);backdrop-filter:blur(10px);border:1px solid var(--line);box-shadow:0 18px 40px -18px #000}
#gm-snapbar .gm-sbmsg{flex:1;min-width:0;display:grid;font-size:14px;line-height:1.3}
#gm-snapbar .gm-sbmsg b{font-size:15px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#gm-snapbar small{color:var(--mut)}
#gm-snapbar button{min-height:46px;flex:none}
.gm-mb{display:flex;align-items:center;gap:6px;font:800 22px/1 var(--cond);flex:none}
.gm-mb img{width:30px;height:30px;object-fit:contain}
.gm-mb span{font-size:13px;color:var(--mut);font-family:Inter,system-ui,sans-serif;margin:0 4px}
body.gm-snap #v-play{padding-top:78px}
body.gm-snap #v-play .vh,body.gm-snap:not(.editing) #v-play .pb>.card,body.gm-snap #eSave,body.gm-snap #eCancel,body.gm-snap #eName,body.gm-snap label:has(#eName),body.gm-snap #fourth,body.gm-snap #newDrv,body.gm-snap #reset,body.gm-snap #toGame,body.gm-snap #addTD{display:none!important}
body.gm-snap #v-play .pb{grid-template-columns:minmax(0,1fr)!important;max-width:760px;margin:0 auto}
/* in a game the pen draws his play, not ink: the telestrator steps aside */
body.gm-snap .sb-tctl,body.gm-snap .sb-tele{display:none!important}
.gm-fdraw{display:none}
body.gm-snap .gm-fdraw{display:flex;position:absolute;top:10px;right:10px;z-index:5;align-items:center;gap:6px;min-height:52px;padding:0 18px;border-radius:14px;font-weight:800;font-size:17px;background:#111a;border:1px solid #fff4;color:#fff}
body.gm-snap.editing .gm-fdraw{background:var(--acc);color:var(--acct)}
body.gm-snap .gm-fdraw.hide{display:none}
@media(max-width:620px){#gm-snapbar .gm-mb{display:none}}
/* season */
.gm-sched{display:grid;gap:8px}
.gm-wk{display:grid;grid-template-columns:70px 40px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--card2);min-height:60px}
.gm-wk.cur{box-shadow:inset 0 0 0 3px var(--acc);background:var(--card3)}
.gm-wk img{width:40px;height:40px;object-fit:contain}
.gm-wk .gm-w{font:800 18px/1 var(--cond);color:var(--mut)}
.gm-wk .gm-o{font-weight:700;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wk .gm-o small{display:block;color:var(--mut);font-weight:600;font-size:12px}
.gm-res{font:800 20px/1 var(--cond);letter-spacing:.3px}
.gm-res.W{color:var(--good)}.gm-res.L{color:var(--bad)}.gm-res.T{color:var(--warn)}
.gm-stand{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px}
.gm-stand table{width:100%;border-collapse:collapse;font-size:14px}
.gm-stand th,.gm-stand td{padding:7px 5px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}
.gm-stand th:first-child,.gm-stand td:first-child{text-align:left}
.gm-stand th{color:var(--mut);font-size:11px;font-weight:800;letter-spacing:.4px}
.gm-stand td img{width:24px;height:24px;object-fit:contain;vertical-align:-7px;margin-right:6px}
.gm-stand tr.me td{background:color-mix(in srgb,var(--acc) 16%,transparent);font-weight:800}
.gm-stand caption{text-align:left;font:800 18px var(--cond);padding:6px 0;letter-spacing:.3px}
.gm-brk{display:grid;grid-template-columns:repeat(7,minmax(96px,1fr));gap:8px;overflow-x:auto;padding-bottom:8px;align-items:center}
.gm-col{display:grid;gap:10px;align-content:center}
.gm-col h4{font:800 14px var(--cond);color:var(--mut);text-align:center;letter-spacing:.5px;text-transform:uppercase}
.gm-mu{background:var(--card2);border-radius:12px;padding:6px;display:grid;gap:4px;border:1px solid var(--line)}
.gm-mu.big{border-color:var(--warn);box-shadow:0 0 0 2px var(--warn) inset}
.gm-tm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gm-tm b{min-width:18px;text-align:right}
.gm-tm{display:grid;grid-template-columns:12px 24px minmax(0,1fr) auto;gap:4px;align-items:center;font-size:13px;font-weight:700;min-height:28px}
.gm-tm img{width:26px;height:26px;object-fit:contain}
.gm-tm i{font-style:normal;font-size:11px;color:var(--mut)}
.gm-tm.lose{opacity:.42}
.gm-tm.me{color:var(--acc)}
.gm-tm.tbd{color:var(--dim)}
.gm-trophy{text-align:center;padding:26px 16px;border-radius:26px;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--tp) 75%,#fff 8%),#06090d 75%);color:#fff;margin-bottom:14px;overflow:hidden}
.gm-trophy h2{font:800 clamp(40px,7vw,70px)/1 var(--cond);letter-spacing:1px}
.gm-trophy svg{width:min(260px,60vw);height:auto;animation:gmRise 1.4s cubic-bezier(.2,.9,.2,1.2)}
@keyframes gmRise{from{transform:translateY(60px) scale(.6);opacity:0}}
.gm-case{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
.gm-case .gm-tc{background:var(--card2);border-radius:18px;padding:14px;text-align:center}
.gm-case .gm-tc svg{width:90px;height:auto}
.gm-case .gm-tc b{display:block;font:800 22px/1.1 var(--cond)}
.gm-lead{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.gm-lead div{background:var(--card2);border-radius:14px;padding:12px}
.gm-lead b{display:block;font:800 30px/1 var(--cond)}
.gm-lead small{color:var(--mut);font-size:13px}
.gm-around{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px}
.gm-around div{display:flex;align-items:center;gap:6px;background:var(--card2);border-radius:10px;padding:6px 8px;font-size:14px;font-weight:700}
.gm-around img{width:24px;height:24px;object-fit:contain}
.gm-around .w{color:var(--ink)}.gm-around .l{color:var(--mut)}
`;
document.head.appendChild(css);

/* ---------- small renderers ---------- */
const img=(t,w=100,cls='')=>`<img ${cls?`class="${cls}"`:''} src="${LOGO(t,w)}" alt="${E(TN(t))}" loading="lazy" onerror="this.style.visibility='hidden'">`;
function miniPlay(p){const FF=FM()[p.f];if(!FF)return '';const F={...FF.p,...(p.pos||{})},hot=new Set([p.to,p.alt]);
 let s=`<svg viewBox="0 150 533 330" aria-hidden="true"><line x1="0" x2="533" y1="${LOS}" y2="${LOS}" stroke="#ffffff40" stroke-width="3"/>`;
 for(const k in F){const r=p.r[k];if(!r||!r.length||k=='QB')continue;const st=[F[k][0],LOS+F[k][1]];s+=`<polyline points="${[st,...r.map(a=>[a[0],LOS+a[1]])].join(' ')}" fill="none" stroke="${hot.has(k)?'#ffd84d':'#fff'}" stroke-width="${hot.has(k)?8:5}" stroke-linejoin="round" stroke-linecap="round" opacity="${hot.has(k)?1:.7}"/>`}
 [222,244,266,288,310].forEach(x=>s+=`<rect x="${x-8}" y="${LOS+4}" width="16" height="16" rx="3" fill="#ffffff80"/>`);
 for(const k in F)s+=`<circle cx="${F[k][0]}" cy="${LOS+F[k][1]}" r="12" fill="${k=='QB'?'var(--acc)':'#fff'}"/>`;return s+'</svg>'}
function covMini(c){const z=(x,y,rx,col)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="9" fill="${col}" fill-opacity=".3" stroke="${col}" stroke-dasharray="4 3"/>`;let s='<svg viewBox="0 0 200 50" aria-hidden="true"><line x1="0" x2="200" y1="44" y2="44" stroke="#4f8dff" stroke-width="2"/>';
 if(c=='c2')s+=z(55,13,40,'#7cc0ff')+z(145,13,40,'#7cc0ff')+z(20,34,16,'#ffd84d')+z(180,34,16,'#ffd84d');
 else if(c=='c3')s+=z(33,13,28,'#7cc0ff')+z(100,13,28,'#7cc0ff')+z(167,13,28,'#7cc0ff')+z(60,33,22,'#ffd84d')+z(140,33,22,'#ffd84d');
 else if(c=='c4')[25,75,125,175].forEach(x=>s+=z(x,13,23,'#7cc0ff'));
 else if(c=='man')s+=z(100,12,40,'#7cc0ff')+[30,75,125,170].map(x=>`<path d="M${x} 38v-12" stroke="#ff8b8b" stroke-width="3" stroke-dasharray="3 3"/>`).join('');
 else s+=[40,80,120,160].map(x=>`<path d="M${x} 20L100 42" stroke="#ff6b6b" stroke-width="3"/>`).join('');
 return s+'</svg>'}
const COVSHORT={c2:['Two safeties deep','Stops sideline passes. Weak in the deep middle.'],c3:['Three deep zones','Great all-around call. Weak in the seams.'],c4:['Four deep zones','Stops deep passes. Weak against runs and short throws.'],man:['Man-to-man','Sticks to every receiver. Weak against crossing routes.'],blitz:['All-out blitz','Rushes the QB fast. Risky if they throw quick.']};
function ballOnTxt(g){const A=absA();if(A==50)return 'Ball on the 50';return `Ball on ${A<50?AB(g.t.me):AB(g.t.cpu)} ${A<50?A:100-A}`}
function bug(g){const me=g.t.me,cp=g.t.cpu,ph=g.ph;
 const side=(s,t,r)=>`<div class="gm-side${r?' r':''}" style="--tp:${PC(t)};--ta:${AC(t)}">${img(t,120)}<div class="gm-mid"><div class="gm-tn"><span class="gm-full">${E(TN(t))}</span><span class="gm-abbr">${E(AB(t))}</span><i class="gm-poss${(ph=='snap'||ph=='pat'||ph=='pat2')&&g.pos==s?' on':''}" title="Has the ball"></i></div><div class="gm-tos" title="Timeouts">${[0,1,2].map(i=>`<i class="${i<g.to[s]?'on':''}"></i>`).join('')}</div></div><div class="gm-sc">${g.sc[s]}</div></div>`;
 const qc=ph=='final'?'FINAL':ph=='half'?'HALF':`${qLab(g.q)} <span>${clk(g.clock)}</span>`;
 const dd=ph=='snap'?`${ORD(g.down)} &amp; ${g.dist>=g.ytg?'Goal':g.dist}`:ph=='pat'||ph=='pat2'?'Extra Point':ph=='kick'?'Kickoff':ph=='toss'||ph=='tossWin'?'Coin Toss':ph=='final'?(g.ot?'Overtime':''):'';
 return `<div class="gm-bug">${side('me',me)}<div class="gm-ctr"><div class="gm-qc">${qc}${g.run>0&&ph=='snap'?'<i class="gm-run" title="Clock running"></i>':''}</div><div class="gm-dd">${dd}</div><div class="gm-on">${ph=='snap'?ballOnTxt(g):ph=='final'?'':''}</div></div>${side('cpu',cp,1)}</div>`}
function miniBug(g){return `<div class="gm-mb">${img(g.t.me,60)}${g.sc.me}<span>${qLab(g.q)} ${clk(g.clock)}</span>${g.sc.cpu}${img(g.t.cpu,60)}</div>`}
let lastA=null;
function fieldSVG(g){const me=g.t.me,cp=g.t.cpu,A=absA(),x=100+A*10;let s=`<svg viewBox="0 0 1200 150" role="img" aria-label="Field position">`;
 for(let i=0;i<20;i++)s+=`<rect x="${100+i*50}" y="0" width="50" height="150" fill="${i%2?'#1d5a2e':'#226433'}"/>`;
 s+=`<rect x="0" y="0" width="100" height="150" fill="${PC(me)}"/><rect x="1100" y="0" width="100" height="150" fill="${PC(cp)}"/>`;
 s+=`<text x="50" y="75" transform="rotate(-90 50 75)" text-anchor="middle" dominant-baseline="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="34" letter-spacing="4" fill="${AC(me)}">${E(TN(me).toUpperCase())}</text><text x="1150" y="75" transform="rotate(90 1150 75)" text-anchor="middle" dominant-baseline="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="34" letter-spacing="4" fill="${AC(cp)}">${E(TN(cp).toUpperCase())}</text>`;
 for(let k=0;k<=20;k++){const lx=100+k*50;s+=`<line x1="${lx}" x2="${lx}" y1="0" y2="150" stroke="#fff" stroke-width="${k==0||k==20?4:2}" opacity=".75"/>`;if(k%2==0&&k>0&&k<20)s+=`<text x="${lx}" y="140" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="22" fill="#fff" opacity=".7">${Math.min(k*5,100-k*5)}</text>`}
 s+=`<image href="${LOGO(me,120)}" x="560" y="35" width="80" height="80" opacity=".35"/>`;
 if(g.ph=='snap'){s+=`<line x1="${x}" x2="${x}" y1="0" y2="150" stroke="#4f8dff" stroke-width="5"/>`;const fd=g.pos=='me'?A+g.dist:A-g.dist;if(g.dist<g.ytg&&fd>0&&fd<100)s+=`<line x1="${100+fd*10}" x2="${100+fd*10}" y1="0" y2="150" stroke="#ffd84d" stroke-width="5"/>`}
 const from=lastA==null?A:lastA,dir=g.pos=='me'?1:-1;
 s+=`<g id="gm-ballg" style="transform:translateX(${100+from*10}px)" data-to="${x}"><g transform="translate(0,62)"><ellipse rx="22" ry="13" fill="#8b4513" stroke="#3d1f08" stroke-width="2.5"/><path d="M-12 0h24M-6-4v8M0-4v8M6-4v8" stroke="#fff" stroke-width="2"/>${g.ph=='snap'?`<path d="M${dir*30} -8l${dir*14} 8l${-dir*14} 8z" fill="#ffd84d"/>`:''}</g></g>`;
 lastA=A;return s+'</svg>'}
function feedHTML(g,n=40){return `<ul class="gm-feed">${g.log.slice(0,n).map(l=>`<li class="${l.big?'big':''}">${img(g.t[l.side]??g.t.me,56)}<div><span class="gm-t">${qLab(l.q)} · ${clk(l.c)}</span>${E(l.txt)}</div></li>`).join('')}</ul>`}
function boxHTML(g){const r=(lab,f)=>`<tr><td>${lab}</td><td>${f(g.st.me)}</td><td>${f(g.st.cpu)}</td></tr>`;
 const q=s=>g.qs[s].slice(0,Math.max(4,Math.min(g.q,5))).map(v=>`<td>${v||0}</td>`).join('');const nq=Math.max(4,Math.min(g.q,5));
 return `<table class="gm-box"><tr><th>Team</th>${Array.from({length:nq},(_,i)=>`<th>${i<4?i+1:'OT'}</th>`).join('')}<th>Total</th></tr>
 <tr><td>${img(g.t.me,48)}${E(TN(g.t.me))}</td>${q('me')}<td><b>${g.sc.me}</b></td></tr><tr><td>${img(g.t.cpu,48)}${E(TN(g.t.cpu))}</td>${q('cpu')}<td><b>${g.sc.cpu}</b></td></tr></table>
 <table class="gm-box" style="margin-top:12px"><tr><th>Stat</th><th>${E(AB(g.t.me))}</th><th>${E(AB(g.t.cpu))}</th></tr>
 ${r('Passing yards',s=>s.py)}${r('Completions',s=>`${s.pc} of ${s.pa}`)}${r('Rushing yards',s=>s.ry)}${r('Total yards',s=>s.py+s.ry)}${r('First downs',s=>s.fd)}${r('Turnovers',s=>s.to)}${r('Sacks by defense',s=>s.sk)}</table>`}
function topPlayer(g,side){let b=null,bs=-1;for(const k in g.pl){const p=g.pl[k];if(p.side!=side||p.pos=='D')continue;const s=p.ry+p.recy+p.py*.5+p.td*25;if(s>bs){bs=s;b=p}}return b}
function plLine(p){const a=[];if(p.pa)a.push(`${p.pc}/${p.pa} passing, ${p.py} yds`);if(p.ra)a.push(`${p.ra} carries, ${p.ry} yds`);if(p.rec)a.push(`${p.rec} catches, ${p.recy} yds`);if(p.td)a.push(`${p.td} TD`);return a.join(' · ')}

/* ---------- views ---------- */
const ICON='<ellipse cx="12" cy="12" rx="9.5" ry="5.6" transform="rotate(-35 12 12)"/><path d="M9.2 14.8l5.6-5.6M10.4 11.6l2 2M12 10l2 2"/>';
const root=HUD.addView({id:'game',label:'Matchup',icon:ICON,before:'games',html:'<div class="gm-wrap" id="gm-root"></div>',onShow:()=>render()});
let tab='game',stab='sched',setup={},pf={f:'all',k:'all'},sel=null,trophyNow=false;
function render(){const el=$('#gm-root');if(!el)return;const g=G();
 const tabs=`<div class="vh"><h1>${tab=='season'?'Season':tab=='case'?'Trophy Case':'Matchup'}</h1><div class="seg gm-tabs"><button data-gm="tab" data-v="game" aria-pressed="${tab=='game'}">Game</button><button data-gm="tab" data-v="season" aria-pressed="${tab=='season'}">Season</button><button data-gm="tab" data-v="case" aria-pressed="${tab=='case'}">Trophy Case</button></div></div>`;
 let body='';
 if(tab=='game')body=g?gameHTML(g):setupHTML();else if(tab=='season')body=seasonHTML();else body=caseHTML();
 el.innerHTML=tabs+body;
 const bg=$('#gm-ballg',el);if(bg){requestAnimationFrame(()=>requestAnimationFrame(()=>{bg.style.transform=`translateX(${bg.dataset.to}px)`}))}}
function setupHTML(){const s=S(),me=setup.me??s.team??28,cp=setup.cpu;
 setup.me=me;
 const teams=(cur,key)=>`<div class="gm-teams">${TM().map((t,i)=>`<button data-gm="pick" data-k="${key}" data-i="${i}" aria-pressed="${cur===i}">${img(i,88)}${E(t[1])}</button>`).join('')}</div>`;
 const hist=(GS().hist||[]).slice(0,5);
 return `<div class="gm-card"><h2 class="gm-h2">Play a Full Game</h2><p class="gm-sub">You are the head coach. Call every play on offense and every defense when they have the ball. Four quarters, a real game clock, field goals, punts and overtime.</p>
 <div class="gm-vs"><div>${img(me,200)}<b>${E(TN(me))}</b><small class="mut">Your team</small></div><div class="gm-at">VS</div><div>${cp!=null?img(cp,200):'<div style="font:800 70px var(--cond);color:var(--dim)">?</div>'}<b>${cp!=null?E(TN(cp)):'Random'}</b><small class="mut">Opponent</small></div></div>
 <h3 class="gm-h3">Difficulty</h3><div class="seg" style="width:100%">${[['rookie','Rookie'],['pro','Pro'],['allpro','All-Pro']].map(([k,l])=>`<button data-gm="diff" data-v="${k}" aria-pressed="${(setup.diff||'pro')==k}">${l}</button>`).join('')}</div>
 <p class="gm-sub" style="margin-top:8px">${{rookie:'Rookie: the computer makes mistakes and guesses your plays less. Great for learning.',pro:'Pro: a fair fight. The computer calls smart plays most of the time.',allpro:'All-Pro: the computer reads your play calls and attacks the defense you use most. Mix it up!'}[setup.diff||'pro']}</p>
 <h3 class="gm-h3">Quarter Length</h3><div class="seg" style="width:100%">${[[180,'3 minutes'],[240,'4 minutes'],[360,'6 minutes']].map(([k,l])=>`<button data-gm="qlen" data-v="${k}" aria-pressed="${(setup.qlen||240)==k}">${l}</button>`).join('')}</div>
 <div class="gm-row" style="margin-top:18px"><button class="acc gm-btn gm-big" data-gm="start">Start the Game!</button></div></div>
 <div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Your Team</h3>${teams(me,'me')}</div>
 <div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Opponent</h3><div class="gm-row" style="margin-bottom:8px"><button data-gm="pick" data-k="cpu" data-i="-1" aria-pressed="${cp==null}">Random Opponent</button></div>${teams(cp,'cpu')}</div>
 ${hist.length?`<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Recent Games</h3><div class="gm-around">${hist.map(h=>`<div>${img(h.me,48)}<span class="${h.sm>h.sc?'w':'l'}">${h.sm}</span> – <span class="${h.sc>h.sm?'w':'l'}">${h.sc}</span>${img(h.cpu,48)}<small class="mut">${h.sm>h.sc?'W':h.sm<h.sc?'L':'T'}</small></div>`).join('')}</div></div>`:''}`}
function gameHTML(g){
 const lb=lastBig(g),last=lb?`<div class="gm-last${lb.td?' td':''}">${E(lb.h)}</div><p class="gm-lastt">${E(lb.t)}</p>`:'';
 const tools=g.ph=='final'?'':`<div class="gm-tools">${g.ph=='snap'?`<button data-gm="to" ${g.to.me>0?'':'disabled'}>Timeout (${g.to.me} left)</button>`:''}${g.pos=='cpu'&&(g.ph=='snap'||g.ph=='pat')||g.ph=='kick'&&g.kick=='cpu'?`<button data-gm="simball">Sim to My Ball</button>`:''}<button data-gm="simend">Sim to the End</button><button data-gm="quit" class="ghost">Quit Game</button></div>`;
 return `${bug(g)}<div class="gm-field">${fieldSVG(g)}</div><div class="gm-card" id="gm-panel">${last}${panelHTML(g)}</div>${tools}<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Play-by-Play</h3>${feedHTML(g)}</div>`}
function lastBig(g){const es=g.log.filter(l=>l.id>(g.mark||0)).reverse();if(!es.length||g.ph=='final')return null;const ks=es.map(l=>l.k),has=k=>ks.includes(k);
 const pl=es.filter(l=>['tackle','oob','down'].includes(l.k)).pop();let h='';
 if(has('td'))h='TOUCHDOWN!';else if(has('int'))h='INTERCEPTION!';else if(has('fumble'))h='FUMBLE!';else if(has('sf'))h='SAFETY!';else if(has('fg'))h='Field Goal!';else if(has('fgx'))h='No Good!';
 else if(has('downs'))h='Turnover on Downs';else if(has('sack'))h='SACK!';else if(pl)h=pl.y>0?`+${pl.y} Yards`:pl.y==0?'No Gain':`Loss of ${-pl.y}`;else if(has('inc'))h='Incomplete';else if(has('punt'))h='Punt';else if(has('kick'))h='Kickoff';else if(has('toss'))h='Coin Toss';else if(has('warn'))h='Clock Stops';else if(has('q'))h=g.ph=='half'?'Halftime':g.ot?'Overtime':'New Quarter';
 return {h,t:es.map(l=>l.txt).join(' '),td:has('td')}}
function panelHTML(g){const me=g.t.me,cp=g.t.cpu;
 if(g.ph=='toss')return `<h2 class="gm-h2">${g.ot?'Overtime Coin Toss!':'Coin Toss!'}</h2><p class="gm-sub">The referee flips the coin. Call it in the air, Coach!</p><div class="gm-dec"><button class="acc" data-gm="toss" data-v="heads">Heads</button><button class="acc" data-gm="toss" data-v="tails">Tails</button></div>`;
 if(g.ph=='tossWin')return `<h2 class="gm-h2">You Won the Toss!</h2><p class="gm-sub">Do you want the ball first, or kick off and get the ball to start the 2nd half?</p><div class="gm-dec"><button class="acc" data-gm="choose" data-v="recv">Receive the Kick<small>Get the ball first</small></button><button data-gm="choose" data-v="kick">Kick Off<small>Get it in the 2nd half</small></button></div>`;
 if(g.ph=='kick'){const mine=g.kick=='me';return `<h2 class="gm-h2">${g.free?'Free Kick':'Kickoff'}</h2><p class="gm-sub">${mine?`${E(kicker(me))} lines up to kick it to the ${E(TN(cp))}. Your defense will be on the field next.`:`The ${E(TN(cp))} kick it to you. Get ready to call plays!`}</p><div class="gm-dec"><button class="acc" data-gm="kick">${mine?'Kick It Off!':'Return the Kick!'}</button></div>`}
 if(g.ph=='half')return `<h2 class="gm-h2">Halftime</h2><p class="gm-sub">Grab some orange slices, Coach. Here is how the first half went.</p>${boxHTML(g)}<div class="gm-dec"><button class="acc" data-gm="half">Start the 2nd Half</button></div>`;
 if(g.ph=='pat'&&g.pos=='me')return `<h2 class="gm-h2">Extra Point or Go for Two?</h2><p class="gm-sub">A kick is worth 1 point and almost always good. A two-point try is a play from the 2-yard line: score again and you get 2 points!${twoAdvice(g)}</p><div class="gm-dec"><button class="acc" data-gm="pat" data-v="kick">Kick It<small>1 point · 94%</small></button><button data-gm="pat" data-v="two">Go for Two!<small>2 points · about 50%</small></button></div>`;
 if(g.ph=='final')return finalHTML(g);
 if(g.ph=='snap'&&g.pos=='me'&&g.down==4&&!g.go4){const d=g.ytg+17,pr=fgProb(d),adv=g.dist<=1&&g.ytg<=55?'go':d<=52?'fg':'punt',late=g.q>=4&&g.clock<300&&g.sc.me<g.sc.cpu;
  return `<h2 class="gm-h2">4th Down! What's the Call, Coach?</h2><div class="gm-tip"><b>Coach says:</b> ${late&&g.sc.cpu-g.sc.me>3?`We are behind and running out of time. Go for it!`:adv=='go'?`Only ${g.dist} to go. Go for it!`:adv=='fg'?`A ${d}-yard field goal is a good bet. Take the points.`:`Too far to kick and too far to go. Punt it and play defense.`}</div>
  <div class="gm-dec"><button data-gm="d4" data-v="go">Go for It<small>${g.dist} yard${g.dist==1?'':'s'} to go</small></button><button data-gm="d4" data-v="fg" ${d>66?'disabled':''}>Field Goal<small>${d} yards · ${Math.round(pr*100)}%</small></button><button data-gm="d4" data-v="punt">Punt<small>Flip the field</small></button></div>`}
 if((g.ph=='snap'&&g.pos=='me')||g.ph=='pat2')return pickerHTML(g);
 if(g.ph=='snap'&&g.pos=='cpu'){const [rc,why]=coachCov();
  return `<h2 class="gm-h2">Call Your Defense</h2><p class="gm-sub">The ${E(TN(cp))} have the ball. ${ORD(g.down)} and ${g.dist>=g.ytg?'goal':g.dist}. Pick a defense to stop them!</p><div class="gm-tip"><b>Coach's tip:</b> ${E(why)}</div>
  <div class="gm-covs">${COVS().map(c=>`<button class="gm-cv${c==rc?' gm-rec':''}" data-gm="cov" data-v="${c}">${covMini(c)}<b>${E(covName(c))}</b><small><b style="font:700 13px Inter,system-ui;color:var(--ink)">${E((COVSHORT[c]||['',''])[0])}.</b> ${E((COVSHORT[c]||['',''])[1])}</small></button>`).join('')}</div>`}
 return `<p class="gm-sub">Waiting for the next play…</p>`}
function twoAdvice(g){const d=g.sc.me-g.sc.cpu;if(g.q<4)return ' Coach says: early in the game, kick it.';if([-2,-5,-10,1,5].includes(d))return ` Coach says: you are ${d<0?'behind':'ahead'} by ${Math.abs(d)}. Going for two is the smart call!`;return ' Coach says: kick it.'}
function pickerHTML(g){const all=myPlays(),pat=g.ph=='pat2';
 const forms=[...new Set(all.map(p=>p.f))];if(pf.f!='all'&&pf.f!='mine'&&!forms.includes(pf.f))pf.f='all';
 let list=all.filter(p=>(pf.f=='all'||(pf.f=='mine'?p.mine:p.f==pf.f))&&(pf.k=='all'||(pf.k=='run'?isRun(p):p.t=='pass')));
 const rec=coachPlay(pf.f=='all'&&pf.k=='all'?all:list.length?list:all);
 if(pf.f=='all')list=list.slice(0,24);
 if(rec&&!list.includes(rec))list.unshift(rec);
 if(sel&&!findPlay(sel))sel=null;const sp=sel&&findPlay(sel);
 const FF=FM();
 return `<h2 class="gm-h2">${pat?'Two-Point Try: Pick a Play':'Call Your Play'}</h2><p class="gm-sub">${pat?'The ball is on the 2-yard line. Get in the end zone for 2 points!':`${ORD(g.down)} and ${g.dist>=g.ytg?'goal':g.dist}, ${ballOnTxt(g).replace('Ball on','ball on the')}.`}</p>
 ${rec?`<div class="gm-tip"><b>Coach likes:</b> ${E(rec.n)}. ${E(coachPlayWhy(rec))}</div>`:''}
 <div class="gm-chips"><button data-gm="pf" data-k="f" data-v="all" aria-pressed="${pf.f=='all'}">All Formations</button>${forms.map(f=>`<button data-gm="pf" data-k="f" data-v="${E(f)}" aria-pressed="${pf.f==f}">${E(FF[f].name)} ${E(FF[f].pers||'')}</button>`).join('')}${all.some(p=>p.mine)?`<button data-gm="pf" data-k="f" data-v="mine" aria-pressed="${pf.f=='mine'}">My Plays</button>`:''}</div>
 <div class="seg" style="margin-bottom:10px">${[['all','All'],['run','Run'],['pass','Pass']].map(([k,l])=>`<button data-gm="pf" data-k="k" data-v="${k}" aria-pressed="${pf.k==k}">${l}</button>`).join('')}</div>
 <div class="gm-plays">${list.map(p=>`<button class="gm-pc" data-gm="sel" data-v="${E(p.id)}" aria-pressed="${sel==String(p.id)}">${miniPlay(p)}<span class="gm-rt">${p.t=='rpo'?'RPO':p.t=='run'?'RUN':'PASS'}</span>${rec&&rec.id==p.id?'<span class="gm-star">COACH</span>':''}<b>${E(p.n)}</b><small>${E(FF[p.f].name)}${p.desc?' · '+E(p.desc):''}</small></button>`).join('')||'<p class="mut">No plays here. Try another formation.</p>'}</div>
 <div class="gm-go"><button class="acc gm-btn gm-big" data-gm="field" ${sp?'':'disabled'}>${sp?`Run “${E(sp.n)}” on the Field!`:'Pick a Play'}</button><button class="gm-btn" data-gm="quick" ${sp?'':'disabled'}>Quick Snap</button><button class="gm-btn gm-draw" data-gm="draw">✏️ ${sp?'Change It: Draw':'Draw My Own'}</button></div>`}
function finalHTML(g){const w=g.win,t=w=='cpu'?g.t.cpu:g.t.me,top=topPlayer(g,'me');
 const se=g.season&&SE();
 return `<div class="gm-final" style="--tp:${PC(t)}"><h2>${w=='me'?'VICTORY!':w=='cpu'?'Final':'A Tie Game!'}</h2><div class="gm-fs">${img(g.t.me,160)}${g.sc.me} – ${g.sc.cpu}${img(g.t.cpu,160)}</div><p style="font-size:18px;margin:0">${w=='me'?`The ${E(TN(g.t.me))} win! What a game, Coach!`:w=='cpu'?`The ${E(TN(g.t.cpu))} win this time. Every great coach learns from a loss. Try again!`:'Nobody wins, nobody loses. What a battle!'}</p></div>
 ${top?`<div class="gm-star2">${img(g.t.me,80)}<div><small class="mut">Player of the Game</small><b>${E(top.name)}</b><div class="mut" style="font-size:14px">${E(plLine(top))}</div></div></div>`:''}
 <h3 class="gm-h3">Box Score</h3>${boxHTML(g)}
 <div class="gm-dec">${g.season?`<button class="acc" data-gm="toseason">${se&&g.saved?'Saved to Season · Back to Season':'Save to Season'}</button>`:''}<button ${g.season?'':'class="acc"'} data-gm="again">Play Another Game</button></div>`}

/* ---------- events ---------- */
root.addEventListener('click',e=>{const b=e.target.closest('[data-gm]');if(!b||b.disabled)return;const a=b.dataset.gm,v=b.dataset.v;try{HUD.audio()}catch(_){}
 const g=G();if(g&&!['tab','pick','diff','qlen','pf','sel'].includes(a))g.mark=g.lc||0;
 switch(a){
  case 'tab':tab=v;trophyNow=false;return render();
  case 'pick':{const i=+b.dataset.i;if(b.dataset.k=='me')setup.me=i;else setup.cpu=i<0?null:i;return render()}
  case 'diff':setup.diff=v;return render();
  case 'qlen':setup.qlen=+v;return render();
  case 'start':{let cp=setup.cpu;if(cp==null||cp==setup.me){do{cp=Math.random()*32|0}while(cp==setup.me)}
   GS().cur=newGame({me:setup.me,cpu:cp,diff:setup.diff||'pro',qlen:setup.qlen||240,home:'me'});lastA=null;sel=null;persist();sfx('roar');return render()}
  case 'toss':doToss(v);return after();
  case 'choose':tossChoice(v);return after();
  case 'kick':doKick();return after();
  case 'half':g.ph='kick';log(`The 2nd half is about to begin!`,{k:'q'});return after();
  case 'pat':if(v=='kick')return myKickPat();g.ph='pat2';sel=null;return after();
  case 'd4':return myFourth(v);
  case 'pf':pf[b.dataset.k]=v;return render();
  case 'sel':sel=v;return render();
  case 'field':{const p=findPlay(sel);if(p)snapField(p);return}
  case 'draw':{const g=G(),p=findPlay(sel)||coachPlay(myPlays())||myPlays()[0];if(p)snapField(p,true);return}
  case 'quick':{const p=findPlay(sel);if(p)snapQuick(p);return}
  case 'cov':return snapCpu(v);
  case 'to':return myTimeout();
  case 'simball':return simToMyBall();
  case 'simend':if(confirm('Sim the rest of this game? The coach will call your plays.'))simToEnd();return;
  case 'quit':if(confirm('Quit this game? It will not count.')){GS().cur=null;persist();render()}return;
  case 'again':GS().cur=null;persist();return render();
  case 'toseason':if(!g.saved)recordSeasonGame(g);GS().cur=null;persist();tab='season';return render();
 }
 seasonClick(a,v,b)});

/* ======================================================================
   SEASON
   ====================================================================== */
function srand(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function buildSchedule(year){const W=[],RR=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];
 for(let r=0;r<6;r++){const wk=[];for(const c of ['AFC','NFC'])for(const d of DIV[c])for(const [i,j] of RR[r%3]){const a=d[i],b=d[j];wk.push(r<3?[a,b]:[b,a])}W.push(wk)}
 const lat=(A,B,k)=>A.map((t,i)=>{const o=B[(i+k)%4];return (i+k)%2?[t,o]:[o,t]});
 for(let k=0;k<4;k++){const wk=[];for(const c of ['AFC','NFC']){const D=DIV[c];wk.push(...lat(D[0],D[1],k),...lat(D[2],D[3],k))}W.push(wk)}
 const rot=year%4;for(let k=0;k<4;k++){const wk=[];for(let d=0;d<4;d++)wk.push(...lat(DIV.AFC[d],DIV.NFC[(d+rot)%4],k));W.push(wk)}
 for(let k=0;k<3;k++){const wk=[];for(const c of ['AFC','NFC']){const D=DIV[c];wk.push(...lat(D[0],D[2],k),...lat(D[1],D[3],k))}W.push(wk)}
 const rnd=srand(year*7919+13);for(let i=W.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[W[i],W[j]]=[W[j],W[i]]}
 return W.map(wk=>wk.map(([h,a])=>({h,a,hs:0,as:0,d:false})))}
function poisson(l){let L2=Math.exp(-l),k=0,p=1;do{k++;p*=R()}while(p>L2);return k-1}
function simScore(h,a,po,neutral){const RT=ratings(),m=(RT[h]-RT[a])/2+(neutral?0:1.5);
 const pts=exp=>{const td=poisson(Math.max(.4,exp*.72/7)),fg=poisson(Math.max(.3,exp*.28/3));let p=td*7+fg*3;if(td&&R()<.06)p-=1;if(R()<.03)p+=2;return Math.max(0,p)};
 let hs=pts(22+m/2),as=pts(22-m/2),ot=false;
 if(hs==as){ot=true;const r=R();const ph=.5+m/40;if(po||r<.88){if(R()<ph)hs+=R()<.7?3:6;else as+=R()<.7?3:6}}
 return {hs,as,ot}}
function newSeason(team,diff,qlen){const prev=SS().hist||[],year=(SE()&&SE().year+1)||(prev[0]&&prev[0].year+1)||+(String((window.HD&&HD.asof)||'2026').slice(0,4));
 return {id:'se'+Date.now(),year,team,diff,qlen,sched:buildSchedule(year),wk:0,ph:'reg',po:null,my:{players:{},played:0},champ:null,done:false}}
function standings(se){const T={};for(let i=0;i<32;i++)T[i]={t:i,w:0,l:0,tie:0,pf:0,pa:0,dw:0,dl:0,dt:0,g:0};
 se.sched.forEach(wk=>wk.forEach(g=>{if(!g.d)return;const H=T[g.h],A=T[g.a],dv=divOf(g.h)==divOf(g.a);H.g++;A.g++;H.pf+=g.hs;H.pa+=g.as;A.pf+=g.as;A.pa+=g.hs;
  if(g.hs>g.as){H.w++;A.l++;if(dv){H.dw++;A.dl++}}else if(g.hs<g.as){A.w++;H.l++;if(dv){A.dw++;H.dl++}}else{H.tie++;A.tie++;if(dv){H.dt++;A.dt++}}}));
 for(const k in T){const x=T[k];x.pct=x.g?(x.w+x.tie/2)/x.g:0;x.dpct=(x.dw+x.dl+x.dt)?(x.dw+x.dt/2)/(x.dw+x.dl+x.dt):0}return T}
const rank=(T,RT)=>(a,b)=>T[b].pct-T[a].pct||T[b].dpct-T[a].dpct||(T[b].pf-T[b].pa)-(T[a].pf-T[a].pa)||T[b].pf-T[a].pf||RT[b]-RT[a]||a-b;
function divTable(se,c,d){const T=standings(se),RT=ratings();return DIV[c][d].slice().sort(rank(T,RT)).map(t=>T[t])}
function seeds(se,c){const T=standings(se),RT=ratings(),cmp=rank(T,RT);const win=DIV[c].map(d=>d.slice().sort(cmp)[0]).sort(cmp);const rest=DIV[c].flat().filter(t=>!win.includes(t)).sort(cmp).slice(0,3);return [...win,...rest]}
function myGameOf(se){if(se.ph=='reg'){const wk=se.sched[se.wk];return wk&&wk.find(g=>g.h==se.team||g.a==se.team)}
 if(se.ph=='post'){const r=se.po.rounds[se.po.rounds.length-1];return r.find(g=>!g.d&&(g.h==se.team||g.a==se.team))}return null}
function finishGame(gm,po){if(gm.d)return;const r=simScore(gm.h,gm.a,po,gm.neutral);gm.hs=r.hs;gm.as=r.as;gm.ot=r.ot;gm.d=true}
function advance(se){
 if(se.ph=='reg'){const wk=se.sched[se.wk];wk.forEach(g=>finishGame(g,false));se.wk++;if(se.wk>=se.sched.length)startPlayoffs(se);return}
 if(se.ph=='post'){const rs=se.po.rounds,r=rs[rs.length-1];r.forEach(g=>finishGame(g,true));nextRound(se)}}
function startPlayoffs(se){se.ph='post';const s={AFC:seeds(se,'AFC'),NFC:seeds(se,'NFC')};se.po={seeds:s,rounds:[]};
 const r=[];for(const c of ['AFC','NFC']){const S7=s[c];[[1,6],[2,5],[3,4]].forEach(([i,j])=>r.push({h:S7[i],a:S7[j],hsd:i+1,asd:j+1,conf:c,hs:0,as:0,d:false}))}se.po.rounds.push(r)}
const winner=g=>g.hs>g.as?g.h:g.a;
const seedOf=(se,t)=>{for(const c of ['AFC','NFC']){const i=se.po.seeds[c].indexOf(t);if(i>=0)return i+1}return 0};
function nextRound(se){const rs=se.po.rounds,n=rs.length,last=rs[n-1];if(last.some(g=>!g.d))return;
 const mk=(a,b,c,neutral)=>{const sa=seedOf(se,a),sb=seedOf(se,b);const [h,aw]=neutral||sa<sb?[a,b]:[b,a];return {h,a:aw,hsd:seedOf(se,h),asd:seedOf(se,aw),conf:c,hs:0,as:0,d:false,neutral:!!neutral}};
 if(n==1){const r=[];for(const c of ['AFC','NFC']){const alive=[se.po.seeds[c][0],...last.filter(g=>g.conf==c).map(winner)].sort((x,y)=>seedOf(se,x)-seedOf(se,y));r.push(mk(alive[0],alive[3],c),mk(alive[1],alive[2],c))}rs.push(r)}
 else if(n==2){const r=[];for(const c of ['AFC','NFC']){const w=last.filter(g=>g.conf==c).map(winner);r.push(mk(w[0],w[1],c))}rs.push(r)}
 else if(n==3){const a=winner(last.find(g=>g.conf=='AFC')),b=winner(last.find(g=>g.conf=='NFC'));rs.push([{...mk(se.year%2?a:b,se.year%2?b:a,'BIG',true),big:true}])}
 else if(n==4){se.champ=winner(last[0]);se.ph='done';se.done=true;finishSeason(se)}}
function finishSeason(se){const st=SS();st.hist=st.hist||[];const T=standings(se),me=T[se.team];const res=seasonResult(se);
 if(!st.hist.some(h=>h.id==se.id))st.hist.unshift({id:se.id,year:se.year,team:se.team,w:me.w,l:me.l,t:me.tie,res,champ:se.champ});
 if(se.champ==se.team){st.trophies=st.trophies||[];if(!st.trophies.some(t=>t.id==se.id)){const bg=se.po.rounds[3][0];st.trophies.unshift({id:se.id,year:se.year,team:se.team,opp:bg.h==se.team?bg.a:bg.h,us:bg.h==se.team?bg.hs:bg.as,them:bg.h==se.team?bg.as:bg.hs,rec:`${me.w}-${me.l}${me.tie?'-'+me.tie:''}`});trophyNow=true}}}
function seasonResult(se){if(se.champ==se.team)return 'Champions!';if(!se.po)return 'Season in progress';const rs=se.po.rounds;const inP=seedOf(se,se.team)>0;if(!inP)return 'Missed the playoffs';
 const names=['Wild Card round','Divisional round','Conference Championship','the Big Game'];for(let i=0;i<rs.length;i++){const g=rs[i].find(x=>x.d&&(x.h==se.team||x.a==se.team));if(g&&winner(g)!=se.team)return 'Lost in the '+names[i]}return 'Playoffs'}
function seasonMatch(g,se){return se&&g.season&&se.id==g.season.sid&&se.ph==g.season.ph&&(se.ph=='reg'?se.wk==g.season.wk:se.po&&se.po.rounds.length==g.season.rn)}
function recordSeasonGame(g){const se=SE();if(!seasonMatch(g,se)||g.saved)return;const gm=myGameOf(se);if(!gm||(gm.h!=g.t.cpu&&gm.a!=g.t.cpu))return;
 const meH=gm.h==se.team;let ms=g.sc.me,cs=g.sc.cpu;if(se.ph=='post'&&ms==cs){if(R()<.5)ms+=3;else cs+=3}
 gm.hs=meH?ms:cs;gm.as=meH?cs:ms;gm.d=true;gm.played=true;gm.ot=g.q>4;g.saved=true;
 se.my.played++;for(const k in g.pl){const p=g.pl[k];if(p.side!='me'||p.pos=='D')continue;const q=se.my.players[p.name]=se.my.players[p.name]||{pos:p.pos,ra:0,ry:0,rec:0,recy:0,py:0,pc:0,pa:0,td:0};['ra','ry','rec','recy','py','pc','pa','td'].forEach(f=>q[f]+=p[f]||0)}
 advance(se);persist()}
function playMine(){const se=SE(),gm=myGameOf(se);if(!gm)return;const meH=gm.h==se.team,opp=meH?gm.a:gm.h;
 GS().cur=newGame({me:se.team,cpu:opp,diff:se.diff,qlen:se.qlen,home:meH?'me':'cpu',po:se.ph=='post',season:{sid:se.id,ph:se.ph,wk:se.wk,rn:se.po?se.po.rounds.length:0}});lastA=null;sel=null;tab='game';persist();sfx('roar');render()}
function simMine(){const se=SE(),gm=myGameOf(se);if(gm){finishGame(gm,se.ph=='post');gm.simmed=true}advance(se);persist();render()}

/* ---------- season views ---------- */
const recTxt=x=>`${x.w}-${x.l}${x.tie?'-'+x.tie:''}`;
function seasonHTML(){const se=SE();
 if(trophyNow&&se&&se.champ==se.team)return trophyHTML(se);
 if(!se||se.done&&stab=='new')return newSeasonHTML(se);
 const T=standings(se),me=T[se.team];const g=G();
 const head=`<div class="gm-final" style="--tp:${PC(se.team)};text-align:left;display:flex;gap:16px;align-items:center;flex-wrap:wrap">${img(se.team,160).replace('<img','<img style="width:90px;height:90px;margin:0"')}<div style="flex:1;min-width:200px"><div style="font:800 40px/1 var(--cond)">${se.year} ${E(TN(se.team))}</div><div style="font-size:17px;opacity:.9;margin-top:6px">${recTxt(me)} · ${E(divOf(se.team))} · ${se.ph=='reg'?`Week ${se.wk+1} of 17`:se.ph=='post'?'Playoffs':E(seasonResult(se))}</div></div></div>`;
 const tabs=`<div class="seg" style="margin-bottom:12px;max-width:100%;overflow-x:auto">${[['sched','Schedule'],['stand','Standings'],['po','Playoffs'],['stats','Team Stats'],['hist','History']].map(([k,l])=>`<button data-gm="stab" data-v="${k}" aria-pressed="${stab==k}">${l}</button>`).join('')}</div>`;
 let body='';
 if(stab=='stand')body=standHTML(se);else if(stab=='po')body=bracketHTML(se);else if(stab=='stats')body=statsHTML(se);else if(stab=='hist')body=histHTML();else body=schedHTML(se,g);
 return head+nowCard(se,g)+tabs+body}
function nowCard(se,g){if(se.done){return `<div class="gm-card"><h2 class="gm-h2">Season Over</h2><p class="gm-sub">${E(seasonResult(se).replace(/([^!.])$/,'$1.'))} The champion is the <b>${E(TN(se.champ))}</b>.</p><div class="gm-dec"><button class="acc" data-gm="newseason">Start a New Season</button>${se.champ==se.team?'<button data-gm="seetrophy">See the Trophy</button>':''}</div></div>`}
 const gm=myGameOf(se);const live=g&&seasonMatch(g,se)&&g.ph!='final';
 if(!gm){return `<div class="gm-card"><h2 class="gm-h2">${se.ph=='post'?'Playoffs':'This Week'}</h2><p class="gm-sub">${se.ph=='post'?`The ${E(TN(se.team))} are not playing in this round. Watch the rest of the league!`:'No game this week.'}</p><div class="gm-dec"><button class="acc" data-gm="simround">${se.ph=='post'?'Sim This Round':'Sim the Week'}</button><button data-gm="simall">Sim to the End of the Season</button></div></div>`}
 const meH=gm.h==se.team,opp=meH?gm.a:gm.h,To=standings(se)[opp];const rn=se.ph=='post'?['Wild Card','Divisional Round','Conference Championship','The Big Game'][se.po.rounds.length-1]:`Week ${se.wk+1}`;
 return `<div class="gm-card"><h2 class="gm-h2">${E(rn)}</h2><div class="gm-vs"><div>${img(se.team,200)}<b>${E(TN(se.team))}</b><small class="mut">${recTxt(standings(se)[se.team])}</small></div><div class="gm-at">${gm.neutral?'VS':meH?'VS':'@'}</div><div>${img(opp,200)}<b>${E(TN(opp))}</b><small class="mut">${recTxt(To)}</small></div></div>
 <div class="gm-dec">${live?'<button class="acc" data-gm="resume">Resume Your Game</button>':`<button class="acc" data-gm="playmine">Play This Game!</button>`}${live?'':'<button data-gm="simmine">Sim This Game</button>'}</div></div>`}
function schedHTML(se,g){const rows=se.sched.map((wk,i)=>{const gm=wk.find(x=>x.h==se.team||x.a==se.team);const meH=gm.h==se.team,opp=meH?gm.a:gm.h;
  let res='';if(gm.d){const ms=meH?gm.hs:gm.as,os=meH?gm.as:gm.hs,r=ms>os?'W':ms<os?'L':'T';res=`<span class="gm-res ${r}">${r} ${ms}-${os}${gm.ot?' OT':''}</span>`}else if(i==se.wk&&se.ph=='reg')res='<span class="gm-res">This Week</span>';
  return `<div class="gm-wk${i==se.wk&&se.ph=='reg'?' cur':''}"><span class="gm-w">Week ${i+1}</span>${img(opp,80)}<span class="gm-o">${meH?'vs':'@'} ${E(CITY(opp))} ${E(TN(opp))}<small>${divOf(opp)==divOf(se.team)?'Division game · ':''}${E(divOf(opp))}</small></span>${res}</div>`}).join('');
 const lw=se.ph=='reg'&&se.wk>0?se.sched[se.wk-1]:null;
 return `${lw?`<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Around the League · Week ${se.wk}</h3>${aroundHTML(lw)}</div>`:''}<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Schedule</h3><div class="gm-sched">${rows}</div></div>`}
function aroundHTML(games){return `<div class="gm-around">${games.filter(x=>x.d).map(x=>{const hw=x.hs>x.as,aw=x.as>x.hs;return `<div>${img(x.a,48)}<span class="${aw?'w':'l'}">${E(AB(x.a))} ${x.as}</span> @ <span class="${hw?'w':'l'}">${E(AB(x.h))} ${x.hs}</span>${img(x.h,48)}${x.ot?'<small class="mut">OT</small>':''}</div>`}).join('')}</div>`}
function standHTML(se){const T=standings(se);let h='<div class="gm-stand">';
 for(const c of ['AFC','NFC'])for(let d=0;d<4;d++){h+=`<div class="gm-card" style="margin:0"><table><caption>${c} ${DN[d]}</caption><tr><th>Team</th><th>W</th><th>L</th><th>T</th><th>PCT</th><th>PF</th><th>PA</th><th>DIFF</th></tr>${divTable(se,c,d).map(x=>`<tr class="${x.t==se.team?'me':''}"><td>${img(x.t,48)}${E(TN(x.t))}</td><td>${x.w}</td><td>${x.l}</td><td>${x.tie}</td><td>${x.pct.toFixed(3).replace(/^0/,'')}</td><td>${x.pf}</td><td>${x.pa}</td><td>${x.pf-x.pa>0?'+':''}${x.pf-x.pa}</td></tr>`).join('')}</table></div>`}
 h+='</div>'+seedsHTML(se);return h}
function seedsHTML(se){const T=standings(se),sd=c=>seeds(se,c);
 return `<div class="gm-card" style="margin-top:12px"><h3 class="gm-h3" style="margin-top:0">${se.ph=='reg'?'If the Season Ended Today':'Playoff Seeds'}</h3><div class="gm-stand">${['AFC','NFC'].map(c=>`<table><caption>${c}</caption>${sd(c).map((t,i)=>`<tr class="${t==se.team?'me':''}"><td>${i+1}. ${img(t,48)}${E(TN(t))}</td><td>${recTxt(T[t])}</td><td class="mut">${i<4?'Division winner':'Wild card'}</td></tr>`).join('')}</table>`).join('')}</div><p class="gm-sub" style="margin-top:8px">Seven teams from each conference make the playoffs: the four division winners and three wild cards. The 1 seed gets a week off!</p></div>`}
function bracketHTML(se){if(!se.po)return `<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Playoff Bracket</h3><p class="gm-sub">The playoffs start after Week 17. Win your division to get a home game!</p></div>${seedsHTML(se)}`;
 const rs=se.po.rounds,tm=(t,s,sc,g)=>{if(t==null)return `<div class="gm-tm tbd"><i></i><span></span><span>To be decided</span><b></b></div>`;const lose=g&&g.d&&winner(g)!=t;return `<div class="gm-tm${lose?' lose':''}${t==se.team?' me':''}"><i>${s||''}</i>${img(t,48)}<span title="${E(TN(t))}">${E(AB(t))}</span><b>${g&&g.d?sc:''}</b></div>`};
 const mu=(g,big)=>g?`<div class="gm-mu${big?' big':''}">${tm(g.a,g.asd,g.as,g)}${tm(g.h,g.hsd,g.hs,g)}</div>`:`<div class="gm-mu${big?' big':''}">${tm(null)}${tm(null)}</div>`;
 const col=(title,games,n,big)=>`<div class="gm-col"><h4>${title}</h4>${Array.from({length:n},(_,i)=>mu(games&&games[i],big)).join('')}</div>`;
 const conf=(c,i)=>rs[i]?rs[i].filter(g=>g.conf==c):null;
 const bye=c=>`<div class="gm-mu">${tm(se.po.seeds[c][0],1,'',null)}<div class="gm-tm tbd"><i></i><span></span><span>Bye week</span><b></b></div></div>`;
 return `<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Playoff Bracket</h3><div class="gm-brk">
 <div class="gm-col"><h4>AFC Wild Card</h4>${bye('AFC')}${[0,1,2].map(i=>mu(conf('AFC',0)[i])).join('')}</div>${col('AFC Divisional',conf('AFC',1),2)}${col('AFC Title',conf('AFC',2),1)}
 ${col('The Big Game',rs[3],1,true)}
 ${col('NFC Title',conf('NFC',2),1)}${col('NFC Divisional',conf('NFC',1),2)}<div class="gm-col"><h4>NFC Wild Card</h4>${bye('NFC')}${[0,1,2].map(i=>mu(conf('NFC',0)[i])).join('')}</div></div>
 ${se.champ!=null?`<p class="gm-sub" style="margin-top:10px;font-size:18px">Champions: <b>${E(CITY(se.champ))} ${E(TN(se.champ))}</b></p>`:''}</div>`}
function statsHTML(se){const T=standings(se),me=T[se.team],P=Object.entries(se.my.players).map(([n,p])=>({n,...p}));
 const lead=(f,lab)=>{const b=P.slice().sort((a,b)=>b[f]-a[f])[0];return b&&b[f]?`<div><small>${lab}</small><b>${b[f]}</b><small>${E(b.n)}</small></div>`:''};
 return `<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">${E(TN(se.team))} Season</h3><div class="gm-lead"><div><small>Record</small><b>${recTxt(me)}</b></div><div><small>Points scored</small><b>${me.pf}</b></div><div><small>Points allowed</small><b>${me.pa}</b></div><div><small>Games you coached</small><b>${se.my.played}</b></div></div>
 <h3 class="gm-h3">Leaders From Games You Coached</h3><div class="gm-lead">${lead('py','Passing yards')}${lead('ry','Rushing yards')}${lead('recy','Receiving yards')}${lead('td','Touchdowns')}</div>
 ${P.length?`<table class="gm-box" style="margin-top:12px"><tr><th>Player</th><th>Pass Yds</th><th>Rush Yds</th><th>Catches</th><th>Rec Yds</th><th>TD</th></tr>${P.sort((a,b)=>(b.py+b.ry+b.recy)-(a.py+a.ry+a.recy)).slice(0,10).map(p=>`<tr><td>${E(p.n)}</td><td>${p.py}</td><td>${p.ry}</td><td>${p.rec}</td><td>${p.recy}</td><td>${p.td}</td></tr>`).join('')}</table>`:'<p class="gm-sub">Play a game yourself to start tracking your players.</p>'}</div>`}
function histHTML(){const h=SS().hist||[];return `<div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Season History</h3>${h.length?`<div class="gm-sched">${h.map(x=>`<div class="gm-wk" style="grid-template-columns:70px 40px minmax(0,1fr) auto"><span class="gm-w">${x.year}</span>${img(x.team,80)}<span class="gm-o">${E(TN(x.team))} · ${x.w}-${x.l}${x.t?'-'+x.t:''}<small>Champion: ${E(TN(x.champ))}</small></span><span class="gm-res ${x.res=='Champions!'?'W':''}">${E(x.res)}</span></div>`).join('')}</div>`:'<p class="gm-sub">Finish a season to see it here.</p>'}</div>`}
function newSeasonHTML(se){const s=S(),me=setup.ste??s.team??28;
 return `<div class="gm-card"><h2 class="gm-h2">Start a Season</h2><p class="gm-sub">Coach your team through a 17-game season against real division rivals. Win your division, make the playoffs, and win the Big Game to earn a trophy!</p>
 <div class="gm-vs" style="grid-template-columns:1fr"><div>${img(me,200)}<b>${E(CITY(me))} ${E(TN(me))}</b><small class="mut">${E(divOf(me))}</small></div></div>
 <h3 class="gm-h3">Difficulty</h3><div class="seg" style="width:100%">${[['rookie','Rookie'],['pro','Pro'],['allpro','All-Pro']].map(([k,l])=>`<button data-gm="sdiff" data-v="${k}" aria-pressed="${(setup.sdiff||'pro')==k}">${l}</button>`).join('')}</div>
 <h3 class="gm-h3">Quarter Length</h3><div class="seg" style="width:100%">${[[180,'3 minutes'],[240,'4 minutes'],[360,'6 minutes']].map(([k,l])=>`<button data-gm="sqlen" data-v="${k}" aria-pressed="${(setup.sqlen||240)==k}">${l}</button>`).join('')}</div>
 <div class="gm-row" style="margin-top:18px"><button class="acc gm-btn gm-big" data-gm="goseason">Start the ${E(TN(me))} Season!</button></div></div>
 <div class="gm-card"><h3 class="gm-h3" style="margin-top:0">Pick Your Team</h3><div class="gm-teams">${TM().map((t,i)=>`<button data-gm="steam" data-v="${i}" aria-pressed="${me==i}">${img(i,88)}${E(t[1])}</button>`).join('')}</div></div>${histHTML()}`}
const TROPHY=(c1,c2)=>`<svg viewBox="0 0 200 260" aria-hidden="true"><defs><linearGradient id="gmTg" x1="0" x2="1"><stop offset="0" stop-color="#8d9299"/><stop offset=".45" stop-color="#f4f6f8"/><stop offset=".6" stop-color="#c9ced4"/><stop offset="1" stop-color="#7b8087"/></linearGradient></defs><path d="M100 18c-10 30-14 52-12 70 2 22 6 44 6 70h12c0-26 4-48 6-70 2-18-2-40-12-70z" fill="url(#gmTg)" stroke="#555" stroke-width="2"/><ellipse cx="100" cy="40" rx="26" ry="16" transform="rotate(-35 100 40)" fill="url(#gmTg)" stroke="#555" stroke-width="2"/><path d="M86 48l26-14" stroke="#777" stroke-width="2"/><path d="M80 158h40l14 40H66z" fill="url(#gmTg)" stroke="#555" stroke-width="2"/><rect x="52" y="198" width="96" height="40" rx="6" fill="${c1}" stroke="${c2}" stroke-width="4"/><text x="100" y="225" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="20" fill="${c2}">CHAMPS</text></svg>`;
let troCel=null;
function trophyHTML(se){const t=(SS().trophies||[])[0]||{};if(troCel!=se.id){troCel=se.id;setTimeout(()=>{try{HUD.celebrate(se.team,`${TN(se.team)} are the CHAMPIONS!`,depth(se.team).QB);HUD.confetti(PC(se.team),AC(se.team),320)}catch(e){}sfx('horn');sfx('roar');say(`The ${TN(se.team)} are the champions! What a season, Coach!`)},300);}
 return `<div class="gm-trophy" style="--tp:${PC(se.team)}">${TROPHY(PC(se.team),AC(se.team))}<h2>CHAMPIONS!</h2><p style="font-size:20px;margin:8px 0">The ${se.year} ${E(CITY(se.team))} ${E(TN(se.team))} win the Big Game${t.us!=null?`, ${t.us}–${t.them} over the ${E(TN(t.opp))}`:''}!</p><p style="opacity:.85">Record: ${E(t.rec||'')}. The trophy is in your Trophy Case forever.</p></div>
 <div class="gm-dec"><button class="acc" data-gm="case">Open the Trophy Case</button><button data-gm="stab" data-v="po">See the Bracket</button></div>`}
function caseHTML(){const tr=SS().trophies||[];return `<div class="gm-card"><h2 class="gm-h2">Trophy Case</h2><p class="gm-sub">Every championship you win as head coach lives here.</p>${tr.length?`<div class="gm-case">${tr.map(t=>`<div class="gm-tc">${TROPHY(PC(t.team),AC(t.team))}<b>${t.year} ${E(TN(t.team))}</b><small class="mut">${E(t.rec)} · Beat the ${E(TN(t.opp))} ${t.us}–${t.them}</small></div>`).join('')}</div>`:'<p class="gm-sub">No trophies yet. Start a season and win the Big Game!</p>'}</div>${histHTML()}`}
function seasonClick(a,v){const se=SE();
 switch(a){
  case 'stab':stab=v;trophyNow=false;tab='season';return render();
  case 'steam':setup.ste=+v;return render();
  case 'sdiff':setup.sdiff=v;return render();
  case 'sqlen':setup.sqlen=+v;return render();
  case 'goseason':{const s=SS();if(s.cur&&s.cur.done)finishSeason(s.cur);s.cur=newSeason(setup.ste??S().team??28,setup.sdiff||'pro',setup.sqlen||240);stab='sched';persist();sfx('roar');return render()}
  case 'newseason':stab='new';return render();
  case 'playmine':{const g=G();if(g&&g.ph!='final'&&!confirm('You have a game going. Replace it with this season game?'))return;return playMine()}
  case 'resume':tab='game';return render();
  case 'simmine':return simMine();
  case 'simround':advance(se);persist();return render();
  case 'simall':{let n=0;while(n++<40&&!se.done){const gm=myGameOf(se);if(gm){finishGame(gm,se.ph=='post');gm.simmed=true}advance(se)}persist();return render()}
  case 'seetrophy':trophyNow=true;return render();
  case 'case':tab='case';trophyNow=false;return render();
 }}

/* ---------- boot: undo a field snap that a reload interrupted ---------- */
(function(){const g=G();if(g&&g.snap){const s=S(),sv=g.snap.saved;if(sv){s.team=sv.team;if(!g.snap.done){s.mode=sv.mode;s.drive={...sv.drive}}}g.snap=null;save()}})();
window.__gm={TEST,fieldRes,endQuarter,myTimeout,G,SE,GS,newGame,simToEnd,simToEnd0,snapField,myPlays,findPlay,cpuCov,coachPlay,coachCov,cpuPlay,fitv,resolve,apply,standings,seeds,buildSchedule,render,doKick,snapCpu,snapQuick,myFourth,simToMyBall,advance,set tab(v){tab=v},get tab(){return tab},set stab(v){stab=v}};
})();
