/* ============================================================
   DUEL : interface (le moteur est dans engine.js)
   ============================================================ */
let duel = null;
function startDuel(ids, hero, loan){
  const others = HERO_KEYS.filter(k=>k!==hero), he = others[Math.floor(Math.random()*others.length)];
  duel = {g: SNAP.newGame(ids, SNAP.aiDeck(save.lvl), {heroP:hero, heroE:he}), level:save.lvl, sel:null, info:null, busy:false, over:false, loan, hero, ids};
  go('duel'); SND.play('turn'); renderDuel(); playEvents(); banner('Tour 1');
}
RENDER.duel = ()=>{ if(duel) renderDuel(); };

/* ---- rendu ---- */
const hiddenArt = () => imgTag(svgUrl('hid', ()=>{ const r = rng(4242); return '<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice">'+comicBg(r,225,'hid_U_',100,60)+'<text x="100" y="78" text-anchor="middle" font-size="44" font-weight="800" fill="#fff" opacity=".85" font-family="sans-serif">?</text><rect width="200" height="130" fill="url(#hid_U_v)"/></svg>'; }));
function boardCard(c){ const C = CARD(c.id); return `<div class="bslot" data-uid="${c.uid}" role="button" tabindex="0" aria-label="${esc(C.name)}, ${c.atk} dégâts, ${Math.max(0,c.hp)} vie">${cardHTML(C,{atk:c.atk, hp:c.hp, max:c.max, noCost:true})}</div>`; }
function stagedCard(q){ const C = CARD(q.id); return `<div class="bslot staged" data-staged="${q.uid}" role="button" tabindex="0" aria-label="${esc(C.name)}, reprendre">${cardHTML(C,{noCost:true})}</div>`; }
function sideGrid(g, s, l){
  const cap = SNAP.capOf(g,l), cards = {};
  g.board[s][l].forEach(c=>{ cards[c.slot] = boardCard(c); });
  if(s==='p') g.side.p.staged.filter(q=>q.loc===l).forEach(q=>{ cards[q.slot] = stagedCard(q); });
  if(WIDE.matches) return [0,1,2,3].map(i=>cards[i] || (i<cap ? '<span class="slotc"></span>' : '<span></span>')).join('');
  const order = s==='e' ? [2,3,0,1] : [0,1,2,3];
  /* sur téléphone : on masque la rangée du fond si elle est vide */
  const back = s==='e' ? [2,3] : [2,3], used = back.some(i=>cards[i]) || [0,1].every(i=>cards[i] || i>=cap);
  return order.map(i=>{ if(cards[i]) return cards[i]; if(i>=cap) return '<span></span>'; if(back.includes(i) && !used) return ''; return '<span class="slotc"></span>'; }).join('');
}
const WIDE = matchMedia('(min-width: 900px)');
WIDE.addEventListener('change', ()=>{ if(duel && current==='duel') renderDuel(); });
function heroBtn(g,s){ return `<span class="hp-face">${heroArtC(g.hero[s])}</span><span class="hp-name">${esc(HEROES[g.hero[s]].n)}</span>`; }
function powerBtn(g,s){
  const P = HEROES[g.hero[s]].pw, S = g.side[s];
  const state = s==='p' ? (S.hp ? 'Annuler' : S.hpUsed ? 'Utilisée' : '') : (S.hpUsed ? 'Utilisée' : '');
  return `<span class="pc">${P.cost}</span><span class="pn">${esc(P.n)}</span>${state?`<span class="ps">${state}</span>`:''}`;
}
function renderDuel(){
  if(!duel) return;
  const g = duel.g, my = !duel.busy && !g.over, sel = duel.sel;
  const selId = (sel!=null && sel!=='hp') ? g.side.p.hand[sel] : (sel==='hp' ? -1 : null);
  let html = '';
  for(let l=0;l<3;l++){
    const L = g.locs[l], def = LOCS[L.i], pe = SNAP.locHp(g,'e',l), pp = SNAP.locHp(g,'p',l);
    const can = my && (sel==='hp' ? SNAP.canPower(g,'p',l) : (selId!=null && SNAP.canPlay(g,'p',sel,l)));
    const hpHere = g.side.p.hp && g.side.p.hp.loc===l && SNAP.heroPw(g,'p').target;
    html += `<div class="lc${selId!=null && my ? (can?' drop':' nodrop') : ''}" data-l="${l}">
      <div class="ls e">${sideGrid(g,'e',l)}</div>
      <div class="loc">
        <span class="lp e${pe>pp?' lead':''}" title="Vie totale adverse">${pe}</span>
        <button class="lt${L.rev?'':' hidden'}" data-lt="${l}" aria-label="${L.rev?esc(def.n):'Lieu caché'}">
          <span class="la">${L.rev ? locArtC(L.i) : hiddenArt()}</span><span class="lshade"></span>
          <span class="ln">${L.rev ? esc(def.n) : '?'}</span><span class="lx">${L.rev ? esc(def.t) : `Révélé au tour ${l+1}`}</span>
        </button>
        <span class="lp p${pp>pe?' lead':''}" title="Votre vie totale">${pp}</span>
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
  hb.setAttribute('aria-label', `${HEROES[g.hero.p].n} : ${SNAP.heroPw(g,'p').n}, ${SNAP.heroPw(g,'p').cost} énergie`);
  const H = g.side.p.hand;
  $('#dhand').innerHTML = H.length ? H.map((id,i)=>{ const c = CARD(id), okc = my && SNAP.canPlay(g,'p',i); return `<div class="hcw${okc?' ok':' no'}${sel===i?' sel':''}" data-hand="${i}" role="button" tabindex="0" aria-label="${esc(c.name)}, coût ${c.cost}, ${c.atk} dégâts, ${c.hp} vie" style="--i:${(i - (H.length-1)/2).toFixed(2)}">${cardHTML(c)}</div>`; }).join('') : '<p class="hint">Votre main est vide.</p>';
  $('#denergy').textContent = g.side.p.energy;
  $('#dturn').textContent = `${g.turn}/${SNAP.TURNS}`;
  $('#dend').disabled = !my;
  let st = `Mise ×${g.stake}`; if(g.pend) st += ` → ×${g.stake*Math.pow(2,g.pend)}`;
  $('#dstake').textContent = st;
  $('#dsnap').disabled = !my || g.snapped.p; $('#dsnap').textContent = g.snapped.p ? 'Doublée' : 'Doubler';
  $('#dret').disabled = !my;
  $('#dinfo').innerHTML = infoHTML(g); $('#dinfo').classList.toggle('idle', !duel.info && duel.sel==null && !duel.busy && g.turn>1);
}
function infoHTML(g){
  const i = duel.info;
  if(i && i.k==='card'){ const c = CARD(i.id); return `<b>${esc(c.name)}</b><p>${i.atk} dégâts · ${Math.max(0,i.hp)}/${i.max} vie. ${esc(c.flav)}</p>`; }
  if(i && i.k==='hero'){ const H = HEROES[g.hero[i.s]]; return `<b>${i.s==='p'?'Votre héros':"L'ombre"} : ${esc(H.n)}</b><p>${esc(H.pw.n)} (${H.pw.cost} énergie) : ${esc(H.pw.txt)}</p>`; }
  if(i && i.k==='loc'){ const L = g.locs[i.l]; return L.rev ? `<b>${esc(LOCS[L.i].n)}</b><p>${esc(LOCS[L.i].t)}</p>` : `<b>Lieu caché</b><p>Il se révélera au début du tour ${i.l+1}.</p>`; }
  if(duel.busy) return `<b>Révélation et combat…</b><p>Les cartes face à face s'infligent leurs dégâts.</p>`;
  if(duel.sel==='hp'){ const P = SNAP.heroPw(g,'p'); return `<b>${esc(P.n)}</b><p>${esc(P.txt)} Touchez un lieu éclairé.</p>`; }
  if(duel.sel!=null){ const c = CARD(g.side.p.hand[duel.sel]); return `<b>${esc(c.name)} · ${c.atk} dégâts · ${c.hp} vie</b><p>Touchez un lieu éclairé ou glissez la carte.</p>`; }
  return `<b>Tour ${g.turn} : à vous</b><p>Posez des cartes. En fin de tour, les cartes face à face se frappent. Après 6 tours, chaque lieu revient au camp qui a le plus de vie.</p>`;
}

/* ---- animations ---- */
function floatOn(el, txt, good){ if(!el) return; const f = document.createElement('span'); f.className = 'flt'+(good?' g':''); f.textContent = txt; el.appendChild(f); setTimeout(()=>f.remove(), 1000); }
function banner(t){ const b = document.createElement('div'); b.className = 'banner'; b.textContent = t; $('#dgame').appendChild(b); setTimeout(()=>b.remove(), 1300); }
function playEvents(){
  if(!duel) return; const g = duel.g, evs = g.ev.splice(0), done = new Set();
  const snd = n => { if(!done.has(n)){ done.add(n); SND.play(n); } };
  const slot = uid => document.querySelector(`.bslot[data-uid="${uid}"]`);
  evs.forEach(e=>{
    const el = e.uid ? slot(e.uid) : null;
    if(e.k==='reveal'||e.k==='tok'){ if(el) el.classList.add('pop'); snd('flip'); }
    else if(e.k==='atk'){ if(el) el.classList.add(el.closest('.ls.p') ? 'lunge-p' : 'lunge-e'); snd('hit'); }
    else if(e.k==='hit'){ floatOn(el, '-'+e.n, false); }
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
function tryStage(i,l){
  const g = duel.g;
  if(SNAP.stage(g,'p',i,l)){ duel.sel = null; duel.info = null; SND.play('flip'); renderDuel(); return true; }
  SND.play('deny'); const why = SNAP.locked(g,'p',l); toast(why || (SNAP.freeSlot(g,'p',l)<0 ? 'Ce lieu est plein.' : "Pas assez d'énergie.")); renderDuel(); return false;
}
function tryPower(l){ if(SNAP.stagePower(duel.g,'p',l)){ duel.sel = null; SND.play('cast'); renderDuel(); return true; } SND.play('deny'); toast('Impossible ici.'); renderDuel(); return false; }
function clickPower(){
  const g = duel.g;
  if(g.side.p.hp){ SNAP.cancelPower(g,'p'); duel.sel = null; SND.play('click'); renderDuel(); return; }
  if(!SNAP.canPower(g,'p')){ duel.info = {k:'hero', s:'p'}; SND.play('deny'); renderDuel(); return; }
  if(!SNAP.heroPw(g,'p').target){ SNAP.stagePower(g,'p',0); duel.sel = null; SND.play('cast'); renderDuel(); return; }
  duel.sel = duel.sel==='hp' ? null : 'hp'; duel.info = null; SND.play('click'); renderDuel();
}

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
    if(drag.kind==='hp' && (!SNAP.canPower(duel.g,'p') || !SNAP.heroPw(duel.g,'p').target)){ drag = null; return; }
    drag.moved = true;
    const r = drag.src.getBoundingClientRect(), gh = drag.src.cloneNode(true);
    gh.classList.add('ghost-drag'); gh.style.width = r.width+'px'; gh.style.height = r.height+'px'; gh.removeAttribute('id');
    document.body.appendChild(gh); drag.ghost = gh; drag.w = r.width; drag.h = r.height;
    if(drag.kind==='hand') duel.sel = drag.i;
    else if(drag.kind==='hp') duel.sel = 'hp';
    else { const q = duel.g.side.p.staged.find(x=>x.uid===drag.uid); if(q){ SNAP.unstage(duel.g,'p',q.uid); drag.kind = 'hand'; drag.i = duel.g.side.p.hand.length-1; duel.sel = drag.i; } }
    duel.info = null; renderDuel(); document.body.classList.add('dragging');
  }
  drag.ghost.style.transform = `translate(${e.clientX - drag.w/2}px, ${e.clientY - drag.h*.6}px) rotate(-4deg) scale(1.06)`;
  $$('.lc.hover').forEach(x=>x.classList.remove('hover'));
  const over = document.elementFromPoint(e.clientX, e.clientY), lc = over && over.closest && over.closest('.lc');
  if(lc && lc.classList.contains('drop')) lc.classList.add('hover');
  e.preventDefault();
}, {passive:false});
function endDrag(e){
  if(!drag) return;
  const d = drag; drag = null;
  if(!d.moved) return;
  lastDrop = Date.now(); document.body.classList.remove('dragging');
  if(d.ghost) d.ghost.remove();
  $$('.lc.hover').forEach(x=>x.classList.remove('hover'));
  const over = e && document.elementFromPoint(e.clientX, e.clientY), lc = over && over.closest && over.closest('.lc');
  if(lc){ const l = +lc.dataset.l; if(d.kind==='hp') tryPower(l); else tryStage(d.i, l); }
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
  if(e.target.closest('#dhp')){ if(my) clickPower(); return; }
  if(e.target.closest('#hpE') || e.target.closest('#heroE')){ duel.info = {k:'hero', s:'e'}; renderDuel(); return; }
  if(e.target.closest('#heroP')){ duel.info = {k:'hero', s:'p'}; renderDuel(); return; }
  if(e.target.closest('[data-hpcancel]') && my){ SNAP.cancelPower(g,'p'); SND.play('click'); renderDuel(); return; }
  if(hand){ const i = +hand.dataset.hand; duel.sel = duel.sel===i ? null : i; duel.info = null; SND.play('click'); renderDuel(); return; }
  if(staged && my){ SNAP.unstage(g,'p',+staged.dataset.staged); duel.info = null; SND.play('click'); renderDuel(); return; }
  if(lc && my && duel.sel==='hp'){ tryPower(+lc.dataset.l); return; }
  if(lc && my && duel.sel!=null){ tryStage(duel.sel, +lc.dataset.l); return; }
  if(bs){ const c = SNAP.findCard(g,+bs.dataset.uid); if(c){ duel.info = {k:'card', id:c.id, atk:c.atk, hp:c.hp, max:c.max}; renderDuel(); } return; }
  if(lt){ duel.info = {k:'loc', l:+lt.dataset.lt}; renderDuel(); return; }
  if(duel.sel!=null){ duel.sel = null; renderDuel(); }
});
const wait = ms => new Promise(r=>setTimeout(r, reduceM ? Math.min(ms,120) : ms));
$('#dend').onclick = async ()=>{
  if(!duel || duel.busy || duel.g.over) return;
  const D = duel, g = D.g;
  D.sel = null; D.info = null; D.busy = true;
  SNAP.aiTurn(g,'e',D.level);
  if(g.over){ renderDuel(); playEvents(); return finishDuel(); }
  SNAP.endTurn(g); renderDuel(); playEvents(); SND.play('turn');
  await wait(380);
  while(duel===D && SNAP.revealNext(g)){ renderDuel(); playEvents(); await wait(520); }
  if(duel!==D) return;
  if(SNAP.strike(g)){ renderDuel(); playEvents(); await wait(650);
    const dead = [];
    for(const s of ['p','e']) for(let l=0;l<3;l++) g.board[s][l].forEach(c=>{ if(c.hp<=0) dead.push(c.uid); });
    dead.forEach(u=>{ const el = document.querySelector(`.bslot[data-uid="${u}"]`); if(el) el.classList.add('dying'); });
    if(dead.length) await wait(480);
  }
  if(duel!==D) return;
  SNAP.afterCombat(g); D.busy = false; renderDuel(); playEvents();
  if(g.over) return setTimeout(finishDuel, 600);
  banner(g.turn===SNAP.TURNS ? 'Dernier tour · mise doublée' : `Tour ${g.turn}`);
};
$('#dsnap').onclick = ()=>{ if(!duel || duel.busy) return; if(SNAP.snap(duel.g,'p')){ SND.play('coin'); toast('Mise doublée au prochain tour.'); duel.g.ev.length = 0; renderDuel(); } };
$('#dret').onclick = async ()=>{
  if(!duel || duel.busy || duel.over) return;
  const st = duel.g.stake;
  if(await ask('Battre en retraite ?', `Vous perdez ${st} point${st>1?'s':''} de rang (la mise actuelle), sans crédits.`, 'Retraite')){ SNAP.retreat(duel.g,'p'); finishDuel(); }
};
function finishDuel(){
  if(!duel || duel.over) return; duel.over = true; duel.busy = true;
  const g = duel.g, L = LEVELS[duel.level], st = g.stake, won = g.winner==='p', draw = !g.winner;
  bump('play', g.played.p); bump('duels',1);
  let lunes = 0, cubes = 0, title, text;
  if(won){ save.st.w++; bump('win',1); lunes = L.win*st; cubes = st; }
  else if(draw){ lunes = 5; }
  else { save.st.l++; cubes = -st; lunes = g.retreat==='p' ? 0 : 5; }
  const before = rankInfo(save.rank).i, r0 = save.rank;
  save.rank = Math.max(0, save.rank + cubes); cubes = save.rank - r0; addLunes(lunes); persist(); renderDuel();
  const ws = SNAP.standing(g);
  if(g.retreat==='e'){ title = 'Victoire !'; text = "L'ombre a battu en retraite."; }
  else if(g.retreat==='p'){ title = 'Retraite'; text = 'Vous avez quitté le duel.'; }
  else if(won){ title = 'Victoire !'; text = `Vous gagnez ${ws.wp} lieu${ws.wp>1?'x':''} sur 3.`; }
  else if(draw){ title = 'Égalité'; text = "Personne ne l'emporte."; }
  else { title = 'Défaite'; text = `L'ombre gagne ${ws.we} lieu${ws.we>1?'x':''} sur 3.`; }
  text += ` Mise ×${st} : ${cubes>0?'+':''}${cubes} point${Math.abs(cubes)>1?'s':''} de rang${lunes?`, +${lunes} crédits`:''}.`;
  const after = rankInfo(save.rank); if(after.i>before) text += ` Nouveau rang : ${after.name} !`;
  SND.play(won?'win':'lose');
  $('#dovt').textContent = title; $('#dovx').textContent = text;
  setTimeout(()=>{ if(!$('#dover').open) $('#dover').showModal(); }, 400);
}
function leaveDuel(){ $('#dover').close(); const d = duel; duel = null; go('home'); return d; }
$('#dovback').onclick = ()=>{ leaveDuel(); };
$('#dovagain').onclick = ()=>{ const d = leaveDuel(); if(d) startDuel(d.loan ? SNAP.loanDeck() : d.ids.slice(), d.hero, d.loan); };
$('#dover').addEventListener('cancel', e=>{ e.preventDefault(); $('#dovback').click(); });
