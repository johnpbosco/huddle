/* update.js: new versions arrive by themselves, and Settings shows which version is running.
   A deploy bumps CACHE in sw.js, so the iPad installs a new service worker. When it takes over,
   reload on the Home screen (never in the middle of a game or a drawing) so the new files run.
   A Home Screen app usually resumes instead of reloading, so check again on every resume and
   every half hour. Saved data lives in localStorage and is untouched by an update. */
(()=>{
let cur='home',fresh=false;
HUD.on('view',v=>{cur=v;apply()});
function apply(){
 if(!fresh||cur!=='home'||!document.getElementById('sheet').hidden)return;
 fresh=false;HUD.save();location.reload()}
if('serviceWorker' in navigator){
 const hadCtl=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtl){fresh=true;apply()}});
 const check=()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){check();apply()}});
 setInterval(()=>{if(document.visibilityState==='visible')check()},30*60*1000);
}
/* ask Safari to keep this site's storage (no effect on someone clearing website data by hand) */
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}

/* Settings: version and last backup */
function lastBackup(){const t=HUD.state().backupAt;if(!t)return 'never';const d=Math.floor((Date.now()-t)/864e5);return d<1?'today':d==1?'yesterday':d+' days ago'}
async function version(){try{const k=(await caches.keys()).map(n=>/^huddle-v(\d+)$/.exec(n)).filter(Boolean).map(m=>+m[1]);return k.length?'Version '+Math.max(...k):'Version (not installed yet)'}catch(e){return 'Version unknown'}}
async function paint(){
 const sec=document.getElementById('v-settings');if(!sec)return;
 let c=document.getElementById('verCard');
 if(!c){c=document.createElement('div');c.className='card sec';c.id='verCard';sec.appendChild(c)}
 c.innerHTML=`<h3>About</h3><p class="mut" style="font-size:15px;margin:4px 0 0"><b>${await version()}</b> · Last backup: ${lastBackup()}</p>
  <p class="mut" style="font-size:13px;margin:6px 0 0">Updates install by themselves on the Home screen. They never erase saved data.</p>`}
HUD.on('view',v=>{if(v==='settings')paint()});
HUD.markBackup=()=>{HUD.state().backupAt=Date.now();HUD.save();paint()};
})();
