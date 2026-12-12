/* ============================================================
   NOYAU : utilitaires, sauvegarde, sons, cartes, navigation, missions
   ============================================================ */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const KEY = 'justice-arena-v2';
/* Phase « combat » : boosters et missions désactivés, toutes les cartes en 2 exemplaires */
const FOCUS_COMBAT = true;
const STAR = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 L61 37 L96 37 L68 58 L78 92 L50 72 L22 92 L32 58 L4 37 L39 37Z" fill="currentColor"/></svg>`;
const fmt = n => Number(n).toLocaleString('fr-FR');
const pad2 = n => String(n).padStart(2,'0');
const dayKey = d => { d = d||new Date(); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); };
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate()-1); return dayKey(d); };
function hashStr(s){ let h = 2166136261; for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h,16777619); } return h>>>0; }
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const ci = (v,min,max) => { v = Math.floor(+v); return isFinite(v) ? Math.max(min,Math.min(max,v)) : min; };

/* ---------- illustrations : SVG générés une fois puis servis comme images ---------- */
const safeImg = u => typeof u==='string' && (/^\/_blob\/[\w-]+$/.test(u) || /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) || /^https:\/\//.test(u));
const SVGU = {};
function svgUrl(key, make){
  if(SVGU[key]) return SVGU[key];
  let s = make().replace(/_U_/g,'x');
  if(!/xmlns=/.test(s)) s = s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
  try{ SVGU[key] = URL.createObjectURL(new Blob([s], {type:'image/svg+xml'})); }
  catch(e){ SVGU[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
  return SVGU[key];
}
const imgTag = src => `<img class="artimg" src="${esc(src)}" alt="" decoding="async" draggable="false">`;
const artC = c => imgTag((c.img && safeImg(c.img)) ? c.img : svgUrl('c'+c.id, ()=>art(c)));
const heroArtC = k => imgTag((HEROES[k].img && safeImg(HEROES[k].img)) ? HEROES[k].img : svgUrl('h'+k, ()=>heroArt(k)));
const locArtC = i => imgTag(svgUrl('l'+i, ()=>locArt(i)));
const powArtC = k => { const P = HEROES[k].pw; return imgTag((P.img && safeImg(P.img)) ? P.img : svgUrl('p:'+P.fx, ()=>powerArt(P.fx))); };

/* ---------- sauvegarde ---------- */
function sanitizeCounts(c){
  const o = {};
  if(c && typeof c==='object'){ for(const k in c){ const id = +k, n = Math.floor(+c[k]); if(id>=1 && id<=NCARDS && n>0 && isFinite(n)) o[id] = Math.min(n,999); } }
  return o;
}
function sanitizeDecks(d){
  if(!Array.isArray(d)) return [];
  return d.slice(0,8).map(x=>{
    const ids = [], cnt = {};
    (x && Array.isArray(x.ids) ? x.ids : []).forEach(v=>{ const id = Math.floor(+v); if(id>=1 && id<=NCARDS && ids.length<DECK_MAX && ((cnt[id]=(cnt[id]||0)+1) <= COPY_MAX)) ids.push(id); });
    return {n: String(x && x.n || '').slice(0,16) || 'Deck', h: HEROES[x && x.h] ? x.h : 'sup', ids};
  });
}
function sanitizeMap(o, max){ const r = {}; if(o && typeof o==='object'){ let n = 0; for(const k in o){ if(n++>200) break; const v = Math.floor(+o[k]); if(isFinite(v) && v>0) r[String(k).slice(0,20)] = Math.min(v,max||999999); } } return r; }
function starterCounts(){ const c = {}; CARDS.forEach(x=>{ c[x.id] = FOCUS_COMBAT ? COPY_MAX : 1; }); return c; }
function normalize(p){
  const fresh = !p; p = p||{};
  const counts = fresh ? starterCounts() : sanitizeCounts(p.counts);
  const q = p.q||{}, d = p.daily||{}, st = p.st||{};
  return {
    name: String(p.name||'').slice(0,20), counts, opened: ci(p.opened,0,999999), updatedAt: +p.updatedAt||0,
    lunes: (typeof p.lunes==='number' && isFinite(p.lunes)) ? ci(p.lunes,0,99999999) : START_LUNES,
    daily: {last: String(d.last||'').slice(0,10), streak: ci(d.streak,0,9999)},
    q: {day: String(q.day||'').slice(0,10), ids: (Array.isArray(q.ids)?q.ids:[]).map(String).slice(0,3), p: sanitizeMap(q.p), c: sanitizeMap(q.c)},
    ach: sanitizeMap(p.ach,1), st: {w:ci(st.w,0,99999), l:ci(st.l,0,99999), tr:ci(st.tr,0,99999), dm:ci(st.dm,0,999999)},
    decks: sanitizeDecks(p.decks), sel: typeof p.sel==='string' ? p.sel.slice(0,12) : 'loan:sup', lvl: ci(p.lvl==null?1:p.lvl,0,2), rank: ci(p.rank,0,99999),
    backup: (p.backup && typeof p.backup==='object') ? sanitizeCounts(p.backup) : null,
    proc: (Array.isArray(p.proc)?p.proc:[]).map(x=>String(x).slice(0,24)).slice(-60)
  };
}
let save = normalize(null);
try{ const s = localStorage.getItem(KEY); if(s) save = normalize(JSON.parse(s)); }catch(e){}
if(FOCUS_COMBAT) CARDS.forEach(x=>{ save.counts[x.id] = Math.max(COPY_MAX, save.counts[x.id]||0); });
const persistLocal = () => { try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} };
const persist = () => { save.updatedAt = Date.now(); persistLocal(); if(typeof queueSync==='function') queueSync(); updateWallet(); updateBadge(); };
const ownedCount = () => CARDS.filter(c=>save.counts[c.id]>0).length;
function updateWallet(){ const el = $('#lunes'); if(el) el.textContent = fmt(save.lunes); }
function addLunes(n){ save.lunes = Math.max(0, save.lunes + Math.floor(n)); updateWallet(); }
function reserved(){ const m = {}; (typeof myOfferList==='function' ? myOfferList() : []).forEach(o=>{ m[o.give] = (m[o.give]||0)+1; }); return m; }
function spareOf(id){ return Math.max(0, (save.counts[id]||0) - 1 - (reserved()[id]||0)); }
function fixDecks(){ save.decks.forEach(d=>{ const cnt = {}; d.ids = d.ids.filter(id=>{ cnt[id] = (cnt[id]||0)+1; return cnt[id] <= Math.min(COPY_MAX, save.counts[id]||0); }); }); }
const SND = (function(){
  let ctx = null, on = true;
  try{ on = localStorage.getItem('justice-arena-snd') !== '0'; }catch(e){}
  function ac(){ if(!ctx){ try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(ctx && ctx.state==='suspended'){ try{ ctx.resume(); }catch(e){} } return ctx; }
  function tone(f,t,d,type,vol,slide){
    const a = ac(); if(!a) return;
    const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime+t;
    o.type = type||'sine'; o.frequency.setValueAtTime(f,t0); if(slide) o.frequency.exponentialRampToValueAtTime(slide,t0+d);
    g.gain.setValueAtTime(.0001,t0); g.gain.exponentialRampToValueAtTime(vol||.14,t0+.012); g.gain.exponentialRampToValueAtTime(.0001,t0+d);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0+d+.05);
  }
  function noise(t,d,vol,f0,f1){
    const a = ac(); if(!a) return;
    const n = Math.floor(a.sampleRate*d), buf = a.createBuffer(1,n,a.sampleRate), data = buf.getChannelData(0);
    for(let i=0;i<n;i++) data[i] = (Math.random()*2-1)*(1-i/n);
    const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime+t;
    src.buffer = buf; fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(f0,t0); fl.frequency.exponentialRampToValueAtTime(f1,t0+d);
    g.gain.value = vol; src.connect(fl); fl.connect(g); g.connect(a.destination); src.start(t0);
  }
  const arp = (fs,step,dur,type,vol) => fs.forEach((f,i)=>tone(f,i*step,dur,type,vol));
  const S = {
    click:()=>tone(520,0,.05,'triangle',.07),
    tear:()=>{ noise(0,.55,.25,900,6000); tone(180,0,.3,'sawtooth',.04,90); },
    flip:()=>{ noise(0,.09,.14,2200,700); tone(320,0,.08,'triangle',.05); },
    rare:()=>arp([659,988],.09,.55,'sine',.13),
    epic:()=>{ arp([523,659,784,1047],.1,.6,'sine',.12); noise(0,.5,.08,3000,8000); },
    legend:()=>{ arp([392,523,659,784,1047,1319],.11,.9,'triangle',.12); arp([196,262],.2,1.2,'sine',.1); noise(.2,.9,.1,2000,9000); },
    coin:()=>{ tone(988,0,.08,'square',.05); tone(1319,.07,.2,'square',.05); },
    deny:()=>tone(160,0,.18,'sawtooth',.07,110),
    hit:()=>{ noise(0,.14,.2,500,150); tone(150,0,.14,'square',.06,60); },
    heal:()=>arp([523,659,784],.07,.3,'sine',.08),
    cast:()=>{ noise(0,.25,.09,1500,4500); tone(400,0,.25,'sine',.07,900); },
    die:()=>{ tone(240,0,.35,'sawtooth',.07,60); },
    draw:()=>noise(0,.06,.08,1800,1200),
    win:()=>arp([523,659,784,1047],.13,.6,'triangle',.13),
    lose:()=>arp([392,330,262,196],.18,.6,'triangle',.11),
    turn:()=>tone(440,0,.12,'triangle',.06)
  };
  return {
    play(n){ if(!on) return; try{ if(S[n]) S[n](); }catch(e){} },
    toggle(){ on = !on; try{ localStorage.setItem('justice-arena-snd', on?'1':'0'); }catch(e){} if(on) S.click(); return on; },
    get on(){ return on; }
  };
})();

/* ---------- petites interfaces ---------- */
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(()=>t.classList.remove('show'), 2800); }
function ask(title, text, ok){
  return new Promise(res=>{
    const d = $('#confirm'); $('#ctitle').textContent = title; $('#ctext').textContent = text; $('#cok').textContent = ok||'Confirmer';
    const done = v => { d.close(); $('#cok').onclick = $('#ccancel').onclick = null; d.oncancel = null; res(v); };
    $('#cok').onclick = ()=>done(true); $('#ccancel').onclick = ()=>done(false); d.oncancel = e=>{ e.preventDefault(); done(false); };
    d.showModal();
  });
}
/* Fermer les feuilles en touchant le fond */
$$('dialog.sheet').forEach(d=>d.addEventListener('click', e=>{ if(e.target===d) d.close(); }));

