/* ============================================================
   MOTEUR DE DUEL façon Marvel Snap (sans DOM) + IA
   3 lieux, 6 tours, énergie = n° du tour, cartes jouées face cachée
   puis révélées en fin de tour. Gagnez 2 lieux sur 3.
   ============================================================ */
const SNAP = (function(){
  let UID = 1;
  const NLOC = 3, CAP = 4, TURNS = 6, HANDMAX = 7;
  const other = s => s==='p' ? 'e' : 'p';
  const rnd = n => Math.floor(Math.random()*n);
  function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }
  const C = id => CARD(id);

  const FXC = {};
  function fx(id){
    if(FXC[id]) return FXC[id];
    const o = {R:[],C:[],F:[],D:[]};
    if(!id) return o;
    (C(id).fx||'').split(';').filter(Boolean).forEach(seg=>{ const a = seg.split(':'); o[a[0]].push({op:a[1], a:a.slice(2)}); });
    return FXC[id] = o;
  }
  function resetFx(){ for(const k in FXC) delete FXC[k]; }
  const hasC = (id,op) => fx(id).C.some(x=>x.op===op);

  /* ---------- état ---------- */
  function mkSide(deck){ return {deck:shuffle(deck.slice()), hand:[], grave:[], energy:0, bonus:0, staged:[], hp:null, hpUsed:false}; }
  function newGame(dp, de, o){
    o = o||{};
    const pool = shuffle(LOCS.map((l,i)=>i));
    const g = {turn:0, locs:pool.slice(0,NLOC).map(i=>({i, rev:false})), board:{p:[[],[],[]], e:[[],[],[]]},
      side:{p:mkSide(dp), e:mkSide(de)}, dead:0, log:[], ev:[], over:false, winner:null, stake:1, pend:0,
      snapped:{p:false,e:false}, retreat:null, hero:{p:o.heroP||'sup', e:o.heroE||'bat'}, queue:[], first:'p', last:{p:0,e:0}, played:{p:0,e:0}};
    for(let i=0;i<3;i++){ draw(g,'p',true); draw(g,'e',true); }
    for(let i=0;i<(o.extraE||0);i++) draw(g,'e',true);
    startTurn(g);
    return g;
  }
  const locDef = (g,l) => LOCS[g.locs[l].i];
  const locK = (g,l) => g.locs[l].rev ? locDef(g,l).k : null;
  function ev(g,k,d){ g.ev.push(Object.assign({k},d||{})); }
  function log(g,t){ g.log.push(t); if(g.log.length>80) g.log.shift(); }
  const SN = {p:'Vous', e:"L'ombre"};

  function draw(g,s,silent){
    const S = g.side[s]; if(!S.deck.length) return;
    const id = S.deck.pop(); if(S.hand.length>=HANDMAX){ S.deck.push(id); return; }
    S.hand.push(id); if(!silent) ev(g,'draw',{s});
  }
  function cardsOf(g,s){ return g.board[s][0].concat(g.board[s][1], g.board[s][2]); }
  function allCards(g){ return cardsOf(g,'p').concat(cardsOf(g,'e')); }
  function findCard(g,uid){ return allCards(g).find(c=>c.uid===uid) || null; }

  /* ---------- puissance ---------- */
  function protectedC(g,c){
    if(hasC(c.id,'nomod')) return true;
    return g.board[c.s][c.loc].some(o=>hasC(o.id,'shield'));
  }
  function cond(g,c,k){
    const mine = g.board[c.s][c.loc], theirs = g.board[other(c.s)][c.loc];
    if(k==='alone') return mine.length===1;
    if(k==='full') return mine.length>=CAP;
    if(k==='n3') return mine.length>=3;
    if(k==='noOpp') return theirs.length===0;
    if(k==='opp') return theirs.some(o=>o.turn===g.turn) || g.queue.some(q=>!q.hp && q.s!==c.s && q.loc===c.loc);
    if(k==='mine') return mine.some(o=>o!==c && o.turn===g.turn) || g.queue.some(q=>!q.hp && q.s===c.s && q.loc===c.loc);
    if(k==='losing') return locPow(g,c.s,c.loc) < locPow(g,other(c.s),c.loc);
    return false;
  }
  function power(g,c){
    let pos = 0, neg = 0;
    const add = n => { if(n>=0) pos += n; else neg += n; };
    const card = C(c.id), k = locK(g,c.loc);
    if(k==='marsh') add(-1);
    if(k==='peak' && card.cost<=2) add(2);
    if(k==='arena' && card.cost>=5) add(3);
    const S = c.s;
    for(let l=0;l<NLOC;l++) for(const o of g.board[S][l]){
      for(const f of fx(o.id).C){
        if(o===c){
          if(f.op==='selfIf' && cond(g,c,f.a[0])) add(+f.a[1]);
          else if(f.op==='perDead') add(g.dead*(+f.a[0]));
          else if(f.op==='perHand') add(g.side[S].hand.length*(+f.a[0]));
          else if(f.op==='perHere') add((g.board[S][c.loc].length-1)*(+f.a[0]));
          continue;
        }
        if(f.op==='aura' && o.loc===c.loc) add(+f.a[0]);
        else if(f.op==='auraAll') add(+f.a[0]);
        else if(f.op==='auraElse' && o.loc!==c.loc) add(+f.a[0]);
        else if(f.op==='auraCost' && card.cost<=+f.a[0] && (f.a[2]==='all' || o.loc===c.loc)) add(+f.a[1]);
      }
    }
    for(const o of g.board[other(S)][c.loc]) for(const f of fx(o.id).C){ if(f.op==='curse') add(-f.a[0]); }
    if(neg && protectedC(g,c)) neg = 0;
    return c.base + c.mod + pos + neg;
  }
  function locPow(g,s,l){ return g.board[s][l].reduce((a,c)=>a+power(g,c),0); }
  function leaderAt(g,l){ const p = locPow(g,'p',l), e = locPow(g,'e',l); return p>e?'p':e>p?'e':null; }
  function standing(g){
    let wp = 0, we = 0, tp = 0, te = 0;
    for(let l=0;l<NLOC;l++){ const p = locPow(g,'p',l), e = locPow(g,'e',l); tp += p; te += e; if(p>e) wp++; else if(e>p) we++; }
    return {wp, we, tp, te};
  }

  /* ---------- modifications ---------- */
  function addMod(g,c,n){
    if(!n) return 0;
    if(n<0 && protectedC(g,c)) return 0;
    c.mod += n; ev(g,'mod',{uid:c.uid, n}); return n;
  }
  function destroy(g,c){
    const arr = g.board[c.s][c.loc], i = arr.indexOf(c); if(i<0) return;
    arr.splice(i,1); g.side[c.s].grave.push(c.id); g.dead++;
    ev(g,'die',{uid:c.uid, s:c.s, loc:c.loc}); log(g, `${C(c.id).name} est détruit.`);
    if(fx(c.id).D.some(f=>f.op==='rev') && !c.revived && !c.tok){
      const n = mk(c.id, c.s, c.loc); n.revived = true; arr.push(n); ev(g,'tok',{uid:n.uid, s:c.s, loc:c.loc}); log(g, `${C(c.id).name} renaît de ses cendres.`);
    }
  }
  function mk(id,s,loc,tok){ return {uid:UID++, id, s, loc, base:C(id).pow, mod:0, turn:0, tok:!!tok}; }
  function occupied(g,s,l){ return g.board[s][l].length + g.side[s].staged.filter(q=>q.loc===l).length + g.queue.filter(q=>!q.hp && q.s===s && q.loc===l).length; }
  function capOf(g,l){ return locK(g,l)==='light' ? 1 : CAP; }
  function addToken(g,s,l,tid){
    if(occupied(g,s,l) >= capOf(g,l)) return null;
    const t = mk(tid||TOKEN_ID,s,l,true); t.turn = g.turn; g.board[s][l].push(t); ev(g,'tok',{uid:t.uid, s, loc:l}); return t;
  }
  function toHand(g,c){
    const arr = g.board[c.s][c.loc]; arr.splice(arr.indexOf(c),1);
    const H = g.side[c.s].hand; if(H.length<HANDMAX) H.push(c.id); else { g.side[c.s].grave.push(c.id); g.dead++; }
    ev(g,'bounce',{uid:c.uid, s:c.s}); log(g, `${C(c.id).name} retourne dans la main.`);
  }
  const byPow = (g,list,desc) => list.slice().sort((a,b)=> desc ? power(g,b)-power(g,a) : power(g,a)-power(g,b));

  function runOp(g,c,f){
    const S = c.s, O = other(S), L = c.loc, here = g.board[S][L], eh = g.board[O][L], N = +f.a[0]||0;
    const others = here.filter(x=>x!==c);
    switch(f.op){
      case 'selfIf': if(cond(g,c,f.a[0])) addMod(g,c,+f.a[1]); break;
      case 'selfPerHere': addMod(g,c,others.length*N); break;
      case 'selfPerEnemy': addMod(g,c,eh.length*N); break;
      case 'mimic': { const t = byPow(g,eh,true)[0], m = byPow(g,here.filter(x=>x!==c),false)[0]; if(t && m){ const d = power(g,t)-power(g,m); if(d>0) addMod(g,m,d); } break; }
      case 'gadget': { const H = g.side[S].hand; if(H.length<HANDMAX){ H.push(BATARANG_ID); ev(g,'draw',{s:S}); } break; }
      case 'weakOne': { const t = byPow(g,eh,true)[0]; if(t) addMod(g,t,-N); break; }
      case 'weakHere': eh.slice().forEach(t=>addMod(g,t,-N)); break;
      case 'weakAll': cardsOf(g,O).forEach(t=>addMod(g,t,-N)); break;
      case 'weakTopEach': for(let l=0;l<NLOC;l++){ const t = byPow(g,g.board[O][l],true)[0]; if(t) addMod(g,t,-N); } break;
      case 'burnHere': others.concat(eh).forEach(t=>addMod(g,t,-N)); break;
      case 'halveHere': eh.slice().forEach(t=>{ const p = power(g,t); if(p>0) addMod(g,t,-Math.ceil(p/2)); }); break;
      case 'steal': { const t = byPow(g,eh,true)[0]; if(t && addMod(g,t,-N)) addMod(g,c,N); break; }
      case 'copy': { const t = byPow(g,eh,true)[0]; if(t){ const d = power(g,t)-power(g,c); if(d>0) addMod(g,c,d); } break; }
      case 'sac': { const t = byPow(g,others,false)[0]; if(t){ const p = Math.max(0,power(g,t)); destroy(g,t); addMod(g,c,p*N); } break; }
      case 'sacAll': { let sum = 0; others.forEach(t=>{ sum += Math.max(0,power(g,t)); destroy(g,t); }); addMod(g,c,sum); break; }
      case 'killWeak': { const t = byPow(g,eh,false)[0]; if(t) destroy(g,t); break; }
      case 'killTop': { const t = byPow(g,eh,true)[0]; if(t) destroy(g,t); break; }
      case 'killBig': eh.filter(t=>power(g,t)>=N).forEach(t=>destroy(g,t)); break;
      case 'killLowAll': others.concat(eh).filter(t=>power(g,t)<=N).forEach(t=>destroy(g,t)); break;
      case 'bounce': { const t = byPow(g,eh,true)[0]; if(t) toHand(g,t); break; }
      case 'bounceCheap': { const t = eh.slice().sort((a,b)=>C(a.id).cost-C(b.id).cost)[0]; if(t) toHand(g,t); break; }
      case 'bounceAll': eh.filter(t=>C(t.id).cost<=N).forEach(t=>toHand(g,t)); break;
      case 'buffHere': others.forEach(t=>addMod(g,t,N)); break;
      case 'buffAll': cardsOf(g,S).filter(t=>t!==c).forEach(t=>addMod(g,t,N)); break;
      case 'buffElse': cardsOf(g,S).filter(t=>t.loc!==L).forEach(t=>addMod(g,t,N)); break;
      case 'buffRand': { const l = cardsOf(g,S).filter(t=>t!==c); if(l.length) addMod(g,l[rnd(l.length)],N); break; }
      case 'buffTop': { const t = byPow(g,others,true)[0]; if(t) addMod(g,t,N); break; }
      case 'buffLow': { const t = byPow(g,others,false)[0]; if(t) addMod(g,t,N); break; }
      case 'doubleHere': others.forEach(t=>{ const p = power(g,t); if(p>0) addMod(g,t,p); }); break;
      case 'tok': for(let i=0;i<N;i++) addToken(g,S,L,+f.a[1]||0); break;
      case 'tokElse': for(let l=0;l<NLOC;l++) if(l!==L) addToken(g,S,l,+f.a[0]||0); break;
      case 'tokFill': while(addToken(g,S,L)); break;
      case 'tokAny': { const ls = [0,1,2].filter(l=>occupied(g,S,l)<capOf(g,l)); if(ls.length) addToken(g,S,ls[rnd(ls.length)]); break; }
      case 'draw': for(let i=0;i<N;i++) draw(g,S); break;
      case 'drawTop': { const D = g.side[S].deck; if(D.length && g.side[S].hand.length<HANDMAX){ let bi = 0; D.forEach((id,i)=>{ if(C(id).cost>C(D[bi]).cost) bi = i; }); g.side[S].hand.push(D.splice(bi,1)[0]); ev(g,'draw',{s:S}); } break; }
      case 'disc': for(let i=0;i<N;i++){ const H = g.side[O].hand; if(H.length){ g.side[O].grave.push(H.splice(rnd(H.length),1)[0]); g.dead++; ev(g,'disc',{s:O}); } } break;
      case 'discTop': { const H = g.side[O].hand; if(H.length){ let bi = 0; H.forEach((id,i)=>{ if(C(id).cost>C(H[bi]).cost) bi = i; }); g.side[O].grave.push(H.splice(bi,1)[0]); g.dead++; ev(g,'disc',{s:O}); } break; }
      case 'energy': g.side[S].bonus += N; break;
      case 'mirror': { const id = g.last[O]; if(id && g.side[S].hand.length<HANDMAX){ g.side[S].hand.push(id); ev(g,'draw',{s:S}); } break; }
      case 'grow': addMod(g,c,N); break;
      case 'growHere': others.forEach(t=>addMod(g,t,N)); break;
      case 'growIf': if(cond(g,c,f.a[0])) addMod(g,c,+f.a[1]); break;
    }
  }

  /* ---------- actions ---------- */
  function locked(g,s,l){
    if(locK(g,l)==='sing' && g.turn>4) return 'Ce lieu est fermé après le tour 4.';
    if(g.board.p[l].concat(g.board.e[l]).some(o=>hasC(o.id,'lock'))) return 'Plus aucune carte ne peut être jouée ici.';
    if(g.board[other(s)][l].some(o=>hasC(o.id,'lockOpp'))) return 'Vous ne pouvez plus jouer ici.';
    return '';
  }
  function canPlay(g,s,hi,l){
    if(g.over) return false;
    const id = g.side[s].hand[hi]; if(!id) return false;
    if(C(id).cost > g.side[s].energy) return false;
    if(l==null) return true;
    if(occupied(g,s,l) >= capOf(g,l)) return false;
    return !locked(g,s,l);
  }
  function stage(g,s,hi,l){
    if(!canPlay(g,s,hi,l)) return false;
    const S = g.side[s], id = S.hand.splice(hi,1)[0];
    S.energy -= C(id).cost; S.staged.push({id, loc:l, s, uid:UID++});
    return true;
  }
  function unstage(g,s,uid){
    const S = g.side[s], i = S.staged.findIndex(q=>q.uid===uid); if(i<0) return false;
    const q = S.staged.splice(i,1)[0]; S.hand.push(q.id); S.energy += C(q.id).cost; return true;
  }
  function heroPw(g,s){ return HEROES[g.hero[s]].pw; }
  function canPower(g,s,l){
    const S = g.side[s], P = heroPw(g,s);
    if(g.over || S.hpUsed || S.hp || P.cost > S.energy) return false;
    if(!P.target) return true;
    if(l==null) return true;
    if(P.fx.startsWith('tok') && occupied(g,s,l) >= capOf(g,l)) return false;
    return true;
  }
  function stagePower(g,s,l){
    if(!canPower(g,s,l)) return false;
    const P = heroPw(g,s); g.side[s].energy -= P.cost; g.side[s].hp = {hp:true, s, loc: P.target ? l : 0, uid:UID++}; return true;
  }
  function cancelPower(g,s){ const S = g.side[s]; if(!S.hp) return false; S.energy += heroPw(g,s).cost; S.hp = null; return true; }
  function snap(g,s){ if(g.over || g.snapped[s]) return false; g.snapped[s] = true; g.pend++; ev(g,'snap',{s}); return true; }
  function retreat(g,s){ if(g.over) return; g.over = true; g.retreat = s; g.winner = other(s); g.side.p.staged = []; g.side.e.staged = []; g.side.p.hp = g.side.e.hp = null; ev(g,'over',{w:g.winner}); }

  /* Fin de tour : prépare la file de révélation. */
  function endTurn(g){
    if(g.over) return;
    const st = standing(g);
    g.first = st.wp>st.we ? 'p' : st.we>st.wp ? 'e' : (st.tp>st.te ? 'p' : st.te>st.tp ? 'e' : (Math.random()<.5?'p':'e'));
    const a = g.first, b = other(a);
    const hp = x => g.side[x].hp ? [g.side[x].hp] : [];
    g.queue = g.side[a].staged.concat(hp(a), g.side[b].staged, hp(b));
    for(const x of ['p','e']){ if(g.side[x].hp) g.side[x].hpUsed = true; g.side[x].staged = []; g.side[x].hp = null; }
  }
  /* Révèle la prochaine carte ; renvoie la carte révélée ou null quand la file est vide. */
  function revealNext(g){
    const q = g.queue.shift(); if(!q) return null;
    if(q.hp){
      const P = heroPw(g,q.s), f = P.fx.split(':'), src = {uid:-1, id:0, s:q.s, loc:q.loc};
      ev(g,'power',{s:q.s, loc:q.loc}); log(g, `${SN[q.s]} : ${P.n}.`);
      runOp(g,src,{op:f[0], a:f.slice(1)});
      return {hp:true, q};
    }
    const s = q.s, arr = g.board[s][q.loc];
    if(arr.length >= capOf(g,q.loc)){ g.side[s].hand.push(q.id); ev(g,'fizzle',{s}); return {fizzle:true, q}; }
    const c = {uid:q.uid, id:q.id, s, loc:q.loc, base:C(q.id).pow, mod:0, turn:g.turn, tok:false};
    arr.push(c); g.last[s] = q.id; g.played[s]++;
    ev(g,'reveal',{uid:c.uid, s, loc:q.loc}); log(g, `${SN[s]} ${s==='p'?'révélez':'révèle'} ${C(q.id).name}.`);
    const k = locK(g,q.loc);
    if(k==='forge') addMod(g,c,2);
    if(k==='lib') draw(g,s);
    const times = k==='dawn' ? 2 : 1;
    for(let t=0;t<times;t++) for(const f of fx(q.id).R){ if(arr.includes(c)) runOp(g,c,f); }
    return c;
  }
  function finishTurn(g){
    if(g.over) return;
    while(g.queue.length) revealNext(g);
    for(const s of [g.first, other(g.first)]) for(const c of cardsOf(g,s)){ if(findCard(g,c.uid)) fx(c.id).F.forEach(f=>runOp(g,c,f)); }
    for(let l=0;l<NLOC;l++) if(locK(g,l)==='altar') g.board.p[l].concat(g.board.e[l]).forEach(c=>addMod(g,c,1));
    if(g.turn>=TURNS) return endGame(g);
    startTurn(g);
  }
  function startTurn(g){
    g.turn++;
    if(g.turn<=NLOC){
      const l = g.turn-1; g.locs[l].rev = true; ev(g,'loc',{l}); const k = locDef(g,l).k;
      if(k==='spring'){ for(let i=0;i<2;i++){ draw(g,'p'); draw(g,'e'); } }
      if(k==='ruin') g.board.p[l].concat(g.board.e[l]).forEach(c=>destroy(g,c));
      if(k==='garden'){ addToken(g,'p',l); addToken(g,'e',l); }
    }
    for(let l=0;l<NLOC;l++) if(locK(g,l)==='market'){ const w = leaderAt(g,l); if(w) g.side[w].bonus++; }
    while(g.pend>0){ g.stake *= 2; g.pend--; }
    if(g.turn===TURNS) g.stake *= 2;
    for(const s of ['p','e']){ const S = g.side[s]; S.energy = g.turn + S.bonus; S.bonus = 0; S.hpUsed = false; S.hp = null; draw(g,s); }
    ev(g,'turn',{t:g.turn});
  }
  function endGame(g){
    while(g.pend>0){ g.stake *= 2; g.pend--; }
    const st = standing(g);
    g.over = true;
    g.winner = st.wp>st.we ? 'p' : st.we>st.wp ? 'e' : (st.tp>st.te ? 'p' : st.te>st.tp ? 'e' : null);
    ev(g,'over',{w:g.winner});
  }

  /* ---------- IA ---------- */
  function clone(g){ const x = Object.assign({}, g, {log:[], ev:[]}); return JSON.parse(JSON.stringify(x)); }
  function evalFor(g,s){
    const o = other(s), v = [];
    for(let l=0;l<NLOC;l++){
      const d = locPow(g,s,l) - locPow(g,o,l);
      v.push(Math.tanh(d/4) * (g.locs[l].rev ? 1 : .7));
    }
    v.sort((a,b)=>b-a);
    return v[0] + v[1] + v[2]*.45;
  }
  function simulate(g,s,plan,pl){
    const x = clone(g); x.side[other(s)].staged = []; x.side[other(s)].hp = null;
    const S = x.side[s]; S.staged = []; S.hp = null;
    for(const [id,l] of plan){ const hi = S.hand.indexOf(id); if(hi<0 || !canPlay(x,s,hi,l)) return null; stage(x,s,hi,l); }
    if(pl!=null && !stagePower(x,s,pl)) return null;
    x.queue = S.staged.concat(S.hp?[S.hp]:[]); S.staged = []; S.hp = null;
    while(x.queue.length) revealNext(x);
    return x;
  }
  function aiPlan(g,s,level){
    const S = g.side[s], H = S.hand.slice(), E = S.energy;
    if(level===0){
      const plan = []; let e = E;
      shuffle(H.slice()).forEach(id=>{ if(C(id).cost<=e && Math.random()<.85){ plan.push(id); e -= C(id).cost; } });
      return assign(g,s,plan,true);
    }
    const subs = [];
    const n = H.length;
    for(let m=1;m<(1<<n);m++){
      let cost = 0, ids = [];
      for(let i=0;i<n;i++) if(m&(1<<i)){ cost += C(H[i]).cost; ids.push(H[i]); }
      if(cost<=E) subs.push({ids, cost, val: ids.reduce((a,id)=>a+C(id).pow+(C(id).fx?1.5:0),0)});
    }
    subs.sort((a,b)=>b.cost-a.cost || b.val-a.val);
    let best = {plan:[], sc:evalFor(g,s)-.4};
    for(const sub of subs.slice(0, level===2 ? 30 : 14)){
      const r = assign(g,s,sub.ids,false);
      if(r.sc > best.sc) best = r;
    }
    return best;
  }
  function assign(g,s,ids,random){
    const plan = [];
    const order = ids.slice().sort((a,b)=>C(b).cost-C(a).cost);
    let sc = -99;
    for(const id of order){
      let bestL = -1, bestS = -1e9;
      const ls = random ? shuffle([0,1,2]) : [0,1,2];
      for(const l of ls){
        const x = simulate(g,s,plan.concat([[id,l]])); if(!x) continue;
        const v = random ? Math.random() : evalFor(x,s);
        if(v>bestS){ bestS = v; bestL = l; }
        if(random) break;
      }
      if(bestL>=0){ plan.push([id,bestL]); sc = bestS; }
    }
    if(random) sc = 0;
    const x = simulate(g,s,plan);
    return {plan, sc: x && !random ? evalFor(x,s) + plan.length*.02 : sc};
  }
  function bestPowerLoc(g,s,plan,level){
    const P = heroPw(g,s); if(!P.target) return {l:0, sc: (()=>{ const x = simulate(g,s,plan,0); return x ? evalFor(x,s)+.25 : -9; })()};
    let bl = -1, bs = -1e9;
    for(let l=0;l<NLOC;l++){ const x = simulate(g,s,plan,l); if(!x) continue; const v = level===0 ? Math.random() : evalFor(x,s); if(v>bs){ bs = v; bl = l; } }
    return {l:bl, sc:bs};
  }
  function aiTurn(g,s,level){
    if(g.over) return;
    const S = g.side[s], P = heroPw(g,s);
    let r = aiPlan(g,s,level), usePw = null;
    if(canPower(g,s)){
      if(level===0){ if(Math.random()<.5){ S.energy -= P.cost; r = aiPlan(g,s,0); S.energy += P.cost; usePw = bestPowerLoc(g,s,r.plan,0).l; } }
      else {
        S.energy -= P.cost; const r2 = aiPlan(g,s,level); S.energy += P.cost;
        const bp = bestPowerLoc(g,s,r2.plan,level);
        if(bp.l>=0 && bp.sc > r.sc + .02){ r = {plan:r2.plan, sc:bp.sc}; usePw = bp.l; }
      }
    }
    for(const [id,l] of r.plan){ const hi = S.hand.indexOf(id); if(hi>=0) stage(g,s,hi,l); }
    if(usePw!=null && usePw>=0) stagePower(g,s,usePw);
    if(level>=1 && !g.snapped[s] && g.turn>=3 && r.sc>1.6 && Math.random()<(level===2?.7:.35)) snap(g,s);
    if(level===2 && g.turn>=5 && g.stake>=2 && r.sc<-1.9 && Math.random()<.6) retreat(g,s);
  }

  /* ---------- decks ---------- */
  function buildDeck(ids, quality){
    const target = {1:2,2:3,3:3,4:2,5:1,6:1};
    const sc = id => { const c = C(id); return c.pow/Math.max(1,c.cost) + (c.fx?1:0) + Math.random()*quality; };
    const pool = shuffle([...new Set(ids)]).sort((a,b)=>sc(b)-sc(a));
    const deck = [], have = {};
    for(const id of pool){ const k = C(id).cost; if((have[k]||0) < target[k]){ deck.push(id); have[k] = (have[k]||0)+1; } if(deck.length>=12) break; }
    for(const id of pool){ if(deck.length>=12) break; if(!deck.includes(id)) deck.push(id); }
    return deck.slice(0,12);
  }
  function aiDeck(level,hero){
    const d = buildDeck(CARDS.filter(c=>!c.cls).map(c=>c.id), [6,2.5,.8][level]);
    if(level>=1){ d.pop(); d.push(HEROES[hero].leg); }
    return d;
  }
  function autoDeck(counts,hero){ const ids = CARDS.filter(c=>counts[c.id]>0 && !c.cls).map(c=>c.id); const d = buildDeck(ids, 1.2); if(counts[HEROES[hero].leg]>0 && d.length){ if(d.length>=12) d.pop(); d.push(HEROES[hero].leg); } return d; }
  function loanDeck(hero){ const d = buildDeck(CARDS.filter(c=>!c.cls).map(c=>c.id), 4); d.pop(); d.push(HEROES[hero].leg); return d; }

  return {resetFx, NLOC, CAP, TURNS, newGame, canPower, stagePower, cancelPower, heroPw, power, locPow, standing, canPlay, stage, unstage, snap, retreat, endTurn, revealNext, finishTurn,
    aiTurn, aiDeck, autoDeck, loanDeck, locked, locK, locDef, capOf, occupied, findCard, fx, other};
})();
if(typeof module!=='undefined') module.exports = SNAP;
