/* ============================================================
   ATELIER : modifier les cartes (photo, nom, coût, puissance, capacités, citation)
   Page publiée : enregistré pour tous (db « ja_config/cards », photos dans assets).
   Ailleurs : enregistré dans ce navigateur.
   ============================================================ */
const CFG_KEY = 'justice-arena-config';
let cfg = {cards:{}, heroes:{}}, cfgDb = null, cfgAssets = null, cfgCanEdit = true, cfgShared = false, cfgSaveT = null, cfgSaving = false, cfgAgain = false;
function validFx(fx){
  const segs = fx.split(';').filter(Boolean);
  if(segs.length>2) return false;
  return segs.every(s=>{ const m = fxMatch(s); return m && (m.n==null || (m.n>=-9 && m.n<=20)); });
}
function cleanCfg(x){
  const o = {cards:{}, heroes:{}};
  if(x && x.heroes && typeof x.heroes==='object'){
    for(const k of HERO_KEYS){ const e = x.heroes[k]; if(!e || typeof e!=='object') continue; const r = {};
      if(typeof e.n==='string' && e.n.trim()) r.n = e.n.trim().slice(0,24);
      if(typeof e.t==='string') r.t = e.t.slice(0,40);
      if(typeof e.pn==='string' && e.pn.trim()) r.pn = e.pn.trim().slice(0,30);
      if(e.pc!=null && e.pc!=='' && isFinite(+e.pc)) r.pc = Math.max(0, Math.min(6, Math.round(+e.pc)));
      if(typeof e.pfx==='string'){ const m = hpMatch(e.pfx); if(m && (m.n==null || (m.n>=1 && m.n<=9))) r.pfx = e.pfx; }
      if(safeImg(e.img)) r.img = e.img;
      if(Object.keys(r).length) o.heroes[k] = r; }
  }
  if(x && x.cards && typeof x.cards==='object'){
    for(const k in x.cards){
      const id = +k; if(!(id>=1 && id<=NCARDS)) continue;
      const e = x.cards[k] || {}, r = {};
      if(typeof e.n==='string' && e.n.trim()) r.n = e.n.trim().slice(0,28);
      if(e.c!=null && e.c!=='' && isFinite(+e.c)) r.c = Math.max(0, Math.min(9, Math.round(+e.c)));
      if(e.p!=null && e.p!=='' && isFinite(+e.p)) r.p = Math.max(-9, Math.min(40, Math.round(+e.p)));
      if(typeof e.fx==='string' && (e.fx==='' || validFx(e.fx))) r.fx = e.fx;
      if(typeof e.f==='string') r.f = e.f.slice(0,160);
      if(safeImg(e.img)) r.img = e.img;
      if(Object.keys(r).length) o.cards[id] = r;
    }
  }
  return o;
}
function applyCfg(){
  CARDS.forEach((c,i)=>{
    const b = BASE[i], e = cfg.cards[c.id] || {};
    c.name = e.n || b.n; c.cost = e.c!=null ? e.c : b.c; c.pow = e.p!=null ? e.p : b.p;
    c.fx = e.fx!=null ? e.fx : b.fx; c.flav = e.f!=null ? e.f : b.f; c.img = e.img || '';
    c.rule = c.fx ? fxText(c.fx) : '';
  });
  HERO_KEYS.forEach(k=>{
    const H = HEROES[k], b = BASEH[k], e = (cfg.heroes||{})[k] || {};
    H.n = e.n || b.n; H.t = e.t!=null ? e.t : b.t; H.img = e.img || '';
    H.pw.n = e.pn || b.pn; H.pw.cost = e.pc!=null ? e.pc : b.pc; H.pw.fx = e.pfx || b.pfx;
    const m = hpMatch(H.pw.fx); if(m){ H.pw.txt = m.txt; H.pw.target = m.target; }
  });
  SNAP.resetFx();
}
function refreshViews(){
  updateCount();
  if(!$('#view-album').hidden) renderAlbum();
  if(!$('#view-duel').hidden){ if(duel) renderDuel(); else renderDuelSetup(); }
  if(!$('#view-community').hidden) renderCommunity();
}
try{ const s = localStorage.getItem(CFG_KEY); if(s){ cfg = cleanCfg(JSON.parse(s)); applyCfg(); refreshViews(); } }catch(e){}

