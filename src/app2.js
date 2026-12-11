/* ============================================================
   BOOSTERS
   ============================================================ */
let busy = false, drawn = [], flipped = 0;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function pick(w){ const t = Object.values(w).reduce((a,b)=>a+b,0); let x = Math.random()*t; for(const k in w){ x-=w[k]; if(x<0) return k; } return Object.keys(w)[0]; }
function draw(){
  const pool = CARDS.filter(c=>!c.cls), res = [];
  for(let i=0;i<5;i++) res.push(pool[Math.floor(Math.random()*pool.length)]);
  return res.sort((a,b)=>a.cost-b.cost);
}
function zig(n, top){
  const pts = [];
  if(top){ pts.push('0 100%'); for(let i=0;i<=n;i++){ pts.push(`${(i/n*100).toFixed(2)}% ${i%2?'0%':'45%'}`); } pts.push('100% 100%'); }
  else { pts.push('0 0','100% 0'); for(let i=n;i>=0;i--){ pts.push(`${(i/n*100).toFixed(2)}% ${i%2?'100%':'99%'}`); } }
  return `polygon(${pts.join(',')})`;
}
$('#pktop').style.clipPath = zig(18,true);
$('#pkmain').style.clipPath = zig(18,false);

function renderBoosterView(){
  $('#openbtn').innerHTML = `Ouvrir un booster · ${BOOSTER_COST} cr`;
  $('#openbtn').disabled = busy;
  const g = $('#giftbar'), due = save.daily.last!==dayKey();
  g.hidden = !due;
  if(due){ $('#gifttxt').textContent = `Votre cadeau du jour vous attend : ${fmt(dailyAmount())} crédits.`; }
  const poor = save.lunes < BOOSTER_COST;
  $('#packhint').textContent = poor ? 'Pas assez de crédits. Récupérez le cadeau du jour, relevez des missions, gagnez des duels ou démontez des doublons.' : 'Chaque booster contient 5 cartes tirées au hasard parmi les 56 cartes génériques.';

}
function dailyAmount(){ const st = save.daily.last===yesterdayKey() ? save.daily.streak+1 : 1; return 100 + 25*Math.min(st-1,6); }
function claimDaily(){
  if(save.daily.last===dayKey()) return;
  const amt = dailyAmount(), st = save.daily.last===yesterdayKey() ? save.daily.streak+1 : 1;
  save.daily = {last:dayKey(), streak:st}; addLunes(amt); persist(); SND.play('coin');
  toast(`+${amt} crédits. Série de ${st} jour${st>1?'s':''} !`);
  if(!$('#view-booster').hidden) renderBoosterView();
  if(!$('#view-missions').hidden) renderMissions();
}
$('#giftbtn').onclick = claimDaily;

function sparkBurst(host, rar){
  if(reduce) return;
  const col = {R:'#f3d98a',E:'#ffe7a8',L:'#fff4c2'}[rar]||'#fff', n = rar==='L'?26:14;
  for(let i=0;i<n;i++){
    const s = document.createElement('i'); s.className = 'spark';
    const a = Math.random()*Math.PI*2, d = 60+Math.random()*(rar==='L'?150:90);
    s.style.cssText = `--sc:${col};--dx:${(Math.cos(a)*d).toFixed(0)}px;--dy:${(Math.sin(a)*d).toFixed(0)}px`;
    host.appendChild(s); setTimeout(()=>s.remove(), 950);
  }
}
function openBooster(){
  if(busy) return;
  if(save.lunes < BOOSTER_COST){
    SND.play('deny'); const p = $('#pack'); p.classList.remove('nope'); void p.offsetWidth; p.classList.add('nope');
    toast(`Il vous faut ${BOOSTER_COST} crédits pour ouvrir un booster.`); return;
  }
  busy = true; $('#openbtn').disabled = true;
  addLunes(-BOOSTER_COST);
  drawn = draw(); flipped = 0;
  const flags = drawn.map(c=>{ const isNew = !(save.counts[c.id]>0); save.counts[c.id] = (save.counts[c.id]||0)+1; return isNew; });
  save.opened = (save.opened||0)+1;
  bump('open',1); bump('new', flags.filter(Boolean).length);
  persist();
  const nNew = flags.filter(Boolean).length, best = nNew>=3 ? 'L' : nNew ? 'R' : 'C', pack = $('#pack');
  pack.dataset.aura = best; pack.classList.add('opening'); SND.play('tear');
  const rays = $('#rays'); rays.style.setProperty('--ac', {R:'#ffe9a0',E:'#d9a8ff',L:'#fffbe0'}[best]||'#cfe9ff'); rays.classList.remove('go'); void rays.offsetWidth; if(best!=='C'&&best!=='U') rays.classList.add('go');
  setTimeout(()=>{
    const box = $('#reveal'); box.innerHTML = '';
    drawn.forEach((c,i)=>{
      const w = document.createElement('div'); w.innerHTML = cardHTML(c,{facedown:true,isNew:flags[i]});
      const el = w.firstElementChild; el.classList.add('deal'); el.style.setProperty('--i',i);
      el.tabIndex = 0; el.setAttribute('role','button'); el.setAttribute('aria-label','Carte face cachée, retourner');
      box.appendChild(el);
    });
    box.scrollLeft = 0;
    $('#packwrap').hidden = true; $('#revealwrap').hidden = false;
    $('#revhint').textContent = 'Touchez chaque carte pour la retourner.';
    $('#flipall').hidden = false; $('#flipall').disabled = false; $('#again').hidden = true; $('#summary').textContent = '';
    drawn._flags = flags;
  }, reduce?150:1300);
}
$('#pack').onclick = openBooster;
$('#openbtn').onclick = openBooster;
$('#pack').addEventListener('keydown', e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openBooster(); } });

