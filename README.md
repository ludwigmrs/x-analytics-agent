# Analyse des statistiques X, sans API

Un outil pour savoir ce qui marche sur X, sans API payante ni scraping de comptes tiers. Il relève les statistiques de **ton propre compte** sur la page Statistiques de X. Il en tire deux rapports : un résumé (plus vus, engagement, langue, type) et un post-mortem qui compare les posts les moins vus aux plus vus.

*X analytics without the API: a Claude Code skill collects your own stats from X's analytics page, then two pure-JS scripts produce a summary and a post-mortem (least vs most viewed posts, gaps by trait, ideas to test).*

Extrait de mon outil personnel de production de contenu. Mes relevés et mes chiffres n'y sont pas : l'exemple fourni est fictif.

## Comment ça marche

```mermaid
flowchart LR
    A[Page Statistiques de X<br/>ton compte, 28 jours] -->|skill Claude Code<br/>+ collecte.js| B[Relevé JSON<br/>posts + réponses]
    B --> C[stats-x<br/>résumé]
    B --> D[post-mortem<br/>moins vus / plus vus]
    E[Relevé précédent] --> C
    D --> F[Pistes à tester<br/>jamais appliquées seules]
```

1. **Collecte** : le skill [`/stats-x`](.claude/skills/stats-x/SKILL.md) ouvre la page Statistiques de X dans le navigateur de Claude Code, où tu es déjà connecté. Il lance [`collecte.js`](.claude/skills/stats-x/collecte.js), qui fait défiler la liste et recopie chaque ligne : date, début du texte, impressions, j'aime, réponses, reposts. **En lecture seule** : le skill ne like, ne publie et ne suit rien.
2. **Résumé** ([`agents/stats-x`](agents/stats-x)) : les 5 posts les plus vus, le meilleur taux d'engagement, la médiane des vues par langue (FR/EN) et par type, et les vues gagnées depuis le relevé précédent. Les posts de la veille sont marqués « en mouvement » : leurs chiffres bougent encore.
3. **Post-mortem** ([`agents/post-mortem`](agents/post-mortem)) : il met les 3 posts les moins vus face aux 3 plus vus. Il compare ensuite les vues selon plusieurs traits : langue, question dans le texte, chiffre dans la 1re phrase, ouverture sur un avis, longueur de l'accroche, jour de publication.

## Les garde-fous statistiques

Sur un petit compte, quelques posts suffisent à faire croire à une tendance. L'outil se méfie donc de ses propres chiffres :
- **Médiane, pas moyenne** : un post viral ne fausse pas tout le groupe.
- **Une piste exige au moins 5 posts de chaque côté** et un écart d'au moins ×1,5 entre les médianes. Sinon, le rapport dit « rien à changer pour l'instant ».
- **Les posts trop récents sont écartés** du post-mortem, ainsi que les réponses qui ne contiennent que le lien de la source.
- **Chaque lecture est présentée comme une hypothèse.** Une piste devient une règle d'écriture seulement si l'humain le décide.

## Essayer

Aucune dépendance, Node 20 ou plus :

```bash
npm run exemple   # résumé + post-mortem du relevé fictif examples/2026-01-14.json
npm test          # 13 tests
```

Avec tes propres chiffres : installe le dossier [`.claude/skills/stats-x`](.claude/skills/stats-x) dans ton projet Claude Code, connecte-toi à X dans le navigateur, puis tape `/stats-x`. Les relevés sont écrits dans `analytics/x/`, ignoré par git.

## Limites

- **Le relevé dépend de la page de X.** Si X change sa mise en page, les lignes deviennent illisibles. Le script le signale au lieu d'inventer des chiffres.
- **Seul le début du texte est lu** (environ 140 caractères) : les traits ne disent rien de la suite d'un post long.
- **La page de X est lue en français** (mois abrégés « janv. », « déc. »). Pour une interface en anglais, il faut adapter `MOIS` dans [`stats.mjs`](agents/stats-x/lib/stats.mjs).
- Le type « avent » correspond à une de mes séries de posts : c'est un exemple de détection de série, à adapter à tes formats.

## Voir aussi

- [veille-ia-agent](https://github.com/ludwigmrs/veille-ia-agent) : la veille IA qui rédige les brouillons de posts X.
- [synthese-linkedin-agent](https://github.com/ludwigmrs/synthese-linkedin-agent) : la synthèse de la semaine et les brouillons LinkedIn.

## Licence

MIT
