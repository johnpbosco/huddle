/* scorebook.js: write by hand.
   1. Scorebook: a paper scorebook page for every Broadcast Booth game, plus free pages.
      He writes with a finger or an Apple Pencil. Strokes are saved as small vector
      lists in HUD.store('scorebook'), never as pictures.
   2. Telestrator: a Draw toggle over the Playbook field, like a TV analyst.
   Reaches the app only through window.HUD. */
(function(){
'use strict';
if(!window.HUD)return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const W=800,H=1100;                       // page units (the paper is always this shape)
const DPR=()=>Math.min(3,window.devicePixelRatio||1);
const SVGNS='http://www.w3.org/2000/svg';

/* ---------- styles ---------- */
const css=document.createElement('style');
css.textContent=`
.sb-wrap{max-width:980px;margin:0 auto}
.sb-list{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));margin-top:10px}
.sb-item{height:auto;min-height:72px;padding:12px 14px;text-align:left;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;background:var(--card);border-radius:16px}
.sb-item .sb-lg{display:flex;align-items:center}
.sb-item .sb-lg img{width:40px;height:40px;object-fit:contain}
.sb-item .sb-lg img+img{margin-left:-8px}
.sb-item b{display:block;font:800 22px/1.1 var(--cond);letter-spacing:.3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sb-item small{color:var(--mut);font-size:13px}
.sb-item .sb-pg{font-size:12px;font-weight:700;color:var(--mut);background:var(--card2);border-radius:8px;padding:4px 8px;white-space:nowrap}
.sb-item .sb-pg.on{color:var(--acct);background:var(--acc)}
.sb-paperic{width:40px;height:44px;border-radius:6px;background:#fbf8ef;display:grid;place-items:center;color:#557;font:800 18px var(--cond)}
.sb-h2{font-size:18px;margin:22px 0 2px}
.sb-ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;vertical-align:-5px;margin-right:4px}
.sb-bar{position:sticky;top:0;z-index:4;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px;margin:0 0 12px;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px);border:1px solid var(--line);border-radius:18px}
.sb-bar .sb-grp{display:flex;gap:2px;align-items:center;background:var(--bg2);border:1px solid var(--line);border-radius:14px;padding:3px}
.sb-bar button{min-height:44px;min-width:44px;padding:0 10px;border:0;background:transparent;border-radius:11px;display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--mut)}
.sb-bar button svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sb-bar button[aria-pressed=true]{background:var(--card3);color:var(--ink);box-shadow:inset 0 -3px 0 var(--acc)}
.sb-bar .sb-col,.sb-bar .sb-sz{width:44px;padding:0;justify-content:center}
.sb-bar .sb-col i{width:26px;height:26px;border-radius:50%;display:block;border:2px solid #ffffff55}
.sb-bar .sb-col[aria-pressed=true]{box-shadow:none;background:transparent}
.sb-bar .sb-col[aria-pressed=true] i{outline:3px solid var(--ink);outline-offset:2px}
.sb-bar .sb-sz i{background:currentColor;border-radius:50%;display:block}
.sb-bar .sb-sp{flex:1}
.sb-bar [hidden]{display:none!important}
.sb-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.sb-pgbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 22px;padding:8px;border:1px solid var(--line);border-radius:18px;background:var(--bg2)}
.sb-pgbar .sb-sp{flex:1}
.sb-pgbar button,.sb-top button{min-height:48px}
.sb-dng{min-height:48px;padding:0 16px;border:2px solid var(--bad)!important;background:transparent;color:var(--bad);font-weight:800;display:inline-flex;align-items:center;gap:6px}
.sb-dng svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.sb-dng:disabled{opacity:.35}
.sb-ask p{font-size:18px}
.sb-ask .sb-acts{display:flex;gap:12px;margin-top:20px;flex-wrap:wrap}
.sb-ask .sb-acts button{flex:1;min-height:60px;min-width:140px;font-size:20px;font-weight:800;border-radius:16px}
.sb-ask .sb-yes{background:var(--bad);color:#fff;border-color:transparent}
#toast .sb-undo{pointer-events:auto;display:flex;align-items:center;gap:14px;padding:8px 8px 8px 18px}
#toast .sb-undo button{min-height:48px;min-width:96px;font-weight:800;font-size:17px;background:var(--acc);color:var(--acct);border-color:transparent}
.sb-top h1{font-size:26px;font-weight:800;letter-spacing:-.4px;margin-inline-end:auto}
.sb-pager{display:flex;align-items:center;gap:6px}
.sb-pager b{font:800 18px var(--cond);min-width:84px;text-align:center}
.sb-paper{position:relative;margin:0 auto;border-radius:6px;box-shadow:0 2px 0 #d9d2bd,0 4px 0 #c9c1aa,0 22px 50px -18px #000;background:#fbf8ef;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.sb-paper svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.sb-paper canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}
.sb-note{font-size:13px;color:var(--mut);text-align:center;margin:12px 0 0}
#v-games .sb-gc svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-4px;margin-right:6px}
.sb-tele{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;touch-action:none;transition:opacity .9s}
.sb-tele.on{pointer-events:auto;cursor:crosshair}
.sb-tctl{position:absolute;top:8px;right:8px;display:flex;gap:6px;align-items:center;z-index:2;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100% - 16px);pointer-events:none}
.sb-tctl>*{pointer-events:auto}
.sb-tctl button{min-height:44px;min-width:44px;padding:0 12px;border:0;border-radius:12px;background:#000b;backdrop-filter:blur(8px);color:#fff;font-size:14px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.sb-tctl button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.sb-tctl .sb-draw[aria-pressed=true]{background:#ffe600;color:#111}
.sb-tctl .sb-tc{width:44px;padding:0}
.sb-tctl .sb-tc i{width:24px;height:24px;border-radius:50%;display:block;border:2px solid #0006}
.sb-tctl .sb-tc[aria-pressed=true] i{outline:3px solid #fff;outline-offset:2px}
.sb-tctl .sb-keep[aria-pressed=true]{background:#fff;color:#111}
.sb-tctl .sb-more{display:none;gap:6px}
.sb-tctl.on .sb-more{display:flex}
@media(max-width:560px){.sb-bar button span{display:none}.sb-tctl .sb-tclear span{display:none}.sb-list{grid-template-columns:minmax(0,1fr)}}
`;
document.head.appendChild(css);

/* ---------- small icons (24x24, stroked) ---------- */
const IC={
 book:'<path d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5z"/><path d="M9 3v18M12.5 8h3M12.5 12h3"/>',
 pencil:'<path d="M4 20l1.2-4.4L16 4.8a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8z"/><path d="M14.5 6.5l3 3"/>',
 marker:'<path d="M9 15l-3 6h5l1-3"/><path d="M8.5 14.5l7-11a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3l-11 7z"/>',
 eraser:'<path d="M8 20h12"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L11 19H8z"/><path d="M9 11l5 5"/>',
 undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 back:'<path d="M15 5l-7 7 7 7"/>',
 hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V13m0-4.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-5-2.7L5 15.5a1.5 1.5 0 0 1 2.5-1.7L8 14.5"/>',
 pen:'<path d="M3 21l3-1 12-12-2-2L4 18z"/><path d="M14 6l2-2 4 4-2 2"/>'
};
const svgI=(k,c='')=>`<svg viewBox="0 0 24 24" aria-hidden="true"${c?` class="${c}"`:''}>${IC[k]}</svg>`;

/* ---------- helpers ---------- */
const esc=(v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const team=i=>(typeof TEAMS!='undefined'&&TEAMS[i])||['','Team','#556','#889'];
const logo=(i,w)=>{try{return logoUrl(i,w||100)}catch(e){return ''}};
const myTeam=()=>{const S=HUD.state();return S&&S.team!=null?S.team:0};
const teamColor=()=>{try{return accOf(myTeam())}catch(e){return team(myTeam())[2]}};
const short=d=>{try{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||''),x=m?new Date(+m[1],m[2]-1,+m[3]):new Date(d);if(!isNaN(x))return x.toLocaleDateString('en-US',{month:'short',day:'numeric'})}catch(e){}return d||''};
const store=()=>{const s=HUD.store('scorebook');s.books=s.books||{};s.free=s.free||[];s.tool=s.tool||{t:'pencil',c:0,z:1};return s};

/* ---------- stroke encoding: half-unit integers, delta coded, simplified ---------- */
function rdp(pts,eps){ // Ramer-Douglas-Peucker on [{x,y,f}]
 if(pts.length<3)return pts;const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;
 const st=[[0,pts.length-1]];
 while(st.length){const [a,b]=st.pop();let md=0,mi=-1;const A=pts[a],B=pts[b],dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1e-9;
  for(let i=a+1;i<b;i++){const P=pts[i];let d=L<1e-6?Math.hypot(P.x-A.x,P.y-A.y):Math.abs(dy*P.x-dx*P.y+B.x*A.y-B.y*A.x)/L;
   if(Math.abs(P.f-A.f)>.15||Math.abs(P.f-B.f)>.15)d=Math.max(d,eps*1.01); // keep pressure changes
   if(d>md){md=d;mi=i}}
  if(md>eps&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b])}}
 return pts.filter((_,i)=>keep[i])}
