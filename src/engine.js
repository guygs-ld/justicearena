/* ============================================================
   MOTEUR DE DUEL (sans DOM) : 3 lieux, 6 tours, énergie = n° du tour.
   Tous les lieux valent 1 dégât aux tours 1-2, 2 aux tours 3-4, 3 aux tours 5-6. Les cartes se posent face cachée puis
   se révèlent ; à la fin du tour, les cartes face à face se frappent, puis
   le camp qui a le moins de vie totale dans un lieu prend sa valeur en
   dégâts sur son héros. Héros à 16 PV : à 0, la partie s'arrête.
   Après 6 tours, le héros qui a le plus de PV gagne (départage : lieux menés).
   Ultime : gratuite, une fois par partie, quand votre héros a perdu 5 PV.
   ============================================================ */
const SNAP = (function(){
  let UID = 1;
  const NLOC = 3, CAP = 4, TURNS = 6, HANDMAX = 7;
  const other = s => s==='p' ? 'e' : 'p';
  const rnd = n => Math.floor(Math.random()*n);
  function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
  const C = id => CARD(id);
  const SN = {p:'Vous', e:"L'ombre"};

  function mkSide(deck){ return {deck:shuffle(deck.slice()), hand:[], energy:0, bonus:0, staged:[], hp:null, hpUsed:false}; }
  function newGame(dp, de, o){
    o = o||{};
    const pool = shuffle(LOCS.map((l,i)=>i));
    const g = {turn:0, locs:pool.splice(0,NLOC).map(i=>({i, rev:false})), pool, hp:{p:HERO_HP, e:HERO_HP}, board:{p:[[],[],[]], e:[[],[],[]]},
      side:{p:mkSide(dp), e:mkSide(de)}, dead:0, log:[], ev:[], over:false, winner:null, stake:1, pend:0,
      snapped:{p:false,e:false}, retreat:null, hero:{p:o.heroP||'sup', e:o.heroE||'bat'}, queue:[], first:'p', played:{p:0,e:0}};
    for(let i=0;i<3;i++){ draw(g,'p',true); draw(g,'e',true); }
    startTurn(g);
    return g;
  }
  const locK = (g,l) => g.locs[l].rev ? LOCS[g.locs[l].i].k : null;
  const ev = (g,k,d) => g.ev.push(Object.assign({k},d||{}));
  const log = (g,t) => { g.log.push(t); if(g.log.length>80) g.log.shift(); };
  function draw(g,s,silent){ const S = g.side[s]; if(!S.deck.length || S.hand.length>=HANDMAX) return; S.hand.push(S.deck.pop()); if(!silent) ev(g,'draw',{s}); }
  const cardsOf = (g,s) => g.board[s].flat();
  const findCard = (g,uid) => cardsOf(g,'p').concat(cardsOf(g,'e')).find(c=>c.uid===uid) || null;

  /* ---------- statistiques ---------- */
  function atkOf(g,c){
    let a = c.atk; const k = locK(g,c.loc), cost = C(c.id).cost;
    if(k==='marsh') a -= 1;
    if(k==='peak' && cost<=2) a += 2;
    return Math.max(0,a);
  }
  const locHp = (g,s,l) => g.board[s][l].reduce((t,c)=>t+Math.max(0,c.hp),0);
  const locAtk = (g,s,l) => g.board[s][l].reduce((t,c)=>t+atkOf(g,c),0);
  /* PV des héros : ils partent de 0, les dégâts s'ajoutent, le plus haut perd */
  /* PV des héros et lieux menés */
  const leads = (g,s) => { let n = 0; for(let l=0;l<NLOC;l++) if(locHp(g,s,l) > locHp(g,other(s),l)) n++; return n; };
  const standing = g => ({hp:g.hp.p, he:g.hp.e, lp:leads(g,'p'), le:leads(g,'e')});
  function hitHero(g,s,n,l){ if(n<=0) return; g.hp[s] = Math.max(0, g.hp[s] - n); ev(g,'face',{s, n, l}); }
  const charge = (g,s) => HERO_HP - g.hp[s];

  /* ---------- placement ---------- */
  const capOf = (g,l) => locK(g,l)==='light' ? 1 : CAP;
  function freeSlot(g,s,l){
    const used = new Set(g.board[s][l].map(c=>c.slot).concat(g.side[s].staged.filter(q=>q.loc===l).map(q=>q.slot), g.queue.filter(q=>!q.hp && q.s===s && q.loc===l).map(q=>q.slot)));
    for(let i=0;i<capOf(g,l);i++) if(!used.has(i)) return i;
    return -1;
  }
  /* case précise libre ? */
  function slotFree(g,s,l,slot){
    if(!(slot>=0 && slot<capOf(g,l))) return false;
    return !g.board[s][l].some(c=>c.slot===slot) && !g.side[s].staged.some(q=>q.loc===l && q.slot===slot) && !g.queue.some(q=>!q.hp && q.s===s && q.loc===l && q.slot===slot);
  }
  const occupied = (g,s,l) => capOf(g,l) - [...Array(capOf(g,l)).keys()].filter(i=>!new Set(g.board[s][l].map(c=>c.slot).concat(g.side[s].staged.filter(q=>q.loc===l).map(q=>q.slot), g.queue.filter(q=>!q.hp && q.s===s && q.loc===l).map(q=>q.slot))).has(i)).length;
  function mk(id,s,l,slot,tok){ const c = C(id); return {uid:UID++, id, s, loc:l, slot, atk:c.atk, hp:c.hp, max:c.hp, turn:0, tok:!!tok}; }
  function addToken(g,s,l,tid){
    const slot = freeSlot(g,s,l); if(slot<0) return null;
    const t = mk(tid,s,l,slot,true); t.turn = g.turn; g.board[s][l].push(t); ev(g,'tok',{uid:t.uid, s, loc:l}); return t;
  }
  function locked(g,s,l){
    if(locK(g,l)==='sing' && g.turn>7) return 'Ce lieu est fermé après le tour 7.';
    return '';
  }
  function canPlay(g,s,hi,l,slot){
    if(g.over) return false;
    const id = g.side[s].hand[hi]; if(id==null) return false;
    if(C(id).cost > g.side[s].energy) return false;
    if(l==null) return true;
    if(locked(g,s,l)) return false;
    return slot==null ? freeSlot(g,s,l)>=0 : slotFree(g,s,l,slot);
  }
  function stage(g,s,hi,l,slot){
    if(!canPlay(g,s,hi,l,slot)) return false;
    const S = g.side[s], id = S.hand.splice(hi,1)[0];
    S.energy -= C(id).cost; S.staged.push({id, loc:l, s, slot: slot==null ? freeSlot(g,s,l) : slot, uid:UID++});
    return true;
  }
  function unstage(g,s,uid){
    const S = g.side[s], i = S.staged.findIndex(q=>q.uid===uid); if(i<0) return false;
    const q = S.staged.splice(i,1)[0]; S.hand.push(q.id); S.energy += C(q.id).cost; return true;
  }

  /* ---------- compétences de héros ---------- */
  const heroPw = (g,s) => HEROES[g.hero[s]].pw;
  function canPower(g,s,l){
    const S = g.side[s], P = heroPw(g,s);
    if(g.over || S.hpUsed || S.hp || charge(g,s) < ULT_CHARGE) return false;
    if(!P.target || l==null) return true;
    if((P.fx.startsWith('tok') || P.fx==='con') && freeSlot(g,s,l)<0) return false;
    return true;
  }
  function stagePower(g,s,l,opt){ if(!canPower(g,s,l)) return false; const P = heroPw(g,s); g.side[s].hp = {hp:true, s, loc:P.target ? (l||0) : 0, opt:opt||0, uid:UID++}; return true; }
  function cancelPower(g,s){ const S = g.side[s]; if(!S.hp) return false; S.hp = null; return true; }
  const danger = (g,c) => atkOf(g,c)*2 + c.hp;
  function hurt(g,c,n){ if(n<=0) return; c.hp -= n; ev(g,'hit',{uid:c.uid, n}); }
  function runPower(g,s,l,opt){
    const P = heroPw(g,s), f = P.fx.split(':'), N = +f[1]||0, o = other(s), mine = g.board[s][l], theirs = g.board[o][l];
    switch(f[0]){
      case 'sun': { const h = Math.min(N, HERO_HP - g.hp[s]); if(h>0){ g.hp[s] += h; ev(g,'heroheal',{s, n:h}); } break; }
      case 'glchoice':
        if(opt===2) cardsOf(g,s).forEach(t=>{ t.max += 2; t.hp += 2; ev(g,'heal',{uid:t.uid, n:2}); });
        else addToken(g,s,l, opt===1 ? MACE_ID : WALL_ID);
        break;
      case 'batarang': for(let x=0;x<NLOC;x++){ const t = g.board[o][x].slice().sort((a,b)=>danger(g,b)-danger(g,a))[0]; if(t) hurt(g,t,N); } break;
      case 'copyrnd': { const pool = theirs.length ? theirs : cardsOf(g,o); if(!pool.length) break;
        const src = pool[rnd(pool.length)], slot = freeSlot(g,s,l); if(slot<0) break;
        const c = mk(src.id,s,l,slot,true); c.atk = src.atk; c.max = c.hp = Math.max(1, src.hp - N); c.turn = g.turn; mine.push(c); ev(g,'tok',{uid:c.uid, s, loc:l}); break; }
      case 'dmgOne': { const t = theirs.slice().sort((a,b)=>danger(g,b)-danger(g,a))[0]; if(t) hurt(g,t,N); else hitHero(g,o,N); break; }
      case 'dmgAll': if(theirs.length) theirs.forEach(t=>hurt(g,t,N)); else hitHero(g,o,N); break;
      case 'heal': mine.forEach(t=>{ const h = Math.min(N, t.max - t.hp); if(h>0){ t.hp += h; ev(g,'heal',{uid:t.uid, n:h}); } }); break;
      case 'buffAtk': mine.forEach(t=>{ t.atk += N; ev(g,'buff',{uid:t.uid, n:N}); }); break;
      case 'buffHp': mine.forEach(t=>{ t.max += N; t.hp += N; ev(g,'heal',{uid:t.uid, n:N}); }); break;
      case 'tok': for(let i=0;i<N;i++) addToken(g,s,l,TOKEN_ID); break;
      case 'con': addToken(g,s,l,CONSTRUCT_ID); break;
      case 'mimic': { const t = theirs.slice().sort((a,b)=>danger(g,b)-danger(g,a))[0], m = mine.slice().sort((a,b)=>danger(g,a)-danger(g,b))[0];
        if(t && m){ m.atk = Math.max(m.atk, t.atk); m.max = Math.max(m.max, t.hp); m.hp = Math.max(m.hp, t.hp); ev(g,'buff',{uid:m.uid, n:0}); } break; }
      case 'gadget': if(g.side[s].hand.length<HANDMAX){ g.side[s].hand.push(BATARANG_ID); ev(g,'draw',{s}); } break;
      case 'draw': for(let i=0;i<N;i++) draw(g,s); break;
      case 'energy': g.side[s].bonus += N; break;
    }
    reap(g);
  }

  /* ---------- tour ---------- */
  function snap(g,s){ if(g.over || g.snapped[s]) return false; g.snapped[s] = true; g.pend++; ev(g,'snap',{s}); return true; }
  function retreat(g,s){ if(g.over) return; g.over = true; g.retreat = s; g.winner = other(s); for(const x of ['p','e']){ g.side[x].staged = []; g.side[x].hp = null; } ev(g,'over',{w:g.winner}); }
  function endTurn(g){
    if(g.over) return;
    g.first = g.hp.p>g.hp.e ? 'p' : g.hp.e>g.hp.p ? 'e' : (Math.random()<.5?'p':'e');
    const a = g.first, b = other(a), hp = x => g.side[x].hp ? [g.side[x].hp] : [];
    g.queue = g.side[a].staged.concat(hp(a), g.side[b].staged, hp(b));
    for(const x of ['p','e']){ if(g.side[x].hp) g.side[x].hpUsed = true; g.side[x].staged = []; g.side[x].hp = null; }
  }
  function revealNext(g){
    const q = g.queue.shift(); if(!q) return null;
    if(q.hp){ const P = heroPw(g,q.s); ev(g,'power',{s:q.s, loc:q.loc}); log(g, `${SN[q.s]} : ${P.n}.`); runPower(g,q.s,q.loc,q.opt); return {hp:true, q}; }
    const s = q.s, arr = g.board[s][q.loc];
    if(arr.some(c=>c.slot===q.slot) || q.slot<0 || q.slot>=capOf(g,q.loc)){ g.side[s].hand.push(q.id); ev(g,'fizzle',{s}); return {fizzle:true, q}; }
    const c = mk(q.id, s, q.loc, q.slot); c.uid = q.uid; c.turn = g.turn; arr.push(c); g.played[s]++;
    const k = locK(g,q.loc), cost = C(q.id).cost;
    if(k==='forge') c.atk += 2;
    if(k==='them'){ c.hp += 2; c.max += 2; }
    if(k==='arena' && cost>=5){ c.hp += 3; c.max += 3; }
    if(k==='lib') draw(g,s);
    ev(g,'reveal',{uid:c.uid, s, loc:q.loc}); log(g, `${SN[s]} ${s==='p'?'révélez':'révèle'} ${C(q.id).name}.`);
    return c;
  }
  /* Combat : 1) frappes simultanées  2) retrait des cartes détruites */
  /* combat : tous les lieux, ou un seul (only) pour l'affichage pas à pas */
  function strike(g, only){
    const hits = [];
    for(let l=0;l<NLOC;l++){
      if(only!=null && l!==only) continue;
      for(const s of ['p','e']){
        const o = other(s), foes = g.board[o][l].slice().sort((a,b)=>a.slot-b.slot);
        for(const c of g.board[s][l]){
          const a = atkOf(g,c); if(a<=0) continue;
          if(!foes.length) continue;
          hits.push([c, foes.find(f=>f.slot===c.slot) || foes[0], a]);
        }
      }
    }
    hits.forEach(([c,t,a])=>{ ev(g,'atk',{uid:c.uid, tgt:t.uid}); hurt(g,t,a); });
    if(hits.length) log(g, 'Combat dans les lieux.');
    return hits.length;
  }
  function reap(g){
    for(const s of ['p','e']) for(let l=0;l<NLOC;l++){
      const arr = g.board[s][l], dead = arr.filter(c=>c.hp<=0);
      if(dead.length){ g.board[s][l] = arr.filter(c=>c.hp>0); dead.forEach(c=>{ g.dead++; ev(g,'die',{uid:c.uid, s, loc:l}); log(g, `${C(c.id).name} est détruit.`); }); }
    }
  }
  /* Le camp qui a le moins de vie totale dans un lieu prend la valeur du lieu */
  function locDamage(g, only){
    let r = null;
    for(let l=0;l<NLOC;l++){
      if(only!=null && l!==only) continue;
      const p = locHp(g,'p',l), e = locHp(g,'e',l); if(p===e) continue;
      const s = p<e ? 'p' : 'e', n = locValue(g.turn); hitHero(g, s, n, l); r = {s, n, l};
    }
    return r;
  }
  function afterCombat(g, dmgDone){
    reap(g);
    if(!dmgDone) locDamage(g);
    if(g.hp.p<=0 || g.hp.e<=0){ g.ko = true; return endGame(g); }
    for(let l=0;l<NLOC;l++) if(locK(g,l)==='altar') g.board.p[l].concat(g.board.e[l]).forEach(c=>{ c.max += 1; c.hp += 1; ev(g,'heal',{uid:c.uid, n:1}); });
    if(g.turn>=TURNS) return endGame(g);
    startTurn(g);
  }
  function finishTurn(g){ while(g.queue.length) revealNext(g); strike(g); afterCombat(g); }
  function startTurn(g){
    g.turn++;
    if(g.turn===1) for(let l=0;l<NLOC;l++){
      g.locs[l].rev = true; ev(g,'loc',{l}); const k = LOCS[g.locs[l].i].k;
      if(k==='spring'){ for(let i=0;i<2;i++){ draw(g,'p'); draw(g,'e'); } }
      if(k==='ruin'){ g.board.p[l].concat(g.board.e[l]).forEach(c=>{ c.hp = 0; }); reap(g); }
      if(k==='garden'){ addToken(g,'p',l,TOKEN_ID); addToken(g,'e',l,TOKEN_ID); }
      if(k==='light') for(const s of ['p','e']){ const arr = g.board[s][l]; if(arr.length>1){ arr.sort((a,b)=>a.slot-b.slot); g.board[s][l] = arr.slice(0,1); g.board[s][l][0].slot = 0; } }
    }
    for(let l=0;l<NLOC;l++) if(locK(g,l)==='market'){ const p = locHp(g,'p',l), e = locHp(g,'e',l); if(p!==e) g.side[p>e?'p':'e'].bonus++; }
    while(g.pend>0){ g.stake *= 2; g.pend--; }
    for(const s of ['p','e']){ const S = g.side[s]; S.energy = g.turn + S.bonus; S.bonus = 0; S.hp = null; draw(g,s); }
    ev(g,'turn',{t:g.turn});
  }
  function endGame(g){
    while(g.pend>0){ g.stake *= 2; g.pend--; }
    g.over = true;
    if(g.hp.p!==g.hp.e) g.winner = g.hp.p>g.hp.e ? 'p' : 'e';
    else { const a = leads(g,'p'), b = leads(g,'e'); g.tie = true; g.winner = a>b ? 'p' : b>a ? 'e' : null; }
    ev(g,'over',{w:g.winner});
  }

  /* ---------- IA ---------- */
  function clone(g){ return JSON.parse(JSON.stringify(Object.assign({}, g, {log:[], ev:[]}))); }
  function evalFor(g,s){
    const o = other(s);
    let d = (g.hp[s] - g.hp[o]) * 1.5;
    for(let l=0;l<NLOC;l++){ const dv = locHp(g,s,l) - locHp(g,o,l); d += Math.tanh(dv/4)*locValue(g.turn)*1.2 + (locAtk(g,s,l) - locAtk(g,o,l))*.15; }
    if(!g.side[s].hpUsed && charge(g,s)>=ULT_CHARGE) d += .6;
    if(!g.side[o].hpUsed && charge(g,o)>=ULT_CHARGE) d -= .6;
    return d;
  }
  function simulate(g,s,plan,pl){
    const x = clone(g); x.side[other(s)].staged = []; x.side[other(s)].hp = null;
    const S = x.side[s]; S.staged = []; S.hp = null;
    for(const [id,l] of plan){ const hi = S.hand.indexOf(id); if(hi<0 || !canPlay(x,s,hi,l)) return null; stage(x,s,hi,l); }
    if(pl!=null && !stagePower(x,s,pl[0],pl[1])) return null;
    x.queue = S.staged.concat(S.hp?[S.hp]:[]); S.staged = []; S.hp = null;
    while(x.queue.length) revealNext(x);
    strike(x); reap(x); locDamage(x);
    return x;
  }
  function assign(g,s,ids,random){
    const plan = [], order = ids.slice().sort((a,b)=>C(b).cost-C(a).cost);
    for(const id of order){
      let bestL = -1, bestS = -1e9;
      for(const l of (random ? shuffle([0,1,2]) : [0,1,2])){
        const x = simulate(g,s,plan.concat([[id,l]])); if(!x) continue;
        const v = random ? Math.random() : evalFor(x,s);
        if(v>bestS){ bestS = v; bestL = l; }
        if(random) break;
      }
      if(bestL>=0) plan.push([id,bestL]);
    }
    const x = simulate(g,s,plan);
    return {plan, sc: x && !random ? evalFor(x,s) + plan.length*.02 : 0};
  }
  function aiPlan(g,s,level){
    const S = g.side[s], H = S.hand.slice(), E = S.energy;
    if(level===0){ const plan = []; let e = E; shuffle(H.slice()).forEach(id=>{ if(C(id).cost<=e && Math.random()<.85){ plan.push(id); e -= C(id).cost; } }); return assign(g,s,plan,Math.random()<.35); }
    const subs = [], n = H.length;
    for(let m=1;m<(1<<n);m++){ let cost = 0, ids = []; for(let i=0;i<n;i++) if(m&(1<<i)){ cost += C(H[i]).cost; ids.push(H[i]); } if(cost<=E) subs.push({ids, cost, val: ids.reduce((a,id)=>a+C(id).atk+C(id).hp,0)}); }
    subs.sort((a,b)=>b.cost-a.cost || b.val-a.val);
    let best = {plan:[], sc:evalFor(g,s)-.4};
    for(const sub of subs.slice(0, level===2 ? 30 : 5)){ const r = assign(g,s,sub.ids,false); if(r.sc > best.sc) best = r; }
    return best;
  }
  function bestPowerLoc(g,s,plan,level){
    const P = heroPw(g,s), opts = P.fx==='glchoice' ? [0,1,2] : [0];
    let best = null, bs = -1e9;
    for(const opt of opts) for(let l=0;l<(P.target && opt!==2 ? NLOC : 1);l++){
      const x = simulate(g,s,plan,[l,opt]); if(!x) continue;
      const v = evalFor(x,s) + (level===0 ? (Math.random()-.5)*1.5 : 0);
      if(v>bs){ bs = v; best = [l,opt]; }
    }
    return {pick:best, sc:bs};
  }
  function aiTurn(g,s,level){
    if(g.over) return;
    const S = g.side[s], P = heroPw(g,s);
    let r = aiPlan(g,s,level), usePw = null;
    if(canPower(g,s)){
      const base = simulate(g,s,r.plan), bp = bestPowerLoc(g,s,r.plan,level), sc0 = base ? evalFor(base,s) : -1e9;
      /* on garde l'Ultime pour un moment qui compte, sauf au dernier tour ou en danger */
      const urgent = g.turn>=TURNS || g.hp[s] <= 6;
      if(bp.pick && bp.sc > sc0 + (urgent ? 0 : .5)) usePw = bp.pick;
    }
    for(const [id,l] of r.plan){ const hi = S.hand.indexOf(id); if(hi>=0) stage(g,s,hi,l); }
    if(usePw) stagePower(g,s,usePw[0],usePw[1]);
    if(level>=1 && !g.snapped[s] && g.turn>=3 && r.sc>1.6 && Math.random()<(level===2?.7:.35)) snap(g,s);
    if(level===2 && g.turn>=5 && g.stake>=2 && r.sc<-1.9 && Math.random()<.6) retreat(g,s);
  }

  /* ---------- decks (12 cartes uniques) ---------- */
  function buildDeck(counts, noise){
    const pool = CARDS.map(c=>c.id).filter(id=>!counts || counts[id]>0);
    const sc = id => { const c = C(id); return (c.atk + c.hp)/Math.max(1,c.cost) + Math.random()*noise; };
    const deck = [];
    const want = {1:2,2:3,3:2,4:2,5:2,6:1};
    const have = {};
    const sorted = pool.slice().sort((a,b)=>sc(b)-sc(a));
    for(let pass=0; pass<3 && deck.length<DECK_MAX; pass++){
      for(const id of sorted){
        if(deck.length>=DECK_MAX) break;
        const max = counts ? Math.min(COPY_MAX, counts[id]||0) : COPY_MAX, k = C(id).cost;
        if(deck.filter(x=>x===id).length >= max) continue;
        if(pass===0 && (have[k]||0) >= (want[k]||1)) continue;
        deck.push(id); have[k] = (have[k]||0)+1;
      }
    }
    return deck;
  }
  const aiDeck = level => buildDeck(null, [6,3,1][level]);
  const autoDeck = counts => buildDeck(counts, 1.5);
  const loanDeck = () => buildDeck(null, 4);

  return {NLOC, CAP, TURNS, newGame, locDamage, leads, charge, atkOf, locHp, locAtk, standing, canPlay, stage, unstage, canPower, stagePower, cancelPower, heroPw,
    snap, retreat, endTurn, revealNext, strike, reap, afterCombat, finishTurn, aiTurn, aiDeck, autoDeck, loanDeck, locked, locK, capOf, freeSlot, slotFree, findCard, other};
})();
if(typeof module!=='undefined') module.exports = SNAP;
