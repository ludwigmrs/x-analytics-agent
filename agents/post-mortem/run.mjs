// Post-mortem d'un relevé X : les posts et réponses les moins vus comparés aux plus vus, et les écarts par trait.
// N'appelle aucun service : lit le JSON écrit par le skill /stats-x.
//
//   node agents/post-mortem/run.mjs analytics/x/AAAA-MM-JJ.json
//
// Écrit analytics/x/AAAA-MM-JJ-post-mortem.md à côté du JSON et l'affiche.
// Code de sortie : 0 = écrit, 2 = erreur (fichier absent, JSON illisible, aucune ligne lue).
import { readFileSync, writeFileSync } from 'node:fs';
import { lireReleve } from '../stats-x/lib/stats.mjs';
import { postMortem } from './lib/post-mortem.mjs';

const fichier = process.argv[2];
if (!fichier) {
  console.error('Usage : node agents/post-mortem/run.mjs analytics/x/AAAA-MM-JJ.json');
  process.exit(2);
}

try {
  if (!/\.json$/.test(fichier)) throw new Error(`le relevé doit finir par .json : ${fichier}`);
  const releve = lireReleve(JSON.parse(readFileSync(fichier, 'utf8')));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(releve.date)) throw new Error(`champ « releve » absent ou mal formé dans ${fichier}`);
  if (!releve.lignes.length) throw new Error(`aucune ligne lisible dans ${fichier}`);
  const md = postMortem(releve);
  const sortie = fichier.replace(/\.json$/, '-post-mortem.md');
  writeFileSync(sortie, `${md}\n`);
  console.log(md);
  console.log(`Écrit : ${sortie}`);
} catch (e) {
  console.error(`Erreur : ${e.message}`);
  process.exit(2);
}
