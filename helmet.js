/* helmet.js: Helmet Create, in the Clubhouse. Design a football helmet and a matching jersey.
   Shell color and finish, facemask style and color, visor, center stripes, and a side decal: any NFL
   team logo (the same ESPN logo source the rest of the app uses), a full-shell wrap (flames, tiger,
   camo, splatter), an original sticker, his initials or a number, sized and placed where he wants it
   (drag it on the helmet), and a number on the back. Side view, 3/4 view, or spin.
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
 carbon:{k:'smPass',n:5,how:'Pass 5 Scoreboard Math rounds'},
 pearl:{k:'colorDone',n:5,how:'Finish 5 Coloring pictures'},
 triple:{k:'wsDone',n:2,how:'Finish 2 Word Search puzzles'},
 bolt_s:{k:'smPass',n:1,how:'Pass a Scoreboard Math round'},
 wide:{k:'wsDone',n:5,how:'Finish 5 Word Search puzzles'},
 flame:{k:'hwWins',n:2,how:'Win 2 Huddle Word games'},
 claw:{k:'wsDone',n:1,how:'Finish a Word Search puzzle'},
 crown:{k:'smPass',n:3,how:'Pass 3 Scoreboard Math rounds'},
 tiger:{k:'wsDone',n:3,how:'Finish 3 Word Search puzzles'},
 hawk:{k:'hwWins',n:4,how:'Win 4 Huddle Word games'},
 camo:{k:'colorDone',n:2,how:'Finish 2 Coloring pictures'},
 tribal:{k:'smPass',n:2,how:'Pass 2 Scoreboard Math rounds'},
 lineman:{k:'colorDone',n:1,how:'Finish a Coloring picture'},
 robot:{k:'hwWins',n:3,how:'Win 3 Huddle Word games'},
 v_gold:{k:'hwWins',n:6,how:'Win 6 Huddle Word games'},
 v_iris:{k:'wsDone',n:4,how:'Finish 4 Word Search puzzles'}};
const NAMES={chrome:'Chrome finish',glitter:'Glitter finish',carbon:'Carbon Fiber finish',pearl:'Pearl finish',triple:'Triple stripe',bolt_s:'Lightning stripe',wide:'Wide stripe',flame:'Flame wrap',claw:'Claw rips',crown:'Crown',tiger:'Tiger stripes',hawk:'Hawk wing',camo:'Camo wrap',tribal:'Tribal blades',lineman:'Lineman facemask',robot:'Robot facemask',v_gold:'Gold mirror visor',v_iris:'Iridescent visor'};
const isOpen=k=>!NEEDS[k]||C.count(NEEDS[k].k)>=NEEDS[k].n;
const FINISH=[['gloss','Glossy'],['matte','Matte'],['metal','Metal Flake'],['pearl','Pearl'],['chrome','Chrome'],['carbon','Carbon Fiber'],['glitter','Glitter']];
const MASKS=[['open','Kicker'],['2bar','2-Bar'],['3bar','3-Bar'],['cage','Cage'],['robot','Robot'],['lineman','Lineman']];
const VISORS=[['none','No Visor'],['clear','Clear'],['smoke','Smoke'],['v_gold','Gold Mirror'],['v_iris','Iridescent']];
const STRIPES=[['none','None'],['single','Single'],['pin','Pinstripe'],['double','Double'],['triple','Triple'],['wide','Wide'],['bolt_s','Lightning']];
const DECALS=[['logo','Team Logo'],['flame','Flame Wrap'],['tiger','Tiger Stripes'],['camo','Camo'],['splatter','Paint Splatter'],['claw','Claw Rips'],['hawk','Hawk Wing'],['wing','Speed Wing'],['tribal','Tribal Blades'],['warpaint','War Paint'],['bolt','Lightning Bolt'],['star','Star'],['crown','Crown'],['initials','Initials'],['number','Number'],['none','No Decal']];
/* wraps cover the whole shell, so they have no size or place */
const WRAP={flame:1,tiger:1,camo:1,splatter:1};
const PAL=['#002244','#0b162a','#101820','#000000','#ffffff','#a5acaf','#c0c0c0','#869397','#b3995d','#ffb612','#ffc20e','#fb4f14','#e31837','#c60c30','#a71930','#97233f','#5a1414','#311d00','#4f2683','#241773','#003594','#0076b6','#0085ca','#00338d','#4b92db','#008e97','#006778','#125740','#203731','#004c54','#69be28','#3ddc84','#ff6b9a','#7a4bd6','#ffeb3b','#ff7043'];
function palette(){const t=C.myTeam(),[,,p,s]=TEAMS[t];return[...new Set([p.toLowerCase(),s.toLowerCase(),...PAL])]}

