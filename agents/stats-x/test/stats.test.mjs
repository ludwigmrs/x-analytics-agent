import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nombre, lireLigne, langue, typeDe, lireReleve, resumer } from '../lib/stats.mjs';

test('nombre lit les formats affichés par X', () => {
  assert.equal(nombre('0'), 0);
  assert.equal(nombre('23'), 23);
  assert.equal(nombre('4,1 k'), 4100);
  assert.equal(nombre('4,1 k'), 4100);
  assert.equal(nombre('1,2 M'), 1200000);
  assert.equal(nombre('12 345'), 12345);
  assert.equal(nombre('12 k'), 12000);
});

test('lireLigne découpe auteur, date, texte et les 4 chiffres', () => {
  const brut = "Moi\n·\n4 déc. 2026\nAI Advent Calendar, day 4: parameters.\n\nTraining sets them.\n2\n0\n1\n0";
  assert.deepEqual(lireLigne(brut), {
    date: '2026-12-04',
    texte: 'AI Advent Calendar, day 4: parameters.\n\nTraining sets them.',
    impressions: 2, jaime: 0, reponses: 1, reposts: 0,
  });
});

test('lireLigne connaît les mois abrégés et refuse une ligne illisible', () => {
  assert.equal(lireLigne('Moi\n·\n25 nov. 2026\nTexte\n7\n0\n0\n0').date, '2026-11-25');
  assert.equal(lireLigne('Moi\n·\n3 août 2026\nTexte\n7\n0\n0\n0').date, '2026-08-03');
  assert.equal(lireLigne('Moi\n·\n1 févr. 2027\nTexte\n4,1 k\n32\n6\n2').impressions, 4100);
  assert.equal(lireLigne('Moi\n·\n4 déc. 2026\nTexte sans chiffres'), null);
});

test('langue : français ou anglais d’après le texte', () => {
  assert.equal(langue("Est-ce que tu utilises un agent pour relire ton code ?"), 'FR');
  assert.equal(langue('Le modèle répond mieux quand la consigne est courte'), 'FR');
  assert.equal(langue("AI Advent Calendar, day 4: parameters. Training sets them, not a human."), 'EN');
  assert.equal(langue('Source: https://example.com/article'), 'EN');
});

test('typeDe : avent, post, source, reponse', () => {
  assert.equal(typeDe('AI Advent Calendar, day 4: parameters.', 'posts'), 'avent');
  assert.equal(typeDe("Calendrier de l'Avent IA, jour 3", 'posts'), 'avent');
  assert.equal(typeDe('Qwen 4 est sorti', 'posts'), 'post');
  assert.equal(typeDe('Source: https://x.com', 'reponses'), 'source');
  assert.equal(typeDe('Combien de tokens par seconde ?', 'reponses'), 'reponse');
});

const releve = (date, posts, reponses) => ({
  releve: `${date}T08:00`,
  posts: { lignes: posts.map((brut, index) => ({ index, brut })) },
  reponses: { lignes: reponses.map((brut, index) => ({ index, brut })) },
});

test('lireReleve donne une liste unique avec onglet, langue et type, et compte les lignes illisibles', () => {
  const r = lireReleve(releve('2026-12-05',
    ['Moi\n·\n4 déc. 2026\nAI Advent Calendar, day 4\n20\n1\n0\n0', 'illisible'],
    ['Moi\n·\n3 déc. 2026\nSource: https://a.b\n3\n0\n0\n0']));
  assert.equal(r.date, '2026-12-05');
  assert.equal(r.illisibles, 1);
  assert.deepEqual(r.lignes.map((l) => [l.onglet, l.type, l.langue, l.impressions]), [
    ['posts', 'avent', 'EN', 20],
    ['reponses', 'source', 'EN', 3],
  ]);
});

test('resumer : meilleurs posts, médianes par langue et type, écart, posts récents', () => {
  const actuel = lireReleve(releve('2026-12-05',
    [
      'Moi\n·\n5 déc. 2026\nFresh post today, still moving\n10\n0\n0\n0',
      'Moi\n·\n2 déc. 2026\nAI Advent Calendar, day 2\n100\n5\n1\n0',
      'Moi\n·\n1 déc. 2026\nAI Advent Calendar, day 1\n40\n0\n0\n0',
    ],
    [
      "Moi\n·\n2 déc. 2026\nEst-ce que tu révisais à l'écrit ?\n300\n3\n2\n1",
      'Moi\n·\n2 déc. 2026\nSource: https://a.b\n2\n0\n0\n0',
    ]));
  const precedent = lireReleve(releve('2026-12-04',
    ['Moi\n·\n2 déc. 2026\nAI Advent Calendar, day 2\n60\n2\n0\n0'], []));
  const md = resumer(actuel, precedent);
  assert.match(md, /^# Relevé X du 2026-12-05/);
  assert.match(md, /5 lignes lues/);
  // Les plus vus, dans l'ordre
  const top = md.slice(md.indexOf('## Les plus vus'), md.indexOf('## Meilleur engagement'));
  assert.ok(top.indexOf('300') < top.indexOf('100'));
  // Médianes : FR (1 ligne, 300), Avent (2 lignes, médiane 70)
  assert.match(md, /\| FR \| 1 \| 300 \|/);
  assert.match(md, /\| avent \| 2 \| 70 \|/);
  // Écart avec le relevé précédent : +40 sur le jour 2
  assert.match(md, /\+40/);
  assert.match(md, /2026-12-04/);
  // Les posts du jour et de la veille sont marqués « en mouvement »
  assert.match(md, /en mouvement/);
  // Une conclusion est une hypothèse, jamais un fait
  assert.match(md, /hypothèse/i);
});

test('resumer sans relevé précédent le dit', () => {
  const actuel = lireReleve(releve('2026-12-05', ['Moi\n·\n1 déc. 2026\nHello world\n5\n0\n0\n0'], []));
  assert.match(resumer(actuel, null), /Aucun relevé précédent/);
});