function queueCfgSave(){ clearTimeout(cfgSaveT); cfgSaveT = setTimeout(saveCfg, 600); }
async function saveCfg(){
  try{ localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }catch(e){}
  if(!cfgShared) return;
  if(cfgSaving){ cfgAgain = true; return; }
  cfgSaving = true;
  try{ await cfgDb.collection('ja_config').doc('cards').set(JSON.parse(JSON.stringify(cfg))); }
  catch(e){ toast("Impossible d'enregistrer les modifications pour le moment."); }
  cfgSaving = false;
  if(cfgAgain){ cfgAgain = false; saveCfg(); }
}
(async ()=>{
  try{
    if(!window.claude || !window.claude.use) return;
    const d = await window.claude.use('db'); if(!d) return;
    cfgDb = d; cfgShared = true;
    cfgAssets = await window.claude.use('assets');
    cfgCanEdit = !!cfgAssets;
    if(!$('#view-atelier').hidden) renderAtelier();
    d.collection('ja_config').doc('cards').onSnapshot(snap=>{
      if(cfgSaving || cfgSaveT && document.activeElement && document.activeElement.closest && document.activeElement.closest('#atable')) return;
      cfg = cleanCfg(snap.exists ? snap.data() : null);
      try{ localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }catch(e){}
      applyCfg(); refreshViews();
      if(!$('#view-atelier').hidden && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#atable'))) renderAtelier();
    }, ()=>{});
  }catch(e){}
})();

/* ---------- interface ---------- */
const FXOPTS = FXT.filter(t=>t[0]!=='R:tokElse:62' || true);
function slotOf(seg){ const m = seg ? fxMatch(seg) : null; return m ? {pat:m.pat, n:m.n} : {pat:'', n:null}; }
function fxSelect(slot, i, dis){
  const opts = `<option value="">Aucune capacité</option>` + FXOPTS.map(([p,t])=>`<option value="${p}" ${p===slot.pat?'selected':''}>${esc(t)}</option>`).join('');
  const hasN = slot.pat.split(':').includes('N');
  return `<div class="ab"><select data-slot="${i}" aria-label="Capacité ${i+1}" ${dis}>${opts}</select><input type="number" class="num" data-n="${i}" value="${hasN ? slot.n : ''}" ${hasN?'':'hidden'} aria-label="Valeur N" ${dis}></div>`;
}
function rowHTML(c){
  const dis = cfgCanEdit ? '' : 'disabled', segs = (c.fx||'').split(';').filter(Boolean);
  const s1 = slotOf(segs[0]), s2 = slotOf(segs[1]), mod = !!cfg.cards[c.id];
  return `<div class="arow${mod?' mod':''}" data-id="${c.id}">
    <label class="aimg" data-img="${c.id}" title="${cfgCanEdit?'Importer une photo (cliquer ou glisser une image ici)':''}">${artC(c)}<span class="ah">${cfgCanEdit?(c.img?'Changer la photo':'Importer une photo'):'Illustration'}</span></label>
    <div class="af">
      <div class="l1"><input class="an" value="${esc(c.name)}" maxlength="28" aria-label="Nom" ${dis}>
        <label>Coût <input type="number" class="num" data-f="c" min="0" max="9" value="${c.cost}" ${dis}></label>
        <label>Puissance <input type="number" class="num" data-f="p" min="-9" max="40" value="${c.pow}" ${dis}></label>
        <span class="tag">${c.cls ? '★ '+esc(HEROES[c.cls].n) : esc(c.type)}</span></div>
      ${fxSelect(s1,0,dis)}${fxSelect(s2,1,dis)}
      <p class="prev">${ruleHTML(c.rule)}</p>
      <input class="fl" value="${esc(c.flav)}" maxlength="160" placeholder="Citation" aria-label="Citation" ${dis}>
    </div>
    <div class="aact">${cfgCanEdit?`${c.img?'<button class="btn ghost sm" data-noimg="1">Retirer la photo</button>':''}${mod?'<button class="btn ghost sm" data-rowreset="1">Annuler les changements</button>':''}`:''}</div>
  </div>`;
}
function heroRowHTML(k){
  const H = HEROES[k], dis = cfgCanEdit ? '' : 'disabled', m = hpMatch(H.pw.fx) || {pat:'', n:null}, mod = !!(cfg.heroes||{})[k];
  const opts = HPT.map(t=>`<option value="${t[0]}" ${t[0]===m.pat?'selected':''}>${esc(t[1])}</option>`).join('');
  const hasN = m.pat.split(':').includes('N');
  return `<div class="arow hrow${mod?' mod':''}" data-hero="${k}">
    <label class="aimg wide" data-himg="${k}" title="${cfgCanEdit?'Importer une photo du héros':''}">${heroArtC(k)}<span class="ah">${cfgCanEdit?(H.img?'Changer la photo':'Importer une photo'):'Portrait'}</span></label>
    <div class="af">
      <div class="l1"><input class="an" data-h="n" value="${esc(H.n)}" maxlength="24" aria-label="Nom du héros" ${dis}><span class="tag">Héros · ★ ${esc(CARD(H.leg).name)}</span></div>
      <input class="fl" data-h="t" value="${esc(H.t)}" maxlength="40" placeholder="Titre (ex. Le Chevalier noir)" aria-label="Titre" ${dis}>
      <div class="l1"><input data-h="pn" value="${esc(H.pw.n)}" maxlength="30" aria-label="Nom de la compétence" style="flex:1;min-width:160px" ${dis}><label>Coût <input type="number" class="num" data-h="pc" min="0" max="6" value="${H.pw.cost}" ${dis}></label></div>
      <div class="ab"><select data-h="pfx" aria-label="Effet de la compétence" ${dis}>${opts}</select><input type="number" class="num" data-h="pn2" value="${hasN?m.n:''}" ${hasN?'':'hidden'} min="1" max="9" aria-label="Valeur N" ${dis}></div>
      <p class="prev"><span class="kw">${esc(H.pw.n)} (${H.pw.cost} énergie) :</span> ${esc(H.pw.txt)}</p>
    </div>
    <div class="aact">${cfgCanEdit && mod?'<button class="btn ghost sm" data-hreset="1">Annuler les changements</button>':''}${cfgCanEdit && H.img?'<button class="btn ghost sm" data-hnoimg="1">Retirer la photo</button>':''}</div>
  </div>`;
}
function readHero(row){
  const k = row.dataset.hero, b = BASEH[k], e = {}, v = s => row.querySelector(`[data-h="${s}"]`);
  const n = v('n').value.trim(); if(n && n!==b.n) e.n = n;
  if(v('t').value!==b.t) e.t = v('t').value;
  const pn = v('pn').value.trim(); if(pn && pn!==b.pn) e.pn = pn;
  if(v('pc').value!=='' && +v('pc').value!==b.pc) e.pc = +v('pc').value;
  const pat = v('pfx').value, nn = Math.max(1, Math.min(9, Math.round(+v('pn2').value || 1)));
  const fx = pat.split(':').map(x=>x==='N' ? String(nn) : x).join(':'); if(fx!==b.pfx) e.pfx = fx;
  const old = (cfg.heroes||{})[k]; if(old && old.img) e.img = old.img;
  return e;
}
function commitHero(row){
  const k = row.dataset.hero, e = readHero(row);
  cfg.heroes = cfg.heroes || {}; if(Object.keys(e).length) cfg.heroes[k] = e; else delete cfg.heroes[k];
  cfg = cleanCfg(cfg); applyCfg(); queueCfgSave();
  const H = HEROES[k]; row.querySelector('.prev').innerHTML = `<span class="kw">${esc(H.pw.n)} (${H.pw.cost} énergie) :</span> ${esc(H.pw.txt)}`;
  row.classList.toggle('mod', !!cfg.heroes[k]);
}
function renderAtelier(){
  $('#anote').textContent = !cfgCanEdit ? "Seuls l'auteur de la page et les éditeurs peuvent modifier les cartes. Vous voyez la version actuelle."
    : cfgShared ? 'Chaque modification est enregistrée pour tous les joueurs. Cliquez sur une illustration ou glissez une image dessus pour importer une photo. Les capacités se choisissent dans les listes : le texte et le jeu suivent.'
    : 'Modifications enregistrées dans ce navigateur. Sur la page publiée, elles seront partagées avec tous les joueurs.';
  $('#areset').hidden = !cfgCanEdit;
  const q = norm($('#aq').value.trim());
  const heroes = q ? HERO_KEYS.filter(k=>norm(HEROES[k].n).includes(q) || norm(BASEH[k].n).includes(q)) : HERO_KEYS;
  $('#atable').innerHTML = (heroes.length ? '<h2 class="sec" style="margin:6px 0 0">Héros</h2>' + heroes.map(heroRowHTML).join('') : '') + '<h2 class="sec" style="margin:14px 0 0">Cartes</h2>' + CARDS.filter(c=>!q || norm(c.name).includes(q) || norm(BASE[c.id-1].n).includes(q)).map(rowHTML).join('') || '<p class="empty">Aucune carte trouvée.</p>';
}
$('#aq').addEventListener('input', renderAtelier);

function readRow(row){
  const id = +row.dataset.id, b = BASE[id-1], e = {};
  const n = row.querySelector('.an').value.trim(); if(n && n!==b.n) e.n = n.slice(0,28);
  const cv = row.querySelector('[data-f="c"]').value, pv = row.querySelector('[data-f="p"]').value;
  if(cv!=='' && +cv!==b.c) e.c = +cv; if(pv!=='' && +pv!==b.p) e.p = +pv;
  const segs = [0,1].map(i=>{ const p = row.querySelector(`[data-slot="${i}"]`).value; if(!p) return ''; const ni = row.querySelector(`[data-n="${i}"]`); return p.split(':').map(x=>x==='N' ? String(Math.max(-9,Math.min(20,Math.round(+ni.value||1)))) : x).join(':'); }).filter(Boolean);
  const fx = segs.join(';'); if(fx!==b.fx) e.fx = fx;
  const fl = row.querySelector('.fl').value; if(fl!==b.f) e.f = fl.slice(0,160);
  const old = cfg.cards[id]; if(old && old.img) e.img = old.img;
  return e;
}
function commitRow(row){
  const id = +row.dataset.id, e = readRow(row);
  if(Object.keys(e).length) cfg.cards[id] = e; else delete cfg.cards[id];
  cfg = cleanCfg(cfg); applyCfg(); queueCfgSave();
  const c = CARDS[id-1];
  row.querySelector('.prev').innerHTML = ruleHTML(c.rule);
  row.classList.toggle('mod', !!cfg.cards[id]);
}
$('#atable').addEventListener('input', e=>{
  const hrow = e.target.closest('.hrow');
  if(hrow){ if(!cfgCanEdit) return; if(e.target.matches('[data-h="pfx"]')){ const ni = hrow.querySelector('[data-h="pn2"]'), hasN = e.target.value.split(':').includes('N'); ni.hidden = !hasN; if(hasN && ni.value==='') ni.value = 1; } commitHero(hrow); return; }
  const row = e.target.closest('.arow'); if(!row || !cfgCanEdit) return;
  if(e.target.matches('[data-slot]')){
    const i = e.target.dataset.slot, ni = row.querySelector(`[data-n="${i}"]`), hasN = e.target.value.split(':').includes('N');
    ni.hidden = !hasN; if(hasN && ni.value==='') ni.value = 1;
  }
  commitRow(row);
});
$('#atable').addEventListener('change', e=>{ if(e.target.closest('.hrow')){ refreshViews(); return; } const row = e.target.closest('.arow:not(.hrow)'); if(row && cfgCanEdit && e.target.matches('.an,.num,.fl')){ refreshViews(); row.querySelector('.aimg').innerHTML = artC(CARDS[+row.dataset.id-1]) + `<span class="ah">${CARDS[+row.dataset.id-1].img?'Changer la photo':'Importer une photo'}</span>`; } });
$('#atable').addEventListener('click', e=>{
  const hrow = e.target.closest('.hrow');
  if(hrow){ if(!cfgCanEdit) return; const k = hrow.dataset.hero;
    if(e.target.closest('[data-himg]')){ e.preventDefault(); pickFor = 'h:'+k; $('#afile').value = ''; $('#afile').click(); return; }
    if(e.target.closest('[data-hreset]')){ const img = cfg.heroes[k] && cfg.heroes[k].img; delete cfg.heroes[k]; if(img) cfg.heroes[k] = {img}; applyCfg(); queueCfgSave(); hrow.outerHTML = heroRowHTML(k); refreshViews(); return; }
    if(e.target.closest('[data-hnoimg]')){ if(cfg.heroes[k]){ delete cfg.heroes[k].img; if(!Object.keys(cfg.heroes[k]).length) delete cfg.heroes[k]; } applyCfg(); queueCfgSave(); hrow.outerHTML = heroRowHTML(k); refreshViews(); return; }
    return; }
  const row = e.target.closest('.arow'); if(!row || !cfgCanEdit) return;
  const id = +row.dataset.id;
  if(e.target.closest('[data-img]')){ e.preventDefault(); pickFor = id; $('#afile').value = ''; $('#afile').click(); return; }
  if(e.target.closest('[data-noimg]')){ if(cfg.cards[id]){ delete cfg.cards[id].img; if(!Object.keys(cfg.cards[id]).length) delete cfg.cards[id]; } applyCfg(); queueCfgSave(); row.outerHTML = rowHTML(CARDS[id-1]); refreshViews(); return; }
  if(e.target.closest('[data-rowreset]')){ const img = cfg.cards[id] && cfg.cards[id].img; delete cfg.cards[id]; if(img) cfg.cards[id] = {img}; applyCfg(); queueCfgSave(); row.outerHTML = rowHTML(CARDS[id-1]); refreshViews(); return; }
});
let pickFor = null;
$('#afile').addEventListener('change', e=>{ const f = e.target.files && e.target.files[0]; if(f && pickFor!=null) importImage(pickFor, f); });
$('#atable').addEventListener('dragover', e=>{ const z = e.target.closest('.aimg'); if(z && cfgCanEdit){ e.preventDefault(); z.classList.add('drag'); } });
$('#atable').addEventListener('dragleave', e=>{ const z = e.target.closest('.aimg'); if(z) z.classList.remove('drag'); });
$('#atable').addEventListener('drop', e=>{ const z = e.target.closest('.aimg'); if(!z || !cfgCanEdit) return; e.preventDefault(); z.classList.remove('drag'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if(f) importImage(z.dataset.himg ? 'h:'+z.dataset.himg : +z.dataset.img, f); });

function shrink(file, max, q){
  return new Promise((res, rej)=>{
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = ()=>{ const k = Math.min(1, max/Math.max(im.width, im.height)), w = Math.round(im.width*k), h = Math.round(im.height*k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im,0,0,w,h); URL.revokeObjectURL(url);
      cv.toBlob(b=> b ? res({blob:b, data: cfgShared ? null : cv.toDataURL('image/jpeg', q)}) : rej(new Error('image')), 'image/jpeg', q); };
    im.onerror = ()=>{ URL.revokeObjectURL(url); rej(new Error('image')); };
    im.src = url;
  });
}
async function importImage(id, file){
  if(!/^image\//.test(file.type)){ toast('Choisissez un fichier image (JPEG, PNG, WebP).'); return; }
  const isH = typeof id==='string' && id.startsWith('h:'), hk = isH ? id.slice(2) : null;
  const z = document.querySelector(isH ? `.aimg[data-himg="${hk}"]` : `.aimg[data-img="${id}"]`); if(z) z.classList.add('busy');
  try{
    let src;
    if(cfgShared){
      const r = await shrink(file, 900, .86);
      const up = await cfgAssets.upload(r.blob);
      src = '/_blob/' + up.id;
      if(!safeImg(src)) throw new Error('url');
    } else {
      const r = await shrink(file, 480, .8); src = r.data;
    }
    if(isH){
      cfg.heroes = cfg.heroes || {}; cfg.heroes[hk] = Object.assign(cfg.heroes[hk] || {}, {img: src});
      cfg = cleanCfg(cfg); applyCfg(); queueCfgSave(); SND.play('rare');
      const row = document.querySelector(`.hrow[data-hero="${hk}"]`); if(row) row.outerHTML = heroRowHTML(hk);
      refreshViews(); toast(`Photo ajoutée à ${HEROES[hk].n}.`); return;
    }
    cfg.cards[id] = Object.assign(cfg.cards[id] || {}, {img: src});
    cfg = cleanCfg(cfg); applyCfg(); queueCfgSave(); SND.play('rare');
    const row = document.querySelector(`.arow[data-id="${id}"]`); if(row) row.outerHTML = rowHTML(CARDS[id-1]);
    refreshViews(); toast(`Photo ajoutée à ${CARDS[id-1].name}.`);
  }catch(err){
    if(z) z.classList.remove('busy');
    toast(err && err.message && err.code ? err.message : "Impossible d'importer cette image.");
  }
}
$('#areset').onclick = async ()=>{
  if(!cfgCanEdit) return;
  if(!(await ask('Tout remettre comme à l\'origine ?', 'Les héros et toutes les cartes (noms, coûts, puissances, capacités, citations, photos) reviennent à leur version de départ, pour tous les joueurs.', 'Tout remettre'))) return;
  cfg = {cards:{}, heroes:{}}; applyCfg(); queueCfgSave(); renderAtelier(); refreshViews();
};
