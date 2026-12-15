/* welcome.js: the first time Huddle opens on a device, ask the new coach three things: his name,
   his team, and his sound settings. Every device keeps its own save, so a new iPad starts here.
   It shows again with ?welcome in the address, or from "Set up again" in Settings. Nothing is erased. */
(()=>{
if(!window.HUD)return;
const H=window.HUD;
const css=document.createElement('style');
css.textContent=`.wl h2{font-size:30px;margin:0 0 6px}.wl .lead{display:block;width:auto;font-size:18px;margin:0 0 16px;color:var(--mut)}
.wl .dots{display:flex;gap:8px;justify-content:center;margin:0 0 14px}.wl .dots i{width:12px;height:12px;border-radius:50%;background:var(--line)}.wl .dots i.on{background:var(--acc)}
.wl input[type=text]{width:100%;font-size:24px;padding:14px 16px;border-radius:14px;box-sizing:border-box}
.wl .tg{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:52vh;overflow:auto;padding:2px}
.wl .tg button{display:grid;justify-items:center;gap:4px;padding:8px 4px;border-radius:14px;font-size:13px;font-weight:800;line-height:1.1;min-height:96px;border:3px solid transparent}
.wl .tg button img{width:48px;height:48px;object-fit:contain}.wl .tg button small{font-weight:600;font-size:11px;opacity:.85}
.wl .tg button[aria-pressed=true]{outline:4px solid var(--acc);outline-offset:2px}
.wl .nav{display:flex;gap:10px;justify-content:space-between;margin-top:18px}.wl .nav button{min-height:56px;min-width:120px;font-size:19px;font-weight:800}
.wl .nav .go{background:var(--acc);color:var(--acct);border-color:var(--acc);flex:1}`;
document.head.appendChild(css);

const S=()=>H.state();
const tcol=h=>{const n=parseInt(h.slice(1),16),l=(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255));return l>150?'#101820':'#fff'};
let step=0,pick=null,name='',tts=false,music=true,arc=true;

function body(){
 const dots=`<div class="dots">${[0,1,2].map(i=>`<i class="${i<=step?'on':''}"></i>`).join('')}</div>`;
 if(step==0)return dots+`<h2>Welcome to Huddle!</h2><div class="lead">You are the head coach now. What is your name, Coach?</div>
  <input type="text" id="wlName" maxlength="20" placeholder="Your name" value="${name.replace(/"/g,'&quot;')}" autocomplete="off">
  <div class="nav"><span></span><button class="go" data-w="next">Next</button></div>`;
 if(step==1)return dots+`<h2>Pick your team${name?', Coach '+name.replace(/</g,'&lt;'):''}!</h2><div class="lead">Which NFL team do you coach? You can change it later on the Team screen.</div>
  <div class="tg">${TEAMS.map((t,i)=>`<button data-t="${i}" aria-pressed="${i===pick}" style="background:${t[2]};color:${tcol(t[2])};border-color:${t[3]}"><img alt="" loading="lazy" src="${logoUrl(i,96)}"><small>${t[0]}</small>${t[1]}</button>`).join('')}</div>
  <div class="nav"><button data-w="back">Back</button><button class="go" data-w="next"${pick==null?' disabled':''}>Next</button></div>`;
 const row=(k,l,sub,on)=>`<div class="st-row"><div><b>${l}</b><small>${sub}</small></div><button data-s="${k}" aria-pressed="${on}">${on?'On':'Off'}</button></div>`;
 return dots+`<h2>Sounds</h2><div class="lead">Turn these on or off. You can change them any time in Settings.</div>`+
  ('speechSynthesis' in window?row('tts','Announcer voice','A voice calls out the big plays.',tts):'')+
  row('music','Theme music','Prime Time plays while you coach.',music)+
  row('arc','Arcade sounds','Hits, whistles and crowds in the Arcade.',arc)+
  `<div class="nav"><button data-w="back">Back</button><button class="go" data-w="done">Let's play!</button></div>`}

function draw(){H.sheet(`<div class="wl">${body()}</div>`,el=>{
 const n=el.querySelector('#wlName');if(n){n.oninput=()=>{name=n.value.trim()};n.onkeydown=e=>{if(e.key=='Enter'){step=1;draw()}};setTimeout(()=>{try{n.focus()}catch(e){}},50)}
 el.querySelector('.wl').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.t!=null){pick=+b.dataset.t;el.querySelectorAll('[data-t]').forEach(x=>x.setAttribute('aria-pressed',x===b));const g=el.querySelector('[data-w=next]');if(g)g.disabled=false;return}
  if(b.dataset.s){if(b.dataset.s=='tts')tts=!tts;if(b.dataset.s=='music')music=!music;if(b.dataset.s=='arc')arc=!arc;draw();return}
  if(b.dataset.w=='back'){step=Math.max(0,step-1);draw()}
  else if(b.dataset.w=='next'){step++;draw()}
  else if(b.dataset.w=='done')finish()}})}

function finish(){const s=S();
 s.coach=name;if(pick!=null)s.team=pick;s.tts=tts;s.welcomed=1;
 H.store('music').on=music;H.store('arcade').mute=!arc;
 H.save();
 /* reload so the whole app repaints in the new team's colors */
 const u=new URL(location.href);u.searchParams.delete('welcome');location.replace(u.href)}

function open(){const s=S();step=0;name=s.coach||'';pick=s.welcomed?s.team:null;tts=!!s.tts;music=H.store('music').on!==false;arc=!H.store('arcade').mute;draw()}

/* "Set up again" in Settings */
const st=document.getElementById('v-settings');
if(st){const c=document.createElement('div');c.className='card sec';
 c.innerHTML=`<h3>New coach setup</h3><div class="st-row"><div><b>Set up again</b><small>Pick your name, team and sounds again. Nothing gets erased.</small></div><button data-wl>Start</button></div>`;
 c.querySelector('[data-wl]').onclick=open;st.appendChild(c)}

const s=S(),force=new URLSearchParams(location.search).has('welcome');
if(force||(!s.welcomed&&!s.coach&&!(s.xp>0)))setTimeout(open,400);
window.__welcome={open};
})();
