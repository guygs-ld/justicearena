/* ============================================================
   BOOSTERS ET MISSIONS
   ============================================================ */
let busy = false, drawn = [], flipped = 0;
const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(){ const res = []; for(let i=0;i<5;i++) res.push(CARDS[Math.floor(Math.random()*NCARDS)]); return res.sort((a,b)=>a.cost-b.cost); }
function zig(n, top){
  const pts = [];
  if(top){ pts.push('0 100%'); for(let i=0;i<=n;i++) pts.push(`${(i/n*100).toFixed(2)}% ${i%2?'0%':'45%'}`); pts.push('100% 100%'); }
  else { pts.push('0 0','100% 0'); for(let i=n;i>=0;i--) pts.push(`${(i/n*100).toFixed(2)}% ${i%2?'100%':'99%'}`); }
  return `polygon(${pts.join(',')})`;
}
$('#pktop').style.clipPath = zig(18,true); $('#pkmain').style.clipPath = zig(18,false);
RENDER.shop = function(){
  if(busy) return;
  $('#openbtn').textContent = `Ouvrir un booster · ${BOOSTER_COST} cr`;
  $('#packhint').textContent = save.lunes < BOOSTER_COST ? 'Pas assez de crédits : cadeau du jour, missions, victoires ou démontage.' : `5 cartes au hasard parmi les ${NCARDS}.`;
};
function sparkBurst(host){
  if(reduceM) return;
  for(let i=0;i<14;i++){ const s = document.createElement('i'); s.className = 'spark'; const a = Math.random()*Math.PI*2, d = 60+Math.random()*90;
    s.style.cssText = `--dx:${(Math.cos(a)*d).toFixed(0)}px;--dy:${(Math.sin(a)*d).toFixed(0)}px`; host.appendChild(s); setTimeout(()=>s.remove(), 950); }
}
function openBooster(){
  if(busy) return;
  if(save.lunes < BOOSTER_COST){ SND.play('deny'); const p = $('#pack'); p.classList.remove('nope'); void p.offsetWidth; p.classList.add('nope'); toast(`Il vous faut ${BOOSTER_COST} crédits.`); return; }
  busy = true; $('#openbtn').disabled = true; addLunes(-BOOSTER_COST);
  drawn = draw(); flipped = 0;
  const flags = drawn.map(c=>{ const isNew = !(save.counts[c.id]>0); save.counts[c.id] = (save.counts[c.id]||0)+1; return isNew; });
  save.opened++; bump('open',1); bump('new', drawn.length); persist();
  $('#pack').classList.add('opening'); SND.play('tear');
  if(flags.some(Boolean)){ const r = $('#rays'); r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); }
  setTimeout(()=>{
    const box = $('#reveal'); box.innerHTML = '';
    drawn.forEach((c,i)=>{ const w = document.createElement('div'); w.innerHTML = cardHTML(c,{facedown:true,isNew:flags[i]});
      const el = w.firstElementChild; el.classList.add('deal'); el.style.setProperty('--i',i); el.tabIndex = 0; el.setAttribute('role','button'); el.setAttribute('aria-label','Carte face cachée, retourner'); box.appendChild(el); });
    box.scrollLeft = 0; $('#packwrap').hidden = true; $('#revealwrap').hidden = false;
    $('#revhint').textContent = 'Touchez chaque carte pour la retourner.';
    $('#flipall').hidden = false; $('#flipall').disabled = false; $('#again').hidden = true; $('#summary').textContent = '';
    drawn._flags = flags;
  }, reduceM?150:1300);
}
$('#pack').onclick = openBooster; $('#openbtn').onclick = openBooster;
$('#pack').addEventListener('keydown', e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openBooster(); } });
function flipEl(el){
  if(!el.classList.contains('facedown')) return;
  el.classList.remove('facedown'); el.setAttribute('aria-label', CARD(+el.dataset.id).name+', voir en grand');
  const isNew = !!el.querySelector('.newtag'); SND.play(isNew ? 'rare' : 'flip');
  if(isNew){ const b = document.createElement('div'); b.className = 'burst'; el.appendChild(b); setTimeout(()=>b.remove(),1000); sparkBurst(el); }
  el.scrollIntoView({behavior: reduceM?'auto':'smooth', inline:'center', block:'nearest'});
  if(++flipped===drawn.length) finishReveal();
}
function finishReveal(){
  const nw = (drawn._flags||[]).filter(Boolean).length, dup = drawn.length-nw;
  let t = nw ? `${nw} nouvelle${nw>1?'s':''} carte${nw>1?'s':''} !` : 'Aucune nouvelle carte cette fois.';
  if(dup) t += ` ${dup} exemplaire${dup>1?'s':''} de plus.`;
  $('#summary').textContent = t; $('#revhint').textContent = 'Touchez une carte pour la voir en grand.';
  $('#flipall').hidden = true; $('#again').hidden = false;
}
$('#reveal').addEventListener('click', e=>{ const card = e.target.closest('.card'); if(!card) return; if(card.classList.contains('facedown')) flipEl(card); else openZoom(+card.dataset.id); });
$('#reveal').addEventListener('keydown', e=>{ if(e.key!=='Enter' && e.key!==' ') return; const card = e.target.closest('.card'); if(card){ e.preventDefault(); card.click(); } });
$('#flipall').onclick = ()=>{ $('#flipall').disabled = true; $$('#reveal .card.facedown').forEach((el,i)=>setTimeout(()=>flipEl(el), i*240)); };
$('#again').onclick = ()=>{ $('#revealwrap').hidden = true; $('#packwrap').hidden = false; $('#pack').classList.remove('opening'); busy = false; $('#openbtn').disabled = false; RENDER.shop(); };

