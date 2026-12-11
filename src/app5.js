/* ============================================================
   PARTAGE : collections, échanges (capacité db, page publiée)
   ============================================================ */
let db = null, myId = null, canWrite = null, players = [], offersDocs = {}, acceptsDocs = {}, gotOff = false, gotAcc = false;
let syncTimer = null, syncing = false, syncAgain = false, procBusy = false, subTab = 'players';
const cleanOffer = o => (o && typeof o.oid==='string' && Number.isInteger(o.give) && Number.isInteger(o.want) && o.give>=1 && o.give<=NCARDS && o.want>=1 && o.want<=NCARDS && !CARDS[o.give-1].cls && !CARDS[o.want-1].cls) ? {oid:o.oid.slice(0,24), give:o.give, want:o.want, t:+o.t||0} : null;
function myOfferList(){ const d = myId && offersDocs[myId]; return d && Array.isArray(d.list) ? d.list.map(cleanOffer).filter(Boolean) : []; }
function myAccList(){ const d = myId && acceptsDocs[myId]; return d && Array.isArray(d.list) ? d.list.filter(r=>r && typeof r.oid==='string') : []; }

function queueSync(){
  if(!db || !myId || !save.name || canWrite===false) return;
  clearTimeout(syncTimer); syncTimer = setTimeout(runSync, 700);
}
async function runSync(){
  if(syncing){ syncAgain = true; return; }
  syncing = true;
  try{
    await db.collection('ja_collections').doc(myId).set(JSON.parse(JSON.stringify({
      name: save.name, counts: save.counts, opened: save.opened||0, updatedAt: save.updatedAt || Date.now(),
      lunes: save.lunes, daily: save.daily, q: save.q, ach: save.ach, st: save.st, decks: save.decks, ds: save.ds, proc: save.proc, rank: save.rank, backup: save.backup
    })));
  }catch(e){ if(e && e.code==='invalid_argument'){ canWrite = false; renderCommunity(); } }
  syncing = false;
  if(syncAgain){ syncAgain = false; runSync(); }
}
function toPlayer(d){
  const x = d.data() || {}, counts = sanitizeCounts(x.counts);
  return {id:d.id, name:String(x.name||'').slice(0,20)||'Sans nom', counts, opened:Math.max(0,Math.floor(+x.opened||0)), updatedAt:+x.updatedAt||0, owned:Object.keys(counts).length};
}
function reconcile(r){
  const localEmpty = !(save.opened>0) && !Object.keys(save.counts).length;
  const ru = r ? (+r.updatedAt||0) : 0;
  if(r && (localEmpty || ru > (save.updatedAt||0))){
    const nm = String(r.name||save.name||'').slice(0,20);
    save = normalize(r); save.name = nm; persistLocal();
  } else if(save.name && (!r || (save.updatedAt||0) > ru)){
    queueSync();
  }
  updateCount(); updateWallet(); updateBadge(); refreshWho();
  const d = $('#welcome'); if(save.name && d.open) d.close();
}
function onPlayers(){
  $('#cmcount').textContent = players.length || '';
  if(viewing){ const p = players.find(x=>x.id===viewing.id); if(p) viewing = p; if(!$('#view-album').hidden) renderAlbum(); }
  if(!$('#view-community').hidden) renderCommunity();
}
function readDocs(snap){ const o = {}; snap.docs.forEach(d=>{ o[d.id] = d.data() || {}; }); return o; }
const settled = snap => !(snap.metadata && snap.metadata.fromCache===true);
const netReady = (async ()=>{
  try{
    if(!window.claude || !window.claude.use) return;
    const [d,u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if(!d) return;
    db = d;
    if(u){ myId = await u.id(); canWrite = await u.can('data.write'); }
    if(myId){
      try{ const snap = await db.collection('ja_collections').doc(myId).get(); reconcile(snap.exists ? snap.data() : null); }catch(e){}
    }
    try{
      db.collection('ja_collections').limit(500).onSnapshot(snap=>{
        players = snap.docs.map(toPlayer).sort((a,b)=>b.owned-a.owned || b.updatedAt-a.updatedAt);
        onPlayers();
      }, ()=>{ players = []; renderCommunity(); });
      db.collection('ja_offers').limit(300).onSnapshot(snap=>{ offersDocs = readDocs(snap); if(settled(snap)) gotOff = true; tradesChanged(); }, ()=>{});
      db.collection('ja_accepts').limit(300).onSnapshot(snap=>{ acceptsDocs = readDocs(snap); if(settled(snap)) gotAcc = true; tradesChanged(); }, ()=>{});
    }catch(e){}
  }catch(e){}
})().then(()=>{ renderCommunity(); });
function tradesChanged(){ processTrades(); if(!$('#view-community').hidden && subTab==='trades') renderTrades(); }

function refreshWho(){
  const w = $('#whoami');
  if(save.name){ w.hidden = false; w.innerHTML = `Collection de <b>${esc(save.name)}</b>`; } else { w.hidden = true; }
}
function setupWelcome(){
  refreshWho();
  if(save.name) return;
  const dlg = $('#welcome'), form = $('#wform'), input = $('#wname'), err = $('#werr');
  if(db && myId && canWrite!==false) $('#wsub').textContent = 'Choisissez un nom. Les autres visiteurs verront votre collection sous ce nom.';
  dlg.addEventListener('cancel', e=>e.preventDefault());
  dlg.showModal();
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const v = input.value.trim();
    if(!v){ err.textContent = 'Entrez un nom pour continuer.'; input.focus(); return; }
    save.name = v.slice(0,20); persist(); refreshWho();
    dlg.close();
  });
  setTimeout(()=>input.focus(), 50);
}

