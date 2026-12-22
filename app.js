{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const CU=n=>{try{return window.claude&&window.claude.use?window.claude.use(n):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
const clone=o=>JSON.parse(JSON.stringify(o));
const todayStr=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fmtDay=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})};

/* ---------- state ---------- */
const KEY='huddle.v3';
const BASE={team:28,level:1,mode:'drive',coach:'',depth:{},names:{},mine:[],games:[],sel:null,def:'rand',xp:0,badges:[],lessons:{},stats:{driveTD:0,calls:0,flags:0,chal:0,saved:0},drive:{ytg:75,down:1,dist:10,pts:0},tts:false,t:0};
let S=clone(BASE);
try{const v=JSON.parse(localStorage.getItem(KEY));if(v)S={...S,...v,stats:{...BASE.stats,...(v.stats||{})},drive:{...BASE.drive,...(v.drive||{})}};
 else{const o=JSON.parse(localStorage.getItem('huddle.v2'));if(o){S.team=o.team??28;S.level=o.level||1;S.mine=o.mine||[];S.games=(o.games||[]).map(g=>({...g,t:Date.now()}))}}}catch(e){}
let DB=null,UID=null,synced=false,wTimer=0;const dirtyG=new Set();
const setSync=t=>{$('#sync').textContent=t};
function save(){S.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(DB&&synced){clearTimeout(wTimer);wTimer=setTimeout(push,700)}}
function touch(g){g.t=Date.now();dirtyG.add(g.id);save()}
async function push(){if(!DB)return;try{const {games,...rest}=S;await DB.doc(`data/users/${UID}/state`).set({key:'state',t:S.t,blob:JSON.stringify(rest)});
 for(const id of [...dirtyG]){const g=S.games.find(x=>x.id==id);dirtyG.delete(id);await DB.doc(`data/users/${UID}/${id}`).set(g?{key:id,t:g.t,blob:JSON.stringify(g)}:{key:id,t:Date.now(),del:true})}
 setSync('Synced to your account')}catch(e){setSync('Saved on this device')}}
async function initSync(){try{const db=await CU('db'),user=await CU('user');if(!db||!user)return;const id=await user.id();if(!id)return;DB=db;UID=id;
 db.collection(`data/users/${id}`).onSnapshot(snap=>{if(snap.metadata&&snap.metadata.fromCache&&!snap.docs.length)return;applyRemote(snap)},()=>setSync('Saved on this device'))}catch(e){}}
function applyRemote(snap){
 let ch=false;const seen=new Set();let remoteT=0;
 for(const d of snap.docs){const v=d.data()||{},k=v.key||d.id;
  if(k=='state'){remoteT=v.t||0;if((v.t||0)>(S.t||0)&&v.blob){try{const r=JSON.parse(v.blob);const g=S.games;S={...S,...r,games:g};S.t=v.t;ch=true}catch(e){}}}
  else if(k&&k.startsWith('g')){seen.add(k);const loc=S.games.find(x=>x.id==k);
   if(v.del){if(loc){S.games=S.games.filter(x=>x.id!=k);ch=true}}
   else if(!loc||(v.t||0)>(loc.t||0)){try{const g=JSON.parse(v.blob);S.games=S.games.filter(x=>x.id!=k);S.games.push(g);ch=true}catch(e){}}}}
 if(!synced){synced=true;S.games.forEach(g=>{if(!seen.has(g.id))dirtyG.add(g.id)});if((S.t||0)>remoteT||dirtyG.size)push();else setSync('Synced to your account')}
 if(ch){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}renderAll()}
}

/* ---------- names ---------- */
const depthOf=i=>({...realDepth(i),...(S.depth[i]||{})});
const N=k=>depthOf(S.team)[k]||TAG[k];
const sitNow=()=>S.mode=='drive'?S.drive:null;

/* ---------- toast / xp / badges ---------- */
function toast(h){const d=document.createElement('div');d.innerHTML=h;$('#toast').appendChild(d);setTimeout(()=>d.remove(),2600)}
const RANKS=[[0,'Rookie Coach'],[150,'Position Coach'],[400,'Coordinator'],[800,'Head Coach'],[1500,'Hall of Fame Coach']];
const rankOf=x=>{let i=0;RANKS.forEach((r,j)=>{if(x>=r[0])i=j});return i};
function addXP(n,why){queueMicrotask(()=>HUD.emit('xp',{n,why}));const r0=rankOf(S.xp);S.xp+=n;toast(`<b>+${n} XP</b> · ${esc(why)}`);const r1=rankOf(S.xp);if(r1>r0)setTimeout(()=>{toast(`Promoted to <b>${RANKS[r1][1]}</b>!`);confetti(TEAMS[S.team][2],accOf(S.team),90)},700);checkBadges();save();renderHome()}
const BADGES=[{id:'td',l:'TD',n:'First Touchdown',t:'Score a touchdown on a drive'},{id:'film',l:'FS',n:'Film Study',t:'Finish 3 Coach School lessons'},{id:'det',l:'DD',n:'Defense Detective',t:'Get 5 Coach’s Challenges right'},{id:'play',l:'PM',n:'Playmaker',t:'Draw and save your own play'},{id:'mic',l:'MIC',n:'Broadcaster',t:'Make 10 calls in the Broadcast Booth'},{id:'drv',l:'DM',n:'Drive Master',t:'Score 3 drive touchdowns'},{id:'ref',l:'REF',n:'Sheriff',t:'Throw 5 flags'},{id:'hc',l:'HC',n:'Head Coach',t:'Reach 800 XP'}];
function checkBadges(){const st=S.stats,has={td:st.driveTD>=1,film:Object.keys(S.lessons).length>=3,det:st.chal>=5,play:st.saved>=1,mic:st.calls>=10,drv:st.driveTD>=3,ref:st.flags>=5,hc:S.xp>=800};
 BADGES.forEach(b=>{if(has[b.id]&&!S.badges.includes(b.id)){S.badges.push(b.id);setTimeout(()=>toast(`Badge unlocked: <b>${b.n}</b>`),400)}})}

/* ---------- sheet ---------- */
function sheet(html,after){$('#sheetBody').innerHTML=html;$('#sheet').hidden=false;$('#sheet .sc').scrollTop=0;if(after)after($('#sheetBody'))}
const closeSheet=()=>{$('#sheet').hidden=true;$('#sheetBody').innerHTML=''};
$('#sheet').addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('#sheet').hidden)closeSheet()});
document.addEventListener('click',e=>{const c=e.target.closest('[data-cov]');if(c){e.preventDefault();covSheet(c.dataset.cov)}const f=e.target.closest('[data-form]');if(f){e.preventDefault();formSheet(f.dataset.form)}});
const covChip=(c,cls='')=>`<button class="cov ${cls}" data-cov="${c}">${COVN[c]}</button>`;

/* ---------- diagrams ---------- */
const NS='http://www.w3.org/2000/svg';
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
function turfSVG(y0,h){let s='';for(let y=Math.floor(y0/50)*50;y<y0+h;y+=50)s+=`<rect x="0" y="${y}" width="533" height="50" fill="${(y/50)%2?'#1b4e2c':'#1f5631'}"/><line x1="0" x2="533" y1="${y}" y2="${y}" stroke="#ffffff30" stroke-width="2"/>`;return s+`<line x1="0" x2="533" y1="${L}" y2="${L}" stroke="#4f8dff" stroke-width="3"/>`}
function offSVG(F,lab){let s='';[222,244,266,288,310].forEach(x=>s+=`<rect x="${x-9}" y="${L+3}" width="18" height="18" rx="4" fill="var(--p)" stroke="var(--acc)" stroke-width="2"/>`);for(const k in F)s+=`<g data-k="${k}"><circle cx="${F[k][0]}" cy="${L+F[k][1]}" r="12" fill="var(--p)" stroke="var(--acc)" stroke-width="3"/>${lab?`<text x="${F[k][0]}" y="${L+F[k][1]+4}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${TAG[k]}</text>`:''}</g>`;return s}
function covSVG(cov,form,pre){
 const F=FORMS[form||'f11'].p,off=offFrom(F),D=mkDef(off,cov);let z='',d='',ln='';
 D.forEach((q,i)=>{let ex=q.x,ey=q.y;
  if(q.mode=='zone'){ex=q.zx;ey=q.zy;const deep=q.zy<L-150;z+=`<ellipse class="zn" cx="${q.zx}" cy="${q.zy}" rx="${deep?(cov=='c4'?62:cov=='c2'?120:84):64}" ry="${deep?50:30}" fill="${deep?'#4fa3ff':'#ffd84d'}" fill-opacity=".18" stroke="${deep?'#7cc0ff':'#ffd84d'}" stroke-dasharray="6 5" stroke-width="2"/>`}
  else if(q.mode=='man'){const m=off[q.m];ex=m.x;ey=m.y-22;ln+=`<line class="zn" x1="${ex}" y1="${ey}" x2="${m.x}" y2="${m.y-12}" stroke="#ff8b8b" stroke-width="3" stroke-dasharray="4 4"/>`}
  else if(q.mode=='rush'){ex=266;ey=L+30;ln+=`<line class="zn" x1="${q.x}" y1="${q.y+12}" x2="262" y2="${L+F.QB[1]-14}" stroke="#ff6b6b" stroke-width="3" marker-end="url(#ar)"/>`}
  else{ey=q.y+4}
  if(pre){ex=q.x;ey=q.y}
  d+=`<g class="dd" style="transform:translate(${q.x}px,${q.y}px)" data-x="${ex}" data-y="${ey}"><path d="M-9-9L9 9M9-9L-9 9" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`});
 return `<svg class="dia" viewBox="0 120 533 370"><defs><marker id="ar" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff6b6b"/></marker></defs>${turfSVG(120,370)}${pre?'':z+ln}${offSVG(F)}${d}</svg>`;
}
function animDia(root){const svg=root.querySelector('svg.dia');if(!svg)return;svg.classList.remove('go');svg.querySelectorAll('.dd').forEach(g=>{g.style.transition='none';g.style.transform=g.style.transform.replace(/translate\([^)]*\)/,g.dataset.ox?`translate(${g.dataset.ox}px,${g.dataset.oy}px)`:'$&')});
 svg.querySelectorAll('.dd').forEach(g=>{if(!g.dataset.ox){const m=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(g.style.transform);if(m){g.dataset.ox=m[1];g.dataset.oy=m[2]}}});
 void svg.getBoundingClientRect();
 setTimeout(()=>{svg.querySelectorAll('.dd').forEach(g=>{g.style.transition='';g.style.transform=`translate(${g.dataset.x}px,${g.dataset.y}px)`});svg.classList.add('go')},350)}
function covSheet(c){const v=COVL[c];
 sheet(`<h2>${v.name}</h2><p class="mut">${esc(v.tell)}</p><div id="cd">${covSVG(c)}</div><div class="row"><button id="replay">Replay</button><span class="mut" style="font-size:13px">Blue = deep zones · Yellow = short zones · Red = man or blitz</span></div>
 <p style="margin-top:14px">${esc(v.what)}</p>
 <div class="kv"><div><h4>Strong against</h4>${esc(v.strong)}</div><div><h4>Weak against</h4>${esc(v.weak)}</div></div>
 <div class="kv" style="grid-template-columns:minmax(0,1fr)"><div><h4>How to beat it</h4>${esc(v.beat)}</div></div>
 <div class="ctl"><button class="acc" id="tryCov" style="flex:1">Try a play against ${v.name}</button></div>`,r=>{animDia(r);r.querySelector('#replay').onclick=()=>animDia(r);r.querySelector('#tryCov').onclick=()=>{closeSheet();const best=PLAYS.filter(p=>p.lv<=Math.max(S.level,1)).sort((a,b)=>fit(b,c)-fit(a,c))[0];if(S.level<2)S.level=2;S.def=c;save();goPlay(best,c)}})}
function formSheet(f){const F=FORMS[f];sheet(`<h2>${F.name} · ${F.pers} personnel</h2><svg class="dia" viewBox="0 280 533 200">${turfSVG(280,200)}${offSVG(F.p,1)}</svg><p>${esc(F.desc)}</p><p class="mut">Personnel numbers: the first number is how many running backs, the second is how many tight ends. Everyone else is a wide receiver. So ${F.pers} means ${F.pers[0]} back${F.pers[0]=='1'?'':'s'} and ${F.pers[1]} tight end${F.pers[1]=='1'?'':'s'}.</p>`)}

/* ---------- field + sim ---------- */
const svg=$('#field');
let cur=PLAYS[0],sim=null,running=false,editing=false,ep=null,slow=false,tool='draw',sel=null,forceCov=null;
const fview=()=>S.mode=='drive'?S.drive:{ytg:30,down:1,dist:10};
const CAM={y:0,ty:0,b0:null,b1:null,spot:null,raf:0};
function buildTurf(){
 const g=$('#turf');g.innerHTML='';const v=fview(),gy=L-v.ytg*10,own=gy+1000,y0=CAM.y-260,y1=CAM.y+H+260;CAM.b0=y0;CAM.b1=y1;
 for(let k=Math.floor((y0-gy)/50)-1;k<=Math.ceil((y1-gy)/50)+1;k++){const y=gy+k*50,yd=k*5;if(yd<0||yd>=100)continue;el('rect',{x:0,y,width:W,height:50,fill:k%2?'#1d5a2e':'#226433'},g)}
 if(gy-100>y0)el('rect',{x:0,y:y0,width:W,height:gy-100-y0,fill:'#0c1a12'},g);
 if(gy>y0-100){el('rect',{x:0,y:gy-100,width:W,height:100,style:'fill:var(--p)'},g);const t=el('text',{x:W/2,y:gy-32,'text-anchor':'middle','font-family':'Barlow Condensed,sans-serif','font-weight':800,'font-size':54,'letter-spacing':10,style:'fill:var(--acc2)'},g);t.textContent=tn(S.team).toUpperCase()}
 if(own<y1+100)el('rect',{x:0,y:own,width:W,height:100,fill:'#14301f'},g);
 for(let k=0;k<=20;k++){const y=gy+k*50;if(y<y0||y>y1)continue;el('line',{x1:0,x2:W,y1:y,y2:y,stroke:'#fff','stroke-width':k==0||k==20?5:2,opacity:.8},g);
  if(k%2==0&&k>0&&k<20)for(const x of [34,W-34]){const n=el('text',{x,y:y+9,'text-anchor':'middle','font-family':'Barlow Condensed,sans-serif','font-weight':700,'font-size':26,fill:'#fff',opacity:.6},g);n.textContent=Math.min(k*5,100-k*5)}}
 for(let y=Math.max(gy,y0)+((L-Math.max(gy,y0))%10);y<Math.min(own,y1);y+=10)for(const x of [2,208,317,W-10])el('line',{x1:x,x2:x+8,y1:y,y2:y,stroke:'#fff','stroke-width':1.5,opacity:.5},g);
 const mid=gy+500;if(mid>y0-60&&mid<y1+60)el('image',{href:logoUrl(S.team,200),x:W/2-55,y:mid-55,width:110,height:110,opacity:.5},g);
 el('line',{x1:0,x2:W,y1:L,y2:L,stroke:'#4f8dff','stroke-width':3},g);
 const fd=L-v.dist*10;if(fd>gy+2)el('line',{x1:0,x2:W,y1:fd,y2:fd,stroke:'#ffd84d','stroke-width':3},g);
}
/* ---------- player sprites: top-down, game style ----------
   Each player is <g outer translate> [ring] shadow <g body rotate> legs arms pads helmet </g> number tag </g>.
   Local coords face up (-y). animate(dt) works out a pose per player every frame from how he is moving
   and what the play is doing; render() writes about eight transforms per player. */
