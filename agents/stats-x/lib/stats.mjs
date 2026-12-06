// Lecture et résumé d'un relevé de la page Statistiques de X (voir .claude/skills/stats-x/).
// Fonctions pures : aucun réseau, aucun fichier.

const MOIS = {
  'janv.': 1, 'févr.': 2, mars: 3, 'avr.': 4, mai: 5, juin: 6,
  'juil.': 7, août: 8, 'sept.': 9, 'oct.': 10, 'nov.': 11, 'déc.': 12,
};

/** Seuil d'impressions sous lequel le taux d'engagement n'est pas classé (trop peu de vues pour dire quoi que ce soit). */
export const SEUIL_ENGAGEMENT = 20;

/** « 4,1 k » → 4100, « 1,2 M » → 1200000, « 12 345 » → 12345. */
export function nombre(texte) {
  const t = String(texte).replace(/[\s  ]/g, '').replace(',', '.');
  const m = /^(\d+(?:\.\d+)?)([kKM]?)$/.exec(t);
  if (!m) return NaN;
  const facteur = m[2] === 'M' ? 1e6 : m[2] ? 1e3 : 1;
  return Math.round(Number(m[1]) * facteur);
}

/**
 * Une ligne brute (innerText d'un <li>) : « Auteur / · / 4 déc. 2026 / texte… / impressions / j'aime / réponses / reposts ».
 * Renvoie null si la ligne ne suit pas ce modèle.
 */
export function lireLigne(brut) {
  const lignes = String(brut).split('\n');
  const iDate = lignes.findIndex((l) => /^\d{1,2} \S+ \d{4}$/.test(l.trim()));
  if (iDate < 0 || lignes.length < iDate + 6) return null;
  const [jour, moisTexte, annee] = lignes[iDate].trim().split(' ');
  const mois = MOIS[moisTexte];
  const chiffres = lignes.slice(-4).map(nombre);
  if (!mois || chiffres.some(Number.isNaN)) return null;
  const date = `${annee}-${String(mois).padStart(2, '0')}-${jour.padStart(2, '0')}`;
  const texte = lignes.slice(iDate + 1, -4).join('\n').trim();
  const [impressions, jaime, reponses, reposts] = chiffres;
  return { date, texte, impressions, jaime, reponses, reposts };
}

const MOTS_FR = /\b(le|la|les|des|du|une|est|que|qui|pour|avec|sur|dans|pas|ce|cette|tu|je|il|elle|on|nous|vous|et|ou|au|aux|mais|plus|comment)\b/gi;
const MOTS_EN = /\b(the|and|is|are|of|to|with|for|it|on|not|this|that|you|your|what|how|from|by|in|an?)\b/gi;

/** 'FR' ou 'EN', d'après les accents et les mots courants. À égalité : 'EN'. */
export function langue(texte) {
  const t = String(texte).replace(/https?:\/\/\S+/g, '');
  const fr = (t.match(MOTS_FR)?.length ?? 0) + (t.match(/[éèêàùçôîœ]/gi)?.length ?? 0);
  const en = t.match(MOTS_EN)?.length ?? 0;
  return fr > en ? 'FR' : 'EN';
}

/** 'avent' | 'post' (onglet Posts) ; 'source' | 'reponse' (onglet Réponses). */
export function typeDe(texte, onglet) {
  if (onglet === 'reponses') return /^source\s*:/i.test(texte.trim()) ? 'source' : 'reponse';
  return /advent calendar|calendrier de l.avent/i.test(texte) ? 'avent' : 'post';
}

/** Relevé brut (JSON écrit par le skill) → { date, lignes, illisibles }. */
export function lireReleve(json) {
  const lignes = [];
  let illisibles = 0;
  for (const onglet of ['posts', 'reponses']) {
    for (const { brut } of json[onglet]?.lignes ?? []) {
      const l = lireLigne(brut);
      if (!l) { illisibles++; continue; }
      lignes.push({ ...l, onglet, type: typeDe(l.texte, onglet), langue: langue(l.texte) });
    }
  }
  return { date: String(json.releve).slice(0, 10), lignes, illisibles };
}

function mediane(valeurs) {
  if (!valeurs.length) return 0;
  const v = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2);
}

