/* nav.js: the phone tab bar. On a phone the side bar becomes a bottom bar, and eleven
   buttons in 390 px are 35 px each with the words cut off. So a phone shows five and a
   More button that opens every screen as a big grid. The iPad side bar is unchanged.
   Loaded last, after every feature file has added its button. */
(()=>{
const MAIN=['home','play','game','arcade','cards'];
const side=document.querySelector('.side');if(!side)return;
const css=document.createElement('style');
css.textContent=`.side .nv-more{display:none}
@media(max-width:760px){.side button[data-v].nv-extra{display:none}.side .nv-more{display:grid}
 .side button{min-width:0}.side button svg{width:24px;height:24px}}
.nv-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
.nv-grid button{position:relative;display:grid;justify-items:center;gap:6px;padding:16px 6px;font-size:15px;font-weight:700;border-radius:16px;min-height:88px}
.nv-grid button svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nv-grid button[aria-current=true]{border-color:var(--acc);color:var(--acc)}`;
document.head.appendChild(css);

const btns=()=>[...side.querySelectorAll('button[data-v]')];
btns().forEach(b=>{if(!MAIN.includes(b.dataset.v))b.classList.add('nv-extra')});
const more=document.createElement('button');more.className='nv-more';more.type='button';
more.innerHTML='<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>More';
side.appendChild(more);

more.onclick=()=>{
 HUD.sheet(`<h2 style="font-size:24px">Go to</h2><div class="nv-grid">${btns().map(b=>
  `<button type="button" data-go="${b.dataset.v}" aria-current="${b.getAttribute('aria-current')=='true'}">${b.innerHTML}</button>`).join('')}</div>`,
  el=>el.querySelectorAll('[data-go]').forEach(x=>x.onclick=()=>{HUD.closeSheet();HUD.show(x.dataset.go)}))};

/* light More up when the screen on show is one of the hidden ones */
const mark=v=>more.setAttribute('aria-current',!MAIN.includes(v));
HUD.on('view',mark);
const cur=btns().find(b=>b.getAttribute('aria-current')=='true');if(cur)mark(cur.dataset.v);
})();