const OPPC=['#c8102e','#ff7a00','#ffc20e','#6b2fa3','#1e88e5','#00a19a','#e8e8e8'];
const rgbOf=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
const cdist=(a,b)=>{const x=rgbOf(a),y=rgbOf(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
function kits(){const [,,p]=TEAMS[S.team],a=accOf(S.team),o=OPPC.slice(0,6).sort((u,v)=>Math.min(cdist(v,p),cdist(v,a))-Math.min(cdist(u,p),cdist(u,a)))[0];
 return{off:{j:p,tr:a,h:p,hs:a,pa:'#dfe3e8',gl:a,num:'#fff',ns:'#0b0f14',fm:'#c9ced6'},
  def:{j:'#f2f4f7',tr:o,h:o,hs:'#ffffff',pa:o,gl:o,num:o,ns:'#0b0f14',fm:'#3a3f46'}}}
const ONUM={QB:3,RB:28,FB:44,X:11,Z:18,S:15,S2:17,TE:87,T2:85,T3:82},OLN=[71,66,55,62,77],DNUM={DL:[91,97,94,99],LB:[54,52,48,50],NB:[26],CB:[24,21],S:[32,38]};
const RAD=180/Math.PI,clamp01=v=>v<0?0:v>1?1:v,ease=v=>v*v*(3-2*v),wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const mixC=(h,t,w)=>{const a=rgbOf(h),b=rgbOf(t);return'#'+a.map((v,i)=>Math.round(v+(b[i]-v)*w).toString(16).padStart(2,'0')).join('')};
function grads(K){const df=svg.querySelector('defs');for(const side of ['off','def']){const kt=K[side];
  for(const [id,base,hi,lo,cx] of [['gP',kt.j,.32,.3,'38%'],['gH',kt.h,.6,.4,'34%']]){const gid=id+side;let g=df.querySelector('#'+gid);if(g)g.remove();
   g=el('radialGradient',{id:gid,cx,cy:'30%',r:'78%'},df);el('stop',{offset:'0','stop-color':mixC(base,'#ffffff',hi)},g);el('stop',{offset:'.5','stop-color':base},g);el('stop',{offset:'1','stop-color':mixC(base,'#000000',lo)},g)}
  kt.gP=`url(#gP${side})`;kt.gH=`url(#gH${side})`}}
function sprite(par,kt,num,tag,ring){const g=el('g',{},par);
 const leg=x=>`<rect x="${x-3}" y="-3" width="6" height="11" rx="3" fill="${kt.pa}" stroke="#0006" stroke-width=".7"/><ellipse cx="${x}" cy="-3.8" rx="3.2" ry="3.9" fill="#14171b"/>`;
 const arm=x=>`<line x1="${x}" y1="-1" x2="${x}" y2="-9" stroke="#252a31" stroke-width="5.4" stroke-linecap="round"/><circle cx="${x}" cy="-10.4" r="3" fill="${kt.gl}" stroke="#0007" stroke-width=".8"/>`;
 g.innerHTML=`<ellipse class="sh" rx="13" ry="9.5" fill="#000" opacity=".3"/><g class="b"><g class="lL">${leg(-5.5)}</g><g class="lR">${leg(5.5)}</g><g class="aL">${arm(-12.5)}</g><g class="aR">${arm(12.5)}</g>`+
  `<rect x="-14.5" y="-6.2" width="29" height="12.8" rx="6.3" fill="${kt.gP||kt.j}" stroke="#05080c" stroke-width="1.3"/><path d="M-14.2-1.2h5.4M8.8-1.2h5.4" stroke="${kt.tr}" stroke-width="2.4"/><path d="M-6 5.2h12" stroke="${kt.tr}" stroke-width="1.6" opacity=".9"/>`+
  `<circle cy="-3" r="7.8" fill="${kt.gH||kt.h}" stroke="#05080c" stroke-width="1.5"/><path d="M0-10.3V4.3" stroke="${kt.hs}" stroke-width="2.6"/><ellipse cx="-3" cy="-6.4" rx="2.3" ry="1.4" fill="#fff" opacity=".38"/>`+
  `<path d="M-5.4-8.2Q0-16.4 5.4-8.2M-2.7-12.4v3M2.7-12.4v3" fill="none" stroke="${kt.fm}" stroke-width="1.7" stroke-linecap="round"/></g>`+
  `<text class="nm" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="9.5" fill="${kt.num}" stroke="${kt.ns}" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round">${num}</text>`+
  (tag?`<text class="tg" y="27" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" stroke="#0b0f14" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round">${tag}</text>`:'');
 if(ring)g.insertBefore(el('circle',{r:19,fill:'none',stroke:'#ffd84d','stroke-width':3}),g.firstChild);
 const q=c=>g.querySelector(c);return{g,b:q('.b'),lL:q('.lL'),lR:q('.lR'),aL:q('.aL'),aR:q('.aR'),nm:q('.nm'),sh:q('.sh'),tg:q('.tg')}}
function actorsOf(s){const A=[];for(const k in s.off)A.push(s.off[k]);s.ol.forEach(o=>A.push(o));s.def.forEach(d=>A.push(d));return A}
function initAnim(o,role,ang,sc){o.a={role,ang,ph:Math.random()*6,spd:0,lx:o.x,ly:o.y,sc,dir:ang}}
const near=(o,list,r)=>{let b=null,m=r;for(const t of list){const d=Math.hypot(t.x-o.x,t.y-o.y);if(d<m){m=d;b=t}}return b};
const angTo=(o,t)=>Math.atan2(t.x-o.x,-(t.y-o.y));
function animate(dt){const s=sim;if(!s)return;s.vt=(s.vt||0)+dt;const vt=s.vt,p=s.play,q=s.off.QB,c=s.carrier,fx=s.fx,pre=s.t<=0&&!s.done;
 const passing=p.t=='pass'||(p.t=='rpo'&&s.rpo=='pass');
 for(const o of actorsOf(s)){const a=o.a;if(!a)continue;
  if(dt>0){const vx=(o.x-a.lx)/dt,vy=(o.y-a.ly)/dt,m=Math.hypot(vx,vy);a.spd+=(Math.min(m,140)-a.spd)*Math.min(1,dt*10);if(m>6)a.dir=Math.atan2(vx,-vy)}
  a.lx=o.x;a.ly=o.y;
  const amp=clamp01(a.spd/78);a.ph+=dt*(5+a.spd*.13);const sw=Math.sin(a.ph);
  const P={lL:-9*amp*sw,lR:9*amp*sw,aL:[.12+.1*amp*sw,5.5*amp*sw],aR:[-.12+.1*amp*sw,-5.5*amp*sw],fw:1.8*amp,sx:1,sy:1+.04*amp*Math.abs(sw),jump:0,ox:0,oy:0,rot:.08*amp*sw};
  let face=a.spd>10?a.dir:a.ang,hold=null;
  const stance=()=>{P.lL=4;P.lR=1.5;P.aL=[.5,-2.5];P.aR=[-.5,-2.5];P.sy=.94;P.fw=1.5};
  const push=(t)=>{const j=1.4*Math.sin(vt*17+o.x);P.aL=[.28,-5.5+j];P.aR=[-.28,-5.5-j];P.fw=2.6;const ch=Math.sin(vt*13+o.x);P.lL=3*ch;P.lR=-3*ch;if(t)face=angTo(o,t)};
  const reach=f=>{P.aL=[.3*f+.12*(1-f),-7*f+P.aL[1]*(1-f)];P.aR=[-.3*f-.12*(1-f),-7*f+P.aR[1]*(1-f)]};
  if(a.role=='sk'&&pre){P.lL=-3.5;P.lR=3;P.aL=[.3,-1.5];P.aR=[-.3,-1.5];face=0}
  if(a.role=='ol'){face=0;if(pre)stance();else{const t=near(o,s.def,34);push(t);face=Math.max(-.45,Math.min(.45,wrapA(face)))}}
  else if(a.role=='dl'||(a.role=='db'&&pre)){
   if(pre){if(a.role=='dl'){stance();face=Math.PI}else{P.aL=[.35,-2];P.aR=[-.35,-2];P.lL=2.5;P.lR=-1.5;face=Math.PI}}
   else{const t=near(o,s.ol,27);if(t&&!(c&&Math.hypot(c.x-o.x,c.y-o.y)<30))push(t)}}
  if(!pre&&(a.role=='dl'||a.role=='db')){const t=c||null;
   if(a.role=='db'&&!c&&!s.air&&!s.done&&o.mode!='rush')face=angTo(o,q);
   if(t&&Math.hypot(t.x-o.x,t.y-o.y)<30)reach(1);
   if(o.miss&&vt-(o.missV||0)<.7){const g=(vt-o.missV)/.7;P.rot=.7*Math.sin(Math.PI*g);P.aL=[-.9,-2];P.aR=[.9,-2];P.fw=-2}}
  if(a.role=='qb'){
   if(pre){P.aL=[.55,-2.5];P.aR=[-.55,-2.5];P.lL=2;P.lR=2;face=0}
   else if(!s.ev){face=0;P.aL=[.75,1];P.aR=[-.75,1];hold='chest';
    if(p.t=='pass'&&s.t>p.at-.32){const f=ease(clamp01((s.t-(p.at-.32))/.32)),r=s.off[p.to];P.aR=[-.75+3.15*f,-1];P.aL=[.75-.3*f,-3*f];hold='hand';if(r)face=wrapA(angTo(o,r)*.8)}}
   else if(s.relT!=null&&vt-s.relT<.35){const g=ease(clamp01((vt-s.relT)/.3));P.aR=[2.4-3.2*g,-4*g];P.aL=[.45,-1];if(s.air)face=angTo(o,{x:s.air.tx,y:s.air.ty})}
   else if(s.hoT!=null&&vt-s.hoT<.4&&c&&c!==o){P.aL=[.6,-5];P.aR=[-.2,-6];face=angTo(o,c)*.7}
   else if(c!==o&&a.spd<12){P.aL=[.2,0];P.aR=[-.2,0]}}
  if(o===c&&!pre){hold='tuck';P.aR=[-.6,2.5]}
  if(s.air&&s.air.to==o.k&&a.role!='qb'){const f=clamp01((s.air.k-.62)/.38);if(f>0){reach(f);P.jump=Math.sin(Math.PI*Math.min(1,f*1.1))*.9;if(f>.4)face=wrapA(face+wrapA(angTo(o,{x:s.air.fx,y:s.air.fy})-face)*.35)}}
  if(o===c&&s.catT!=null&&vt-s.catT<.22){reach(1-(vt-s.catT)/.22);hold='hands'}
  if(o===c&&c.jk!=null&&vt-c.jk<.32){const g=Math.sin(Math.PI*(vt-c.jk)/.32);P.ox+=Math.cos(a.ang)*c.jd*8*g;P.oy+=Math.sin(a.ang)*c.jd*8*g;P.rot+=c.jd*.35*g}
  if(fx){const f=clamp01((vt-fx.t0)/.32);
   if((fx.kind=='tackle'||fx.kind=='sack')&&fx.d){const tk=fx.d,vic=fx.c,ux=(vic.x-tk.x),uy=(vic.y-tk.y),ul=Math.hypot(ux,uy)||1;
    if(o===vic){if(fx.fa==null)fx.fa=Math.atan2(ux,-uy);face=fx.fa;P.ox+=ux/ul*7*f;P.oy+=uy/ul*7*f;P.sy=1+.42*f;P.sx=1-.06*f;P.lL=6*f;P.lR=8*f;P.aL=[-.6*f,-3];P.aR=[.6*f,-3];P.fw=0;P.jump=-.3*f;a.down=1;if(hold)hold='tuck'}
    if(o===tk){face=Math.atan2(ux,-uy);P.ox+=ux/ul*9*f;P.oy+=uy/ul*9*f;P.sy=1+.45*f;P.lL=7*f;P.lR=7*f;P.aL=[.55,-7];P.aR=[-.55,-7];P.fw=2;P.jump=-.3*f;a.down=1}}
   if(fx.kind=='int'&&o===fx.d){const g=vt-fx.t0;if(g<.3){reach(1);P.jump=Math.sin(Math.PI*g/.3)*.9}else hold='tuck';if(g>=.3)P.aR=[-.6,2.5]}
   if(fx.kind=='inc'){const g=clamp01((vt-fx.t0)/.35);if(o===fx.r){reach(1-g);P.jump=Math.sin(Math.PI*g)*.6*(1-g)}if(o===fx.d){P.aR=[-.9+2.2*ease(g),-6];P.jump=Math.sin(Math.PI*g)*.7}}
   if(fx.kind=='td'&&o===fx.c){const g=vt-fx.t0;P.aL=[.15,-8.5];P.aR=[-.15,-8.5];P.jump=Math.abs(Math.sin(g*9))*.8*Math.max(0,1-g/1.2);hold='up'}}
  const turn=fx&&a.down?14:11;a.ang+=wrapA(face-a.ang)*Math.min(1,dt*turn);if(dt==0)a.ang=face;
  a.P=P;a.hold=hold}
 if(fx&&(fx.kind=='tackle'||fx.kind=='sack')&&fx.d&&!fx.dust&&vt-fx.t0>.16)dust((fx.d.x+fx.c.x)/2,(fx.d.y+fx.c.y)/2);
 if(s.dust){const g=clamp01((vt-s.dust.t0)/.75);s.dust.parts.forEach(([n,ang,r0])=>{const d=5+16*Math.sqrt(g)*r0;n.setAttribute('cx',(Math.cos(ang)*d).toFixed(1));n.setAttribute('cy',(Math.sin(ang)*d*.7-6*g).toFixed(1));n.setAttribute('r',(2.5+5.5*g*r0).toFixed(1));n.setAttribute('opacity',(.85*(1-g)).toFixed(2))});if(g>=1){s.dust.g.remove();s.dust=null}}
}
function dust(x,y){const s=sim;s.fx.dust=1;const g=el('g',{transform:`translate(${x.toFixed(1)},${y.toFixed(1)})`});const B=$('#ballG');B.insertBefore(g,B.firstChild);
 s.dust={g,t0:s.vt,parts:Array.from({length:8},(_,i)=>[el('circle',{r:3,fill:i%2?'#e9e2cf':'#cfc6ad'},g),i/8*Math.PI*2+Math.random()*.5,.7+Math.random()*.5])}}
const f1=v=>v.toFixed(1);
function handAt(o,side){const a=o.a,P=a.P,arm=side<0?P.aL:P.aR,sx=12.5*side,th=arm[0],v=-9.4+arm[1],hx=sx-v*Math.sin(th),hy=-1+v*Math.cos(th);
 const sc=a.sc,lx=hx*sc*P.sx,ly=hy*sc*P.sy-P.fw,A=a.ang+P.rot,c=Math.cos(A),n=Math.sin(A);return[o.x+P.ox+lx*c-ly*n,o.y+P.oy-P.jump*6+lx*n+ly*c]}
function render(){const s=sim;
 for(const o of actorsOf(s)){const a=o.a,sp=o.spr;if(!a||!sp||!a.P)continue;const P=a.P,A=a.ang+P.rot,j=P.jump,sc=a.sc;
  sp.g.setAttribute('transform',`translate(${f1(o.x+P.ox)},${f1(o.y+P.oy-j*6)})`);
  sp.sh.setAttribute('transform',`translate(${f1(2.5+j*3)},${f1(3.5+j*7)}) scale(${(sc*(1-j*.18)*(P.sy>1.1?1.15:1)).toFixed(2)})`);
  sp.b.setAttribute('transform',`rotate(${f1(A*RAD)}) translate(0,${f1(-P.fw)}) scale(${(sc*P.sx*(1+j*.12)).toFixed(3)},${(sc*P.sy*(1+j*.12)).toFixed(3)})`);
  sp.lL.setAttribute('transform',`translate(0,${f1(P.lL)})`);sp.lR.setAttribute('transform',`translate(0,${f1(P.lR)})`);
  sp.aL.setAttribute('transform',`rotate(${f1(P.aL[0]*RAD)},-12.5,-1) translate(0,${f1(P.aL[1])})`);sp.aR.setAttribute('transform',`rotate(${f1(P.aR[0]*RAD)},12.5,-1) translate(0,${f1(P.aR[1])})`);
  const nd=6.2*sc*P.sy;sp.nm.setAttribute('transform',`translate(${f1(-nd*Math.sin(A))},${f1(nd*Math.cos(A)+3.3)})`);
  if(sp.tg){const show=s.t<=0&&!s.done;if(sp.tgOn!==show){sp.tg.style.display=show?'':'none';sp.tgOn=show}}}
 const B=s.ball,bs=s.bsh;let bx,by,br=0,bsc=1,shOn=false,gx=0,gy=0;
 if(s.air){const a=s.air,k=Math.min(1,a.k),d=Math.hypot(a.tx-a.fx,a.ty-a.fy);gx=a.fx+(a.tx-a.fx)*k;gy=a.fy+(a.ty-a.fy)*k;const h=Math.sin(Math.PI*k)*Math.min(30,8+d*.12);bx=gx;by=gy-h;bsc=1+Math.sin(Math.PI*k)*.45;br=Math.atan2(a.ty-a.fy,a.tx-a.fx)*RAD;shOn=true}
 else{const fx=s.fx,h=fx&&fx.kind=='int'?fx.d:(s.ballAt?null:(s.carrier||s.off.QB));
  if(h&&h.a&&h.a.P){const a=h.a,P=a.P,A=a.ang+P.rot;
   if(a.hold=='tuck'){const sc=a.sc,lx=9.5*sc,ly=-1*sc,c=Math.cos(A),n=Math.sin(A);bx=h.x+P.ox+lx*c-ly*n;by=h.y+P.oy-P.jump*6+lx*n+ly*c;br=A*RAD-90}
   else if(a.hold=='hand'||a.hold=='up'){[bx,by]=handAt(h,1);br=A*RAD-60}
   else if(a.hold=='hands'){const l=handAt(h,-1),r=handAt(h,1);bx=(l[0]+r[0])/2;by=(l[1]+r[1])/2;br=A*RAD}
   else{const sc=a.sc,lx=0,ly=-10.5*sc,c=Math.cos(A),n=Math.sin(A);bx=h.x+P.ox+lx*c-ly*n;by=h.y+P.oy+lx*n+ly*c;br=A*RAD}}
  else if(s.ballAt){const fx2=s.fx,g=fx2?s.vt-fx2.t0:0;bx=s.ballAt[0]+g*14*Math.min(1,g);by=s.ballAt[1]+6-Math.abs(Math.sin(g*9))*7*Math.exp(-g*3);br=g*540}
  else{const q=s.off.QB;bx=q.x;by=q.y-12}}
 B.setAttribute('transform',`translate(${f1(bx)},${f1(by)}) rotate(${f1(br)}) scale(${bsc.toFixed(2)})`);
 if(bs){bs.style.display=shOn?'':'none';if(shOn)bs.setAttribute('transform',`translate(${f1(gx+2)},${f1(gy+3)})`)}}
let FAST=false;
function setup(p,cov,force){
 if(!FAST){cancelAnimationFrame(praf);cancelAnimationFrame(CAM.raf);
  /* the new line of scrimmage is where the last play ended: shift the view by that much, then ease home */
  let y=CAM.spot!=null?CAM.y+(L-CAM.spot):(CAM.y<-1?CAM.y:0);CAM.spot=null;y=Math.max(-900,Math.min(0,y));CAM.y=y;CAM.b0=null;svg.setAttribute('viewBox',`0 ${y.toFixed(1)} ${W} ${H}`);buildTurf();if(y<-.5)setTimeout(camHome,0)}
 const F={...FORMS[p.f].p,...(p.pos||{})},off={};
 for(const k in F){const [x,dy]=F[k];off[k]={k,x,y:L+dy,sx:x,sy:L+dy,path:(p.r[k]||[]).map(a=>[a[0],L+a[1],a[2]]),sp:SPEED[k],vx:0,vy:0,wt:0}}
 const ol=[222,244,266,288,310].map(x=>({x,y:L+12}));
 const def=cov&&(!editing||force)?mkDef(off,cov):[];
 sim={t:0,vt:0,off,ol,def,cov,carrier:null,air:null,ev:0,got:0,done:false,end:.7+Math.random()*1.8,play:p,ballAt:null,goal:L-fview().ytg*10,fx:null,dust:null};
 for(const k in off)initAnim(off[k],k=='QB'?'qb':'sk',0,k=='QB'?1.2:/^(TE|T2|T3|FB)$/.test(k)?1.22:k=='RB'?1.18:1.15);
 ol.forEach(o=>initAnim(o,'ol',0,1.12));def.forEach(d=>initAnim(d,d.r=='DL'?'dl':'db',Math.PI,d.r=='DL'?1.15:d.r=='LB'?1.18:1.12));
 if(p.at===0&&(!editing||force)&&p.to&&off[p.to])give(p.to);
 if(FAST)return;
 paint();draw(0);
 $('#hudPlay').textContent=p.n||'New play';
 $('#hudDef').innerHTML=def.length?(S.level>=3||forceCov?`Defense: ${COVN[cov]}`:'Defense: hidden'):'No defense';
}
function paint(){
 const s=sim,p=s.play,R=$('#routes'),O=$('#off'),D=$('#def'),Z=$('#zones'),X=$('#reads'),B=$('#ballG');
 [R,O,D,Z,X,B].forEach(g=>g.innerHTML='');
 const hot=new Set([p.to,p.alt]);
 if((S.level>=3||forceCov)&&s.def.length)s.def.forEach(d=>{if(d.mode=='zone'&&d.zy<L-150)el('ellipse',{cx:d.zx,cy:d.zy,rx:s.cov=='c2'?120:s.cov=='c4'?62:84,ry:50,fill:'#4fa3ff','fill-opacity':.12,stroke:'#7cc0ff','stroke-opacity':.5,'stroke-dasharray':'6 5','stroke-width':2},Z)});
 for(const k in s.off){const o=s.off[k],r=p.r[k];if(!r||!r.length)continue;
  el('polyline',{points:[[o.sx,o.sy],...r.map(a=>[a[0],L+a[1]])].join(' '),fill:'none',stroke:hot.has(k)?'#ffd84d':'#fff','stroke-width':3,'stroke-linejoin':'round',opacity:hot.has(k)?1:.75,'marker-end':hot.has(k)?'url(#ay)':'url(#aw)'},R)}
 const K=kits();grads(K);s.ol.forEach((o,i)=>{o.spr=sprite(O,K.off,OLN[i],null)});
 for(const k in s.off){const o=s.off[k];o.spr=sprite(O,K.off,jersey(S.team,N(k))||ONUM[k]||'',TAG[k],editing&&sel===k)}

 const dc={};s.def.forEach(d=>{const i=dc[d.r]=(dc[d.r]||0)+1;d.spr=sprite(D,K.def,(DNUM[d.r]||[])[i-1]||'',null)});
 if(S.level>=3&&!editing&&p.t=='pass'){const a=analyze(p,null,N);if(a.R)a.R.slice().sort((x,y)=>y.sc-x.sc).slice(0,3).forEach((r,i)=>{const o=s.off[r.k];el('circle',{cx:o.sx+15,cy:o.sy+15,r:9,fill:'#ffd84d'},X);const t=el('text',{x:o.sx+15,y:o.sy+19,'text-anchor':'middle','font-size':12,'font-weight':800,fill:'#111'},X);t.textContent=i+1})}
 s.bsh=el('ellipse',{rx:6,ry:3.4,fill:'#000',opacity:.3},B);s.ball=el('g',{},B);el('path',{d:'M-8 0Q0-5.6 8 0Q0 5.6-8 0Z',fill:'#8b4513',stroke:'#3d1f08','stroke-width':1.1},s.ball);el('path',{d:'M-5.2-2.3v4.6M5.2-2.3v4.6M-2.6 0h5.2M-1.3-1.1v2.2M0-1.1v2.2M1.3-1.1v2.2',stroke:'#fff','stroke-width':.9,fill:'none'},s.ball);
}
let praf=0;
function draw(dt){animate(dt||0);camFollow(dt||0);render()}
/* ---------- camera: the field's viewBox follows the ball ----------
   Before the snap it sits on the line of scrimmage (the drawing view). During the play it keeps the
   ball about 42% down from the top, leads a pass toward where it will be caught, and shows the end
   zone on a touchdown. Turf is drawn for a band around the view and rebuilt when the view nears its edge.
   svgPt uses getScreenCTM, so drawing still maps correctly wherever the view is. */
function camSet(y){CAM.y=y;svg.setAttribute('viewBox',`0 ${y.toFixed(1)} ${W} ${H}`);if(CAM.b0==null||y<CAM.b0+40||y+H>CAM.b1-40)buildTurf()}
function camTarget(){const s=sim;if(!s||(s.t<=0&&!s.done))return 0;let by;
 if(s.air){const a=s.air,k=clamp01(a.k),y=a.fy+(a.ty-a.fy)*k;by=y+(a.ty-y)*.35}
 else{const fx=s.fx,h=fx&&fx.kind=='int'?fx.d:(s.ballAt?{y:s.ballAt[1]}:(s.carrier||s.off.QB));by=h?h.y:L}
 let ty=by-H*.42;if(s.fx&&s.fx.kind=='td')ty=Math.min(ty,s.goal-130);
 return Math.max(s.goal-160,Math.min(0,ty))}
function camFollow(dt){if(FAST||!sim)return;CAM.ty=camTarget();if(dt<=0)return;const d=CAM.ty-CAM.y;if(Math.abs(d)<.3)return;camSet(CAM.y+d*Math.min(1,dt*3.2))}
/* ease back to the line of scrimmage after a play (setup moved the field under the camera) */
function camHome(){cancelAnimationFrame(CAM.raf);let lt=performance.now();const f=ts=>{if(running)return;const dt=Math.min(.05,Math.max(0,ts-lt)/1000);lt=ts;const y=CAM.y*(1-Math.min(1,dt*4));if(Math.abs(y)<.5){camSet(0);return}camSet(y);CAM.raf=requestAnimationFrame(f)};CAM.raf=requestAnimationFrame(f)}

function move(p,dt,carry){if(p.wt>0){p.wt-=dt;return}let d=p.sp*dt;
 while(d>0&&p.path.length){const [tx,ty,w]=p.path[0],dx=tx-p.x,dy=ty-p.y,l=Math.hypot(dx,dy);if(l<=d){p.x=tx;p.y=ty;d-=l;p.path.shift();if(w){p.wt=w;return}}else{p.x+=dx/l*d;p.y+=dy/l*d;p.vx=dx/l;p.vy=dy/l;d=0}}
 if(d>0){if(carry){p.y-=d;p.vx=0;p.vy=-1}else{p.vx=0;p.vy=0}}}
const predict=(p,T)=>{const c={x:p.x,y:p.y,path:p.path.map(a=>a.slice()),sp:p.sp,wt:p.wt};move(c,T,false);return c};
function give(k){sim.carrier=sim.off[k]||sim.off.QB;sim.got=sim.t}
function throwTo(k){const s=sim,q=s.off.QB,r=s.off[k];if(!r)return give('QB');let T=Math.hypot(r.x-q.x,r.y-q.y)/BSP,pt=r;for(let i=0;i<4;i++){pt=predict(r,T);T=Math.max(.25,Math.hypot(pt.x-q.x,pt.y-q.y)/BSP)}s.air={fx:q.x,fy:q.y,tx:pt.x,ty:pt.y,dur:T,k:0,to:k};s.relT=s.vt}
function step(dt){const s=sim,p=s.play;s.t+=dt;
 if(!s.ev&&s.t>=p.at){s.ev=1;if(p.t=='run'){give(p.to);s.hoT=s.vt}else if(p.t=='pass')throwTo(p.to);else{const crash=s.def.length?s.def.some(d=>d.mode=='rush')||Math.random()<.5:Math.random()<.5;s.rpo=crash?'pass':'run';crash?throwTo(p.alt):(give(p.to),s.hoT=s.vt)}}
 for(const k in s.off)move(s.off[k],dt,s.off[k]===s.carrier);
 s.ol.forEach(o=>{if(o.y>L+6)o.y-=12*dt});
 if(s.air){s.air.k+=dt/s.air.dur;if(s.air.k>=1){catchBall();if(s.done)return}}
 if(s.def.length)stepDef(dt);if(s.done)return;
 const c=s.carrier;if(c){if(c.y<=s.goal)return finish('td');if(c.x<6||c.x>W-6)return finish('oob');if(!s.def.length&&s.t-s.got>=s.end)return finish('down')}
 if(s.t>12)finish('down')}
function catchBall(){const s=sim,a=s.air;s.air=null;
 if(s.def.length){let nd=null,m=1e9;for(const d of s.def){const dd=Math.hypot(d.x-a.tx,d.y-a.ty);if(dd<m){m=dd;nd=d}}const r=Math.random();s.ballAt=[a.tx,a.ty];
  const ft=HUD.fieldTune,rc=ft?ft.reach:1,im=ft?ft.intm:1,cm=ft?ft.incm:1,air=(L-a.ty)/10;
  if(m<16*rc){if(r<.08*im)return finish('int',nd);if(r<.42*cm)return finish('inc',nd)}else if(m<28*rc&&r<.2*cm)return finish('inc',nd);
  /* in a game, long throws are harder to complete even when nobody is close */
  if(ft&&air>12&&Math.random()<Math.min(.5,(air-12)*ft.deep))return finish('inc',nd);s.ballAt=null}
 give(a.to);s.catT=s.vt}
function stepDef(dt){const s=sim,c=s.carrier,q=s.off.QB;
 for(const d of s.def){if(d.miss&&s.t-d.miss<.7)continue;let tx,ty,sp=d.sp*(HUD.fieldTune?HUD.fieldTune.defSp:1);
  if(c){tx=c.x;ty=c.y+c.vy*14;if(['DL','LB','NB'].includes(d.r)&&s.t-s.got<1.1)sp*=d.r=='DL'?.2:.4}
  else if(s.air){tx=s.air.tx;ty=s.air.ty;sp*=.88}
  else if(d.mode=='man'){const m=s.off[d.m];tx=m.x;ty=m.y-16;sp=Math.min(sp,m.sp*.93)}
  else if(d.mode=='zone'){tx=d.zx;ty=d.zy;let n=null,b=100;for(const k in s.off){if(k=='QB')continue;const o=s.off[k],dd=Math.hypot(o.x-d.zx,o.y-d.zy);if(dd<b){b=dd;n=o}}if(n){tx=d.zx*.4+n.x*.6;ty=Math.min(d.zy,n.y-10)*.5+(n.y-10)*.5}sp*=.8}
  else if(d.mode=='rush'){tx=q.x;ty=q.y}
  else{tx=s.t>3.2?q.x:d.hx;ty=s.t>3.2?q.y:L-4;sp*=.55}
  const dx=tx-d.x,dy=ty-d.y,l=Math.hypot(dx,dy);if(l>.5){const m=Math.min(l,sp*dt);d.x+=dx/l*m;d.y+=dy/l*m}
  if(!c&&!s.air&&!s.ev&&s.play.t!='run'&&Math.hypot(q.x-d.x,q.y-d.y)<14)return finish('sack',d);
  const blk=(d.r=='DL'&&s.t-s.got<1.6)||((d.r=='LB'||d.r=='NB')&&s.t-s.got<.7);
  if(c&&!blk&&s.t-s.got>.25&&Math.hypot(c.x-d.x,c.y-d.y)<14){if(!d.miss&&Math.random()<(HUD.fieldTune?HUD.fieldTune.miss:.25)){d.miss=s.t;d.missV=s.vt;c.jk=s.vt;c.jd=c.x>=d.x?1:-1;continue}return finish('tackle',d)}}}
const ROLE={DL:'defensive lineman',LB:'linebacker',NB:'nickel corner',CB:'cornerback',S:'safety'};
const ballOn=y=>y>50?`own ${100-y}`:y<50?`opponent ${y}`:'50';
function finish(kind,d){const s=sim;if(s.done)return;s.done=true;
 if(FAST){const cy=kind=='td'?s.goal:(kind=='inc'||kind=='int')?L:(kind=='sack'?s.off.QB:(s.carrier||s.off.QB)).y;s.res={kind,yds:Math.round((L-cy)/10)};return}
 const p=s.play,c=kind=='inc'||kind=='int'?s.off[p.t=='rpo'?p.alt:p.to]:(kind=='sack'?s.off.QB:(s.carrier||s.off.QB)),q=N('QB'),who=N(c.k);
 s.fx={kind,t0:s.vt,d,c,r:c};CAM.spot=S.mode=='drive'&&!editing&&kind!='td'&&kind!='int'?(kind=='inc'?L:(kind=='sack'?s.off.QB:c).y):null;
 const y=kind=='td'?s.goal:(kind=='inc'||kind=='int')?L:c.y,yds=Math.round((L-y)/10),v=fview(),left=v.ytg-yds;
 const spot=left<=0?'goal line':`${ballOn(left)} yard line`,gain=yds>0?`Gain of ${yds}.`:yds==0?'No gain.':`Loss of ${-yds}.`;
 const passed=p.t=='pass'||(p.t=='rpo'&&s.rpo=='pass');
 let call=p.t=='rpo'?`${q} reads the linebacker... ${s.rpo=='run'?`and hands it to ${who}! `:`and throws the bubble to ${who}! `}`:c.k=='QB'&&kind!='sack'?`${q} keeps it! `:passed?`${q} drops back, looks... fires for ${who}. `:kind=='sack'?`${q} drops back... `:`${q} hands it to ${who}. `;
 call+=({td:`${who} is in the end zone. TOUCHDOWN, ${tn(S.team)}!`,tackle:`Brought down by the ${d&&ROLE[d.r]} at the ${spot}. ${gain}`,oob:`Pushed out of bounds at the ${spot}. ${gain}`,down:`Down at the ${spot}. ${gain}`,inc:`Incomplete! The ${d&&ROLE[d.r]} knocks it away.`,int:`INTERCEPTED! The ${d&&ROLE[d.r]} jumps the route!`,sack:`SACKED by the ${d&&ROLE[d.r]}! ${gain}`})[kind];
 const big=kind=='td'?'TOUCHDOWN!':kind=='inc'?'Incomplete':kind=='int'?'Interception':kind=='sack'?`Sack, ${yds}`:(yds>=0?'+':'')+yds+' yards';
 const a=analyze(p,null,N);
 queueMicrotask(()=>HUD.emit('play',{kind,yds,call,big,play:p,cov:s.cov,team:S.team}));
 const fitTxt=s.cov&&a.best?(a.best.includes(s.cov)?`They were in ${covChip(s.cov,'good')} and this play is built to beat it. Good call, Coach.`:a.worst==s.cov?`They were in ${covChip(s.cov,'bad')}, this play's weak spot. Next time try a ${covChip(a.best[0])} beater.`:`They were in ${covChip(s.cov)}. This play works best against ${a.best.map(x=>covChip(x)).join(' ')}.`):'';
 let dmsg='';if(S.mode=='drive'&&!editing)dmsg=driveAfter(kind,kind=='inc'?0:yds);
 const live=S.games.filter(g=>!g.final&&(g.a==S.team||g.b==S.team));
 const r=$('#res');r.hidden=false;
 r.innerHTML=`<div class="rbig${kind=='td'?' td':''}">${big}</div><p style="margin:8px 0">${esc(call)}</p>${dmsg?`<p><b>${esc(dmsg)}</b></p>`:''}${fitTxt?`<p class="mut" style="line-height:2">${fitTxt}</p>`:''}
 ${kind=='td'&&live.length?`<div class="ctl"><select id="toGame" style="flex:1">${live.map(g=>`<option value="${g.id}">${esc(tn(g.a))} vs ${esc(tn(g.b))}</option>`).join('')}</select><button class="acc" id="addTD">Add TD to game</button></div>`:''}<div id="fourth"></div>`;
 const ab=$('#addTD');if(ab)ab.onclick=()=>{const g=S.games.find(x=>x.id==$('#toGame').value);if(!g)return;logEvent(g,g.a==S.team?0:1,passed?'ptd':'rtd',passed?[who,q]:[who],Math.max(1,yds),null,`${passed?q+' finds '+who+'... ':''}${who} for the TOUCHDOWN!`,true);ab.textContent='Added';ab.disabled=true};
 speak(call);
 if(kind=='td'){setTimeout(()=>celebrate(S.team,`${who} for the touchdown!`,who),350)}
 if(kind!='td'){S.xp+=2;save();renderHome()}
 fourthDown();
 if(S.mode=='drive')setTimeout(()=>{if(!running&&!editing&&sim.done&&$('#cele').hidden)setup(cur,pickCov())},kind=='td'?400:1800);
}
function driveAfter(kind,yds){const d=S.drive;let m='';
 if(kind=='td'){d.pts+=7;S.stats.driveTD++;m='Touchdown! Extra point is good: +7.';newDrive();addXP(15,'Touchdown')}
 else if(kind=='int'){m='Turnover! The defense takes over. New drive from your 25.';newDrive()}
 else{d.ytg-=yds;d.dist-=yds;
  if(d.ytg>=100){m='Safety! Tackled in your own end zone. New drive.';newDrive()}
  else if(d.dist<=0){d.down=1;d.dist=Math.min(10,d.ytg);m='First down!';S.xp+=3}
  else{d.down++;if(d.down>4){m='Turnover on downs. New drive from your 25.';newDrive()}}}
 save();renderDrive();return m}
function newDrive(){Object.assign(S.drive,{ytg:75,down:1,dist:10})}
function renderDrive(){const d=S.drive,b=$('#driveBar');
 if(S.mode!='drive'){b.innerHTML=`<div class="dn"><small>Practice</small><b>Any play</b></div><div class="grow"><small>Ball on</small><b>Opponent 30</b></div>`;return}
 b.innerHTML=`<div class="dn"><small>Down</small><b>${ord(d.down)} & ${d.dist>=d.ytg?'Goal':d.dist}</b></div><div class="grow"><small>Ball on</small><b>${ballOn(d.ytg).replace(/^\w/,c=>c.toUpperCase())}</b></div><div><small>Points</small><b>${d.pts}</b></div><div style="place-content:center"><button id="newDrv" style="min-height:34px;font-size:13px">New drive</button></div>`;
 $('#newDrv').onclick=()=>{newDrive();S.drive.pts=0;save();renderDrive();setup(cur,pickCov());$('#res').hidden=true}}
function fourthDown(){const d=S.drive,need=S.mode=='drive'&&d.down==4&&!editing;let box=$('#fourth');if(!box){if(!need)return;const r=$('#res');r.hidden=false;r.innerHTML='<div id="fourth"></div>';box=$('#fourth')}
 if(S.mode!='drive'||d.down!=4||editing){box.innerHTML='';return}
 const fgd=d.ytg+17,pr=Math.max(.05,Math.min(.98,1.02-(fgd-18)*.016)),adv=d.dist<=2&&d.ytg<=55?'go':fgd<=52?'fg':'punt';
 box.innerHTML=`<div class="card" style="background:var(--card2);margin-top:12px;padding:14px"><b style="font-size:18px">4th down! What's the call, Coach?</b>
 <p class="mut" style="margin:6px 0 0;font-size:14px">Coach says: ${adv=='go'?`Only ${d.dist} to go. Go for it!`:adv=='fg'?`A ${fgd}-yard field goal is a good bet. Take the points.`:'Too far to kick and too far to go. Punt it and play defense.'}</p>
 <div class="dec"><button id="d4go">Go for it</button><button id="d4fg">Field goal (${fgd} yds, ${Math.round(pr*100)}%)</button><button id="d4p">Punt</button></div></div>`;
 $('#d4go').onclick=()=>{box.innerHTML=''};
 $('#d4fg').onclick=()=>{audio();const ok=Math.random()<pr;if(ok){d.pts+=3;toast(`<b>It's GOOD!</b> ${fgd}-yard field goal, +3`);horn()}else toast(`No good! The ${fgd}-yard kick misses.`);if(adv=='fg')addXP(5,'Smart 4th-down call');newDrive();save();renderDrive();setup(cur,pickCov());$('#res').hidden=true};
 $('#d4p').onclick=()=>{toast('Punt! Your defense holds. Ball back at your 25.');if(adv=='punt')addXP(5,'Smart 4th-down call');newDrive();save();renderDrive();setup(cur,pickCov());$('#res').hidden=true}}
let raf=0,lt=0;
function loop(ts){const dt=Math.min(.05,(ts-lt)/1000)*(slow?.45:1);lt=ts;const n=Math.max(1,Math.ceil(dt*120));for(let i=0;i<n&&!sim.done;i++)step(dt/n);draw(dt);if(!sim.done)raf=requestAnimationFrame(loop);else{running=false;post()}}
function post(){const s=sim;let pl=performance.now();cancelAnimationFrame(praf);const f=ts=>{if(sim!==s||running)return;const dt=Math.min(.05,Math.max(0,ts-pl)/1000)*(slow?.45:1);pl=ts;draw(dt);if((s.fx&&s.vt-s.fx.t0<1.5)||Math.abs(CAM.ty-CAM.y)>1)praf=requestAnimationFrame(f)};praf=requestAnimationFrame(f)}
function pickCov(){if(forceCov)return forceCov;if(S.level<2)return null;if(S.level>=3&&S.def!='rand')return S.def;const o=S.level>=3?['c2','c3','c4','man','blitz']:['c2','c3','man'];return o[Math.random()*o.length|0]}
/* a drawn play runs with no defense in Practice; in a game (forceCov set by the game) it runs against the game's call */
function run(){audio();whistle();if(running)cancelAnimationFrame(raf);const p=editing?prep(ep):cur;setup(p,editing?forceCov:pickCov(),editing&&!!forceCov);forceCov=null;$('#res').hidden=true;running=true;lt=performance.now();raf=requestAnimationFrame(loop)}

/* the same field play run to the end with no drawing (balance tests) */
function fieldSim(p,cov,ytg){const sv={mode:S.mode,drive:{...S.drive}},sim0=sim;FAST=true;
 try{S.mode='drive';S.drive={...S.drive,ytg:ytg||75};setup(p,cov,true);let n=0;while(!sim.done&&n++<2400)step(1/120);return sim.res||{kind:'down',yds:0}}
 finally{FAST=false;S.mode=sv.mode;S.drive=sv.drive;sim=sim0}}
/* ---------- coach take ---------- */
function renderCoach(p){
 const a=analyze(p,sitNow(),N),h=[`<h3 style="font-size:20px;font-weight:800;letter-spacing:-.2px">Coach's take</h3>`];
 const chips=a.best?`<div class="tags">Best against ${a.best.map(c=>covChip(c,'good')).join('')}${a.worst?`<span style="margin-left:6px">Tough against</span> ${covChip(a.worst,'bad')}`:''}</div>`:'';
 if(a.kind=='pass'&&a.prim){
  h.push(`<p class="say">“Throw it to <b>${esc(N(a.prim.k))}</b> on the ${RN[a.prim.c]}.”</p>`,chips,`<p>${WHY[a.best[0]]}</p>`);
  a.con.forEach(c=>h.push(`<p class="mut">${c}</p>`));
  if(a.chk)h.push(`<p><b>Checkdown:</b> ${esc(N(a.chk.k))} on the ${RN[a.chk.c]}, if the first look is covered.</p>`);
  if(a.pick&&a.pick!==a.prim)h.push(`<p class="mut">You have the ball going to ${esc(N(a.pick.k))} on the ${RN[a.pick.c]}. That can work, but ${esc(N(a.prim.k))} is my first look against ${COVN[a.best[0]]}.</p>`);
 }else if(a.kind=='run'){
  h.push(`<p class="say">“Give it to <b>${esc(N(a.carrier))}</b> and run ${a.dir}.${a.alt?` If the linebacker crashes, throw to <b>${esc(N(a.alt))}</b>.`:''}”</p>`,chips,`<p>${a.why}</p>`);
  if(a.lead)h.push(`<p>${esc(a.lead)}</p>`);h.push(`<p class="mut">Watch out for ${a.bad}.</p>`);
 }
 if(a.sit)h.push(`<p><b>Situation:</b> ${esc(a.sit)}</p>`);
 if(a.warn.length)h.push(`<ul class="warn">${a.warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`);
 if(!editing)h.push(`<p class="mut" style="font-size:13px;margin-top:12px">Tap any coverage name to learn what it means. Formation: <button class="link" data-form="${p.f}">${FORMS[p.f].name} ${FORMS[p.f].pers}</button></p>`);
 $('#coach').innerHTML=h.join('');
}

/* ---------- play call ---------- */
let curForm='f11',kind='all',page=0;
const formsAvail=()=>Object.keys(FORMS).filter(f=>FORMS[f].lv<=S.level);
function listPlays(){if(curForm=='mine')return S.mine.filter(p=>kind=='all'||p.t==kind||(kind=='run'&&p.t=='rpo'));if(kind=='all')return PLAYS.filter(p=>p.f==curForm&&(p.lv||1)<=S.level);return [...PLAYS.filter(p=>p.lv<=S.level&&(p.t==kind||(kind=='run'&&p.t=='rpo'))),...S.mine.filter(p=>p.t==kind)]}
function mini(p,vb){const F={...FORMS[p.f].p,...(p.pos||{})},hot=new Set([p.to,p.alt]);
 let s=`<svg viewBox="${vb||'0 150 533 330'}" aria-hidden="true"><line x1="0" x2="533" y1="${L}" y2="${L}" stroke="#ffffff40" stroke-width="3"/><line x1="0" x2="533" y1="${L-100}" y2="${L-100}" stroke="#ffffff1a" stroke-width="3"/>`;
 for(const k in F){const r=p.r[k];if(!r||!r.length||(k=='QB'&&p.to!='QB'))continue;const st=[F[k][0],L+F[k][1]];s+=`<polyline points="${[st,...r.map(a=>[a[0],L+a[1]])].join(' ')}" fill="none" stroke="${hot.has(k)?'#ffd84d':'#fff'}" stroke-width="${hot.has(k)?8:5}" stroke-linejoin="round" stroke-linecap="round" opacity="${hot.has(k)?1:.7}"/>`}
 [222,244,266,288,310].forEach(x=>s+=`<rect x="${x-8}" y="${L+4}" width="16" height="16" rx="3" fill="#ffffff80"/>`);
 for(const k in F)s+=`<circle cx="${F[k][0]}" cy="${L+F[k][1]}" r="12" fill="${k=='QB'?'var(--acc)':'#fff'}"/>`;return s+'</svg>'}
function renderCall(){
 $$('#lv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l==S.level));$$('#mode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==S.mode));
 const fa=formsAvail();if(curForm!='mine'&&!fa.includes(curForm))curForm='f11';
 $('#forms').innerHTML=fa.map(f=>`<button data-f="${f}" aria-pressed="${f==curForm}"><b>${FORMS[f].name}</b><small>${FORMS[f].pers} personnel</small></button>`).join('')+(S.mine.length?`<button data-f="mine" aria-pressed="${curForm=='mine'}"><b>My plays</b><small>${S.mine.length} saved</small></button>`:'');
 $$('#kindTabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==kind));
 const all=listPlays(),pages=Math.max(1,Math.ceil(all.length/6));page=Math.min(page,pages-1);
 $('#cards').innerHTML=all.slice(page*6,page*6+6).map(p=>`<button class="pc" data-id="${esc(p.id)}" aria-pressed="${p.id==cur.id}">${mini(p)}<div><span class="rt">${p.t=='rpo'?'RPO':p.t=='run'?'RUN':'PASS'}</span><b>${esc(p.n)}</b><small>${FORMS[p.f].name} ${FORMS[p.f].pers}</small>${p.desc?`<small class="pdesc">${esc(p.desc)}</small>`:''}</div></button>`).join('')||'<p class="mut">No plays here yet.</p>';
 $('#pgTxt').textContent=`Page ${page+1} of ${pages}`;$('#prev').disabled=page==0;$('#next').disabled=page>=pages-1;
 $('#fdesc').innerHTML=curForm=='mine'?'Plays you drew yourself.':kind=='all'?`${esc(FORMS[curForm].desc)} <button class="link" data-form="${curForm}">See it</button>`:`Every ${kind} play you've unlocked.`;
 $('#defWrap').style.display=S.level>=3?'flex':'none';$('#defSel').value=S.def;
}
function pick(p,cov){cur=p;renderCall();renderCoach(p);$('#res').hidden=true;if(running){cancelAnimationFrame(raf);running=false}if(cov)forceCov=cov;setup(p,pickCov());fourthDown()}
function goPlay(p,cov){show('play');if(p){curForm=p.f;kind='all';page=0;pick(p,cov)}}
$('#forms').onclick=e=>{const b=e.target.closest('button');if(!b)return;curForm=b.dataset.f;kind='all';page=0;const ps=listPlays();if(ps[0]&&!ps.includes(cur))pick(ps[0]);else renderCall()};
$('#kindTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;kind=b.dataset.k;page=0;renderCall()};
$('#cards').onclick=e=>{const b=e.target.closest('.pc');if(!b)return;const id=b.dataset.id;pick(PLAYS.find(p=>p.id==id)||S.mine.find(p=>p.id==id))};
$('#prev').onclick=()=>{page--;renderCall()};$('#next').onclick=()=>{page++;renderCall()};
$('#defSel').onchange=e=>{S.def=e.target.value;save();setup(cur,pickCov())};
$('#lv').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.level=+b.dataset.l;save();if(cur.lv>S.level&&!cur.mine)cur=PLAYS[0];if(editing){fillForms();refreshEdit()}else pick(cur);renderSchool()};
$('#mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.mode=b.dataset.m;save();renderDrive();pick(cur)};
$('#run').onclick=run;
$('#reset').onclick=()=>{if(running){cancelAnimationFrame(raf);running=false}$('#res').hidden=true;editing?setup(ep):setup(cur,pickCov());fourthDown()};
$('#slow').onclick=e=>{slow=!slow;e.currentTarget.setAttribute('aria-pressed',slow)};

/* ---------- designer ---------- */
function prep(p){const q=clone(p),F={...FORMS[q.f].p,...(q.pos||{})};q.n=q.n||$('#eName').value.trim()||'New play';
 if(q.t=='pass'){q.at=throwAt(F,q.to,q.r);if(!q.r.QB||!q.r.QB.length)q.r.QB=[[F.QB[0],F.QB[1]+(F.QB[1]<40?38:12)]]}else q.at=q.to=='QB'?0:.55;return q}
function fillForms(){$('#eForm').innerHTML=[...new Set([...formsAvail(),ep.f])].filter(k=>!FORMS[k].snap).map(k=>`<option value="${k}"${k==ep.f?' selected':''}>${FORMS[k].name} (${FORMS[k].pers})</option>`).join('');fillTo()}
function fillTo(){const ks=Object.keys(FORMS[ep.f].p).filter(k=>ep.t=='run'||k!='QB');if(!ks.includes(ep.to))ep.to=ep.t=='run'?(ks.includes('RB')?'RB':'QB'):ks.find(k=>k!='QB');
 $('#eTo').innerHTML=ks.map(k=>`<option value="${k}"${k==ep.to?' selected':''}>${esc(N(k))} (${TAG[k]})</option>`).join('');$('#eType').value=ep.t}
function refreshEdit(){setup(ep);renderCoach(prep(ep))}
function startEdit(){if(running){cancelAnimationFrame(raf);running=false}editing=true;document.body.classList.add('editing');svg.classList.add('edit');
 const base=cur.t=='rpo'?{...cur,t:'pass',to:cur.alt}:cur;ep={f:(forceCov||FORMS[base.f].lv<=S.level)&&!FORMS[base.f].snap?base.f:'f11',pos:clone(base.pos||{}),r:{},t:base.t,to:base.to,n:''};
 if(ep.f==base.f)for(const k in base.r)if(k!='QB')ep.r[k]=clone(base.r[k]);sel=null;fillForms();$('#eName').value='';$('#res').hidden=true;refreshEdit()}
function stopEdit(){editing=false;document.body.classList.remove('editing');svg.classList.remove('edit');sel=null;pick(cur)}
$('#editBtn').onclick=startEdit;$('#eCancel').onclick=stopEdit;
$('#eForm').onchange=e=>{ep.f=e.target.value;ep.pos={};ep.r={};fillTo();refreshEdit()};
$('#eType').onchange=e=>{ep.t=e.target.value;fillTo();refreshEdit()};
$('#eTo').onchange=e=>{ep.to=e.target.value;refreshEdit()};
$('#eClear').onclick=()=>{ep.r={};refreshEdit()};
$('#tool').onclick=e=>{const b=e.target.closest('button');if(!b)return;tool=b.dataset.t;$$('#tool button').forEach(x=>x.setAttribute('aria-pressed',x==b))};
$('#eSave').onclick=()=>{const p=prep(ep);p.id='m'+Date.now();p.mine=true;p.lv=1;p.n=$('#eName').value.trim()||'My Play '+(S.mine.length+1);S.mine.push(p);S.stats.saved++;cur=p;curForm='mine';kind='all';addXP(20,'Designed a play');stopEdit()};
const svgPt=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
let drag=null,lastPt=null;
svg.addEventListener('pointerdown',e=>{if(!editing||running)return;const pt=svgPt(e);let k=null,best=30;for(const key in sim.off){const o=sim.off[key],d=Math.hypot(o.x-pt.x,o.y-pt.y);if(d<best){best=d;k=key}}
 if(!k)return;e.preventDefault();sel=k;drag=k;lastPt={x:sim.off[k].x,y:sim.off[k].y};if(tool=='draw'){ep.r[k]=[];if(ep.t=='pass'&&k!='QB'){ep.to=k;fillTo()}}svg.setPointerCapture(e.pointerId);setup(ep)});
svg.addEventListener('pointermove',e=>{if(!drag)return;const pt=svgPt(e);
 if(tool=='draw'){if(Math.hypot(pt.x-lastPt.x,pt.y-lastPt.y)<14)return;lastPt=pt;ep.r[drag].push([cl(pt.x),Math.round(Math.max(0,pt.y)-L)])}else{const y=Math.max(L+8,Math.min(H-10,pt.y)),x=cl(pt.x);ep.pos[drag]=[x,Math.round(y-L)]}setup(ep)});
const up=()=>{if(drag){drag=null;renderCoach(prep(ep))}};svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);

/* ---------- Coach School ---------- */
const TREE=[[1,'Flat',[[150,8],[200,-10]]],[2,'Slant',[[100,-28],[200,-95]]],[3,'Comeback',[[100,-150],[80,-125]]],[4,'Curl',[[100,-110],[112,-94]]],[5,'Out',[[100,-100],[30,-100]]],[6,'Dig',[[100,-110],[260,-110]]],[7,'Corner',[[100,-100],[30,-190]]],[8,'Post',[[100,-110],[220,-250]]],[9,'Go',[[100,-300]]],[0,'Hitch',[[100,-50],[104,-42]]]];
const OPOS={QB:'Quarterback: the leader. He takes the snap, hands it off or throws it.',RB:'Running back: carries the ball on runs, blocks, and catches short passes.',X:'Wide receiver (X): lines up on the line of scrimmage, far out wide. Runs routes and catches passes.',Z:'Wide receiver (Z): lines up a step off the line, far out wide on the other side.',S:'Slot receiver: lines up between the tackle and the outside receiver. Quick and great over the middle.',TE:'Tight end: half blocker, half receiver. Big and strong, lines up next to the tackle.',OL:'Offensive line (5 players): center, two guards, two tackles. They block to protect the QB and open holes for runs.'};
const DPOS={DL:'Defensive line: the big guys up front. They rush the quarterback and stop runs.',LB:'Linebackers: the middle of the defense. They tackle runners and cover short passes.',CB:'Cornerbacks: fast defenders who cover the wide receivers.',S:'Safeties: the last line of defense. They play deep, help on long passes, and make big tackles.',NB:'Nickel corner: an extra cornerback who covers the slot receiver.'};
const LESSONS=[
 {u:'Offense basics',id:'opos',t:'Who plays offense?',s:'Meet the 11 players and what each one does.',d:'opos',body:['The offense has 11 players. Five big linemen block. The quarterback runs the show. The rest are skill players who run and catch.','Tap any player on the field to learn his job.'],q:[{q:'Who takes the snap and throws the ball?',a:['Quarterback','Tight end','Center'],c:0,w:'The quarterback takes the snap from the center.'},{q:'How many offensive linemen are there?',a:['3','5','7'],c:1,w:'Five: a center, two guards and two tackles.'}]},
 {u:'Offense basics',id:'pers',t:'Personnel numbers',s:'What 11, 12, 21 and 20 mean.',d:'pers',body:['Coaches call personnel with two numbers. The first number is running backs. The second is tight ends. Everyone else is a wide receiver.','So 11 means 1 back and 1 tight end, which leaves 3 receivers. Tap the numbers to see each one.'],q:[{q:'What does 12 personnel mean?',a:['1 back, 2 tight ends','1 tight end, 2 backs','12 receivers'],c:0,w:'First number = backs, second = tight ends.'},{q:'In 21 personnel, how many wide receivers are on the field?',a:['1','2','3'],c:1,w:'2 backs + 1 tight end = 3, so 5 - 3 = 2 receivers.'}]},
 {u:'Offense basics',id:'tree',t:'The route tree',s:'Every route has a number, 0 through 9.',d:'tree',body:['Receivers run routes, the paths they follow. Coaches number them so a whole route is one quick word.','Tap a number to see that route. Odd numbers usually break toward the sideline. Even numbers break toward the middle.'],q:[{q:'Which route goes straight down the field as fast as possible?',a:['Slant (2)','Go (9)','Curl (4)'],c:1,w:'The 9, or go route, is straight and deep.'},{q:'Which route cuts toward the goal posts?',a:['Post (8)','Out (5)','Flat (1)'],c:0,w:'The post route breaks toward the goal posts in the middle.'}]},
 {u:'Offense basics',id:'runs',t:'Run plays',s:'Dive, zone, power, toss, counter and draw.',d:'runs',body:['Every run has a plan for where the runner goes and who blocks for him.','Tap a run to watch the running back’s path.'],q:[{q:'Which run looks like a pass first?',a:['Toss','Draw','Dive'],c:1,w:'On a draw the QB drops back like he will pass, then hands off.'},{q:'Which run fakes one way and then cuts back?',a:['Counter','Power','Sneak'],c:0,w:'The counter steps one way to fool the defense, then goes the other way.'}]},
 {u:'Reading the defense',id:'dpos',t:'Who plays defense?',s:'Linemen, linebackers, corners and safeties.',d:'dpos',body:['The defense also has 11 players, in three levels: the line up front, linebackers in the middle and defensive backs deep.','Tap a defender to learn his job.'],q:[{q:'Who covers wide receivers?',a:['Cornerbacks','Defensive tackles','Linebackers'],c:0,w:'Cornerbacks are the fast cover guys.'},{q:'Who is the last line of defense deep?',a:['Safeties','Defensive ends','Nose tackle'],c:0,w:'Safeties play deep.'}]},
 {u:'Reading the defense',id:'lc2',t:'Cover 2',s:'Two safeties deep, each with half the field.',cov:'c2',q:[{q:'In Cover 2, where are the holes?',a:['The deep middle and back corners','Right at the line','Nowhere'],c:0,w:'Two safeties split the field, so the deep middle and the corners open up.'},{q:'Which play is built to beat Cover 2?',a:['Smash','HB Dive','QB Sneak'],c:0,w:'Smash puts a corner route over the cornerback.'}]},
 {u:'Reading the defense',id:'lc3',t:'Cover 3',s:'Three deep thirds and four short zones.',cov:'c3',q:[{q:'How many defenders play deep in Cover 3?',a:['2','3','4'],c:1,w:'Two corners and one safety each take a third.'},{q:'Where should you throw against Cover 3?',a:['Seams and flats','Deep down the middle','Nowhere, it’s perfect'],c:0,w:'The seams between thirds and the flats underneath are open.'}]},
 {u:'Reading the defense',id:'lc4',t:'Cover 4',s:'Four defenders deep. Stay short.',cov:'c4',q:[{q:'Cover 4 is best at stopping...',a:['Deep passes','Short passes','Field goals'],c:0,w:'Four deep defenders take away the long ball.'},{q:'What beats Cover 4?',a:['Hitches, curls and runs','Four verticals','Hail Mary'],c:0,w:'Short and middle throws, plus runs.'}]},
 {u:'Reading the defense',id:'lman',t:'Cover 1 (man)',s:'Everyone follows one player.',cov:'man',q:[{q:'In man coverage, each defender...',a:['Follows one receiver','Guards an area','Rushes the QB'],c:0,w:'Man-to-man means one defender per receiver.'},{q:'Which routes beat man coverage?',a:['Crossing routes and slants','Only go routes','Screens only'],c:0,w:'Crossers make defenders chase through traffic.'}]},
 {u:'Reading the defense',id:'lblitz',t:'The blitz',s:'Extra rushers and no deep help.',cov:'blitz',q:[{q:'What should the QB do against a blitz?',a:['Throw it fast','Hold the ball','Run backward'],c:0,w:'Quick throws beat pressure.'},{q:'Why is a blitz risky for the defense?',a:['Nobody is deep to help','It’s against the rules','The QB can’t see'],c:0,w:'If a receiver gets free, nobody is left to stop him.'}]},
 {u:'Thinking like a coach',id:'safe',t:'Count the safeties',s:'The fastest way to read a defense.',d:'safe',body:['Before the snap, great quarterbacks count the safeties deep.','One deep safety (1-high) usually means Cover 3, Cover 1 or a blitz. Two deep safeties (2-high) usually means Cover 2 or Cover 4.','Tap a look to see what each one shows before the snap.'],q:[{q:'You see two safeties deep. What coverage is likely?',a:['Cover 2 or Cover 4','Cover 0 blitz','Cover 3'],c:0,w:'2-high means Cover 2 or Cover 4.'},{q:'You see zero safeties deep. What is coming?',a:['A blitz','Cover 4','A punt'],c:0,w:'No safety deep means Cover 0. Watch for the blitz!'}]},
 {u:'Thinking like a coach',id:'downs',t:'Downs and distance',s:'What to call on 1st, 3rd and 4th down.',d:'text',body:['You get 4 tries (downs) to go 10 yards. Make it and you get a new set of downs.','1st down: anything works. Mix runs and passes so the defense can’t guess.','3rd and long (7+ yards): passing is usually best. Throw past the yellow first-down line.','3rd or 4th and short (1-2 yards): power runs and QB sneaks are great.','4th down: go for it if it’s short, kick a field goal if you’re close, or punt if you’re far away.'],q:[{q:'It’s 3rd and 9. What’s usually the best call?',a:['A pass past the first-down line','A QB sneak','A punt'],c:0,w:'Runs rarely gain 9. Throw past the sticks.'},{q:'It’s 4th and 1 at midfield. A brave coach would...',a:['Go for it with a power run','Kick a 67-yard field goal','Throw a Hail Mary'],c:0,w:'One yard is short. A power run or sneak is a smart gamble.'}]},
 {u:'Thinking like a coach',id:'red',t:'The red zone',s:'Inside the 20, the field shrinks.',d:'text',body:['The red zone is inside the opponent’s 20-yard line.','The end zone is only 10 yards deep, so long routes run out of room. Defenders have less space to cover too.','Good red zone calls: fades to the corner, slants, quick outs, and power runs.'],q:[{q:'Why are deep routes harder in the red zone?',a:['The field is shorter','The ball is heavier','Receivers are tired'],c:0,w:'There’s only so much room before the back of the end zone.'}]}
];
const lessonDone=id=>!!S.lessons[id];
function lessonBody(l){
 if(l.cov){const v=COVL[l.cov];return{body:[v.what,`<b>What it looks like before the snap:</b> ${esc(v.tell)}`],dia:covSVG(l.cov),after:r=>{animDia(r);r.querySelector('#replay').onclick=()=>animDia(r)},extra:`<div class="row"><button id="replay">Replay</button><button id="tryCov2">Try a play against it</button></div><div class="kv"><div><h4>Strong against</h4>${esc(v.strong)}</div><div><h4>How to beat it</h4>${esc(v.beat)}</div></div>`}}
 if(l.d=='opos'){const F=FORMS.f11.p;return{dia:`<svg class="dia" viewBox="0 270 533 210">${turfSVG(270,210)}${offSVG(F,1)}<rect data-k="OL" x="205" y="${L+1}" width="122" height="22" fill="transparent"/></svg>`,extra:'<p class="fb" id="posTxt">Tap a player.</p>',after:r=>r.querySelector('svg').addEventListener('click',e=>{const g=e.target.closest('[data-k]');if(g)r.querySelector('#posTxt').textContent=OPOS[g.dataset.k]||OPOS.OL})}}
 if(l.d=='dpos'){const D=mkDef(offFrom(FORMS.f11.p),'c3');return{dia:`<svg class="dia" viewBox="0 150 533 330">${turfSVG(150,330)}${offSVG(FORMS.f11.p)}${D.map(d=>`<g data-k="${d.r}" style="cursor:pointer"><circle cx="${d.x}" cy="${d.y}" r="15" fill="#fff"/><text x="${d.x}" y="${d.y+4}" text-anchor="middle" font-size="11" font-weight="800" fill="#111">${d.r}</text></g>`).join('')}</svg>`,extra:'<p class="fb" id="posTxt">Tap a defender.</p>',after:r=>r.querySelector('svg').addEventListener('click',e=>{const g=e.target.closest('[data-k]');if(g)r.querySelector('#posTxt').textContent=DPOS[g.dataset.k]})}}
 if(l.d=='pers'){const order=['f10','f11','f12','f13','f20','f21'];return{dia:'<div id="pdia"></div>',extra:`<div class="row">${order.map(f=>`<button data-pf="${f}">${FORMS[f].pers}</button>`).join('')}</div><p class="fb" id="posTxt">Tap a number.</p>`,after:r=>{const showF=f=>{const F=FORMS[f];r.querySelector('#pdia').innerHTML=`<svg class="dia" viewBox="0 280 533 200">${turfSVG(280,200)}${offSVG(F.p,1)}</svg>`;r.querySelector('#posTxt').textContent=F.desc};showF('f11');r.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>showF(b.dataset.pf))}}}
 if(l.d=='tree'){return{dia:'<div id="tdia"></div>',extra:`<div class="row">${TREE.map(t=>`<button data-tr="${t[0]}" style="min-width:56px">${t[0]}</button>`).join('')}</div><p class="fb" id="posTxt">Tap a number.</p>`,after:r=>{const sh=n=>{const t=TREE.find(x=>x[0]==n);r.querySelector('#tdia').innerHTML=`<svg class="dia" viewBox="0 70 533 410">${turfSVG(70,410)}<polyline class="rt-draw" points="${[[100,L+12],...t[2].map(a=>[a[0],L+a[1]])].join(' ')}" fill="none" stroke="#ffd84d" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="100" cy="${L+12}" r="13" fill="var(--p)" stroke="var(--acc)" stroke-width="3"/><text x="100" y="${L+16}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">WR</text><text x="300" y="${L+70}" font-size="30" font-weight="800" fill="#fff" font-family="Barlow Condensed">${t[0]} · ${t[1]}</text></svg>`;r.querySelector('#posTxt').textContent=`The ${t[0]} route is the ${t[1].toLowerCase()}.`;requestAnimationFrame(()=>requestAnimationFrame(()=>r.querySelector('svg.dia').classList.add('go')))};sh(9);r.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>sh(+b.dataset.tr))}}}
 if(l.d=='runs'){const rs=PLAYS.filter(p=>p.t=='run'&&['f21','f12','f11','f20'].includes(p.f)).slice(0,8);const RX={dive:'Dive: straight ahead, fast and simple.',zone:'Zone: the runner follows his blockers and picks a hole.',power:'Power: blockers pull across to make a wall. Run behind them.',toss:'Toss: pitch it to the back and race to the edge.',counter:'Counter: fake one way, then cut back the other way.',draw:'Draw: look like a pass, then hand off late.'};
  return{dia:'<div id="rdia"></div>',extra:`<div class="row">${rs.map((p,i)=>`<button data-rp="${i}">${esc(p.n)}</button>`).join('')}</div><p class="fb" id="posTxt">Tap a run.</p>`,after:r=>{const sh=i=>{const p=rs[i],F=FORMS[p.f].p,c=p.to;r.querySelector('#rdia').innerHTML=`<svg class="dia" viewBox="0 200 533 280">${turfSVG(200,280)}<polyline class="rt-draw" points="${[[F[c][0],L+F[c][1]],...p.r[c].map(a=>[a[0],L+a[1]])].join(' ')}" fill="none" stroke="#ffd84d" stroke-width="6" stroke-linejoin="round"/>${offSVG(F,1)}</svg>`;r.querySelector('#posTxt').textContent=RX[p.run]||'';requestAnimationFrame(()=>requestAnimationFrame(()=>r.querySelector('svg.dia').classList.add('go')))};sh(0);r.querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>sh(+b.dataset.rp))}}}
 if(l.d=='safe'){const looks=[['c3','1-high'],['c2','2-high'],['blitz','0-high']];return{dia:'<div id="sdia"></div>',extra:`<div class="row">${looks.map(x=>`<button data-sl="${x[0]}">${x[1]}</button>`).join('')}</div><p class="fb" id="posTxt"></p>`,after:r=>{const sh=c=>{r.querySelector('#sdia').innerHTML=covSVG(c,'f11',true);r.querySelector('#posTxt').innerHTML=`${esc(COVL[c].tell)} Likely: ${covChip(c)}`};sh('c3');r.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>sh(b.dataset.sl))}}}
 return{};
}
function openLesson(id){const l=LESSONS.find(x=>x.id==id),b=lessonBody(l),paras=l.body||b.body||[];
 sheet(`<div class="dim" style="font-size:13px;font-weight:700">${esc(l.u)}</div><h2>${esc(l.t)}</h2>${paras.map(p=>`<p>${p.startsWith('<b>')?p:esc(p)}</p>`).join('')}${b.dia||''}${b.extra||''}
 <h3 style="font-size:20px;margin-top:22px">Quick check</h3>${l.q.map((q,i)=>`<div style="margin-top:12px"><b>${esc(q.q)}</b><div class="qopts" data-qi="${i}">${q.a.map((a,j)=>`<button data-a="${j}">${esc(a)}</button>`).join('')}</div><p class="mut" data-w="${i}" hidden style="margin-top:8px">${esc(q.w)}</p></div>`).join('')}
 <div class="ctl" style="margin-top:18px"><button class="acc" id="finL" style="flex:1" disabled>${lessonDone(id)?'Lesson complete':'Finish lesson · +50 XP'}</button></div>`,r=>{
  if(b.after)b.after(r);const tc=r.querySelector('#tryCov2');if(tc)tc.onclick=()=>{closeSheet();const best=PLAYS.filter(p=>p.lv<=3).sort((a,c)=>fit(c,l.cov)-fit(a,l.cov))[0];if(S.level<2)S.level=2;goPlay(best,l.cov)};
  let ans=0,right=0;r.querySelectorAll('.qopts').forEach(box=>box.onclick=e=>{const bt=e.target.closest('button');if(!bt||box.dataset.done)return;box.dataset.done=1;const q=l.q[+box.dataset.qi],ok=+bt.dataset.a==q.c;bt.classList.add(ok?'right':'wrong');box.children[q.c].classList.add('right');r.querySelector(`[data-w="${box.dataset.qi}"]`).hidden=false;ans++;if(ok){right++;if(!lessonDone(id))addXP(10,'Correct answer')}if(ans==l.q.length&&!lessonDone(id))r.querySelector('#finL').disabled=false});
  r.querySelector('#finL').onclick=()=>{if(lessonDone(id))return closeSheet();S.lessons[id]=1;addXP(50,'Lesson complete');checkBadges();save();closeSheet();renderSchool();renderHome()}})}