/* ---------- saved state ---------- */
function defDesign(){const t=C.myTeam(),[,,p,s]=TEAMS[t],S=H.state()||{};
 return{shell:p,finish:'gloss',mask:'2bar',maskC:'#a5acaf',visor:'none',stripe:'single',s1:s,s2:'#ffffff',backNum:false,
  decal:{type:'logo',team:t,text:((S.coach||'ME').replace(/[^A-Za-z]/g,'').slice(0,2)||'ME').toUpperCase(),color:s,x:0,y:0,size:1},
  jersey:{c:p,c2:s,nc:'#ffffff',num:'12',name:(S.coach||'COACH').replace(/[^A-Za-z .'-]/g,'').slice(0,12).toUpperCase()||'COACH'}}}
/* designs saved before the redo have no visor or back number */
function fix(D){if(!D.visor)D.visor='none';if(D.backNum==null)D.backNum=false;return D}
function db(){const d=H.store('helmet');if(!d.cur)d.cur=defDesign();fix(d.cur);d.locker=d.locker||[];d.locker.forEach(x=>fix(x.design));d.seen=d.seen||[];d.view=d.view||'side';return d}
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- drawing ----------
   A modern helmet in side profile, facing right: rounded dome, flared back, jaw flap with its
   seam, ear hole, vents, rubber edge trim, a tubular facemask on clips, chin strap and cup.
   Paint (finish, stripes, decals) is clipped to the shell, then the lighting goes over it, so
   decals read as painted on: highlight streak, hot spot, rim and back shadows. */
const SHELL='M70 262C44 200 52 110 128 76C182 46 276 46 324 92C346 114 354 146 348 170Q322 176 302 190L294 222C300 244 316 262 314 284C290 298 250 300 226 290C196 278 160 272 130 276C100 280 80 276 70 262Z';
const TOPC='M66 246C52 186 70 116 132 88C184 58 274 58 318 100C338 120 346 146 342 168';
const FACE='M348 170Q322 176 302 190L294 222C300 244 316 262 314 284';
const BOTTOM='M314 284C290 298 250 300 226 290C196 278 160 272 130 276C100 280 80 276 70 262';
const shade=(h,f)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return'#'+[m(r),m(g),m(b)].map(v=>v.toString(16).padStart(2,'0')).join('')};
const lum=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255};
const f1=v=>v.toFixed(1);
/* a tapered blade along a quadratic curve: w0 at the start to w1 at the end (pw>1 stays fat longer);
   lens=true is thin at both ends */
function blade(p0,p1,p2,w0,w1,lens,pw=1,n=18){const L=[],R=[];
 for(let i=0;i<=n;i++){const t=i/n,u=1-t;
  const x=u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],y=u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1];
  let dx=2*u*(p1[0]-p0[0])+2*t*(p2[0]-p1[0]),dy=2*u*(p1[1]-p0[1])+2*t*(p2[1]-p1[1]);const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  const w=(lens?w0*Math.sin(Math.PI*t):w0+(w1-w0)*Math.pow(t,pw))/2;L.push([x-dy*w,y+dx*w]);R.push([x+dy*w,y-dx*w])}
 return'M'+L.map(p=>f1(p[0])+' '+f1(p[1])).join('L')+'L'+R.reverse().map(p=>f1(p[0])+' '+f1(p[1])).join('L')+'Z'}
/* a soft random blob (camo, splatter); spike makes every other point reach out */
function blob(r,cx,cy,rad,pts,spike){const P=[];for(let i=0;i<pts;i++){const a=i/pts*Math.PI*2,k=spike&&i%2?spike*(.6+r()*.8):(.7+r()*.6);P.push([cx+Math.cos(a)*rad*k,cy+Math.sin(a)*rad*k])}
 let d='';for(let i=0;i<pts;i++){const a=P[i],b=P[(i+1)%pts],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];d+=(i?'':'M'+f1((P[pts-1][0]+a[0])/2)+' '+f1((P[pts-1][1]+a[1])/2))+'Q'+f1(a[0])+' '+f1(a[1])+' '+f1(m[0])+' '+f1(m[1])}return d+'Z'}