/* ---------- carte ---------- */
function nameSize(n){ const L = n.length; return L<=6 ? 15 : L<=9 ? 12.5 : L<=12 ? 10.5 : 9; }
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
/* o : {atk, hp, max, noCost, count, ghost, facedown, isNew} */
function cardHTML(c, o={}){
  const atk = o.atk!=null ? o.atk : c.atk, hp = o.hp!=null ? o.hp : c.hp;
  const aCls = atk>c.atk ? ' up' : atk<c.atk ? ' down' : '';
  const hCls = o.max!=null && hp<o.max ? ' hurt' : (hp>c.hp ? ' up' : '');
  return `<div class="card${o.facedown?' facedown':''}${o.ghost?' ghost':''}" data-id="${c.id}">
    ${o.isNew?'<span class="newtag">Nouvelle</span>':''}${o.count>1?`<span class="cnt">×${o.count}</span>`:''}
    <div class="tilt"><div class="inner">
      ${o.facedown?`<div class="face back">${STAR}<span class="bt">Justice Arena</span></div>`:''}
      <div class="face front"><div class="frame">
        <div class="artbox">${artC(c)}</div>
        ${o.noCost?'':`<span class="st cost" title="Coût">${c.cost}</span>`}
        <span class="st atk${aCls}" title="Dégâts">${atk}</span><span class="st hp${hCls}" title="Vie">${Math.max(0,hp)}</span>
        <span class="nm" style="--fs:${nameSize(c.name)}cqw">${esc(c.name)}</span>
      </div>${FINE?'<div class="glare"></div>':''}</div>
    </div></div>
  </div>`;
}
if(FINE){
  document.addEventListener('pointermove', e=>{
    const card = e.target.closest && e.target.closest('.card'); if(!card || card.classList.contains('facedown') || card.closest('.sg')) return;
    const r = card.getBoundingClientRect(), px = (e.clientX-r.left)/r.width, py = (e.clientY-r.top)/r.height;
    card.style.setProperty('--rx', ((.5-py)*14).toFixed(1)+'deg'); card.style.setProperty('--ry', ((px-.5)*14).toFixed(1)+'deg');
    card.style.setProperty('--mx', (px*100).toFixed(0)+'%'); card.style.setProperty('--my', (py*100).toFixed(0)+'%');
  });
  document.addEventListener('pointerout', e=>{ const card = e.target.closest && e.target.closest('.card'); if(card && !card.contains(e.relatedTarget)) ['--rx','--ry','--mx','--my'].forEach(p=>card.style.removeProperty(p)); });
}

