/* ============================================================
   NOYAU : sauvegarde, sons, utilitaires
   ============================================================ */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const KEY = 'justice-arena-v1';
const MOONSVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 L61 37 L96 37 L68 58 L78 92 L50 72 L22 92 L32 58 L4 37 L39 37Z" fill="currentColor"/></svg>`;
const fmt = n => Number(n).toLocaleString('fr-FR');
const pad2 = n => String(n).padStart(2,'0');
const dayKey = (d) => { d = d||new Date(); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); };
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate()-1); return dayKey(d); };
function hashStr(s){ let h = 2166136261; for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h,16777619); } return h>>>0; }
const safeImg = u => typeof u==='string' && (/^\/_blob\/[\w-]+$/.test(u) || /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) || /^https:\/\//.test(u));
/* Illustrations : chaque SVG est généré une fois puis servi comme image en cache (DOM léger) */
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

function ci(v,min,max){ v = Math.floor(+v); if(!isFinite(v)) return min; return Math.max(min,Math.min(max,v)); }
function sanitizeCounts(c){
  const o = {};
  if(c && typeof c === 'object'){ for(const k in c){ const id = +k, n = Math.floor(+c[k]); if(id>=1 && id<=NCARDS && n>0 && isFinite(n)) o[id] = Math.min(n,999); } }
  return o;
}
function sanitizeDecks(d){
  if(!Array.isArray(d)) return [];
  return d.slice(0,8).map(x=>{
    const ids = [], cnt = {};
    (x && Array.isArray(x.ids) ? x.ids : []).forEach(v=>{ const id = Math.floor(+v); if(id>=1 && id<=NCARDS && ids.length<DECK_MAX && ((cnt[id]=(cnt[id]||0)+1) <= COPY_MAX)) ids.push(id); });
    const hero = HEROES[x && x.h] ? x.h : 'sup';
    return {n: String(x && x.n || '').slice(0,16) || 'Deck', h:hero, ids: ids.filter(id=>!CARDS[id-1].cls || CARDS[id-1].cls===hero)};
  });
}
function sanitizeMap(o, max){ const r = {}; if(o && typeof o==='object'){ let n = 0; for(const k in o){ if(n++>200) break; const v = Math.floor(+o[k]); if(isFinite(v) && v>0) r[String(k).slice(0,20)] = Math.min(v,max||999999); } } return r; }
function normalize(p){
  p = p||{};
  const counts = sanitizeCounts(p.counts), opened = ci(p.opened,0,999999);
  HERO_KEYS.forEach(k=>{ counts[HEROES[k].leg] = 1; });
  const used = opened>0 || Object.keys(counts).length>4;
  const q = p.q||{}, d = p.daily||{}, st = p.st||{};
  return {
    name: String(p.name||'').slice(0,20), counts, opened, updatedAt: +p.updatedAt||0,
    lunes: (typeof p.lunes==='number' && isFinite(p.lunes)) ? ci(p.lunes,0,99999999) : (used ? 300 : START_LUNES),
    daily: {last: String(d.last||'').slice(0,10), streak: ci(d.streak,0,9999)},
    q: {day: String(q.day||'').slice(0,10), ids: (Array.isArray(q.ids)?q.ids:[]).map(String).slice(0,3), p: sanitizeMap(q.p), c: sanitizeMap(q.c)},
    ach: sanitizeMap(p.ach,1),
    st: {w:ci(st.w,0,99999), l:ci(st.l,0,99999), tr:ci(st.tr,0,99999), dm:ci(st.dm,0,999999)},
    decks: sanitizeDecks(p.decks), ds: ci(p.ds,0,2), rank: ci(p.rank,0,99999),
    backup: (p.backup && typeof p.backup==='object') ? sanitizeCounts(p.backup) : null,
    proc: (Array.isArray(p.proc)?p.proc:[]).map(x=>String(x).slice(0,24)).slice(-60)
  };
}
let save = normalize(null);
try{ const s = localStorage.getItem(KEY); if(s) save = normalize(JSON.parse(s)); }catch(e){}
const persistLocal = () => { try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} };
const persist = () => { save.updatedAt = Date.now(); persistLocal(); queueSync(); updateWallet(); updateCount(); updateBadge(); };

