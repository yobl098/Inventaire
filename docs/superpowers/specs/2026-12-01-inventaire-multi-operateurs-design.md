# Inventaire multi-opérateurs par module — conception

Date : 01/12/2026 · Statut : **validé par Younes le 01/12/2026**

## 1. Intention

Younes veut organiser l'inventaire physique quotidien **à plusieurs téléphones**, chaque opérateur prenant en charge **un ou plusieurs modules de rack**, avec :

- un **admin** qui définit le périmètre (shopstock → rack → module) et répartit le travail ;
- une **validation module par module**, pour corriger un module en cas de problème sans tout refaire ;
- l'assurance que **personne ne travaille sur le module d'un autre** ;
- à la fin, **un seul fichier Excel consolidé**, que Younes s'envoie par mail vers son ordinateur professionnel.

Objectif parallèle (étape 0) : comprendre l'écart de vitesse iPhone (~4 s/Galia) / Android (7–10 s) et viser **moins de 4 s par Galia** sur tous les téléphones.

## 2. Objectifs, non-objectifs, anti-objectifs

| Objectifs | Non-objectifs (pour cette version) | Anti-objectifs (échec même si « ça marche ») |
|---|---|---|
| Admin : périmètre + répartition des modules par opérateur | Prise de module en direct « premier arrivé » (ce sera l'option B) | Deux opérateurs qui scannent le même module sans le savoir |
| Opérateur : ne voit **que** ses modules | Comparaison avec SAP (toujours mise de côté) | Perdre des scans (fermeture de l'app, téléphone en veille) |
| Validation par module (comptage manuel vs scanné) + correction | Serveur, base de données, comptes utilisateurs | Une solution qui demande l'IT FORVIA ou une installation |
| Consolidation de plusieurs fichiers en **un Excel** | Avancement en direct chez l'admin | Un Excel consolidé où l'on ne sait plus quel module/opérateur a scanné quoi |
| Fonctionne **sans réseau** dans le magasin (une fois l'app chargée) | | Casser l'inventaire actuel (un rack, un téléphone) qui marche déjà |

## 3. Contraintes

- Application **existante** : un seul fichier `index.html` sur GitHub Pages, sans serveur (voir `CLAUDE.md`). On garde ce principe.
- Utilisateurs sur **iPhone et Android**, navigateur (Safari / Chrome).
- Pas de système FORVIA. Échange de fichiers par les moyens du téléphone : **WhatsApp, mail, AirDrop** (menu Partager).
- Les données restent dans chaque téléphone (localStorage) jusqu'à l'envoi du fichier.
- Règle de version de `CLAUDE.md` : incrémenter la version à chaque livraison.

## 4. Organisation des adresses (fournie par Younes)

Format : `Shopstock` (1re lettre) → `Rack` (2 lettres) → `Demi-rack` (rack + `1` gauche / `2` droite) → `Module` (`demi-rack-lettreNN`).

| Shopstock | Lettre | Racks et modules | Nb modules |
|---|---|---|---|
| Glaçage | `G` | GA : 1 côté × 4 (`GA1-A01…A04`) ; GB, GC, GD : 2 côtés × 5 ; GE, GF : 2 côtés × 6 | 58 |
| Zund | `Z` | ZZ : 1 côté × 7, écrit **`ZZ-Z01…Z07`** (sans 1/2) | 7 |
| AMS | `A` | AA→AH : 2 côtés × 5 ; AI→AL : 2 côtés × 4 | 112 |
| Découpe | `C` | CA, CB, CC, CE, CF, CG, CI, CJ, CK, CN : 2 côtés × 15 ; CD : 13 / 13 ; CH : 15 / 13 ; CL : 14 / 13 ; CM : 13 / 15 (côté 1 / côté 2) | 409 |
| ABL | `B` | pas d'adresse : **un seul module** (`ABL`) | 1 |

Ces plans sont **intégrés dans l'app** sous forme de liste (un tableau par shopstock). ABL n'a pas d'adresses : c'est **un seul module** (`ABL`) couvrant tout le shopstock. Plan de **Découpe** reçu le 01/12/2026 (lettre `C`, à confirmer par Younes).

## 5. Approches étudiées

| | Approche | Avantages | Inconvénients | Décision |
|---|---|---|---|---|
| **A** | **Affectation sans serveur** : l'admin répartit les modules, envoie un lien par opérateur, récupère les fichiers et consolide | Simple, gratuit, rien à configurer, marche sans réseau ; personne ne peut toucher un module qui ne lui est pas affecté | Pas de prise en direct ; avancement connu à réception des fichiers ; réaffecter = renvoyer un lien | ✅ **Choisie** pour commencer |
| **B** | Base en ligne (Google Firebase) : prise de module + verrou en direct, avancement en direct, consolidation automatique | Correspond exactement à l'idée finale | Configuration (compte Google), réseau obligatoire, données chez Google | ⏭️ **Plus tard** : les écrans de A sont conçus pour être réutilisés |
| C | Google Sheets comme base | Familier | Verrouillage non fiable avec plusieurs écritures simultanées | ❌ Écartée |

## 6. Conception de l'option A

### 6.1 Rôles et écrans

```
Accueil
 ├─ 🧭 Inventaire libre (actuel : 1 rack, 1 téléphone)  ← inchangé
 ├─ 👤 Admin : préparer un inventaire
 │     1. Périmètre : shopstocks → racks → modules (cases à cocher, « tout le rack »)
 │     2. Opérateurs : noms
 │     3. Répartition : modules → opérateur (par rack entier ou module par module)
 │     4. Envoi : un lien par opérateur (WhatsApp / mail) + QR à scanner
 │     5. Consolidation : importer les fichiers reçus → Excel consolidé → Partager (mail)
 └─ 📱 Opérateur : ouvre son lien → liste de SES modules uniquement
       module → scanner → « Valider le module » (comptage manuel)
       ✅ module validé  /  ⚠️ écart → Reprendre ce module
       fin → « Envoyer à l'admin » (fichier Excel par le menu Partager)
```

### 6.2 Lien d'affectation

- Le lien ouvre l'app avec, dans l'adresse (après `#`), l'inventaire à faire : identifiant d'inventaire, date, nom de l'opérateur, liste de ses modules.
- Le contenu est **compressé** pour rester court (WhatsApp/QR).
- **Rien n'est envoyé à un serveur** : la partie après `#` reste dans le téléphone.
- À l'ouverture, l'app enregistre l'affectation dans le téléphone ; l'opérateur peut fermer et rouvrir sans la perdre.

### 6.3 Validation module par module

- L'opérateur choisit un de ses modules, scanne les Galia (même lecteur, mêmes signaux OK / NOK / DOUBLON).
- « Valider le module » : il tape le nombre de boxes comptées dans ce module.
  - égal au nombre scanné → **module validé ✅** ;
  - différent → **écart ⚠️** affiché ; il peut **reprendre** ce module (compléter / annuler un scan) puis revalider, ou valider avec écart (noté).
- Un Galia déjà scanné **dans un autre module du même téléphone** → DOUBLON, avec le module d'origine indiqué.
- Statuts de module : à faire · en cours · validé · validé avec écart.

### 6.4 Fichier opérateur

- Excel (même bibliothèque qu'aujourd'hui) avec une feuille *Modules* (statut, comptage, durée, diagnostic caméra) et une feuille *Galia* (n° Galia en texte, module, heure, source, opérateur) + l'identifiant d'inventaire.
- Envoyé à l'admin par le **menu Partager** (WhatsApp, mail, AirDrop).

### 6.5 Consolidation (admin)

- L'admin importe un ou plusieurs fichiers opérateur (le menu Fichiers de l'iPhone).
- L'app vérifie que chaque fichier appartient **au même inventaire** (identifiant) et signale :
  - les modules du périmètre **non reçus** ou non validés ;
  - les **Galia scannés dans deux modules différents** (doublons entre opérateurs) ;
  - les fichiers d'un autre inventaire (refusés).
- Excel consolidé : feuille *Synthèse* (périmètre, avancement, totaux, résultat global), feuille *Modules* (un module par ligne : opérateur, statut, compté, scanné, écart, durée), feuille *Galia* (tous les Galia avec module et opérateur), feuille *Anomalies*.
- Résultat global : **VALIDÉ** si tous les modules du périmètre sont validés sans écart et sans doublon entre modules, sinon **NON VALIDÉ** avec la liste des problèmes.
- Envoi par mail : bouton Partager → Mail.

## 7. Étape 0 (préalable) : mesure du temps de lecture — v2.4

- Nouvelle mesure « **temps de lecture** » : temps entre la première image où une étiquette (n'importe quel QR) est vue et la lecture du Galia ; moyenne et pire cas.
- Ajoutée au diagnostic caméra (rapport + Excel). Aucun changement de la lecture elle-même.
- Ensuite : 1 test iPhone + 1 test Android sur le même rack → cause identifiée → correction ciblée.

## 7 bis. Changements demandés en plus (01/12/2026)

- **Réglages** : ne garder que la validation **automatique** du scan ; supprimer le choix « Touche Entrée » et toute mention de Zebra dans l'écran.
- **Quitter / annuler l'inventaire** : un bouton, avec confirmation, pour abandonner l'inventaire en cours et revenir à l'accueil (les scans de cet inventaire sont effacés ; proposer d'exporter avant).
- **Saisie manuelle toujours possible** : bouton visible « ⌨️ Saisir le n° à la main » sous la caméra (plus seulement dans Réglages), pour les étiquettes que la caméra ne lit pas.
- **KPI « Durée moyenne par Galia »** : conservé, affiché en **secondes avec 2 décimales** (`X.XX s`, ex. `3.85 s`) dans le rapport et l'Excel (nombre dans l'Excel).

## 8. Découpage en livraisons

| Version | Contenu |
|---|---|
| v2.4 | Étape 0 : temps de lecture + changements 7 bis (réglages automatique seul, quitter/annuler, durée par Galia en X.XX s) |
| v2.5 | Plans d'adresses dans l'app (G, Z, A, C + ABL en module unique) + inventaire libre par **module** avec validation module par module (un téléphone) |
| v2.6 | Admin : périmètre, opérateurs, répartition, liens / QR ; opérateur : ouvre son lien, ne voit que ses modules, envoie son fichier |
| v2.7 | Admin : import des fichiers + Excel consolidé + anomalies + envoi par mail |
| (plus tard) | Option B : base en ligne, prise de module en direct, avancement en direct |

## 9. Décisions prises par Claude (à vérifier par Younes)

- **Pas de mot de passe admin** : n'importe qui ouvrant le mode admin peut préparer un inventaire. Justification : rien n'est partagé sans serveur, chaque téléphone ne voit que ce qu'on lui envoie. À revoir avec l'option B.
- **L'inventaire actuel (un rack, un téléphone) reste disponible** sous le nom « Inventaire libre ».
- **Validation d'un module = comptage manuel du nombre de boxes**, comme la clôture actuelle, mais par module.
- **Le fichier échangé est un Excel** (lisible par un humain et par l'app), pas un format technique.
- **L'admin peut s'affecter des modules à lui-même** (il ouvre son propre lien comme un opérateur).
- **Un opérateur peut recevoir des modules de plusieurs shopstocks et racks** dans le même lien.
- **Les NOK et le diagnostic caméra sont comptés par module** et repris dans l'Excel.
- **Doublon entre modules d'opérateurs différents** : signalé à la consolidation (anomalie), pas bloquant pendant le scan (impossible sans serveur).

## 10. Laissé au développeur

- Format exact du contenu compressé du lien et taille maximale (prévoir le cas « tout AMS pour une personne »).
- Détails d'ergonomie des écrans admin (ordre des racks, couleurs des statuts) dans le style actuel de l'app.
- Gestion du cas « l'opérateur ouvre un 2e lien alors qu'il a un inventaire en cours » (proposer de terminer / exporter d'abord).