function encode(s){ // s: {t,c,w,pts:[{x,y,f}],pr}
 const pts=rdp(s.pts,.45),p=[],f=[];let lx=0,ly=0;
 pts.forEach((q,i)=>{const x=Math.round(q.x*2),y=Math.round(q.y*2);if(i&&x==lx&&y==ly)return;p.push(x-lx,y-ly);lx=x;ly=y;if(s.pr)f.push(Math.max(1,Math.min(9,Math.round(q.f*5))))});
 const o={t:s.t,w:s.w,p};if(s.t!='e')o.c=s.c;if(s.pr)o.f=f;return o}
function decode(o){
 if(o._d)return o._d;const pts=[];let x=0,y=0;
 for(let i=0;i<o.p.length;i+=2){x+=o.p[i];y+=o.p[i+1];pts.push({x:x/2,y:y/2,f:o.f?o.f[i/2]/5:1})}
 Object.defineProperty(o,'_d',{value:pts,enumerable:false,configurable:true});return pts}

/* ---------- drawing a smooth stroke (quadratic curves through midpoints) ---------- */
function styleFor(ctx,s){ctx.lineCap='round';ctx.lineJoin='round';
 if(s.t=='e'){ctx.globalCompositeOperation='destination-out';ctx.strokeStyle=ctx.fillStyle='#000'}
 else{ctx.globalCompositeOperation='source-over';ctx.strokeStyle=ctx.fillStyle=s.c}}
