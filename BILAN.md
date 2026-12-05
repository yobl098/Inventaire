# Bilan de reprise — 05/12/2026 (fin de la session v7.21 / v7.22)

> **À lire au début d'une nouvelle discussion avec Claude.** Il complète `CLAUDE.md`, qui reste la référence pour le fonctionnement de l'app, les règles et l'historique.
>
> **Phrase à coller dans la nouvelle discussion :**
> « Lis CLAUDE.md et BILAN.md, puis dis-moi où on en est. »

## 1. État des versions

| Version | Contenu (résumé) | État au 05/12 au soir |
|---|---|---|
| v7.20 | Module pris à la place : scan de son panneau obligatoire | ✅ fusionnée dans `main` |
| v7.21 | 📺 TV : où est chaque opérateur + durée · 🔔 alerte « plus aucun signe » · bandeau rouge « PLUS EN LIVE » · 📍 panneaux à reposer | Incluse dans la v7.22 (l'ancienne demande de fusion a été fermée) |
| **v7.22** | Correctifs pour la limite gratuite Firebase : réservation sans lecture, moins de lectures et d'écritures, carte 📉 « Firebase aujourd'hui », alertes 70 % / 90 % / limite atteinte / base saturée | ⏳ **Demande de fusion ouverte** (branche `v7.22`, poussée et à jour) |

**👉 Action de Younes :** https://github.com/yobl098/Inventaire/pulls → ouvrir « v7.22 » → « Merge pull request » → « Confirm merge ».
Ensuite, vérifier la pastille **v7.22 · 05/12/2026** sur l'iPhone, 1 à 2 minutes après la fusion.

- **Règles Firebase :** inchangées depuis la v7.12, rien à recoller.
- **Tests :** la suite complète est passée (156 tests, en comptant les 2 anciens tests adaptés : `v52`, `v712`). Le nouveau test est `tests/v722.test.js`.
- **Ancienne branche `v7.21` :** elle est encore sur GitHub (sa suppression a été refusée par l'environnement). Elle peut être supprimée à la main ou ignorée.

## 2. Incident du 05/12 : inventaire Découpe INV-20261205-IWR bloqué

| Élément | Valeur |
|---|---|
| Inventaire | Découpe, mode Libre, 9 opérateurs, 17:57 → 18:58, app v7.20 |
| Résultat | **256 / 379 modules**, 3 662 Galia, **1,00 s / Galia équipe** (record, objectif 1,5 s) → clôturé **incomplet** |
| Blocage | Vers 18:40, plus aucun module ne pouvait être réservé : l'écran de comptage n'apparaissait plus, pour tous les opérateurs |
| Cause (confirmée par la console Firebase) | **Limite gratuite du jour dépassée** : 57 000 lectures pour une limite de 50 000. La réservation (transaction) a besoin d'une lecture, donc elle échouait, alors que les scans (simples écritures) passaient encore |
| Modules non faits | 123 : CC 27 · CG 25 · CH 21 · CF 19 · CI 17 · CD 10 · CB 4 |
| Remise à zéro de la limite | Minuit en Californie, soit **≈ 9 h au Maroc** |
| Correctif | **v7.22** (voir ci-dessus) |

Autres constats de l'analyse IWR (l'image du rapport a été envoyée à Younes) :

| Problème | Action proposée |
|---|---|
| 331 réservations ralenties par le réseau (≈ 38 min d'attente cumulée) | Wi-Fi coupé et 4G pour tous ; repérer les zones faibles (CF, CG, CC) |
| 266 doublons, dont 97 pour El Mahdi (même box rescannée) | Formation : écarter le téléphone des boxes déjà lues, valider plus vite |
| Amar : 8,8 s / Galia (🎓 À former), téléphone avec l'heure décalée d'1 h | Envoyer sa 🎓 fiche de formation ; régler l'heure automatique |
| Walid : 17 min perdues (changement de téléphone) | — |

## 3. Firebase : décisions et chiffres à retenir

| Sujet | Décision / chiffre |
|---|---|
| Offre | Rester en **Spark gratuite** (voir CLAUDE.md). Passer en Blaze est la décision de Younes : ne pas appuyer sur « Upgrade » par erreur |
| Limites par jour | 50 000 lectures · 20 000 écritures · 20 000 suppressions |
| Avant de lancer un gros inventaire | Regarder la carte **📉 Firebase aujourd'hui** (admin, au-dessus du Statut). L'app avertit si la publication ferait dépasser 80 % |
| Mesure de la v7.22 | Approximative : mesurée par les téléphones, l'écran TV n'est pas compté. Le chiffre exact reste dans la console Firebase (Usage) |

## 4. À faire / points ouverts

| # | Sujet | État |
|---|---|---|
| 1 | Fusionner la v7.22, puis vérifier la pastille sur l'iPhone | ⏳ Younes |
| 2 | Finir les **123 modules Découpe** restants (après 9 h, en regardant d'abord la carte 📉) | ⏳ terrain |
| 3 | Après le prochain inventaire : envoyer le **🧪 fichier d'analyse** (`analyse_INV-….json`) pour vérifier la v7.22 sur le terrain | ⏳ |
| 4 | Inventaire Découpe où un opérateur aurait « perdu » ≈ 11 modules (déconnecté) : il faut son fichier d'analyse et le nom de l'opérateur (IWR ne montre aucune perte) | ⏸ en attente du fichier |
| 5 | Idée ⑥ : carte des zones de réseau faible dans le magasin | 💡 proposée, pas validée |
| 6 | Points ouverts plus anciens (SAP réel, QR des barres de rack, V5 arabe…) | voir « Points ouverts » de `CLAUDE.md` |

## 5. Règles de travail (rappel pour Claude)

- Répondre en **français**, avec des **tableaux et des images** (Younes travaille sur iPhone et est visuel).
- Toute modification de l'app passe par la compétence **`nouvelle-version`** : maquette si l'écran change, pastille + date, `CLAUDE.md`, textes arabes, tests, branche `vX.Y`, demande de fusion créée par Claude, **toujours le même lien** `https://github.com/yobl098/Inventaire/pulls`.
- Un fichier `analyse_*.json` reçu passe par la compétence **`analyse-inventaire`** (rapport en image). Les fichiers d'analyse réels ne sont jamais mis dans le dépôt.
- Ne jamais demander ni afficher le mot de passe admin Firebase.
