/* ============================================================
   DUEL : interface (le moteur est dans engine.js)
   ============================================================ */
let duel = null;
function startDuel(ids, hero, loan){
  const others = HERO_KEYS.filter(k=>k!==hero), he = others[Math.floor(Math.random()*others.length)];
  const D = duel = {g: SNAP.newGame(ids, SNAP.aiDeck(0), {heroP:hero, heroE:he}), level:0, sel:null, busy:true, over:false, loan, hero, ids, locShown:0, focus:null, glow:null};
  D.g.ev.length = 0;
  go('duel'); renderDuel();
  (async ()=>{
    await wait(500);
    for(let l=0;l<SNAP.NLOC;l++){
      if(duel!==D) return;
      D.locShown = l+1; renderDuel();
      const t = document.querySelector(`.lt[data-lt="${l}"]`); if(t) t.classList.add('reveal');
      SND.play('cast'); await wait(650);
    }
    if(duel!==D) return;
    D.busy = false; renderDuel(); SND.play('turn'); await bannerW('Tour 1'); startTimer();
  })();
}
/* attente du bandeau */
function bannerW(t){ banner(t); return wait(1250); }
RENDER.duel = ()=>{ if(duel) renderDuel(); };

/* ---- rendu ---- */
const hiddenArt = () => imgTag(svgUrl('hid', ()=>{ const r = rng(4242); return '<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice">'+comicBg(r,225,'hid_U_',100,60)+'<text x="100" y="78" text-anchor="middle" font-size="44" font-weight="800" fill="#fff" opacity=".85" font-family="sans-serif">?</text><rect width="200" height="130" fill="url(#hid_U_v)"/></svg>'; }));
function boardCard(c){ const C = CARD(c.id); return `<div class="bslot" data-uid="${c.uid}" role="button" tabindex="0" aria-label="${esc(C.name)}, ${c.atk} dégâts, ${Math.max(0,c.hp)} vie">${cardHTML(C,{atk:c.atk, hp:c.hp, max:c.max, noCost:true})}</div>`; }
function stagedCard(q){ const C = CARD(q.id); return `<div class="bslot staged" data-staged="${q.uid}" role="button" tabindex="0" aria-label="${esc(C.name)}, reprendre">${cardHTML(C,{noCost:true})}</div>`; }
function sideGrid(g, s, l){
  const cap = SNAP.capOf(g,l), cards = {};
  g.board[s][l].forEach(c=>{ cards[c.slot] = boardCard(c); });
  if(s==='p') g.side.p.staged.filter(q=>q.loc===l).forEach(q=>{ cards[q.slot] = stagedCard(q); });
  const order = WIDE.matches ? [0,1,2,3] : s==='e' ? [2,3,0,1] : [0,1,2,3];
  return order.map(i=>cards[i] || (i<cap ? `<span class="slotc"${s==='p'?` data-slot="${i}"`:''}></span>` : '<span></span>')).join('');
}
const WIDE = matchMedia('(min-width: 900px)');
WIDE.addEventListener('change', ()=>{ if(duel && current==='duel') renderDuel(); });
function heroBtn(g,s){
  const n = g.hp[s], o = g.hp[SNAP.other(s)];
  return `<span class="hp-face">${heroArtC(g.hero[s])}</span><span class="hp-name">${esc(HEROES[g.hero[s]].n)}</span><span class="hp-pv${n<o?' worse':''}${n<=6?' low':''}" title="PV du héros">${n}</span>`;
}
function powerBtn(g,s){
  const P = HEROES[g.hero[s]].pw, S = g.side[s];
  const ch = Math.min(ULT_CHARGE, SNAP.charge(g,s)), ready = ch>=ULT_CHARGE && !S.hpUsed;
  const state = S.hpUsed ? 'Utilisée' : (s==='p' && S.hp) ? 'Annuler' : ready ? 'Prête' : `${ch}/${ULT_CHARGE}`;
  return `<span class="pimg">${powArtC(g.hero[s])}</span><svg class="pring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength="100" stroke-dasharray="${(S.hpUsed?0:ch/ULT_CHARGE*100).toFixed(0)} 100"/></svg><span class="ps${ready?' rdy':''}">${state}</span>`;
}
function renderDuel(){
  if(!duel) return;
  const g = duel.g, my = !duel.busy && !g.over, sel = duel.sel;
  const selId = (sel!=null && sel!=='hp') ? g.side.p.hand[sel] : (sel==='hp' ? -1 : null);
  let html = '';
  for(let l=0;l<SNAP.NLOC;l++){
    const L0 = g.locs[l], L = (duel.locShown!=null && l>=duel.locShown) ? {i:L0.i, rev:false} : L0, def = LOCS[L.i], pe = SNAP.locHp(g,'e',l), pp = SNAP.locHp(g,'p',l);
    const fc = duel.focus==null ? '' : duel.focus===l ? ' focus' : ' dim', gl = duel.glow && duel.glow.l===l ? ' glow-'+duel.glow.s : '';
    const can = my && (sel==='hp' ? SNAP.canPower(g,'p',l) : (selId!=null && SNAP.canPlay(g,'p',sel,l)));
    const hpHere = g.side.p.hp && g.side.p.hp.loc===l && SNAP.heroPw(g,'p').target;
    html += `<div class="lc${selId!=null && my ? (can?' drop':' nodrop') : ''}${fc}${gl}" data-l="${l}">
      <div class="ls e">${sideGrid(g,'e',l)}</div>
      <div class="loc">
        <span class="lp e${pe>pp?' lead':''}" title="Vie totale adverse ici">${pe}</span>
        <button class="lt${L.rev?'':' hidden'}${pp>pe?' mine':pe>pp?' theirs':''}" data-lt="${l}" aria-label="${L.rev?esc(def.n):'Lieu caché'}, vaut ${locValue(g.turn)}">
          <span class="lval" title="Dégâts infligés ce tour au héros qui perd ce lieu">${locValue(g.turn)}</span>
          <span class="la">${L.rev ? locArtC(L.i) : hiddenArt()}</span><span class="lshade"></span>
          <span class="ln">${L.rev ? esc(def.n) : '?'}</span><span class="lx">${L.rev ? esc(def.t) : ''}</span>
        </button>
        <span class="lp p${pp>pe?' lead':''}" title="Votre vie totale ici">${pp}</span>
        ${hpHere ? `<button class="hpm" data-hpcancel="1">⚡ ${esc(SNAP.heroPw(g,'p').n)} ↩</button>` : ''}
      </div>
      <div class="ls p">${sideGrid(g,'p',l)}</div>
    </div>`;
  }
  $('#sgboard').innerHTML = html;
  $('#heroE').innerHTML = heroBtn(g,'e'); $('#heroP').innerHTML = heroBtn(g,'p');
  $('#hpE').innerHTML = powerBtn(g,'e'); $('#hpE').className = 'hpc e' + (g.side.e.hpUsed?' used':'');
  const hb = $('#dhp'), used = g.side.p.hpUsed, staged = !!g.side.p.hp, ok = my && SNAP.canPower(g,'p');
  hb.innerHTML = powerBtn(g,'p');
  hb.className = 'hpc p' + (sel==='hp'?' sel':'') + (used?' used':'') + (staged?' staged':'') + (!staged && !used && ok?' ok':'');
  hb.setAttribute('aria-label', `Ultime de ${HEROES[g.hero.p].n} : ${SNAP.heroPw(g,'p').n}`);
  const H = g.side.p.hand;
  $('#dhand').style.setProperty('--n', Math.max(2,H.length));
  $('#dhand').innerHTML = H.length ? H.map((id,i)=>{ const c = CARD(id), okc = my && SNAP.canPlay(g,'p',i); return `<div class="hcw${okc?' ok':' no'}${sel===i?' sel':''}" data-hand="${i}" role="button" tabindex="0" aria-label="${esc(c.name)}, coût ${c.cost}, ${c.atk} dégâts, ${c.hp} vie" >${cardHTML(c)}</div>`; }).join('') : '<p class="hint">Votre main est vide.</p>';
  $('#denergy').innerHTML = `<b>${g.side.p.energy}</b><small>énergie</small>`;
  $('#dturn').textContent = `${g.turn}/${SNAP.TURNS}`;
  $('#dend').disabled = !my;
  $('#dret').disabled = !my;
  const n = g.side.e.hand.length;
  $('#ehand').style.setProperty('--n', Math.max(2,n));
  $('#ehand').innerHTML = '<i class="eb"></i>'.repeat(Math.min(n,7)) + `<b class="ecount">${n}</b>`;
  $('#ehand').setAttribute('aria-label', `L'ombre a ${n} carte${n>1?'s':''} en main`);
  fitDuel();
}
/* Ajuste la taille des cartes posées pour que le duel tienne sans défiler */
function fitDuel(){
  const sg = $('#dgame'), de = document.documentElement;
  sg.style.removeProperty('--lsw');
  for(let k=0;k<4;k++){
    const ar = $('#sgboard'), over = Math.max(de.scrollHeight - innerHeight, ar.scrollHeight - ar.clientHeight); if(over<=1) break;
    const ls = sg.querySelector('.ls'); if(!ls) break;
    let R = 0; ['e','p'].forEach(s=>{ let m = 1; sg.querySelectorAll('.ls.'+s).forEach(x=>{ m = Math.max(m, Math.ceil(x.children.length/(WIDE.matches?4:2))); }); R += m; });
    const w = ls.getBoundingClientRect().width;
    sg.style.setProperty('--lsw', Math.max(64, w - over/(R*(WIDE.matches?.35:.7)) - 2).toFixed(0)+'px');
  }
}
window.addEventListener('resize', ()=>{ if(duel && current==='duel') fitDuel(); });
/* Bulle d'information : pouvoir du héros, effet du lieu, statistiques d'une carte */
function tipHTML(g, i){
  if(i.k==='card'){ const c = CARD(i.id); return `<b>${esc(c.name)}</b><span class="tst"><i class="a">${i.atk}</i> dégâts · <i class="h">${Math.max(0,i.hp)}</i> vie${i.max!=null && i.max!==i.hp ? ` / ${i.max}` : ''}${i.cost!=null ? ` · coût ${i.cost}` : ''}</span><p>${c.token ? 'Jeton. ' : ''}Aucun pouvoir pour l'instant.</p>`; }
  if(i.k==='hero'){ const H = HEROES[g.hero[i.s]], S = g.side[i.s], ch = Math.min(ULT_CHARGE, SNAP.charge(g,i.s));
    return `<b>${esc(H.n)}${i.s==='e'?' (adversaire)':''}</b><span class="tst"><i class="h">${g.hp[i.s]}</i> PV sur ${HERO_HP}</span><p><em>Ultime : ${esc(H.pw.n)}</em> · ${S.hpUsed ? 'déjà utilisée' : ch>=ULT_CHARGE ? 'prête' : `se charge quand le héros a perdu ${ULT_CHARGE} PV (${ch}/${ULT_CHARGE})`}<br>${esc(H.pw.txt)} Gratuite, une fois par partie.</p>`; }
  if(i.k==='loc'){ const L = g.locs[i.l], pe = SNAP.locHp(g,'e',i.l), pp = SNAP.locHp(g,'p',i.l);
    const v = locValue(g.turn); return `<b>${esc(LOCS[L.i].n)} · vaut ${v}</b><p>Fin de tour : le camp qui a le moins de vie totale ici perd ${v} PV (1 aux tours 1-2, 2 aux tours 3-4, 3 aux tours 5-6). ${pp>pe ? "Vous menez ici." : pe>pp ? "L'ombre mène ici." : 'Égalité ici.'}</p><p>${esc(LOCS[L.i].t)}</p>`; }
  return '';
}
let tipT = 0;
function showTip(el, info){
  const t = $('#dinfo'), sg = $('#dgame'); if(!duel || !el) return;
  t.innerHTML = tipHTML(duel.g, info); t.hidden = false;
  const r = el.getBoundingClientRect(), s = sg.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight;
  let x = r.left + r.width/2 - s.left - tw/2; x = Math.max(4, Math.min(s.width - tw - 4, x));
  let y = r.top - s.top - th - 8; if(r.top - th - 8 < 4) y = r.bottom - s.top + 8;
  t.style.left = x+'px'; t.style.top = y+'px';
  clearTimeout(tipT); tipT = setTimeout(hideTip, 5000);
}
function hideTip(){ const t = $('#dinfo'); if(t) t.hidden = true; clearTimeout(tipT); }
/* ---- animations ---- */
function floatOn(el, txt, good){ if(!el) return; const f = document.createElement('span'); f.className = 'flt'+(good?' g':''); f.textContent = txt; el.appendChild(f); setTimeout(()=>f.remove(), 1000); }
function banner(t){ hideTip(); const b = document.createElement('div'); b.className = 'banner'; b.textContent = t; $('#dgame').appendChild(b); setTimeout(()=>b.remove(), 1300); }
function playEvents(){
  if(!duel) return; const g = duel.g, evs = g.ev.splice(0), done = new Set();
  const snd = n => { if(!done.has(n)){ done.add(n); SND.play(n); } };
  const slot = uid => document.querySelector(`.bslot[data-uid="${uid}"]`);
  evs.forEach(e=>{
    const el = e.uid ? slot(e.uid) : null;
    if(e.k==='reveal'||e.k==='tok'){ if(el) el.classList.add('pop'); snd('flip'); }
    else if(e.k==='atk'){ if(el) el.classList.add(el.closest('.ls.p') ? 'lunge-p' : 'lunge-e'); snd('hit'); }
    else if(e.k==='hit'){ floatOn(el, '-'+e.n, false); }
    else if(e.k==='heroheal'){ floatOn($(e.s==='p'?'#heroP':'#heroE'), '+'+e.n+' PV', true); snd('heal'); }
    else if(e.k==='face'){ const h = $(e.s==='p'?'#heroP':'#heroE'); floatOn(h, '-'+e.n+' PV', false); if(e.l!=null){ const t = document.querySelector(`.lt[data-lt="${e.l}"]`); if(t){ t.classList.remove('strike-'+e.s); void t.offsetWidth; t.classList.add('strike-'+e.s); } } h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); snd('hit'); }
    else if(e.k==='change'){ setTimeout(()=>banner('Les terrains changent !'), 50); snd('cast'); }
    else if(e.k==='heal'){ floatOn(el, '+'+e.n, true); snd('heal'); }
    else if(e.k==='buff'){ if(e.n) floatOn(el, '+'+e.n+'⚔', true); snd('heal'); }
    else if(e.k==='die'){ snd('die'); }
    else if(e.k==='loc'){ const t = document.querySelector(`.lt[data-lt="${e.l}"]`); if(t) t.classList.add('reveal'); snd('cast'); }
    else if(e.k==='draw' && e.s==='p') snd('draw');
    else if(e.k==='snap' && e.s==='e'){ toast("L'ombre double la mise !"); snd('coin'); }
    else if(e.k==='power'){ const P = HEROES[g.hero[e.s]].pw; const t = P.target ? document.querySelector(`.lc[data-l="${e.loc}"] .lt`) : $(e.s==='p'?'#heroP':'#heroE'); floatOn(t, P.n, e.s==='p'); const pb = $(e.s==='p'?'#dhp':'#hpE'); pb.classList.add('fire'); setTimeout(()=>pb.classList.remove('fire'),700); if(e.s==='e') toast(`L'ombre utilise ${P.n}.`); snd('epic'); }
  });
}

