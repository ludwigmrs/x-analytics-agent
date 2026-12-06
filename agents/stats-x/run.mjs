// Résumé d'un relevé de la page Statistiques de X, écrit par le skill /stats-x.
// N'appelle aucun service : lit le JSON du relevé et le relevé précédent du même dossier.
//
//   node agents/stats-x/run.mjs analytics/x/AAAA-MM-JJ.json
//
// Écrit analytics/x/AAAA-MM-JJ.md à côté du JSON et l'affiche.
// Code de sortie : 0 = résumé écrit, 2 = erreur (fichier absent, JSON illisible, aucune ligne lue).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, basename, join } from 'node:path';
import { lireReleve, resumer } from './lib/stats.mjs';

const fichier = process.argv[2];
if (!fichier) {
  console.error('Usage : node agents/stats-x/run.mjs analytics/x/AAAA-MM-JJ.json');
  process.exit(2);
}

try {
  const actuel = lireReleve(JSON.parse(readFileSync(fichier, 'utf8')));
  if (!actuel.lignes.length) throw new Error(`aucune ligne lisible dans ${fichier} (${actuel.illisibles} illisible(s))`);

  const dossier = dirname(fichier);
  const nom = basename(fichier);
  const anterieurs = readdirSync(dossier).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f < nom).sort();
  const precedent = anterieurs.length
    ? lireReleve(JSON.parse(readFileSync(join(dossier, anterieurs.at(-1)), 'utf8')))
    : null;

  const md = resumer(actuel, precedent);
  const sortie = fichier.replace(/\.json$/, '.md');
  writeFileSync(sortie, md);
  console.log(md);
  console.log(`Écrit : ${sortie}`);
} catch (e) {
  console.error(`Erreur : ${e.message}`);
  process.exit(2);
}
