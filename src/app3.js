/* ============================================================
   MISSIONS
   ============================================================ */
function questHTML(id,t,n,p,r,claimed,key){
  const done = p>=n;
  return `<div class="q${done?' done':''}${claimed?' claimed':''}"><div class="qt"><span>${esc(t)}</span><span class="qr">+${r} cr</span></div>
  <div class="qp"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${Math.min(p,n)}"><i style="width:${Math.min(100,p/n*100)}%"></i></div><span>${Math.min(p,n)}/${n}</span></div>
  ${claimed ? '<small>Récompense récupérée</small>' : done ? `<button class="btn sm" data-claim="${key}">Récupérer</button>` : ''}</div>`;
}
function renderMissions(){
  ensureQuests();
  const due = save.daily.last!==dayKey(), st = save.daily.streak;
  $('#mgift').innerHTML = `<div><b>Cadeau du jour</b><span>${due ? `${fmt(dailyAmount())} crédits vous attendent.` : `Déjà récupéré. Revenez demain pour garder votre série (${st} jour${st>1?'s':''}).`}</span></div>${due?'<button class="btn" id="mgbtn">Récupérer</button>':''}`;
  if(due) $('#mgbtn').onclick = claimDaily;
  $('#mquests').innerHTML = save.q.ids.map(id=>{ const q = QPOOL.find(x=>x.id===id); return questHTML(id,q.t,q.n,save.q.p[id]||0,q.r,!!save.q.c[id],'q:'+id); }).join('');
  const list = ACH.map(a=>({a, p:a.f(), c:!!save.ach[a.id]})).sort((x,y)=>(x.c-y.c) || ((y.p>=y.a.n)-(x.p>=x.a.n)) || ((y.p/y.a.n)-(x.p/x.a.n)));
  $('#machs').innerHTML = (save.backup?'<p class="cmnote" style="grid-column:1/-1">Succès en pause pendant le mode debug. Restaurez votre collection dans l\'album pour les récupérer.</p>':'') + list.map(({a,p,c})=>questHTML(a.id,`${a.t} · ${a.d}`,a.n,p,a.r,c,'a:'+a.id)).join('');
}
function onClaim(e){
  const b = e.target.closest('[data-claim]'); if(!b) return;
  const [k,id] = b.dataset.claim.split(':');
  if(k==='q'){ const q = QPOOL.find(x=>x.id===id); if(!q || save.q.c[id] || (save.q.p[id]||0)<q.n) return; save.q.c[id] = 1; addLunes(q.r); }
  else { if(save.backup){ toast('Succès en pause pendant le mode debug.'); return; } const a = ACH.find(x=>x.id===id); if(!a || save.ach[id] || a.f()<a.n) return; save.ach[id] = 1; addLunes(a.r); }
  persist(); SND.play('coin'); renderMissions();
}
$('#mquests').addEventListener('click', onClaim); $('#machs').addEventListener('click', onClaim);

/* ============================================================
   DECKS, intégrés à la Collection : cliquez sur un héros pour créer un deck
   ============================================================ */