let uid=0;
function finishDefs(id,D){const c=D.shell;let s='';
 if(D.finish=='matte')s=`<linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c,.1)}"/><stop offset="1" stop-color="${shade(c,-.22)}"/></linearGradient>`;
 else if(D.finish=='chrome')s=`<linearGradient id="g${id}" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="${shade(c,.85)}"/><stop offset=".2" stop-color="${shade(c,.3)}"/><stop offset=".42" stop-color="${shade(c,-.6)}"/><stop offset=".48" stop-color="${shade(c,.75)}"/><stop offset=".7" stop-color="${shade(c,.05)}"/><stop offset="1" stop-color="${shade(c,-.55)}"/></linearGradient>`;
 else if(D.finish=='carbon'){const a=shade(c,-.62),b=shade(c,-.4);s=`<pattern id="g${id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="9" height="9" fill="${a}"/><rect width="4.5" height="4.5" fill="${b}"/><rect x="4.5" y="4.5" width="4.5" height="4.5" fill="${b}"/><path d="M0 0h4.5M4.5 4.5h4.5" stroke="${shade(c,-.2)}" stroke-width=".8"/></pattern>`}
 else s=`<radialGradient id="g${id}" cx=".4" cy=".28" r=".85"><stop offset="0" stop-color="${shade(c,.3)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.42)}"/></radialGradient>`;
 if(D.finish=='metal')s+=`<pattern id="fk${id}" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".8" fill="#fff" opacity=".55"/><circle cx="5" cy="5.2" r=".7" fill="${shade(c,.6)}" opacity=".7"/><circle cx="4.2" cy="1" r=".6" fill="#000" opacity=".3"/><circle cx="2" cy="5.5" r=".5" fill="#fff" opacity=".35"/></pattern>`;
 if(D.finish=='pearl')s+=`<linearGradient id="pr${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset=".35" stop-color="#9ef0ff"/><stop offset=".65" stop-color="#fff3a8"/><stop offset="1" stop-color="#c7a3ff"/></linearGradient>`;
 return s}
