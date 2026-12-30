---
name: analyse-inventaire
description: Analyser un inventaire Galia à partir du 🧪 fichier d'analyse (analyse_INV-….json exporté par l'admin) et rendre à Younes une IMAGE de rapport standard - verdict, chiffres clés vs les inventaires précédents, courbe de convergence s / Galia, classement des opérateurs, où part le temps (mêmes calculs que l'app), problèmes détectés, actions à faire. Utiliser dès que Younes envoie un fichier analyse_*.json, parle du « fichier d'analyse », demande « analyse l'inventaire », « comment s'est passé l'inventaire », « qui former », ou compare des inventaires, même s'il ne demande pas d'image.
---

# Analyse d'un inventaire (rapport en image)

Younes est **visuel** et lit sur iPhone : la réponse principale est **une image PNG** (maquette validée le 05/12/2026), complétée par un court message en français avec un tableau. Les données d'opérateurs (noms, temps) restent **hors du dépôt** : tout fichier de travail va dans le scratchpad, jamais de commit d'un fichier d'analyse réel.

## Lecture automatique (v13.9) : à faire en premier

Quand Younes écrit « analyse » sans fichier (ou parle d'un bug), lire directement la partie publique de Firebase, sans mot de passe :

```bash
node .claude/skills/analyse-inventaire/scripts/lire.js                                  # inventaires disponibles + bugs notés par les téléphones
node .claude/skills/analyse-inventaire/scripts/lire.js dernier --dir <scratchpad>/an    # → analyse.json + hist.json
```

Puis continuer aux étapes 1 à 5 avec ces 2 fichiers (`rapport.js` lit le résumé comme un fichier 🧪). Le résumé (envoyé par l'app à la clôture, choix B : avec les noms) n'a ni N° Galia, ni référence, ni journaux ; il a en plus `modules` ([module, personne, Galia, début, secondes, état]), `refaits` et `evts` (nombre de chaque événement). Le fichier 🧪 reste nécessaire pour chercher une box précise ou relire les journaux. Bugs : corriger la cause avant de coder autre chose, et dire à Younes lesquels ont été vus.

## Entrées

| Fichier | D'où il vient | Obligatoire |
|---|---|---|
| `analyse_<INV>.json` | Admin → 📊 Statut inventaire → « 🧪 Analyse » | oui |
| historique `hist.json` | inventaires précédents du **même shopstock** : fichiers d'analyse déjà reçus, ou « ⬇ Excel de l'historique » de l'admin (feuille *Inventaires*) | non (sans lui : pas de courbe ni de « vs dernier ») |

Format de `hist.json`, du plus ancien au plus récent : `[{"no":"INV-…","d":"04/12","s":1.34,"dur":31,"G":1380}]` (`s` = s / Galia équipe = durée ÷ Galia, `dur` en minutes). Si des analyses précédentes ont été faites dans la conversation, reprendre leurs chiffres.

## Étapes

1. **Chiffres** (le script relit `phaseOps` dans `index.html` : mêmes calculs que l'app) :
   ```bash
   node .claude/skills/analyse-inventaire/scripts/rapport.js <analyse.json> > <scratchpad>/chiffres.json
   ```
   Contenu : début / fin / durée, verdict, `sG` (s / Galia équipe), `ops` (s / Galia, niveau, Galia, écarts, NOK, doublons, texte / saisi), `phases` (équipe + opérateurs, `tip` = conseil de l'app), `doublonsAutres` (qui a scanné dans quel module), `etiquettes` (Galia lus en Texte / Saisi), `horloge` (téléphones décalés > 2 min), `aide`, `lockre` (réseau faible), `ocr`, `qc` (fiabilité du contrôle qualité, si le fichier vient de la v7.13 ou plus).
2. **Lire et comprendre** : chercher les causes, pas seulement les chiffres. Exemples de vrais cas : doublons d'un module voisin = opérateur trompé de module (Omar / Said, v7.7) ; heure du téléphone décalée de 1 h (v7.1) ; un opérateur lent au comptage ; étiquettes vues en Texte plusieurs fois. Au besoin, ouvrir le JSON (journaux `ev[]`, types d'événements dans `CLAUDE.md` v4.4).
3. **Écrire `notes.json`** (dans le scratchpad) — c'est la valeur ajoutée de Claude :
   ```json
   {"problemes":[{"tag":"doublons","txt":"6 boxes de CG2-G06 scannées par Omar dans CG2-G05 → module libéré et refait"}],
    "afaire":[{"k":"Formation","txt":"Hassan → comptage (gain ≈ 6 min). Envoyer sa 🎓 fiche de formation."},
              {"k":"Magasin","txt":"réimprimer les 3 étiquettes vues 3×"},
              {"k":"Réglage","txt":"heure automatique sur le téléphone de Selouk"},
              {"k":"App (proposition vX.Y)","txt":"…"}],
    "tip":"💡 facultatif : remplace le conseil automatique sous « Où part le temps »"}
   ```
   Tags : `doublons` · `etiquettes` · `nok` · `reseau` · `aide` · `ecart` · `autre`. Les textes acceptent `<b>…</b>`. 3 à 6 problèmes, 2 à 5 actions, chacune concrète (qui, quoi, gain). Sans `problemes`, le script fait une liste automatique.
4. **Image** :
   ```bash
   node .claude/skills/analyse-inventaire/scripts/rapport.js <analyse.json> --hist <hist.json> --notes <notes.json> --out <scratchpad>/rapport_<INV>.png
   ```
   Regarder l'image (Read) avant de l'envoyer, puis `SendUserFile` (`status: normal`). Option `--html` pour garder la page, `--tz` si autre fuseau que `Africa/Casablanca`.
5. **Message** (français, court) : 1 phrase de verdict, un tableau des 3 points clés, puis les propositions d'amélioration de l'app numérotées (①, ②…) si on en voit — elles passent ensuite par la compétence `nouvelle-version` après accord de Younes.

## Repères

| Repère | Valeur |
|---|---|
| Objectif équipe | **5 s / Galia de vitesse moyenne** (`KPI_OBJ`, v10.4 : Σ temps actif de chacun ÷ Σ Galia) ; l'ancien « s / Galia équipe » = 👥 cadence magasin |
| Niveaux opérateur | 💎 Élite < 4 s · ⭐ Expert 4 à 5 s · ✅ Confirmé 5 à 7 s · 🎓 À former > 7 s (v10.3) |
| Records connus | Découpe 1,32 s (INV-20261204-673), 1,34 s (INV-20261204-HJI) |
| Fiabilité contrôle | retrouvés ÷ (retrouvés + manquants + en trop) |

« Moyenne des opérateurs » (barres des phases) = temps de chaque opérateur dans ses modules ; elle est plus grande que « s / Galia équipe » (durée réelle ÷ Galia) car les opérateurs travaillent en même temps : c'est normal.