const ownedCount = () => CARDS.filter(c=>save.counts[c.id]>0).length;
function updateCount(){ $('#count').textContent = `${ownedCount()}/${NCARDS}`; }
function updateWallet(){ $('#lunes').textContent = fmt(save.lunes); }
function addLunes(n){ save.lunes = Math.max(0, save.lunes + Math.floor(n)); updateWallet(); }
function reserved(){ const m = {}; myOfferList().forEach(o=>{ m[o.give] = (m[o.give]||0)+1; }); return m; }
function spareOf(id){ return Math.max(0, (save.counts[id]||0) - 1 - (reserved()[id]||0)); }
function fixDecks(){
  save.decks.forEach(d=>{ const cnt = {}; d.ids = d.ids.filter(id=>{ cnt[id] = (cnt[id]||0)+1; return cnt[id] <= Math.min(COPY_MAX, save.counts[id]||0) && (!CARDS[id-1].cls || CARDS[id-1].cls===d.h); }); });
}

/* ---------- Sons (synthétisés, aucun fichier) ---------- */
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
function refreshSndBtn(){ const b = $('#snd'); b.setAttribute('aria-label', SND.on?'Son activé':'Son coupé'); b.style.opacity = SND.on?1:.55; $('#sndw').style.display = SND.on?'':'none'; }

/* ---------- Petites interfaces ---------- */
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(()=>t.classList.remove('show'), 3000); }
function ask(title, text, ok){
  return new Promise(res=>{
    const d = $('#confirm'); $('#ctitle').textContent = title; $('#ctext').textContent = text; $('#cok').textContent = ok||'Confirmer';
    const done = v => { d.close(); $('#cok').onclick = $('#ccancel').onclick = null; d.oncancel = null; res(v); };
    $('#cok').onclick = ()=>done(true); $('#ccancel').onclick = ()=>done(false); d.oncancel = e=>{ e.preventDefault(); done(false); };
    d.showModal();
  });
}
const MOON = MOONSVG;

const ruleHTML = r => r ? r.replace(/(Révélation|Continu|Fin de tour) :/g,'<span class="kw">$1 :</span>') : '<em>Sans capacité</em>';
function nameSize(n){ const L = n.length; return L<=7 ? 17 : L<=10 ? 14.5 : L<=13 ? 12 : L<=16 ? 10.5 : 9; }
function cardHTML(c, o={}){
  const fs = nameSize(c.name), two = c.name.length>12 && c.name.includes(' ');
  return `<div class="card r-${c.rar}${o.facedown?' facedown':''}${o.ghost?' ghost':''}" data-id="${c.id}">
    ${o.isNew?'<span class="newtag">Nouvelle</span>':''}${o.count>1?`<span class="cnt" style="display:grid" title="Exemplaires">×${o.count}</span>`:''}
    <div class="tilt"><div class="inner">
      ${o.facedown?`<div class="face back">${MOON}<span class="bt">Justice Arena</span></div>`:''}
      <div class="face front">
        <div class="frame">
          <div class="artbox">${artC(c)}</div>
          <span class="cost" title="Coût">${c.cost}</span>
          <span class="pow${o.powCls?' '+o.powCls:''}" title="Puissance">${o.pow!=null?o.pow:c.pow}</span>
          ${c.cls?`<span class="excl" title="Exclusive ${HEROES[c.cls].n}">★</span>`:''}
          <span class="nm${two?' two':''}" style="--fs:${two?Math.min(fs+2,13):fs}cqw">${esc(c.name)}</span>
        </div>
        ${c.rar==='L'?'<div class="holo"></div>':''}${FINE?'<div class="glare"></div>':''}
      </div>
    </div></div>
  </div>`;
}
/* Inclinaison et reflets au survol : seulement avec une souris (inutile et coûteux au doigt) */
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
if(FINE) document.addEventListener('pointermove', e=>{
  const card = e.target.closest && e.target.closest('.card');
  if(!card || card.classList.contains('facedown')) return;
  const r = card.getBoundingClientRect();
  const px = (e.clientX-r.left)/r.width, py = (e.clientY-r.top)/r.height;
  card.style.setProperty('--rx', ((.5-py)*16).toFixed(1)+'deg');
  card.style.setProperty('--ry', ((px-.5)*16).toFixed(1)+'deg');
  card.style.setProperty('--mx', (px*100).toFixed(0)+'%');
  card.style.setProperty('--my', (py*100).toFixed(0)+'%');
});
if(FINE) document.addEventListener('pointerout', e=>{
  const card = e.target.closest && e.target.closest('.card');
  if(card && !card.contains(e.relatedTarget)){ ['--rx','--ry','--mx','--my'].forEach(p=>card.style.removeProperty(p)); }
});

