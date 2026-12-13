/* ============================================================
   COLLECTION : héros et decks, cartes, édition de deck, fiches
   ============================================================ */
let colSub = 'heroes', editDeck = null;
const MAXDECKS = 8;
RENDER.collection = function(){
  const cc = viewing ? viewing.counts : save.counts;
  $('#c-count').textContent = `${CARDS.filter(c=>cc[c.id]>0).length}/${NCARDS}`;
  $('#vbanner').hidden = !viewing; if(viewing) $('#vname').textContent = `Collection de ${viewing.name}`;
  const editing = editDeck!=null && !viewing && save.decks[editDeck];
  if(!editing) editDeck = null;
  const sub = viewing ? 'cards' : colSub;
  $('#c-seg').hidden = !!editing || !!viewing;
  $$('#c-seg [data-sub]').forEach(b=>b.setAttribute('aria-selected', b.dataset.sub===sub));
  $('#c-heroes').hidden = !!editing || sub!=='heroes';
  $('#c-cards').hidden = !!editing || sub!=='cards';
  $('#c-edit').hidden = !editing; $('#s-collection').classList.toggle('editing', !!editing);
  if(editing) return renderEdit();
  if(sub==='heroes') renderHeroes(); else renderCards();
};
$('#c-seg').addEventListener('click', e=>{ const b = e.target.closest('[data-sub]'); if(!b) return; colSub = b.dataset.sub; SND.play('click'); RENDER.collection(); });
$('#vback').onclick = ()=>{ viewing = null; RENDER.collection(); };

function renderHeroes(){
  $('#hgrid').innerHTML = HERO_KEYS.map(k=>{ const H = HEROES[k], n = save.decks.filter(d=>d.h===k).length;
    return `<button class="harch" data-hero="${k}" aria-label="${esc(H.n)} : voir le pouvoir"><span class="af">${heroArtC(k)}</span>${n?`<span class="hd">${n} deck${n>1?'s':''}</span>`:''}<span class="hn"><i title="Ultime">⚡</i><b>${esc(H.n)}</b></span></button>`; }).join('');
}
$('#hgrid').addEventListener('click', e=>{ const b = e.target.closest('[data-hero]'); if(b) openHero(b.dataset.hero); });
$('#mdlist').addEventListener('click', e=>{ if(e.target.closest('[data-newdeck]')){ colSub = 'heroes'; RENDER.collection(); toast('Choisissez un héros pour créer un deck.'); return; } const b = e.target.closest('[data-edit]'); if(b) openDeck(+b.dataset.edit); });

function renderDeckStrip(){
  const own = !viewing;
  $('#mdlist').hidden = $('#mdcount').parentNode.hidden = !own;
  if(!own) return;
  $('#mdlist').innerHTML = save.decks.map((d,i)=>`<button class="dchip" data-edit="${i}"><span class="ma">${heroArtC(d.h)}</span><b>${esc(d.n)}</b><small class="${deckReady(d)?'ok':''}">${d.ids.length}/${DECK_MAX}${deckReady(d)?' ✓':''}</small></button>`).join('')
    + (save.decks.length<MAXDECKS ? `<button class="dchip add" data-newdeck="1"><span class="ma">+</span><b>Nouveau</b><small>Choisir un héros</small></button>` : '');
  $('#mdcount').textContent = `${save.decks.length}/${MAXDECKS}`;
}
function renderCards(){
  const cc = viewing ? viewing.counts : save.counts;
  renderDeckStrip();
  $('#grid').innerHTML = CARDS.slice().sort((a,b)=>a.cost-b.cost||a.id-b.id).map(c=>{ const n = cc[c.id]||0;
    return `<button class="item${n?'':' miss'}" data-id="${c.id}" aria-label="${esc(c.name)}, ${c.cost} énergie, ${c.atk} dégâts, ${c.hp} vie${n?`, ${n} exemplaire${n>1?'s':''}`:', manquante'}">${cardHTML(c,{count:n})}</button>`; }).join('');
}
$('#grid').addEventListener('click', e=>{ const it = e.target.closest('.item'); if(it) openZoom(+it.dataset.id, viewing); });

