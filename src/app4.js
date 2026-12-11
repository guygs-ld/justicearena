/* ============================================================
   DUEL façon Snap : interface (le moteur est dans engine.js)
   ============================================================ */
const LEVELS = [
  {n:'Apprenti', d:'Adversaire hésitant, cartes simples', win:10},
  {n:'Combattant', d:'Adversaire réfléchi', win:15},
  {n:'Maître', d:'Adversaire redoutable, cartes légendaires', win:20}
];
let duelLevel = 1, duel = null, duelHero = null;
function rankInfo(n){ const i = Math.min(RANKS.length-1, Math.floor(n/10)); return {name:RANKS[i], next: i<RANKS.length-1 ? (i+1)*10 : null, i}; }
function deckOk(d){ return d.ids.length===DECK_MAX && new Set(d.ids).size===DECK_MAX && d.ids.every(id=>save.counts[id]>0 && (!CARD(id).cls || CARD(id).cls===d.h)); }
function renderDuelSetup(){
  $('#dsetup').hidden = !!duel; $('#dgame').hidden = !duel;
  if(duel) return renderDuel();
  const R = rankInfo(save.rank);
  $('#rankbox').innerHTML = `<b>Rang : ${R.name}</b><span>${save.rank} point${save.rank>1?'s':''} de rang${R.next?` · prochain rang à ${R.next}`:''}</span><div class="bar"><i style="width:${R.next ? (save.rank%10)*10 : 100}%"></i></div>`;
  if(!duelHero) duelHero = (save.decks[save.ds] && save.decks[save.ds].h) || 'sup';
  $('#heroes').innerHTML = HERO_KEYS.map(k=>{ const H = HEROES[k]; return `<button class="htile" data-hero="${k}" aria-pressed="${k===duelHero}"><span class="ha">${heroArtC(k)}</span><span class="hb"><b>${H.n}</b><i>${esc(H.pw.n)} · ${H.pw.cost} énergie</i><small>${esc(H.pw.txt)}</small><small style="color:#ffc21a;margin-top:3px">Exclusive : ${esc(CARD(H.leg).name)}</small></span></button>`; }).join('');
  const opts = save.decks.map((d,i)=>({d,i})).filter(x=>x.d.h===duelHero && deckOk(x.d)).map(x=>`<option value="${x.i}" ${x.i===save.ds?'selected':''}>${esc(x.d.n)}</option>`);
  opts.push(`<option value="loan">Deck d'emprunt (cartes génériques + ${esc(CARD(HEROES[duelHero].leg).name)})</option>`);
  $('#dsel').innerHTML = opts.join('');
  $('#lvls').innerHTML = LEVELS.map((l,i)=>`<button class="lvl" data-l="${i}" aria-pressed="${i===duelLevel}"><b>${l.n}</b><small>${l.d}</small><small>Victoire : ${l.win} cr × la mise</small></button>`).join('');
  $('#dnote').textContent = opts.length>1 ? '' : `Aucun deck complet pour ${HEROES[duelHero].n}. Créez-en un dans la Collection en cliquant sur le héros, ou jouez avec le deck d'emprunt.`;
}
$('#heroes').addEventListener('click', e=>{ const b = e.target.closest('[data-hero]'); if(!b) return; duelHero = b.dataset.hero; SND.play('click'); renderDuelSetup(); });
$('#lvls').addEventListener('click', e=>{ const b = e.target.closest('.lvl'); if(!b) return; duelLevel = +b.dataset.l; SND.play('click'); renderDuelSetup(); });
$('#dgo').onclick = startDuel;
function startDuel(){
  const v = $('#dsel').value, loan = v==='loan';
  const ids = loan ? SNAP.loanDeck(duelHero) : (save.decks[+v] && deckOk(save.decks[+v]) ? save.decks[+v].ids.slice() : null);
  if(!ids) return;
  const others = HERO_KEYS.filter(k=>k!==duelHero), he = others[Math.floor(Math.random()*others.length)];
  duel = {g: SNAP.newGame(ids, SNAP.aiDeck(duelLevel, he), {heroP:duelHero, heroE:he}), level:duelLevel, sel:null, info:null, busy:false, over:false, loan};
  $('#dsetup').hidden = true; $('#dgame').hidden = false; document.body.classList.add('induel'); window.scrollTo(0,0);
  SND.play('turn'); renderDuel(); playEvents(); banner('Tour 1');
}