/* ---------- Communauté ---------- */
function renderCommunity(){
  $('#sub-players').setAttribute('aria-pressed', subTab==='players'); $('#sub-trades').setAttribute('aria-pressed', subTab==='trades');
  $('#cm-players').hidden = subTab!=='players'; $('#cm-trades').hidden = subTab!=='trades';
  if(subTab==='trades') return renderTrades();
  const box = $('#cmlist'), note = $('#cmnote');
  $('#cmsub').textContent = players.length ? `${players.length} joueur${players.length>1?'s':''}` : '';
  note.hidden = true;
  if(!db){ box.innerHTML = '<p class="empty">Les collections partagées ne sont pas disponibles ici. Ouvrez la page depuis son lien claude.ai, en étant connecté, pour voir les autres joueurs.</p>'; return; }
  if(canWrite===false){ note.hidden = false; note.textContent = "Vous pouvez voir les collections des autres, mais la vôtre n'est pas partagée. Demandez à l'auteur de la page un accès Contributeur."; }
  if(!players.length){ box.innerHTML = '<p class="empty">Aucune collection partagée pour le moment. Ouvrez un booster pour apparaître ici.</p>'; return; }
  box.innerHTML = players.map(p=>{
    const pct = Math.round(p.owned/NCARDS*100);
    const rare = `${p.opened} booster${p.opened>1?'s':''} ouvert${p.opened>1?'s':''}`;
    return `<button class="prow${p.id===myId?' me':''}" data-id="${esc(p.id)}"><span class="pname">${esc(p.name)}${p.id===myId?' (vous)':''}</span><span class="pown">${p.owned} sur ${NCARDS}</span><span class="pbar"><i style="width:${pct}%"></i></span><span class="prare">${esc(rare)}</span></button>`;
  }).join('');
}
$('#cmlist').addEventListener('click', e=>{
  const b = e.target.closest('.prow'); if(!b) return;
  viewing = b.dataset.id===myId ? null : (players.find(p=>p.id===b.dataset.id) || null);
  showTab('album');
});
$('#sub-players').onclick = ()=>{ subTab = 'players'; renderCommunity(); };
$('#sub-trades').onclick = ()=>{ subTab = 'trades'; renderCommunity(); };