function dot(ctx,s,q){ctx.beginPath();ctx.arc(q.x,q.y,s.w*q.f/2,0,7);ctx.fill()}
function strokeAll(ctx,s,pts){
 styleFor(ctx,s);const n=pts.length;if(!n)return;
 if(n==1){dot(ctx,s,pts[0]);return}
 const vary=pts.some(q=>Math.abs(q.f-1)>.05);
 if(!vary){ctx.lineWidth=s.w;ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
  for(let i=1;i<n-1;i++)ctx.quadraticCurveTo(pts[i].x,pts[i].y,(pts[i].x+pts[i+1].x)/2,(pts[i].y+pts[i+1].y)/2);
  ctx.lineTo(pts[n-1].x,pts[n-1].y);ctx.stroke();return}
 for(let i=1;i<n;i++)seg(ctx,s,pts,i,i==n-1)}
// the piece drawn when point i arrives: from mid(i-2,i-1) curving through point i-1 to mid(i-1,i)
function seg(ctx,s,pts,i,last){
 const a=pts[i-2],b=pts[i-1],c=pts[i];
 const st=a?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:b,en={x:(b.x+c.x)/2,y:(b.y+c.y)/2};
 ctx.lineWidth=s.w*(b.f+c.f)/2;ctx.beginPath();ctx.moveTo(st.x,st.y);ctx.quadraticCurveTo(b.x,b.y,en.x,en.y);
 if(last)ctx.lineTo(c.x,c.y);ctx.stroke()}

/* =====================================================================
   SCOREBOOK
   ===================================================================== */
const COLORS=[['Black','#1d1d22'],['Red','#d62828'],['Blue','#1f5fd1'],['Team',null]];
const SIZES={pencil:[2.2,3.6,5.5],marker:[7,11,16],eraser:[16,30,50]};
let mode='list',book=null,pageIx=0,pending=null,lastCleared=null;
let cvs=null,ctx=null,scale=1,ro=null,live=null;

const view=HUD.addView({id:'scorebook',label:'Scorebook',icon:IC.book,
 html:'<div class="sb-wrap" id="sbRoot"></div>',
 onShow(){if(pending){const p=pending;pending=null;openBook(p)}else if(mode=='book'&&book&&bookExists(book))renderBook();else renderList()}});
const root=$('#sbRoot',view);

function games(){const S=HUD.state();return (S&&S.games)||[]}
function gameOf(id){return games().find(g=>g.id==id)}
function bookExists(b){const s=store();return b.gid?!!s.books[b.gid]||!!gameOf(b.gid):s.free.some(f=>f.id==b.id)}
function bookData(b,create){const s=store();
 if(b.gid){if(!s.books[b.gid]&&create)s.books[b.gid]={pages:[{s:[]}],t:Date.now()};return s.books[b.gid]}
 return s.free.find(f=>f.id==b.id)}
const inkedPages=d=>d?d.pages.filter(p=>p.s.length).length:0;
// the name a book goes by, the same on its own screen, in the list and in the delete question
function bookTitle(b){const s=store();
 if(b.gid){const g=gameOf(b.gid);return g?`${team(g.a)[1]} at ${team(g.b)[1]}`:'Old game'}
 const i=s.free.findIndex(f=>f.id==b.id),f=s.free[i];return f?(f.name||'My page '+(s.free.length-i)):'My page'}

/* ---------- the list of books ---------- */
function renderList(){
 mode='list';book=null;detach();
 const s=store(),gs=games().slice().sort((a,b)=>(b.t||0)-(a.t||0)||String(b.id).localeCompare(String(a.id)));
 const gIds=new Set(gs.map(g=>g.id));
 const orphans=Object.keys(s.books).filter(id=>!gIds.has(id)&&inkedPages(s.books[id]));
 const pg=d=>{const n=inkedPages(d);return n?`<span class="sb-pg on">${n} page${n>1?'s':''}</span>`:'<span class="sb-pg">Blank</span>'};
 const gItem=g=>{const A=team(g.a),B=team(g.b);return `<button class="sb-item" data-gid="${esc(g.id)}">
   <span class="sb-lg"><img src="${logo(g.a,80)}" alt="" onerror="this.style.visibility='hidden'"><img src="${logo(g.b,80)}" alt="" onerror="this.style.visibility='hidden'"></span>
   <span><b>${esc(A[1])} ${g.sa} – ${g.sb} ${esc(B[1])}</b><small>${g.final?'Final':g.q>4?'OT':'Quarter '+g.q}${g.kind?' · '+esc(g.kind):''} · ${esc(short(g.date||g.t))}</small></span>${pg(s.books[g.id])}</button>`};
 const fItem=(f,i)=>`<button class="sb-item" data-fid="${esc(f.id)}"><span class="sb-paperic">${s.free.length-i}</span><span><b>${esc(f.name||'My page '+(s.free.length-i))}</b><small>Made ${esc(short(f.t))}</small></span>${pg(f)}</button>`;
 const oItem=id=>`<button class="sb-item" data-gid="${esc(id)}"><span class="sb-paperic">?</span><span><b>Old game</b><small>The game is gone. Your writing is still here.</small></span>${pg(s.books[id])}</button>`;
 root.innerHTML=`<div class="vh"><h1>Scorebook</h1><button class="acc" id="sbNewFree">${svgI('plus','sb-ic')}New page</button></div>
  <p class="mut" style="margin:-8px 0 6px">Pick a game and write the score by hand. Use your finger or your Apple Pencil.</p>
  <h3 class="sb-h2">Games</h3>
  <div class="sb-list">${gs.map(gItem).join('')||'<p class="mut">No games yet. Start one in the Broadcast Booth, then come back to write it down.</p>'}</div>
  <h3 class="sb-h2">My pages</h3>
  <div class="sb-list">${s.free.map(fItem).join('')}${orphans.map(oItem).join('')}${s.free.length||orphans.length?'':'<p class="mut">Tap New page for a blank scorebook page.</p>'}</div>`;
}