/* ---- rendu ---- */
function boardCard(g,c){
  const p = SNAP.power(g,c), b = CARD(c.id).pow;
  return `<div class="bslot" data-uid="${c.uid}" role="button" tabindex="0" aria-label="${esc(CARD(c.id).name)}, puissance ${p}">${cardHTML(CARD(c.id),{pow:p, powCls:p>b?'up':p<b?'down':''})}</div>`;
}
function stagedCard(q){ return `<div class="bslot staged" data-staged="${q.uid}" role="button" tabindex="0" aria-label="${esc(CARD(q.id).name)}, reprendre">${cardHTML(CARD(q.id))}</div>`; }
const locArtC = i => imgTag(svgUrl('l'+i, ()=>locArt(i)));
const hiddenArt = () => imgTag(svgUrl('hid', ()=>{ const r = rng(4242); return '<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice">'+comicBg(r,225,'hid_U_',100,60)+'<text x="100" y="78" text-anchor="middle" font-size="44" font-weight="800" fill="#fff" opacity=".85" font-family="sans-serif">?</text><rect width="200" height="130" fill="url(#hid_U_v)"/></svg>'; }));
function heroBtn(g,s){
  const H = HEROES[g.hero[s]];
  return `<span class="hp-face">${heroArtC(g.hero[s])}</span><span class="hp-name">${esc(H.n)}</span>`;
}
function powerBtn(g,s){
  const P = HEROES[g.hero[s]].pw, S = g.side[s];
  const state = s==='p' ? (S.hp ? 'Annuler' : S.hpUsed ? 'Utilisée' : '') : (S.hpUsed ? 'Utilisée' : '');
  return `<span class="pc">${P.cost}</span><span class="pn">${esc(P.n)}</span>${state?`<span class="ps">${state}</span>`:''}`;
}
/* Cases vides : sur petit écran, on ne garde que la rangée utile */
const SMALL = matchMedia('(max-width: 700px)');
function padSlots(n, cap){ if(n>=cap) return 0; if(!SMALL.matches) return cap-n; const row = Math.min(2,cap); return Math.min(cap-n, Math.ceil((n+1)/row)*row - n); }
function renderDuel(){
  if(!duel) return;
  const g = duel.g, my = !duel.busy && !g.over, sel = duel.sel;
  const selId = (sel!=null && sel!=='hp') ? g.side.p.hand[sel] : (sel==='hp' ? -1 : null);
  let html = '';
  for(let l=0;l<3;l++){
    const L = g.locs[l], def = LOCS[L.i];
    const pe = SNAP.locPow(g,'e',l), pp = SNAP.locPow(g,'p',l);
    const ecards = g.board.e[l], pst = g.side.p.staged.filter(q=>q.loc===l);
    const eside = ecards.map(c=>boardCard(g,c)).join('');
    const pside = g.board.p[l].map(c=>boardCard(g,c)).join('') + pst.map(stagedCard).join('');
    const pcount = g.board.p[l].length + pst.length;
    const hpSel = sel==='hp', can = my && (hpSel ? SNAP.canPower(g,'p',l) : (selId!=null && SNAP.canPlay(g,'p',sel,l)));
    const hpHere = g.side.p.hp && g.side.p.hp.loc===l && SNAP.heroPw(g,'p').target;
    html += `<div class="lc${selId!=null && my ? (can?' drop':' nodrop') : ''}" data-l="${l}">
      <div class="ls e">${'<span class="slotc"></span>'.repeat(padSlots(ecards.length,4))}${eside}</div>
      <div class="loc">
        <span class="lp e${pe>pp?' lead':''}">${pe}</span>
        <button class="lt${L.rev?'':' hidden'}" data-lt="${l}" aria-label="${L.rev?esc(def.n):'Lieu caché'}">
          <span class="la">${L.rev ? locArtC(L.i) : hiddenArt()}</span><span class="lshade"></span>
          <span class="ln">${L.rev ? esc(def.n) : ''}</span><span class="lx">${L.rev ? esc(def.t) : (l+1===g.turn+1 ? 'Révélé au prochain tour' : `Révélé au tour ${l+1}`)}</span>
        </button>
        <span class="lp p${pp>pe?' lead':''}">${pp}</span>
        ${hpHere ? `<button class="hpm" data-hpcancel="1">⚡ ${esc(SNAP.heroPw(g,'p').n)} ↩</button>` : ''}
      </div>
      <div class="ls p">${pside}${'<span class="slotc"></span>'.repeat(padSlots(pcount,SNAP.capOf(g,l)))}</div>
    </div>`;
  }
  $('#sgboard').innerHTML = html;
  $('#heroE').innerHTML = heroBtn(g,'e'); $('#heroP').innerHTML = heroBtn(g,'p');
  $('#hpE').innerHTML = powerBtn(g,'e'); $('#hpE').className = 'hpc e' + (g.side.e.hpUsed?' used':'');
  const hb = $('#dhp'), used = g.side.p.hpUsed, staged = !!g.side.p.hp, ok = my && SNAP.canPower(g,'p');
  hb.innerHTML = powerBtn(g,'p');
  hb.className = 'hpc p' + (sel==='hp'?' sel':'') + (used?' used':'') + (staged?' staged':'') + (!staged && !used && ok?' ok':'');
  hb.setAttribute('aria-label', `${HEROES[g.hero.p].n} : ${SNAP.heroPw(g,'p').n}, ${SNAP.heroPw(g,'p').cost} énergie`);
  $('#opp').textContent = `${g.side.e.hand.length} carte${g.side.e.hand.length>1?'s':''} en main`;
  const H = g.side.p.hand;
  $('#dhand').innerHTML = H.length ? H.map((id,i)=>{ const c = CARD(id), okc = my && SNAP.canPlay(g,'p',i); return `<div class="hcw${okc?' ok':' no'}${sel===i?' sel':''}" data-hand="${i}" role="button" tabindex="0" aria-label="${esc(c.name)}, coût ${c.cost}, puissance ${c.pow}" style="--i:${i - (H.length-1)/2}">${cardHTML(c)}</div>`; }).join('') : '<p class="hint">Votre main est vide.</p>';
  $('#denergy').innerHTML = `${g.side.p.energy}`;
  $('#dturn').textContent = `${g.turn}/${SNAP.TURNS}`;
  $('#dend').disabled = !my;
  let st = `Mise ×${g.stake}`; if(g.pend) st += ` → ×${g.stake*Math.pow(2,g.pend)}`;
  $('#dstake').textContent = st;
  $('#dsnap').disabled = !my || g.snapped.p; $('#dsnap').textContent = g.snapped.p ? 'Mise doublée' : 'Doubler';
  $('#dret').disabled = !my;
  $('#dinfo').innerHTML = infoHTML(g); $('#dinfo').classList.toggle('idle', !duel.info && duel.sel==null && !duel.busy);
  $('#dlogl').innerHTML = g.log.slice(-40).map(t=>`<li>${esc(t)}</li>`).join('');
}
function infoHTML(g){
  const i = duel.info;
  if(i && i.k==='card'){ const c = CARD(i.id); return `<div><b>${esc(c.name)} · coût ${c.cost} · puissance ${i.pow!=null?i.pow:c.pow}</b><p>${c.rule?ruleHTML(c.rule):'Aucune capacité.'}</p></div>`; }
  if(i && i.k==='hero'){ const H = HEROES[g.hero[i.s]]; return `<div><b>${i.s==='p'?'Votre héros':"Héros de l'ombre"} : ${esc(H.n)}</b><p>${esc(H.pw.n)} (${H.pw.cost} énergie) : ${esc(H.pw.txt)}</p></div>`; }
  if(i && i.k==='loc'){ const L = g.locs[i.l]; return L.rev ? `<div><b>${esc(LOCS[L.i].n)}</b><p>${esc(LOCS[L.i].t)}</p></div>` : `<div><b>Lieu caché</b><p>Il se révélera au début du tour ${i.l+1}.</p></div>`; }
  if(duel.busy) return `<div><b>Révélation…</b><p>${g.first==='p'?'Vous menez : vos cartes se révèlent en premier.':"L'ombre mène : ses cartes se révèlent en premier."}</p></div>`;
  if(duel.sel==='hp'){ const P = SNAP.heroPw(g,'p'); return `<div><b>${esc(P.n)}</b><p>${esc(P.txt)} Glissez ou touchez un lieu éclairé.</p></div>`; }
  if(duel.sel!=null){ const c = CARD(g.side.p.hand[duel.sel]); return `<div><b>${esc(c.name)}</b><p>${c.rule?ruleHTML(c.rule):'Aucune capacité.'} Glissez la carte ou touchez un lieu éclairé.</p></div>`; }
  return `<div><b>Tour ${g.turn} : à vous</b><p>Glissez vos cartes sur un lieu (ou touchez une carte puis un lieu). Touchez une carte posée pour la reprendre.</p></div>`;
}

