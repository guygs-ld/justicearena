/* ============================================================
   ACCUEIL, CHOIX DU DECK, PARAMÈTRES
   ============================================================ */
const LEVELS = [{n:'Facile', win:10},{n:'Normal', win:15},{n:'Difficile', win:20}];
function deckReady(d){ return !!d && d.ids.length===DECK_MAX && d.ids.every(id=>save.counts[id]>0) && Object.entries(d.ids.reduce((m,id)=>(m[id]=(m[id]||0)+1,m),{})).every(([id,n])=>n<=Math.min(COPY_MAX, save.counts[id]||0)); }
function resolveSel(){
  const s = save.sel || 'loan:sup';
  if(s.startsWith('d:')){ const d = save.decks[+s.slice(2)]; if(d) return {kind:'deck', i:+s.slice(2), hero:d.h, name:d.n, ready:deckReady(d), ids:d.ids}; }
  const h = HEROES[s.slice(5)] ? s.slice(5) : 'sup';
  return {kind:'loan', hero:h, name:"Deck d'emprunt", ready:true};
}
RENDER.home = function(){
  const R = rankInfo(save.rank), sel = resolveSel(), H = HEROES[sel.hero];
  $('#h-rank').innerHTML = `<b>${R.name}</b><small>${save.rank} pt${save.rank>1?'s':''}${R.next?` / ${R.next}`:''}</small>`;
  const due = save.daily.last!==dayKey();
  $('#giftbar').hidden = !due; if(due) $('#gifttxt').textContent = `Cadeau du jour : ${fmt(dailyAmount())} crédits`;
  $('#h-stage').innerHTML = `<span class="hs-art">${heroArtC(sel.hero)}</span><span class="hs-swap" aria-hidden="true">⇄</span><span class="hs-cap"><b>${esc(H.n)}</b><small>${esc(sel.name)}${sel.kind==='deck' && !sel.ready ? ' · incomplet' : ''}</small></span>`;
  $('#h-deckn').textContent = `${H.n} · ${sel.name}`;
  $('#h-lvli').textContent = save.lvl+1; $('#h-lvl').textContent = LEVELS[save.lvl].n;
  updateWallet(); updateBadge();
};
$('#giftbtn').onclick = claimDaily;
$('#h-coll').onclick = ()=>{ SND.play('click'); viewing = null; go('collection'); };
$('#h-level').onclick = ()=>{ save.lvl = (save.lvl+1)%3; persist(); SND.play('click'); RENDER.home(); toast(`Difficulté : ${LEVELS[save.lvl].n}`); };
$('#h-stage').onclick = openPicker;
$('#h-play').onclick = ()=>{
  const sel = resolveSel();
  if(sel.kind==='deck' && !sel.ready){ toast(`« ${sel.name} » n'a pas ${DECK_MAX} cartes. Choisissez un autre deck.`); SND.play('deny'); openPicker(); return; }
  startDuel(sel.kind==='deck' ? sel.ids.slice() : SNAP.loanDeck(), sel.hero, sel.kind==='loan');
};
function openPicker(){
  const s = save.sel;
  $('#pklist').innerHTML = save.decks.map((d,i)=>`<button class="mdeck" data-sel="d:${i}" aria-current="${s==='d:'+i}"><span class="ma">${heroArtC(d.h)}</span><span><b>${esc(d.n)}</b><small class="${deckReady(d)?'ok':''}">${HEROES[d.h].n} · ${d.ids.length}/${DECK_MAX}${deckReady(d)?' · prêt':''}</small></span><span class="chev">›</span></button>`).join('')
    + HERO_KEYS.map(k=>`<button class="mdeck" data-sel="loan:${k}" aria-current="${s==='loan:'+k}"><span class="ma">${heroArtC(k)}</span><span><b>Deck d'emprunt</b><small>${HEROES[k].n} · cartes au hasard</small></span><span class="chev">›</span></button>`).join('')
    + `<button class="btn ghost" id="pk-new" style="margin-top:6px">Créer un deck dans la collection</button>`;
  $('#picker').showModal();
}
$('#pklist').addEventListener('click', e=>{
  if(e.target.closest('#pk-new')){ $('#picker').close(); viewing = null; go('collection'); return; }
  const b = e.target.closest('[data-sel]'); if(!b) return;
  save.sel = b.dataset.sel; persist(); SND.play('click'); $('#picker').close(); RENDER.home();
});
$('#pk-close').onclick = ()=>$('#picker').close();

/* ---------- paramètres ---------- */
function renderSettings(){
  $('#st-sound').setAttribute('aria-checked', SND.on);
  $('#st-name').value = save.name;
  $('#st-unlockl').textContent = save.backup ? 'Restaurer ma collection' : 'Débloquer toutes les cartes';
  $('#st-unlocks').textContent = save.backup ? 'Mode test actif' : 'Mode test (2 exemplaires de chaque)';
}
$('#h-settings').onclick = ()=>{ renderSettings(); $('#settings').showModal(); };
$('#st-close').onclick = ()=>$('#settings').close();
$('#st-sound').onclick = ()=>{ SND.toggle(); renderSettings(); };
$('#st-name').addEventListener('change', e=>{ const v = e.target.value.trim().slice(0,20); if(v){ save.name = v; persist(); toast('Nom enregistré.'); } else e.target.value = save.name; });
$('#st-atelier').onclick = ()=>{ $('#settings').close(); go('atelier'); };
$('#st-unlock').onclick = async ()=>{
  if(save.backup){ save.counts = sanitizeCounts(save.backup); save.backup = null; fixDecks(); persist(); toast("Collection d'origine restaurée."); renderSettings(); return; }
  if(!(await ask('Débloquer toutes les cartes ?', 'Mode test : vous recevez 2 exemplaires de chaque carte. Votre collection est mise de côté et se restaure depuis ce menu. Les succès sont en pause pendant ce mode.', 'Débloquer'))) return;
  save.backup = Object.assign({}, save.counts); CARDS.forEach(c=>{ save.counts[c.id] = Math.max(2, save.counts[c.id]||0); });
  persist(); SND.play('legend'); toast('Toutes les cartes sont débloquées.'); renderSettings();
};
$('#st-bulk').onclick = async ()=>{
  const res = reserved(); let n = 0, gain = 0; const plan = [];
  CARDS.forEach(c=>{ const ex = (save.counts[c.id]||0) - COPY_MAX - (res[c.id]||0); if(ex>0){ n += ex; gain += ex*DISMANTLE; plan.push([c.id,ex]); } });
  if(!n){ toast('Aucun exemplaire au-delà de 2 par carte.'); return; }
  if(!(await ask('Démonter les exemplaires en trop ?', `${n} exemplaire${n>1?'s':''} au-delà de 2 par carte, contre ${fmt(gain)} crédits.`, 'Démonter'))) return;
  plan.forEach(([id,ex])=>{ save.counts[id] -= ex; }); addLunes(gain); save.st.dm += n; bump('dust', n); persist(); SND.play('coin'); toast(`+${fmt(gain)} crédits.`);
};
$('#st-reset').onclick = async ()=>{
  if(!(await ask('Réinitialiser la progression ?', 'Cartes, crédits, decks, rang, missions et succès repartent de zéro. Votre nom est conservé. Cette action est définitive.', 'Tout effacer'))) return;
  const nm = save.name; save = normalize(null); save.name = nm; persist(); $('#settings').close(); toast('Progression réinitialisée.'); go('home');
};