/* ---- actions ---- */
function tryStage(i,l,slot){
  const g = duel.g;
  if(SNAP.stage(g,'p',i,l,slot)){ duel.sel = null; SND.play('flip'); renderDuel(); return true; }
  SND.play('deny'); const why = SNAP.locked(g,'p',l); toast(why || (slot!=null && !SNAP.slotFree(g,'p',l,slot) && SNAP.freeSlot(g,'p',l)>=0 ? 'Cette case est prise.' : SNAP.freeSlot(g,'p',l)<0 ? 'Ce lieu est plein.' : "Pas assez d'énergie.")); renderDuel(); return false;
}
function tryPower(l){ if(SNAP.stagePower(duel.g,'p',l,duel.ultOpt)){ duel.sel = null; SND.play('cast'); renderDuel(); return true; } SND.play('deny'); toast('Impossible ici.'); renderDuel(); return false; }
function clickPower(){
  const g = duel.g;
  if(g.side.p.hp){ SNAP.cancelPower(g,'p'); duel.sel = null; SND.play('click'); renderDuel(); return; }
  if(!SNAP.canPower(g,'p')){ SND.play('deny'); return; }
  const P = SNAP.heroPw(g,'p');
  if(P.fx==='glchoice'){ openUltPick(); return; }
  if(!P.target){ SNAP.stagePower(g,'p',0); duel.sel = null; SND.play('cast'); renderDuel(); return; }
  duel.ultOpt = 0; duel.sel = duel.sel==='hp' ? null : 'hp'; SND.play('click'); renderDuel();
}
/* Green Lantern : choix de la construction */
const GL_OPTS = [{n:'Mur', t:'0 dégât, 6 vie, dans le lieu choisi'},{n:'Masse', t:'4 dégâts, 2 vie, dans le lieu choisi'},{n:'Bouclier', t:'+2 vie à toutes vos cartes'}];
function openUltPick(){
  $('#upk-list').innerHTML = GL_OPTS.map((o,i)=>`<button class="srow" data-upk="${i}"><span>${o.n}</span><small>${o.t}</small></button>`).join('');
  $('#ultpick').showModal();
}
$('#upk-close').onclick = ()=>$('#ultpick').close();
$('#upk-list').addEventListener('click', e=>{
  const b = e.target.closest('[data-upk]'); if(!b || !duel) return;
  const i = +b.dataset.upk; $('#ultpick').close(); duel.ultOpt = i;
  if(i===2){ if(SNAP.stagePower(duel.g,'p',0,2)){ duel.sel = null; SND.play('cast'); } renderDuel(); return; }
  duel.sel = 'hp'; SND.play('click'); renderDuel(); toast('Touchez un lieu pour y placer la construction.');
});