function flipEl(el){
  if(!el.classList.contains('facedown')) return;
  el.classList.remove('facedown');
  const c = CARDS[el.dataset.id-1];
  el.setAttribute('aria-label', c.name+', voir en grand');
  const isNew = !!el.querySelector('.newtag');
  SND.play(isNew ? 'rare' : 'flip');
  if(isNew){ const b = document.createElement('div'); b.className = 'burst b-R'; el.appendChild(b); setTimeout(()=>b.remove(),1000); sparkBurst(el, 'R'); }
  flipped++;
  if(flipped===drawn.length) finishReveal();
}
function finishReveal(){
  const flags = drawn._flags || [];
  const nw = flags.filter(Boolean).length, dup = drawn.length-nw;
  let t = nw ? `${nw} nouvelle${nw>1?'s':''} carte${nw>1?'s':''} ajoutée${nw>1?'s':''} à l'album.` : 'Aucune nouvelle carte cette fois.';
  if(dup) t += ` ${dup} doublon${dup>1?'s':''} : vous pouvez les démonter en crédits dans l'album.`;
  $('#summary').textContent = t;
  $('#revhint').textContent = 'Touchez une carte pour la voir en grand.';
  $('#flipall').hidden = true; $('#again').hidden = false;
}
$('#reveal').addEventListener('click', e=>{
  const card = e.target.closest('.card'); if(!card) return;
  if(card.classList.contains('facedown')) flipEl(card); else openZoom(+card.dataset.id);
});
$('#reveal').addEventListener('keydown', e=>{
  if(e.key!=='Enter' && e.key!==' ') return;
  const card = e.target.closest('.card'); if(!card) return;
  e.preventDefault(); card.click();
});
$('#flipall').onclick = ()=>{ $('#flipall').disabled = true; $$('#reveal .card.facedown').forEach((el,i)=>setTimeout(()=>flipEl(el), i*240)); };
$('#again').onclick = ()=>{
  $('#revealwrap').hidden = true; $('#packwrap').hidden = false;
  $('#pack').classList.remove('opening'); $('#pack').removeAttribute('data-aura'); busy = false; renderBoosterView();
};

/* ============================================================
   ALBUM, ZOOM, ATELIER
   ============================================================ */