/* ---------- a book ---------- */
function openBook(b){book=b;pageIx=0;lastCleared=null;mode='book';bookData(b,true);renderBook();scrollTo(0,0)}
function curPage(){const d=bookData(book,true);if(pageIx>=d.pages.length)pageIx=d.pages.length-1;return d.pages[pageIx]}
function renderBook(){
 const tc=teamColor();
 root.innerHTML=`<div class="sb-top"><button id="sbBack">${svgI('back','sb-ic')}Books</button><h1>${esc(bookTitle(book))}</h1>
   <button id="sbDelBook" class="sb-dng">${svgI('trash')}Delete book</button></div>
  <div class="sb-pgbar" role="group" aria-label="Page">
   <div class="sb-pager"><button id="sbPrev" aria-label="Page before">‹</button><b id="sbPgTxt"></b><button id="sbNext" aria-label="Next page">›</button><button id="sbAdd">${svgI('plus','sb-ic')}Page</button></div>
   <span class="sb-sp"></span>
   <button id="sbClear" class="sb-dng">${svgI('eraser')}Clear page</button>
   <button id="sbDelPage" class="sb-dng">${svgI('trash')}Delete page</button>
  </div>
  <div class="sb-bar" id="sbBar">
   <div class="sb-grp" role="group" aria-label="Tool">
    <button data-t="pencil">${svgI('pencil')}<span>Pencil</span></button>
    <button data-t="marker">${svgI('marker')}<span>Marker</span></button>
    <button data-t="eraser">${svgI('eraser')}<span>Eraser</span></button></div>
   <div class="sb-grp" role="group" aria-label="Color">${COLORS.map(([n,c],i)=>`<button class="sb-col" data-c="${i}" aria-label="${n}" title="${n}"><i style="background:${c||tc}"></i></button>`).join('')}</div>
   <div class="sb-grp" role="group" aria-label="Size">${[0,1,2].map(z=>`<button class="sb-sz" data-z="${z}" aria-label="${['Thin','Medium','Thick'][z]}"><i style="width:${[6,11,17][z]}px;height:${[6,11,17][z]}px"></i></button>`).join('')}</div>
   <span class="sb-sp"></span>
   <button id="sbPenOnly" hidden></button>
   <button id="sbUndo">${svgI('undo')}<span>Undo</span></button>
  </div>
  <div class="sb-paper" id="sbPaper"></div>
  <p class="sb-note" id="sbNote"></p>`;
 syncBar();buildPage();
}
function syncBar(){
 const s=store(),t=s.tool;if(mode!='book')return;
 $$('#sbBar [data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==t.t));
 $$('#sbBar [data-c]').forEach(b=>b.setAttribute('aria-pressed',t.t!='eraser'&&+b.dataset.c==t.c));
 $$('#sbBar [data-z]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.z==t.z));
 const pOnly=!!s.penSeen&&s.penOnly!==false,po=$('#sbPenOnly');
 if(po){po.hidden=!s.penSeen;po.setAttribute('aria-pressed',pOnly);po.innerHTML=pOnly?svgI('pen')+'<span>Pencil only</span>':svgI('hand')+'<span>Finger too</span>'}
 const d=bookData(book);if(d){$('#sbPgTxt').textContent=`Page ${pageIx+1} of ${d.pages.length}`;$('#sbPrev').disabled=pageIx==0;$('#sbNext').disabled=pageIx>=d.pages.length-1}
 const u=$('#sbUndo');if(u)u.disabled=!(curPage().s.length||lastCleared);
 const cl=$('#sbClear');if(cl)cl.disabled=!curPage().s.length;
 const dp=$('#sbDelPage');if(dp&&d)dp.disabled=d.pages.length<2&&!d.pages[0].s.length;
 const n=$('#sbNote');if(n)n.textContent=pOnly?'Pencil only is on, so your hand can rest on the page.':'Write with your finger or your Apple Pencil.';
}

/* ---------- asking first, and taking it back ---------- */
function ask(title,body,yes,onYes){
 HUD.sheet(`<div class="sb-ask"><h2>${esc(title)}</h2><p>${body}</p>
  <div class="sb-acts"><button class="sb-keep" data-close>Keep</button><button class="sb-yes">${esc(yes)}</button></div></div>`,
  el=>{$('.sb-yes',el).onclick=()=>{HUD.closeSheet();onYes()}})}
let undoEl=null,undoT=null;
function offerUndo(msg,fn){
 dropUndo();const box=$('#toast');if(!box){HUD.toast(msg);return}
 const d=document.createElement('div');d.className='sb-undo';d.setAttribute('role','status');
 d.innerHTML=`<span>${esc(msg)}</span><button type="button">Undo</button>`;
 $('button',d).onclick=()=>{dropUndo();fn()};
 box.appendChild(d);undoEl=d;undoT=setTimeout(dropUndo,6000)}
function dropUndo(){clearTimeout(undoT);undoT=null;if(undoEl){undoEl.remove();undoEl=null}}
const onScreen=()=>!view.hidden;
const keyOf=b=>b.gid?{gid:b.gid}:{id:b.id};

function clearPage(){
 const b=keyOf(book),ix=pageIx,p=curPage();if(!p.s.length)return;
 const old=p.s;p.s=[];lastCleared=old;HUD.save();redraw();syncBar();
 offerUndo('Page cleared.',()=>{const d=bookData(b),q=d&&d.pages[ix];
  if(!q||q.s.length){HUD.toast('That page has new writing, so it was not changed.');return}
  q.s=old;HUD.save();backTo(b,ix)})}

function deletePage(){
 const b=keyOf(book),d=bookData(book,true),ix=pageIx;
 if(d.pages.length<2){ // the only page: the book keeps it, blank
  const p=d.pages[0];if(!p.s.length)return;const old=p.s;p.s=[];lastCleared=old;HUD.save();redraw();syncBar();
  offerUndo('That was the only page, so it is blank now.',()=>{const e=bookData(b),q=e&&e.pages[0];
   if(!q||q.s.length||e.pages.length>1){HUD.toast('The book has changed, so it was not undone.');return}
   q.s=old;HUD.save();backTo(b,0)});return}
 const gone=d.pages.splice(ix,1)[0];pageIx=Math.min(ix,d.pages.length-1);lastCleared=null;
 HUD.save();buildPage();syncBar();
 offerUndo(`Page ${ix+1} deleted.`,()=>{const e=bookData(b);
  if(!e){HUD.toast('That book is gone, so the page could not come back.');return}
  e.pages.splice(Math.min(ix,e.pages.length),0,gone);HUD.save();backTo(b,ix)})}

function deleteBook(){
 const s=store(),b=keyOf(book);let undo;
 if(b.gid){const d=s.books[b.gid];delete s.books[b.gid];
  undo=()=>{const cur=store().books[b.gid];if(cur&&inkedPages(cur)){HUD.toast('That game has a new book, so it was not changed.');return}
   store().books[b.gid]=d;HUD.save();backTo(b,0)}}
 else{const i=s.free.findIndex(f=>f.id==b.id);if(i<0)return;const f=s.free.splice(i,1)[0];
  undo=()=>{const t=store();if(t.free.some(x=>x.id==f.id))return;t.free.splice(Math.min(i,t.free.length),0,f);HUD.save();backTo(b,0)}}
 HUD.save();renderList();offerUndo('Book deleted.',undo)}

// after an undo: show what came back, if he is still on the Scorebook
function backTo(b,ix){
 if(!onScreen()){mode='list';book=null;return}
 book=b;mode='book';lastCleared=null;const d=bookData(b);if(!d){renderList();return}
 pageIx=Math.max(0,Math.min(ix,d.pages.length-1));renderBook()}

root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const s=store(),t=s.tool;
 if(mode=='list'){
  if(b.id=='sbNewFree'){const f={id:'f'+Date.now().toString(36),t:Date.now(),pages:[{s:[]}]};s.free.unshift(f);HUD.save();openBook({id:f.id})}
  else if(b.dataset.gid)openBook({gid:b.dataset.gid});else if(b.dataset.fid)openBook({id:b.dataset.fid});
  return}
 if(b.id=='sbBack'){renderList();return}
 if(b.id=='sbClear'){if(!curPage().s.length)return;
  ask('Clear this page?','All the writing on this page will be erased. The page stays in the book.','Clear',clearPage);return}
 if(b.id=='sbDelPage'){const d=bookData(book,true);
  if(d.pages.length<2){if(!d.pages[0].s.length)return;
   ask('Delete this page?',"You can't get it back. It is the only page in this book, so it will be made blank instead.",'Delete',deletePage);return}
  ask('Delete this page?',`You can't get it back. This is page ${pageIx+1} of ${d.pages.length}.`,'Delete',deletePage);return}
 if(b.id=='sbDelBook'){const d=bookData(book,true),n=d.pages.length;
  ask(`Delete “${bookTitle(book)}”?`,`This book has ${n} page${n>1?'s':''}. You can't get it back.${book.gid&&gameOf(book.gid)?' The game stays in the Broadcast Booth.':''}`,'Delete',deleteBook);return}
 if(b.dataset.t){t.t=b.dataset.t;HUD.save();syncBar();return}
 if(b.dataset.c!=null){t.c=+b.dataset.c;if(t.t=='eraser')t.t='pencil';HUD.save();syncBar();return}
 if(b.dataset.z!=null){t.z=+b.dataset.z;HUD.save();syncBar();return}
 if(b.id=='sbUndo'){const p=curPage();if(p.s.length)p.s.pop();else if(lastCleared){p.s=lastCleared;lastCleared=null}HUD.save();redraw();syncBar();return}
 if(b.id=='sbPenOnly'){s.penOnly=s.penOnly===false;HUD.save();syncBar();return}
 const d=bookData(book,true);
 if(b.id=='sbPrev'&&pageIx>0){pageIx--;lastCleared=null;buildPage();syncBar();return}
 if(b.id=='sbNext'&&pageIx<d.pages.length-1){pageIx++;lastCleared=null;buildPage();syncBar();return}
 if(b.id=='sbAdd'){d.pages.push({s:[]});pageIx=d.pages.length-1;lastCleared=null;HUD.save();buildPage();syncBar();return}
});

