# Inventaire Galia — contexte du projet

Application web (un seul fichier `index.html`) pour l'inventaire physique quotidien du magasin FORVIA de Salé.
Utilisateur : Younes (Master Scheduler & Digitalization Leader). Il travaille uniquement depuis un iPhone, sans PC.
Langue : toujours répondre en **français**, avec des tableaux quand c'est utile.

## Hébergement

- Dépôt : `yobl098/Inventaire` (branche `main`, fichier `index.html` à la racine).
- En ligne via GitHub Pages : https://yobl098.github.io/Inventaire/ (le **I** majuscule compte).
- Pas de build, pas de dépendances locales : tout est dans `index.html` (HTML + CSS + JS).
- Bibliothèques chargées depuis des CDN :
  - SheetJS `xlsx@0.18.5` (cdnjs) : lecture des exports SAP en .xlsx
  - `jsqr@1.4.0` (jsdelivr) : lecteur QR de secours
  - `zxing-wasm@1` puis `@2` (jsdelivr, import dynamique) : lecteur principal (QR, Micro QR, Data Matrix…)
  - `tesseract.js@5` (jsdelivr, chargé à la demande) : lecture du numéro imprimé (OCR)

## Règle de version (obligatoire)

- La version est affichée dans une pastille à côté du titre : `<span class="ver" id="ver">vX.Y · JJ/MM/AAAA</span>`.
- **À chaque modification**, incrémenter la version (v1.8 → v1.9…), mettre la date du jour, et ajouter une ligne à l'historique ci-dessous.
- Garder le fichier unique `index.html` et vérifier la syntaxe JS avant de pousser.

## Contexte métier

- Magasin d'environ **7 000 bacs**, inventaire **complet tous les jours**, 2 à 3 opérateurs.
- Matériel : terminaux **Zebra** (scan clavier via DataWedge) + iPhone (caméra).
- Système : **SAP**. Objectif : comparer les scans avec l'export SAP et sortir un rapport d'écarts.
- Démarrage **sans emplacement** (on fiabilise d'abord les Galia). Le mode avec emplacement reste disponible.
- **Priorité actuelle (v2.0)** : inventaire **par rack** à l'iPhone (caméra), **N° Galia uniquement** (ID unique ; référence et autres infos retrouvées plus tard via le Galia), rapport de fin + export Excel. La partie **SAP est mise de côté** : l'onglet « Rapport d'écarts » est masqué (`<nav class="hide">`), son code est conservé pour plus tard.

## Étiquette Galia (format réel observé)

| Zone | Exemple | Contenu du QR | Rôle |
|---|---|---|---|
| Plant part number + QR du haut | `F67DR50FA01 KZ` | `F67DR50FA01_KZ` | **Référence** |
| Label HU (S) + QR du bas | `014323282` ou `400159448` | `S014323282` / `S400159448` | **N° Galia** = n° HU dans SAP |
| Gros code (DR50, XCVJ, 7CRN…) | `DR50` | — | **Sebango** : ce n'est PAS la référence, à ignorer |
| Quantity (Q) | `72` | — | Non utilisé pour l'instant |

- N° Galia : 9 chiffres, commence par **400** ou par **0**. Dans le QR il est précédé de `S`, à retirer. Depuis la v1.9, un QR n'est accepté comme Galia que s'il vaut exactement `S` + 9 chiffres (`S400…` ou `S0…`).
- Comparaison avec SAP : ignorer les zéros en tête (`014192053` = `0000014192053`).
- Référence : se termine par `_KZ` (espace dans le texte imprimé, underscore dans le QR).
- Codes à ignorer : codes uniquement numériques sans `S` (ex. vieilles étiquettes), QR des barres de rack en mode sans emplacement.
- Les bacs portent souvent d'anciennes étiquettes collées dessous ou à côté.
- Couleurs d'étiquettes : blanc, vert fluo, bleu, orange (même format).
- Défauts fréquents : **tête d'impression abîmée** (traits blancs verticaux) qui rend le QR du Galia illisible ; étiquettes **pliées** sur le QR de la référence.

## Fonctionnement de l'app (v2.0)

Parcours en 3 écrans (`view()` choisit selon `S.sess`) :

| Écran | Contenu |
|---|---|
| 1. Nouvel inventaire (`S.sess` vide) | Opérateur, **N° du rack** (obligatoire), **Shopstock** obligatoire : Découpe · AMS · ABL · ZUND · Glaçage → « Commencer » (efface les scans précédents, démarre le chrono) |
| 2. Scan (`S.sess.end` vide) | Bandeau Rack · Shopstock · opérateur, caméra **rectangulaire 4:3** avec cadre de visée large (forme de l'étiquette), compteurs **Galia OK / NOK / Doublons / Durée**, boutons **🏁 Clôturer** + Annuler |
| 3. Rapport (`S.sess.end` rempli) | Saisie manuelle du nombre de boxes à la clôture → **VALIDÉ** si boxes scannées = boxes comptées, sinon **NON VALIDÉ** (écart affiché). Tableau : shopstock, rack, opérateur, début, fin, durée, durée moyenne par Galia, boxes comptées / scannées, écart, OK, NOK, doublons. Boutons Exporter Excel, Reprendre (rouvre le scan), Nouvel inventaire |

- Statuts v2.0 : **OK** = Galia lu (QR, texte ou saisi), la référence n'est plus exigée ; **NOK** = étiquette vue (QR référence) mais aucun Galia lu pendant 4 s, compté dans `S.nok`, rien n'est enregistré ; **DOUBLON** = Galia déjà scanné.
- Excel : feuille *Rapport* puis feuille *Galia* (`N° Galia` en texte, Shopstock, Rack, Source, Date, Heure, Opérateur). Nom : `inventaire_<shopstock>_<rack>_<date>.xlsx`.
- Caméra (v2.1) : la vidéo iPhone arrive en portrait (1080×1920) ; elle est recadrée pour remplir la fenêtre 4:3 (`video` en `position:absolute` + `object-fit:cover`, sinon Safari laisse des bandes noires) et `grab()` ne copie dans le canevas d'analyse **que la partie visible** : ce qui est lu = ce qui est vu (pas d'étiquette voisine lue hors cadre).
- Le sélecteur « Type d'inventaire » est masqué et `S.wl` est forcé à `false` (le rack remplace l'emplacement).