function openZoom(id, v){
  const c = CARDS[id-1], n = (v ? v.counts : save.counts)[id] || 0;
  $('#zcard').innerHTML = cardHTML(c, {ghost: !v && n===0});
  $('#ztop').innerHTML = `<span>${esc(c.type)}</span>${c.cls?`<span class="y">★ Exclusive ${esc(HEROES[c.cls].n)}</span>`:''}${!v && n>1 ? `<span>×${n}</span>` : ''}`;
  $('#zdesc').innerHTML = `<h3>${esc(c.name)}</h3>
    <p class="zr">${c.rule ? ruleHTML(c.rule) : 'Aucune capacité.'}</p>
    <p class="zf">${esc(c.flav)}</p>
    <p class="zf" id="zcount"></p>`;
  const act = $('#zactions'); act.innerHTML = '';
  if(v){
    $('#zcount').textContent = `${v.name} en possède ${n}.`;
  } else if(n===0){
    $('#zcount').textContent = `Vous ne la possédez pas encore.`;
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = `Fabriquer · ${CRAFT} cr`; b.disabled = save.lunes < CRAFT;
    b.onclick = ()=>craft(id); act.appendChild(b);
  } else {
    const sp = spareOf(id);
    $('#zcount').textContent = c.cls ? `Offerte avec ${HEROES[c.cls].n}.` : `${n} exemplaire${n>1?'s':''} dans votre collection.`;
    if(sp>0){ const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = `Démonter un doublon · +${DISMANTLE} cr`; b.onclick = ()=>dismantle(id); act.appendChild(b); }
  }
  if(!$('#zoom').open) $('#zoom').showModal();
}
function craft(id){
  const c = CARDS[id-1], cost = CRAFT;
  if(save.lunes < cost || save.counts[id]>0) return;
  addLunes(-cost); save.counts[id] = 1; persist(); SND.play('rare');
  toast(`${c.name} fabriquée.`); openZoom(id); refreshAlbum();
}
function dismantle(id){
  if(spareOf(id)<1) return;
  const c = CARDS[id-1];
  save.counts[id]--; addLunes(DISMANTLE); save.st.dm++; bump('dust',1); fixDecks(); persist(); SND.play('coin');
  openZoom(id); refreshAlbum();
}
$('#zclose').onclick = ()=>$('#zoom').close();
$('#zoom').addEventListener('click', e=>{ if(!e.target.closest('.card, button, .zdesc, .ztop')) $('#zoom').close(); });
function refreshAlbum(){ if(!$('#view-album').hidden) renderAlbum(); }