/* ---- glisser-déposer ---- */
let drag = null, lastDrop = 0;
$('#dgame').addEventListener('pointerdown', e=>{
  if(!duel || duel.busy || duel.over || e.button>0) return;
  const src = e.target.closest('[data-hand],[data-staged],#dhp'); if(!src) return;
  drag = {src, x:e.clientX, y:e.clientY, moved:false, kind: src.dataset.hand!=null ? 'hand' : src.dataset.staged!=null ? 'staged' : 'hp',
    i: src.dataset.hand!=null ? +src.dataset.hand : null, uid: src.dataset.staged!=null ? +src.dataset.staged : null, ghost:null};
});
window.addEventListener('pointermove', e=>{
  if(!drag) return;
  if(!drag.moved){
    if(Math.hypot(e.clientX-drag.x, e.clientY-drag.y) < 8) return;
    if(drag.kind==='hp' && (!SNAP.canPower(duel.g,'p') || !SNAP.heroPw(duel.g,'p').target || SNAP.heroPw(duel.g,'p').fx==='glchoice')){ drag = null; return; }
    if(drag.kind==='hp') duel.ultOpt = 0;
    drag.moved = true;
    const r = drag.src.getBoundingClientRect(), gh = drag.src.cloneNode(true);
    gh.classList.add('ghost-drag'); gh.classList.remove('sel'); gh.style.transition = 'none'; gh.style.margin = '0'; gh.style.width = r.width+'px'; gh.style.height = r.height+'px'; gh.removeAttribute('id');
    gh.style.transform = `translate(${e.clientX - r.width/2}px, ${e.clientY - r.height*.6}px) rotate(-4deg) scale(1.06)`;
    document.body.appendChild(gh); drag.ghost = gh; drag.w = r.width; drag.h = r.height;
    if(drag.kind==='hand') duel.sel = drag.i;
    else if(drag.kind==='hp') duel.sel = 'hp';
    else { const q = duel.g.side.p.staged.find(x=>x.uid===drag.uid); if(q){ SNAP.unstage(duel.g,'p',q.uid); drag.kind = 'hand'; drag.i = duel.g.side.p.hand.length-1; duel.sel = drag.i; } }
    hideTip(); renderDuel(); document.body.classList.add('dragging');
  }
  drag.ghost.style.transform = `translate(${e.clientX - drag.w/2}px, ${e.clientY - drag.h*.6}px) rotate(-4deg) scale(1.06)`;
  $$('.lc.hover, .slotc.hover').forEach(x=>x.classList.remove('hover'));
  const over = document.elementFromPoint(e.clientX, e.clientY), lc = over && over.closest && over.closest('.lc');
  if(lc && lc.classList.contains('drop')){ lc.classList.add('hover'); const sc = over.closest('.slotc[data-slot]'); if(sc) sc.classList.add('hover'); }
  e.preventDefault();
}, {passive:false});
function endDrag(e){
  if(!drag) return;
  const d = drag; drag = null;
  if(!d.moved) return;
  lastDrop = Date.now(); document.body.classList.remove('dragging');
  if(d.ghost) d.ghost.remove();
  $$('.lc.hover, .slotc.hover').forEach(x=>x.classList.remove('hover'));
  const over = e && document.elementFromPoint(e.clientX, e.clientY), lc = over && over.closest && over.closest('.lc');
  if(lc){ const l = +lc.dataset.l, sc = over.closest('.slotc[data-slot]'); if(d.kind==='hp') tryPower(l); else tryStage(d.i, l, sc ? +sc.dataset.slot : undefined); }
  else { duel.sel = null; renderDuel(); }
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', ()=>{ if(drag && drag.ghost) drag.ghost.remove(); document.body.classList.remove('dragging'); drag = null; if(duel){ duel.sel = null; renderDuel(); } });

/* ---- touches ---- */
$('#dgame').addEventListener('click', e=>{
  if(!duel || duel.over) return;
  if(Date.now()-lastDrop < 350) return;
  const g = duel.g, my = !duel.busy && !g.over;
  const hand = e.target.closest('[data-hand]'), staged = e.target.closest('[data-staged]'), bs = e.target.closest('.bslot[data-uid]'), lt = e.target.closest('[data-lt]'), lc = e.target.closest('.lc');
  if(e.target.closest('#dinfo')){ hideTip(); return; }
  hideTip();
  if(e.target.closest('#dhp')){ if(my) clickPower(); showTip($('#dhp'), {k:'hero', s:'p'}); return; }
  if(e.target.closest('#hpE') || e.target.closest('#heroE')){ showTip($('#heroE'), {k:'hero', s:'e'}); return; }
  if(e.target.closest('#heroP')){ showTip($('#heroP'), {k:'hero', s:'p'}); return; }
  if(e.target.closest('[data-hpcancel]') && my){ SNAP.cancelPower(g,'p'); SND.play('click'); renderDuel(); return; }
  if(hand){ const i = +hand.dataset.hand, c = CARD(g.side.p.hand[i]); duel.sel = duel.sel===i ? null : i; SND.play('click'); renderDuel();
    if(duel.sel===i){ const el = document.querySelector(`[data-hand="${i}"]`); showTip(el, {k:'card', id:c.id, atk:c.atk, hp:c.hp, cost:c.cost}); } return; }
  if(staged && my){ SNAP.unstage(g,'p',+staged.dataset.staged); SND.play('click'); renderDuel(); return; }
  if(lc && my && duel.sel==='hp'){ tryPower(+lc.dataset.l); return; }
  if(lc && my && duel.sel!=null){ const sc = e.target.closest('.slotc[data-slot]'); tryStage(duel.sel, +lc.dataset.l, sc ? +sc.dataset.slot : undefined); return; }
  if(bs){ const c = SNAP.findCard(g,+bs.dataset.uid); if(c) showTip(bs, {k:'card', id:c.id, atk:c.atk, hp:c.hp, max:c.max}); return; }
  if(lt){ showTip(lt, {k:'loc', l:+lt.dataset.lt}); return; }
  if(duel.sel!=null){ duel.sel = null; renderDuel(); }
});
/* ---- minuteur : 30 secondes par tour ---- */
const TURN_TIMER = false, TURN_MS = 30000;
let turnT = 0, turnEnd = 0, lastBeep = 0;
function startTimer(){ stopTimer(); if(!TURN_TIMER) return; turnEnd = Date.now() + TURN_MS; lastBeep = 0; turnT = setInterval(tickTimer, 200); tickTimer(); }
function stopTimer(){ clearInterval(turnT); turnT = 0; const b = $('#dend'); if(b){ b.classList.remove('hurry'); b.style.setProperty('--t', 1); } }
function tickTimer(){
  if(!duel || duel.over || duel.busy || current!=='duel'){ stopTimer(); return; }
  const left = Math.max(0, turnEnd - Date.now()), s = Math.ceil(left/1000), b = $('#dend');
  b.style.setProperty('--t', (left/TURN_MS).toFixed(3));
  b.classList.toggle('hurry', left <= 10000);
  $('#dturn').textContent = `${duel.g.turn}/${SNAP.TURNS}` + (left <= 10000 ? ` · ${s} s` : '');
  if(left <= 5000 && s!==lastBeep){ lastBeep = s; SND.play('click'); }
  if(left > 0) return;
  stopTimer();
  if(drag){ if(drag.ghost) drag.ghost.remove(); document.body.classList.remove('dragging'); drag = null; }
  if($('#confirm').open) $('#ccancel').click();
  toast('Temps écoulé : fin du tour.');
  $('#dend').click();
}
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && turnT) tickTimer(); });