/* challenge */
let CH=null,streak=0;const CHSEEN=[];
/* Four kinds of challenge, so School is not one defense question on repeat: read the
   defense, call the play, name the formation or run/pass, and coach the situation.
   The last dozen are remembered and not asked again. */
const chPick=a=>a[Math.random()*a.length|0],shuf=a=>a.slice().sort(()=>Math.random()-.5);
function chalForm(){const fs=Object.keys(FORMS).filter(f=>FORMS[f].lv<=Math.max(2,S.level)&&!FORMS[f].snap);
 const p=chPick(PLAYS.filter(q=>fs.includes(q.f)&&(q.lv||1)<=Math.max(2,S.level)));
 if(Math.random()<.5){const opts=shuf([p.f,...shuf(fs.filter(f=>f!=p.f)).slice(0,2)]);
  return{key:'f'+p.id,tag:'name the formation',q:'What formation is this?',sub:'Look where the running backs and tight ends line up.',opts:opts.map(f=>FORMS[f].name),ans:FORMS[p.f].name,why:FORMS[p.f].desc,art:mini(p,'0 150 533 330'),play:p}}
 const run=p.t!='pass';
 return{key:'k'+p.id,tag:'run or pass',q:'Is this a run or a pass?',sub:`The yellow line is where the ball goes. Play: ${p.n}.`,opts:['Run','Pass'],ans:run?'Run':'Pass',why:p.desc||(run?'The ball carrier follows his blockers.':'Receivers run routes and the QB throws.'),art:mini(p,'0 150 533 330'),play:p}}
