/* ============================================================
   JUSTICE ARENA : données des cartes (modifiez ou ajoutez ici)
   Ligne : [(ancienne rareté, ignorée), type, nom, coût (1-6), puissance, capacité, citation, effet, héros (exclusive)]
   Effet : segments séparés par ;  R: révélation, C: continu, F: fin de tour, D: quand détruite
   ============================================================ */

const RAW = [
 ["C","Héros","Jimmy Olsen",1,0,"Révélation : piochez une carte.","« Monsieur Kent, attendez-moi ! »","R:draw:1"],
 ["C","Héros","Krypto",1,2,"","Le meilleur ami de l'homme, à la vitesse d'une comète.",""],
 ["C","Héros","Alfred Pennyworth",1,0,"Continu : vos autres cartes ici ont +1 Puissance.","Le thé est servi, et les plaies sont recousues.","C:aura:1"],
 ["C","Héros","Commissaire Gordon",2,1,"Révélation : +2 Puissance si vous avez joué une autre carte ici ce tour.","Il n'a pas de pouvoirs. Il a un projecteur et du cran.","R:selfIf:mine:2"],
 ["C","Vilain","Killer Moth",1,3,"Continu : vos autres cartes ici ont -1 Puissance.","Il rêvait d'être craint. On l'a surtout oublié.","C:aura:-1"],
 ["C","Vilain","Captain Boomerang",1,0,"Révélation : -2 Puissance à la carte adverse la plus forte ici.","Ça revient toujours. Surtout les ennuis.","R:weakOne:2"],
 ["C","Vilain","Toyman",2,1,"Révélation : ajoutez un Renfort (2 Puissance) ici.","Ses jouets ne sont pas faits pour jouer.","R:tok:1"],
 ["C","Vilain","Ratcatcher",2,1,"Révélation : +1 Puissance pour chaque autre carte que vous avez ici.","Il n'est jamais seul. Jamais.","R:selfPerHere:1"],
 ["C","Vilain","Calendar Man",2,1,"Fin de tour : +1 Puissance.","Il a toujours un coup d'avance, à la date près.","F:grow:1"],
 ["C","Héros","Spoiler",2,2,"Révélation : +2 Puissance si l'adversaire a joué une carte ici ce tour.","Elle gâche les plans des autres. C'est son métier.","R:selfIf:opp:2"],
 ["C","Héros","Bibbo Bibbowski",2,3,"","Patron de bar, poings comme des enclumes.",""],
 ["C","Héros","Lois Lane",1,1,"Révélation : l'adversaire défausse une carte au hasard.","Aucun secret ne survit à sa prochaine une.","R:disc:1"],
 ["C","Héros","Perry White",2,2,"Révélation : piochez une carte.","« Grand César ! Où est mon article ? »","R:draw:1"],
 ["C","Héros","Harvey Bullock",2,2,"Révélation : +2 Puissance si c'est votre seule carte ici.","Mal rasé, mal luné, toujours là.","R:selfIf:alone:2"],
 ["C","Vilain","Kite Man",1,1,"Révélation : +2 Puissance à une autre de vos cartes, au hasard.","« Kite Man ! Oh oui. »","R:buffRand:2"],
 ["C","Vilain","Condiment King",1,0,"Révélation : -1 Puissance à toutes les cartes adverses ici.","Personne ne l'a vu venir. Personne ne l'a pris au sérieux.","R:weakHere:1"],
 ["C","Héros","Ambush Bug",1,1,"Continu : +2 Puissance si c'est votre seule carte ici.","Il sait qu'il est dans un jeu de cartes.","C:selfIf:alone:2"],
 ["C","Héros","Ace le Bat-chien",1,1,"Révélation : +1 Puissance à vos autres cartes ici.","Il ne rapporte pas la balle. Il rapporte les indices.","R:buffHere:1"],
 ["C","Héros","Leslie Thompkins",1,0,"Révélation : +3 Puissance à votre autre carte la plus faible ici.","Elle soigne tout le monde, sans poser de questions.","R:buffLow:3"],
 ["C","Héros","Snapper Carr",2,1,"Révélation : +1 Puissance à vos cartes dans les autres lieux.","Mascotte de la Ligue, claqueur de doigts officiel.","R:buffElse:1"],
 ["C","Vilain","Catman",2,1,"Continu : les cartes adverses ici ont -1 Puissance.","Neuf vies et aucun remords.","C:curse:1"],
 ["C","Vilain","Polka-Dot Man",2,1,"Révélation : renvoyez la carte adverse la moins chère ici dans la main de son propriétaire.","Chaque pois est une mauvaise surprise.","R:bounceCheap"],
 ["U","Héros","Booster Gold",3,2,"Révélation : piochez deux cartes.","Venu du futur pour devenir célèbre. Il y travaille.","R:draw:2"],
 ["U","Héros","Blue Beetle",3,3,"Continu : vos cartes ici ne peuvent pas perdre de Puissance.","Le scarabée sur son dos a des opinions.","C:shield"],
 ["U","Héros","Vibe",2,0,"Révélation : +1 Puissance à toutes vos autres cartes.","Il sent les vibrations du multivers. Et les vôtres.","R:buffAll:1"],
 ["U","Héros","Plastic Man",3,2,"Révélation : vole 2 Puissance à la carte adverse la plus forte ici.","Il s'étire, il se plie, il ne casse jamais.","R:steal:2"],
 ["U","Héros","Elongated Man",3,2,"Continu : +3 Puissance s'il n'y a aucune carte adverse ici.","Son nez ne ment jamais sur un mystère.","C:selfIf:noOpp:3"],
 ["U","Héros","Animal Man",3,1,"Révélation : ajoutez deux Renforts (2 Puissance) ici.","Il emprunte la force de chaque bête de la Terre.","R:tok:2"],
 ["U","Héros","Firestorm",3,2,"Révélation : +1 Puissance à vos autres cartes ici et -1 aux cartes adverses ici.","Deux esprits, un seul brasier nucléaire.","R:buffHere:1;R:weakHere:1"],
 ["U","Héros","Black Canary",3,3,"Révélation : -2 Puissance à la carte adverse la plus forte ici.","Un cri, et le silence tombe.","R:weakOne:2"],
 ["U","Héros","Huntress",3,1,"Révélation : détruisez la carte adverse la plus faible ici.","Elle ne pardonne pas. Elle vise.","R:killWeak"],
 ["U","Héros","Bronze Tiger",2,3,"Ne peut pas perdre de Puissance.","Le meilleur combattant que vous n'ayez jamais vu venir.","C:nomod"],
 ["U","Héros","Mister Terrific",3,1,"Continu : vos cartes dans les autres lieux ont +1 Puissance.","Troisième homme le plus intelligent du monde. Il le rappelle souvent.","C:auraElse:1"],
 ["U","Héros","Metamorpho",3,1,"Continu : l'adversaire ne peut plus jouer de cartes ici.","Il devient ce qu'il touche, y compris un mur.","C:lockOpp"],
 ["U","Vilain","Mirror Master",2,1,"Révélation : ajoutez à votre main une copie de la dernière carte jouée par l'adversaire.","Tout ce que vous montrez, il le reflète.","R:mirror"],
 ["U","Vilain","Captain Cold",3,1,"Révélation : renvoyez la carte adverse la plus forte ici dans la main de son propriétaire.","Restez au frais.","R:bounce"],
 ["U","Vilain","Heat Wave",2,1,"Révélation : -1 Puissance à toutes les autres cartes ici, les vôtres comprises.","Il ne fait pas la différence entre amis et ennemis. Il brûle.","R:burnHere:1"],
 ["U","Vilain","Weather Wizard",1,0,"Révélation : +1 énergie au prochain tour.","Météo du jour : orageux, avec risque de catastrophe.","R:energy:1"],
 ["R","Héros","Zatanna",4,3,"Fin de tour : +1 Puissance à vos autres cartes ici.","« Ecnassiup ! »","F:growHere:1"],
 ["R","Héros","Steel",4,3,"Continu : +1 Puissance par autre carte que vous avez ici.","Un marteau, une armure, une volonté d'acier.","C:perHere:1"],
 ["R","Héros","Hawkgirl",4,4,"Révélation : +4 Puissance si c'est votre seule carte ici.","Elle frappe d'en haut, et une seule fois suffit.","R:selfIf:alone:4"],
 ["R","Vilain","Deadshot",4,1,"Révélation : -4 Puissance à la carte adverse la plus forte ici.","Il ne rate jamais. Il le dit lui-même.","R:weakOne:4"],
 ["R","Vilain","Bane",4,7,"Révélation : -1 Puissance à vos autres cartes ici.","Il a brisé le Chevalier noir. Il ne laisse personne l'oublier.","R:buffHere:-1"],
 ["R","Vilain","Solomon Grundy",4,4,"S'il est détruit, il revient ici.","Né un lundi… et toujours de retour.","D:rev"],
 ["R","Vilain","Gorilla Grodd",3,3,"Révélation : piochez la carte la plus chère de votre deck.","Il lit dans vos pensées. Elles le déçoivent.","R:drawTop"],
 ["R","Héros","Raven",3,1,"Continu : +1 Puissance pour chaque carte détruite ou défaussée dans la partie.","Chaque perte la rend plus sombre, et plus forte.","C:perDead:1"],
 ["R","Héros","Atom",3,0,"Révélation : +2 Puissance à vos autres cartes ici.","Petit, mais au cœur des choses.","R:buffHere:2"],
 ["R","Vilain","Mister Mxyzptlk",4,2,"Révélation : détruisez toutes les autres cartes de Puissance 2 ou moins ici, les vôtres comprises.","Dites son nom à l'envers, si vous y arrivez.","R:killLowAll:2"],
 ["R","Vilain","Killer Croc",4,3,"Fin de tour : +2 Puissance si vous perdez ce lieu.","Plus il a mal, plus il mord.","F:growIf:losing:2"],
 ["E","Héros","Doctor Fate",6,5,"Révélation : double la Puissance de vos autres cartes ici.","Le casque choisit. L'homme obéit.","R:doubleHere"],
 ["E","Héros","Shazam",5,6,"Ne peut pas perdre de Puissance. Révélation : +1 Puissance à vos cartes dans les autres lieux.","Un mot, et l'enfant devient tonnerre.","C:nomod;R:buffElse:1"],
 ["E","Vilain","Black Adam",5,6,"Révélation : -2 Puissance à toutes les cartes adverses ici.","Il ne demande pas la paix. Il l'impose.","R:weakHere:2"],
 ["E","Héros","Swamp Thing",6,10,"Ne peut pas perdre de Puissance.","Le marais se souvient de tout.","C:nomod"],
 ["E","Vilain","Etrigan",5,3,"Révélation : -3 Puissance à toutes les autres cartes ici, les vôtres comprises.","Il parle en rimes et brûle en prose.","R:burnHere:3"],
 ["E","Vilain","Deathstroke",5,3,"Révélation : détruisez la carte adverse la plus forte ici.","Un œil, un contrat, aucune erreur.","R:killTop"],
 ["E","Vilain","Bizarro",4,2,"Révélation : prend la Puissance de la carte adverse la plus forte ici, si elle est plus élevée.","« Moi être toi, mais en mieux. Non. En pire. »","R:copy"],
 ["L","Héros","Supergirl",5,5,"Ne peut pas perdre de Puissance. Révélation : +2 Puissance à vos autres cartes ici.","Kara Zor-El n'est l'ombre de personne.","C:nomod;R:buffHere:2","sup"],
 ["L","Héros","John Stewart",5,4,"Révélation : ajoutez une Construction (3 Puissance) dans chacun des autres lieux.","Architecte avant d'être Lanterne, il construit solide.","R:tokElse:62","gl"],
 ["L","Héros","Miss Martian",4,3,"Révélation : prend la Puissance de la carte adverse la plus forte ici, si elle est plus élevée, et l'adversaire défausse une carte au hasard.","M'gann change de visage, jamais de camp.","R:copy;R:disc:1","mm"],
 ["L","Héros","Nightwing",3,2,"Révélation : +2 Puissance pour chaque carte adverse ici.","Le premier Robin a pris son envol.","R:selfPerEnemy:2","bat"]
];
const TOKENS_RAW = [
 ["C","Jeton","Renfort",1,2,"","Toujours là quand il faut.",""],
 ["C","Jeton","Construction",1,3,"","Pure volonté, couleur émeraude.",""],
 ["C","Jeton","Batarang",0,0,"Révélation : -2 Puissance à la carte adverse la plus forte ici.","Un gadget pour chaque problème.","R:weakOne:2"]
];
/* Textes des capacités, générés depuis l'effet (N = nombre, +N = nombre signé) */
const FXT = [
 ['R:draw:N','Révélation : piochez N carte(s).'],
 ['R:drawTop','Révélation : piochez la carte la plus chère de votre deck.'],
 ['R:disc:N',"Révélation : l'adversaire défausse N carte(s) au hasard."],
 ['R:discTop',"Révélation : l'adversaire défausse sa carte la plus chère."],
 ['R:energy:N','Révélation : +N énergie au prochain tour.'],
 ['R:weakOne:N','Révélation : -N Puissance à la carte adverse la plus forte ici.'],
 ['R:weakHere:N','Révélation : -N Puissance à toutes les cartes adverses ici.'],
 ['R:weakAll:N','Révélation : -N Puissance à toutes les cartes adverses.'],
 ['R:weakTopEach:N','Révélation : -N Puissance à la carte adverse la plus forte de chaque lieu.'],
 ['R:burnHere:N','Révélation : -N Puissance à toutes les autres cartes ici, les vôtres comprises.'],
 ['R:halveHere','Révélation : les cartes adverses ici perdent la moitié de leur Puissance.'],
 ['R:steal:N','Révélation : vole N Puissance à la carte adverse la plus forte ici.'],
 ['R:buffHere:N','Révélation : +N Puissance à vos autres cartes ici.'],
 ['R:buffAll:N','Révélation : +N Puissance à toutes vos autres cartes.'],
 ['R:buffElse:N','Révélation : +N Puissance à vos cartes dans les autres lieux.'],
 ['R:buffRand:N','Révélation : +N Puissance à une autre de vos cartes, au hasard.'],
 ['R:buffTop:N','Révélation : +N Puissance à votre autre carte la plus forte ici.'],
 ['R:buffLow:N','Révélation : +N Puissance à votre autre carte la plus faible ici.'],
 ['R:doubleHere','Révélation : double la Puissance de vos autres cartes ici.'],
 ['R:selfPerHere:N','Révélation : +N Puissance pour chaque autre carte que vous avez ici.'],
 ['R:selfPerEnemy:N','Révélation : +N Puissance pour chaque carte adverse ici.'],
 ['R:selfIf:mine:N','Révélation : +N Puissance si vous avez joué une autre carte ici ce tour.'],
 ['R:selfIf:opp:N',"Révélation : +N Puissance si l'adversaire a joué une carte ici ce tour."],
 ['R:selfIf:alone:N',"Révélation : +N Puissance si c'est votre seule carte ici."],
 ['R:copy','Révélation : prend la Puissance de la carte adverse la plus forte ici, si elle est plus élevée.'],
 ['R:tok:N','Révélation : ajoutez N Renfort(s) (2 Puissance) ici.'],
 ['R:tokElse:62','Révélation : ajoutez une Construction (3 Puissance) dans chacun des autres lieux.'],
 ['R:tokElse','Révélation : ajoutez un Renfort dans chacun des autres lieux.'],
 ['R:tokFill','Révélation : remplissez vos places libres ici de Renforts.'],
 ['R:sac:N','Révélation : détruisez votre autre carte la plus faible ici et gagnez N fois sa Puissance.'],
 ['R:sacAll','Révélation : détruisez vos autres cartes ici et gagnez leur Puissance.'],
 ['R:killWeak','Révélation : détruisez la carte adverse la plus faible ici.'],
 ['R:killTop','Révélation : détruisez la carte adverse la plus forte ici.'],
 ['R:killBig:N','Révélation : détruisez les cartes adverses de Puissance N ou plus ici.'],
 ['R:killLowAll:N','Révélation : détruisez toutes les autres cartes de Puissance N ou moins ici, les vôtres comprises.'],
 ['R:bounce',"Révélation : renvoyez la carte adverse la plus forte ici dans la main de son propriétaire."],
 ['R:bounceCheap',"Révélation : renvoyez la carte adverse la moins chère ici dans la main de son propriétaire."],
 ['R:bounceAll:N',"Révélation : renvoyez dans leur main les cartes adverses de coût N ou moins ici."],
 ['R:mirror',"Révélation : ajoutez à votre main une copie de la dernière carte jouée par l'adversaire."],
 ['C:aura:N','Continu : vos autres cartes ici ont +N Puissance.'],
 ['C:auraAll:N','Continu : vos autres cartes ont +N Puissance, dans tous les lieux.'],
 ['C:auraElse:N','Continu : vos cartes dans les autres lieux ont +N Puissance.'],
 ['C:curse:N','Continu : les cartes adverses ici ont -N Puissance.'],
 ['C:shield','Continu : vos cartes ici ne peuvent pas perdre de Puissance.'],
 ['C:nomod','Ne peut pas perdre de Puissance.'],
 ['C:lockOpp',"Continu : l'adversaire ne peut plus jouer de cartes ici."],
 ['C:lock','Continu : plus aucune carte ne peut être jouée ici.'],
 ['C:perHere:N','Continu : +N Puissance par autre carte que vous avez ici.'],
 ['C:perHand:N','Continu : +N Puissance par carte dans votre main.'],
 ['C:perDead:N','Continu : +N Puissance pour chaque carte détruite ou défaussée dans la partie.'],
 ['C:selfIf:alone:N',"Continu : +N Puissance si c'est votre seule carte ici."],
 ['C:selfIf:noOpp:N',"Continu : +N Puissance s'il n'y a aucune carte adverse ici."],
 ['C:selfIf:full:N','Continu : +N Puissance si vous avez 4 cartes ici.'],
 ['F:grow:N','Fin de tour : +N Puissance.'],
 ['F:growHere:N','Fin de tour : +N Puissance à vos autres cartes ici.'],
 ['F:growIf:losing:N','Fin de tour : +N Puissance si vous perdez ce lieu.'],
 ['F:weakOne:N','Fin de tour : -N Puissance à la carte adverse la plus forte ici.'],
 ['F:tokAny','Fin de tour : ajoutez un Renfort dans un lieu où vous avez de la place.'],
 ['D:rev',"S'il est détruit, il revient ici."]
];
function fxMatch(seg){
  const a = seg.split(':');
  for(const [pat,txt] of FXT){
    const p = pat.split(':'); if(p.length!==a.length) continue;
    let n = null, ok = true;
    for(let i=0;i<p.length;i++){ if(p[i]==='N'){ if(!/^-?\d+$/.test(a[i])){ ok = false; break; } n = +a[i]; } else if(p[i]!==a[i]){ ok = false; break; } }
    if(ok) return {pat, txt, n};
  }
  return null;
}
function fxText(fx){
  return (fx||'').split(';').filter(Boolean).map(seg=>{ const m = fxMatch(seg); if(!m) return ''; return m.n==null ? m.txt : m.txt.replace(/\+N/g, (m.n>=0?'+':'')+m.n).replace(/-N/g, m.n>=0 ? '-'+m.n : '+'+(-m.n)).replace(/\bN\b/g, String(m.n)); }).filter(Boolean).join(' ');
}
const mkCard = (r,i,tok) => { const fx = r[7]||''; return {id:i+1, rar:r[8]?'L':'C', type:r[1], name:r[2], cost:r[3], pow:r[4], rule: fx ? (fxText(fx) || r[5]) : '', flav:r[6], fx, cls:r[8]||'', token:!!tok}; };
const CARDS = RAW.map((r,i)=>mkCard(r,i));
const NCARDS = CARDS.length;
const ALLCARDS = CARDS.concat(TOKENS_RAW.map((r,i)=>mkCard(r,NCARDS+i,true)));
const CARD = id => ALLCARDS[id-1];
const TOKEN_ID = 61, CONSTRUCT_ID = 62, BATARANG_ID = 63;