/* ---------- Échanges ---------- */
const cname = id => CARDS[id-1].name;
function mini(id){ return `<div class="oc" data-zoom="${id}">${cardHTML(CARDS[id-1])}</div>`; }
function opt(c, suffix){ return `<option value="${c.id}">${esc(c.name)} (coût ${c.cost})${suffix||''}</option>`; }
function renderTrades(){
  const form = $('#nform'), msg = $('#nmsg');
  if(!db || !myId){
    form.hidden = true; msg.textContent = 'Les échanges ne sont disponibles que sur la page publiée, en étant connecté.';
    $('#myoffers').innerHTML = ''; $('#alloffers').innerHTML = ''; return;
  }
  const mine = myOfferList();
  form.hidden = canWrite===false;
  msg.textContent = canWrite===false ? "Votre accès ne permet pas d'échanger. Demandez un accès Contributeur à l'auteur de la page." : (mine.length>=4 ? 'Vous avez atteint 4 offres ouvertes. Annulez-en une pour en publier une autre.' : '');
  const givable = CARDS.filter(c=>!c.cls && spareOf(c.id)>0);
  const gsel = $('#ngive'), prevG = gsel.value;
  gsel.innerHTML = givable.length ? givable.map(c=>opt(c, ` ×${spareOf(c.id)} en trop`)).join('') : '<option value="">Aucun doublon disponible</option>';
  if(givable.some(c=>String(c.id)===prevG)) gsel.value = prevG;
  fillWant();
  $('#npost').disabled = !givable.length || mine.length>=4 || canWrite===false;
  $('#myoffers').innerHTML = mine.length ? mine.map(o=>`<div class="offer">${mini(o.give)}<span class="ar" aria-hidden="true">⇄</span>${mini(o.want)}<div class="ot"><b>Vous donnez ${esc(cname(o.give))}</b><span>contre ${esc(cname(o.want))}</span></div><div class="ob"><button class="btn ghost sm" data-cancel="${esc(o.oid)}">Annuler</button></div></div>`).join('') : '<p class="hint" style="text-align:left">Aucune offre ouverte.</p>';
  const accepted = new Set(myAccList().map(r=>r.oid));
  const others = [];
  for(const uid in offersDocs){ if(uid===myId) continue; const d = offersDocs[uid]; (Array.isArray(d.list)?d.list:[]).map(cleanOffer).filter(Boolean).forEach(o=>{ if(!accepted.has(o.oid)) others.push({uid, name:String(d.name||'Joueur').slice(0,20), o}); }); }
  $('#alloffers').innerHTML = others.length ? others.map(({uid,name,o})=>{
    const can = canWrite!==false && spareOf(o.want)>=1, own = (save.counts[o.give]||0)>0;
    return `<div class="offer">${mini(o.give)}<span class="ar" aria-hidden="true">⇄</span>${mini(o.want)}<div class="ot"><b>${esc(name)} donne ${esc(cname(o.give))}</b><span>contre ${esc(cname(o.want))}${own?' · vous l\'avez déjà':' · nouvelle pour vous'}</span><span>${can?'Vous avez un doublon à donner.':'Il vous faut un doublon de cette carte.'}</span></div><div class="ob"><button class="btn sm" data-accept="${esc(uid)}|${esc(o.oid)}" ${can?'':'disabled'}>Accepter</button></div></div>`;
  }).join('') : '<p class="hint" style="text-align:left">Aucune offre des autres joueurs pour le moment.</p>';
  const pend = myAccList().filter(r=>!r.done);
  if(pend.length) $('#alloffers').insertAdjacentHTML('afterbegin', `<p class="cmnote">${pend.length} échange${pend.length>1?'s':''} en attente de confirmation par l'autre joueur.</p>`);
}
function fillWant(){
  const g = +$('#ngive').value, sel = $('#nwant'), prev = sel.value;
  if(!g){ sel.innerHTML = '<option value="">—</option>'; return; }
  const miss = CARDS.filter(c=>!c.cls && !(save.counts[c.id]>0) && !myOfferList().some(o=>o.want===c.id && o.give===g));
  sel.innerHTML = miss.length ? miss.map(c=>opt(c)).join('') : '<option value="">Vous avez déjà toutes les cartes</option>';
  if(miss.some(c=>String(c.id)===prev)) sel.value = prev;
  $('#npost').disabled = !miss.length || !CARDS.some(c=>spareOf(c.id)>0) || myOfferList().length>=4 || canWrite===false;
}
$('#ngive').onchange = fillWant;
async function writeOffers(list, resolved){
  const rs = {}; Object.keys(resolved||{}).slice(-40).forEach(k=>{ rs[k] = resolved[k]; });
  const doc = {name: save.name, list, resolved: rs};
  await db.collection('ja_offers').doc(myId).set(JSON.parse(JSON.stringify(doc)));
  offersDocs[myId] = doc;
}
async function writeAccepts(list){
  const doc = {name: save.name, list: list.slice(-20)};
  await db.collection('ja_accepts').doc(myId).set(JSON.parse(JSON.stringify(doc)));
  acceptsDocs[myId] = doc;
}
$('#npost').onclick = async ()=>{
  const g = +$('#ngive').value, w = +$('#nwant').value, mine = myOfferList();
  if(!g || !w || mine.length>=4 || spareOf(g)<1 || save.counts[w]>0 || CARDS[g-1].cls || CARDS[w-1].cls) return;
  const o = {oid: Date.now().toString(36)+Math.random().toString(36).slice(2,6), give:g, want:w, t:Date.now()};
  try{ await writeOffers(mine.concat([o]), (offersDocs[myId]||{}).resolved||{}); }catch(e){ toast("Impossible de publier l'offre pour le moment."); return; }
  bump('offer',1); persist(); SND.play('coin'); toast('Offre publiée.'); renderTrades();
};
$('#myoffers').addEventListener('click', async e=>{
  const b = e.target.closest('[data-cancel]'); if(b){
    const mine = myOfferList().filter(o=>o.oid!==b.dataset.cancel);
    try{ await writeOffers(mine, (offersDocs[myId]||{}).resolved||{}); }catch(err){ toast("Impossible d'annuler pour le moment."); return; }
    SND.play('click'); renderTrades(); return;
  }
  const z = e.target.closest('[data-zoom]'); if(z) openZoom(+z.dataset.zoom, null);
});
$('#alloffers').addEventListener('click', e=>{
  const b = e.target.closest('[data-accept]'); if(b){ const [uid,oid] = b.dataset.accept.split('|'); acceptOffer(uid,oid); return; }
  const z = e.target.closest('[data-zoom]'); if(z) openZoom(+z.dataset.zoom, {counts:{}, name:'—'});
});
async function acceptOffer(uid, oid){
  if(!db || !myId || canWrite===false) return;
  const d = offersDocs[uid], o = d && (Array.isArray(d.list)?d.list:[]).map(cleanOffer).filter(Boolean).find(x=>x.oid===oid);
  if(!o){ toast("Cette offre n'est plus disponible."); renderTrades(); return; }
  if(myAccList().some(r=>r.oid===oid)) return;
  if(spareOf(o.want)<1){ toast("Il vous faut un doublon de "+cname(o.want)+" pour accepter."); SND.play('deny'); return; }
  const rec = {oid, from:uid, give:o.give, want:o.want, t:Date.now(), done:0};
  try{ await writeAccepts(myAccList().concat([rec])); }catch(err){ toast("Impossible d'accepter pour le moment."); return; }
  save.counts[o.want]--; if(!save.counts[o.want]) delete save.counts[o.want];
  save.counts[o.give] = (save.counts[o.give]||0)+1;
  fixDecks(); persist(); SND.play('rare'); toast(`Vous recevez ${cname(o.give)}. Échange en attente de confirmation.`); renderTrades();
}
function processTrades(){
  if(!db || !myId || !gotOff || !gotAcc || procBusy || canWrite===false) return;
  procBusy = true;
  (async()=>{
    try{
      let changed = false, offChanged = false, accChanged = false;
      const resolved = Object.assign({}, (offersDocs[myId]||{}).resolved||{});
      let list = myOfferList();
      /* en tant que donneur : conclure les échanges acceptés par d'autres */
      const byOid = {};
      for(const uid in acceptsDocs){ if(uid===myId) continue; (Array.isArray(acceptsDocs[uid].list)?acceptsDocs[uid].list:[]).forEach(r=>{ if(r && r.from===myId) (byOid[r.oid] = byOid[r.oid]||[]).push(Object.assign({uid}, r)); }); }
      for(const oid in byOid){
        if(resolved[oid]) continue;
        const o = list.find(x=>x.oid===oid); if(!o) continue;
        const recs = byOid[oid].filter(r=>r.give===o.give && r.want===o.want).sort((a,b)=>(a.t-b.t) || (a.uid<b.uid?-1:1));
        if(!recs.length) continue;
        const w = recs[0], again = save.proc.includes(oid);
        if(again){ resolved[oid] = w.uid; }
        else if((save.counts[o.give]||0)>=1){
          save.counts[o.give]--; if(!save.counts[o.give]) delete save.counts[o.give];
          save.counts[o.want] = (save.counts[o.want]||0)+1; save.st.tr++; save.proc.push(oid); save.proc = save.proc.slice(-60);
          resolved[oid] = w.uid; changed = true;
          toast(`Échange conclu : vous recevez ${cname(o.want)}.`); SND.play('rare');
        } else { resolved[oid] = 'fail'; }
        list = list.filter(x=>x.oid!==oid); offChanged = true;
      }
      /* en tant qu'accepteur : confirmer ou rembourser */
      const acc = myAccList().map(r=>Object.assign({}, r));
      acc.forEach(r=>{
        if(r.done) return;
        const od = offersDocs[r.from], res = od && od.resolved && od.resolved[r.oid];
        const refund = ()=>{
          if((save.counts[r.give]||0)>0){ save.counts[r.give]--; if(!save.counts[r.give]) delete save.counts[r.give]; }
          save.counts[r.want] = (save.counts[r.want]||0)+1; r.done = 2; accChanged = true; changed = true;
          toast("Un échange n'a pas abouti : votre carte vous est rendue.");
        };
        if(res===myId){ r.done = 1; accChanged = true; save.st.tr++; changed = true; toast('Échange confirmé.'); SND.play('coin'); }
        else if(res){ refund(); }
        else if(Date.now()-r.t>15000){ const there = od && (Array.isArray(od.list)?od.list:[]).some(x=>x && x.oid===r.oid); if(!there) refund(); }
      });
      const keep = acc.filter(r=>!r.done || Date.now()-r.t < 86400000);
      if(keep.length!==acc.length) accChanged = true;
      if(offChanged) await writeOffers(list, resolved);
      if(accChanged) await writeAccepts(keep);
      if(changed){ fixDecks(); persist(); if(!$('#view-album').hidden) renderAlbum(); }
      if(offChanged || accChanged || changed){ if(!$('#view-community').hidden && subTab==='trades') renderTrades(); }
    }catch(e){}
    procBusy = false;
  })();
}

/* ---------- Démarrage ---------- */
refreshSndBtn(); updateWallet(); updateCount(); ensureQuests(); updateBadge(); renderBoosterView();
(async function start(){
  await Promise.race([netReady, new Promise(r=>setTimeout(r,2500))]);
  setupWelcome(); updateBadge(); renderBoosterView();
})();