function chalSit(){const T=[
 ()=>{const y=30+(Math.random()*15|0);return{key:'s4go',q:`4th and inches at the other team's ${y}. What do you do?`,opts:['Go for it','Punt','Kick a field goal'],ans:'Go for it',why:'Less than a yard to go. A QB sneak almost always gets it, and a punt gives the ball away for very little.'}},
 ()=>{const y=20+(Math.random()*15|0),d=6+(Math.random()*5|0);return{key:'s4punt',q:`4th and ${d} at your own ${y}. What do you do?`,opts:['Punt','Go for it','Kick a field goal'],ans:'Punt',why:'You are deep in your own end. If you miss, they start close to your end zone. Punt it far away.'}},
 ()=>{const y=8+(Math.random()*12|0),d=5+(Math.random()*6|0);return{key:'s4fg',q:`4th and ${d} at the other team's ${y}. What do you do?`,opts:['Kick a field goal','Punt','Go for it'],ans:'Kick a field goal',why:'You are close enough for an easy kick, and that is a long way to go on one try. Take the 3 points.'}},
 ()=>{const d=9+(Math.random()*7|0);return{key:'s3long',q:`3rd and ${d}. Run or pass?`,opts:['Pass','Run'],ans:'Pass',why:'You need a lot of yards. Runs usually get a few, so throw it past the sticks.'}},
 ()=>({key:'s3short',q:'3rd and 1. What is the safest call?',opts:['A short run behind the big guys','A deep bomb','A punt'],ans:'A short run behind the big guys',why:'You only need one yard. Run where your blockers are biggest.'}),
 ()=>{const sec=20+(Math.random()*30|0),up=7+(Math.random()*8|0);return{key:'skneel',q:`You are winning by ${up}. ${sec} seconds left, and you have the ball. What now?`,opts:['Kneel down','Throw a deep pass','Punt'],ans:'Kneel down',why:'The QB takes a knee, the clock keeps running, and nobody can fumble. Game over, you win!'}},
 ()=>{const y=15+(Math.random()*10|0);return{key:'slastfg',q:`Losing by 2. 5 seconds left at the other team's ${y}. What now?`,opts:['Kick a field goal','Run up the middle','Kneel down'],ans:'Kick a field goal',why:'A field goal is 3 points. 3 is more than 2, so you win!'}},
 ()=>({key:'sclock',q:'You are losing and need to stop the clock. Which play stops it?',opts:['An incomplete pass','A run up the middle','A QB kneel'],ans:'An incomplete pass',why:'When a pass hits the ground, the clock stops. Running out of bounds stops it too.'}),
 ()=>({key:'sonside',q:'Losing by 6 with 1 minute left, and you must kick off. What kick?',opts:['Onside kick','Kick it deep','Fair catch'],ans:'Onside kick',why:'An onside kick goes just 10 yards so your team can try to grab it back.'}),
 ()=>({key:'s2pt',q:'You just scored to get within 1 point. 0:00 on the clock. Kick or go for 2?',opts:['Go for 2','Kick the extra point'],ans:'Go for 2',why:'The kick only ties it. Two points wins the game, so go for it!'}),
 ()=>({key:'sred',q:'You are at the 2-yard line. Which formation fits best?',opts:['Goal Line','Empty','Shotgun with 4 receivers'],ans:'Goal Line',why:'Goal Line puts big blockers in tight to push for the last two yards.'}),
 ()=>({key:'stwomin',q:'Two minutes left, losing by 4, ball on your own 25. What do you call?',opts:['Quick passes to the sideline','Slow runs up the middle','Punt'],ans:'Quick passes to the sideline',why:'Catch it and step out of bounds to stop the clock. That is the two-minute drill.'}),
 ()=>({key:'sblitz',q:'You see 6 defenders creeping up to the line. What is coming?',opts:['A blitz','A punt','A field goal'],ans:'A blitz',why:'Lots of rushers means a blitz. Throw it quick to the open man!'}),
 ];const c=chPick(T)();return{...c,tag:'coach the situation',sub:'Think like a head coach.',opts:shuf(c.opts)}}