let editDeck = null;
const MAXDECKS = 8;
function deckReady(d){ return d.ids.length===DECK_MAX && new Set(d.ids).size===DECK_MAX && d.ids.every(id=>save.counts[id]>0 && (!CARD(id).cls || CARD(id).cls===d.h)); }
let colSub = 'heroes';
function renderDeckRow(){
  const editing = editDeck!=null && !viewing, sub = viewing ? 'cards' : colSub;
  $('#csub').hidden = editing || !!viewing;
  $$('#csub [data-sub]').forEach(b=>b.setAttribute('aria-selected', b.dataset.sub===sub));
  const heroes = !editing && sub==='heroes';
  $('#hbook').hidden = !heroes;
  $('#cview').hidden = heroes || editing;
  $('#grid').hidden = heroes; $('.fabs').hidden = heroes; $('#resetwrap').hidden = heroes || !!viewing;
  if(heroes){ $('#cbar').hidden = true; $('#ffiltb').setAttribute('aria-expanded','false'); }
  if(!heroes) return;
  $('#hgrid').innerHTML = HERO_KEYS.map(k=>{ const H = HEROES[k], n = save.decks.filter(d=>d.h===k).length;
    return `<button class="harch" data-hero="${k}" aria-label="${esc(H.n)} : voir le pouvoir"><span class="af">${heroArtC(k)}</span>${n?`<span class="hd">${n} deck${n>1?'s':''}</span>`:''}<span class="hn"><i title="Coût de la compétence">${H.pw.cost}</i><b>${esc(H.n)}</b></span></button>`; }).join('');
  let list = save.decks.map((d,i)=>`<button class="mdeck" data-edit="${i}" aria-label="Modifier ${esc(d.n)}"><span class="ma">${heroArtC(d.h)}</span><b>${esc(d.n)}</b><small class="${deckReady(d)?'ok':''}">${HEROES[d.h].n} · ${d.ids.length}/${DECK_MAX}${deckReady(d)?' · prêt':''}</small></button>`).join('');
  for(let i=save.decks.length;i<MAXDECKS;i++) list += '<div class="mempty" aria-hidden="true">+</div>';
  $('#mdlist').innerHTML = list;
  $('#mdcount').textContent = `${save.decks.length}/${MAXDECKS} decks`;
}
let heroOpen = null;
function openHero(k){
  heroOpen = k; const H = HEROES[k], leg = CARD(H.leg);
  $('#hport').innerHTML = heroArtC(k);
  $('#hname').textContent = H.n; $('#htitle').textContent = H.t || '';
  $('#hpow').innerHTML = `<span class="pc">${H.pw.cost}</span><div><b>${esc(H.pw.n)}</b><p>${esc(H.pw.txt)}</p><small style="color:#9fb0cc">Compétence de héros : une fois par tour en duel, coûte ${H.pw.cost} énergie.</small></div>`;
  $('#hleg').innerHTML = `${cardHTML(leg)}<div><b style="color:#ffc21a">★ Carte exclusive : ${esc(leg.name)}</b><br>${ruleHTML(leg.rule)}</div>`;
  const ds = save.decks.map((d,i)=>({d,i})).filter(x=>x.d.h===k);
  $('#hdecks').innerHTML = ds.length ? ds.map(x=>`<button class="chip" data-hedit="${x.i}">${esc(x.d.n)} <small>${x.d.ids.length}/${DECK_MAX}</small></button>`).join('') : '';
  $('#hcreate').disabled = save.decks.length>=MAXDECKS;
  $('#hcreate').textContent = save.decks.length>=MAXDECKS ? `Maximum ${MAXDECKS} decks` : 'Créer un deck';
  SND.play('click');
  if(!$('#hdlg').open) $('#hdlg').showModal();
}
$('#hgrid').addEventListener('click', e=>{ const b = e.target.closest('[data-hero]'); if(b) openHero(b.dataset.hero); });
$('#hclose').onclick = ()=>$('#hdlg').close();
$('#hdlg').addEventListener('click', e=>{ if(e.target===$('#hdlg')) $('#hdlg').close(); const c = e.target.closest('.hleg .card'); if(c){ openZoom(+c.dataset.id); } const d = e.target.closest('[data-hedit]'); if(d){ $('#hdlg').close(); openDeck(+d.dataset.hedit); } });
$('#hcreate').onclick = ()=>{
  const k = heroOpen; if(!k) return;
  if(save.decks.length>=MAXDECKS){ toast(`Maximum ${MAXDECKS} decks. Supprimez-en un pour en créer un autre.`); return; }
  const n = save.decks.filter(d=>d.h===k).length + 1;
  save.decks.push({n:`${HEROES[k].n} ${n}`.slice(0,16), h:k, ids:[HEROES[k].leg]});
  $('#hdlg').close(); SND.play('rare'); openDeck(save.decks.length-1);
};
$('#mdlist').addEventListener('click', e=>{ const b = e.target.closest('[data-edit]'); if(b) openDeck(+b.dataset.edit); });
$('#csub').addEventListener('click', e=>{ const b = e.target.closest('[data-sub]'); if(!b) return; colSub = b.dataset.sub; SND.play('click'); renderAlbum(); });
function renderDeckEdit(){
  const box = $('#dedit'), d = editDeck!=null && !viewing ? save.decks[editDeck] : null;
  box.hidden = !d; if(!d){ editDeck = null; $('#demenu').hidden = true; return; }
  const H = HEROES[d.h], n = d.ids.length;
  $('#dkha').innerHTML = heroArtC(d.h);
  if(document.activeElement!==$('#dkname')) $('#dkname').value = d.n;
  $('#dkcount').textContent = `${n}/${DECK_MAX}`;
  const ids = d.ids.slice().sort((a,b)=>CARD(a).cost-CARD(b).cost || a-b);
  let html = ids.map(id=>`<div class="ds" data-rm="${id}" title="Retirer ${esc(CARD(id).name)}">${cardHTML(CARD(id))}</div>`).join('');
  for(let i=n;i<DECK_MAX;i++) html += '<div class="de"></div>';
  $('#deslots').innerHTML = html;
  $('#dehint').innerHTML = n<DECK_MAX ? `${esc(H.n)} · ${esc(H.pw.n)} (${H.pw.cost} énergie). Touchez une carte de la collection pour l'ajouter, une carte du deck pour la retirer.` : `<b style="color:#ffc21a">Deck complet, prêt pour le duel.</b> Touchez une carte du deck pour la retirer.`;
}
function deckChanged(){ fixDecks(); persist(); renderDeckEdit(); renderGrid(); }
function toggleInDeck(id){
  const d = save.decks[editDeck]; if(!d) return;
  const i = d.ids.indexOf(id);
  if(i>=0){ d.ids.splice(i,1); SND.play('click'); }
  else { if(d.ids.length>=DECK_MAX){ toast(`Un deck contient ${DECK_MAX} cartes.`); SND.play('deny'); return; } if(!(save.counts[id]>0)) return; d.ids.push(id); SND.play('flip'); }
  deckChanged();
}
function openDeck(i){ editDeck = i; save.ds = i; persist(); renderAlbum(); window.scrollTo({top:0, behavior:'smooth'}); }
$('#deslots').addEventListener('click', e=>{ const b = e.target.closest('[data-rm]'); if(b) toggleInDeck(+b.dataset.rm); });
$('#dkname').addEventListener('input', e=>{ const d = save.decks[editDeck]; if(!d) return; d.n = e.target.value.slice(0,16) || 'Deck'; persist(); });
$('#dkmenu').onclick = ()=>{ $('#demenu').hidden = !$('#demenu').hidden; };
$('#dkauto').onclick = ()=>{ $('#demenu').hidden = true; const d = save.decks[editDeck]; if(!d) return; const own = CARDS.filter(c=>save.counts[c.id]>0 && !c.cls).length; if(own<DECK_MAX-1){ toast(`Il vous faut au moins ${DECK_MAX-1} cartes génériques. Vous en avez ${own}.`); return; } d.ids = SNAP.autoDeck(save.counts, d.h); SND.play('rare'); deckChanged(); };
$('#dkclear').onclick = ()=>{ $('#demenu').hidden = true; const d = save.decks[editDeck]; if(!d) return; d.ids = []; deckChanged(); };
$('#dkdone').onclick = ()=>{ editDeck = null; SND.play('click'); renderAlbum(); };
$('#dkdel').onclick = async ()=>{
  $('#demenu').hidden = true;
  const d = save.decks[editDeck]; if(!d) return;
  if(!(await ask('Supprimer ce deck ?', `« ${d.n} » sera supprimé. Vos cartes restent dans votre collection.`, 'Supprimer'))) return;
  save.decks.splice(editDeck,1); editDeck = null; save.ds = 0; persist(); renderAlbum();
};
