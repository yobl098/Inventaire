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
- **Priorité actuelle (v3.0)** : inventaire **par module** au téléphone (caméra), **N° Galia uniquement**, à plusieurs opérateurs (répartition par l'admin, lien par opérateur) puis **Excel consolidé** envoyé par mail. La partie **SAP est mise de côté** : l'onglet « Rapport d'écarts » est masqué (`<nav class="hide">`), son code est conservé pour plus tard.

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

## Fonctionnement de l'app (état actuel : v6.10)

### Écrans (`view()` : `start` / `admin` / `scan` / `rep`)

| Écran | Contenu |
|---|---|
| **Accueil – mode libre** | Opérateur · Shopstock (Découpe · AMS · ABL · ZUND · Glaçage) · Rack / Demi-rack / Module (listes, chaque niveau peut rester « Tous ») **ou plan interactif** (toucher rack / côté / modules, zoom ➖ / ➕) → « ▶ Commencer » |
| **Accueil – inventaire assigné** | Ouvert par un lien admin (`#a=…`) : « 📋 Inventaire assigné : <opérateur> · <INV> · N modules » ; seuls ses modules ; « Quitter cette affectation » revient au mode libre |
| **Mode admin** (bouton sur l'accueil, **code admin** demandé) | N° `INV-AAAAMMJJ-XXX` ; affectation de périmètres par opérateur (module déjà affecté à un autre = refusé) ; « 📤 Envoyer le lien » ; **Consolidation** : import des Excel opérateurs (cumulatif) → contrôles → « ⬇ Excel consolidé » |
| **Scan** | Bandeau shopstock · périmètre · « Module x / N » ; bloc jaune « Module en cours » ; « 📷 Démarrer / ⏹ Arrêter le scan » + « ✅ Valider le module » ; caméra 4:3 ; « ⌨️ Saisir le n° à la main » + « ↩ Annuler » (module en cours seulement) ; compteurs Galia OK / NOK / Doublons / Durée ; « ✖ Quitter l'inventaire » |
| **Comptage d'un module** | Avant de scanner : nombre de boxes comptées (non modifiable) → « ▶ Commencer le module » |
| **Validation d'un module** | Compare scannés / comptés avant le scan : égal → module suivant ; écart → « 🔄 Refaire tout le module » (v6.10), « Reprendre le module » ou « Valider avec écart ». Dernier module validé → rapport |
| **Rapport** | VALIDÉ si tous les modules sont validés sans écart ; n° d'inventaire, périmètre, modules validés, durées (moyenne par Galia en X.XX s), temps de lecture moyen / max, diagnostic caméra, détail par module ; 📤 Envoyer le rapport, Reprendre, Nouvel inventaire |

### Données et règles

- Plans d'adresses dans `SH` (rack → [modules côté 1, côté 2]) ; module = `<rack><côté>-<lettre rack><NN>` ; ZZ sans côté (`ZZ-Z01…07`) ; ABL = un seul module `ABL`.
- Session : `S.sess = {shop, rack (libellé du périmètre), op, inv, start, end, man, mods:[{id, st: todo|ok|ecart, man}], cur, diag}` ; chaque scan porte `e` = module, `rt` = temps de lecture (ms, caméra seulement).
- Statuts de scan : **OK** = Galia lu (QR, texte ou saisi) ; **NOK** = étiquette vue sans Galia lisible pendant 4 s (rien n'est enregistré) ; **DOUBLON** = Galia déjà scanné dans l'inventaire.
- Excel opérateur : *Rapport* (dont « Inventaire n° », diagnostic, détail par module), *Galia* (N° Galia en texte, Shopstock, Module, Source, Date, Heure, Opérateur, Temps lecture), *Modules*. Nom : `inventaire_<INV>_<opérateur>_<date>.xlsx` (ou `<shopstock>_<périmètre>` en mode libre).
- Excel consolidé : *Synthèse*, *Modules* (tous les modules attendus), *Galia* (avec opérateur), *Anomalies* (module manquant / non validé / écart / hors périmètre / doublon entre modules / fichier refusé). VALIDÉ seulement si tous les modules sont reçus et validés sans écart, sans doublon ni fichier refusé.
- Saisie : validation automatique seule (envoi auto quand le code est complet, Entrée aussi) ; champ en clavier numérique.
- Caméra : vidéo recadrée « cover » et analyse limitée à la zone visible (`grab()`) ; Android : objectif à mise au point automatique choisi si l'objectif par défaut est à mise au point fixe (`S.camId`) ; **mode léger** (> 400 ms/image : image 720 px, OCR toutes les 3 s), maintenu jusqu'à l'arrêt de la caméra.
- Stockage : `localStorage` `inv_galia_v1` (S), `sessionStorage` `inv_admin` (admin déverrouillé). Partie SAP (onglet « Rapport d'écarts ») masquée, code conservé.

### Détails techniques hérités (caméra, signaux, OCR)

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

## Inventaire en ligne : Firebase (v4.0)

| Élément | Valeur |
|---|---|
| Compte Google propriétaire | `inventaire.galia.sale@gmail.com` (dédié à l'app) |
| Projet | `inventaire-galia`, offre **Spark gratuite** (ne pas passer en Blaze) |
| Firestore | base `(default)`, édition Standard, **europe-west1**, mode production, pas de sauvegardes |
| Authentication | **Anonymous** (opérateurs) + **Email/Password** (admin `inventaire.galia.sale@gmail.com`, mot de passe connu de Younes seulement) |
| UID admin | `lbQJ1uPwDudOvtSn7WO5BsUlWbe2` (dans `firestore.rules`) |
| SDK | `https://www.gstatic.com/firebasejs/13.4.0/firebase-{app,auth,firestore}.js`, import dynamique seulement quand on utilise le mode en ligne (`fbase()`) ; cache persistant (hors ligne) |
| Règles d'accès | `firestore.rules` à la racine : **à recoller dans Firebase (Firestore › Rules › Publish) à chaque modification** |

Configuration web (publique, la protection vient des règles) : constante `FBC` dans `index.html`.

Données :

| Chemin | Contenu | Qui écrit |
|---|---|---|
| `inv/{id}` (id = `INV-AAAAMMJJ-XXX-` + clé secrète de 12 caractères) | `no, dt, mode: libre/reparti, mods[], ops{nom: [modules]}, shops[], open, by` | admin seulement (lister aussi) |
| `inv/{id}/m/{module}` | verrou : `op, uid, st: encours/ok/ecart, pre, n, t0, t1` | création par l'opérateur (module du périmètre ; en réparti, module de son nom), mise à jour par son propriétaire, suppression (libérer) par l'admin |
| `inv/{id}/u/{uid}` | présence : `op` (lien : User 1…), `nm` (nom tapé) | l'opérateur lui-même (son uid) ; lu en direct par l'admin |
| `inv/{id}/d/{uid}-{n}` | **journal d'analyse** (v4.4) : `uid, op, nm, ev[] (≤ 200), dv (diagnostic caméra), ua, ct (heure du téléphone), t (heure serveur), v` | créé une fois par le téléphone, lu seulement par l'admin |
| `inv/{id}/g/{galia sans zéros}` | `g, e (module), op, uid, src, rt, t` | création seulement (un 2e scan du même Galia = refusé → DOUBLON), suppression par son auteur (Annuler) ou l'admin |

Fonctionnement :
- **Admin** (mode admin, code 1212 puis carte « ☁️ Inventaire en ligne ») : connexion e-mail / mot de passe ; mode **🔓 Libre** (périmètre sans opérateur, ligne `Libre (tous)`, un seul lien) ou **📋 Réparti** (un lien par opérateur) ; « ☁️ Publier » / « Mettre à jour » (`S.adm.on = {id, mode, sig}`, avertissement si la répartition a changé) ; liens `#o=<id>` (libre) ou `#o=<id>~<nom base64url>` (réparti) ; **Suivi en ligne** en direct (à faire / en cours / validés / écarts, Galia des modules validés), « 🔓 Libérer » (efface le verrou et les Galia du module), « 🔒 Clôturer » (`open: false`).
- **v4.1 – User 1, User 2…** : en Réparti en ligne, le champ opérateur de l'admin se remplit tout seul avec le prochain `User N` (`nextUser`, modifiable). L'opérateur qui ouvre son lien (« Vous êtes User 1 ») **doit taper son nom** ; session : `slot` = User 1 (utilisé dans la base et les règles), `nm` = nom, `op` affiché = « Tarik (User 1) ». Le nom est écrit dans `u/{uid}` (`presence()`) et apparaît chez l'admin dans la répartition (« User 1 · 👤 Tarik », sinon « en attente du nom ») et dans le suivi (« GB1-B01 · User 1 (Tarik) »). En Libre, la ligne « Libre (tous) » liste les noms connectés. Messages de doublon / module pris avec le nom (`nm`).
- **v4.2** : dans « Suivi en ligne », **plan en direct** (`#a-splan`, gris à faire, jaune en cours, vert validé, rouge écart, hors périmètre grisé) et **« ⬇ Excel consolidé (depuis la base) »** (`#a-oxls`, lit `g` + le dernier état des modules `ML` + les noms `PRES`) : feuilles *Synthèse* (Source = base en ligne, mode, opérateurs, compteurs, VALIDÉ / NON VALIDÉ), *Modules* (prévu pour, scanné par, statut, scannés, comptés, écart), *Galia* (opérateur « User 1 (Tarik) », date, heure, temps de lecture), *Anomalies* (non commencé / en cours / écart / hors périmètre). « 📤 Envoyer le lien » **bloqué** tant que l'inventaire n'est pas publié ou que la répartition a changé sans « Mettre à jour » (`admSig`). Rapport opérateur en ligne : « ☁️ Vos scans sont déjà dans la base… l'envoi du rapport est facultatif ».
- **v4.3 – reprise** : au démarrage d'un inventaire en ligne, `restoreMine()` relit dans la base les modules (`m`, `op` = même User / même nom) et les Galia (`g`) déjà faits : modules validés **sautés** (Réparti) ou ajoutés (Libre), scans restaurés (doublon local si on les rescanne), message « ☁️ n modules déjà validés retrouvés ». Réparti : un module **en cours** du même lien peut être repris depuis un autre navigateur / téléphone (transaction `lockMod` : reprise du verrou, nouvelle règle d'accès). Réparti sans réseau : « Commencer le module » marche quand même, la réservation part au retour du réseau (`queueLock`). Message d'erreur réseau : si le téléphone se croit en ligne → « Base inaccessible : coupez le Wi-Fi et utilisez la 4G » (`netMsg`, cas du Wi-Fi de l'usine qui bloque Firebase).
- **v4.4 – journal d'analyse** : `ev(k, o)` note chaque événement `{t, k, m (module), …}` dans `S.sess.la` (tout, feuille Excel opérateur **Journal**) et, en ligne, dans `S.lg` (envoyé par lots `flushLog()` : à chaque module validé, arrêt caméra, fin, retour réseau, ou tous les 25 événements). Types : `show` (module affiché), `pre` (comptage), `scan` (g, src, rt, q = taille QR en px, w = largeur image, z = d direct / t zone agrandie, small), `dup` (by = moi ou nom, e0 = module d'origine), `nok`, `ecart`, `redo`, `end` (st, n, pre), `undo`, `manuel`, `cam` (on/off, ms, light…), `net`, `lockko`, `libere`, `fin`. Admin : **« 🧪 Fichier d'analyse »** dans le Suivi → `analyse_<INV>.json` (inventaire, répartition, modules, Galia, opérateurs, journaux avec `decalageHorloge_s`) à envoyer à Claude pour analyse. Écart : liste des Galia du module (`#clo-l`). **« 📏 Rapprochez-vous »** ajouté au message de scan quand le QR fait moins de 10 % de la largeur de l'image.
- **v4.5** : NOK en attente annulé quand le module est validé ou la caméra arrêtée (`clearTimeout(refT)` dans `finishMod` / `stopCam`, plus de faux NOK) ; caméra arrêtée au début de `finishMod` sans envoi séparé (`stopCam(1)`) → **1 lot de journal par module** ; « fin » noté seulement après confirmation ; liste d'écart : chaque Galia est un bouton (`data-rm`) qui le **retire** du module après confirmation (`undo` avec `via: 'liste'`), puis la validation est relancée.
- **v4.6 – suivi compact** : une fois l'inventaire publié, les cartes *Préparer*, *Répartition* et *Consolidation* sont **repliées** (`prepFold`, `S.adm.prepOpen`, bouton « ⚙️ Afficher la préparation ») et le **Suivi** passe en haut ; barre repliée = boutons « 📤 » d'envoi des liens (`#a-qlinks`). Suivi : compteurs, **tableau des opérateurs** (`drawOps` : modules validés / en cours, Galia, durée moyenne par module et par Galia depuis `t0` / `t1`, activité 🟢 actif < 5 min / 🟠 inactif depuis n min, rafraîchi toutes les 30 s ; activité = `u/{uid}.la`, écrite au plus 1 fois par minute pendant les scans et à chaque module validé, `alive()`), modules **en cours** + **3 derniers validés**, le reste dans « 📋 Tous les autres modules validés » replié, plan en direct replié. Opérateur : **zoom automatique ×2** après 2 QR petits de suite (`autoZoom`, si le téléphone le permet, retour ×1 si le QR dépasse 35 % de l'image) ; « Valider » avec 0 Galia scanné → confirmation.
- **v4.7 – Statut inventaire / Suivi live** : l'ancien « Suivi en ligne » est séparé en deux cartes. **📊 Statut inventaire** (`#a-statut`, `invState()` / `drawStatut()`) : badge coloré + barre de progression + compteurs + Excel / fichier d'analyse + Clôturer / Rouvrir. États : 📝 *Brouillon* (pas publié, bouton « ☁️ Publier » mis en avant) → 📤 *Publié · en attente* (aucun module commencé) → 🟡 *En cours* (n / N modules) ↔ ⏸ *En pause* (aucune activité depuis **5 min**, `PAUSE_MS`) → ✅ *Terminé · prêt à clôturer* (tous les modules ok / écart ; « Clôturer » mis en avant) → 🔒 *Clôturé* (✓ VALIDÉ si tout validé sans écart) ou 🔒 *Clôturé · incomplet* (✗ NON VALIDÉ). Clôture : **avertissement** (pas de blocage) s'il reste des modules en cours ou à faire ; écrit `open:false, closedAt` ; **🔓 Rouvrir** remet `open:true`. L'admin écoute le document `inv/{id}` (`INVD`). **📡 Suivi live** (`#a-suivi`) : opérateurs, modules en cours + 3 derniers validés, plan. Excel *Synthèse* : Statut, Début, Fin, Clôturé le. Opérateur : carte « 🔒 Inventaire clôturé » (bouton Commencer masqué) ; en mode Libre, « ✅ Inventaire terminé » quand plus aucun module n'est libre ni en cours.
- **Opérateur** (`S.online`) : carte « ☁️ Inventaire en ligne » ; libre : nom puis **plan de choix** (`#pick`, couleurs : gris libre, jaune à moi, bleu pris, vert validé, rouge écart, mis à jour en direct) → réservation par transaction (`lockMod`) → comptage → scan → validation → retour au plan ; « 🏁 Terminer mon inventaire » → rapport local + Excel (secours). Réparti : modules dans l'ordre, réservés au moment de « Commencer le module ».
- Chaque scan : vérification en ligne du doublon (1,5 s max, `remoteDup`) puis envoi (`onPut`) ; sans réseau, le scan est accepté et part au retour de la 4G (refus tardif → retiré et signalé DOUBLON) ; indicateur `☁️ synchronisé / n en attente / 📴 hors ligne`. La réservation d'un module exige le réseau.
- Module libéré par l'admin pendant le scan : le téléphone efface les scans du module et revient au choix (`released`).
- Limite connue : pas de compte par opérateur, un opérateur qui a un lien peut écrire au nom d'un autre opérateur du même inventaire.
- Le mode sans réseau (liens `#a=`, Excel par mail, consolidation par fichiers) reste disponible quand on ne publie pas.
- Prochaine version possible : historique des inventaires et fiabilité.

## Tests automatiques

- `tests/harness.js` : sert `index.html` en local, remplace les CDN par `tests/node_modules`, caméra factice (vidéo portrait avec un QR Galia).
- Lancer : `cd tests && npm install && npm test` (Playwright et ffmpeg requis). Un navigateur par test, fermé après chaque test.
- v4.0 → v4.4 : `v40`, `v42`, `v43`, `v44.test.js` ; v4.5 : `v45.test.js` (local) ; v4.6 : `v46.test.js` ; v4.7 : `v47.test.js` ; v4.9 : `v49.test.js` ; v5.0 : `v50.test.js` ; v5.2 : `v52.test.js` ; v5.3 : `v53.test.js` ; v5.4 : `v54.test.js` ; v5.8 : `v58.test.js` ; v6.0 : `v60.test.js` (local) ; v6.5 : `v65.test.js` ; v6.6 : `v66.test.js` ; v6.7 : `v67.test.js` ; v6.10 : `v68.test.js` (refaire le module) ; v6.9 : `v69.test.js` (aides communes dans `tests/emu.js`) démarrent l'**émulateur Firebase** (Auth + Firestore, Java requis, `tests/firebase.json`) avec les vraies règles (`firestore.rules` copié dans `tests/`), crée l'admin de test (UID admin, mot de passe de test) ; le SDK gstatic est servi depuis `tests/node_modules/firebase` ; option `openApp({emu:true})` ; accès de test `window.__on`.

## Points ouverts

- **V5 arabe** : textes choisis par les opérateurs = maquette ③ « mix » (arabe simple + mots de l'usine : موديل، بوكسات، سكان، OK / NOK) avec **الجرد remplacé par لانفونتير** ; image du classement en arabe : plus tard.

- Pas encore testé avec un **vrai export SAP** : à valider (nom exact de la colonne HU, zéros en tête).
- QR des **barres de rack** : texte imprimé `CH2-H04-N03` = rack + côté, module, niveau. **Les QR sont coupés à l'impression** (carré du bas à gauche tronqué, ~3 lignes sur 21) : illisibles par zxing / jsQR même recadrés (vérifié le 03/12 sur 7 photos). La v5.7 lit donc le **texte imprimé par OCR** (`ocrRack`) ; à réimprimer un jour avec le QR entier (marge en bas).
- Étiquette de **niveau de module** (exemple du 03/12, pas encore collée) : texte `AD2-D04-N01` (A = AMS, D2 = rack AD côté 2, D04 = module, N01 = niveau), **QR entier** qui contient `PTOAD2-D04-N01` (préfixe `PTO`) : lu par zxing, `rackMod` et `ocrRack` donnent bien `AD2-D04` (vérifié).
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
| v6.10 | **🔄 Refaire tout le module** remplace le recomptage de la v6.8 (choix de Younes : refaire le module plutôt que taper un nouveau comptage) : bouton dans la fenêtre d'écart (`#b-clo-rec`) → confirmation « Les n Galia scannés dans ce module seront effacés » → caméra arrêtée, scans du module effacés du téléphone **et de la base** (`onDel`), comptage remis à vide (`m.pre=null`, `prePut(id,null)`, `m.pre0` = 1er comptage, `m.rf` = nombre de reprises complètes, doublons du module remis à zéro) → carte de comptage, puis rescan complet (pas de faux doublon) ; journal `refait` (n, pre) ; message d'écart « Reprenez le module, refaites-le en entier ou validez avec écart » ; textes arabes ; test `v68.test.js` réécrit |
| v6.9 | **Plan en direct centré sur l'activité** (demande de Younes) : `centerBusy()` fait défiler chaque plan (`#a-splan .plan`) vers la zone qui contient le **plus de modules en cours** (fenêtre ≈ taille visible, moyenne des modules de la zone) ; **suivi automatique** (`SPAUTO`) à l'ouverture du plan et à chaque mise à jour, arrêté dès que l'admin touche / fait glisser le plan (« ✋ Plan déplacé à la main ») ; bouton **🎯** dans la barre du plan pour recentrer et reprendre le suivi ; recentrage après ➖ / ➕ ; ligne d'info `#spz-i` (« Centré sur la zone la plus active (n modules en cours) · suit l'activité ») ; test `v69.test.js` (`v66` : le défilement à la main reste gardé) |
| v6.8 | **🔢 Recompter en cas d'écart** (demande de Younes, suite au cas CL1-L10 du 03/12 : 13 comptées, 14 réelles, 10 min perdues) : bouton « 🔢 Recompter » dans la fenêtre d'écart (`#b-clo-rec`) → zone « Recompter les boxes » (`#rec`, `#reccnt`, `#b-rec-ok`) avec le comptage actuel et le nombre scanné ; même nombre → « comptage confirmé » ; nouveau nombre → `m.pre` remplacé (`m.pre0` = 1er comptage, `m.rc` = nombre de recomptages), envoyé dans la base (`prePut`), journal `recompte` (de, vers, n) puis validation relancée (égal → module validé) ; message d'écart « Recomptez, reprenez le module ou validez avec écart » ; textes arabes ; test `v68.test.js` |
| v6.7 | Leçons de l'**inventaire Découpe du 03/12** (INV-20261203-8U7 : 81/81 modules validés, 1 218 Galia, 6 opérateurs, 31 min) : **« Reprendre » en ligne** sans module en écart ne rouvre plus le dernier module **validé** (Libre : retour au plan ; Réparti : message « rien à reprendre ») — cas CL1-L11 rouvert puis rendu, 18 Galia effacés et module refait ; **faux « libéré »** juste après la validation corrigé (`freedDone` : libéré seulement si le verrou a disparu ou appartient à un autre téléphone ; 5 cas le 03/12, scans effacés du téléphone seulement) ; journal `libere` avec `id` du module, événement `reprise` ; **vérification doublon en ligne 800 ms max** au lieu de 1,5 s (`DUPW`, iPhone : 54 % des scans attendaient 1,5 s) et **temps de lecture sans l'attente réseau** (`wd` = attente notée à part) ; test `v67.test.js` |
| v6.6 | **Plans en direct : le défilement est gardé** (signalé par Younes : en glissant vers la droite d'un shopstock, le plan revenait à gauche à chaque mise à jour) : `keepScroll()` mémorise `scrollLeft` / `scrollTop` de chaque `.plan` avant le redessin et les remet après, pour le plan en direct de l'admin (`drawSPlan`) et le plan de choix de l'opérateur (`drawPick`) |
| v6.5 | **Suivi live : toucher un opérateur** (ligne du tableau `data-opr`, chevron ›, ligne surlignée) → panneau **« Modules de X · n »** (`#a-opan`, `OPSEL`) en haut de la liste avec tous ses modules (en cours, validés, écart) et leur bouton **🔓 Libérer** ; ✖ ou nouveau toucher = fermer ; test `v65.test.js` |
| v6.4 | **Classement : temps moyen par Galia** (demande de Younes, même chiffre que « s /Galia » du Suivi live = durée dans ses modules ÷ Galia, `sg` dans `rankData`) : ligne « ⏱ 0,6 s / Galia » sous chaque marche du podium, colonne **s/Galia** (bleue) dans le tableau, et « · x s/Galia » dans 📈 Rythme de l'équipe (durée totale ÷ Galia) |
| v6.3 | **Icônes du Suivi live** : en-tête 👥 (icône groupe), colonnes avec icônes (opérateur, modules, Galia, durée) ; chaque opérateur a un **avatar rond coloré avec ses initiales** (`ava`) et une **pastille d'état sous son nom** (`opst` : ● actif / ⏱ n min / ✓ fini / absent, la 5e colonne est supprimée : plus de débordement à droite) ; modules : **carré de couleur avec icône** (`mch` : sablier en cours, coche validé, triangle écart), nom du module en gras puis « opérateur · statut · 📦 n/compté » en dessous (`mrs`, texte inchangé pour les tests), bouton « Libérer » compact avec cadenas ouvert ; titres de sections avec icônes (sablier, horloge, liste) |
| v6.2 | **Icônes du Statut inventaire** : boutons avec icônes dessinées en SVG (`IC`, `icb()`) qui montrent le contenu : tableau vert avec flèche (Excel / Excel final), coupe (Classement), graphique + loupe (Analyse), cadenas fermé / ouvert (Clôturer / Rouvrir), nuage (Publier) ; compteurs en **4 tuiles** (`.stt` : point de couleur + gros chiffre + libellé : à faire / en cours / validés / écart) ; 📦 Galia, 🧩 modules, ⏱ durée dans le bandeau ; correctif : `.sact .hide` (les boutons cachés réapparaissaient avec `display:flex`) |
| v6.1 | **Statut inventaire (admin) réorganisé** (disposition A choisie par Younes) : verdict **✓ VALIDÉ / ✗ NON VALIDÉ en pastille dans le bandeau** (`.vpill`, plus de gros bloc `.vd` dans `#a-smsg`) ; barre de progression verte (ou rouge) une fois clôturé (invisible avant en mode sombre) ; boutons en **grille 2×2** (`.sact`) aux libellés courts : ⬇ Excel consolidé / Excel final · 🏆 Classement · 🧪 Analyse · 🔒 Clôturer / 🔓 Rouvrir ; « Clôturer » sur toute la largeur tant que le classement n'est pas disponible ; image du classement sous la grille |
| v6.0 | **Hors ligne : choisir le module suivant en scannant son étiquette** (demande de Younes, choix « entre deux modules ») : sur la carte de comptage (module pas encore commencé, `rkWait()`), bouton **« 📷 Scanner l'étiquette du module »** (`#pre-qr`, seulement hors ligne et s'il y a plusieurs modules) ; QR (`PTOAD2-D04-N01`), texte OCR (bande jaune) ou Zebra → `rackSeen` **saute à ce module** (`s.cur`, événement journal `saut` de / vers) s'il est dans la liste et à faire ; refus « ne fait pas partie de votre inventaire » / « déjà validé » ; module déjà commencé (comptage saisi ou scans) → alerte « bon module ? » comme avant ; bande « Étiquette ici » ; **OCR plus strict** : le niveau (`N02`) doit suivre le module dans le texte lu (sinon « GB1 NO2 » donnait GB1-B02, test du 03/12 sur 6 photos de barres : bande seule = 5/6 justes, 0 fausse ; QR des barres toujours illisibles car coupés) ; textes arabes |
| v5.9 | **Lecture de l'étiquette du rack** (aucune lecture réussie le 03/12, inventaire 83L) : en mode choix du module, le cadre jaune devient une **bande horizontale** « Texte du rack ici » (`.cam.rk`), l'OCR ne lit que cette bande, prise dans la **vidéo en pleine résolution** même en mode léger (`rackCrop`), en alternant psm 11 / 6 ; **texte lu affiché en direct** sur la caméra (« Lu : … » / « Lu : rien — rapprochez / redressez », `#camc`) ; chaque texte lu différent noté dans le journal (`rkocr`, `raw`, `id`, 30 max) pour l'analyse ; consigne « Mettez le texte du rack dans le cadre jaune » ; textes arabes |
| v5.8 | **Libérer un module validé** : le bouton « 🔓 Libérer » du Suivi live existe aussi pour les modules ✅ validés (confirmation « VALIDÉ par X (n Galia) ») ; côté opérateur, `freedDone()` (écoute des verrous `m`, hors cache) : un module que ce téléphone a validé (ok **ou écart**) et qui n'est plus validé dans la base (lue depuis le serveur, `OPMS`) → ses scans sont effacés du téléphone (plus de faux DOUBLON « par vous », plus de « Vous avez déjà validé » : cas CM2-M12 du 03/12, aussi vérifié au toucher du plan), Libre : il redevient libre sur le plan ; Réparti : remis « à faire » et repris (même si le rapport était affiché) ; `finishMod` passe au prochain module **à faire** (plus seulement le suivant) ; texte arabe ; pas de rack complet (choix de Younes) |
| v5.7 | **Étiquettes de rack** : QR coupés à l'impression → pendant le choix du module (caméra ouverte par « 📷 Scanner l'étiquette du rack »), **lecture OCR du texte** `GC2-C04-N02` toutes les 1,5 s (`rackOcr` dans `fullOcr`, Tesseract avec lettres + chiffres `RKWL`, `ocrRead(img, psm, wl)`), correction des confusions O/0, I/1, Z/2, T/1, A/4… et contrôle « lettre du module = 2e lettre du rack » + module existant (`ocrRack`) ; même détection non répétée pendant 10 s ; `rackMod` plus tolérant (séparateurs `/ .`, préfixe, numéro sur 1 chiffre) ; code lu non reconnu affiché (« QR lu : … module non reconnu », événement `qrinc`) |
| v5.6 | **Glaçage + Zund** : dans chaque rack, **demi-rack 2 à gauche, 1 à droite** (option `sr` ajoutée à `LAY['Glaçage']` et `LAY['ZUND']`) ; positions, décalages et numéros (décroissants) inchangés |
| v5.5 | **Plan Découpe** comme sur le terrain : racks de **CN à gauche à CA à droite**, dans chaque rack **demi-rack 2 à gauche, 1 à droite** (`LAY['Découpe'] = {v: CN…CA, sr: 1}`, option `sr` = côtés inversés dans `planHTML`) ; numéros de modules inchangés (01 en haut) |
| v5.4 | **Bandeau LIVE / hors ligne** (`#live`, `drawLive`, sous l'en-tête, sur tous les écrans opérateur, pas dans l'admin) : vert « 🟢 LIVE · INV-… · Créé par <nom> · JJ/MM/AAAA à HH:MM · mode · shopstock · ☁️ sync », gris « 📴 Mode hors ligne » ; admin : champ **« Créé par »** obligatoire avant publication (`#a-by`, mémorisé `inv_by`, écrit `cb` + `ct` = date de 1re publication dans `inv/{id}`, gardés dans `S.sess.on`) · **Choix du module par QR de la barre de rack** (mode Libre en ligne) : bouton « 📷 Scanner le QR du rack » sur le plan de choix (`#pick-qr`) ; `rackMod()` lit `CH2-H04-N03` → `CH2-H04` (niveau ignoré, tirets / espaces tolérés, module vérifié dans les plans `SH`), aussi par Zebra ; carte « 📍 Module détecté … ✅ Prendre ce module » (`#pick-qrr`), refus si hors inventaire / pris / terminé ; pendant un module, QR d'un autre module → alerte « êtes-vous devant le bon module ? » ; événement journal `rack` ; textes arabes |
| v5.3 | **Module 100 % doublons** : la règle « validation à 0 scan interdite » ne bloque plus un module où des boxes ont été lues en **doublon** (Galia déjà scanné dans un autre module) ; doublons du module notés (`m.dl`, `addDup`), listés dans la fenêtre d'écart (« 🟣 n doublons… par X dans Y ») → « Valider avec écart » ; base : `nd` dans `m/` ; admin : un tel module est un **écart** (pas « à refaire ») ; Excel consolidé : colonne *Doublons* + détail dans l'anomalie Écart ; textes arabes |
| v5.2 | Leçons de l'inventaire AMS complet du 03/12 + demandes de Younes : **un seul module réservé à la fois** en mode Libre (`pickMod` refuse si l'opérateur a déjà un module `encours`) ; bouton **« ↩ Changer de module (retour au plan) »** (`#b-chg`) qui **rend** le module (ses Galia et son verrou supprimés, nouvelle règle : l'opérateur peut supprimer son propre verrou `encours`) ; **lien rouvert sur le même téléphone = reprise du module en cours** avec son comptage (`pre` écrit dans `m/` par `prePut`, relu par `restoreMine`) ; **validation à 0 scan interdite** (plus de « valider avec écart » sans scan) ; **comptage > 30 → confirmation** ; **alerte « mauvais module ? »** après 3 doublons venant d'un même autre module (`wrongMod`) ; appui sur un module pris = message local (plus de réservation inutile) ; **Libérer** : alerte si l'opérateur est actif depuis moins de 2 min ; Statut : modules validés à 0 scan comptés « à refaire » (+ anomalie Excel « Module non scanné ») ; textes arabes ajoutés |
| v5.1 | **AMS** : dans **tous** les racks, demi-rack **2 en haut**, demi-rack **1 en bas** (AD, AG, AF, AE inversés pour s'aligner sur les autres) |
| v5.0 | **Écrans opérateur en arabe** (version « mix » choisie par les opérateurs, « لانفونتير ») : bouton **FR / ع** dans l'en-tête (`inv_lang` en localStorage, **arabe par défaut**, changement = rechargement) ; traduction à l'affichage par un `MutationObserver` sur `#v-start`, `#v-scan`, `#v-rep`, `#m-sent` (`AR_X` textes exacts, `AR_R` motifs avec valeurs, `arT`) + `confirm()` traduit ; sections en `dir=rtl`, plans gardés en LTR ; **admin, Excel, rapports exportés et classement restent en français** ; tests : `openApp({lang})` (français par défaut dans les tests), `v50.test.js` |
| v4.10 | Inventaire **clôturé** : durée affichée = début → **dernier module validé** (plus jusqu'à l'heure de clôture), avec les heures ; **Suivi live figé** (plus de compteur « inactif depuis X min », ✅ par opérateur, « suivi figé ») dès que l'inventaire est Terminé ou Clôturé ; badge Clôturé gris foncé (lisible en mode sombre) |
| v4.9 | **Glaçage + Zund** : mêmes positions que la v4.8, **numéros de modules décroissants de haut en bas** (`LAY.desc` : F06 en haut, F01 en bas ; Z07 au niveau de F06) ; AMS inchangé · **🏆 Classement de l'équipe** (Statut inventaire, quand Terminé ou Clôturé) : `rankData()` (par opérateur : Galia, durée = somme `t1 − t0` de ses modules, **Galia / min** sans pénalité, écarts, lecture moyenne depuis `g.rt`) → image PNG 800 px dessinée sur canvas (`rankPNG` : podium 🥇🥈🥉, tableau de **tous** les opérateurs avec durée, trophées ⚡ lecture la plus rapide · 📦 le plus de boxes · 🎯 zéro écart · 📈 rythme de l'équipe) → « 📤 Partager l'image » |
| v4.8 | **Plan Glaçage + Zund** comme sur le terrain (validé le 03/12) : de gauche à droite **ZZ, GF, GE, GD, GC, GB, GA** ; côté 1 puis 2 ; **demi-racks et nom du rack en dessous** (`LAY.bot`, `.pv.bot`) ; Z01 = F01 = E01, D/C/B/A décalés d'une case (`GZ_O`) donc **A01 au niveau de B01** et bas alignés (F06 = B05) ; ZZ grisé sur Glaçage, Glaçage grisé sur Zund |
| v4.7 | **Statut inventaire** (Brouillon, Publié, En cours, En pause > 5 min, Terminé, Clôturé / Clôturé incomplet avec verdict) avec barre de progression, clôture avec avertissement, **Rouvrir** ; **Suivi live** séparé ; écran opérateur « inventaire clôturé » ; statut dans l'Excel |
| v4.6 | **Suivi compact** (préparation repliée après publication, liens d'envoi dans la barre, tableau des opérateurs avec durée moyenne et activité, en cours + 3 derniers validés, reste replié) ; **zoom auto ×2** si QR petit ; confirmation si validation à 0 scan (suite à l'analyse AMS du 02/12) |
| v4.5 | Suite à l'analyse du journal (test ZUND du 02/12) : plus de **faux NOK** après la validation d'un module ; **retirer n'importe quel Galia** depuis la liste d'écart (cas de l'étiquette d'une box voisine) ; 1 lot de journal par module ; « fin » enregistré après confirmation |
| v4.4 | **Journal d'analyse** : chaque téléphone enregistre ses événements (scans avec taille du QR et temps de lecture, NOK, doublons, comptage, écarts, caméra, réseau) → feuille Excel *Journal* + envoi dans la base (`d/`, nouvelle règle d'accès) ; admin : « 🧪 Fichier d'analyse » (JSON à envoyer à Claude) ; liste des Galia du module en cas d'écart ; « 📏 Rapprochez-vous » si le QR est petit |
| v4.3 | **Reprise** : modules déjà validés relus dans la base au redémarrage (plus besoin de recommencer depuis le 1er module), Galia restaurés ; reprise d'un module en cours depuis un autre navigateur (même lien Réparti, règle d'accès à republier) ; Réparti sans réseau : réservation envoyée au retour du réseau ; message « coupez le Wi-Fi, utilisez la 4G » quand la base est inaccessible |
| v4.2 | Suivi en ligne : **plan coloré en direct** + **Excel consolidé en 1 clic depuis la base** (Synthèse, Modules, Galia, Anomalies, avec les noms) ; envoi des liens bloqué avant publication / mise à jour ; rapport opérateur en ligne : envoi facultatif |
| v4.1 | **User 1, User 2…** : en Réparti en ligne, l'admin affecte à des `User N` (numérotation automatique) ; l'opérateur tape son nom à l'ouverture du lien ; le nom s'affiche chez l'admin en direct (présence `u/{uid}`, nouvelle règle d'accès à republier) et dans le suivi / les doublons |
| v4.0 | **Inventaire en ligne (Firebase)** : connexion admin (e-mail / mot de passe), mode Libre (un lien, plan de choix en direct, verrou par transaction) ou Réparti (lien par opérateur, verrou au démarrage du module), scans envoyés en direct avec doublon entre téléphones, mode hors ligne (envoi au retour du réseau), suivi admin en direct, libérer un module, clôturer ; règles d'accès `firestore.rules` ; tests sur l'émulateur Firebase |
| v3.6 | **Répartition admin** : la sélection ne compte que les modules **encore libres** (`adMods` filtre `assignedMap`, `adAll` = sélection brute) ; compteur « → n modules libres · t déjà affectés » ; après « Affecter », listes remises à « Tous » (= modules libres restants), sélection vidée et nom de l'opérateur effacé ; toucher un rack / côté en partie affecté ne prend que ses modules libres (refus seulement si tout est pris) ; tous les modules affectés en bleu ; périmètre du lien toujours compressé depuis les modules libres (`compress`) |
| v3.5 | **Envoi sur Android** : Chrome Android refuse de partager un .xlsx (`navigator.canShare` faux) → le fichier est enregistré **une seule fois** (`lastDl`, clé = inventaire + scans + modules ; 2e appui = pas de nouveau téléchargement, bouton « ⬇ Enregistrer à nouveau ») et une carte `#m-sent` s'affiche : « Rapport enregistré dans Téléchargements », étapes pour joindre le fichier, boutons **📧 Gmail / Mail** (`mailto:` objet + résumé) et **💬 WhatsApp** (`wa.me/?text=`) ; iPhone inchangé (menu Partager avec le fichier) |
| v3.4 | **Comptage avant le scan** : à chaque module, l'opérateur tape le nombre de boxes **avant** de scanner (carte `#pre`, `m.pre`, non modifiable ensuite ; scan refusé tant qu'il n'est pas saisi ; boutons de scan masqués) ; « ✅ Valider le module » compare sans nouvelle saisie (égal → suivant, écart → reprendre / valider avec écart) ; caméra arrêtée au passage au module suivant ; « 📤 **Envoyer le rapport** » remplace « Exporter Excel » (menu Partager avec un texte résumé : n° d'inventaire, opérateur, verdict, modules, Galia) |
| v3.3 | Plans **fidèles aux schémas** (premier thème, adresses courtes) : contour sur chaque plan (`.box`) ; Glaçage : GA décalé d'une case vers le bas (`LAY.o`), ZZ affiché grisé non sélectionnable à droite de GF (`LAY.x`) ; Zund : Glaçage grisé à gauche de ZZ ; AMS en **L** (`.lgrid`, zones `z-tr/z-bl/z-br`), ordre des côtés du schéma, racks AL→AI (nom compris) décalés d'une case à droite (`.hk2.sh`, L01 au-dessus de H02) ; signature « Développé par B. Younes en collaboration avec Claude Code » sur l'accueil (`#credit`) ; icône de l'app (apple-touch-icon + favicon) |
| v3.2 | Listes et plan **synchronisés dans les deux sens** (`canon`) : un module / un côté / un rack touché sur le plan remplit les listes ; une sélection partielle affiche « Sélection sur le plan (n) » (option `__plan`) au niveau commun le plus fin (module, côté ou rack) ; idem dans l'admin |
| v3.1 | **Plan interactif** des shopstocks (accueil et admin) : toucher un module (coché / décoché), un côté (`data-d`) ou un rack (`data-r`) ; sélection libre non contiguë (`S.sel` / `AD.sel`), synchronisée avec les listes ; ordre de scan = ordre du plan ; zoom ➖ / ➕ (`S.pz`, 0.6–2.5) + pincement ; disposition `LAY` (Glaçage, Zund, Découpe en colonnes ; AMS en 3 zones horizontales) ; admin : modules déjà affectés à un autre en bleu, non cochables ; sélection compressée en périmètres rack / côté / module dans le lien |
| v3.0 | **Consolidation** (mode admin) : import des Excel opérateurs (cumulatif, le plus récent remplace), contrôles (module manquant / non validé / écart / hors périmètre / doublon entre modules / fichier d'un autre inventaire refusé), verdict, Excel consolidé *Synthèse · Modules · Galia · Anomalies* partagé par le menu Partager ; fichier opérateur nommé `inventaire_<INV>_<opérateur>_<date>.xlsx` ; `CLAUDE.md` remis à jour |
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