const wait = ms => new Promise(r=>setTimeout(r, reduceM ? Math.min(ms,120) : ms));
/* ---- animations du combat ---- */
const slotEl = uid => document.querySelector(`.bslot[data-uid="${uid}"]`);
const centerOf = el => { const r = el.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height}; };
function fxAt(x, y, cls, ms){ const f = document.createElement('div'); f.className = 'fx '+cls; f.style.left = x+'px'; f.style.top = y+'px'; document.body.appendChild(f); setTimeout(()=>f.remove(), ms||700); return f; }
function lunge(el, t){
  if(!el || !t || reduceM) return Promise.resolve();
  const a = centerOf(el), b = centerOf(t), dx = b.x-a.x, dy = b.y-a.y;
  el.style.zIndex = 20;
  const an = el.animate([{transform:'none'},{transform:`translate(${dx*-.08}px,${dy*-.08}px) scale(.96)`, offset:.25},{transform:`translate(${dx*.72}px,${dy*.72}px) scale(1.12)`, offset:.55},{transform:'none'}], {duration:560, easing:'ease-in-out'});
  return an.finished.then(()=>{ el.style.zIndex = ''; }, ()=>{});
}
function projectile(from, to, side){
  return new Promise(res=>{
    if(!from || !to){ res(); return; }
    const a = centerOf(from), b = centerOf(to), p = document.createElement('div');
    p.className = 'proj proj-'+side; p.style.left = a.x+'px'; p.style.top = a.y+'px'; document.body.appendChild(p);
    const dx = b.x-a.x, dy = b.y-a.y, lift = Math.min(90, Math.abs(dy)*.35);
    if(reduceM){ p.remove(); res(); return; }
    p.animate([{transform:'translate(-50%,-50%) scale(.4)', opacity:.6},{transform:`translate(calc(-50% + ${dx*.5}px), calc(-50% + ${dy*.5 - lift}px)) scale(1.15)`, opacity:1, offset:.5},{transform:`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.9)`, opacity:1}], {duration:720, easing:'cubic-bezier(.45,0,.55,1)'})
      .finished.then(()=>{ p.remove(); fxAt(b.x, b.y, 'boom boom-'+side, 800); res(); }, ()=>{ p.remove(); res(); });
  });
}
async function combatAt(D, l){
  const g = D.g;
  D.focus = l; renderDuel(); await wait(450);
  g.ev.length = 0;
  const n = SNAP.strike(g, l), evs = g.ev.splice(0);
  if(n){
    /* chaque attaque : la carte bondit sur sa cible, impact et dégâts */
    const pairs = []; for(let k=0;k<evs.length;k++) if(evs[k].k==='atk') pairs.push({a:evs[k], h:evs[k+1] && evs[k+1].k==='hit' ? evs[k+1] : null});
    SND.play('hit');
    await Promise.all(pairs.map((p,k)=>wait(k*170).then(()=>{
      const el = slotEl(p.a.uid), t = slotEl(p.a.tgt);
      setTimeout(()=>{ if(t){ const c = centerOf(t); fxAt(c.x, c.y, 'spark-hit', 500); t.classList.remove('hurt'); void t.offsetWidth; t.classList.add('hurt'); if(p.h) floatOn(t, '-'+p.h.n, false); } if(k%2===0) SND.play('hit'); }, reduceM ? 0 : 300);
      return lunge(el, t);
    })));
    renderDuel(); await wait(350);
    const dead = []; for(const s of ['p','e']) g.board[s][l].forEach(c=>{ if(c.hp<=0) dead.push(c.uid); });
    if(dead.length){ dead.forEach(u=>{ const el = slotEl(u); if(el) el.classList.add('dying'); }); SND.play('die'); await wait(560); }
    SNAP.reap(g); g.ev.length = 0; renderDuel();
  }
  /* le camp qui mène s'illumine et tire sur le héros adverse */
  const r = SNAP.locDamage(g, l); g.ev.length = 0;
  if(r){
    const win = SNAP.other(r.s);
    D.glow = {l, s:win}; renderDuel(); SND.play('cast'); await wait(450);
    const tile = document.querySelector(`.lc[data-l="${l}"] .lt`), hero = $(r.s==='p' ? '#heroP' : '#heroE');
    await projectile(tile, hero, win);
    SND.play('hit'); renderDuel();
    const h = $(r.s==='p' ? '#heroP' : '#heroE'); h.classList.remove('shake','hurt'); void h.offsetWidth; h.classList.add('shake','hurt'); setTimeout(()=>h.classList.remove('shake','hurt'), 800); floatOn(h, `-${r.n} PV`, false);
    const fl = document.createElement('div'); fl.className = 'hflash'+(r.s==='p'?' me':''); document.body.appendChild(fl); setTimeout(()=>fl.remove(), 600);
    await wait(750);
  } else {
    const tile = document.querySelector(`.lc[data-l="${l}"] .lt`); if(tile) floatOn(tile, 'Égalité', true);
    await wait(700);
  }
  D.glow = null;
}
$('#dend').onclick = async ()=>{
  if(!duel || duel.busy || duel.g.over) return;
  const D = duel, g = D.g;
  D.sel = null; D.busy = true; hideTip(); stopTimer();
  SNAP.aiTurn(g,'e',D.level);
  if(g.over){ renderDuel(); playEvents(); return finishDuel(); }
  /* 1. révélation des cartes, une par une */
  SNAP.endTurn(g); renderDuel(); playEvents(); SND.play('turn');
  await wait(450);
  while(duel===D && SNAP.revealNext(g)){ renderDuel(); playEvents(); await wait(700); }
  if(duel!==D) return;
  /* 2. combat, lieu par lieu */
  await bannerW(`Tour ${g.turn} : Combat`);
  for(let l=0;l<SNAP.NLOC;l++){ if(duel!==D) return; await combatAt(D, l); }
  if(duel!==D) return;
  D.focus = null;
  SNAP.afterCombat(g, true); renderDuel(); playEvents();
  if(g.over){ await wait(500); D.busy = false; return finishDuel(); }
  await wait(300);
  await bannerW(g.turn===SNAP.TURNS ? 'Dernier tour · 3 dégâts par lieu' : (g.turn===3 || g.turn===5) ? `Tour ${g.turn} · ${locValue(g.turn)} dégâts par lieu` : `Tour ${g.turn}`);
  if(duel!==D) return;
  D.busy = false; renderDuel(); startTimer();
};
$('#dret').onclick = async ()=>{
  if(!duel || duel.busy || duel.over) return;
  const st = duel.g.stake;
  if(await ask('Battre en retraite ?', `Vous perdez ${st} point${st>1?'s':''} de rang, sans crédits.`, 'Retraite')){ SNAP.retreat(duel.g,'p'); finishDuel(); }
};
function finishDuel(){
  stopTimer();
  if(!duel || duel.over) return; duel.over = true; duel.busy = true;
  const g = duel.g, L = LEVELS[duel.level], st = g.stake, won = g.winner==='p', draw = !g.winner;
  bump('play', g.played.p); bump('duels',1);
  let lunes = 0, cubes = 0, title, text;
  if(won){ save.st.w++; bump('win',1); lunes = L.win*st; cubes = st; }
  else if(draw){ lunes = 5; }
  else { save.st.l++; cubes = -st; lunes = g.retreat==='p' ? 0 : 5; }
  const before = rankInfo(save.rank).i, r0 = save.rank;
  save.rank = Math.max(0, save.rank + cubes); cubes = save.rank - r0; addLunes(lunes); persist(); renderDuel();
  const pv = `Vos PV : ${g.hp.p} · l'ombre : ${g.hp.e}.`, how = g.ko ? ' (KO)' : g.tie ? ' Départagé par les lieux menés.' : '';
  if(g.retreat==='e'){ title = 'Victoire !'; text = "L'ombre a battu en retraite."; }
  else if(g.retreat==='p'){ title = 'Retraite'; text = 'Vous avez quitté le duel.'; }
  else if(won){ title = g.ko ? 'K.-O. !' : 'Victoire !'; text = `${pv}${how}`; }
  else if(draw){ title = 'Égalité'; text = `${pv} Personne ne l'emporte.`; }
  else { title = 'Défaite'; text = `${pv}${how}`; }
  text += ` ${cubes>0?'+':''}${cubes} point${Math.abs(cubes)>1?'s':''} de rang${lunes?`, +${lunes} crédits`:''}.`;
  const after = rankInfo(save.rank); if(after.i>before) text += ` Nouveau rang : ${after.name} !`;
  SND.play(won?'win':'lose');
  $('#dovt').textContent = title; $('#dovx').textContent = text;
  setTimeout(()=>{ if(!$('#dover').open) $('#dover').showModal(); }, 400);
}
function leaveDuel(){ hideTip(); stopTimer(); $('#dover').close(); const d = duel; duel = null; go('home'); return d; }
$('#dovback').onclick = ()=>{ leaveDuel(); };
$('#dovagain').onclick = ()=>{ const d = leaveDuel(); if(d) startDuel(d.loan ? SNAP.loanDeck() : d.ids.slice(), d.hero, d.loan); };
$('#dover').addEventListener('cancel', e=>{ e.preventDefault(); $('#dovback').click(); });