/* ---------- missions ---------- */
function questHTML(key, t, sub, n, p, r, claimed){
  const done = p>=n;
  return `<div class="q${done?' done':''}${claimed?' claimed':''}"><div class="qt"><span>${esc(t)}</span><span class="qr">+${r} cr</span></div>${sub?`<small>${esc(sub)}</small>`:''}
    <div class="qp"><span class="bar"><i style="width:${Math.min(100,p/n*100).toFixed(0)}%"></i></span><span>${Math.min(p,n)}/${n}</span>
    ${claimed ? '<span>✓</span>' : done ? `<button class="btn sm" data-claim="${key}">Récupérer</button>` : ''}</div></div>`;
}
RENDER.missions = function(){
  ensureQuests();
  const due = save.daily.last!==dayKey();
  $('#mgift').innerHTML = due ? `<div><b>Cadeau du jour</b><span>${fmt(dailyAmount())} crédits${save.daily.streak?` · série de ${save.daily.streak}`:''}</span></div><button class="btn" data-claim="gift">Récupérer</button>`
    : `<div><b>Cadeau récupéré</b><span>Revenez demain${save.daily.streak?` · série de ${save.daily.streak} jour${save.daily.streak>1?'s':''}`:''}</span></div>`;
  $('#mquests').innerHTML = save.q.ids.map(id=>{ const q = QPOOL.find(x=>x.id===id); return questHTML('q:'+id, q.t, '', q.n, save.q.p[id]||0, q.r, !!save.q.c[id]); }).join('');
  $('#machs').innerHTML = (save.backup ? '<p class="note">Succès en pause pendant le mode test.</p>' : '') + ACH.map(a=>questHTML('a:'+a.id, a.t, a.d, a.n, a.f(), a.r, !!save.ach[a.id])).join('');
};
$('#s-missions').addEventListener('click', e=>{
  const b = e.target.closest('[data-claim]'); if(!b) return;
  const k = b.dataset.claim;
  if(k==='gift') return claimDaily();
  const [t,id] = k.split(':');
  if(t==='q'){ const q = QPOOL.find(x=>x.id===id); if(!q || save.q.c[id] || (save.q.p[id]||0)<q.n) return; save.q.c[id] = 1; addLunes(q.r); }
  else { const a = ACH.find(x=>x.id===id); if(!a || save.backup || save.ach[id] || a.f()<a.n) return; save.ach[id] = 1; addLunes(a.r); }
  persist(); SND.play('coin'); RENDER.missions();
});
