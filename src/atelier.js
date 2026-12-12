/* ============================================================
   ATELIER : photos, noms, coût, dégâts, vie, citation ; héros
   Page publiée sur claude.ai : enregistré pour tous (db « ja_config/cards2 », photos dans assets).
   Ailleurs (GitHub, application installée) : enregistré dans ce navigateur.
   Export / Import : un fichier JSON avec les photos incluses, pour passer de l'un à l'autre.
   ============================================================ */
const CFG_KEY = 'justice-arena-config-v2', CFG_DOC = 'cards2';
let cfg = {cards:{}, heroes:{}}, cfgDb = null, cfgAssets = null, cfgCanEdit = true, cfgShared = false, cfgSaveT = null, cfgSaving = false, cfgAgain = false;
const num = (v,min,max) => (v!=null && v!=='' && isFinite(+v)) ? Math.max(min, Math.min(max, Math.round(+v))) : null;
function cleanCfg(x){
  const o = {cards:{}, heroes:{}};
  if(x && x.heroes && typeof x.heroes==='object'){
    for(const k of HERO_KEYS){ const e = x.heroes[k]; if(!e || typeof e!=='object') continue; const r = {};
      if(typeof e.n==='string' && e.n.trim()) r.n = e.n.trim().slice(0,24);
      if(typeof e.t==='string') r.t = e.t.slice(0,40);
      if(typeof e.pn==='string' && e.pn.trim()) r.pn = e.pn.trim().slice(0,30);
      const pc = num(e.pc,0,6); if(pc!=null) r.pc = pc;
      if(typeof e.pfx==='string'){ const m = hpMatch(e.pfx); if(m && (m.n==null || (m.n>=1 && m.n<=9))) r.pfx = e.pfx; }
      if(safeImg(e.img)) r.img = e.img;
      if(safeImg(e.pimg)) r.pimg = e.pimg;
      if(Object.keys(r).length) o.heroes[k] = r; }
  }
  if(x && x.cards && typeof x.cards==='object'){
    for(const k in x.cards){
      const id = +k; if(!(id>=1 && id<=NCARDS)) continue;
      const e = x.cards[k] || {}, r = {};
      if(typeof e.n==='string' && e.n.trim()) r.n = e.n.trim().slice(0,28);
      const c = num(e.c,0,9), a = num(e.a,0,30), h = num(e.h,1,40);
      if(c!=null) r.c = c; if(a!=null) r.a = a; if(h!=null) r.h = h;
      if(typeof e.f==='string') r.f = e.f.slice(0,160);
      if(safeImg(e.img)) r.img = e.img;
      if(Object.keys(r).length) o.cards[id] = r;
    }
  }
  return o;
}
function applyCfg(){
  CARDS.forEach((c,i)=>{ const b = BASE[i], e = cfg.cards[c.id] || {};
    c.name = e.n || b.n; c.cost = e.c!=null ? e.c : b.c; c.atk = e.a!=null ? e.a : b.a; c.hp = e.h!=null ? e.h : b.h; c.flav = e.f!=null ? e.f : b.f; c.img = e.img || ''; });
  HERO_KEYS.forEach(k=>{ const H = HEROES[k], b = BASEH[k], e = (cfg.heroes||{})[k] || {};
    H.n = e.n || b.n; H.t = e.t!=null ? e.t : b.t; H.img = e.img || '';
    H.pw.n = e.pn || b.pn; H.pw.img = e.pimg || ''; H.pw.cost = e.pc!=null ? e.pc : b.pc; H.pw.fx = e.pfx || b.pfx;
    const m = hpMatch(H.pw.fx); if(m){ H.pw.txt = m.txt; H.pw.target = m.target; } });
}
function refreshViews(){ if(current!=='atelier' && RENDER[current]) RENDER[current](); }
try{ const s = localStorage.getItem(CFG_KEY); if(s){ cfg = cleanCfg(JSON.parse(s)); applyCfg(); } }catch(e){}
function queueCfgSave(){ clearTimeout(cfgSaveT); cfgSaveT = setTimeout(saveCfg, 600); }
async function saveCfg(){
  cfgSaveT = null;
  try{ localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }catch(e){ toast("Mémoire du navigateur pleine : réduisez le nombre de photos."); }
  if(!cfgShared) return;
  if(cfgSaving){ cfgAgain = true; return; }
  cfgSaving = true;
  try{ await cfgDb.collection('ja_config').doc(CFG_DOC).set(JSON.parse(JSON.stringify(cfg))); }
  catch(e){ toast("Impossible d'enregistrer les modifications pour le moment."); }
  cfgSaving = false;
  if(cfgAgain){ cfgAgain = false; saveCfg(); }
}
const editingAtelier = () => document.activeElement && document.activeElement.closest && document.activeElement.closest('#atable');
(async ()=>{
  try{
    if(!window.claude || !window.claude.use) return;
    const d = await window.claude.use('db'); if(!d) return;
    cfgDb = d; cfgShared = true; cfgAssets = await window.claude.use('assets'); cfgCanEdit = !!cfgAssets;
    if(current==='atelier') renderAtelier();
    d.collection('ja_config').doc(CFG_DOC).onSnapshot(snap=>{
      if(cfgSaving || (cfgSaveT && editingAtelier())) return;
      cfg = cleanCfg(snap.exists ? snap.data() : null);
      try{ localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }catch(e){}
      applyCfg(); refreshViews();
      if(current==='atelier' && !editingAtelier()) renderAtelier();
    }, ()=>{});
  }catch(e){}
})();