function newChallenge(){
 const r=Math.random(),lv1=S.level==1;
 const kind=r<(lv1?.2:.25)?'read':r<(lv1?.45:.55)?'call':r<(lv1?.7:.75)?'form':'sit';
 if(kind=='form'||kind=='sit'){const q=kind=='form'?chalForm():chalSit();
  if(CHSEEN.includes(q.key)&&(newChallenge.n=(newChallenge.n||0)+1)<20)return newChallenge();newChallenge.n=0;
  CHSEEN.push(q.key);if(CHSEEN.length>12)CHSEEN.shift();CH={type:'quiz',...q};return renderChal()}
 const covs=S.level>=3?['c2','c3','c4','man','blitz']:S.level==2?['c2','c3','man','blitz']:['c2','c3','blitz'];
 const cov=covs[Math.random()*covs.length|0],type=kind;
 const down=1+(Math.random()*3|0),dist=[2,4,6,8,10][Math.random()*5|0],ytg=12+(Math.random()*50|0);
 if(type=='read'){if(CHSEEN.includes('r'+cov)&&(newChallenge.n=(newChallenge.n||0)+1)<20)return newChallenge();newChallenge.n=0;CHSEEN.push('r'+cov);if(CHSEEN.length>12)CHSEEN.shift();const opts=[cov,...covs.filter(c=>c!=cov).sort(()=>Math.random()-.5).slice(0,2)].sort(()=>Math.random()-.5);CH={type,cov,opts}}
 else{const pool=PLAYS.filter(p=>p.lv<=Math.max(2,S.level)&&p.t!='rpo'&&!(dist>=7&&down>=3&&p.t=='run'));const sc=pool.map(p=>[p,fit(p,cov)+(dist>=7&&p.t=='pass'?.1:0)+(dist<=2&&p.t=='run'?.15:0)]).sort((a,b)=>b[1]-a[1]);
  const top=sc.filter(x=>x[1]>=sc[0][1]-.04&&!CHSEEN.includes('c'+x[0].id)),best=top.length?chPick(top):sc[0],bad=sc.filter(x=>x[1]<best[1]-.35&&x[0].f!=best[0].f||x[1]<best[1]-.5).sort(()=>Math.random()-.5).slice(0,2);if(bad.length<2)return newChallenge();
  CHSEEN.push('c'+best[0].id);if(CHSEEN.length>12)CHSEEN.shift();CH={type,cov,down,dist,ytg,opts:[best[0],...bad.map(x=>x[0])].sort(()=>Math.random()-.5),best:best[0]}}
 renderChal()}
