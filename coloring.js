/* coloring.js: Coloring, in the Clubhouse. Original football line art (no team logos): tap a color,
   then tap a part of the picture to fill it. Undo, Clear All (asks first), and every picture is
   saved as he goes. Six pictures are open at the start; every finished picture (every part
   colored) unlocks two more.
   Saved in HUD.store('color'): {pages{id:{part:color}}, done{id:1}, last, color} */
(()=>{
'use strict';
const C=window.__club;if(!window.HUD||!C||typeof TEAMS==='undefined')return;
const H=window.HUD,esc=C.esc;

/* ---------- the pictures: 400 x 400, every [data-r] is a part he can fill; class "ln" is a line only ---------- */
const STAR=(cx,cy,R,r)=>{let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;p+=(i?'L':'M')+(cx+q*Math.cos(a)).toFixed(1)+' '+(cy+q*Math.sin(a)).toFixed(1)}return p+'Z'};
const PAGES=[
{id:'ball',t:'Football',svg:`<rect data-r="sky" x="0" y="0" width="400" height="290"/><rect data-r="grass" x="0" y="290" width="400" height="110"/>
<circle data-r="sun" cx="335" cy="62" r="34"/><path data-r="cloud" d="M40 90a24 24 0 0 1 40-18a30 30 0 0 1 52 8a20 20 0 0 1 2 38H48a20 20 0 0 1-8-28z"/>
<path data-r="ball" d="M55 205Q200 70 345 205Q200 340 55 205Z"/>
<path data-r="band1" d="M104 160Q94 205 104 250L124 262Q112 205 124 148Z"/><path data-r="band2" d="M296 160Q306 205 296 250L276 262Q288 205 276 148Z"/>
<path data-r="laces" d="M150 198h100v14H150z M166 186h9v38h-9z M186 186h9v38h-9z M206 186h9v38h-9z M226 186h9v38h-9z"/>
<path class="ln" d="M0 330H400M0 370H400"/>`},
{id:'helmet',t:'Helmet',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/>
<path data-r="shell" d="M78 255Q66 112 200 96Q318 90 336 196L336 232L262 238L254 286L120 296Q84 290 78 255Z"/>
<path data-r="stripe" d="M120 122Q200 82 286 112L276 128Q200 102 130 138Z"/>
<path data-r="decal" d="${STAR(165,195,36,15)}"/><circle data-r="ear" cx="232" cy="214" r="17"/>
<path data-r="jaw" d="M254 238L304 238L304 268L254 282Z"/><path data-r="strap" d="M254 286L306 266L311 279L260 299Z"/>
<rect data-r="bar1" x="300" y="182" width="78" height="13" rx="6"/><rect data-r="bar2" x="300" y="219" width="78" height="13" rx="6"/><rect data-r="bar3" x="364" y="170" width="14" height="86" rx="7"/>`},
{id:'stadium',t:'Stadium',svg:`<rect data-r="sky" x="0" y="0" width="400" height="120"/><rect data-r="upper" x="0" y="110" width="400" height="80"/><rect data-r="lower" x="0" y="190" width="400" height="72"/>
<rect data-r="side" x="0" y="262" width="400" height="138"/><path data-r="field" d="M30 400L112 262L288 262L370 400Z"/><path data-r="ez" d="M112 262L288 262L295 280L105 280Z"/>
<ellipse data-r="mid" cx="200" cy="335" rx="44" ry="17"/><rect data-r="board" x="155" y="34" width="90" height="56" rx="6"/><rect data-r="screen" x="166" y="44" width="68" height="36" rx="3"/>
<rect data-r="pole1" x="22" y="34" width="10" height="80"/><rect data-r="lamp1" x="6" y="16" width="42" height="24" rx="4"/><rect data-r="pole2" x="368" y="34" width="10" height="80"/><rect data-r="lamp2" x="352" y="16" width="42" height="24" rx="4"/>
<path data-r="flag1" d="M90 70v-38l30 10-30 10"/><path data-r="flag2" d="M310 70v-38l30 10-30 10"/>
<path class="ln" d="M0 150H400M0 228H400M152 262L132 400M248 262L268 400M128 300H272M118 345H282"/>`},
{id:'qb',t:'Quarterback',svg:`<rect data-r="bg" x="0" y="0" width="400" height="330"/><rect data-r="ground" x="0" y="330" width="400" height="70"/>
<path data-r="pants" d="M166 250L234 250L248 332L224 336L200 282L184 336L158 332Z"/>
<path data-r="shoe1" d="M150 330h38v16h-42z"/><path data-r="shoe2" d="M220 332h38l4 16h-42z"/>
<path data-r="jersey" d="M162 158L238 158L244 256L156 256Z"/><path data-r="num" d="M184 182h34v9l-16 42h-11l15-41h-22z"/>
<path data-r="arm" d="M228 160L262 90L278 98L246 172Z"/><ellipse data-r="ball" cx="276" cy="82" rx="20" ry="12" transform="rotate(-30 276 82)"/>
<path data-r="arm2" d="M166 166L118 192L125 205L172 186Z"/><circle data-r="glove" cx="116" cy="199" r="10"/>
<circle data-r="helmet" cx="200" cy="122" r="36"/><rect data-r="mask" x="222" y="122" width="28" height="9" rx="4"/><path data-r="hstripe" d="M196 86h9v40h-9z"/>`},
{id:'kicker',t:'Kicker',svg:`<rect data-r="sky" x="0" y="0" width="400" height="300"/><rect data-r="grass" x="0" y="300" width="400" height="100"/>
<path data-r="post" d="M300 300V190h8v110z M262 190h84v8h-84z M262 80h8v118h-8z M338 80h8v118h-8z"/>
<path data-r="leg2" d="M118 250L140 250L136 318L114 318Z"/><path data-r="shoe2" d="M104 314h36v14h-40z"/>
<path data-r="pants" d="M112 210L168 210L170 254L112 254Z"/><path data-r="leg" d="M150 230L226 206L232 222L160 252Z"/><path data-r="shoe" d="M222 198l26-4 4 18-26 8z"/>
<path data-r="jersey" d="M108 140L170 140L172 214L108 214Z"/><path data-r="arm" d="M108 148L70 186L80 196L112 166Z"/><path data-r="arm2" d="M170 148L206 176L198 186L166 164Z"/>
<circle data-r="helmet" cx="140" cy="112" r="30"/><rect data-r="mask" x="158" y="110" width="22" height="8" rx="4"/>
<ellipse data-r="ball" cx="270" cy="170" rx="18" ry="11" transform="rotate(-40 270 170)"/><path data-r="tee" d="M244 300l8-16h6l8 16z"/>
<path class="ln" d="M232 196l18-10M236 206l20-4M236 216l20 2"/>`},
{id:'trophy',t:'Trophy',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/><rect data-r="base" x="120" y="318" width="160" height="48" rx="6"/><rect data-r="plaque" x="150" y="330" width="100" height="24" rx="3"/>
<path data-r="stand" d="M158 318L242 318L226 268L174 268Z"/><rect data-r="stem" x="188" y="196" width="24" height="72"/>
<path data-r="ball" d="M200 60Q262 92 252 160Q232 210 200 214Q168 210 148 160Q138 92 200 60Z"/><path data-r="laces" d="M194 96h12v82h-12z M180 112h40v8h-40z M180 132h40v8h-40z M180 152h40v8h-40z"/>
<path data-r="s1" d="${STAR(70,90,30,12)}"/><path data-r="s2" d="${STAR(330,120,24,10)}"/><path data-r="s3" d="${STAR(80,250,20,8)}"/><path data-r="s4" d="${STAR(322,262,28,11)}"/>`},
{id:'crowd',t:'Cheering Crowd',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/>
${[0,1,2].map(row=>[0,1,2,3].map(c=>{const x=58+c*95+(row%2?22:0),y=120+row*100;return`<rect data-r="b${row}${c}" x="${x-32}" y="${y+18}" width="64" height="70" rx="22"/><circle data-r="h${row}${c}" cx="${x}" cy="${y}" r="24"/>`}).join('')).join('')}
<rect data-r="sign" x="120" y="24" width="160" height="66" rx="8"/><path data-r="go" d="M150 40h36v10h-26v20h16v-8h-8v-8h18v26h-36z M206 40h36v36h-36z M216 50v16h16V50z"/>
<rect data-r="stick" x="194" y="90" width="12" height="30"/><path data-r="finger" d="M330 30h18v40h10v40h-46v-40h18z"/>`},
{id:'ref',t:'Referee',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/><rect data-r="ground" x="0" y="350" width="400" height="50"/>
<path data-r="pants" d="M160 270h80l6 82h-30l-16-56-16 56h-30z"/><path data-r="shoes" d="M140 348h40v14h-44z M220 348h40l4 14h-44z"/>
<path data-r="shirt" d="M150 150h100l6 122H144z"/><path data-r="st1" d="M168 150h14v122h-14z"/><path data-r="st2" d="M196 150h14v122h-14z"/><path data-r="st3" d="M224 150h14v122h-14z"/>
<path data-r="arm1" d="M150 156L112 60L128 54L166 148Z"/><path data-r="arm2" d="M250 156L288 60L272 54L234 148Z"/><circle data-r="hand1" cx="116" cy="52" r="12"/><circle data-r="hand2" cx="284" cy="52" r="12"/>
<circle data-r="face" cx="200" cy="118" r="30"/><path data-r="cap" d="M170 110Q172 80 200 80Q228 80 230 110Z"/><path data-r="brim" d="M224 104h28v8h-28z"/>
<circle data-r="whistle" cx="200" cy="164" r="8"/><path data-r="flag" d="M236 270l30 6-6 30-30-6z"/>`},
{id:'fg',t:'Field Goal',svg:`<rect data-r="sky" x="0" y="0" width="400" height="300"/><rect data-r="grass" x="0" y="300" width="400" height="100"/>
<path data-r="cloud1" d="M40 80a22 22 0 0 1 36-16a28 28 0 0 1 48 6a18 18 0 0 1 2 34H48a18 18 0 0 1-8-24z"/><path data-r="cloud2" d="M260 60a18 18 0 0 1 30-14a24 24 0 0 1 42 6a16 16 0 0 1 2 30H268a16 16 0 0 1-8-22z"/>
<rect data-r="pole" x="192" y="190" width="16" height="112"/><rect data-r="bar" x="110" y="178" width="180" height="14" rx="4"/><rect data-r="up1" x="110" y="40" width="14" height="150" rx="4"/><rect data-r="up2" x="276" y="40" width="14" height="150" rx="4"/>
<rect data-r="pad" x="186" y="250" width="28" height="52" rx="6"/><ellipse data-r="ball" cx="200" cy="110" rx="22" ry="14" transform="rotate(-20 200 110)"/>
<path data-r="flag1" d="M124 40l24 8-24 8z"/><path data-r="flag2" d="M290 40l24 8-24 8z"/>
<path class="ln" d="M0 340H400M60 300L20 400M340 300L380 400"/>`},
{id:'bear',t:'Mascot Bear',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/><circle data-r="ear1" cx="110" cy="110" r="46"/><circle data-r="ear2" cx="290" cy="110" r="46"/><circle data-r="in1" cx="110" cy="110" r="22"/><circle data-r="in2" cx="290" cy="110" r="22"/>
<circle data-r="head" cx="200" cy="210" r="130"/><path data-r="band" d="M78 160Q200 110 322 160L328 190Q200 140 72 190Z"/>
<ellipse data-r="muzzle" cx="200" cy="262" rx="70" ry="52"/><ellipse data-r="nose" cx="200" cy="240" rx="26" ry="18"/>
<circle data-r="eye1" cx="152" cy="208" r="14"/><circle data-r="eye2" cx="248" cy="208" r="14"/><path data-r="tongue" d="M184 286q16 26 32 0z"/>
<path class="ln" d="M200 258v22M170 282q30 22 60 0"/>`},
{id:'jersey',t:'Jersey',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/>
<path data-r="body" d="M130 60L170 48Q200 74 230 48L270 60L300 130L300 360L100 360L100 130Z"/><path data-r="sl1" d="M130 60L100 130L52 160L36 112Z"/><path data-r="sl2" d="M270 60L300 130L348 160L364 112Z"/>
<path data-r="band1" d="M44 124L94 142L88 156L40 138Z"/><path data-r="band2" d="M356 124L306 142L312 156L360 138Z"/><path data-r="collar" d="M170 48Q200 74 230 48L222 44Q200 62 178 44Z"/>
<path data-r="n1" d="M146 150h30v96h-22v-80h-8z"/><path data-r="n2" d="M196 150h58v16l-26 80h-21l26-78h-37z"/><rect data-r="name" x="140" y="96" width="120" height="30" rx="4"/>
<path data-r="hem" d="M100 340h200v20H100z"/>`},
{id:'board',t:'Scoreboard',svg:`<rect data-r="sky" x="0" y="0" width="400" height="400"/><rect data-r="leg1" x="90" y="300" width="22" height="100"/><rect data-r="leg2" x="288" y="300" width="22" height="100"/>
<rect data-r="frame" x="30" y="70" width="340" height="240" rx="12"/><rect data-r="panel" x="48" y="88" width="304" height="204" rx="6"/>
<rect data-r="home" x="62" y="104" width="120" height="34" rx="4"/><rect data-r="away" x="218" y="104" width="120" height="34" rx="4"/><rect data-r="hs" x="78" y="150" width="88" height="70" rx="6"/><rect data-r="as" x="234" y="150" width="88" height="70" rx="6"/>
<rect data-r="clock" x="150" y="234" width="100" height="44" rx="6"/><rect data-r="q" x="70" y="240" width="60" height="32" rx="4"/><rect data-r="down" x="270" y="240" width="60" height="32" rx="4"/>
${[0,1,2,3,4,5].map(i=>`<circle data-r="lt${i}" cx="${80+i*48}" cy="50" r="14"/>`).join('')}<rect data-r="top" x="60" y="62" width="280" height="10"/>
<path class="ln" d="M100 166v38M130 166h18v38h-18zM250 166h18v18h-18v20h18M290 166h18v38M188 248v16M212 248v16"/>`},
{id:'pylon',t:'End Zone Pylon',svg:`<rect data-r="sky" x="0" y="0" width="400" height="150"/><rect data-r="stands" x="0" y="120" width="400" height="60"/><rect data-r="field" x="0" y="180" width="400" height="220"/>
<path data-r="ez" d="M0 180h170L120 400H0z"/><path data-r="line" d="M170 180h14L136 400h-16z"/>
<path data-r="pyl1" d="M236 150L296 150L296 330L236 330Z"/><path data-r="pyl2" d="M296 150L326 134L326 312L296 330Z"/><path data-r="pyltop" d="M236 150L266 134L326 134L296 150Z"/>
<path data-r="tape" d="M236 190h60v20h-60z"/><ellipse data-r="ball" cx="96" cy="300" rx="34" ry="20" transform="rotate(-15 96 300)"/>
<path class="ln" d="M0 260H400M0 340H400"/>`},
{id:'cleat',t:'Cleat',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/><rect data-r="grass" x="0" y="300" width="400" height="100"/>
<path data-r="upper" d="M60 250Q60 150 120 140L200 128Q236 150 270 190L340 214Q368 224 364 256L62 262Z"/><path data-r="tongue" d="M150 140L200 96L222 104L200 130Z"/>
<path data-r="sole" d="M52 256h316q8 0 6 16l-4 12H58q-10-12-6-28z"/><path data-r="spikes" d="M84 284l10 20 10-20z M150 284l10 20 10-20z M220 284l10 20 10-20z M300 284l10 20 10-20z"/>
<path data-r="stripe" d="M130 236L196 160L214 168L156 240Z"/><path data-r="laces" d="M170 146l50 30-6 10-50-30z M186 134l46 32-6 10-46-32z"/><path data-r="heel" d="M60 200q2-40 30-56l10 40-36 16z"/>`},
{id:'fan',t:'Foam Finger and Pennant',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/>
<path data-r="finger" d="M70 300V160q0-14 14-14h20V60q0-20 20-20t20 20v86h30q14 0 14 14v140z"/><rect data-r="cuff" x="62" y="300" width="124" height="60" rx="10"/><path data-r="num" d="M104 196h40v12l-18 52h-14l16-48h-24z"/>
<rect data-r="stick" x="214" y="60" width="12" height="300" rx="4"/><path data-r="pennant" d="M226 70L390 130L226 190Z"/><path data-r="pstar" d="${STAR(270,130,22,9)}"/><path data-r="pband" d="M226 70h20v120h-20z"/>`},
{id:'cooler',t:'Water Cooler',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/><rect data-r="table" x="40" y="300" width="320" height="24" rx="4"/><rect data-r="tleg1" x="60" y="324" width="16" height="70"/><rect data-r="tleg2" x="324" y="324" width="16" height="70"/>
<rect data-r="body" x="110" y="120" width="160" height="180" rx="16"/><rect data-r="lid" x="100" y="92" width="180" height="36" rx="10"/><rect data-r="knob" x="168" y="70" width="44" height="22" rx="8"/>
<rect data-r="band" x="110" y="190" width="160" height="34"/><path data-r="spout" d="M150 268h28v20h-28z"/><path data-r="handle" d="M110 160h-24v60h24v-12H98v-36h12z"/>
<path data-r="cup1" d="M296 230h44l-6 70h-32z"/><path data-r="cup2" d="M300 200h36l-4 30h-28z"/><path data-r="drop" d="M164 296q8 12 0 20q-8-8 0-20z"/>`},
{id:'bus',t:'Team Bus',svg:`<rect data-r="sky" x="0" y="0" width="400" height="300"/><rect data-r="road" x="0" y="300" width="400" height="100"/><circle data-r="sun" cx="60" cy="60" r="32"/>
<rect data-r="bus" x="30" y="130" width="340" height="150" rx="20"/><rect data-r="stripe" x="30" y="226" width="340" height="18"/>
${[0,1,2,3,4].map(i=>`<rect data-r="w${i}" x="${52+i*54}" y="150" width="44" height="50" rx="6"/>`).join('')}<rect data-r="door" x="326" y="150" width="34" height="100" rx="4"/>
<circle data-r="tire1" cx="100" cy="282" r="30"/><circle data-r="tire2" cx="300" cy="282" r="30"/><circle data-r="hub1" cx="100" cy="282" r="12"/><circle data-r="hub2" cx="300" cy="282" r="12"/>
<rect data-r="light" x="356" y="250" width="14" height="16" rx="3"/><path class="ln" d="M0 350h60M100 350h60M200 350h60M300 350h60"/>`},
{id:'popcorn',t:'Popcorn',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/>
${[0,1,2,3,4,5,6,7,8].map(i=>`<circle data-r="p${i}" cx="${110+(i%5)*45+(i>4?22:0)}" cy="${i>4?82:118}" r="${i>4?28:30}"/>`).join('')}
<path data-r="s0" d="M100 140h40l-4 230h-30z"/><path data-r="s1" d="M140 140h40l-4 230h-32z"/><path data-r="s2" d="M180 140h40v230h-36z"/><path data-r="s3" d="M220 140h40l-4 230h-36z"/><path data-r="s4" d="M260 140h40l-6 230h-38z"/>
<rect data-r="label" x="130" y="210" width="140" height="70" rx="8"/><path data-r="lball" d="M168 245q32-28 64 0q-32 28-64 0z"/>`},
{id:'coach',t:'Coach with Headset',svg:`<rect data-r="bg" x="0" y="0" width="400" height="400"/><rect data-r="ground" x="0" y="350" width="400" height="50"/>
<path data-r="pants" d="M150 266h100l4 86h-36l-18-60-18 60h-36z"/><path data-r="shirt" d="M138 158h124l8 112H130z"/><path data-r="logo" d="${STAR(166,196,16,7)}"/>
<path data-r="arm" d="M262 168l40 70-14 8-36-60z"/><rect data-r="board" x="276" y="222" width="70" height="92" rx="6"/><rect data-r="paper" x="284" y="234" width="54" height="72" rx="2"/>
<path data-r="arm2" d="M138 168l-30 80 14 6 26-66z"/><circle data-r="face" cx="200" cy="114" r="36"/><path data-r="cap" d="M162 106Q164 70 200 70Q236 70 238 106Z"/><path data-r="brim" d="M228 98h36v10h-36z"/>
<path data-r="phones" d="M158 104h10v34h-10z M232 104h10v34h-10z M160 72h80v8h-80z"/><path data-r="mic" d="M236 136l-30 10 2 6 30-10z"/>
<path class="ln" d="M292 250l12 10 16-20M292 280h30M292 292h22"/>`}];
const START=6,PER=2;

/* ---------- palette ---------- */
const FULL=['#e53935','#ff7043','#ff9800','#ffc107','#ffeb3b','#cddc39','#8bc34a','#4caf50','#009688','#00bcd4','#03a9f4','#2196f3','#3f51b5','#673ab7','#9c27b0','#e91e63','#f8bbd0','#a1887f','#795548','#5d4037','#ffe0b2','#d7ccc8','#9e9e9e','#607d8b','#263238','#000000','#ffffff','#c0c0c0'];
function teamColors(){const t=C.myTeam(),[,,p,s]=TEAMS[t];return[...new Set([p.toLowerCase(),s.toLowerCase(),'#ffffff','#a5acaf'])]}

/* ---------- saved state ---------- */
function db(){const d=H.store('color');d.pages=d.pages||{};d.done=d.done||{};if(!d.color)d.color=teamColors()[0];return d}
const openCount=()=>Math.min(PAGES.length,START+PER*Object.keys(db().done).length);
const partsOf=pg=>(pg.svg.match(/data-r="[^"]+"/g)||[]).length;
function filled(pg){const f=db().pages[pg.id]||{};return Object.keys(f).length}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.cp{max-width:1150px;margin:0 auto}
.cp-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.cp-gal button{position:relative;height:auto;padding:8px;border-radius:18px;display:grid;gap:6px;background:var(--card);text-align:center;font-weight:800;font-size:15px}
.cp-gal svg{width:100%;height:auto;border-radius:12px;background:#fff}
.cp-gal button:disabled{opacity:.55}
.cp-gal .lock{position:absolute;inset:8px 8px auto 8px;aspect-ratio:1;display:grid;place-items:center;border-radius:12px;background:#0b0f16d0;font-size:15px;font-weight:700;color:#fff;padding:10px}
.cp-gal .chk{position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:50%;background:var(--good);color:#06240f;display:grid;place-items:center;font-weight:900}
.cp-gal small{color:var(--mut);font-weight:600}
.cp-main{display:grid;gap:14px}
@media(min-width:900px){.cp-main{grid-template-columns:auto 1fr;align-items:start}.cp-main .cp-art{width:var(--aw)}}
.cp-art{width:min(100%,var(--aw));margin:0 auto;background:#fff;border-radius:18px;padding:8px;box-shadow:0 10px 30px #0006}
.cp-art svg{display:block;width:100%;height:auto;touch-action:manipulation;cursor:pointer}
.cp-art [data-r],.cp-gal [data-r]{fill:#fff;stroke:#16191f;stroke-width:4;stroke-linejoin:round;stroke-linecap:round}
.cp-art .ln,.cp-gal .ln{fill:none;stroke:#16191f;stroke-width:3;pointer-events:none}
.cp-side{display:grid;gap:12px}
.cp-pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:8px}
.cp-pal button{min-height:0;height:auto;aspect-ratio:1;padding:0;border-radius:50%;border:3px solid #ffffff30}
.cp-pal button[aria-pressed=true]{outline:4px solid var(--acc);outline-offset:3px;border-color:#fff}
.cp-h{font-size:16px;font-weight:800;margin:4px 0 0;color:var(--mut)}
.cp-tools{display:flex;gap:8px;flex-wrap:wrap}
.cp-tools button{min-height:52px;font-weight:800;font-size:16px;padding:0 18px}
.cp-now{display:flex;align-items:center;gap:10px;font-weight:700}
.cp-now i{width:40px;height:40px;border-radius:50%;border:3px solid #fff;display:block}
@media(max-width:560px){.cp-pal{grid-template-columns:repeat(7,1fr);gap:6px}.cp-gal{grid-template-columns:repeat(2,1fr)}}`;
document.head.appendChild(css);
const ICON='<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.6-1 1-2-.7-1.2.2-2.6 1.5-2.6H17a4 4 0 0 0 4-4c0-5-4-9.4-9-9.4z"/><circle cx="7.5" cy="11" r="1.3"/><circle cx="10" cy="7" r="1.3"/><circle cx="15" cy="7" r="1.3"/>';

/* ---------- the screens ---------- */
let el=null,cur=null,undo=[];
const svgFor=(pg,fills)=>`<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">${pg.svg}</svg>`;
function paint(root,pg){const f=db().pages[pg.id]||{};root.querySelectorAll('[data-r]').forEach(x=>{const c=f[x.dataset.r];x.style.fill=c||''})}
function gallery(){cur=null;const d=db(),open=openCount(),done=Object.keys(d.done).length;
 el.innerHTML=C.top('Coloring',`<span class="cl-pill">${done} finished</span>`)+`<div class="cp">
 <div class="cl-prog">${open<PAGES.length?`Finish a picture (color every part) to unlock ${PER} more. ${open} of ${PAGES.length} pictures open.`:`All ${PAGES.length} pictures are open!`}<div class="bar"><i style="width:${open/PAGES.length*100}%"></i></div></div>
 <div class="cp-gal">${PAGES.map((pg,i)=>{const lock=i>=open,n=filled(pg),tot=partsOf(pg);return`<button data-pg="${pg.id}"${lock?' disabled':''}>${svgFor(pg)}${lock?`<span class="lock">🔒 Finish ${Math.ceil((i+1-START)/PER)-done} more</span>`:''}${d.done[pg.id]?'<span class="chk">✓</span>':''}<span>${esc(pg.t)}</span><small>${lock?'Locked':`${n} of ${tot} parts`}</small></button>`}).join('')}</div></div>`;
 el.querySelectorAll('.cp-gal button').forEach(b=>{const pg=PAGES.find(p=>p.id==b.dataset.pg);paint(b,pg)})}
function openPage(id){const pg=PAGES.find(p=>p.id==id);if(!pg)return;cur=pg;undo=[];const d=db();d.last=id;H.save();render()}
function artWidth(){const wide=innerWidth>=900,top=150,nav=innerWidth<=760?90:20;return Math.max(280,Math.min(wide?innerHeight-top-nav:900,wide?(Math.min(el.clientWidth,1150)-340):9999))}
function render(){const d=db(),pg=cur,tc=teamColors(),n=filled(pg),tot=partsOf(pg);
 el.innerHTML=C.top(pg.t,`<span class="cl-pill" id="cpN">${n} of ${tot} parts</span>`)+`<div class="cp"><div class="cp-main">
 <div class="cp-art" style="--aw:${artWidth()}px">${svgFor(pg)}</div>
 <div class="cp-side"><div class="cp-tools"><button data-a="gal">All Pictures</button><button data-a="undo"${undo.length?'':' disabled'}>Undo</button><button data-a="clear">Clear All</button></div>
 <div class="cp-now"><i style="background:${d.color}"></i>Tap a color, then tap the picture.</div>
 <p class="cp-h">${esc(TEAMS[C.myTeam()][1])} colors</p><div class="cp-pal">${tc.map(c=>sw(c)).join('')}</div>
 <p class="cp-h">All colors</p><div class="cp-pal">${FULL.filter(c=>!tc.includes(c)).map(c=>sw(c)).join('')}</div></div></div></div>`;
 paint(el.querySelector('.cp-art'),pg);
 el.querySelector('.cp-art svg').addEventListener('click',onArt)}
const sw=c=>`<button data-c="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${db().color==c}"></button>`;
function onArt(e){const t=e.target.closest('[data-r]');if(!t||!cur)return;const d=db(),f=d.pages[cur.id]=d.pages[cur.id]||{},r=t.dataset.r;
 if(f[r]==d.color)return;undo.push([r,f[r]]);f[r]=d.color;t.style.fill=d.color;H.save();C.sfx('tap');update()}
function update(){const n=filled(cur),tot=partsOf(cur),p=el.querySelector('#cpN');if(p)p.textContent=`${n} of ${tot} parts`;
 const u=el.querySelector('[data-a="undo"]');if(u)u.disabled=!undo.length;
 const d=db();if(n>=tot&&!d.done[cur.id]){const before=openCount();d.done[cur.id]=1;C.bump('colorDone');H.save();try{H.addXP(20,'Coloring: '+cur.t)}catch(e){}
  const after=openCount();try{const t=C.myTeam();H.confetti(TEAMS[t][2],TEAMS[t][3])}catch(e){}
  if(after>before){const nw=PAGES.slice(before,after).map(p=>p.t);setTimeout(()=>C.levelUp({eyebrow:'Picture Finished!',title:'New Pages',lines:[`You finished ${cur.t}!`,`Now you can color: ${nw.join(' and ')}.`],button:'Keep Coloring'}),500)}
  else C.sfx('win')}}
function onClick(e){const b=e.target.closest('button');if(!b||!el||!el.contains(b))return;
 if(b.dataset.pg){openPage(b.dataset.pg);return}
 if(b.dataset.c){const d=db();d.color=b.dataset.c;H.save();el.querySelectorAll('.cp-pal button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c==d.color));const i=el.querySelector('.cp-now i');if(i)i.style.background=d.color;return}
 const a=b.dataset.a;
 if(a=='gal')gallery();
 else if(a=='undo'&&undo.length){const d=db(),f=d.pages[cur.id]||{},[r,prev]=undo.pop();
  if(r=='*'){d.pages[cur.id]=prev}else if(prev==null)delete f[r];else f[r]=prev;H.save();paint(el.querySelector('.cp-art'),cur);update()}
 else if(a=='clear')H.sheet(`<h2 style="font-size:26px">Clear the whole picture?</h2><p style="font-size:18px">Every color on ${esc(cur.t)} will be erased. You can press Undo to bring it back.</p>
  <div style="display:flex;gap:10px;margin-top:16px"><button class="acc" data-cl="yes" style="min-height:56px;flex:1;font-size:18px">Yes, Clear It</button><button data-cl="no" style="min-height:56px;flex:1;font-size:18px">No, Keep It</button></div>`,
  s=>{s.querySelector('[data-cl="no"]').onclick=()=>H.closeSheet();s.querySelector('[data-cl="yes"]').onclick=()=>{const d=db();undo.push(['*',Object.assign({},d.pages[cur.id]||{})]);d.pages[cur.id]={};H.save();H.closeSheet();paint(el.querySelector('.cp-art'),cur);update()}})}
let rsT=0;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{const a=el&&cur&&el.querySelector('.cp-art');if(a)a.style.setProperty('--aw',artWidth()+'px')},150)});

C.add({id:'color',title:'Coloring',tag:'Color helmets, stadiums, trophies and more.',c1:'#b0307a',c2:'#ff6b9a',icon:ICON,
 progress:()=>{const d=db();return`${Object.keys(d.done).length} finished · ${openCount()} of ${PAGES.length} open`},
 open(root){el=root;el.addEventListener('click',onClick);gallery()},
 leave(){if(el)el.removeEventListener('click',onClick);el=null;cur=null}});

window.__color={PAGES,db,openPage,gallery,openCount,partsOf,filled,get cur(){return cur}};
})();
