---
name: economie
description: Économiser les tokens dans le dépôt Inventaire Galia sans toucher à la qualité ni à la fiabilité - chercher dans index.html au lieu de le lire en entier, lire HISTORIQUE.md seulement si besoin, lancer le nouveau test seul puis la suite complète une seule fois, réutiliser les maquettes, répondre court en tableaux. Utiliser à CHAQUE tâche dans ce dépôt (idée, maquette, nouvelle version, correction, analyse), même si Younes ne parle pas de tokens.
---

# Économie de tokens (sans perte de qualité)

Younes a demandé (06/12/2026) de consommer moins **sans toucher à la performance du projet**. Chaque règle ci-dessous enlève de la lecture ou du travail répété, jamais une vérification.

## 1. Lire moins, chercher plus

| Au lieu de… | Faire | Pourquoi |
|---|---|---|
| Lire `index.html` en entier (> 500 Ko) | `grep -n "motClé" index.html` puis `sed -n 'A,Bp'` / `Read` avec `offset` + `limit` | Seules quelques dizaines de lignes servent à une modification |
| Lire tout `HISTORIQUE.md` | Le lire **seulement** si la demande touche une ancienne version, un détail technique hérité ou la liste des tests ; sinon `grep -n "v6.4" HISTORIQUE.md` | `CLAUDE.md` (court, relu à chaque message) suffit d'habitude |
| Relire un fichier qu'on vient de modifier | Faire confiance à `Edit` (il échoue si le texte n'est pas trouvé) | Relecture inutile |
| Lire une capture ou un JSON entier | Regarder la capture une fois ; extraire du JSON avec `node -e` / `jq` | Les gros fichiers coûtent cher |

## 2. Tests : ciblés d'abord, complets une fois

1. Lancer **seulement le nouveau test** (`cd tests && node --test vXY.test.js`) jusqu'à ce qu'il passe.
2. Puis **toute la suite une seule fois**, en arrière-plan, sortie dans un fichier (`npm test > <scratchpad>/suite.txt 2>&1`), et lire seulement le résumé + les échecs (`grep -n "not ok\|# pass\|# fail"`).
3. Relancer **seulement les tests en échec**, un par un.
4. Jamais 2 lancements en même temps (émulateur partagé).

⚠️ Ne jamais sauter la suite complète avant une demande de fusion, ni supprimer ou alléger un test pour gagner du temps : la fiabilité passe avant.

## 3. Maquettes réutilisées

- Modèles prêts dans `maquettes/` : `choix_AB.html` (deux options côte à côte + tableau), `ecran_tv.html` (écran TV v7.26). Copier dans le scratchpad, changer les textes, capturer avec Playwright (`deviceScaleFactor: 2`).
- Pour l'app réelle, une capture depuis un test (`SHOT=<dossier> node --test …`) vaut mieux qu'une maquette refaite à la main.
- Garder les maquettes de la discussion dans le scratchpad et les modifier plutôt que les réécrire.

## 4. Réponses courtes

- Tableaux et une image, peu de texte (Younes lit sur iPhone).
- Ne pas répéter ce qui est déjà dans la discussion ; pas de résumé des étapes intermédiaires.
- Une seule recommandation claire plutôt qu'une longue liste d'options.

## 5. Garder CLAUDE.md court

- L'historique de `CLAUDE.md` garde **3 lignes** ; la ligne la plus ancienne part dans `HISTORIQUE.md` (qui garde tout).
- Les détails longs (fonctionnement version par version, liste des tests) vont dans `HISTORIQUE.md`, avec un renvoi depuis `CLAUDE.md`.
- Ne jamais supprimer une règle de travail de Younes (modes 💡 / 🛠️, branche, lien de fusion, sécurité) : on déplace, on ne perd rien.