function glitter(){let s='';const r=C.rng('glitter');for(let i=0;i<170;i++){const x=60+r()*290,y=60+r()*220,k=r();s+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(.8+k*1.8).toFixed(1)}" fill="${k>.6?'#ffffff':k>.3?'#fff6b0':'#ffd1f0'}" opacity="${(.45+k*.5).toFixed(2)}"/>`}return s}
function stripes(D){const s=D.stripe,a=D.s1,b=D.s2;if(s=='none')return'';
 const band=(dy,w,c)=>`<path d="${TOPC}" transform="translate(0 ${dy})" fill="none" stroke="${c}" stroke-width="${w}"/>`;
 if(s=='single')return band(4,16,a);
 if(s=='pin')return band(3,4,a)+band(12,4,a);
 if(s=='double')return band(1,9,a)+band(15,9,a);
 if(s=='triple')return band(-1,6,b)+band(9,12,a)+band(19,6,b);
 if(s=='wide')return band(-7,5,b)+band(8,26,a)+band(23,5,b);
 if(s=='bolt_s')return band(6,22,a)+`<path d="M104 160L128 120L136 132L170 96L178 110L222 82L230 96L276 84L284 98L320 104" fill="none" stroke="${b}" stroke-width="5" stroke-linejoin="miter"/>`;
 return''}
/* flame wrap: three layers of sharp, curling tongues licking back from the face */
/* flame tongues: each one sags, then curls up and back to a sharp tip. Inner layers are the same
   curves cut shorter (a de Casteljau split), so the hot core sits inside every lick */
const FT=[[300,206,0],[276,124,1],[252,178,0],[228,96,1],[204,154,0],[180,108,1],[156,182,0],[132,132,1],[108,220,0],[84,262,1]];
function flameLayer(k,w){let d='';const q=(a,b,t)=>a+(b-a)*t;
 FT.forEach(([by,tx,o])=>{const p0=[368,by],p1=[296+o*6,by+16],p2=[tx,by-66-o*12];
  const m=[q(q(p0[0],p1[0],k),q(p1[0],p2[0],k),k),q(q(p0[1],p1[1],k),q(p1[1],p2[1],k),k)];
  d+=blade(p0,[q(p0[0],p1[0],k),q(p0[1],p1[1],k)],m,w,0,false,2.2)});
 return d}
function wrap(D,id){const dc=D.decal,c=dc.color||'#e31837',r=C.rng('wrap'+dc.type);
 if(dc.type=='flame'){const mid=lum(c)>.7?shade(c,-.25):shade(c,.4),core=lum(c)>.7?shade(c,-.5):shade(c,.78);
  return`<defs><linearGradient id="fo${id}" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${shade(c,-.35)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,.2)}"/></linearGradient></defs>
  <path d="${flameLayer(1,44)}" fill="none" stroke="#07090d" stroke-width="7" stroke-linejoin="miter"/>
  <path d="${flameLayer(1,44)}" fill="url(#fo${id})"/>
  <path d="${flameLayer(.8,36)}" fill="${mid}"/><path d="${flameLayer(.56,22)}" fill="${core}"/>`}
 if(dc.type=='tiger'){let s='';[[96,0],[132,1],[170,0],[206,1],[244,0],[280,1]].forEach(([x,o])=>{const j=r()*16-8;
   s+=`<path d="${blade([x-8,40],[x+10+j,96],[x-14+j,154+o*14],26,0)}"/><path d="${blade([x+6,52],[x+20,84],[x+12,116],12,0)}"/>
   <path d="${blade([x+24,300],[x+8-j,248],[x+30,196+o*16],28,0)}"/>`});
  return`<g fill="${c}" stroke="#07090d" stroke-width="1.5">${s}</g>`}
 if(dc.type=='camo'){const cols=[c,shade(c,-.35),shade(D.shell,-.45),shade(c,.3)];let s='';
  for(let i=0;i<46;i++)s+=`<path d="${blob(r,50+r()*310,50+r()*240,14+r()*20,7)}" fill="${cols[i%4]}"/>`;return s}
 if(dc.type=='splatter'){let s='';[[150,150,34],[262,120,26],[210,230,22],[110,222,18]].forEach(([x,y,R])=>{s+=`<path d="${blob(r,x,y,R,22,1.9)}"/>`;
   for(let i=0;i<9;i++){const a=r()*Math.PI*2,q=R*(1.8+r()*1.6);s+=`<circle cx="${f1(x+Math.cos(a)*q)}" cy="${f1(y+Math.sin(a)*q)}" r="${f1(1.5+r()*R*.16)}"/>`}});
  return`<g fill="${c}">${s}</g>`}
 return''}
const STAR=(cx,cy,R,r)=>{const P=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;P.push([cx+q*Math.cos(a),cy+q*Math.sin(a)])}return P};
function decalShape(dc,id){const c=dc.color,o='stroke="#07090d" stroke-width="3.5" stroke-linejoin="round"',G=`url(#d${id})`,hi=shade(c,.45),lo=shade(c,-.3);
 switch(dc.type){
  case'logo':return LOGO(dc.team,200)?`<image href="${LOGO(dc.team,200)}" x="-55" y="-55" width="110" height="110"/>`:'';
  case'star':{const P=STAR(0,0,50,21);let s='';for(let i=0;i<10;i++){const a=P[i],b=P[(i+1)%10];s+=`<path d="M0 0L${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}Z" fill="${i%2?lo:hi}"/>`}
   return`<path d="M${P.map(p=>f1(p[0])+' '+f1(p[1])).join('L')}Z" fill="${c}" stroke="#07090d" stroke-width="7" stroke-linejoin="round"/>${s}`}
  case'bolt':return`<path d="M18-60L-32 6H-6L-22 60L36-14H8L28-60Z" fill="${G}" stroke="#07090d" stroke-width="6" stroke-linejoin="miter"/><path d="M18-60L-32 6H-6L-22 60" fill="none" stroke="${shade(c,.7)}" stroke-width="2.5" stroke-linejoin="miter" opacity=".8"/><path d="M-6 6L8-14" stroke="${lo}" stroke-width="2"/>`;
  case'claw':return[-30,0,30].map(x=>`<path d="${blade([x+26,-56],[x+2,0],[x-20,58],22,0,true)}" fill="${c}" ${o}/><path d="${blade([x+24,-46],[x+2,0],[x-16,48],10,0,true)}" fill="#07090d"/><path d="${blade([x+23,-40],[x+4,0],[x-13,42],3,0,true)}" fill="${shade(c,-.6)}"/>`).join('');
  case'crown':return`<path d="M-52 28L-58-30L-26-2L0-46L26-2L58-30L52 28Z" fill="${G}" ${o}/><rect x="-54" y="26" width="108" height="18" rx="4" fill="${lo}" ${o}/>${[-30,0,30].map(x=>`<circle cx="${x}" cy="35" r="5" fill="#e31837" stroke="#07090d" stroke-width="2"/>`).join('')}${[[-58,-30],[0,-46],[58,-30]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="${hi}" stroke="#07090d" stroke-width="2.5"/>`).join('')}`;
  case'wing':return[[[44,-18],[0,-48],[-70,-50],24],[[44,0],[-4,-20],[-62,-16],20],[[42,16],[0,8],[-50,22],15]].map(([a,b,e,w])=>`<path d="${blade(a,b,e,w,0)}" fill="${G}" ${o}/>`).join('')+`<path d="M30-26C56-24 62 14 36 26C44 6 44-10 30-26Z" fill="${lo}" ${o}/>`;
  case'hawk':{let s='';for(let i=4;i>=0;i--){const root=[30-i*4,-14+i*10],tip=[-86+i*9,-34+i*24],mid=[(root[0]+tip[0])/2,(root[1]+tip[1])/2-18];
    s+=`<path d="${blade(root,mid,tip,34,0,false,1.8)}" fill="${i%2?lo:c}" ${o}/><path d="M${root[0]} ${root[1]}Q${f1(mid[0])} ${f1(mid[1])} ${tip[0]+8} ${tip[1]}" fill="none" stroke="${hi}" stroke-width="2" opacity=".85"/>`}
   return s+`<path d="M54-38C24-60-26-50-44-28C-14-28 16-12 42 16C60-2 64-24 54-38Z" fill="${G}" ${o}/><path d="M42-30C22-40-4-38-18-28" fill="none" stroke="${hi}" stroke-width="3" stroke-linecap="round"/>`}
  case'tribal':return[[[54,8],[0,-32],[-72,-10],28],[[12,-20],[-8,-58],[-46,-60],13],[[44,22],[0,36],[-54,42],19],[[-2,4],[-24,12],[-42,4],9]].map(([a,b,e,w])=>`<path d="${blade(a,b,e,w,0)}" fill="${G}" ${o}/>`).join('');
  case'warpaint':return[-28,0,28].map((y,i)=>`<path d="${blade([56,y],[0,y-3-i],[-64,y+5],18-i*2,0,true)}" fill="${c}" ${o}/><path d="M40 ${y-2}L-40 ${y}" stroke="${lo}" stroke-width="1.5" opacity=".7"/>`).join('');
  case'initials':case'number':{const t=esc(String(dc.text||'').slice(0,dc.type=='number'?2:3));const fs=t.length>2?58:t.length>1?72:86;
   const T=`x="0" y="${f1(fs*.36)}" text-anchor="middle" font-family="Barlow Condensed,system-ui,sans-serif" font-weight="800" font-size="${fs}" transform="skewX(-9)"`;
   return`<text ${T} fill="none" stroke="#07090d" stroke-width="11" stroke-linejoin="round">${t}</text><text ${T} fill="none" stroke="${shade(c,lum(c)>.6?-.6:.85)}" stroke-width="5" stroke-linejoin="round">${t}</text><text ${T} fill="${G}">${t}</text>`}}
 return''}
/* the facemask: tube bars from shell clips to a curved front upright */
const UP=[[370,158],[404,220],[360,296]];
const upt=t=>{const u=1-t;return[u*u*UP[0][0]+2*u*t*UP[1][0]+t*t*UP[2][0],u*u*UP[0][1]+2*u*t*UP[1][1]+t*t*UP[2][1]]};
const attach=y=>[y<=222?302-(222-y)*.12:296+(y-222)*.27,y];
function mask(D){const c=D.maskC,dk=shade(c,-.55),hl=shade(c,.6),P=[],clips=[[336,164]];
 const bar=t=>{const B=upt(t),A=attach(Math.min(284,B[1]+4));clips.push(A);P.push(`M${f1(A[0])} ${f1(A[1])}Q${f1((A[0]+B[0])/2)} ${f1((A[1]+B[1])/2+5)} ${f1(B[0])} ${f1(B[1])}`);return[A,B]};
 const along=(ab,u)=>[ab[0][0]+(ab[1][0]-ab[0][0])*u,ab[0][1]+(ab[1][1]-ab[0][1])*u+5*Math.sin(Math.PI*u)];
 const vert=(a,b)=>P.push(`M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`);
 const top=[[336,164],upt(0)];P.push(`M336 164Q352 154 ${f1(upt(0)[0])} ${f1(upt(0)[1])}`);
 const m=D.mask,t1=m=='open'?.6:1,e=upt(t1),cp=[UP[0][0]+(UP[1][0]-UP[0][0])*t1,UP[0][1]+(UP[1][1]-UP[0][1])*t1];
 P.push(`M${UP[0][0]} ${UP[0][1]}Q${f1(cp[0])} ${f1(cp[1])} ${f1(e[0])} ${f1(e[1])}`);
 if(m=='open')bar(.55);
 if(m=='2bar'){bar(.42);bar(1)}
 if(m=='3bar'){bar(.33);bar(.66);bar(1)}
 if(m=='cage'){const a=bar(.33);bar(.66);const b=bar(1);vert(along(a,.5),along(b,.5))}
 if(m=='robot'){const a=bar(.42);bar(1);vert(along(a,.55),along(top,.55));vert(along(a,.3),along(top,.25))}
 if(m=='lineman'){const a=bar(.25);bar(.5);bar(.75);const b=bar(1);vert(along(a,.38),along(b,.38));vert(along(a,.7),along(b,.7))}
 const d=P.join('');
 return`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#05070a" stroke-width="14"/><path d="${d}" stroke="${dk}" stroke-width="10"/><path d="${d}" stroke="${c}" stroke-width="7"/><path d="${d}" stroke="${hl}" stroke-width="2.2" transform="translate(-1 -1.6)" opacity=".85"/></g>
 ${clips.map(([x,y])=>`<g transform="translate(${f1(x)} ${f1(y)}) rotate(-12)"><rect x="-9" y="-6" width="18" height="12" rx="4" fill="#20252e" stroke="#05070a" stroke-width="2"/><circle r="2.6" fill="#9aa3b1"/><path d="M-6-3.5h12" stroke="#4a5260" stroke-width="1.5"/></g>`).join('')}`}
function visor(D,id){const v=D.visor;if(!v||v=='none')return'';
 const F={clear:['#dff3ff','#a9c7dc',.28],smoke:['#2b3440','#06080b',.85],v_gold:['#fff1a6','#b07a12',.92],v_iris:['#7ef0ff','#ff5fd2',.9]}[v];if(!F)return'';
 const mid=v=='v_iris'?'<stop offset=".5" stop-color="#ffe46b"/>':v=='v_gold'?'<stop offset=".45" stop-color="#ffcc33"/><stop offset=".55" stop-color="#7a4f08"/>':'';
 return`<defs><linearGradient id="vz${id}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${F[0]}"/>${mid}<stop offset="1" stop-color="${F[1]}"/></linearGradient></defs>
 <path d="M348 170C362 186 362 212 352 232L312 228C306 212 304 198 302 190Q322 176 348 170Z" fill="url(#vz${id})" opacity="${F[2]}" stroke="#05070a" stroke-width="2.5"/>
 <path d="M340 178C348 190 349 204 346 216" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`}
function helmetSVG(D,opt={}){fix(D);const id=++uid,dc=D.decal,c=D.shell,f=D.finish,wr=WRAP[dc.type];
 const tx=180+dc.x*70,ty=176+dc.y*50,sc=dc.size,dcol=dc.color||'#888888';
 const spec=f=='matte'?.1:f=='chrome'?.85:f=='carbon'?.5:.6;
 return`<svg viewBox="0 0 400 320" xmlns="http://www.w3.org/2000/svg" class="hc-svg" ${opt.drag?'id="hcHelm"':''}><defs>${finishDefs(id,D)}<clipPath id="c${id}"><path d="${SHELL}"/></clipPath>
 <linearGradient id="d${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(dcol,.4)}"/><stop offset=".5" stop-color="${dcol}"/><stop offset="1" stop-color="${shade(dcol,-.35)}"/></linearGradient>
 <linearGradient id="rs${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
 <radialGradient id="bs${id}" cx=".02" cy=".62" r=".55"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
 <radialGradient id="hs${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity="${spec}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <linearGradient id="st${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${spec*.9}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <linearGradient id="cs${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f6f9"/><stop offset="1" stop-color="#aeb6c2"/></linearGradient></defs>
 <ellipse cx="214" cy="309" rx="168" ry="9" fill="#0008"/>
 <path d="M348 170C362 204 358 252 340 286L314 284C316 262 300 244 294 222L302 190Q322 176 348 170Z" fill="#161a20"/>
 <path d="M338 186C348 210 346 246 334 270L318 268C320 250 310 234 306 220Z" fill="#262b34"/>
 <g clip-path="url(#c${id})">
  <path d="${SHELL}" fill="url(#g${id})"/>
  ${f=='metal'?`<path d="${SHELL}" fill="url(#fk${id})"/>`:''}${f=='pearl'?`<path d="${SHELL}" fill="url(#pr${id})" opacity=".3"/>`:''}${f=='glitter'?glitter():''}
  ${dc.type!='none'&&wr?wrap(D,id):''}
  ${stripes(D)}
  ${dc.type!='none'&&!wr?`<g class="hc-decal" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${dc.flip?-sc:sc} ${sc})">${decalShape(dc,id)}</g>`:''}
  ${D.backNum?`<text x="92" y="226" text-anchor="middle" transform="rotate(-14 92 226)" font-family="Barlow Condensed,system-ui,sans-serif" font-weight="800" font-size="34" fill="${D.s2}" stroke="#07090d" stroke-width="5" paint-order="stroke">${esc(String(D.jersey.num||''))}</text>`:''}
  <path d="M104 242C114 166 166 120 246 108" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="3"/><path d="M106 244C116 168 168 122 248 110" fill="none" stroke="#fff" stroke-opacity="${(spec*.35).toFixed(2)}" stroke-width="1.6" transform="translate(2 2)"/>
  <path d="${SHELL}" fill="url(#rs${id})"/><path d="${SHELL}" fill="url(#bs${id})"/>
  <path d="M98 124C130 82 226 56 308 94C252 74 160 86 106 140Z" fill="url(#st${id})"/>
  <ellipse cx="196" cy="76" rx="46" ry="11" transform="rotate(-6 196 76)" fill="url(#hs${id})"/>
  <path d="M302 98C326 116 340 140 342 160" fill="none" stroke="#fff" stroke-opacity="${(spec*.6).toFixed(2)}" stroke-width="3" stroke-linecap="round"/>
 </g>
 <path d="${SHELL}" fill="none" stroke="#05070a" stroke-width="4.5" stroke-linejoin="round"/>
 <path d="M274 190C262 222 254 258 240 292" fill="none" stroke="${shade(c,-.6)}" stroke-width="3"/><path d="M278 192C266 224 258 260 244 292" fill="none" stroke="${shade(c,.45)}" stroke-opacity=".5" stroke-width="1.5"/>
 <path d="${FACE}" fill="none" stroke="#14181e" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="${FACE}" fill="none" stroke="#3b424d" stroke-width="3" stroke-linecap="round" transform="translate(-2 -1)"/>
 <path d="${BOTTOM}" fill="none" stroke="#14181e" stroke-width="7" stroke-linecap="round"/><path d="${BOTTOM}" fill="none" stroke="#39404b" stroke-width="2" transform="translate(0 -2.5)"/>
 <ellipse cx="240" cy="226" rx="12" ry="15" fill="#07090c" stroke="${shade(c,-.5)}" stroke-width="3"/><ellipse cx="238" cy="222" rx="5" ry="7" fill="#1c2028"/>
 ${[[118,96,-40],[156,72,-22]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-11" y="-4" width="22" height="8" rx="4" fill="#07090c"/><path d="M-9 5h18" stroke="#fff" stroke-opacity="${(spec*.5).toFixed(2)}" stroke-width="1.5"/></g>`).join('')}
 ${visor(D,id)}
 <path d="M250 268C282 278 316 294 336 302" fill="none" stroke="#05070a" stroke-width="11" stroke-linecap="round"/><path d="M250 268C282 278 316 294 336 302" fill="none" stroke="#dfe4ea" stroke-width="6" stroke-linecap="round"/>
 <circle cx="250" cy="268" r="7" fill="url(#cs${id})" stroke="#05070a" stroke-width="2.5"/>
 <path d="M326 294C338 284 366 288 370 302C366 313 338 315 326 308Z" fill="url(#cs${id})" stroke="#05070a" stroke-width="3"/>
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
 if(tab=='mask')return`<h4>Facemask Style</h4>${opts('mask',MASKS,D.mask)}<h4>Facemask Color</h4>${sw('maskC',D.maskC)}<h4>Visor</h4>${opts('visor',VISORS,D.visor)}`;
 if(tab=='stripe')return`<h4>Center Stripe</h4>${opts('stripe',STRIPES,D.stripe)}<h4>Main Stripe Color</h4>${sw('s1',D.s1)}<h4>Second Stripe Color</h4>${sw('s2',D.s2)}`;
 if(tab=='decal')return`<h4>Side Decal</h4>${opts('decal.type',DECALS,dc.type)}
  ${dc.type=='logo'?`<h4>Pick a Team</h4><div class="hc-logos">${TEAMS.map((t,i)=>`<button data-set="decal.team" data-v="${i}" aria-pressed="${dc.team==i}" aria-label="${esc(t[1])}"><img src="${LOGO(i,80)}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${esc(t[1]).slice(0,4)}'))"></button>`).join('')}</div>`:''}
  ${dc.type=='initials'||dc.type=='number'?`<div class="hc-in"><input id="hcText" maxlength="${dc.type=='number'?2:3}" inputmode="${dc.type=='number'?'numeric':'text'}" value="${esc(dc.text)}" aria-label="${dc.type=='number'?'Number':'Initials'}" placeholder="${dc.type=='number'?'12':'ABC'}"></div>`:''}
  ${dc.type!='logo'&&dc.type!='none'?`<h4>${WRAP[dc.type]?'Wrap':'Sticker'} Color</h4>${sw('decal.color',dc.color)}`:''}
  ${dc.type!='none'&&!WRAP[dc.type]?`<h4>Size and Place (or drag it on the helmet)</h4><label class="hc-rng">Size<input type="range" min="0.5" max="1.6" step="0.05" data-rng="size" value="${dc.size}"></label><label class="hc-rng">Left/Right<input type="range" min="-1" max="1" step="0.02" data-rng="x" value="${dc.x}"></label><label class="hc-rng">Up/Down<input type="range" min="-1" max="1" step="0.02" data-rng="y" value="${dc.y}"></label><div class="hc-opts"><button data-a="flip" aria-pressed="${!!dc.flip}">Flip Decal</button></div>`:''}
  ${WRAP[dc.type]?`<p class="mut" style="margin:0">This one wraps the whole shell.</p>`:''}
  <h4>Number on the Back</h4><div class="hc-opts"><button data-a="backnum" aria-pressed="${!!D.backNum}">${D.backNum?'On':'Off'}: #${esc(j.num||'')}</button></div>`;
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
 if(a=='backnum'){d.cur.backNum=!d.cur.backNum;H.save();b.setAttribute('aria-pressed',d.cur.backNum);b.textContent=(d.cur.backNum?'On':'Off')+': #'+(d.cur.jersey.num||'');refresh(true);return}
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
 svg.onpointerdown=e=>{const D=db().cur;if(D.decal.type=='none'||WRAP[D.decal.type])return;const p=pt(svg,e);dragging={id:e.pointerId,sx:p.x,sy:p.y,x:D.decal.x,y:D.decal.y};try{svg.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()};
 svg.onpointermove=e=>{if(!dragging||e.pointerId!=dragging.id)return;const p=pt(svg,e),D=db().cur;D.decal.x=Math.max(-1,Math.min(1,dragging.x+(p.x-dragging.sx)/70));D.decal.y=Math.max(-1,Math.min(1,dragging.y+(p.y-dragging.sy)/50));
  const g=svg.querySelector('.hc-decal');if(g)g.setAttribute('transform',`translate(${(180+D.decal.x*70).toFixed(1)} ${(176+D.decal.y*50).toFixed(1)}) scale(${D.decal.flip?-D.decal.size:D.decal.size} ${D.decal.size})`)};
 svg.onpointerup=svg.onpointercancel=e=>{if(!dragging)return;dragging=null;H.save();const P=el.querySelector('#hcPanel');if(tab=='decal'&&P){['x','y'].forEach(k=>{const r=P.querySelector(`[data-rng="${k}"]`);if(r)r.value=db().cur.decal[k]})}}}
function pt(svg,e){const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*400,y:(e.clientY-r.top)/r.height*320}}

/* ---------- unlock announcements: checked whenever another game bumps a counter ---------- */
function announce(){const d=db(),fresh=Object.keys(NEEDS).filter(k=>isOpen(k)&&!d.seen.includes(k));if(!fresh.length)return;
 d.seen.push(...fresh);H.save();C.levelUp({eyebrow:'New Helmet Gear!',title:'Unlocked',lines:fresh.map(k=>`${NAMES[k]} (you did it: ${NEEDS[k].how})`).concat(['Try it in Helmet Create.']),button:'Awesome!'})}
C.onBump(()=>setTimeout(announce,1200));

C.add({id:'helmet',title:'Helmet Create',tag:'Design a pro helmet and jersey. Earn chrome, carbon fiber, flame wraps and more.',c1:'#3a4352',c2:'#7a8aa3',icon:ICON,
 progress:()=>{const d=db(),n=Object.keys(NEEDS).filter(isOpen).length;return`${d.locker.length} saved · ${n} of ${Object.keys(NEEDS).length} gear unlocked`},
 open(root){el=root;el.addEventListener('click',onClick);el.addEventListener('input',onInput);render();setTimeout(announce,400)},
 leave(){if(el){el.removeEventListener('click',onClick);el.removeEventListener('input',onInput)}el=null}});

window.__helmet={db,helmetSVG,jerseySVG,NEEDS,isOpen,render,announce,get tab(){return tab},set tab(v){tab=v}};
})();
