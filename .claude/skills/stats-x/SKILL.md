---
name: stats-x
description: À utiliser quand l'Auteur veut relever les statistiques de ses posts et réponses X (/stats-x, « relève les stats X », « qu'est-ce qui a marché sur X »). Lit la page Statistiques de X dans le navigateur intégré, enregistre le relevé dans analytics/x/ et en sort un résumé (plus vus, engagement, langue, type, écart avec le relevé précédent).
---

Relevé en lecture seule de ton compte X : ne rien aimer, publier, suivre ni modifier. Seuls la navigation et le défilement sont permis. L'Auteur doit être connecté à X dans le navigateur intégré ; sinon, lui demander de se connecter (ne jamais taper de mot de passe).

1. Ouvre `https://x.com/i/account_analytics/content?type=posts&sort=date&dir=desc&days=28` (navigateur intégré), attends 2 s.
2. Lance le contenu de `.claude/skills/stats-x/collecte.js`, tel quel, avec `javascript_tool`. Garde le résultat : c'est l'onglet Posts.
3. Même chose avec `type=replies` à la place de `type=posts` : c'est l'onglet Réponses.
4. Écris `analytics/x/AAAA-MM-JJ.json` (date du jour, heure de Paris), en recopiant les lignes telles quelles, sans les retoucher :
   `{ "releve": "AAAA-MM-JJTHH:MM", "posts": <résultat de l'étape 2>, "reponses": <résultat de l'étape 3> }`
   Si un relevé du jour existe déjà, remplace-le. (Le presse-papiers ne marche pas : la page n'a pas le focus. La recopie à la main est voulue.)
5. Lance `node agents/stats-x/run.mjs analytics/x/AAAA-MM-JJ.json`. Il écrit `analytics/x/AAAA-MM-JJ.md`.
   Puis `node agents/post-mortem/run.mjs analytics/x/AAAA-MM-JJ.json` : il écrit `analytics/x/AAAA-MM-JJ-post-mortem.md` (les moins vus face aux plus vus, écarts par trait, pistes à tester). Une piste n'entre dans `VOICE.md` qu'avec l'accord de l'Auteur.
6. Si la sortie signale des lignes illisibles ou 0 ligne : la page a peut-être changé. Fais une capture, dis-le à l'Auteur, n'invente pas de chiffres.
7. Réponds en 5 lignes au plus : le post le plus vu, la langue et le type qui ressortent (avec le nombre de lignes derrière), les vues gagnées depuis le relevé précédent, et la piste du post-mortem qui a le plus de lignes derrière. Une lecture des chiffres est une hypothèse, pas un fait ; ne propose pas de changer le rythme ou les règles sur un seul relevé (attendre au moins une semaine de relevés avant de juger un changement).