function renderChal(){if(!CH)newChallenge();const c=CH,box=$('#chal');
 if(c.type=='quiz'){
  box.innerHTML=`<div><div class="dim" style="font-size:13px;font-weight:700">Coach's Challenge · ${c.tag}</div><h2>${esc(c.q)}</h2><p class="mut">${esc(c.sub)} ${streak?`<span class="streak">Streak ${streak}</span>`:''}</p><div class="qopts" id="chOpts">${c.opts.map((o,i)=>`<button data-o="${i}">${esc(o)}</button>`).join('')}</div><div id="chFb"></div></div><div>${c.art?`<div class="chart">${c.art}</div>`:`<div class="chsit"><b>${esc(c.tag)}</b></div>`}</div>`;
  $('#chOpts').onclick=e=>{const b=e.target.closest('button');if(!b||CH.done)return;CH.done=1;const ok=c.opts[+b.dataset.o]==c.ans;
   $$('#chOpts button').forEach((x,i)=>x.classList.add(c.opts[i]==c.ans?'right':x==b?'wrong':'z'));
   if(ok){streak++;S.stats.chal++;addXP(25+Math.min(streak,5)*5,'Challenge')}else streak=0;
   $('#chFb').innerHTML=`<div class="fb"><b style="color:${ok?'var(--good)':'var(--bad)'}">${ok?'✓':'✗'}</b> ${esc((ok?'Right! ':`It's ${c.ans}. `)+c.why)}</div><div class="ctl"><button class="acc" id="chNext">Next challenge</button>${c.play?'<button id="chRun">Run it on the field</button>':''}</div>`;
   $('#chNext').onclick=newChallenge;const rr=$('#chRun');if(rr)rr.onclick=()=>{S.mode='practice';goPlay(c.play)};save()};
  return}
 const left=c.type=='read'?`<div class="dim" style="font-size:13px;font-weight:700">Coach's Challenge · read the defense</div><h2>What defense is this?</h2><p class="mut">Look at the safeties before the snap. ${streak?`<span class="streak">Streak ${streak}</span>`:''}</p><div class="qopts" id="chOpts">${c.opts.map(o=>`<button data-o="${o}">${COVN[o]}</button>`).join('')}</div><div id="chFb"></div>`
 :`<div class="dim" style="font-size:13px;font-weight:700">Coach's Challenge · call the play</div><h2>Your call, Coach</h2><div class="situ"><span>${ord(c.down)} & ${c.dist}</span><span>Ball on ${ballOn(c.ytg)}</span><span>Defense: ${COVN[c.cov]}</span></div>${streak?`<span class="streak">Streak ${streak}</span>`:''}<div class="opts" id="chOpts">${c.opts.map((p,i)=>`<button data-o="${i}">${mini(p)}<div>${esc(p.n)}</div></button>`).join('')}</div><div id="chFb"></div>`;
 box.innerHTML=`<div>${left}</div><div>${covSVG(c.cov,c.type=='call'?c.best.f:'f11',true)}</div>`;
 $('#chOpts').onclick=e=>{const b=e.target.closest('button');if(!b||CH.done)return;CH.done=1;let ok,fb;
  if(c.type=='read'){ok=b.dataset.o==c.cov;fb=`${ok?'Correct!':`It's ${COVN[c.cov]}.`} ${COVL[c.cov].tell}`;$$('#chOpts button').forEach(x=>x.classList.add(x.dataset.o==c.cov?'right':x==b?'wrong':'z'))}
  else{const p=c.opts[+b.dataset.o];ok=p==c.best;const a=analyze(c.best);fb=`${ok?'Great call!':`Best call: ${c.best.n}.`} ${a.kind=='pass'?WHY[c.cov]:a.why}`;$$('#chOpts button').forEach((x,i)=>x.classList.add(c.opts[i]==c.best?'right':x==b?'wrong':'z'))}
  if(ok){streak++;S.stats.chal++;addXP(25+Math.min(streak,5)*5,'Challenge')}else streak=0;
  $('#chFb').innerHTML=`<div class="fb"><b style="color:${ok?'var(--good)':'var(--bad)'}">${ok?'✓':'✗'}</b> ${esc(fb)}</div><div class="ctl"><button class="acc" id="chNext">Next challenge</button>${c.type=='call'?'<button id="chRun">Run it on the field</button>':''}<button data-cov="${c.cov}">What is ${COVN[c.cov]}?</button></div>`;
  $('#chNext').onclick=newChallenge;const rr=$('#chRun');if(rr)rr.onclick=()=>{S.mode='practice';goPlay(c.best,c.cov)};save()};
}
function renderSchool(){const units=[...new Set(LESSONS.map(l=>l.u))],done=LESSONS.filter(l=>lessonDone(l.id)).length;
 $('#schoolProg').textContent=`${done} of ${LESSONS.length} lessons done`;
 $('#units').innerHTML=units.map(u=>`<div class="unit"><h3>${esc(u)}</h3><div class="lessons">${LESSONS.filter(l=>l.u==u).map(l=>`<button class="les${lessonDone(l.id)?' done':''}" data-les="${l.id}"><span class="st">${lessonDone(l.id)?'✓ Done':'Lesson'}</span><b>${esc(l.t)}</b><small>${esc(l.s)}</small></button>`).join('')}</div></div>`).join('');
 renderChal()}
$('#units').onclick=e=>{const b=e.target.closest('[data-les]');if(b)openLesson(b.dataset.les)};

/* ---------- Broadcast Booth ---------- */
const EV={rtd:{l:'Rushing TD',pts:6,p:[['Runner',['RB','QB','WR','TE']]],y:1,td:1},ptd:{l:'Passing TD',pts:6,p:[['Receiver',['WR','TE','RB']],['Quarterback',['QB']]],y:1,td:1},dtd:{l:'Defensive TD',pts:6,p:[['Player',['DB','LB','DL']]],y:1,td:1},xp:{l:'Extra point',pts:1,p:[['Kicker',['K']]]},two:{l:'2-point',pts:2,p:[['Player',['RB','WR','TE','QB']]]},fg:{l:'Field goal',pts:3,p:[['Kicker',['K']]],y:1},saf:{l:'Safety',pts:2,p:[['Player',['DL','LB','DB']]]},int:{l:'Interception',pts:0,p:[['Defender',['DB','LB','DL']]]},fum:{l:'Fumble',pts:0,p:[['Recovered by',['DL','LB','DB']]]},sack:{l:'Sack',pts:0,p:[['Defender',['DL','LB','DB']]]},big:{l:'Big play',pts:0,p:[['Player',['WR','RB','TE','QB']]],y:1},pen:{l:'Flag',pts:0,p:[['Player (optional)',['QB','RB','WR','TE','DL','LB','DB','K']]]},note:{l:'Commentary',pts:0,p:[]}};
const GL={QB:'Quarterbacks',RB:'Running backs',WR:'Receivers',TE:'Tight ends',K:'Kickers',DL:'Defensive line',LB:'Linebackers',DB:'Defensive backs'};
const PENS=[['Holding',10],['False start',5],['Offside',5],['Pass interference',15],['Roughing the passer',15],['Facemask',15],['Delay of game',5],['Unnecessary roughness',15],['Too many men on the field',5],['Illegal formation',5],['Intentional grounding',10],['Unsportsmanlike conduct',15]];
let cSide=0,cEv='rtd',cDirty=false,lf='all';const typed={};
const G=()=>S.games.find(g=>g.id==S.sel);
function callText(g,side,ev,P,y,pen){const t=tn(side?g.b:g.a),a=P[0]||'',b=P[1]||'';pen=pen||['',0];
 return ({rtd:`${a||t} ${y?`breaks loose, ${y} yards... `:''}for the TOUCHDOWN!`,ptd:`${b?b+' finds '+(a||'him')+'... ':''}${a||t} for the TOUCHDOWN!${y?` ${y} yards!`:''}`,dtd:`${a||t} takes it all the way back! TOUCHDOWN ${t}!`,xp:`${a?a+'’s':'The'} extra point is good.`,two:`${a||t} gets in! Two points!`,fg:`${y?y+'-yard ':''}field goal... it’s GOOD!${a?' '+a+'!':''}`,saf:`SAFETY! ${a||t} drops him in the end zone!`,int:`PICKED OFF! ${a||t} with the interception!`,fum:`FUMBLE! ${a||'The '+t} recover${a?'s':''} it!`,sack:`${a||t} gets to the quarterback! SACK!`,big:`${a||t} breaks free for ${y||'a big'} ${y?'yards':'gain'}!`,pen:`FLAG! ${pen[0]}${a?', '+a:''}, ${t}. ${pen[1]} yard penalty.`,note:''})[ev]}
function logEvent(g,side,ev,P,y,pen,text,quiet){const e=EV[ev];queueMicrotask(()=>HUD.emit('call',{g,side,ev,P,y,pen,text,quiet,team:side?g.b:g.a}));if(side)g.sb+=e.pts;else g.sa+=e.pts;
 g.log.push({q:g.q,side,ev,pts:e.pts,P:P.filter(Boolean),y,pen,text});const tm=side?g.b:g.a;S.names[tm]=[...new Set([...(S.names[tm]||[]),...P.filter(Boolean)])].slice(-40);
 S.stats.calls++;if(ev=='pen')S.stats.flags++;checkBadges();touch(g);renderGames();speak(text);
 if(e.td&&!quiet)celebrate(tm,text,P[0])}
function playerSelect(i,lab,groups,team){const ros=ROS(team),used=(S.names[team]||[]).filter(n=>!ros.some(r=>r[0]==n));
 if(typed[i])return `<label><span class="lbl">${lab} <button class="link" data-untype="${i}" style="font-size:12px">pick from list</button></span><input data-pi="${i}" value="${esc(typed[i]==1?'':typed[i])}" placeholder="Type a name"></label>`;
 const opt=r=>`<option value="${esc(r[0])}">#${esc(r[2])} ${esc(r[0])}</option>`;
 const og=groups.map(gp=>{const l=byGrp(team,[gp]);return l.length?`<optgroup label="${GL[gp]}">${l.map(opt).join('')}</optgroup>`:''}).join('');
 return `<label><span class="lbl">${lab}</span><select data-pi="${i}">${lab.includes('optional')?'<option value="">Nobody</option>':''}${og}${used.length?`<optgroup label="Recently used">${used.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</optgroup>`:''}<option value="__type">Type another name…</option></select></label>`}
function weekNow(){const t=todayStr(),gs=HD.games.filter(g=>g[1]<=t);const wk=gs.length?Math.max(...gs.map(g=>g[0])):1;return wk}
function renderGames(){
 const live=S.games.filter(g=>!g.final),fin=S.games.filter(g=>g.final).slice(-8).reverse();if(!G()&&S.games.length)S.sel=(live[0]||S.games[S.games.length-1]).id;
 const bug=g=>`<button class="bug" data-g="${g.id}" aria-pressed="${g.id==S.sel}"><div class="ln">${LOGO(g.a)}<span>${esc(tn(g.a))}</span><b>${g.sa}</b></div><div class="ln">${LOGO(g.b)}<span>${esc(tn(g.b))}</span><b>${g.sb}</b></div><small>${g.final?'Final':g.q>4?'OT':'Q'+g.q} · ${esc(g.kind)}</small></button>`;
 $('#strip').innerHTML=live.map(bug).join('')+fin.map(bug).join('')+(S.games.length?'':'<p class="mut">No games yet. Tap New game to load a real matchup or make one up.</p>');
 const g=G(),gp=$('#gpanel');
 if(!g){gp.innerHTML='';}
 else{const A=TEAMS[g.a],B=TEAMS[g.b],e=EV[cEv],team=cSide?g.b:g.a;
  gp.innerHTML=`<div class="sbig">
   <button class="tb" data-side="0" aria-pressed="${cSide==0}" style="background:${A[2]};color:${txt(A[2])}">${LOGO(g.a,'tbl')}<span class="tn">${esc(A[1])}</span><span class="sc">${g.sa}</span><small>Away</small></button>
   <div class="gmid"><div class="lbl" style="margin:0">${g.final?'Final':'Quarter'}</div><div class="q"><button id="qm" aria-label="Previous quarter">−</button><b>${g.q>4?'OT':g.q}</b><button id="qp" aria-label="Next quarter">+</button></div><small class="mut">${esc(g.kind)}${g.wk?' · Week '+g.wk:''}</small></div>
   <button class="tb" data-side="1" aria-pressed="${cSide==1}" style="background:${B[2]};color:${txt(B[2])}">${LOGO(g.b,'tbl')}<span class="tn">${esc(B[1])}</span><span class="sc">${g.sb}</span><small>Home</small></button></div>
   <div class="card sec"><div class="row"><h3 style="font-size:20px;font-weight:800">Make the call</h3><span class="mut">for the ${esc(tn(team))}. Tap a scoreboard to switch teams.</span></div>
   <div class="evs" id="evs">${Object.entries(EV).map(([k,v])=>`<button data-e="${k}" aria-pressed="${k==cEv}" class="${k=='pen'?'flag':''}">${v.l}${v.pts?' +'+v.pts:''}</button>`).join('')}</div>
   <div class="fl" id="fields">${e.p.map(([lab,gs],i)=>playerSelect(i,lab,gs,team)).join('')}${e.y?`<label><span class="lbl">${cEv=='fg'?'Kick distance':'Yards'}</span><input data-y type="number" inputmode="numeric" min="0" max="109"></label>`:''}${cEv=='pen'?`<label><span class="lbl">Penalty on the ${esc(tn(team))}</span><select id="penSel">${PENS.map((p,i)=>`<option value="${i}">${p[0]} (${p[1]} yds)</option>`).join('')}</select></label>`:''}</div>
   <label style="display:block;margin-top:12px"><span class="lbl">The call (edit it however you want)</span><textarea id="callTxt" rows="2"></textarea></label>
   <div class="ctl"><button class="acc" id="makeCall" style="flex:1;font:800 22px var(--cond)">Make the call!</button><button id="undo">Undo last</button></div></div>
   <div class="card sec"><h3 style="font-size:20px;font-weight:800">Play-by-play</h3><ul class="plog">${g.log.slice().reverse().map(l=>logLi(g,l)).join('')||'<li><span></span><span class="mut">Kickoff! Nothing yet.</span><span></span></li>'}</ul>
   <div class="ctl">${g.final?'<button id="reopen">Reopen game</button>':'<button id="finalBtn">Final whistle</button>'}<button id="delGame">Delete game</button></div></div>`;
  cDirty=false;updCall()}
 const all=S.games.flatMap(x=>x.log.map(l=>({g:x,l}))).slice(-10).reverse();
 $('#ticker').innerHTML=all.map(({g,l})=>logLi(g,l,true)).join('')||'<li><span></span><span class="mut">Calls from every game show up here.</span><span></span></li>';
 renderLeaders();$('#ttsBtn').textContent=`Announcer voice: ${S.tts?'on':'off'}`;$('#ttsBtn').setAttribute('aria-pressed',S.tts)}
/* A missing image hides itself: an offline iPad or a player ESPN has no photo for falls back to the plain chip. */
function LOGO(i,c='tl'){return `<img class="${c}" src="${logoUrl(i)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`}
function SHOT(i,n,c='hsh'){const id=espnId(i,n);return id?`<img class="${c}" src="${shotUrl(id)}" alt="" loading="lazy" onerror="this.remove()">`:''}
function logLi(g,l,both){const t=l.side?g.b:g.a;return `<li><i style="background:${TEAMS[t][2]};box-shadow:inset -3px 0 0 ${TEAMS[t][3]}"></i><span><b class="${l.ev=='pen'?'pen':''}">${esc(EV[l.ev].l)}</b> ${both?`<small>${esc(tn(g.a))} ${g.sa}–${g.sb} ${esc(tn(g.b))}</small>`:''}<br>${esc(l.text)}</span><small>${l.q>4?'OT':'Q'+l.q}</small></li>`}
function readCall(){const P=$$('#fields [data-pi]').map(i=>i.value=='__type'?'':i.value.trim()),yi=$('#fields [data-y]'),y=yi&&yi.value?+yi.value:0,ps=$('#penSel');return{g:G(),P,y,pen:ps?PENS[+ps.value]:null}}
function updCall(){if(cDirty)return;const {g,P,y,pen}=readCall();$('#callTxt').value=callText(g,cSide,cEv,P,y,pen)}
function renderLeaders(){const gs=S.games.filter(g=>lf=='all'||g.kind==lf),c={td:{},pass:{},int:{},sack:{}},pen={};
 const add=(o,n,t)=>{if(!n)return;const k=n+'|'+t;o[k]=(o[k]||0)+1};
 gs.forEach(g=>g.log.forEach(l=>{const t=l.side?g.b:g.a;if(['rtd','ptd','dtd'].includes(l.ev))add(c.td,l.P[0],t);if(l.ev=='ptd')add(c.pass,l.P[1],t);if(l.ev=='int')add(c.int,l.P[0],t);if(l.ev=='sack')add(c.sack,l.P[0],t);if(l.ev=='pen')pen[t]=(pen[t]||0)+1}));
 const list=(o,ttl)=>{const e=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,5);return e.length?`<div class="lh">${ttl}</div>`+e.map(([k,v])=>{const [n,t]=k.split('|'),T=TEAMS[+t],j=jersey(+t,n);return `<div class="lead"><span class="num" style="background:${T[2]};color:${txt(T[2])}">${SHOT(+t,n,'nh')||esc(j||'')}</span><span>${esc(n)} <small class="mut">${esc(T[1])}</small></span><b>${v}</b></div>`}).join(''):''};
 const pe=Object.entries(pen).sort((a,b)=>b[1]-a[1]).slice(0,5);
 $('#leaders').innerHTML=(list(c.td,'Touchdowns')+list(c.pass,'TD passes')+list(c.int,'Interceptions')+list(c.sack,'Sacks')+(pe.length?`<div class="lh">Most flags</div>`+pe.map(([t,v])=>`<div class="lead"><span class="num">${LOGO(+t,'nh nl')}</span><span>${esc(tn(+t))}</span><b>${v}</b></div>`).join(''):''))||'<p class="mut">Make some calls to build the leaderboard.</p>'}
function openNew(){const f=$('#newForm');f.hidden=false;const o=TEAMS.map((t,i)=>`<option value="${i}">${t[0]} ${t[1]}</option>`).join('');$('#nA').innerHTML=o;$('#nB').innerHTML=o;$('#nA').value=6;$('#nB').value=S.team==6?27:S.team;
 const wk=weekNow(),gs=HD.games.filter(g=>g[0]==wk||g[0]==wk+1).sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1]));
 $('#slateWk').textContent=`Weeks ${wk}–${wk+1} · scores as of ${fmtDay(HD.asof)}`;
 $('#slate').innerHTML=gs.map((g,i)=>`<button data-sl="${HD.games.indexOf(g)}"><div class="row" style="gap:6px">${LOGO(g[2])}<b>${esc(tn(g[2]))}</b>${g[4]!=null?` ${g[4]}`:''} <span class="mut">at</span> ${LOGO(g[3])}<b>${esc(tn(g[3]))}</b>${g[5]!=null?` ${g[5]}`:''}</div><small class="mut">Week ${g[0]} · ${fmtDay(g[1])}${LIVE[liveKey(g)]?` · <span class="live">LIVE</span> ${LIVE[liveKey(g)].a}–${LIVE[liveKey(g)].h}, ${esc(LIVE[liveKey(g)].d)}`:g[4]!=null?' · Final':''}</small></button>`).join('');
 f.scrollIntoView({behavior:'smooth',block:'start'})}