/* ---------- interface ---------- */
RENDER.atelier = ()=>renderAtelier();
$('#a-back').onclick = ()=>go('home');
function rowHTML(c){
  const e = cfg.cards[c.id] || {}, dis = cfgCanEdit ? '' : ' disabled';
  return `<div class="arow${Object.keys(e).length?' mod':''}" data-id="${c.id}">
    <label class="aimg" data-img="${c.id}" role="button" tabindex="0" aria-label="Photo de ${esc(c.name)}">${artC(c)}<span class="ah">${c.img?'Changer la photo':'Importer une photo'}</span></label>
    <div class="af">
      <input class="an" value="${esc(c.name)}" maxlength="28" aria-label="Nom"${dis}>
      <div class="nums">
        <label>Coût<input class="num" data-k="c" type="number" inputmode="numeric" min="0" max="9" value="${c.cost}"${dis}></label>
        <label>Dégâts<input class="num" data-k="a" type="number" inputmode="numeric" min="0" max="30" value="${c.atk}"${dis}></label>
        <label>Vie<input class="num" data-k="h" type="number" inputmode="numeric" min="1" max="40" value="${c.hp}"${dis}></label>
      </div>
      <input class="fl" value="${esc(c.flav)}" maxlength="160" placeholder="Citation" aria-label="Citation"${dis}>
    </div>
    <div class="aact">${cfgCanEdit && Object.keys(e).length ? `<button class="btn ghost sm" data-rst="${c.id}">Rétablir</button>` : ''}${cfgCanEdit && c.img ? `<button class="btn ghost sm" data-rmimg="${c.id}">Retirer la photo</button>` : ''}</div>
  </div>`;
}
function heroRowHTML(k){
  const H = HEROES[k], e = (cfg.heroes||{})[k] || {}, dis = cfgCanEdit ? '' : ' disabled', m = hpMatch(H.pw.fx) || {pat:'', n:null};
  const opts = HPT.map(t=>`<option value="${t[0]}" ${t[0]===m.pat?'selected':''}>${esc(t[1].replace(/\bN\b/g,'N'))}</option>`).join('');
  return `<div class="arow herorow${Object.keys(e).length?' mod':''}" data-hero="${k}">
    <label class="aimg wide" data-himg="${k}" role="button" tabindex="0" aria-label="Photo de ${esc(H.n)}">${heroArtC(k)}<span class="ah">${H.img?'Changer la photo':'Importer une photo'}</span></label>
    <div class="af">
      <span class="tag">Héros</span>
      <input class="an" data-k="n" value="${esc(H.n)}" maxlength="24" aria-label="Nom du héros"${dis}>
      <input class="fl" data-k="t" value="${esc(H.t)}" maxlength="40" placeholder="Titre" aria-label="Titre"${dis}>
      <input data-k="pn" value="${esc(H.pw.n)}" maxlength="30" aria-label="Nom de la compétence"${dis}>
      <div class="nums">
        <label>Coût<input class="num" data-k="pc" type="number" inputmode="numeric" min="0" max="6" value="${H.pw.cost}"${dis}></label>
        <label>Valeur N<input class="num" data-k="pn2" type="number" inputmode="numeric" min="1" max="9" value="${m.n!=null?m.n:''}" ${m.n==null?'disabled':''}${dis}></label>
        <span></span>
      </div>
      <label>Effet<select data-k="pfx"${dis}>${opts}</select></label>
      <p class="prev">${esc(H.pw.txt)}</p>
      <div class="pimgrow"><label class="aimg pw" data-pimg="${k}" role="button" tabindex="0" aria-label="Image de la compétence ${esc(H.pw.n)}">${powArtC(k)}</label><span>${H.pw.img ? 'Touchez pour changer l\'image de la compétence' : 'Touchez pour importer une image de compétence'}</span>${cfgCanEdit && H.pw.img ? `<button class="btn ghost sm" data-rmpimg="${k}">Retirer</button>` : ''}</div>
    </div>
    <div class="aact">${cfgCanEdit && Object.keys(e).length ? `<button class="btn ghost sm" data-hrst="${k}">Rétablir</button>` : ''}</div>
  </div>`;
}
function renderAtelier(){
  $('#anote').textContent = cfgShared ? (cfgCanEdit ? "Vos modifications s'appliquent pour tous les joueurs de cette page. Touchez une image pour importer une photo." : 'Lecture seule : seul l\'auteur de la page peut modifier les cartes.')
    : "Modifications enregistrées dans ce navigateur. Pour retrouver les photos de claude.ai ici : Exporter sur claude.ai, puis Importer ici.";
  $('#aimport').hidden = !cfgCanEdit; $('#areset').hidden = !cfgCanEdit;
  const q = norm($('#aq').value.trim());
  const cards = CARDS.filter(c=>!q || norm(c.name).includes(q));
  const heroes = HERO_KEYS.filter(k=>!q || norm(HEROES[k].n).includes(q));
  $('#atable').innerHTML = (heroes.length ? '<h3>Héros</h3>' + heroes.map(heroRowHTML).join('') : '') + (cards.length ? '<h3>Cartes</h3>' + cards.map(rowHTML).join('') : '') || '<p class="hint">Aucun résultat.</p>';
}
$('#aq').addEventListener('input', renderAtelier);
function commitRow(row){
  const id = +row.dataset.id, b = BASE[id-1], e = Object.assign({}, cfg.cards[id] || {});
  const n = row.querySelector('.an').value.trim(); if(n && n!==b.n) e.n = n; else delete e.n;
  row.querySelectorAll('.num').forEach(inp=>{ const k = inp.dataset.k, v = inp.value; if(v==='' || +v===b[k]) delete e[k]; else e[k] = +v; });
  const f = row.querySelector('.fl').value; if(f!==b.f) e.f = f; else delete e.f;
  cfg.cards[id] = e; cfg = cleanCfg(cfg); applyCfg(); queueCfgSave(); row.classList.toggle('mod', !!cfg.cards[id]);
}
function commitHero(row){
  const k = row.dataset.hero, b = BASEH[k], e = Object.assign({}, (cfg.heroes||{})[k] || {}), v = s => row.querySelector(`[data-k="${s}"]`);
  const n = v('n').value.trim(); if(n && n!==b.n) e.n = n; else delete e.n;
  const t = v('t').value; if(t!==b.t) e.t = t; else delete e.t;
  const pn = v('pn').value.trim(); if(pn && pn!==b.pn) e.pn = pn; else delete e.pn;
  const pc = v('pc').value; if(pc!=='' && +pc!==b.pc) e.pc = +pc; else delete e.pc;
  let pat = v('pfx').value; const nIn = v('pn2'), hasN = pat.includes('N');
  nIn.disabled = !hasN || !cfgCanEdit; if(hasN && !nIn.value) nIn.value = 2;
  const fx = hasN ? pat.replace('N', Math.max(1, Math.min(9, +nIn.value||2))) : pat;
  if(fx!==b.pfx) e.pfx = fx; else delete e.pfx;
  cfg.heroes[k] = e; cfg = cleanCfg(cfg); applyCfg(); queueCfgSave();
  row.querySelector('.prev').textContent = HEROES[k].pw.txt; row.classList.toggle('mod', !!cfg.heroes[k]);
}
$('#atable').addEventListener('input', e=>{ if(!cfgCanEdit) return; const h = e.target.closest('.herorow'); if(h) return commitHero(h); const r = e.target.closest('.arow'); if(r) commitRow(r); });
$('#atable').addEventListener('change', e=>{ if(!cfgCanEdit) return; const h = e.target.closest('.herorow'); if(h) commitHero(h); });
$('#atable').addEventListener('click', e=>{
  if(!cfgCanEdit) return;
  const z = e.target.closest('.aimg'); if(z){ e.preventDefault(); pickFor = z.dataset.pimg ? 'p:'+z.dataset.pimg : z.dataset.himg ? 'h:'+z.dataset.himg : +z.dataset.img; $('#afile').value = ''; $('#afile').click(); return; }
  const r = e.target.closest('[data-rst]'); if(r){ delete cfg.cards[+r.dataset.rst]; applyCfg(); queueCfgSave(); renderAtelier(); return; }
  const hr = e.target.closest('[data-hrst]'); if(hr){ delete cfg.heroes[hr.dataset.hrst]; applyCfg(); queueCfgSave(); renderAtelier(); return; }
  const rp = e.target.closest('[data-rmpimg]'); if(rp){ const k = rp.dataset.rmpimg; if(cfg.heroes[k]) delete cfg.heroes[k].pimg; cfg = cleanCfg(cfg); applyCfg(); queueCfgSave(); renderAtelier(); return; }
  const ri = e.target.closest('[data-rmimg]'); if(ri){ const id = +ri.dataset.rmimg; if(cfg.cards[id]){ delete cfg.cards[id].img; cfg = cleanCfg(cfg); } applyCfg(); queueCfgSave(); renderAtelier(); }
});
$('#atable').addEventListener('keydown', e=>{ const z = e.target.closest('.aimg'); if(z && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); z.click(); } });
let pickFor = null;
$('#afile').addEventListener('change', e=>{ const f = e.target.files && e.target.files[0]; if(f && pickFor!=null) importImage(pickFor, f); });
$('#atable').addEventListener('dragover', e=>{ const z = e.target.closest('.aimg'); if(z && cfgCanEdit){ e.preventDefault(); z.classList.add('drag'); } });
$('#atable').addEventListener('dragleave', e=>{ const z = e.target.closest('.aimg'); if(z) z.classList.remove('drag'); });
$('#atable').addEventListener('drop', e=>{ const z = e.target.closest('.aimg'); if(!z || !cfgCanEdit) return; e.preventDefault(); z.classList.remove('drag'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if(f) importImage(z.dataset.pimg ? 'p:'+z.dataset.pimg : z.dataset.himg ? 'h:'+z.dataset.himg : +z.dataset.img, f); });

function shrink(src, max, q){
  return new Promise((res, rej)=>{
    const url = typeof src==='string' ? src : URL.createObjectURL(src), im = new Image();
    im.onload = ()=>{ const k = Math.min(1, max/Math.max(im.width, im.height)), w = Math.round(im.width*k), h = Math.round(im.height*k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im,0,0,w,h); if(typeof src!=='string') URL.revokeObjectURL(url);
      cv.toBlob(b=> b ? res({blob:b, data: cv.toDataURL('image/jpeg', q)}) : rej(new Error('image')), 'image/jpeg', q); };
    im.onerror = ()=>{ if(typeof src!=='string') URL.revokeObjectURL(url); rej(new Error('image')); };
    im.src = url;
  });
}
async function storeImage(src){
  if(cfgShared){ const r = await shrink(src, 900, .86), up = await cfgAssets.upload(r.blob), u = '/_blob/' + up.id; if(!safeImg(u)) throw new Error('url'); return u; }
  return (await shrink(src, 480, .8)).data;
}
async function importImage(id, file){
  if(!/^image\//.test(file.type)){ toast('Choisissez un fichier image (JPEG, PNG, WebP).'); return; }
  const isH = typeof id==='string' && /^[hp]:/.test(id), isP = isH && id[0]==='p', hk = isH ? id.slice(2) : null;
  const z = document.querySelector(isP ? `.aimg[data-pimg="${hk}"]` : isH ? `.aimg[data-himg="${hk}"]` : `.aimg[data-img="${id}"]`); if(z) z.classList.add('busy');
  try{
    const src = await storeImage(file);
    if(isP) cfg.heroes[hk] = Object.assign(cfg.heroes[hk] || {}, {pimg: src});
    else if(isH) cfg.heroes[hk] = Object.assign(cfg.heroes[hk] || {}, {img: src}); else cfg.cards[id] = Object.assign(cfg.cards[id] || {}, {img: src});
    cfg = cleanCfg(cfg); applyCfg(); queueCfgSave(); SND.play('rare'); renderAtelier();
    toast(isP ? `Image ajoutée à ${HEROES[hk].pw.n}.` : `Photo ajoutée à ${isH ? HEROES[hk].n : CARD(id).name}.`);
  }catch(err){ if(z) z.classList.remove('busy'); toast(err && err.code && err.message ? err.message : "Impossible d'importer cette image."); }
}
$('#areset').onclick = async ()=>{
  if(!cfgCanEdit) return;
  if(!(await ask("Tout remettre comme à l'origine ?", `Héros et cartes (noms, coûts, dégâts, vie, citations, photos) reviennent à leur version de départ${cfgShared?', pour tous les joueurs':''}.`, 'Tout remettre'))) return;
  cfg = {cards:{}, heroes:{}}; applyCfg(); queueCfgSave(); renderAtelier();
};

/* ---------- export / import ---------- */
function toDataUrl(u){
  if(/^data:/.test(u)) return Promise.resolve(u);
  return fetch(u).then(r=>{ if(!r.ok) throw new Error('img'); return r.blob(); }).then(b=>new Promise((res,rej)=>{ const fr = new FileReader(); fr.onload = ()=>res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); }))
    .then(d=>shrink(d, 600, .82)).then(r=>r.data);
}
$('#aexport').onclick = async ()=>{
  const b = $('#aexport'); b.disabled = true; b.textContent = 'Préparation…';
  try{
    const out = JSON.parse(JSON.stringify(cfg)); let miss = 0;
    const all = [].concat(Object.values(out.cards), Object.values(out.heroes));
    for(const e of all) for(const f of ['img','pimg']) if(e[f]){ try{ e[f] = await toDataUrl(e[f]); }catch(err){ delete e[f]; miss++; } }
    const json = JSON.stringify({app:'justice-arena', v:2, cfg:out}), name = 'justice-arena-atelier.json';
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if(dl){ await dl.save({filename:name, data:json}); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], {type:'application/json'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
    toast(miss ? `Fichier prêt (${miss} photo${miss>1?'s':''} illisible${miss>1?'s':''}).` : 'Fichier exporté avec les photos.');
  }catch(err){ toast("L'export n'a pas abouti."); }
  b.disabled = false; b.textContent = 'Exporter';
};
$('#aimport').onclick = ()=>{ $('#ajson').value = ''; $('#ajson').click(); };
$('#ajson').addEventListener('change', async e=>{
  const f = e.target.files && e.target.files[0]; if(!f) return;
  if(f.size > 25e6){ toast('Fichier trop lourd.'); return; }
  let data; try{ data = JSON.parse(await f.text()); }catch(err){ toast("Ce fichier n'est pas un export de l'Atelier."); return; }
  if(!data || data.app!=='justice-arena' || !data.cfg){ toast("Ce fichier n'est pas un export de l'Atelier."); return; }
  if(!(await ask("Importer l'Atelier ?", `Les cartes et héros du fichier remplacent les modifications actuelles${cfgShared?', pour tous les joueurs de cette page':''}.`, 'Importer'))) return;
  toast('Import en cours…');
  const src = data.cfg, imgs = [];
  [['cards',src.cards],['heroes',src.heroes]].forEach(([t,o])=>{ if(o && typeof o==='object') for(const k in o){ const x = o[k]; if(!x) continue; for(const f of ['img','pimg']){ if(typeof x[f]==='string' && /^data:image\//.test(x[f])) imgs.push([t,k,x[f],f]); delete x[f]; } } });
  const next = cleanCfg(src);
  for(const [t,k,u,f] of imgs){ try{ const s = await storeImage(u); const key = t==='cards' ? +k : k; if(next[t][key] || (t==='cards' ? key>=1 && key<=NCARDS : HEROES[key])) next[t][key] = Object.assign(next[t][key] || {}, {[f]:s}); }catch(err){} }
  cfg = cleanCfg(next); applyCfg(); queueCfgSave(); renderAtelier(); SND.play('legend'); toast('Atelier importé.');
});