const cle = (l) => `${l.onglet}|${l.date}|${l.texte.slice(0, 80)}`;
const engagement = (l) => (l.jaime + l.reponses + l.reposts) / l.impressions;
const extrait = (texte) => {
  const t = texte.replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
  return t.length > 90 ? `${t.slice(0, 90)}…` : t;
};
const veille = (date) => new Date(Date.parse(`${date}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);

function tableauGroupes(titre, lignes, champ) {
  const groupes = new Map();
  for (const l of lignes) groupes.set(l[champ], [...(groupes.get(l[champ]) ?? []), l]);
  const rangs = [...groupes.entries()]
    .map(([nom, ls]) => ({ nom, n: ls.length, med: mediane(ls.map((l) => l.impressions)), total: ls.reduce((s, l) => s + l.impressions, 0) }))
    .sort((a, b) => b.med - a.med);
  return [
    `| ${titre} | Lignes | Médiane des impressions | Total |`,
    '|---|---|---|---|',
    ...rangs.map((r) => `| ${r.nom} | ${r.n} | ${r.med} | ${r.total} |`),
  ];
}

/** Résumé Markdown d'un relevé, comparé au précédent (ou null). */
export function resumer(actuel, precedent) {
  const { date, lignes, illisibles } = actuel;
  const recent = veille(date);
  const enMouvement = (l) => l.date >= recent;
  const ligneTop = (l, valeur) =>
    `| ${l.date}${enMouvement(l) ? ' (en mouvement)' : ''} | ${l.onglet === 'posts' ? 'post' : 'réponse'} ${l.langue} | ${valeur} | ${extrait(l.texte)} |`;

  const plusVus = [...lignes].sort((a, b) => b.impressions - a.impressions).slice(0, 5);
  const meilleurs = lignes.filter((l) => l.impressions >= SEUIL_ENGAGEMENT)
    .sort((a, b) => engagement(b) - engagement(a)).slice(0, 5);

  const out = [
    `# Relevé X du ${date}`,
    '',
    `${lignes.length} lignes lues (${lignes.filter((l) => l.onglet === 'posts').length} posts, ${lignes.filter((l) => l.onglet === 'reponses').length} réponses), période des 4 dernières semaines.` +
      (illisibles ? ` ${illisibles} ligne(s) illisible(s) écartée(s).` : ''),
    `Les lignes datées du ${recent} ou après sont marquées « en mouvement » : leurs chiffres bougent encore.`,
    'Chiffres recopiés de la page Statistiques de X. Toute lecture de ces chiffres est une hypothèse, à juger sur le nombre de lignes derrière.',
    '',
    '## Les plus vus',
    '',
    '| Date | Type | Impressions | Texte |',
    '|---|---|---|---|',
    ...plusVus.map((l) => ligneTop(l, l.impressions)),
    '',
    '## Meilleur engagement',
    '',
    `(j'aime + réponses + reposts) / impressions, lignes à ${SEUIL_ENGAGEMENT} impressions ou plus.`,
    '',
    '| Date | Type | Engagement | Texte |',
    '|---|---|---|---|',
    ...meilleurs.map((l) => ligneTop(l, `${(engagement(l) * 100).toFixed(1)} % (${l.impressions} impr.)`)),
    '',
    '## Par langue',
    '',
    ...tableauGroupes('Langue', lignes, 'langue'),
    '',
    '## Par type',
    '',
    ...tableauGroupes('Type', lignes, 'type'),
    '',
    '## Depuis le relevé précédent',
    '',
  ];

  if (!precedent) {
    out.push('Aucun relevé précédent : l\'écart sera calculé au prochain relevé.');
  } else {
    const avant = new Map(precedent.lignes.map((l) => [cle(l), l.impressions]));
    const gains = lignes.map((l) => ({ l, gain: l.impressions - (avant.get(cle(l)) ?? 0), nouveau: !avant.has(cle(l)) }))
      .filter((g) => g.gain > 0).sort((a, b) => b.gain - a.gain);
    const total = gains.reduce((s, g) => s + g.gain, 0);
    out.push(
      `Relevé précédent : ${precedent.date}. Impressions gagnées depuis : +${total}.`,
      '',
      '| Date | Type | Gain | Texte |',
      '|---|---|---|---|',
      ...gains.slice(0, 5).map((g) => ligneTop(g.l, `+${g.gain}${g.nouveau ? ' (nouveau)' : ''}`)),
    );
  }
  return `${out.join('\n')}\n`;
}
