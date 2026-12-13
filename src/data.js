/* ============================================================
   JUSTICE ARENA : données (modifiez ou ajoutez ici, ou passez par l'Atelier)
   Carte : [type, nom, coût, dégâts, vie, citation]
   ============================================================ */
const RAW = [
 ["Héros","Krypto",1,2,1,"Le meilleur ami de l'homme, à la vitesse d'une comète."],
 ["Héros","Alfred Pennyworth",1,1,3,"Le thé est servi, et les plaies sont recousues."],
 ["Héros","Commissaire Gordon",2,2,3,"Il n'a pas de pouvoirs. Il a un projecteur et du cran."],
 ["Héros","Harvey Bullock",2,3,2,"Mal rasé, mal luné, toujours là."],
 ["Héros","Booster Gold",3,3,4,"Venu du futur pour devenir célèbre. Il y travaille."],
 ["Héros","Blue Beetle",3,2,6,"Le scarabée sur son dos a des opinions."],
 ["Vilain","Killer Croc",4,5,5,"Plus il a mal, plus il mord."],
 ["Vilain","Black Adam",5,6,6,"Il ne demande pas la paix. Il l'impose."],
 ["Vilain","Deathstroke",5,8,3,"Un œil, un contrat, aucune erreur."],
 ["Héros","Swamp Thing",6,4,12,"Le marais se souvient de tout."],
 ["Héros","Jimmy Olsen",1,1,2,"Le photographe le plus chanceux de Metropolis."],
 ["Héros","Oracle",2,1,5,"Elle voit tout depuis sa tour de contrôle."],
 ["Héros","Huntress",2,4,1,"Une arbalète, une vengeance, aucune hésitation."],
 ["Héros","Mister Terrific",3,4,3,"Le troisième homme le plus intelligent du monde, et il le sait."],
 ["Héros","Vixen",3,3,5,"Le totem lui prête la force de tout le règne animal."],
 ["Vilain","Captain Cold",4,6,4,"Garde la tête froide. Toujours."],
 ["Vilain","Bane",4,4,7,"Il a brisé la chauve-souris. Il recommencera."],
 ["Vilain","Lobo",5,7,5,"Le dernier Czarnien. Et il en est fier."],
 ["Vilain","Solomon Grundy",6,3,14,"Né un lundi. Toujours debout le dimanche."],
 ["Vilain","Doomsday",6,9,7,"Il ne s'arrête jamais. Jamais."]
];
const TOKENS_RAW = [
 ["Jeton","Renfort",1,1,2,"Toujours là quand il faut."],
 ["Jeton","Construction",1,2,2,"Pure volonté, couleur émeraude."],
 ["Jeton","Batarang",0,2,1,"Un gadget pour chaque problème."],
 ["Jeton","Mur émeraude",0,0,6,"Rien ne passe."],
 ["Jeton","Masse émeraude",0,4,2,"La volonté, en plus lourd."]
];
const mkCard = (r,i,tok) => ({id:i+1, type:r[0], name:r[1], cost:r[2], atk:r[3], hp:r[4], flav:r[5], token:!!tok, rar:'C', rule:''});
const CARDS = RAW.map((r,i)=>mkCard(r,i));
const NCARDS = CARDS.length;
const ALLCARDS = CARDS.concat(TOKENS_RAW.map((r,i)=>mkCard(r,NCARDS+i,true)));
const CARD = id => ALLCARDS[id-1];
const TOKEN_ID = NCARDS+1, CONSTRUCT_ID = NCARDS+2, BATARANG_ID = NCARDS+3, WALL_ID = NCARDS+4, MACE_ID = NCARDS+5;
const BASE = CARDS.map(c=>({n:c.name, c:c.cost, a:c.atk, h:c.hp, f:c.flav}));