/* ---------- fiche héros ---------- */
let heroOpen = null;
function openHero(k){
  heroOpen = k; const H = HEROES[k];
  $('#hport').innerHTML = heroArtC(k); $('#hname').textContent = H.n; $('#htitle').textContent = H.t || '';
  $('#hpow').innerHTML = `<span class="pimg big">${powArtC(k)}<span class="pc">⚡</span></span><div><b>Ultime : ${esc(H.pw.n)}</b><p>${esc(H.pw.txt)}</p><small class="hint" style="margin:0;text-align:left;display:block">Gratuite, une fois par partie, dès que votre héros a perdu ${ULT_CHARGE} PV.</small></div>`;
  const ds = save.decks.map((d,i)=>({d,i})).filter(x=>x.d.h===k);
  $('#hdecks').innerHTML = ds.map(x=>`<button class="mdeck" data-hedit="${x.i}"><span class="ma">${heroArtC(k)}</span><span><b>${esc(x.d.n)}</b><small>${x.d.ids.length}/${DECK_MAX}</small></span><span class="chev">›</span></button>`).join('');
  $('#hcreate').disabled = save.decks.length>=MAXDECKS;
  $('#hcreate').textContent = save.decks.length>=MAXDECKS ? `Maximum ${MAXDECKS} decks` : 'Créer un deck';
  SND.play('click'); $('#hdlg').showModal();
}
$('#hclose').onclick = ()=>$('#hdlg').close();
$('#hdecks').addEventListener('click', e=>{ const d = e.target.closest('[data-hedit]'); if(d){ $('#hdlg').close(); openDeck(+d.dataset.hedit); } });
$('#hcreate').onclick = ()=>{
  const k = heroOpen; if(!k || save.decks.length>=MAXDECKS) return;
  const n = save.decks.filter(d=>d.h===k).length + 1;
  save.decks.push({n:`${HEROES[k].n} ${n}`.slice(0,16), h:k, ids:[]});
  $('#hdlg').close(); SND.play('rare'); openDeck(save.decks.length-1);
};

/* ---------- édition de deck ---------- */
function openDeck(i){ editDeck = i; persist(); if(current!=='collection') go('collection'); else { RENDER.collection(); window.scrollTo(0,0); } }
function renderEdit(){
  const d = save.decks[editDeck], n = d.ids.length, cnt = d.ids.reduce((m,id)=>(m[id]=(m[id]||0)+1,m),{});
  $('#dkha').innerHTML = heroArtC(d.h);
  if(document.activeElement!==$('#dkname')) $('#dkname').value = d.n;
  $('#dkcount').innerHTML = `${esc(HEROES[d.h].n)} · ${n}/${DECK_MAX}${n===DECK_MAX?' ✓':''}`;
  $('#pgrid').innerHTML = CARDS.slice().sort((a,b)=>a.cost-b.cost||a.id-b.id).map(c=>{
    const own = save.counts[c.id]||0, inD = cnt[c.id]||0, max = Math.min(COPY_MAX, own), full = inD>=max || n>=DECK_MAX;
    return `<div class="item${own?'':' miss'}${full?' full':''}" data-id="${c.id}" role="button" tabindex="0" aria-label="${esc(c.name)} : ${inD} sur ${max} dans le deck, toucher pour ajouter">${cardHTML(c)}<span class="pick-n">${inD}/${max}</span><button class="info" data-info="${c.id}" aria-label="Voir ${esc(c.name)}"></button></div>`; }).join('');
  const rows = Object.keys(cnt).map(Number).sort((a,b)=>CARD(a).cost-CARD(b).cost || a-b);
  $('#dlist-b').innerHTML = rows.length ? rows.map(id=>{ const c = CARD(id); return `<button class="drow" data-rm="${id}" aria-label="Retirer ${esc(c.name)}"><span class="c">${c.cost}</span><b>${esc(c.name)}</b><small>${c.atk}⚔ ${c.hp}♥</small><em>×${cnt[id]}</em></button>`; }).join('') : '<p class="dempty">Touchez les cartes pour les ajouter.</p>';
}
function deckChanged(){ fixDecks(); persist(); renderEdit(); }
function addToDeck(id){
  const d = save.decks[editDeck]; if(!d) return;
  const inD = d.ids.filter(x=>x===id).length, max = Math.min(COPY_MAX, save.counts[id]||0);
  if(!max){ toast('Vous ne possédez pas encore cette carte.'); SND.play('deny'); return; }
  if(d.ids.length>=DECK_MAX){ toast(`Un deck contient ${DECK_MAX} cartes.`); SND.play('deny'); return; }
  if(inD>=max){ toast(max<COPY_MAX ? 'Il vous faut un 2e exemplaire (boosters).' : '2 exemplaires maximum.'); SND.play('deny'); return; }
  d.ids.push(id); SND.play('flip'); deckChanged();
}
function removeFromDeck(id){ const d = save.decks[editDeck]; if(!d) return; const i = d.ids.lastIndexOf(id); if(i>=0){ d.ids.splice(i,1); SND.play('click'); deckChanged(); } }
$('#pgrid').addEventListener('click', e=>{ const inf = e.target.closest('[data-info]'); if(inf){ openZoom(+inf.dataset.info); return; } const it = e.target.closest('.item'); if(it) addToDeck(+it.dataset.id); });
$('#dlist-b').addEventListener('click', e=>{ const b = e.target.closest('[data-rm]'); if(b) removeFromDeck(+b.dataset.rm); });
$('#dlist-h').onclick = ()=>{ const b = $('#dlist-h'); b.setAttribute('aria-expanded', b.getAttribute('aria-expanded')!=='true'); };
$('#dkname').addEventListener('input', e=>{ const d = save.decks[editDeck]; if(d){ d.n = e.target.value.slice(0,16) || 'Deck'; persist(); } });
$('#dkmenu').onclick = ()=>{ $('#demenu').hidden = !$('#demenu').hidden; };
document.addEventListener('click', e=>{ if(!e.target.closest('#dkmenu, #demenu')) $('#demenu').hidden = true; });
$('#dkauto').onclick = ()=>{ const d = save.decks[editDeck]; if(!d) return; d.ids = SNAP.autoDeck(save.counts); SND.play('rare'); deckChanged(); if(d.ids.length<DECK_MAX) toast(`Pas assez d'exemplaires pour ${DECK_MAX} cartes.`); };
$('#dkclear').onclick = ()=>{ const d = save.decks[editDeck]; if(d){ d.ids = []; deckChanged(); } };
$('#dkdone').onclick = ()=>{ const d = save.decks[editDeck]; editDeck = null; colSub = 'cards'; if(d && deckReady(d)){ save.sel = 'd:'+save.decks.indexOf(d); persist(); } SND.play('click'); RENDER.collection(); };
$('#dkdel').onclick = async ()=>{
  const d = save.decks[editDeck]; if(!d) return;
  if(!(await ask('Supprimer ce deck ?', `« ${d.n} » sera supprimé. Vos cartes restent dans votre collection.`, 'Supprimer'))) return;
  const i = editDeck; save.decks.splice(i,1); editDeck = null;
  if(save.sel==='d:'+i) save.sel = 'loan:'+d.h; else if(save.sel.startsWith('d:') && +save.sel.slice(2)>i) save.sel = 'd:'+(+save.sel.slice(2)-1);
  persist(); RENDER.collection();
};