/* ---------- Onglets ---------- */
const TABS = ['booster','album','duel','missions','community','atelier'];
let viewing = null;
function showTab(name){
  TABS.forEach(n=>{ $('#view-'+n).hidden = n!==name; $('#tab-'+n).setAttribute('aria-selected', n===name); });
  document.body.classList.toggle('induel', name==='duel' && typeof duel!=='undefined' && !!duel);
  if(name==='booster') renderBoosterView();
  if(name==='album') renderAlbum();
  if(name==='atelier') renderAtelier();
  if(name==='duel') renderDuelSetup();
  if(name==='missions') renderMissions();
  if(name==='community') renderCommunity();
  SND.play('click');
}
TABS.forEach(n=>{ $('#tab-'+n).onclick = ()=>{ if(n==='album'){ viewing = null; } showTab(n); }; });
$('#snd').onclick = ()=>{ SND.toggle(); refreshSndBtn(); };

/* ---------- Missions : données ---------- */
const QPOOL = [
  {id:'open', t:'Ouvrir 2 boosters', n:2, r:50},
  {id:'new',  t:'Obtenir 4 nouvelles cartes', n:4, r:60},
  {id:'duels', t:'Jouer 2 duels', n:2, r:60},
  {id:'win',  t:'Gagner un duel', n:1, r:80},
  {id:'play', t:'Jouer 12 cartes en duel', n:12, r:50},
  {id:'dust', t:'Démonter 3 doublons', n:3, r:40},
  {id:'offer',t:'Publier une offre d\'échange', n:1, r:40}
];
function rngSeed(seed){ return rng(seed); }
function ensureQuests(){
  const d = dayKey();
  if(save.q.day===d && save.q.ids.length===3) return;
  const r = rngSeed(hashStr(d)), pool = QPOOL.slice(), ids = [];
  while(ids.length<3) ids.push(pool.splice(Math.floor(r()*pool.length),1)[0].id);
  save.q = {day:d, ids, p:{}, c:{}};
  persistLocal();
}
function bump(id, n){
  ensureQuests();
  const q = QPOOL.find(x=>x.id===id);
  if(q && save.q.ids.includes(id)){ save.q.p[id] = Math.min(q.n, (save.q.p[id]||0) + (n||1)); }
}
const ACH = [
  {id:'own10', t:'Apprenti collectionneur', d:'Posséder 15 cartes différentes', n:15, f:()=>ownedCount(), r:100},
  {id:'own30', t:'Collectionneur', d:'Posséder 30 cartes différentes', n:30, f:()=>ownedCount(), r:200},
  {id:'own45', t:'Archiviste', d:'Posséder 45 cartes différentes', n:45, f:()=>ownedCount(), r:400},
  {id:'own60', t:'Collection complète', d:'Posséder les 60 cartes', n:NCARDS, f:()=>ownedCount(), r:1000},
  {id:'b10', t:'Dix boosters', d:'Ouvrir 10 boosters', n:10, f:()=>save.opened, r:100},
  {id:'b50', t:'Cinquante boosters', d:'Ouvrir 50 boosters', n:50, f:()=>save.opened, r:300},
  {id:'w1', t:'Première victoire', d:'Gagner un duel', n:1, f:()=>save.st.w, r:80},
  {id:'w5', t:'Duelliste', d:'Gagner 5 duels', n:5, f:()=>save.st.w, r:200},
  {id:'w20', t:'Maître des duels', d:'Gagner 20 duels', n:20, f:()=>save.st.w, r:500},
  {id:'t1', t:'Premier échange', d:'Conclure un échange', n:1, f:()=>save.st.tr, r:100},
  {id:'t5', t:'Négociant', d:'Conclure 5 échanges', n:5, f:()=>save.st.tr, r:250},
  {id:'dm20', t:'Récupérateur', d:'Démonter 20 doublons', n:20, f:()=>save.st.dm, r:100},
  {id:'deck', t:'Stratège', d:'Composer un deck de 12 cartes', n:12, f:()=>Math.max(0,...save.decks.map(d=>d.ids.length)), r:80}
];
function claimable(){
  ensureQuests();
  let n = 0;
  save.q.ids.forEach(id=>{ const q = QPOOL.find(x=>x.id===id); if(q && (save.q.p[id]||0)>=q.n && !save.q.c[id]) n++; });
  if(!save.backup) ACH.forEach(a=>{ if(!save.ach[a.id] && a.f()>=a.n) n++; });
  if(save.daily.last!==dayKey()) n++;
  return n;
}
function updateBadge(){ const n = claimable(), b = $('#mbadge'); b.hidden = !n; b.textContent = n; }