/* Ultimes de héros possibles (gratuites, une fois par partie) : [effet, texte, cible un lieu ?] */
const HPT = [
 ['sun:N','Votre héros régénère N PV.',false],
 ['glchoice','Au choix : Mur (0 dégât, 6 vie) ou Masse (4 dégâts, 2 vie) dans le lieu choisi, ou Bouclier (+2 vie à toutes vos cartes).',true],
 ['batarang:N','Inflige N dégâts à la carte adverse la plus dangereuse de chaque lieu.',false],
 ['copyrnd:N','Copie une carte adverse au hasard du lieu choisi et la place de votre côté, avec N vie en moins.',true],
 ['dmgOne:N','Inflige N dégâts à la carte adverse la plus dangereuse du lieu choisi (au héros adverse si le lieu est vide).',true],
 ['dmgAll:N','Inflige N dégâts à toutes les cartes adverses du lieu choisi (au héros adverse si le lieu est vide).',true],
 ['heal:N','Rend N vie à vos cartes du lieu choisi.',true],
 ['buffAtk:N','+N dégâts à vos cartes du lieu choisi.',true],
 ['buffHp:N','+N vie maximum à vos cartes du lieu choisi.',true],
 ['tok:N','Ajoutez N Renfort(s) (1 dégât, 2 vie) au lieu choisi.',true],
 ['con','Ajoutez une Construction (2 dégâts, 2 vie) au lieu choisi.',true],
 ['mimic','Votre carte la plus faible du lieu choisi prend les dégâts et la vie de la carte adverse la plus forte.',true],
 ['gadget','Ajoutez un Batarang à votre main (0 énergie, 2 dégâts, 1 vie).',false],
 ['draw:N','Piochez N carte(s).',false],
 ['energy:N','+N énergie au prochain tour.',false]
];
function hpMatch(fx){
  const a = String(fx||'').split(':');
  for(const t of HPT){ const p = t[0].split(':'); if(p.length!==a.length) continue; let n = null, ok = true;
    for(let i=0;i<p.length;i++){ if(p[i]==='N'){ if(!/^\d+$/.test(a[i])){ ok=false; break; } n = +a[i]; } else if(p[i]!==a[i]){ ok=false; break; } }
    if(ok) return {pat:t[0], txt:t[1].replace(/\bN\b/g, n), target:t[2], n}; }
  return null;
}
const HEROES = {
  sup:{n:"Superman", t:"L'Homme d'acier", pw:{n:"Sunlight", cost:0, fx:"sun:4"}, hue:212, scene:'sky'},
  gl: {n:"Green Lantern", t:"Le Gardien émeraude", pw:{n:"Constructions", cost:0, fx:"glchoice"}, hue:140, scene:'rings'},
  mm: {n:"Martian Manhunter", t:"Le Dernier Martien", pw:{n:"Métamorphose", cost:0, fx:"copyrnd:2"}, hue:8, scene:'mars'},
  bat:{n:"Batman", t:"Le Chevalier noir", pw:{n:"Batarang", cost:0, fx:"batarang:2"}, hue:230, scene:'city'}
};
const HERO_KEYS = Object.keys(HEROES);
HERO_KEYS.forEach(k=>{ const P = HEROES[k].pw, m = hpMatch(P.fx); P.txt = m.txt; P.target = m.target; });
const BASEH = {}; HERO_KEYS.forEach(k=>{ const H = HEROES[k]; BASEH[k] = {n:H.n, t:H.t, pn:H.pw.n, pc:H.pw.cost, pfx:H.pw.fx}; });

/* Lieux : un nouveau se révèle à chacun des 3 premiers tours */
const LOCS = [
  {k:'plain',  n:"Métropolis",          t:"Aucun effet.", hue:205},
  {k:'forge',  n:"Forteresse de Solitude", t:"Les cartes jouées ici gagnent +2 dégâts.", hue:190},
  {k:'marsh',  n:"Marais de Houma",     t:"Les cartes ici ont -1 dégât.", hue:110},
  {k:'sing',   n:"Asile d'Arkham",      t:"Après le tour 4, plus aucune carte ne peut être jouée ici.", hue:270},
  {k:'light',  n:"Phare de Blüdhaven",  t:"Une seule carte par joueur ici.", hue:220},
  {k:'lib',    n:"Daily Planet",        t:"Quand vous jouez une carte ici, piochez une carte.", hue:45},
  {k:'altar',  n:"Tour du Destin",      t:"Fin de tour : les cartes ici gagnent +1 vie.", hue:50},
  {k:'them',   n:"Thémyscira",          t:"Les cartes jouées ici gagnent +2 vie.", hue:30},
  {k:'peak',   n:"Watchtower",          t:"Les cartes de coût 1 ou 2 ici ont +2 dégâts.", hue:240},
  {k:'arena',  n:"Apokolips",           t:"Les cartes de coût 5 ou plus jouées ici gagnent +3 vie.", hue:15},
  {k:'spring', n:"Hall de Justice",     t:"Quand ce lieu apparaît, chaque joueur pioche deux cartes.", hue:200},
  {k:'ruin',   n:"Zone Fantôme",        t:"Quand ce lieu apparaît, toutes les cartes ici sont détruites.", hue:285},
  {k:'garden', n:"Smallville",          t:"Quand ce lieu apparaît, chaque joueur reçoit un Renfort ici.", hue:80},
  {k:'market', n:"Gotham City",         t:"Au début de chaque tour, le joueur qui mène ici gagne +1 énergie.", hue:250}
];

/* Économie et decks */
const BOOSTER_COST = 100, START_LUNES = 500, DISMANTLE = 20, CRAFT = 120;
const DECK_MAX = 12, COPY_MAX = 1;
/* Règles du duel : PV des héros, valeur des lieux, charge de l'Ultime */
const HERO_HP = 16, ULT_CHARGE = 5;
/* Escalade : tous les lieux valent 1 dégât aux tours 1-2, 2 aux tours 3-4, 3 aux tours 5-6 */
const locValue = turn => Math.max(1, Math.ceil(turn/2));
const RANKS = ['Recrue','Acolyte','Justicier','Gardien','Champion','Héros','Légende','Icône'];