/* ---------- fiche carte ---------- */
function openZoom(id, v){
  const c = CARD(id), n = (v ? v.counts : save.counts)[id] || 0;
  $('#zcard').innerHTML = cardHTML(c, {ghost: !v && n===0});
  $('#zdesc').innerHTML = `<h3>${esc(c.name)}</h3><div class="zstats"><span class="c"><i>${c.cost}</i>énergie</span><span class="a"><i>${c.atk}</i>dégâts</span><span class="h"><i>${c.hp}</i>vie</span></div><p class="zf">${esc(c.flav)}</p><p class="hint" style="margin:0">${c.token ? 'Jeton' : v ? `${esc(v.name)} en possède ${n}.` : n ? `${COPY_MAX>1 ? `${n} exemplaire${n>1?'s':''} · ${COPY_MAX} maximum par deck` : 'Une seule fois par deck'}` : 'Vous ne la possédez pas encore.'}</p>`;
  const act = $('#zactions'); act.innerHTML = '';
  if(!v && !c.token){
    if(n===0){ const b = document.createElement('button'); b.className = 'btn'; b.textContent = `Fabriquer · ${CRAFT} cr`; b.disabled = save.lunes < CRAFT; b.onclick = ()=>craft(id); act.appendChild(b); }
    else if(n<COPY_MAX){ const b = document.createElement('button'); b.className = 'btn'; b.textContent = `Fabriquer un 2e · ${CRAFT} cr`; b.disabled = save.lunes < CRAFT; b.onclick = ()=>craft(id); act.appendChild(b); }
    if(spareOf(id)>0 && n>COPY_MAX-1){ const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = `Démonter un exemplaire · +${DISMANTLE} cr`; b.disabled = n<=COPY_MAX && false; b.onclick = ()=>dismantle(id); if(n>COPY_MAX) act.appendChild(b); }
  }
  if(!$('#zoom').open) $('#zoom').showModal();
}
function craft(id){ if(save.lunes < CRAFT || (save.counts[id]||0)>=COPY_MAX) return; addLunes(-CRAFT); save.counts[id] = (save.counts[id]||0)+1; persist(); SND.play('rare'); toast(`${CARD(id).name} fabriquée.`); openZoom(id); if(RENDER[current]) RENDER[current](); }
function dismantle(id){ if((save.counts[id]||0)<=COPY_MAX || spareOf(id)<1) return; save.counts[id]--; addLunes(DISMANTLE); save.st.dm++; bump('dust',1); fixDecks(); persist(); SND.play('coin'); openZoom(id); if(RENDER[current]) RENDER[current](); }
$('#zclose').onclick = ()=>$('#zoom').close();