/* Valeurs d'origine (l'Atelier repart d'ici) */
const BASE = CARDS.map(c=>({n:c.name, c:c.cost, p:c.pow, fx:c.fx, f:c.flav}));

/* Héros : compétence (une fois par tour, payée en énergie) et légendaire exclusive */
const HEROES = {
  sup:{n:"Superman", t:"L'Homme d'acier", pw:{n:"Vision thermique", cost:2, txt:"-3 Puissance à la carte adverse la plus forte du lieu choisi.", fx:"weakOne:3", target:true}, leg:57, hue:212, scene:'sky'},
  gl: {n:"Green Lantern", t:"Le Gardien émeraude", pw:{n:"Construction", cost:3, txt:"Ajoutez une Construction (3 Puissance) au lieu choisi.", fx:"tok:1:62", target:true}, leg:58, hue:140, scene:'rings'},
  mm: {n:"Martian Manhunter", t:"Le Dernier Martien", pw:{n:"Métamorphose", cost:2, txt:"Votre carte la plus faible du lieu choisi prend la Puissance de la carte adverse la plus forte de ce lieu.", fx:"mimic", target:true}, leg:59, hue:8, scene:'mars'},
  bat:{n:"Batman", t:"Le Chevalier noir", pw:{n:"Ceinture utilitaire", cost:1, txt:"Ajoutez un Batarang à votre main (coût 0 : -2 Puissance à la carte adverse la plus forte de son lieu).", fx:"gadget", target:false}, leg:60, hue:230, scene:'city'}
};
const HERO_KEYS = Object.keys(HEROES);
/* Compétences de héros possibles (modifiables dans l'Atelier) : [effet, texte, cible un lieu ?] */
const HPT = [
 ['weakOne:N','-N Puissance à la carte adverse la plus forte du lieu choisi.',true],
 ['weakHere:N','-N Puissance à toutes les cartes adverses du lieu choisi.',true],
 ['killWeak','Détruisez la carte adverse la plus faible du lieu choisi.',true],
 ['buffTop:N','+N Puissance à votre carte la plus forte du lieu choisi.',true],
 ['buffLow:N','+N Puissance à votre carte la plus faible du lieu choisi.',true],
 ['buffHere:N','+N Puissance à toutes vos cartes du lieu choisi.',true],
 ['tok:N','Ajoutez N Renfort(s) (2 Puissance) au lieu choisi.',true],
 ['tok:1:62','Ajoutez une Construction (3 Puissance) au lieu choisi.',true],
 ['mimic','Votre carte la plus faible du lieu choisi prend la Puissance de la carte adverse la plus forte de ce lieu.',true],
 ['gadget','Ajoutez un Batarang à votre main (coût 0 : -2 Puissance à la carte adverse la plus forte de son lieu).',false],
 ['draw:N','Piochez N carte(s).',false],
 ['energy:N','+N énergie au prochain tour.',false],
 ['disc:N',"L'adversaire défausse N carte(s) au hasard.",false]
];
function hpMatch(fx){
  const a = String(fx||'').split(':');
  for(const t of HPT){ const p = t[0].split(':'); if(p.length!==a.length) continue; let n = null, ok = true;
    for(let i=0;i<p.length;i++){ if(p[i]==='N'){ if(!/^\d+$/.test(a[i])){ ok=false; break; } n = +a[i]; } else if(p[i]!==a[i]){ ok=false; break; } }
    if(ok) return {pat:t[0], txt:t[1].replace(/\bN\b/g, n), target:t[2], n}; }
  return null;
}
const BASEH = {}; HERO_KEYS.forEach(k=>{ const H = HEROES[k]; BASEH[k] = {n:H.n, t:H.t, pn:H.pw.n, pc:H.pw.cost, pfx:H.pw.fx}; });

