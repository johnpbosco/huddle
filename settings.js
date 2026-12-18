/* settings.js: one Settings screen for every sound and voice switch in the app, plus
   Save my stuff. Before this they were spread over Game Center's header, a sheet behind
   the sound board's button, and the Arcade menu, and the dad could not find them.
   The broadcast settings are broadcast.js's own renderer drawn inline, not a copy. */
(()=>{
const css=document.createElement('style');
css.textContent=`.st-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 0;border-top:1px solid var(--line)}
.st-row:first-of-type{border-top:0}.st-row b{display:block;font-size:17px}.st-row small{display:block;color:var(--mut);font-size:14px;margin-top:2px}
.st-row button{min-width:92px;min-height:48px;font-weight:800}
.st-row button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
#v-settings .card{margin-bottom:16px}#v-settings h3{font-size:20px;margin:0 0 4px}`;
document.head.appendChild(css);

const GEAR='<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>';

const sec=HUD.addView({id:'settings',label:'Settings',icon:GEAR,before:'team',html:`
 <div class="vh"><h1>Settings</h1></div>
 <div class="card sec"><h3>Sound</h3><div id="stSw"></div><div id="stMu"></div></div>
 <div class="card sec"><h3>Broadcast</h3><p class="mut" style="font-size:14px;margin:0">The kickoff music, the big-call sounds and the announcer's voice.</p><div id="stBc"></div></div>`,
 onShow:render});
/* Settings sits after Team, at the end of the list */
const btn=document.querySelector('.side button[data-v="settings"]'),team=document.querySelector('.side button[data-v="team"]');
if(btn&&team)team.after(btn);

/* Save my stuff lives here now; backup.js built it on the Team screen */
const bk=document.getElementById('bkCard');if(bk)sec.appendChild(bk);

function sw(id,label,sub,on){return `<div class="st-row"><div><b>${label}</b><small>${sub}</small></div><button data-sw="${id}" aria-pressed="${on}">${on?'On':'Off'}</button></div>`}
function render(){
 const S=HUD.state(),ar=HUD.store('arcade'),hasTTS='speechSynthesis' in window;
 sec.querySelector('#stSw').innerHTML=
  (hasTTS?sw('tts','Announcer voice','Calls the big plays out loud in the Broadcast Booth and in Matchup.',!!S.tts):'')+
  sw('arcade','Arcade sounds','Whistles, hits, crowds and catches in the four Arcade games and the Clubhouse games.',!ar.mute);
 const mu=sec.querySelector('#stMu');if(window.__music&&__music.renderSettings)__music.renderSettings(mu);else mu.innerHTML='';
 const bc=sec.querySelector('#stBc');
 if(window.__broadcast&&__broadcast.renderSettings)__broadcast.renderSettings(bc);
 else bc.innerHTML='<p class="mut">Broadcast sounds are not loaded.</p>'}

sec.addEventListener('click',e=>{const b=e.target.closest('[data-sw]');if(!b)return;
 const S=HUD.state();
 if(b.dataset.sw=='tts'){S.tts=!S.tts;HUD.save();if(S.tts){HUD.audio();(HUD.announcer||HUD.speakRaw)('Announcer is on!')}}
 if(b.dataset.sw=='arcade'){const a=HUD.store('arcade');a.mute=!a.mute;HUD.save()}
 render()});
})();