/* ---------- the paper (an SVG under the ink canvas) ---------- */
function paperSVG(){
 const g=book.gid&&gameOf(book.gid),first=pageIx==0;
 const rule='#a9c9e8',red='#e7837f',ink='#2b3a55',faint='#7d8a9d';
 const A=g?team(g.a):null,B=g?team(g.b):null;
 let o=`<svg viewBox="0 0 ${W} ${H}" xmlns="${SVGNS}" aria-hidden="true" style="font-family:'Barlow Condensed',system-ui,sans-serif">
  <rect width="${W}" height="${H}" fill="#fbf8ef"/>
  <rect x="0" y="0" width="${W/2}" height="14" fill="${A?A[2]:ink}"/><rect x="${W/2}" y="0" width="${W/2}" height="14" fill="${B?B[2]:ink}"/>`;
 const lines=(y0,step)=>{let s='';for(let y=y0;y<=H-36;y+=step)s+=`<line x1="20" x2="${W-20}" y1="${y}" y2="${y}" stroke="${rule}" stroke-width="1.6"/>`;return s+`<line x1="92" x2="92" y1="${y0-44}" y2="${H-20}" stroke="${red}" stroke-width="1.6"/>`};
 if(!first){
  o+=`<text x="40" y="62" font-size="32" font-weight="800" fill="${ink}" letter-spacing="1">PLAYS</text>
   <text x="${W-40}" y="62" font-size="22" font-weight="700" fill="${faint}" text-anchor="end">${g?esc(A[1]+' at '+B[1])+' · ':''}Page ${pageIx+1}</text>
   <text x="56" y="118" font-size="17" font-weight="700" fill="${faint}" text-anchor="middle">Q</text>`;
  return o+lines(146,52)+'</svg>'}
 o+=`<text x="40" y="52" font-size="22" font-weight="800" fill="${faint}" letter-spacing="3">SCOREBOOK</text>
  <text x="${W-40}" y="52" font-size="22" font-weight="700" fill="${faint}" text-anchor="end">${g?esc(short(g.date||g.t)+(g.kind?' · '+g.kind:'')):'DATE ____________'}</text>`;
 const side=(T,i,right)=>{
  const anchor=right?'end':'start',x=right?W-40:40,lx=right?x-104:x,tx=right?x-116:x+116;
  if(T)return `<image href="${logo(i,200)}" x="${lx}" y="72" width="104" height="104"/>
   <text x="${tx}" y="110" font-size="22" font-weight="700" fill="${faint}" text-anchor="${anchor}">${esc(T[0])}</text>
   <text x="${tx}" y="158" font-size="48" font-weight="800" fill="${ink}" text-anchor="${anchor}">${esc(T[1])}</text>`;
  return `<text x="${x}" y="104" font-size="20" font-weight="700" fill="${faint}" text-anchor="${anchor}" letter-spacing="1">${right?'HOME TEAM':'AWAY TEAM'}</text>
   <line x1="${right?x-300:x}" x2="${right?x:x+300}" y1="166" y2="166" stroke="${ink}" stroke-width="2"/>`};
 o+=side(A,g&&g.a,false)+side(B,g&&g.b,true);
 o+=`<circle cx="${W/2}" cy="126" r="26" fill="none" stroke="${faint}" stroke-width="2"/><text x="${W/2}" y="134" font-size="24" font-weight="800" fill="${faint}" text-anchor="middle">AT</text>`;
 // the quarter grid: big boxes, room for a 7-year-old's numbers
 const gx0=30,gx1=W-30,gy=208,hh=50,rh=96,tw=212,cw=(gx1-gx0-tw)/6,heads=['1','2','3','4','OT','FINAL'];
 o+=`<rect x="${gx0}" y="${gy}" width="${gx1-gx0}" height="${hh+rh*2}" rx="10" fill="#fffdf6" stroke="${ink}" stroke-width="2.5"/>
  <rect x="${gx0+tw+cw*5}" y="${gy+1}" width="${cw-1}" height="${hh+rh*2-2}" fill="#f3e3a6" opacity=".55"/>
  <line x1="${gx0}" x2="${gx1}" y1="${gy+hh}" y2="${gy+hh}" stroke="${ink}" stroke-width="2"/>
  <line x1="${gx0}" x2="${gx1}" y1="${gy+hh+rh}" y2="${gy+hh+rh}" stroke="${ink}" stroke-width="1.5"/>
  <text x="${gx0+16}" y="${gy+35}" font-size="22" font-weight="800" fill="${faint}" letter-spacing="1">TEAM</text>`;
 for(let i=0;i<6;i++){const x=gx0+tw+cw*i;o+=`<line x1="${x}" x2="${x}" y1="${gy}" y2="${gy+hh+rh*2}" stroke="${ink}" stroke-width="${i==5?3:1.5}"/>
  <text x="${x+cw/2}" y="${gy+36}" font-size="${i==5?24:28}" font-weight="800" fill="${ink}" text-anchor="middle">${heads[i]}</text>`}
 [[A,g&&g.a,'AWAY'],[B,g&&g.b,'HOME']].forEach(([T,i,lab],r)=>{const y=gy+hh+rh*r;
  if(T)o+=`<rect x="${gx0+2}" y="${y+12}" width="6" height="${rh-24}" rx="3" fill="${T[2]}"/><image href="${logo(i,120)}" x="${gx0+16}" y="${y+22}" width="52" height="52"/><text x="${gx0+76}" y="${y+60}" font-size="30" font-weight="800" fill="${ink}">${esc(T[1].length>11?T[1].slice(0,10)+'.':T[1])}</text>`;
  else o+=`<text x="${gx0+14}" y="${y+28}" font-size="15" font-weight="700" fill="${faint}">${lab}</text>`});
 const py=gy+hh+rh*2+66;
 o+=`<text x="40" y="${py}" font-size="32" font-weight="800" fill="${ink}" letter-spacing="1">PLAYS</text><text x="140" y="${py}" font-size="19" font-weight="600" fill="${faint}">Write the big plays here</text>
  <text x="56" y="${py+46}" font-size="17" font-weight="700" fill="${faint}" text-anchor="middle">Q</text>`;
 return o+lines(py+74,52)+'</svg>'}