/* ---- animations ---- */
function floatOn(el, txt, good){ if(!el) return; const f = document.createElement('span'); f.className = 'fl'+(good?' g':''); f.textContent = txt; el.appendChild(f); setTimeout(()=>f.remove(), 1000); }
function banner(t){ const b = document.createElement('div'); b.className = 'banner'; b.textContent = t; $('#dgame').appendChild(b); setTimeout(()=>b.remove(), 1400); }
function playEvents(){
  if(!duel) return; const g = duel.g, evs = g.ev.splice(0), done = new Set();
  const snd = n => { if(!done.has(n)){ done.add(n); SND.play(n); } };
  evs.forEach(e=>{
    const el = e.uid ? document.querySelector(`.bslot[data-uid="${e.uid}"]`) : null;
    if(e.k==='reveal'||e.k==='tok'){ if(el) el.classList.add('pop'); snd('flip'); }
    else if(e.k==='mod'){ floatOn(el, (e.n>0?'+':'')+e.n, e.n>0); snd(e.n>0?'heal':'hit'); }
    else if(e.k==='die'){ snd('die'); }
    else if(e.k==='loc'){ const t = document.querySelector(`.lt[data-lt="${e.l}"]`); if(t) t.classList.add('reveal'); snd('cast'); }
    else if(e.k==='draw' && e.s==='p') snd('draw');
    else if(e.k==='snap' && e.s==='e'){ toast("L'ombre double la mise !"); snd('coin'); }
    else if(e.k==='bounce'||e.k==='disc') snd('cast');
    else if(e.k==='power'){ const P = HEROES[g.hero[e.s]].pw; const t = P.target ? document.querySelector(`.lc[data-l="${e.loc}"] .lt`) : $(e.s==='p'?'#heroP':'#heroE'); floatOn(t, P.n, e.s==='p'); const pb = $(e.s==='p'?'#dhp':'#hpE'); pb.classList.add('fire'); setTimeout(()=>pb.classList.remove('fire'),700); if(e.s==='e') toast(`L'ombre utilise ${P.n}.`); snd('epic'); }
  });
}

