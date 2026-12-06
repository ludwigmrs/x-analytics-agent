import { test } from 'node:test';
import assert from 'node:assert/strict';
import { traits, stabilisees, ecarts, postMortem } from '../lib/post-mortem.mjs';

const ligne = (o) => ({
  date: '2026-11-25', texte: 'Texte', impressions: 10, jaime: 0, reponses: 0, reposts: 0,
  onglet: 'posts', type: 'post', langue: 'EN', ...o,
});

test('traits : question, chiffre, avis, accroche courte, jour', () => {
  const t = traits(ligne({ texte: 'My take: 3 agents is enough. Why more?', date: '2026-11-30' }));
  assert.equal(t.question, 'oui');
  assert.equal(t.chiffre, 'oui');
  assert.equal(t.avis, 'oui');
  assert.equal(t.accroche, 'courte');
  assert.equal(t.jour, 'lundi');
  const u = traits(ligne({ texte: 'Anthropic sorted hundreds of internal skills into categories, and the list says a lot about how they work' }));
  assert.equal(u.question, 'non');
  assert.equal(u.chiffre, 'non');
  assert.equal(u.avis, 'non');
  assert.equal(u.accroche, 'longue');
});

test('stabilisees écarte les lignes en mouvement et les réponses « Source: »', () => {
  const lignes = [
    ligne({ date: '2026-12-04' }),
    ligne({ date: '2026-12-03' }),
    ligne({ date: '2026-12-02' }),
    ligne({ date: '2026-12-01', type: 'source', onglet: 'reponses' }),
  ];
  assert.equal(stabilisees(lignes, '2026-12-04').length, 1);
});

test('ecarts : piste seulement avec assez de lignes de chaque côté et un écart net', () => {
  const lignes = [
    ...Array.from({ length: 5 }, () => ligne({ texte: 'Why does it fail?', impressions: 40 })),
    ...Array.from({ length: 5 }, () => ligne({ texte: 'It fails.', impressions: 10 })),
  ];
  const q = ecarts(lignes).find((e) => e.trait === 'question');
  assert.equal(q.piste, true);
  assert.equal(q.groupes[0].valeur, 'oui');
  assert.equal(q.groupes[0].med, 40);

  const peu = ecarts(lignes.slice(3, 8)).find((e) => e.trait === 'question');
  assert.equal(peu.piste, false);
});

test('postMortem : flops et tops par onglet, avec avertissement sur le peu de lignes', () => {
  const lignes = Array.from({ length: 8 }, (_, i) => ligne({ texte: `Post ${i}`, impressions: i * 10 }));
  const md = postMortem({ date: '2026-12-04', lignes, illisibles: 0 });
  assert.match(md, /# Post-mortem X du 2026-12-04/);
  assert.match(md, /## Posts/);
  assert.match(md, /Post 0/);
  assert.match(md, /Post 7/);
  assert.match(md, /hypothèse/i);
});

test('postMortem : onglet sans assez de lignes stabilisées', () => {
  const md = postMortem({ date: '2026-12-04', lignes: [ligne({})], illisibles: 2 });
  assert.match(md, /pas assez de lignes/i);
  assert.match(md, /2 ligne\(s\) illisible/);
});