function buildPage(){
 const pp=$('#sbPaper');if(!pp)return;detach();
 pp.innerHTML=paperSVG()+'<canvas aria-label="Scorebook page. Write here."></canvas>';
 cvs=$('canvas',pp);ctx=cvs.getContext('2d');
 cvs.addEventListener('pointerdown',down);cvs.addEventListener('pointermove',move);
 cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
 cvs.addEventListener('touchstart',tStart,{passive:false});
 cvs.addEventListener('contextmenu',e=>e.preventDefault());
 fit();
 ro=new ResizeObserver(()=>fit());ro.observe(root);
}
function detach(){if(ro){ro.disconnect();ro=null}cvs=null;ctx=null;live=null}
function fit(){
 const pp=$('#sbPaper');if(!pp||!cvs)return;
 const avail=root.clientWidth;if(!avail)return;
 // fit the whole page on screen when it can, but never so small he cannot write
 const top=pp.getBoundingClientRect().top+scrollY,byH=(innerHeight-top-16)*W/H;
 const w=Math.round(Math.min(avail,Math.max(Math.min(avail,620),byH)));
 if(cvs._w==w)return;cvs._w=w;
 pp.style.width=w+'px';pp.style.height=Math.round(w*H/W)+'px';
 const d=DPR();cvs.width=Math.round(w*d);cvs.height=Math.round(w*H/W*d);scale=w/W;
 redraw()}