function startGame(a,b,kind,wk){const ng={id:'g'+Date.now(),a,b,sa:0,sb:0,q:1,kind,log:[],final:false,wk,date:todayStr(),t:Date.now()};S.games.push(ng);S.sel=ng.id;cSide=0;$('#newForm').hidden=true;touch(ng);renderGames();HUD.emit('gamestart',ng)}
$('#newBtn').onclick=openNew;
$('#v-games').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const g=G();
 if(b.dataset.g){S.sel=b.dataset.g;save();renderGames()}
 else if(b.id=='nX')$('#newForm').hidden=true;
 else if(b.dataset.sl){const x=HD.games[+b.dataset.sl];startGame(x[2],x[3],'Real',x[0])}
 else if(b.id=='nGo'){const a=+$('#nA').value,bb=+$('#nB').value;if(a!=bb)startGame(a,bb,'Imagined')}
 else if(b.dataset.k&&b.closest('#lf')){lf=b.dataset.k;$$('#lf button').forEach(x=>x.setAttribute('aria-pressed',x==b));renderLeaders()}
 else if(b.id=='ttsBtn'){S.tts=!S.tts;save();renderGames();if(S.tts)speak('Announcer voice is on.')}
 else if(b.dataset.untype){delete typed[b.dataset.untype];renderGames()}
 else if(!g)return;
 else if(b.dataset.side){cSide=+b.dataset.side;Object.keys(typed).forEach(k=>delete typed[k]);renderGames()}
 else if(b.dataset.e){cEv=b.dataset.e;Object.keys(typed).forEach(k=>delete typed[k]);renderGames()}
 else if(b.id=='qm'){g.q=Math.max(1,g.q-1);touch(g);renderGames()}
 else if(b.id=='qp'){g.q=Math.min(5,g.q+1);touch(g);renderGames()}
 else if(b.id=='makeCall'){audio();const {P,y,pen}=readCall(),text=$('#callTxt').value.trim()||callText(g,cSide,cEv,P,y,pen);if(cEv=='note'&&!text)return;logEvent(g,cSide,cEv,P,y,pen,text)}
 else if(b.id=='undo'){const l=g.log.pop();if(l){if(l.side)g.sb-=l.pts;else g.sa-=l.pts}touch(g);renderGames()}
 else if(b.id=='finalBtn'){g.final=true;touch(g);renderGames()}
 else if(b.id=='reopen'){g.final=false;touch(g);renderGames()}
 else if(b.id=='delGame'){if(b.dataset.sure){S.games=S.games.filter(x=>x!==g);dirtyG.add(g.id);S.sel=null;save();renderGames()}else{b.dataset.sure=1;b.textContent='Tap again to delete'}}});
$('#ttsBtn').onclick=null;
$('#v-games').addEventListener('input',e=>{if(e.target.id=='callTxt'){cDirty=true;return}if(e.target.closest('#fields')){if(e.target.dataset.pi!=null&&e.target.tagName=='INPUT')typed[e.target.dataset.pi]=e.target.value||1;updCall()}});
$('#v-games').addEventListener('change',e=>{if(e.target.value=='__type'&&e.target.dataset.pi!=null){typed[e.target.dataset.pi]=1;const keep=$('#callTxt').value;renderGames();const inp=$(`#fields input[data-pi="${e.target.dataset.pi}"]`);if(inp)inp.focus();return}if(e.target.closest('#fields'))updCall()});

