# Bilan de reprise — 12/12/2026 (session v9.9)

> **À lire au début d'une nouvelle discussion avec Claude.** Il complète `CLAUDE.md`, qui reste la référence (fonctionnement de l'app, règles, historique).
>
> **Phrase à coller dans la nouvelle discussion :**
> « Lis CLAUDE.md et BILAN.md, puis dis-moi où on en est. »

## 1. État des versions

| Version | Contenu (résumé) | État au 12/12 |
|---|---|---|
| v9.6 | Stabilité, blocage au rechargement, TV iPad | ✅ fusionnée dans `main` |
| v9.7 | Critère « contrôle trop rapide » retiré · libération d'un module sans scans fantômes (cas AH1-H04) · notes CLAUDE.md sur la chaîne SAP | inclus dans la v9.8 (demande v9.7 fermée) |
| v9.8 | v9.7 + 📈 Fiabilité du stock (admin, téléphone seulement, prochain inventaire complet par SL) | ✅ fusionnée dans `main` (12/12) |
| **v9.9** | 🚨 contrôle qualité invisible en inventaire général (incident du 12/12, INV-20261212-1124 : 0 / 29 contrôles, validation finale impossible) corrigé + ⏭ secours admin « Valider sans les contrôles restants » | ⏳ **demande de fusion ouverte** |

**👉 Action de Younes :** https://github.com/yobl098/Inventaire/pulls → ouvrir « v9.9 » → « Merge pull request » → « Confirm merge » (pas pendant un inventaire en cours ; **avant le prochain inventaire général**). Puis vérifier la pastille **v9.9 · 12/12/2026** sur l'iPhone.

- Règles Firebase : inchangées, rien à recoller.

## 1 bis. Excel du bureau (hors app)

- **Statut_Galia_v6.xlsx** livré le 12/12 (à partir de son `Statut_Galia_v5_test.xlsx`, Power Query conservé) : Statut avec les 4 défauts + Introuvable, Action corrective, Corrigé ? (☑ + date) ; feuilles **Écarts PN** (PN × SL, SFIN seulement, PN sans zéros en tête), **Fiabilité** (net %, fiabilité %, Qté + / −, prochain inventaire), **Dashboard** ; SAP = MB52 collé en A:F. Script de construction gardé dans le scratchpad de la session (pas dans le dépôt : données de l'entreprise).
- Résultat 12/12 : 7 810 Galia, 97,1 % OK, 226 HU NOK (dont 187 « Non booké » = HU absents du WMS) ; fiabilité PR20 81,5 %, PR30 31,4 % (à vérifier : SAP négatifs, articles SFIN jamais scannés).

## 2. Inventaires du 11/12 et du 12/12

- **Général INV-20261212-1124** (12/12) : 548 modules, 7 810 Galia, données complètes ; contrôle qualité impossible (bug v8.15 corrigé en v9.9), stocks non validés définitivement.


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