/* ---------- navigation entre écrans ---------- */
const SCREENS = ['home','collection','shop','missions','social','atelier','duel'];
let current = 'home', viewing = null;
const RENDER = {};
function go(name, opts){
  if(name!=='duel' && current==='duel' && typeof duel!=='undefined' && duel && !duel.over) return;
  current = name;
  SCREENS.forEach(n=>{ $('#s-'+n).hidden = n!==name; });
  document.body.classList.toggle('induel', name==='duel');
  $$('#bnav [data-go]').forEach(b=>b.setAttribute('aria-current', b.dataset.go===name || (name==='atelier' && b.dataset.go==='home') ? 'page' : 'false'));
  if(RENDER[name]) RENDER[name](opts);
  window.scrollTo(0,0);
}
if(FOCUS_COMBAT) $$('#bnav [data-go=shop], #bnav [data-go=missions]').forEach(b=>b.hidden = true);
$('#bnav').addEventListener('click', e=>{ const b = e.target.closest('[data-go]'); if(!b) return; if(b.dataset.go==='collection') viewing = null; SND.play('click'); go(b.dataset.go); });

/* ---------- missions et succès ---------- */
const QPOOL = [
  {id:'open', t:'Ouvrir 2 boosters', n:2, r:50},
  {id:'new',  t:'Obtenir 3 exemplaires', n:3, r:40},
  {id:'win',  t:'Gagner un duel', n:1, r:80},
  {id:'play', t:'Jouer 12 cartes en duel', n:12, r:50},
  {id:'duels',t:'Jouer 2 duels', n:2, r:60},
  {id:'dust', t:'Démonter 2 exemplaires en trop', n:2, r:40},
  {id:'offer',t:"Publier une offre d'échange", n:1, r:40}
];
function ensureQuests(){
  const d = dayKey(); if(save.q.day===d && save.q.ids.length===3) return;
  const r = rng(hashStr(d)), pool = QPOOL.slice(), ids = [];
  while(ids.length<3) ids.push(pool.splice(Math.floor(r()*pool.length),1)[0].id);
  save.q = {day:d, ids, p:{}, c:{}}; persistLocal();
}
function bump(id, n){ ensureQuests(); const q = QPOOL.find(x=>x.id===id); if(q && save.q.ids.includes(id)) save.q.p[id] = Math.min(q.n, (save.q.p[id]||0) + (n||1)); }
const fullSets = () => CARDS.filter(c=>(save.counts[c.id]||0)>=2).length;
const ACH = [
  {id:'set', t:'Collection complète', d:'Posséder 2 exemplaires de chaque carte', n:NCARDS, f:fullSets, r:300},
  {id:'b10', t:'Dix boosters', d:'Ouvrir 10 boosters', n:10, f:()=>save.opened, r:100},
  {id:'b50', t:'Cinquante boosters', d:'Ouvrir 50 boosters', n:50, f:()=>save.opened, r:300},
  {id:'w1', t:'Première victoire', d:'Gagner un duel', n:1, f:()=>save.st.w, r:80},
  {id:'w5', t:'Duelliste', d:'Gagner 5 duels', n:5, f:()=>save.st.w, r:200},
  {id:'w20', t:'Maître des duels', d:'Gagner 20 duels', n:20, f:()=>save.st.w, r:500},
  {id:'t1', t:'Premier échange', d:'Conclure un échange', n:1, f:()=>save.st.tr, r:100},
  {id:'dm20', t:'Récupérateur', d:'Démonter 20 exemplaires', n:20, f:()=>save.st.dm, r:100},
  {id:'deck', t:'Stratège', d:'Composer un deck de 12 cartes', n:12, f:()=>Math.max(0,...save.decks.map(d=>d.ids.length)), r:80}
];
function claimable(){
  ensureQuests(); let n = 0;
  save.q.ids.forEach(id=>{ const q = QPOOL.find(x=>x.id===id); if(q && (save.q.p[id]||0)>=q.n && !save.q.c[id]) n++; });
  if(!save.backup) ACH.forEach(a=>{ if(!save.ach[a.id] && a.f()>=a.n) n++; });
  if(save.daily.last!==dayKey()) n++;
  return n;
}
function updateBadge(){ const b = $('#mbadge'); if(b) b.hidden = FOCUS_COMBAT || !claimable(); }
function dailyAmount(){ const st = save.daily.last===yesterdayKey() ? save.daily.streak+1 : 1; return 100 + 25*Math.min(st-1,6); }
function claimDaily(){
  if(save.daily.last===dayKey()) return;
  const amt = dailyAmount(), st = save.daily.last===yesterdayKey() ? save.daily.streak+1 : 1;
  save.daily = {last:dayKey(), streak:st}; addLunes(amt); persist(); SND.play('coin');
  toast(`+${amt} crédits. Série de ${st} jour${st>1?'s':''} !`);
  if(RENDER[current]) RENDER[current]();
}
function rankInfo(n){ const i = Math.min(RANKS.length-1, Math.floor(n/10)); return {name:RANKS[i], next: i<RANKS.length-1 ? (i+1)*10 : null, i}; }