/* ---------- Team ---------- */
function renderTeam(){
 $('#teams').innerHTML=TEAMS.map((t,i)=>`<button data-i="${i}" aria-pressed="${i==S.team}" style="background:${t[2]};color:${txt(t[2])};border-color:${t[3]}">${LOGO(i,'tpl')}<small>${t[0]}</small>${t[1]}</button>`).join('');
 const d=depthOf(S.team);
 $('#ros').innerHTML=Object.entries(SLOT).map(([k,l])=>{const opts=byGrp(S.team,SLOTG[k]);return `<label><span class="lbl">${l}</span><div class="rs">${SHOT(S.team,d[k],'rsh')||'<span class="rsh"></span>'}<select data-k="${k}"><option value="">None</option>${opts.map(r=>`<option value="${esc(r[0])}"${r[0]==d[k]?' selected':''}>#${esc(r[2])} ${esc(r[0])}</option>`).join('')}</select></div></label>`}).join('');
 $('#rosNote').textContent=`Real ${TEAMS[S.team][0]} ${tn(S.team)} roster as of ${fmtDay(HD.asof)}. Pick who plays each spot. These names show up in the playbook, the coach's take and celebrations.`;
 $('#coachName').value=S.coach||''}
$('#teams').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.team=+b.dataset.i;save();theme()};
$('#ros').onchange=e=>{const k=e.target.dataset.k;if(!k)return;(S.depth[S.team]=S.depth[S.team]||{})[k]=e.target.value;save();renderTeam();renderCoach(cur)};
$('#resetDepth').onclick=()=>{delete S.depth[S.team];save();renderTeam();renderCoach(cur)};
$('#coachName').oninput=e=>{S.coach=e.target.value.trim();save();renderHome()};

/* ---------- Home ---------- */
function rankSVG(i){const c=['#9aa6b6','#5fb3ff','#b57cff','var(--acc2)','#ffcf4d'][i];return `<circle cx="27" cy="27" r="25" fill="#00000040" stroke="${c}" stroke-width="3"/><path d="M27 11l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L27 34.6l-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5z" fill="${c}"/>`}
function renderHome(){const t=S.team,ri=rankOf(S.xp),nx=RANKS[ri+1];
 $('#hWm').textContent=tn(t);$('#hLogo').src=logoUrl(t,300);$('#hLogo').style.visibility='';$('#hTeam').textContent=`${TEAMS[t][0]} ${tn(t)}`;$('#hHi').textContent=`Welcome back, ${S.coach?'Coach '+S.coach:'Coach'}`;
 $('#rankName').textContent=RANKS[ri][1];$('#xpTxt').textContent=nx?`${S.xp} / ${nx[0]} XP`:`${S.xp} XP`;$('#xpFill').style.width=(nx?Math.min(100,(S.xp-RANKS[ri][0])/(nx[0]-RANKS[ri][0])*100):100)+'%';$('#rankBadge').innerHTML=rankSVG(ri);
 const td=todayStr(),mine=HD.games.filter(g=>g[2]==t||g[3]==t),nxt=mine.find(g=>g[1]>=td&&g[4]==null),last=mine.filter(g=>g[4]!=null).pop();
 const gl=g=>{const home=g[3]==t,opp=home?g[2]:g[3];return `${home?'vs':'at'} ${tn(opp)}`};
 const opp=g=>g[3]==t?g[2]:g[3];
 const NL=nxt&&LIVE[liveKey(nxt)],mineS=L=>nxt[3]==t?`${L.h}–${L.a}`:`${L.a}–${L.h}`;
 $('#nextUp').innerHTML=(nxt?`<div class="big nxl">${LOGO(opp(nxt),'nlg')}<span>${gl(nxt)}</span></div>${NL?`<p style="margin:6px 0 0;font:800 24px var(--cond)"><span class="live">LIVE</span> ${mineS(NL)} <span class="mut" style="font:600 14px Inter,sans-serif">${esc(NL.d)}</span></p>`:`<p class="mut" style="margin:6px 0 0">Week ${nxt[0]} · ${fmtDay(nxt[1])}</p>`}`:'<div class="big">Season wrap</div>')+(last?`<p style="margin:10px 0 0;font-size:14px">Last game: ${(last[3]==t?last[5]>last[4]:last[4]>last[5])?'W':'L'} ${Math.max(last[4],last[5])}–${Math.min(last[4],last[5])} ${gl(last)}</p>`:'')+(nxt?`<button class="acc" style="margin-top:12px" data-loadg="${HD.games.indexOf(nxt)}">Call this game</button>`:'');
 const nl=LESSONS.find(l=>!lessonDone(l.id));
 $('#todayLesson').innerHTML=nl?`<div class="big">${esc(nl.t)}</div><p class="mut" style="margin:6px 0 12px">${esc(nl.s)}</p><button data-les="${nl.id}">Start lesson</button>`:'<div class="big">All lessons done!</div><p class="mut">Keep sharp with Coach’s Challenges.</p>';
 $('#badges').innerHTML=BADGES.map(b=>`<span class="bdg${S.badges.includes(b.id)?' on':''}" title="${esc(b.n)}: ${esc(b.t)}">${b.l}</span>`).join('');
 const nb=BADGES.find(b=>!S.badges.includes(b.id));$('#badgeTxt').textContent=nb?`Next: ${nb.n}. ${nb.t}.`:'You earned every badge!';
 const wk=weekNow(),gs=HD.games.filter(g=>g[0]==wk);$('#wkTxt').innerHTML=gs.some(g=>LIVE[liveKey(g)])?`Week ${wk} · <span class="live">LIVE</span>`:`Week ${wk} · ${liveAt?'scores live from ESPN':'as of '+fmtDay(HD.asof)}`;
 $('#wkRes').innerHTML=gs.map(g=>{const L=LIVE[liveKey(g)];if(L)return `<div class="mini-bug on">${LOGO(g[2])}<span>${esc(tn(g[2]))}</span><b>${L.a}</b>${LOGO(g[3])}<span>${esc(tn(g[3]))}</span><b>${L.h}</b><small style="grid-column:2/4;font-weight:700"><span class="live">LIVE</span> ${esc(L.d)}</small></div>`;const f=g[4]!=null,aw=f&&g[4]>g[5],hw=f&&g[5]>g[4];return `<div class="mini-bug">${LOGO(g[2])}<span class="${hw?'w':''}">${esc(tn(g[2]))}</span><b class="${hw?'w':''}">${f?g[4]:''}</b>${LOGO(g[3])}<span class="${aw?'w':''}">${esc(tn(g[3]))}</span><b class="${aw?'w':''}">${f?g[5]:''}</b><small class="mut" style="grid-column:2/4;font-weight:500">${f?'Final':fmtDay(g[1])}</small></div>`}).join('')}
$('#v-home').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.go=='drive'){S.mode='drive';goPlay(cur)}else if(b.dataset.go=='challenge'){show('school')}else if(b.dataset.go=='games'){show('games');if(!S.games.length)openNew()}
 else if(b.dataset.les)openLesson(b.dataset.les);else if(b.dataset.loadg){const x=HD.games[+b.dataset.loadg];show('games');startGame(x[2],x[3],'Real',x[0])}});

/* ---------- theme / nav ---------- */
function theme(){const i=S.team,[c,n,p,s]=TEAMS[i],r=document.documentElement.style,a=accOf(i);
 r.setProperty('--p',p);r.setProperty('--s',s);r.setProperty('--acc',a);r.setProperty('--acct',txt(a));r.setProperty('--acc2',a==p?'#ffffff':a);r.setProperty('--pt',txt(p));
 renderTeam();renderHome();if(sim){buildTurf();paint();draw()}renderCoach(cur)}
let view='home';
function show(v){view=v;if(v!='play'&&CAM.y){CAM.spot=null;CAM.y=0;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);CAM.b0=null}$$('.view').forEach(x=>x.hidden=x.id!='v-'+v);$$('.side button').forEach(b=>b.setAttribute('aria-current',b.dataset.v==v));if(v=='games')renderGames();if(v=='school')renderSchool();if(v=='home')renderHome();if(v=='play'){renderDrive();renderCall()}const X=VIEWS[v];if(X&&X.onShow)X.onShow(X.el);HUD.emit('view',v);scrollTo(0,0)}
$$('.side button').forEach(b=>b.onclick=()=>show(b.dataset.v));
/* ---------- Live scores ----------
   ESPN's public scoreboard, read straight from the iPad (it allows browser requests).
   It is unofficial and can change without notice, so a failed read changes nothing:
   the weekly data.js keeps showing. A final score is written into HD.games for this
   session; a game in progress lives in LIVE with its quarter and clock.
   Every 30 seconds while a game is on, every 10 minutes otherwise, and not at all
   while the app is in the background. */
const LIVE={};let liveAt=0,liveT=null;
const liveKey=g=>HD.games.indexOf(g);
function liveFind(ai,hi,iso){const t=Date.parse(iso);let best=null,bd=4*864e5;
 for(const g of HD.games){if(g[2]!=ai||g[3]!=hi)continue;const d=Math.abs(Date.parse(g[1]+'T12:00:00Z')-t);if(d<bd){bd=d;best=g}}return best}
async function pullLive(){clearTimeout(liveT);
 if(document.hidden){liveT=setTimeout(pullLive,60000);return}
 let on=false,ch=false;
 try{const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard',{cache:'no-store'});if(!r.ok)throw new Error(r.status);const d=await r.json();
  for(const e of d.events||[]){const c=e.competitions&&e.competitions[0];if(!c)continue;
   const H=c.competitors.find(x=>x.homeAway=='home'),A=c.competitors.find(x=>x.homeAway=='away');if(!H||!A)continue;
   const hi=ESPN.indexOf(H.team.abbreviation.toLowerCase()),ai=ESPN.indexOf(A.team.abbreviation.toLowerCase());if(hi<0||ai<0)continue;
   const g=liveFind(ai,hi,e.date);if(!g)continue;const k=liveKey(g),st=e.status.type.state,as=+A.score||0,hs=+H.score||0;
   if(st=='in'){on=true;const v={a:as,h:hs,d:e.status.type.shortDetail||''},o=LIVE[k];if(!o||o.a!=v.a||o.h!=v.h||o.d!=v.d){LIVE[k]=v;ch=true}}
   else if(st=='post'){if(LIVE[k]){delete LIVE[k];ch=true}if(g[4]!==as||g[5]!==hs){g[4]=as;g[5]=hs;ch=true}}}
  liveAt=Date.now();if(ch){renderHome();if(!$('#newForm').hidden)openNew()}
  liveT=setTimeout(pullLive,on?30000:600000)}
 catch(err){liveT=setTimeout(pullLive,120000)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-liveAt>20000)pullLive()});
function renderAll(){theme();renderDrive();renderCall();renderSchool();renderGames()}

/* ---------- audio / tts / celebration ---------- */
let ac=null,TTS=null;
/* with Silent Mode on, iPadOS mutes Web Audio (every sound effect) unless the page says it is real playback */
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
function audio(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!='running')ac.resume()}catch(e){}}
/* the context comes back 'interrupted' after the iPad sleeps or switches apps */
document.addEventListener('pointerdown',()=>{try{if(ac&&ac.state!='running')ac.resume()}catch(e){}},{capture:true});
function tone(f,t,len,type='sine',g0=.08){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(g0,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.05);return o}
function whistle(){if(window.HUD&&HUD.sfx&&HUD.sfx.ok('whistle')){HUD.sfx('whistle',{dur:.35});return}if(!ac)return;try{const t=ac.currentTime,o=tone(2900,t,.35,'sine',.05);const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=28;lg.gain.value=90;l.connect(lg).connect(o.frequency);l.start(t);l.stop(t+.4)}catch(e){}}
function horn(){if(window.HUD&&HUD.sfx&&HUD.sfx.ok('airhorn')){HUD.sfx('airhorn');return}if(!ac)return;try{const t0=ac.currentTime;[392,523,659,784,659,784].forEach((f,i)=>tone(f,t0+i*.15,i==5?.7:.14,'sawtooth',.08))}catch(e){}}
function crowd(){if(window.HUD&&HUD.sfx&&HUD.sfx.ok('roar')){HUD.sfx('roar');return}if(!ac)return;try{const len=2.5,b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=b;f.type='bandpass';f.frequency.value=900;f.Q.value=.6;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.4);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(ac.destination);s.start(t)}catch(e){}}
if('speechSynthesis' in window){TTS=window.speechSynthesis;$('#ttsBtn').hidden=false}
/* iPad: WebKit drops an utterance queued in the same tick as cancel(), and keeps speech blocked unless the first one starts inside a tap */
let ttsT=0,ttsOK=false;
function ttsSay(t){try{const u=new SpeechSynthesisUtterance(t.slice(0,600));u.rate=1.08;u.onstart=()=>{ttsOK=true};clearTimeout(ttsT);
 if(TTS.speaking||TTS.pending){TTS.cancel();ttsT=setTimeout(()=>{TTS.resume();TTS.speak(u)},60)}else{TTS.resume();TTS.speak(u)}}catch(e){}}
document.addEventListener('pointerdown',()=>{if(!TTS||ttsOK||!S.tts)return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;u.onstart=()=>{ttsOK=true};TTS.speak(u)}catch(e){}},{capture:true});
function speak(t){if(!S.tts||!t)return;if(HUD.announcer)return HUD.announcer(t);if(!TTS)return;ttsSay(t)}
let celeT=0;
function celebrate(ti,line,name){queueMicrotask(()=>HUD.emit('celebrate',{team:ti,line,name}));const [,,p,s]=TEAMS[ti],a0=accOf(ti),cs=a0==p?'#ffffff':a0,o=$('#cele'),st=$('#stage');
 o.style.setProperty('--cp',p);o.style.setProperty('--cs',cs);o.style.setProperty('--cst',txt(cs));
 $$('#stage .jf').forEach(e=>e.setAttribute('fill',p));$$('#stage .jf2').forEach(e=>e.setAttribute('fill',s));$('#stage .num').setAttribute('fill',cs);$('#stage .hs').setAttribute('stroke',s);$$('#stage .sk').forEach(e=>e.setAttribute('stroke',p));
 $('#stage .num').textContent=(name&&jersey(ti,name))||1+Math.floor(Math.random()*89);$('#celeWho').textContent=line||'';const cid=espnId(ti,name),cimg=$('#celeShot');cimg.hidden=!cid;if(cid)cimg.src=shotUrl(cid);
 const mode=['spike','dance','leap'][Math.random()*3|0];st.setAttribute('class','');void st.getBBox();st.setAttribute('class',mode);
 clearTimeout(celeT);if(mode=='spike')celeT=setTimeout(()=>st.setAttribute('class','dance'),1700);
 o.hidden=false;if(window.HUD&&HUD.sfx&&HUD.sfx.ok('roar'))HUD.sfx('touchdown');else{horn();crowd()}confetti(p,cs)}
$('#celeX').onclick=()=>{$('#cele').hidden=true;clearTimeout(celeT);if(view=='play'&&!running&&!editing&&sim&&sim.done)setup(cur,pickCov())};
function confetti(p,s,n=220){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const cv=$('#conf'),x=cv.getContext('2d'),w=cv.width=innerWidth,h=cv.height=innerHeight,cols=[s,'#ffffff',s,p,'#ffffff'];
 const ps=Array.from({length:n},()=>({x:Math.random()*w,y:-20-Math.random()*h*.7,vx:Math.random()*4-2,vy:2+Math.random()*4,r:Math.random()*6.3,s:6+Math.random()*9,c:cols[Math.random()*5|0]}));
 let f=0;(function tick(){x.clearRect(0,0,w,h);ps.forEach(q=>{q.x+=q.vx+Math.sin((f+q.r*30)/18)*.8;q.y+=q.vy;q.vy+=.04;q.r+=.12;x.save();x.translate(q.x,q.y);x.rotate(q.r);x.fillStyle=q.c;x.fillRect(-q.s/2,-q.s/4,q.s,q.s/2);x.restore()});if(++f<240)requestAnimationFrame(tick);else x.clearRect(0,0,w,h)})()}

/* ---------- HUD: the bridge the feature files plug into ----------
   broadcast.js, scorebook.js, cards.js, arcade.js and filmroom.js each live in
   their own file and reach the app only through window.HUD:
     HUD.state()            the live state object (sync can replace S, so never cache it)
     HUD.store(name)        a per-feature object inside the saved state; call HUD.save() after changing it
     HUD.addView(spec)      a new screen with its own button on the side bar
     HUD.on(event, fn)      'call' (Broadcast Booth), 'play' (a Playbook play ended), 'gamestart',
                            'celebrate', 'xp', 'view'
   Everything else is the app's own function, handed over as is. */
const VIEWS={},HOOKS={};
const HUD=window.HUD={
 state:()=>S,save,fieldSim,startEdit,stopEdit,isEditing:()=>editing,addXP,toast,sheet,closeSheet,show,goPlay,celebrate,confetti,horn,crowd,whistle,
 audio(){audio();return ac},
 speakRaw(t){if(!TTS||!t)return;ttsSay(t)},
 announcer:null,
 store(name){S.x=S.x||{};return S.x[name]=S.x[name]||{}},
 on(ev,fn){(HOOKS[ev]=HOOKS[ev]||[]).push(fn)},
 emit(ev,d){(HOOKS[ev]||[]).forEach(f=>{try{f(d)}catch(e){console.error('HUD '+ev,e)}})},
 addView({id,label,icon,html='',onShow,before='team'}){
  const sec=document.createElement('section');sec.id='v-'+id;sec.className='view';sec.hidden=true;sec.innerHTML=html;
  const last=$$('section.view').pop();last.after(sec);
  const b=document.createElement('button');b.dataset.v=id;b.innerHTML=`<svg viewBox="0 0 24 24">${icon||'<circle cx="12" cy="12" r="8"/>'}</svg>${esc(label)}`;b.onclick=()=>show(id);
  const ref=$(`.side button[data-v="${before}"]`);ref?ref.before(b):$('.side').appendChild(b);
  VIEWS[id]={el:sec,onShow};return sec}
};

/* ---------- boot ---------- */
renderAll();pick(cur);show('home');initSync();pullLive();
window.__huddle={get S(){return S},show,goPlay};
}