function setT(){const d=DPR();ctx.setTransform(d*scale,0,0,d*scale,0,0)}
function redraw(){
 if(!ctx)return;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cvs.width,cvs.height);setT();
 curPage().s.forEach(o=>strokeAll(ctx,o,decode(o)));
 ctx.globalCompositeOperation='source-over'}

/* ---------- input ---------- */
function penOnly(){const s=store();return !!s.penSeen&&s.penOnly!==false}
function tStart(e){ // stop iOS scrolling or showing the magnifier while he writes
 if(penOnly()&&[...e.touches].every(t=>t.touchType!='stylus'))return;e.preventDefault()}
function ptOf(e){const r=cvs.getBoundingClientRect();
 const f=e.pointerType=='pen'&&e.pressure>0?Math.max(.35,Math.min(1.8,.35+e.pressure*1.3)):1;
 return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H,f}}
function down(e){
 const s=store();
 if(e.pointerType=='pen'&&!s.penSeen){s.penSeen=1;HUD.save();syncBar()}
 if(e.pointerType=='touch'&&penOnly())return; // his palm, not his pencil
 if(e.button>0||live)return;
 e.preventDefault();try{cvs.setPointerCapture(e.pointerId)}catch(_){}
 const t=s.tool;
 live={id:e.pointerId,t:t.t=='eraser'?'e':t.t=='marker'?'m':'p',c:t.t=='eraser'?null:(COLORS[t.c][1]||teamColor()),w:SIZES[t.t][t.z],pr:e.pointerType=='pen',pts:[ptOf(e)]};
 setT();styleFor(ctx,live);dot(ctx,live,live.pts[0]);
}
function move(e){
 if(!live||e.pointerId!=live.id)return;e.preventDefault();
 const evs=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];
 for(const ev of (evs.length?evs:[e])){const q=ptOf(ev),l=live.pts[live.pts.length-1];
  if(Math.hypot(q.x-l.x,q.y-l.y)<.8)continue;live.pts.push(q);
  styleFor(ctx,live);seg(ctx,live,live.pts,live.pts.length-1,false)}
}
function up(e){
 if(!live||(e&&e.pointerId!=live.id))return;const s=live;live=null;
 const n=s.pts.length;
 if(n>=2){styleFor(ctx,s);const a=s.pts[n-2],b=s.pts[n-1];ctx.lineWidth=s.w*b.f;ctx.beginPath();ctx.moveTo((a.x+b.x)/2,(a.y+b.y)/2);ctx.lineTo(b.x,b.y);ctx.stroke()}
 ctx.globalCompositeOperation='source-over';
 curPage().s.push(encode(s));lastCleared=null;HUD.save();syncBar();sizeCheck();
}
addEventListener('resize',()=>{if(mode=='book')fit()});
let warned=0;
function sizeCheck(){if(warned)return;try{if(JSON.stringify(store()).length>1500000){warned=1;HUD.toast&&HUD.toast('Your scorebook is getting full. Clear old pages to make room.')}}catch(e){}}