/* Lieux du duel : un nouveau se révèle à chacun des 3 premiers tours */
const LOCS = [
  {k:'plain',  n:"Métropolis",          t:"Aucun effet.", hue:205},
  {k:'forge',  n:"Forteresse de Solitude", t:"Les cartes jouées ici gagnent +2 Puissance.", hue:190},
  {k:'marsh',  n:"Marais de Houma",     t:"Les cartes ici ont -1 Puissance.", hue:110},
  {k:'sing',   n:"Asile d'Arkham",      t:"Après le tour 4, plus aucune carte ne peut être jouée ici.", hue:270},
  {k:'light',  n:"Phare de Blüdhaven",  t:"Une seule carte par joueur ici.", hue:220},
  {k:'lib',    n:"Daily Planet",        t:"Quand vous jouez une carte ici, piochez une carte.", hue:45},
  {k:'altar',  n:"Tour du Destin",      t:"Fin de tour : les cartes ici gagnent +1 Puissance.", hue:50},
  {k:'dawn',   n:"Thémyscira",          t:"Les effets Révélation des cartes jouées ici se déclenchent deux fois.", hue:30},
  {k:'peak',   n:"Watchtower",          t:"Les cartes de coût 1 ou 2 ici ont +2 Puissance.", hue:240},
  {k:'arena',  n:"Apokolips",           t:"Les cartes de coût 5 ou plus ici ont +3 Puissance.", hue:15},
  {k:'spring', n:"Hall de Justice",     t:"Quand ce lieu se révèle, chaque joueur pioche deux cartes.", hue:200},
  {k:'ruin',   n:"Zone Fantôme",        t:"Quand ce lieu se révèle, toutes les cartes ici sont détruites.", hue:285},
  {k:'garden', n:"Smallville",          t:"Quand ce lieu se révèle, chaque joueur reçoit un Renfort ici.", hue:80},
  {k:'market', n:"Gotham City",         t:"Au début de chaque tour, le joueur qui mène ici gagne +1 énergie.", hue:250}
];

const BOOSTER_COST = 100;
const START_LUNES = 500;
const DISMANTLE = 20, CRAFT = 120;
const DECK_MAX = 12, DECK_MIN = 12, COPY_MAX = 1;
const RANKS = ['Recrue','Acolyte','Justicier','Gardien','Champion','Héros','Légende','Icône'];