/* ---- actions ---- */
function tryStage(i,l){
  const g = duel.g;
  if(SNAP.stage(g,'p',i,l)){ duel.sel = null; duel.info = null; SND.play('flip'); renderDuel(); const el = document.querySelector(`.lc[data-l="${l}"] .bslot.staged:last-of-type`); if(el) el.classList.add('pop'); return true; }
  SND.play('deny'); const why = SNAP.locked(g,'p',l); toast(why || (SNAP.occupied(g,'p',l)>=SNAP.capOf(g,l) ? 'Ce lieu est plein.' : "Pas assez d'énergie.")); renderDuel(); return false;
}
function tryPower(l){
  const g = duel.g;
  if(SNAP.stagePower(g,'p',l)){ duel.sel = null; SND.play('cast'); renderDuel(); return true; }
  SND.play('deny'); toast('Impossible ici.'); renderDuel(); return false;
}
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

/* ---- clics ---- */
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
  if(bs){ const c = SNAP.findCard(g,+bs.dataset.uid); if(c){ duel.info = {k:'card', id:c.id, pow:SNAP.power(g,c)}; renderDuel(); } return; }
  if(lt){ duel.info = {k:'loc', l:+lt.dataset.lt}; renderDuel(); return; }
});
$('#dend').onclick = ()=>{
  if(!duel || duel.busy || duel.g.over) return;
  const g = duel.g;
  duel.sel = null; duel.info = null; duel.busy = true;
  SNAP.aiTurn(g,'e',duel.level);
  if(g.over){ renderDuel(); playEvents(); return finishDuel(); }
  SNAP.endTurn(g); renderDuel(); playEvents(); SND.play('turn');
  const step = ()=>{
    if(!duel) return;
    const r = SNAP.revealNext(g);
    if(r){ renderDuel(); playEvents(); setTimeout(step, 620); return; }
    SNAP.finishTurn(g); duel.busy = false; renderDuel(); playEvents();
    if(g.over) return setTimeout(finishDuel, 700);
    banner(g.turn===SNAP.TURNS ? 'Dernier tour · mise doublée' : `Tour ${g.turn}`);
  };
  setTimeout(step, 450);
};
$('#dsnap').onclick = ()=>{ if(!duel || duel.busy) return; if(SNAP.snap(duel.g,'p')){ SND.play('coin'); toast('Mise doublée au prochain tour.'); duel.g.ev.length = 0; renderDuel(); } };
$('#dret').onclick = async ()=>{
  if(!duel || duel.busy || duel.over) return;
  const st = duel.g.stake;
  if(await ask('Battre en retraite ?', `Vous perdez ${st} point${st>1?'s':''} de rang (la mise actuelle), sans crédits. Continuer peut coûter plus si vous perdez.`, 'Retraite')){ SNAP.retreat(duel.g,'p'); finishDuel(); }
};
function finishDuel(){
  if(!duel || duel.over) return; duel.over = true; duel.busy = true;
  const g = duel.g, L = LEVELS[duel.level], st = g.stake;
  const won = g.winner==='p', draw = !g.winner;
  bump('play', g.played.p); bump('duels',1);
  let lunes = 0, cubes = 0, title, text;
  if(won){ save.st.w++; bump('win',1); lunes = L.win*st; cubes = st; }
  else if(draw){ lunes = 5; }
  else { save.st.l++; cubes = -st; lunes = g.retreat==='p' ? 0 : 5; }
  const before = rankInfo(save.rank).i;
  const r0 = save.rank; save.rank = Math.max(0, save.rank + cubes); cubes = save.rank - r0; addLunes(lunes); persist(); renderDuel();
  const ws = SNAP.standing(g);
  if(g.retreat==='e'){ title = 'Victoire !'; text = `L'ombre a battu en retraite.`; }
  else if(g.retreat==='p'){ title = 'Retraite'; text = 'Vous avez quitté le duel.'; }
  else if(won){ title = 'Victoire !'; text = `Vous gagnez ${ws.wp} lieu${ws.wp>1?'x':''} sur 3.`; }
  else if(draw){ title = 'Égalité'; text = 'Personne ne l\'emporte.'; }
  else { title = 'Défaite'; text = `L'ombre gagne ${ws.we} lieu${ws.we>1?'x':''} sur 3.`; }
  text += ` Mise ×${st} : ${cubes>0?'+':''}${cubes} point${Math.abs(cubes)>1?'s':''} de rang${lunes?`, +${lunes} crédits`:''}.`; if(!won && !cubes && st && save.rank===0) text += ' (votre rang ne descend pas sous zéro)';
  const after = rankInfo(save.rank);
  if(after.i>before) text += ` Nouveau rang : ${after.name} !`;
  SND.play(won?'win':'lose');
  $('#dovt').textContent = title; $('#dovx').textContent = text;
  setTimeout(()=>{ if(!$('#dover').open) $('#dover').showModal(); }, 400);
}
$('#dovback').onclick = ()=>{ $('#dover').close(); duel = null; document.body.classList.remove('induel'); renderDuelSetup(); };
$('#dovagain').onclick = ()=>{ $('#dover').close(); duel = null; document.body.classList.remove('induel'); renderDuelSetup(); startDuel(); };
$('#dover').addEventListener('cancel', e=>{ e.preventDefault(); $('#dovback').click(); });