/* ---------- the Scorebook button in the Broadcast Booth ---------- */
(function(){
 const vh=$('#v-games .vh');if(!vh||$('.sb-gc',vh))return;
 const b=document.createElement('button');b.className='sb-gc';b.type='button';b.innerHTML=svgI('book')+'Scorebook';
 b.onclick=()=>{const S=HUD.state(),g=(S.games||[]).find(x=>x.id==S.sel);if(g)pending={gid:g.id};else mode='list';HUD.show('scorebook')};
 const nb=$('#newBtn',vh);nb?nb.before(b):vh.appendChild(b)})();

/* =====================================================================
   TELESTRATOR on the Playbook field
   ===================================================================== */
(function(){
 const box=$('#v-play .fieldbox'),field=$('#field');if(!box||!field)return;
 const TC=[['Yellow','#ffe600'],['White','#ffffff'],['Red','#ff3b3b']],VW=533,VH=520;
 const cv=document.createElement('canvas');cv.className='sb-tele';cv.setAttribute('aria-hidden','true');
 const ctl=document.createElement('div');ctl.className='sb-tctl';
 ctl.innerHTML=`<div class="sb-more">${TC.map(([n,c],i)=>`<button class="sb-tc" data-tc="${i}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}
  <button class="sb-keep" aria-pressed="false"></button>
  <button class="sb-tclear">${svgI('trash')}<span>Clear</span></button></div>
  <button class="sb-draw" aria-pressed="false">${svgI('pencil')}<span>Draw</span></button>`;
 box.appendChild(cv);box.appendChild(ctl);
 const x=cv.getContext('2d');let on=false,color=0,keep=false,strokes=[],cur=null,fadeT=null,map={sx:1,sy:1,ox:0,oy:0};
 function fitT(){const r=box.getBoundingClientRect();if(!r.width)return;const d=DPR();
  const cw=Math.round(r.width*d),ch=Math.round(r.height*d);if(cv.width!=cw||cv.height!=ch){cv.width=cw;cv.height=ch}
  const f=field.getBoundingClientRect();map={sx:f.width/VW,sy:f.height/VH,ox:f.left-r.left,oy:f.top-r.top};drawT()}
 function drawT(){const d=DPR();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);
  x.setTransform(d*map.sx,0,0,d*map.sy,d*map.ox,d*map.oy);
  x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=5*d;
  for(const s of cur?strokes.concat([cur]):strokes)strokeAll(x,s,s.pts);
  x.shadowBlur=0}
 const toField=e=>{const f=field.getBoundingClientRect();return {x:(e.clientX-f.left)/f.width*VW,y:(e.clientY-f.top)/f.height*VH,f:1}};
 function cancelFade(){clearTimeout(fadeT);fadeT=null;cv.style.opacity=''}
 cv.addEventListener('pointerdown',e=>{if(!on||cur)return;e.preventDefault();cancelFade();try{cv.setPointerCapture(e.pointerId)}catch(_){}
  cur={id:e.pointerId,t:'p',c:TC[color][1],w:6,pts:[toField(e)]};drawT()});
 cv.addEventListener('pointermove',e=>{if(!cur||e.pointerId!=cur.id)return;e.preventDefault();
  const evs=(e.getCoalescedEvents&&e.getCoalescedEvents())||[];
  for(const ev of (evs.length?evs:[e])){const q=toField(ev),l=cur.pts[cur.pts.length-1];if(Math.hypot(q.x-l.x,q.y-l.y)>1.2)cur.pts.push(q)}
  drawT()});
 const end=e=>{if(!cur||(e&&e.pointerId!=cur.id))return;strokes.push(cur);cur=null;drawT()};
 cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 cv.addEventListener('touchstart',e=>{if(on)e.preventDefault()},{passive:false});
 function setOn(v){on=v;cv.classList.toggle('on',on);ctl.classList.toggle('on',on);$('.sb-draw',ctl).setAttribute('aria-pressed',on)}
 function sync(){$$('.sb-tc',ctl).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tc==color));
  const k=$('.sb-keep',ctl);k.setAttribute('aria-pressed',keep);k.textContent=keep?'Stay':'Fade';k.title=keep?'Lines stay until you clear them':'Lines fade after the play'}
 ctl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
  if(b.classList.contains('sb-draw')){setOn(!on);fitT()}
  else if(b.dataset.tc!=null){color=+b.dataset.tc;sync()}
  else if(b.classList.contains('sb-keep')){keep=!keep;if(keep)cancelFade();sync()}
  else if(b.classList.contains('sb-tclear')){strokes=[];cur=null;cancelFade();drawT()}});
 ctl.addEventListener('pointerdown',e=>e.stopPropagation());
 // a few seconds after the play runs, the lines fade away (unless Stay is on)
 HUD.on('play',()=>{if(keep||!strokes.length)return;clearTimeout(fadeT);
  fadeT=setTimeout(()=>{cv.style.opacity='0';fadeT=setTimeout(()=>{strokes=[];cur=null;drawT();cv.style.opacity='';fadeT=null},950)},3000)});
 HUD.on('view',v=>{if(v=='play')requestAnimationFrame(fitT)});
 const eb=$('#editBtn');if(eb)eb.addEventListener('click',()=>{if(on)setOn(false)});
 const ro2=new ResizeObserver(fitT);ro2.observe(box);ro2.observe(field);
 addEventListener('orientationchange',()=>setTimeout(fitT,250));
 sync();fitT();
})();
})();
