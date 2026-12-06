// Post-mortem d'un relevé X (/stats-x) : ce qui distingue les posts les moins vus des plus vus.
// Fonctions pures : aucun réseau, aucun fichier, aucun modèle.
// Les traits se lisent sur le début du texte que X affiche (environ 140 caractères) : rien sur la suite.

/** Lignes minimum de chaque côté pour qu'un écart devienne une piste. */
export const MIN_GROUPE = 5;
/** Écart minimum entre médianes (le plus vu / le moins vu) pour qu'un écart devienne une piste. */
export const RATIO_PISTE = 1.5;
/** Lignes stabilisées minimum dans un onglet pour en faire le post-mortem. */
export const MIN_ONGLET = 6;

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const AVIS = /^(my take|my view|i think|i'd|honestly|hot take|mon avis|à mon avis|je pense|pour moi|perso)\b/i;

const NOMS_TRAITS = {
  langue: 'Langue',
  type: 'Type',
  question: 'Question dans le texte',
  chiffre: 'Chiffre dans la 1re phrase',
  avis: 'Ouvre sur un avis (« My take », « Je pense »…)',
  accroche: '1re phrase (courte : 80 caractères ou moins)',
  jour: 'Jour de publication',
};

function premierePhrase(texte) {
  const t = texte.replace(/\s+/g, ' ').trim();
  const m = /^.*?[.!?](\s|$)/.exec(t);
  return m ? m[0].trim() : t;
}

/** Traits observables d'une ligne. Valeurs en texte, pour les regrouper. */
export function traits(l) {
  const debut = l.texte.replace(/\s+/g, ' ').trim();
  return {
    langue: l.langue,
    type: l.type,
    question: debut.includes('?') ? 'oui' : 'non',
    chiffre: /\d/.test(premierePhrase(debut)) ? 'oui' : 'non',
    avis: AVIS.test(debut) ? 'oui' : 'non',
    accroche: premierePhrase(debut).length <= 80 ? 'courte' : 'longue',
    jour: JOURS[new Date(`${l.date}T12:00:00Z`).getUTCDay()],
  };
}

const veille = (date) => new Date(Date.parse(`${date}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);

/** Lignes dont les chiffres ne bougent plus (avant la veille du relevé), sans les réponses « Source: ». */
export function stabilisees(lignes, dateReleve) {
  const limite = veille(dateReleve);
  return lignes.filter((l) => l.date < limite && l.type !== 'source');
}

function mediane(valeurs) {
  if (!valeurs.length) return 0;
  const v = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2);
}

/**
 * Pour chaque trait : médiane des impressions par valeur, triée de la plus vue à la moins vue.
 * piste = les deux groupes extrêmes ont MIN_GROUPE lignes ou plus et un écart d'au moins RATIO_PISTE.
 */
export function ecarts(lignes) {
  return Object.keys(NOMS_TRAITS).map((trait) => {
    const groupes = new Map();
    for (const l of lignes) {
      const v = traits(l)[trait];
      groupes.set(v, [...(groupes.get(v) ?? []), l.impressions]);
    }
    const rangs = [...groupes.entries()]
      .map(([valeur, imp]) => ({ valeur, n: imp.length, med: mediane(imp) }))
      .sort((a, b) => b.med - a.med || b.n - a.n);
    const solides = rangs.filter((r) => r.n >= MIN_GROUPE);
    const haut = solides[0];
    const bas = solides.at(-1);
    const ratio = haut && bas && haut !== bas ? haut.med / Math.max(bas.med, 1) : 1;
    return { trait, nom: NOMS_TRAITS[trait], groupes: rangs, haut, bas, ratio, piste: solides.length >= 2 && ratio >= RATIO_PISTE };
  });
}

const virgule = (n, d) => (d === undefined ? String(n) : n.toFixed(d)).replace('.', ',');

const extrait = (texte) => {
  const t = texte.replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
  return t.length > 80 ? `${t.slice(0, 80)}…` : t;
};

function resumeTraits(l) {
  const t = traits(l);
  return [
    t.langue,
    t.type,
    t.jour,
    t.question === 'oui' ? 'question' : null,
    t.chiffre === 'oui' ? 'chiffre' : null,
    t.avis === 'oui' ? 'avis' : null,
    `accroche ${t.accroche}`,
  ].filter(Boolean).join(', ');
}

function section(titre, lignes) {
  if (lignes.length < MIN_ONGLET) {
    return [`## ${titre}`, '', `Pas assez de lignes stabilisées (${lignes.length}, il en faut ${MIN_ONGLET}) : post-mortem au prochain relevé.`, ''];
  }
  const tri = [...lignes].sort((a, b) => b.impressions - a.impressions);
  const n = Math.min(3, Math.floor(tri.length / 2));
  const tableau = (ls) => [
    '| Date | Impressions | Traits | Texte |',
    '|---|---|---|---|',
    ...ls.map((l) => `| ${l.date} | ${l.impressions} | ${resumeTraits(l)} | ${extrait(l.texte)} |`),
  ];
  const ec = ecarts(lignes);
  const pistes = ec.filter((e) => e.piste).sort((a, b) => b.ratio - a.ratio);

  return [
    `## ${titre}`,
    '',
    `${lignes.length} lignes stabilisées, médiane ${mediane(lignes.map((l) => l.impressions))} impressions.`,
    '',
    `### Les ${n} moins vus`,
    '',
    ...tableau(tri.slice(-n).reverse()),
    '',
    `### Les ${n} plus vus`,
    '',
    ...tableau(tri.slice(0, n)),
    '',
    '### Écarts par trait',
    '',
    `Médiane des impressions par valeur (nombre de lignes entre parenthèses). Piste = au moins ${MIN_GROUPE} lignes de chaque côté et un écart d'au moins ×${virgule(RATIO_PISTE)}.`,
    '',
    '| Trait | Valeurs | Piste |',
    '|---|---|---|',
    ...ec.map((e) => `| ${e.nom} | ${e.groupes.map((g) => `${g.valeur} ${g.med} (${g.n})`).join(' · ')} | ${e.piste ? `oui, ×${virgule(e.ratio, 1)}` : 'non'} |`),
    '',
    '### Pistes à tester',
    '',
    ...(pistes.length
      ? pistes.slice(0, 3).map((e) => `- ${e.nom} : « ${e.haut.valeur} » (médiane ${e.haut.med}, ${e.haut.n} lignes) contre « ${e.bas.valeur} » (médiane ${e.bas.med}, ${e.bas.n} lignes). À tester sur les prochains posts avant d'en faire une règle.`)
      : ['Aucun écart assez net avec assez de lignes. Rien à changer pour l\'instant.']),
    '',
  ];
}

/** Post-mortem Markdown d'un relevé lu par lireReleve (agents/stats-x). */
export function postMortem({ date, lignes, illisibles = 0 }) {
  const stables = stabilisees(lignes, date);
  return [
    `# Post-mortem X du ${date}`,
    '',
    `Lignes prises : celles d'avant le ${veille(date)} (leurs chiffres ne bougent plus), sans les réponses « Source: ».`,
    'Traits lus sur le début du texte affiché par X. Chaque écart est une hypothèse : un post viral ou un compte qui répond change tout.',
    'Une piste ne devient une règle de VOICE.md qu\'avec l\'accord de l\'Auteur.',
    ...(illisibles ? [`${illisibles} ligne(s) illisible(s) écartée(s) : la page de X a peut-être changé.`] : []),
    '',
    ...section('Posts', stables.filter((l) => l.onglet === 'posts')),
    ...section('Réponses', stables.filter((l) => l.onglet === 'reponses')),
  ].join('\n');
}