const f = {type:'all', st:'all', cost:null, q:'', sort:'cost'};
const COSTS = [[1,'0-1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6+']];
(function initFilters(){
  $('#fcost').innerHTML = COSTS.map(([v,t])=>`<button data-c="${v}" aria-pressed="false">${t}</button>`).join('');
  $('#fcost').addEventListener('click', e=>{ const b = e.target.closest('[data-c]'); if(!b) return; const v = +b.dataset.c; f.cost = f.cost===v ? null : v; $$('#fcost button').forEach(x=>x.setAttribute('aria-pressed', +x.dataset.c===f.cost)); renderGrid(); });
  $('#fst').onchange = e=>{ f.st = e.target.value; renderGrid(); };
  $('#ftype').onchange = e=>{ f.type = e.target.value; renderGrid(); };
  $('#fsort').onchange = e=>{ f.sort = e.target.value; renderGrid(); };
  $('#fq').addEventListener('input', e=>{ f.q = e.target.value.trim().toLowerCase(); renderGrid(); });
  $('#fqx').onclick = ()=>{ $('#fq').value = ''; f.q = ''; renderGrid(); };
  $('#freset').onclick = ()=>{ Object.assign(f,{type:'all', st:'all', cost:null, q:'', sort:'cost'}); ['#fq'].forEach(x=>$(x).value=''); $('#ftype').value='all'; $('#fst').value='all'; $('#fsort').value='cost'; $$('#fcost button').forEach(x=>x.setAttribute('aria-pressed','false')); renderGrid(); };
})();
function curCounts(){ return viewing ? viewing.counts : save.counts; }
const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function renderGrid(){
  const cc = curCounts(), q = norm(f.q);
  const list = CARDS.filter(c=>{
    const n = cc[c.id]||0;
    const st = f.st==='all' || (f.st==='own' ? n>0 : f.st==='miss' ? n===0 : f.st==='dup' ? n>1 : (n>0 && !(save.counts[c.id]>0)));
    const ty = f.type==='all' || (f.type==='excl' ? !!c.cls : c.type===f.type);
    const co = f.cost==null || (f.cost===1 ? c.cost<=1 : f.cost===6 ? c.cost>=6 : c.cost===f.cost);
    const qq = !q || norm(c.name).includes(q) || norm(c.rule).includes(q);
    return ty && co && qq && st && (editDeck==null || ((save.counts[c.id]>0) && (!c.cls || c.cls===save.decks[editDeck].h)));
  });
  const key = {cost:c=>c.cost*100+c.pow, pow:c=>-c.pow*100+c.cost, name:null, id:c=>c.id}[f.sort];
  list.sort((a,b)=> key ? key(a)-key(b) || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
  $('#grid').innerHTML = list.length ? list.map(c=>{
    const n = cc[c.id]||0;
    const inD = editDeck!=null && save.decks[editDeck].ids.includes(c.id);
    return `<div class="item${n?'':' miss'}${editDeck!=null?' pick':''}${inD?' indeck':''}" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.name)}${editDeck!=null?(inD?', dans le deck, retirer':', ajouter au deck'):(n?'':', manquante')+', voir le pouvoir'}">${cardHTML(c,{count:editDeck!=null?0:n})}${editDeck!=null?`<span class="info" data-info="${c.id}" title="Voir le pouvoir">i</span>`:''}</div>`;
  }).join('') : '<p class="empty">Aucune carte ne correspond à ce filtre.</p>';
}
$('#grid').addEventListener('click', e=>{ const inf = e.target.closest('[data-info]'); if(inf){ openZoom(+inf.dataset.info); return; } const it = e.target.closest('.item'); if(!it) return; if(editDeck!=null){ toggleInDeck(+it.dataset.id); return; } openZoom(+it.dataset.id, viewing); });
$('#grid').addEventListener('keydown', e=>{ if((e.key==='Enter'||e.key===' ') && e.target.classList.contains('item')){ e.preventDefault(); e.target.click(); } });
function renderAlbum(){
  $('#vbanner').hidden = !viewing;
  if(viewing){ const own = CARDS.filter(c=>viewing.counts[c.id]>0).length; $('#vname').textContent = `Collection de ${viewing.name} · ${own}/${NCARDS}`; }
  $('#resetwrap').hidden = !!viewing; $('#bulk').hidden = !!viewing;
  $('#optTheirs').hidden = !viewing;
  if(!viewing && f.st==='theirs'){ f.st = 'all'; $('#fst').value = 'all'; }
  $('#dbg').textContent = save.backup ? 'Debug : restaurer ma collection' : 'Debug : tout débloquer';
  $('#dbgnote').textContent = save.backup ? 'Mode debug actif : toutes les cartes sont débloquées et les succès sont en pause.' : '';
  renderDeckRow(); renderDeckEdit();
  renderGrid();
}
const SORTS = [['cost','Coût'],['pow','Puissance'],['name','Nom'],['id','Numéro']];
$('#fsortb').onclick = ()=>{ const i = (SORTS.findIndex(x=>x[0]===f.sort)+1) % SORTS.length; f.sort = SORTS[i][0]; $('#fsort').value = f.sort; $('#fsortl').textContent = SORTS[i][1]; SND.play('click'); renderGrid(); };
$('#ffiltb').onclick = ()=>{ const bar = $('#cbar'), open = bar.hidden; bar.hidden = !open; $('#ffiltb').setAttribute('aria-expanded', open); if(open){ bar.scrollIntoView({behavior:'smooth', block:'nearest'}); } SND.play('click'); };
$('#fsort').addEventListener('change', ()=>{ const s = SORTS.find(x=>x[0]===f.sort); $('#fsortl').textContent = s ? s[1] : ''; });
$('#dbg').onclick = async ()=>{
  if(save.backup){
    save.counts = sanitizeCounts(save.backup); save.backup = null; fixDecks(); persist(); toast('Collection d\'origine restaurée.'); renderAlbum(); return;
  }
  if(!(await ask('Tout débloquer ?', 'Mode debug : vous recevez un exemplaire de chaque carte. Votre collection actuelle est mise de côté et vous pourrez la restaurer avec le même bouton. Les autres joueurs verront 60/60 tant que le mode est actif.', 'Débloquer'))) return;
  save.backup = Object.assign({}, save.counts);
  CARDS.forEach(c=>{ if(!(save.counts[c.id]>0)) save.counts[c.id] = 1; });
  persist(); SND.play('legend'); toast('Les 60 cartes sont débloquées.'); renderAlbum();
};
$('#vback').onclick = ()=>{ viewing = null; showTab('album'); };
$('#bulk').onclick = async ()=>{
  const res = reserved(); let n = 0, gain = 0; const plan = [];
  CARDS.forEach(c=>{ const ex = (save.counts[c.id]||0) - COPY_MAX - (res[c.id]||0); if(ex>0){ n += ex; gain += ex*DISMANTLE; plan.push([c.id,ex]); } });
  if(!n){ toast('Aucun doublon au-delà de 2 exemplaires par carte.'); return; }
  if(!(await ask('Démonter les doublons ?', `${n} exemplaire${n>1?'s':''} en trop (au-delà de 2 par carte) seront démontés contre ${fmt(gain)} crédits. Cette action est définitive.`, 'Démonter'))) return;
  plan.forEach(([id,ex])=>{ save.counts[id] -= ex; });
  addLunes(gain); save.st.dm += n; bump('dust', n); fixDecks(); persist(); SND.play('coin'); toast(`+${fmt(gain)} crédits.`); renderAlbum();
};
$('#reset').onclick = async ()=>{
  if(await ask('Réinitialiser la collection ?', 'Toutes vos cartes, vos crédits, vos decks, votre rang et vos succès seront effacés. Votre nom est conservé.', 'Tout effacer')){
    const nm = save.name; save = normalize(null); save.backup = null; save.name = nm; save.lunes = START_LUNES; persist(); renderAlbum();
  }
};
