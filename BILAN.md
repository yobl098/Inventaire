# Bilan de reprise — 11/12/2026 (fin de la session v9.8)

> **À lire au début d'une nouvelle discussion avec Claude.** Il complète `CLAUDE.md`, qui reste la référence (fonctionnement de l'app, règles, historique).
>
> **Phrase à coller dans la nouvelle discussion :**
> « Lis CLAUDE.md et BILAN.md, puis dis-moi où on en est. »

## 1. État des versions

| Version | Contenu (résumé) | État au 11/12 au soir |
|---|---|---|
| v9.6 | Stabilité, blocage au rechargement, TV iPad | ✅ fusionnée dans `main` |
| v9.7 | Critère « contrôle trop rapide » retiré · libération d'un module sans scans fantômes (cas AH1-H04) · notes CLAUDE.md sur la chaîne SAP | inclus dans la v9.8 (demande v9.7 fermée) |
| **v9.8** | v9.7 + 📈 Fiabilité du stock (admin, téléphone seulement, prochain inventaire complet par SL) | ⏳ **demande de fusion ouverte** |

**👉 Action de Younes :** https://github.com/yobl098/Inventaire/pulls → ouvrir « v9.8 » → « Merge pull request » → « Confirm merge » (pas pendant un inventaire en cours ; au moins 2 jours avant l'inventaire général). Puis vérifier la pastille **v9.8 · 11/12/2026** sur l'iPhone.

- Règles Firebase : inchangées, rien à recoller.

## 2. Inventaires du 11/12

| Inventaire | Résultat | À retenir |
|---|---|---|
| Glaçage INV-20261211-0758 | 833 Galia, 31 min, 2,24 s / Galia | blocage de 9 min (bug corrigé en v9.6) ; 11 saisies à la main en GF2 |
| AMS INV-20261211-1340 | 1 760 Galia, 30 min, **1,04 s / Galia (record)**, 112 modules, CQ 100 % | v9.6 validée sur le terrain ; AH1-H04 → correctif v9.7 ; téléphones d'Amar et d'Abderrazzaq avec 1 h d'avance |

## 3. Prochaine étape : Statut_Galia_v5 (lundi, au PC du bureau)

Tout est **hors app** (confidentialité : MES, RCSoft = le WMS, SAP). Décisions validées : voir CLAUDE.md › Contexte métier (chaîne SAP, objectif de l'app, libellés, actions correctives, PR20 / PR30).

| Étape | Qui | Quoi |
|---|---|---|
| 1 | Younes | 📸 **1 capture** : feuille **Statut**, ligne 1 (en-têtes, sans données) de A à la dernière colonne + les onglets du bas |
| 2 | Claude | Formules prêtes à coller, étape par étape, sur la copie `Statut_Galia_v5_test.xlsx` : colonne **Défauts** (4 libellés, tous affichés) · **Action corrective** · **Corrigé ?** · feuille **Écarts PN** (PN × SL vs SAP) + bandeau ⚠️ HU NOK non corrigés |
| 3 | Younes | Tester en parallèle de l'ancien fichier au prochain inventaire |

Feuille **Fiabilité** aussi validée : par SL, fiabilité (1 − Σ |écart| / Σ SAP), écart net, Qté positive, Qté négative ; elle fixe la fréquence de l'inventaire complet (🔴 < 90 % tous les jours · 🟠 90–98 % 2× / semaine · 🟢 ≥ 98 % 1× / semaine). Inventaire tournant écarté.

Les requêtes Power Query existantes (Inventaire, RCSoft, API / MES) ne changent pas. Ne jamais redonner l'adresse du serveur MES (`AdresseMES = "xxx"`).

## 4. À faire hors app

- Signaler à la Prod le HU **014198872** (CREATED depuis le 26/10, présent physiquement).
- Mettre l'heure automatique sur les téléphones d'Amar et d'Abderrazzaq.
- Plus tard : Statut v5 « B » (1 dossier, 1 actualisation) après l'inventaire général.
