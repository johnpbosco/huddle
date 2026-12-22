/* backup.js: Save to file / Restore, on the Team screen.
   Everything Huddle knows lives in this iPad's browser storage (HUD.state()), so deleting the
   app or getting a new iPad would lose his cards, games, scorebooks and progress. This writes
   it all to one file he can keep in Files or AirDrop, and reads it back. */
(()=>{
const KEY='huddle.v3';
const css=document.createElement('style');
css.textContent=`.bk-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.bk-row button{flex:1;min-width:160px}
.bk-note{font-size:14px;color:var(--mut);margin:8px 0 0}`;
document.head.appendChild(css);

function stamp(){const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`}
function summary(s){const g=(s.games||[]).length,c=s.x&&s.x.cards&&s.x.cards.c?Object.keys(s.x.cards.c).length:0;
 return `${s.xp||0} XP · ${g} game${g==1?'':'s'} · ${c} card${c==1?'':'s'}`}

async function save(){
 HUD.save();
 const s=HUD.state(),blob=new Blob([JSON.stringify({app:'huddle',v:3,saved:new Date().toISOString(),state:s})],{type:'application/json'});
 const name=`Huddle backup ${stamp()}.json`,file=new File([blob],name,{type:'application/json'});
 /* On an iPad the share sheet is the natural way to put a file in Files or AirDrop it */
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Huddle backup'});HUD.markBackup&&HUD.markBackup();HUD.toast('<b>Backup saved</b>');return}catch(e){if(e&&e.name=='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);HUD.markBackup&&HUD.markBackup();HUD.toast('<b>Backup saved</b>')}

function restore(file){
 const r=new FileReader();
 r.onload=()=>{let d;try{d=JSON.parse(r.result)}catch(e){return HUD.toast('That file is not a Huddle backup.')}
  if(!d||d.app!='huddle'||!d.state||typeof d.state!='object')return HUD.toast('That file is not a Huddle backup.');
  const when=d.saved?new Date(d.saved).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'an older day';
  HUD.sheet(`<h2 style="font-size:24px">Restore this backup?</h2>
   <p>Saved ${when}: <b>${summary(d.state)}</b></p>
   <p class="mut">Right now: ${summary(HUD.state())}. Restoring replaces what is on this iPad.</p>
   <div class="bk-row"><button class="acc" id="bkGo">Restore it</button><button id="bkNo">Cancel</button></div>`,el=>{
    el.querySelector('#bkNo').onclick=HUD.closeSheet;
    el.querySelector('#bkGo').onclick=()=>{try{localStorage.setItem(KEY,JSON.stringify(d.state))}catch(e){return HUD.toast('Could not restore: storage is full.')}
     HUD.closeSheet();location.reload()}})};
 r.readAsText(file)}

function mount(){
 const team=document.getElementById('v-team');if(!team||document.getElementById('bkCard'))return;
 const c=document.createElement('div');c.className='card sec';c.id='bkCard';
 c.innerHTML=`<h3 style="font-size:20px">Save my stuff</h3>
  <p class="bk-note">Your cards, games, scorebooks and XP live on this iPad. Save a backup file so you never lose them.</p>
  <div class="bk-row"><button class="acc" id="bkSave">Save to file</button><button id="bkLoad">Restore from file</button></div>
  <p class="bk-note" id="bkSum"></p><input type="file" id="bkFile" accept=".json,application/json" hidden>`;
 team.appendChild(c);
 c.querySelector('#bkSave').onclick=save;
 c.querySelector('#bkLoad').onclick=()=>c.querySelector('#bkFile').click();
 c.querySelector('#bkFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)restore(f)};
 const upd=()=>{c.querySelector('#bkSum').textContent='On this iPad: '+summary(HUD.state())};upd();
 HUD.on('view',v=>{if(v=='team'||v=='settings')upd()})}
mount();
})();