### Détails v1.9 toujours valables

Écran principal (pensé pour l'iPhone, une main) : bouton **Démarrer le scan** → caméra → bandeau de statut en couleur → compteurs **OK / NOK / Doublons / Total bacs** → **Exporter Excel** + **Annuler** → derniers scans. Opérateur, type d'inventaire, saisie Zebra/manuelle, photo, CSV et « Tout effacer » sont dans le bloc repliable **Réglages et outils**.

Statuts à chaque bac (son + vibreur + grand message sur la caméra + couleur du cadre) :

| Statut | Quand | Son | Vibreur |
|---|---|---|---|
| ✅ OK (vert) | Galia + référence lus | 2 bips aigus | 1 impulsion |
| ❌ NOK (rouge) | Galia lu mais référence non lue après 1,5 s (bac enregistré quand même), ou référence lue seule sans Galia pendant 4 s (rien n'est enregistré) | 2 bips graves | 2 impulsions |
| 🟣 DOUBLON (violet) | Galia déjà scanné | 1 son grave long | 3 impulsions |

- Vibreur : `navigator.vibrate` si disponible ; sur iPhone (Safari ne l'a pas), astuce iOS 18+ : clic sur un `<input type="checkbox" switch>` caché, qui déclenche un retour haptique. À valider sur le terrain.
- Son : Web Audio, avec `navigator.audioSession.type='playback'` pour sonner même en mode silencieux.
- Un code vu en continu par la caméra ne redéclenche rien tant qu'il n'a pas quitté l'image pendant 4 s.
- Lampe 💡 (si l'iPhone l'autorise) et écran maintenu allumé pendant le scan.
- **Export Excel** (.xlsx via SheetJS) : feuille *Scans* (`N° Galia` en texte, `Référence`, `Statut`, `Source`, `Date`, `Heure`, `Opérateur`, + `Emplacement` en premier en mode avec emplacement) et feuille *Résumé*. Sur iPhone, le menu Partager s'ouvre (Fichiers, Mail, WhatsApp…).

Détails techniques hérités de la v1.8 :

Onglet **Scanner** :
- Réglages : Opérateur, **Type d'inventaire** (Sans / Avec emplacement), Validation du scan (Automatique pour Zebra / Touche Entrée).
- Caméra : lecture continue en pleine résolution (1920×1080), zoom x1/x2/x3 si l'iPhone le permet, et à chaque image agrandissement ×2 d'une zone différente (centre puis 4 coins) pour trouver les petits QR.
- Association référence ↔ Galia : par proximité des deux QR dans la même image (sinon la dernière référence lue dans les 6 s).
- **Lecture automatique du numéro imprimé** si le QR Galia ne passe pas :
  - si le QR référence est lu : découpe de la zone du numéro relative au QR référence (centre c, taille q) : x de c−6,6q à c−2,0q ; y de c+3,4q à c+5,4q ; agrandi à 200 px de haut, noir et blanc (seuil d'Otsu), Tesseract psm 6 ;
  - sinon : lecture de toute la zone centrale (Otsu, psm 11) ;
  - n'accepte qu'un nombre de 9 chiffres en 400… ou 0… ;
  - enregistrement **seulement si 2 lectures identiques de suite** ; ligne marquée « lu (texte) ».
- La lecture OCR de la **référence** a été testée et n'est pas fiable (police étroite) : ne pas l'activer. La référence vient du QR ou de SAP.
- Anti-doublon, Annuler le dernier, Tout effacer, saisie manuelle possible (marquée « saisi »).
- Export CSV (séparateur `;`, BOM UTF-8) :
  - sans emplacement : `Reference;N_Galia;Source;Heure;Operateur`
  - avec emplacement : `Emplacement;Reference;N_Galia;Source;Heure;Operateur`
  - Source = QR / Texte / Saisi.
- Données gardées dans le navigateur (localStorage, clé `inv_galia_v1`).

Onglet **Rapport d'écarts** :
- Entrées : scans de l'appareil ou un ou plusieurs CSV (un par Zebra) + export SAP (.xlsx, .csv, .txt).
- Détection automatique des colonnes SAP (N° Galia/HU, Référence, Emplacement), modifiable.
- Statuts : **OK**, **Manquant** (dans SAP, pas scanné), **Absent de SAP** (scanné, inconnu dans SAP), **Mauvais emplacement** (seulement si « Comparer aussi les emplacements »).
- Fiabilité % = OK ÷ (OK + Mauvais empl. + Manquant). Export / copie du rapport en CSV.

## Tests automatiques

- `tests/harness.js` : sert `index.html` en local, remplace les CDN par `tests/node_modules`, caméra factice (vidéo portrait avec un QR Galia).
- Lancer : `cd tests && npm install && npm test` (Playwright et ffmpeg requis). Un navigateur par test, fermé après chaque test.

## Points ouverts

- Pas encore testé avec un **vrai export SAP** : à valider (nom exact de la colonne HU, zéros en tête).
- Contenu du QR des **barres de rack** inconnu (utile seulement pour le mode avec emplacement).
- Vérifier sur le terrain la lecture auto du numéro (étiquettes DR50 abîmées, étiquettes vertes).

## Historique des versions

| Version | Changement |
|---|---|
| v1.0 | Scan Zebra + rapport d'écarts |
| v1.1 | Scan caméra iPhone + photo |
| v1.2 | Lecteur avancé (zxing), zoom, lecture de la référence |
| v1.3 | Codes parasites ignorés, liste compacte |
| v1.4 | Galia en S0… acceptés, comparaison sans zéros en tête |
| v1.5 | Mode avec/sans emplacement + lecture manuelle du numéro |
| v1.6 | Lecture automatique du numéro + pastille de version |
| v1.7 | OCR ciblé sous le QR référence ; mode sans emplacement = Galia uniquement |
| v1.8 | Recherche des petits QR (zones agrandies), OCR pleine zone en noir et blanc si pas de QR référence |
| v2.9 | **Code admin** : demandé à l'entrée du mode admin ; seule l'empreinte SHA-256 (`'galia-inv:'+code`) est dans le code (`PIN_H`), jamais le code en clair (ni dans les tests) ; 5 essais puis blocage 1 minute (`inv_pin_lock`) ; déverrouillé pour la session (`sessionStorage inv_admin`). Protection simple côté téléphone, pas une vraie sécurité (pas de serveur) |
| v2.8 | **Mode admin** (bouton sur l'accueil) : n° d'inventaire `INV-AAAAMMJJ-XXX`, affectation de périmètres (shopstock › rack › demi-rack › module) par opérateur, refus d'un module déjà affecté à un autre, « 📤 Envoyer le lien » (menu Partager / copie) ; **lien opérateur** `#a=<base64url {i,dt,o,c:[{s,r,d,m}]}>` : l'opérateur ne voit que ses modules (`S.assign`), « Quitter cette affectation » ; n° d'inventaire dans le rapport et l'Excel. Consolidation des fichiers : version suivante |
| v2.7 | Mise en page : « ✅ Valider le module » (vert) à côté de « Démarrer / Arrêter le scan » en haut, fenêtre de validation juste en dessous ; « ↩ Annuler » à côté de « ⌨️ Saisir le n° à la main » ; mode léger **maintenu** jusqu'à l'arrêt de la caméra une fois activé (`nextLight`), pour éviter les allers-retours des téléphones à ~400 ms/image (Android d'Achraf : 411 ms) |
| v2.6 | Android : choix automatique de l'objectif arrière avec mise au point automatique quand la caméra par défaut a une mise au point fixe (`needProbe` / `pickCam`, choix mémorisé dans `S.camId` ; jamais sur iPhone qui n'indique pas sa mise au point) ; **mode léger** si > 400 ms par image (image analysée réduite à 720 px, lecture OCR toutes les 3 s) ; ligne « Mode léger » dans le diagnostic. Mesures du 01/12/2026 : iPhone 223–245 ms/image, Android Samsung 775 ms/image (« camera 2 », mise au point « manual ») |
| v2.5 | Sélection shopstock → rack → demi-rack → module (plans G, Z, A, C intégrés dans `SH` ; ABL = module unique ; on peut s'arrêter à n'importe quel niveau) ; scan **module par module** : « ✅ Valider le module » (comptage) → module suivant, écart → reprendre ou valider avec écart ; Annuler limité au module en cours ; rapport + Excel (feuille *Modules*, colonne *Module*) par module ; inventaires commencés avant v2.5 rattachés à un module unique |
| v2.4 | Temps de lecture par Galia (de la 1re image d'une nouvelle étiquette à la lecture ; moyenne/max dans le rapport, colonne Excel) ; réglages : validation automatique seule (envoi auto seulement si le code est complet, Entrée toujours possible) ; bouton « ⌨️ Saisir le n° à la main » ; bouton « Quitter l'inventaire » avec confirmation ; durée moyenne par Galia en X.XX s ; tests automatiques dans `tests/` (`cd tests && npm install && npm test`) |
| v2.3 | Diagnostic caméra enregistré à la clôture (`S.sess.diag`) et affiché dans le rapport + feuille Excel *Rapport* |
| v2.2 | Diagnostic caméra (temps par image, zoom possible, caméra utilisée, lectures directes / zone agrandie) affiché sur la caméra et dans Réglages, pour comprendre l'écart iPhone (~4 s/Galia) / Android (7–10 s/Galia) |
| v2.1 | Caméra : vidéo recadrée pour remplir la fenêtre (plus de bandes noires sur iPhone) et lecture limitée à la zone visible |
| v2.0 | Inventaire par rack + shopstock, Galia uniquement, caméra rectangulaire, clôture avec comptage manuel, rapport VALIDÉ / NON VALIDÉ, Excel Rapport + Galia |
| v1.9 | Focus iPhone : export Excel, statuts OK / NOK / Doublon (son + vibreur + affichage), nouvel écran, lampe, écran allumé ; SAP masqué ; Galia QR strict (S + 9 chiffres) |
