/* helmet.js: Helmet Create, in the Clubhouse. Design a football helmet and a matching jersey.
   Shell color and finish, facemask style and color, center stripes, and a side decal: any NFL team
   logo (the same ESPN logo source the rest of the app uses) or an original sticker, his initials or
   a number, sized and placed where he wants it (drag it on the helmet). Side view, 3/4 view, or spin.
   Save designs to the Locker.
   Unlocks come from playing the other Clubhouse games (club counters hwWins, wsDone, smPass, colorDone).
   Saved in HUD.store('helmet'): {cur, locker[], seen[]} */
(()=>{
'use strict';
const C=window.__club;if(!window.HUD||!C||typeof TEAMS==='undefined')return;
const H=window.HUD,esc=C.esc;
const LOGO=(i,w)=>typeof logoUrl=='function'?logoUrl(i,w):'';

/* ---------- options, and what unlocks them ---------- */
const NEEDS={
 chrome:{k:'hwWins',n:5,how:'Win 5 Huddle Word games'},
 glitter:{k:'colorDone',n:3,how:'Finish 3 Coloring pictures'},
 triple:{k:'wsDone',n:2,how:'Finish 2 Word Search puzzles'},
 bolt_s:{k:'smPass',n:1,how:'Pass a Scoreboard Math round'},
 wide:{k:'wsDone',n:5,how:'Finish 5 Word Search puzzles'},
 flame:{k:'hwWins',n:2,how:'Win 2 Huddle Word games'},
 claw:{k:'wsDone',n:1,how:'Finish a Word Search puzzle'},
 crown:{k:'smPass',n:3,how:'Pass 3 Scoreboard Math rounds'},
 lineman:{k:'colorDone',n:1,how:'Finish a Coloring picture'}};
const NAMES={chrome:'Chrome finish',glitter:'Glitter finish',triple:'Triple stripe',bolt_s:'Lightning stripe',wide:'Wide stripe',flame:'Flame sticker',claw:'Claw sticker',crown:'Crown sticker',lineman:'Lineman facemask'};
const isOpen=k=>!NEEDS[k]||C.count(NEEDS[k].k)>=NEEDS[k].n;
const FINISH=[['gloss','Glossy'],['matte','Matte'],['metal','Metallic'],['chrome','Chrome'],['glitter','Glitter']];
const MASKS=[['open','Kicker'],['2bar','2-Bar'],['3bar','3-Bar'],['cage','Cage'],['lineman','Lineman']];
const STRIPES=[['none','None'],['single','Single'],['double','Double'],['triple','Triple'],['wide','Wide'],['bolt_s','Lightning']];
const DECALS=[['logo','Team Logo'],['star','Star'],['bolt','Lightning Bolt'],['flame','Flame'],['claw','Claw'],['crown','Crown'],['initials','Initials'],['number','Number'],['none','No Decal']];
const PAL=['#002244','#0b162a','#101820','#000000','#ffffff','#a5acaf','#c0c0c0','#869397','#b3995d','#ffb612','#ffc20e','#fb4f14','#e31837','#c60c30','#a71930','#97233f','#5a1414','#311d00','#4f2683','#241773','#003594','#0076b6','#0085ca','#00338d','#4b92db','#008e97','#006778','#125740','#203731','#004c54','#69be28','#3ddc84','#ff6b9a','#7a4bd6','#ffeb3b','#ff7043'];
function palette(){const t=C.myTeam(),[,,p,s]=TEAMS[t];return[...new Set([p.toLowerCase(),s.toLowerCase(),...PAL])]}

/* ---------- saved state ---------- */
function defDesign(){const t=C.myTeam(),[,,p,s]=TEAMS[t],S=H.state()||{};
 return{shell:p,finish:'gloss',mask:'2bar',maskC:'#a5acaf',stripe:'single',s1:s,s2:'#ffffff',
  decal:{type:'logo',team:t,text:((S.coach||'ME').replace(/[^A-Za-z]/g,'').slice(0,2)||'ME').toUpperCase(),color:s,x:0,y:0,size:1},
  jersey:{c:p,c2:s,nc:'#ffffff',num:'12',name:(S.coach||'COACH').replace(/[^A-Za-z .'-]/g,'').slice(0,12).toUpperCase()||'COACH'}}}
function db(){const d=H.store('helmet');if(!d.cur)d.cur=defDesign();d.locker=d.locker||[];d.seen=d.seen||[];d.view=d.view||'side';return d}
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- drawing ---------- */
const SHELL='M70 232Q54 92 200 72Q322 64 346 176L347 216L270 223L260 270L118 280Q76 274 70 232Z';
const TOPC='M86 160Q104 84 200 74Q300 68 336 150';
const shade=(h,f)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return'#'+[m(r),m(g),m(b)].map(v=>v.toString(16).padStart(2,'0')).join('')};
let uid=0;
function finishDefs(id,D){const c=D.shell;
 if(D.finish=='matte')return`<linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c,.06)}"/><stop offset="1" stop-color="${shade(c,-.12)}"/></linearGradient>`;
 if(D.finish=='metal')return`<linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c,.45)}"/><stop offset=".35" stop-color="${c}"/><stop offset=".55" stop-color="${shade(c,.3)}"/><stop offset=".8" stop-color="${shade(c,-.25)}"/><stop offset="1" stop-color="${shade(c,.1)}"/></linearGradient>`;
 if(D.finish=='chrome')return`<linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="${shade(c,.55)}"/><stop offset=".45" stop-color="${shade(c,-.35)}"/><stop offset=".52" stop-color="${shade(c,.65)}"/><stop offset=".78" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.5)}"/></linearGradient>`;
 return`<radialGradient id="g${id}" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="${shade(c,.35)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.3)}"/></radialGradient>`}
function glitter(id){let s='';const r=C.rng('glitter');for(let i=0;i<140;i++){const x=60+r()*290,y=66+r()*215,k=r();s+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1+k*2.2).toFixed(1)}" fill="${k>.6?'#ffffff':k>.3?'#fff6b0':'#ffd1f0'}" opacity="${(.5+k*.5).toFixed(2)}"/>`}return`<g clip-path="url(#c${id})">${s}</g>`}
function stripes(D,id){const s=D.stripe,a=D.s1,b=D.s2;if(s=='none')return'';
 const band=(dy,w,c)=>`<path d="${TOPC}" transform="translate(0 ${dy})" fill="none" stroke="${c}" stroke-width="${w}"/>`;
 let g='';
 if(s=='single')g=band(4,16,a);
 else if(s=='double')g=band(2,9,a)+band(15,9,a);
 else if(s=='triple')g=band(0,7,b)+band(9,12,a)+band(20,7,b);
 else if(s=='wide')g=band(8,30,a)+band(-6,6,b)+band(22,6,b);
 else if(s=='bolt_s')g=band(6,22,a)+`<path d="M110 128l40-28 10 16 40-30 10 16 40-26 12 14 44-22" transform="translate(0 2)" fill="none" stroke="${b}" stroke-width="5" stroke-linejoin="round"/>`;
 return`<g clip-path="url(#c${id})">${g}</g>`}
function mask(D){const c=D.maskC,dk=shade(c,-.5);const L=[];
 const h=(y,x1=300,x2=384)=>L.push(`M${x1} ${y}H${x2}`);const v=(x,y1,y2)=>L.push(`M${x} ${y1}V${y2}`);
 if(D.mask=='open'){h(196)}
 if(D.mask=='2bar'){h(186);h(222)}
 if(D.mask=='3bar'){h(178);h(206);h(234,296,380)}
 if(D.mask=='cage'){h(176);h(204);h(232,296,380);v(352,172,246)}
 if(D.mask=='lineman'){h(170);h(192);h(214);h(238,296,380);v(334,166,250);v(360,166,250)}
 v(384,D.mask=='open'?176:168,D.mask=='open'?214:244);
 const d=L.join('');return`<path d="${d}" fill="none" stroke="${dk}" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M300 176L272 168M300 240L266 252" stroke="${dk}" stroke-width="10" stroke-linecap="round"/><path d="M300 176L272 168M300 240L266 252" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`}
const STAR=(cx,cy,R,r)=>{let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;p+=(i?'L':'M')+(cx+q*Math.cos(a)).toFixed(1)+' '+(cy+q*Math.sin(a)).toFixed(1)}return p+'Z'};
function decalShape(dc){const c=dc.color,o='stroke="#111" stroke-width="3" stroke-linejoin="round"';
 switch(dc.type){
  case'logo':return LOGO(dc.team,200)?`<image href="${LOGO(dc.team,200)}" x="-55" y="-55" width="110" height="110"/>`:'';
  case'star':return`<path d="${STAR(0,0,46,19)}" fill="${c}" ${o}/>`;
  case'bolt':return`<path d="M10-50L-30 6h24l-14 46 44-60H0l18-42z" fill="${c}" ${o}/>`;
  case'flame':return`<path d="M-40 40Q-48 0-18-24q-2 18 10 22q-6-30 20-52q-4 28 16 40q6-10 4-22q30 28 16 66q-6 16-28 22h-36q-20-6-24-12z" fill="${c}" ${o}/><path d="M-14 38q-6-18 8-30q0 12 8 14q0-14 10-22q10 22 0 38z" fill="#ffd84d"/>`;
  case'claw':return[-26,0,26].map(x=>`<path d="M${x-10} 40Q${x-2} 0 ${x+18}-44Q${x+8} 0 ${x+8} 40z" fill="${c}" ${o}/>`).join('');
  case'crown':return`<path d="M-48 30L-52-26L-22 0L0-40L22 0L52-26L48 30Z" fill="${c}" ${o}/><rect x="-48" y="30" width="96" height="14" rx="3" fill="${c}" ${o}/>`;
  case'initials':case'number':{const t=esc(String(dc.text||'').slice(0,dc.type=='number'?2:3));const fs=t.length>2?54:t.length>1?66:80;
   return`<text x="0" y="${fs*.36}" text-anchor="middle" font-family="Barlow Condensed,system-ui,sans-serif" font-weight="800" font-size="${fs}" fill="${c}" stroke="#111" stroke-width="3" paint-order="stroke">${t}</text>`}}
 return''}
function helmetSVG(D,opt={}){const id=++uid,dc=D.decal;
 const tx=180+dc.x*70,ty=176+dc.y*50,sc=dc.size;
 return`<svg viewBox="0 0 400 320" xmlns="http://www.w3.org/2000/svg" class="hc-svg" ${opt.drag?'id="hcHelm"':''}><defs>${finishDefs(id,D)}<clipPath id="c${id}"><path d="${SHELL}"/></clipPath>
 <radialGradient id="h${id}" cx=".3" cy=".2" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="${D.finish=='matte'?0:D.finish=='chrome'?.7:.45}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="205" cy="300" rx="150" ry="12" fill="#0006"/>
 <path d="${SHELL}" fill="url(#g${id})" stroke="#111" stroke-width="5"/>
 ${D.finish=='glitter'?glitter(id):''}
 ${stripes(D,id)}
 ${dc.type!='none'?`<g clip-path="url(#c${id})"><g class="hc-decal" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${dc.flip?-sc:sc} ${sc})">${decalShape(dc)}</g></g>`:''}
 <path d="${SHELL}" fill="url(#h${id})"/>
 <path d="M270 223L300 223L300 262L262 272Z" fill="${shade(D.shell,-.45)}" stroke="#111" stroke-width="4"/>
 <circle cx="240" cy="210" r="15" fill="${shade(D.shell,-.55)}" stroke="#111" stroke-width="4"/>
 <path d="M258 272L312 250L318 264L264 288Z" fill="${D.maskC}" stroke="#111" stroke-width="3"/>
 ${mask(D)}</svg>`}
function jerseySVG(D){const j=D.jersey,dk=shade(j.c,-.45);
 return`<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" class="hc-jsvg"><path d="M95 40L125 30Q150 48 175 30L205 40L228 96L228 280L72 280L72 96Z" fill="${j.c}" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
 <path d="M95 40L72 96L36 118L22 80Z" fill="${j.c}" stroke="#111" stroke-width="5" stroke-linejoin="round"/><path d="M205 40L228 96L264 118L278 80Z" fill="${j.c}" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
 <path d="M28 92L66 106L62 116L24 102Z M272 92L234 106L238 116L276 102Z" fill="${j.c2}"/><path d="M125 30Q150 48 175 30" fill="none" stroke="${j.c2}" stroke-width="8"/>
 <text x="150" y="98" text-anchor="middle" font-family="Barlow Condensed,system-ui,sans-serif" font-weight="800" font-size="${j.name.length>9?22:28}" fill="${j.nc}" letter-spacing="2">${esc(j.name)}</text>
 <text x="150" y="216" text-anchor="middle" font-family="Barlow Condensed,system-ui,sans-serif" font-weight="800" font-size="112" fill="${j.nc}" stroke="${j.c2}" stroke-width="5" paint-order="stroke">${esc(j.num)}</text>
 <path d="M72 262H228" stroke="${dk}" stroke-width="6"/></svg>`}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.hc{max-width:1150px;margin:0 auto}
.hc-main{display:grid;gap:16px}
@media(min-width:900px){.hc-main{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:start}}
.hc-stage{background:radial-gradient(circle at 50% 35%,#2a3446,#0d121a 70%);border:1px solid var(--line);border-radius:var(--r);padding:12px;position:relative}
.hc-view{display:flex;gap:6px;justify-content:center;margin-bottom:6px}
.hc-view button{min-height:40px;font-weight:800}
.hc-view button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
.hc-pers{perspective:900px}
.hc-turn{transition:transform .6s;transform-style:preserve-3d}
.hc-turn.q34{transform:rotateY(-32deg) rotateX(6deg)}
.hc-turn.spin{animation:hcspin 5s ease-in-out infinite}
@keyframes hcspin{0%,100%{transform:rotateY(-40deg) rotateX(5deg)}50%{transform:rotateY(32deg) rotateX(-3deg)}}
.hc-svg{width:100%;height:auto;display:block;touch-action:none}
.hc-svg .hc-decal{cursor:grab}
.hc-jw{display:flex;justify-content:center}.hc-jsvg{width:min(240px,60%);height:auto}
.hc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.hc-tabs button{min-height:46px;font-weight:800;font-size:15px;padding:0 14px}
.hc-tabs button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
.hc-panel{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px;display:grid;gap:10px}
.hc-panel h4{margin:4px 0 0;font-size:15px;color:var(--mut)}
.hc-opts{display:flex;gap:8px;flex-wrap:wrap}
.hc-opts button{min-height:48px;font-weight:700;padding:0 14px}
.hc-opts button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
.hc-opts button.lk{opacity:.55}
.hc-sw{display:grid;grid-template-columns:repeat(auto-fill,minmax(38px,1fr));gap:7px}
.hc-sw button{min-height:0;height:auto;aspect-ratio:1;padding:0;border-radius:50%;border:3px solid #ffffff30}
.hc-sw button[aria-pressed=true]{outline:3px solid var(--acc);outline-offset:2px;border-color:#fff}
.hc-logos{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px;max-height:240px;overflow:auto;padding:2px}
.hc-logos button{min-height:54px;padding:4px;border-radius:12px;background:var(--bg2);font-size:11px;font-weight:800}
.hc-logos img{width:40px;height:40px;object-fit:contain;display:block;margin:auto}
.hc-logos button[aria-pressed=true]{outline:3px solid var(--acc)}
.hc-rng{display:grid;grid-template-columns:70px 1fr;align-items:center;gap:10px;font-weight:700}
.hc-rng input{min-height:36px;padding:0;accent-color:var(--acc)}
.hc-in{display:flex;gap:8px;align-items:center}.hc-in input{font-size:20px;font-weight:800;text-transform:uppercase}
.hc-locker{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.hc-locker div{background:var(--bg2);border-radius:14px;padding:8px;display:grid;gap:6px;text-align:center;font-weight:800}
.hc-locker div .r{display:flex;gap:6px}.hc-locker div .r button{flex:1;min-height:40px}
.hc-unl{font-size:14px;color:var(--mut);line-height:1.5}
.hc-unl b{color:var(--ink)}`;
document.head.appendChild(css);
const ICON='<path d="M4 15c0-6 4-10 9-10 4 0 7 3 7 7v3h-5l-1 3H6c-1.2 0-2-1.3-2-3z"/><path d="M15 12h6M15 15h5"/><circle cx="11" cy="12" r="1.4"/>';

/* ---------- the screen ---------- */
let el=null,tab='shell',dragging=null;
function render(){const d=db(),D=d.cur;
 el.innerHTML=C.top('Helmet Create',`<span class="cl-pill">${d.locker.length} in the Locker</span>`)+`<div class="hc"><div class="hc-main">
 <div class="hc-stage"><div class="hc-view">${[['side','Side'],['q34','3/4'],['spin','Spin']].map(([k,l])=>`<button data-view="${k}" aria-pressed="${d.view==k}">${l}</button>`).join('')}</div>
  <div class="hc-pers"><div class="hc-turn ${d.view=='side'?'':d.view}" id="hcTurn">${helmetSVG(D,{drag:true})}</div></div>
  <div class="hc-jw">${jerseySVG(D)}</div></div>
 <div><div class="hc-tabs">${[['shell','Shell'],['mask','Facemask'],['stripe','Stripe'],['decal','Decal'],['jersey','Jersey'],['locker','Locker']].map(([k,l])=>`<button data-tab="${k}" aria-pressed="${tab==k}">${l}</button>`).join('')}</div>
 <div class="hc-panel" id="hcPanel">${panel(D)}</div>${unlockHTML()}</div></div></div>`;
 bindDrag()}
function sw(key,cur){return`<div class="hc-sw">${palette().map(c=>`<button data-set="${key}" data-v="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${String(cur).toLowerCase()==c}"></button>`).join('')}</div>`}
function opts(key,list,cur){return`<div class="hc-opts">${list.map(([k,l])=>{const ok=isOpen(k);return`<button data-set="${key}" data-v="${k}" aria-pressed="${cur==k}" class="${ok?'':'lk'}" ${ok?'':`data-lock="${k}"`}>${ok?'':'🔒 '}${l}</button>`}).join('')}</div>`}
function panel(D){const dc=D.decal,j=D.jersey,d=db();
 if(tab=='shell')return`<h4>Shell Color</h4>${sw('shell',D.shell)}<h4>Finish</h4>${opts('finish',FINISH,D.finish)}`;
 if(tab=='mask')return`<h4>Facemask Style</h4>${opts('mask',MASKS,D.mask)}<h4>Facemask Color</h4>${sw('maskC',D.maskC)}`;
 if(tab=='stripe')return`<h4>Center Stripe</h4>${opts('stripe',STRIPES,D.stripe)}<h4>Main Stripe Color</h4>${sw('s1',D.s1)}<h4>Second Stripe Color</h4>${sw('s2',D.s2)}`;
 if(tab=='decal')return`<h4>Side Decal</h4>${opts('decal.type',DECALS,dc.type)}
  ${dc.type=='logo'?`<h4>Pick a Team</h4><div class="hc-logos">${TEAMS.map((t,i)=>`<button data-set="decal.team" data-v="${i}" aria-pressed="${dc.team==i}" aria-label="${esc(t[1])}"><img src="${LOGO(i,80)}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${esc(t[1]).slice(0,4)}'))"></button>`).join('')}</div>`:''}
  ${dc.type=='initials'||dc.type=='number'?`<div class="hc-in"><input id="hcText" maxlength="${dc.type=='number'?2:3}" inputmode="${dc.type=='number'?'numeric':'text'}" value="${esc(dc.text)}" aria-label="${dc.type=='number'?'Number':'Initials'}" placeholder="${dc.type=='number'?'12':'ABC'}"></div>`:''}
  ${dc.type!='logo'&&dc.type!='none'?`<h4>Sticker Color</h4>${sw('decal.color',dc.color)}`:''}
  ${dc.type!='none'?`<h4>Size and Place (or drag it on the helmet)</h4><label class="hc-rng">Size<input type="range" min="0.5" max="1.6" step="0.05" data-rng="size" value="${dc.size}"></label><label class="hc-rng">Left/Right<input type="range" min="-1" max="1" step="0.02" data-rng="x" value="${dc.x}"></label><label class="hc-rng">Up/Down<input type="range" min="-1" max="1" step="0.02" data-rng="y" value="${dc.y}"></label><div class="hc-opts"><button data-a="flip" aria-pressed="${!!dc.flip}">Flip Decal</button></div>`:''}`;
 if(tab=='jersey')return`<h4>Name on the Back</h4><div class="hc-in"><input id="hcName" maxlength="12" value="${esc(j.name)}" aria-label="Name"></div>
  <h4>Number</h4><div class="hc-in"><input id="hcNum" maxlength="2" inputmode="numeric" value="${esc(j.num)}" aria-label="Number"></div>
  <h4>Jersey Color</h4>${sw('jersey.c',j.c)}<h4>Stripe Color</h4>${sw('jersey.c2',j.c2)}<h4>Number Color</h4>${sw('jersey.nc',j.nc)}
  <div class="hc-opts"><button data-a="match">Match My Helmet</button></div>`;
 if(tab=='locker')return`<h4>Save This Design</h4><div class="hc-in"><input id="hcSaveName" maxlength="20" placeholder="Name it" value="${esc('Design '+(d.locker.length+1))}" aria-label="Design name"><button class="acc" data-a="save" style="min-height:48px">Save</button></div>
  <p class="mut" style="margin:0">Up to 12 designs. Tap Wear to put one back on.</p>
  <div class="hc-locker">${d.locker.map((x,i)=>`<div>${helmetSVG(x.design)}<span>${esc(x.name)}</span><div class="r"><button data-a="wear" data-i="${i}">Wear</button><button data-a="del" data-i="${i}">${x.del?'Sure?':'Delete'}</button></div></div>`).join('')||'<p class="mut">Your Locker is empty. Save your first helmet!</p>'}</div>
  <div class="hc-opts"><button data-a="reset">Start Over with My Team</button></div>`;
 return''}
function unlockHTML(){const rows=Object.keys(NEEDS).map(k=>{const n=NEEDS[k],have=Math.min(C.count(n.k),n.n);return`${isOpen(k)?'✓':'🔒'} <b>${NAMES[k]}</b>: ${esc(n.how)} (${have} of ${n.n})`});
 return`<div class="cl-prog hc-unl" style="margin-top:12px">Earn more gear by playing the other Clubhouse games:<br>${rows.join('<br>')}</div>`}
function setPath(o,path,v){const ks=path.split('.');let x=o;for(let i=0;i<ks.length-1;i++)x=x[ks[i]];x[ks[ks.length-1]]=v}
function refresh(keepPanel){const d=db(),t=el.querySelector('#hcTurn');if(t)t.innerHTML=helmetSVG(d.cur,{drag:true});const j=el.querySelector('.hc-jw');if(j)j.innerHTML=jerseySVG(d.cur);if(!keepPanel){const p=el.querySelector('#hcPanel');if(p)p.innerHTML=panel(d.cur)}bindDrag()}
function onClick(e){const b=e.target.closest('button');if(!b||!el||!el.contains(b))return;const d=db();
 if(b.dataset.lock){const n=NEEDS[b.dataset.lock];H.toast(`🔒 ${esc(NAMES[b.dataset.lock])}: ${esc(n.how)}`);C.sfx('no');return}
 if(b.dataset.tab){tab=b.dataset.tab;el.querySelectorAll('.hc-tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));el.querySelector('#hcPanel').innerHTML=panel(d.cur);return}
 if(b.dataset.view){d.view=b.dataset.view;H.save();el.querySelectorAll('.hc-view button').forEach(x=>x.setAttribute('aria-pressed',x===b));const t=el.querySelector('#hcTurn');t.className='hc-turn '+(d.view=='side'?'':d.view);return}
 if(b.dataset.set){let v=b.dataset.v;if(b.dataset.set=='decal.team')v=+v;setPath(d.cur,b.dataset.set,v);H.save();C.sfx('tap');refresh(!/type/.test(b.dataset.set));
  if(!/type/.test(b.dataset.set))b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
 const a=b.dataset.a;
 if(a=='flip'){d.cur.decal.flip=!d.cur.decal.flip;H.save();b.setAttribute('aria-pressed',!!d.cur.decal.flip);refresh(true);return}
 if(a=='match'){const D=d.cur;D.jersey.c=D.shell;D.jersey.c2=D.s1;H.save();refresh()}
 else if(a=='save'){if(d.locker.length>=12){H.toast('The Locker is full. Delete one first.');return}const nm=(el.querySelector('#hcSaveName').value||'My Helmet').slice(0,20);d.locker.push({name:nm,design:clone(d.cur),t:Date.now()});H.save();C.sfx('win');C.bump('helmetSaved');H.toast(`Saved <b>${esc(nm)}</b> to the Locker`);if(d.locker.length==1)try{H.addXP(15,'Helmet Create')}catch(e){}render()}
 else if(a=='wear'){d.cur=clone(d.locker[+b.dataset.i].design);H.save();render()}
 else if(a=='del'){const x=d.locker[+b.dataset.i];if(x.del){d.locker.splice(+b.dataset.i,1)}else{d.locker.forEach(y=>delete y.del);x.del=1;setTimeout(()=>{delete x.del},4000)}H.save();el.querySelector('#hcPanel').innerHTML=panel(d.cur)}
 else if(a=='reset'){d.cur=defDesign();H.save();render()}}
function onInput(e){const t=e.target,d=db(),D=d.cur;if(!el||!el.contains(t))return;
 if(t.dataset.rng){D.decal[t.dataset.rng]=+t.value;H.save();refresh(true);return}
 if(t.id=='hcText'){D.decal.text=(D.decal.type=='number'?t.value.replace(/\D/g,''):t.value.replace(/[^A-Za-z]/g,'')).toUpperCase().slice(0,3);H.save();refresh(true)}
 else if(t.id=='hcName'){D.jersey.name=t.value.replace(/[^A-Za-z .'-]/g,'').toUpperCase().slice(0,12);H.save();refresh(true)}
 else if(t.id=='hcNum'){D.jersey.num=t.value.replace(/\D/g,'').slice(0,2);H.save();refresh(true)}}
/* drag the decal around on the helmet */
function bindDrag(){const svg=el&&el.querySelector('#hcHelm');if(!svg)return;
 svg.onpointerdown=e=>{const D=db().cur;if(D.decal.type=='none')return;const p=pt(svg,e);dragging={id:e.pointerId,sx:p.x,sy:p.y,x:D.decal.x,y:D.decal.y};try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()};
 svg.onpointermove=e=>{if(!dragging||e.pointerId!=dragging.id)return;const p=pt(svg,e),D=db().cur;D.decal.x=Math.max(-1,Math.min(1,dragging.x+(p.x-dragging.sx)/70));D.decal.y=Math.max(-1,Math.min(1,dragging.y+(p.y-dragging.sy)/50));
  const g=svg.querySelector('.hc-decal');if(g)g.setAttribute('transform',`translate(${(180+D.decal.x*70).toFixed(1)} ${(176+D.decal.y*50).toFixed(1)}) scale(${D.decal.flip?-D.decal.size:D.decal.size} ${D.decal.size})`)};
 svg.onpointerup=svg.onpointercancel=e=>{if(!dragging)return;dragging=null;H.save();const P=el.querySelector('#hcPanel');if(tab=='decal'&&P){['x','y'].forEach(k=>{const r=P.querySelector(`[data-rng="${k}"]`);if(r)r.value=db().cur.decal[k]})}}}
function pt(svg,e){const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*400,y:(e.clientY-r.top)/r.height*320}}

/* ---------- unlock announcements: checked whenever another game bumps a counter ---------- */
function announce(){const d=db(),fresh=Object.keys(NEEDS).filter(k=>isOpen(k)&&!d.seen.includes(k));if(!fresh.length)return;
 d.seen.push(...fresh);H.save();C.levelUp({eyebrow:'New Helmet Gear!',title:'Unlocked',lines:fresh.map(k=>`${NAMES[k]} (you did it: ${NEEDS[k].how})`).concat(['Try it in Helmet Create.']),button:'Awesome!'})}
C.onBump(()=>setTimeout(announce,1200));

C.add({id:'helmet',title:'Helmet Create',tag:'Design your own helmet and jersey. Earn chrome, glitter and more.',c1:'#3a4352',c2:'#7a8aa3',icon:ICON,
 progress:()=>{const d=db(),n=Object.keys(NEEDS).filter(isOpen).length;return`${d.locker.length} saved · ${n} of ${Object.keys(NEEDS).length} gear unlocked`},
 open(root){el=root;el.addEventListener('click',onClick);el.addEventListener('input',onInput);render();setTimeout(announce,400)},
 leave(){if(el){el.removeEventListener('click',onClick);el.removeEventListener('input',onInput)}el=null}});

window.__helmet={db,helmetSVG,jerseySVG,NEEDS,isOpen,render,announce,get tab(){return tab},set tab(v){tab=v}};
})();
