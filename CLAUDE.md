# Inventaire Galia — contexte du projet

Application web (un seul fichier `index.html`) pour l'inventaire physique quotidien du magasin FORVIA de Salé.
Utilisateur : Younes (Master Scheduler & Digitalization Leader). Il travaille uniquement depuis un iPhone, sans PC.
Langue : toujours répondre en **français**, avec des tableaux quand c'est utile.

## Hébergement

- Dépôt : `yobl098/Inventaire` (branche `main`, fichier `index.html` à la racine).
- En ligne via GitHub Pages : https://yobl098.github.io/Inventaire/ (le **I** majuscule compte).
- **2 liens (v7.9)** : opérateurs = https://yobl098.github.io/Inventaire/ (pas de bouton « Mode admin ») ; admin = https://yobl098.github.io/Inventaire/?admin (admin ouvert tout de suite ; plus de code admin depuis la v7.11, protection = compte Firebase admin).
- Pas de build, pas de dépendances locales : tout est dans `index.html` (HTML + CSS + JS), plus `sw.js` (v7.12 : service worker pour l'app sans réseau, seul fichier à part avec `firestore.rules`).
- **Écran TV (v7.12)** : https://yobl098.github.io/Inventaire/?tv (dernier inventaire publié avec validation des entrées) ou `?tv=<id>` (bouton « 📺 Ouvrir l'écran TV du magasin » dans le Statut admin) ; v8.3 : 1 inventaire général multi-stock → vue plant, stock validé « ✅ VALIDÉ hh:mm » ; v8.2 : `?tv` suit tous les inventaires en cours ; v8.1 : 🏭 vue plant d'abord (plusieurs shopstocks), toucher un stock → son écran.
- Bibliothèques chargées depuis des CDN :
  - SheetJS `xlsx@0.18.5` (cdnjs) : lecture des exports SAP en .xlsx
  - `jsqr@1.4.0` (jsdelivr) : lecteur QR de secours
  - `zxing-wasm@1` puis `@2` (jsdelivr, import dynamique) : lecteur principal (QR, Micro QR, Data Matrix…)
  - `tesseract.js@5` (jsdelivr, chargé à la demande) : lecture du numéro imprimé (OCR)
  - `qrcode-generator@1.4.4` (jsdelivr, chargé à la demande) : QR du lien chez l'admin (v7.8)

## Deux modes de travail dans la même discussion (demande de Younes, 06/12/2026)

| | 💡 Mode Idées (par défaut) | 🛠️ Mode Code |
|---|---|---|
| Quand | Toute nouvelle idée ou demande (« idée », « et si… », « propose », « simule ») | Seulement après « OK tu lances », « go » ou « fais la vX.Y » |
| Ce que fait Claude | Questions, options en tableau avec recommandation, maquettes en image, simulations | Code, tests, version, demande de fusion (compétence `nouvelle-version`) |
| Interdit | Modifier l'app, committer | Ajouter une idée non validée sans demander |
| Fin | **Fiche de version** courte : n°, ce qui change, ce qui est refusé | Le lien unique de fusion |

- « stop » ou « attends » : retour au 💡 Mode Idées, rien n'est poussé.
- Chaque réponse commence par **💡** ou **🛠️** pour montrer le mode.
- **Maquette en image à chaque réponse** (demande de Younes, 06/12/2026) ; les **questions critiques** se posent en **maquettes A / B côte à côte**, avec très peu de texte.

## Branche de travail (demande de Younes, 04/12/2026)

- Ne jamais pousser sur `main` : pousser sur une branche **nommée comme la version** qu'elle apporte (`v7.3`, `v7.4`…), puis **créer moi-même la demande de fusion** (API REST : `gh api repos/yobl098/Inventaire/pulls -f title=… -f head=vX.Y -f base=main -f body=…`) ; Younes fusionne lui-même.
- **Toujours donner le même lien** (demande de Younes, 05/12/2026) : https://github.com/yobl098/Inventaire/pulls → ouvrir la demande → « Merge pull request » → « Confirm merge ». Ne plus donner de lien `pull/new/…` (un lien différent à chaque fois). La fusion directe par Claude est refusée par l'environnement.
- Si plusieurs versions s'enchaînent avant la fusion, renommer la branche pour qu'elle porte la **dernière** version (nouvelle branche poussée, l'ancienne supprimée).
- L'ancienne branche `v5.8-liberer` n'est plus utilisée.

## Règle de version (obligatoire)

- La version est affichée dans une pastille à côté du titre : `<span class="ver" id="ver">vX.Y · JJ/MM/AAAA</span>`.
- **À chaque modification et à chaque demande de fusion, même de documentation seulement** (choix B de Younes, 06/12/2026), incrémenter la version (v1.8 → v1.9…), mettre la date du jour, et ajouter une ligne à l'historique ci-dessous.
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

## Fonctionnement de l'app (état actuel : v8.10)

### Écrans (`view()` : `start` / `admin` / `scan` / `rep`)

| Écran | Contenu |
|---|---|
| **Accueil – mode libre** | Opérateur · Shopstock (Découpe · AMS · ABL · ZUND · Glaçage) · Rack / Demi-rack / Module (listes, chaque niveau peut rester « Tous ») **ou plan interactif** (toucher rack / côté / modules, zoom ➖ / ➕) → « ▶ Commencer » |
| **Accueil – inventaire assigné** | Ouvert par un lien admin (`#a=…`) : « 📋 Inventaire assigné : <opérateur> · <INV> · N modules » ; seuls ses modules ; « Quitter cette affectation » revient au mode libre |
| **Mode admin** (lien `?admin` ; plus de code depuis la v7.11) | (v7.27) connexion sur 1 ligne « ✅ Connecté · 📂 n en cours ▾ · ⏏ » ; 📊 Statut seulement une fois publié ; **🧮 Simulateur** replié sous Nouvel inventaire (shopstocks, v7.30 : ⚙️ réglages par stock 🤖 Auto / ✏️ Personnalisé, v8.0 : 👷 opérateurs au total → ⭐ propositions Mixte / En même temps / En série, opérateurs ➖ ➕, début / 🎯 → fin, Firebase %, ⭐ meilleure config) ; (v7.26) une seule carte **🆕 Nouvel inventaire** en 3 étapes : ① shopstock + Libre / Réparti, ② périmètre (plan) + affectations en 1 ligne 🗑, ③ Créé par + 🎯 Finir avant côte à côte, ☁️ Publier · 📤 Lien · 📱 QR sur la même ligne ; N° `INV-AAAAMMJJ-HHMM-STOCK` (v8.2 ; v8.3 : plusieurs shopstocks = **1 inventaire général** `INV-AAAAMMJJ-HHMM`, validé stock par stock dans le Statut : 🔒 Valider <stock>, ⬇ Excel / 🧪 Analyse du stock) ; affectation de périmètres par opérateur (module déjà affecté à un autre = refusé ; v8.4 : plusieurs shopstocks choisis → layout plant, « Ajouter » = stocks entiers ; v8.5 : tout replié à l'ouverture, layout compris, carte compacte, 🎯 Finir avant OU ⏱ Durée ; v8.6 : 🔁 Comme hier, ⏏ clôture auto après 1 h sans scan) ; « 📤 Envoyer le lien » ; **Consolidation** : import des Excel opérateurs (cumulatif) → contrôles → « ⬇ Excel consolidé » |
| **Scan** | Bandeau shopstock · périmètre · « Module x / N » ; bloc jaune « Module en cours » ; « 📷 Démarrer / ⏹ Arrêter le scan » + « ✅ Valider le module » ; caméra 4:3 ; « ⌨️ Saisir le n° à la main » + « ↩ Annuler » (module en cours seulement) ; compteurs Galia OK / NOK / Doublons / Durée ; « ✖ Quitter l'inventaire » |
| **Comptage d'un module** | Avant de scanner : nombre de boxes comptées (non modifiable) → « ▶ Commencer le module » |
| **Validation d'un module** | Compare scannés / comptés avant le scan : égal → module suivant ; écart → « 🔄 Refaire tout le module » (v6.10), « Reprendre le module » ou « Valider avec écart ». Dernier module validé → rapport |
| **Rapport** | (v7.4) l'essentiel en haut : verdict, ⏱ Votre performance, 📈 Votre convergence, 🔍 Où part votre temps ; le tableau complet est dans « 📋 Détails » replié. VALIDÉ si tous les modules sont validés sans écart ; n° d'inventaire, périmètre, modules validés, durées (moyenne par Galia en X.XX s), temps de lecture moyen / max, diagnostic caméra, détail par module ; 📤 Envoyer le rapport, Reprendre, Nouvel inventaire |

### Données et règles

- Plans d'adresses dans `SH` (rack → [modules côté 1, côté 2] ; v8.1 : Découpe 379 modules, CN retiré, places vides `LAY.ph`) ; module = `<rack><côté>-<lettre rack><NN>` ; ZZ sans côté (`ZZ-Z01…07`) ; ABL = un module par PN (v8.10, `ABLF` : 18 PN, familles jaune / grise / bleue ; avant : un seul module `ABL`).
- Session : `S.sess = {shop, rack (libellé du périmètre), op, inv, start, end, man, mods:[{id, st: todo|ok|ecart, man}], cur, diag}` ; chaque scan porte `e` = module, `rt` = temps de lecture (ms, caméra seulement).
- Statuts de scan : **OK** = Galia lu (QR, texte ou saisi) ; **NOK** = étiquette vue sans Galia lisible pendant 4 s (rien n'est enregistré) ; **DOUBLON** = Galia déjà scanné dans l'inventaire.
- Excel opérateur : *Rapport* (dont « Inventaire n° », diagnostic, détail par module), *Galia* (N° Galia en texte, Shopstock, Module, Source, Date, Heure, Opérateur, Temps lecture), *Modules*. Nom : `inventaire_<INV>_<opérateur>_<date>.xlsx` (ou `<shopstock>_<périmètre>` en mode libre).
- Excel consolidé : *Synthèse*, *Modules* (tous les modules attendus), *Galia* (avec opérateur), *Anomalies* (module manquant / non validé / écart / hors périmètre / doublon entre modules / fichier refusé). VALIDÉ seulement si tous les modules sont reçus et validés sans écart, sans doublon ni fichier refusé.
- Saisie : validation automatique seule (envoi auto quand le code est complet, Entrée aussi) ; champ en clavier numérique.
- Caméra : vidéo recadrée « cover » et analyse limitée à la zone visible (`grab()`) ; Android : objectif à mise au point automatique choisi si l'objectif par défaut est à mise au point fixe (`S.camId`) ; **mode léger** (> 400 ms/image : image 720 px, OCR toutes les 3 s), maintenu jusqu'à l'arrêt de la caméra.
- Stockage : `localStorage` `inv_galia_v1` (S), `sessionStorage` `inv_admin` (admin déverrouillé) ; v7.24 : **IndexedDB `inv_kv`** sur les appareils admin (copies : `g:<id>` Galia, `d:<id>` journaux, `invl` liste des inventaires, `lb:<id>` étiquettes des inventaires clôturés). Partie SAP (onglet « Rapport d'écarts ») masquée, code conservé.

### Détails techniques hérités

Caméra (zones agrandies, zoom, mode léger), sons / vibreur / statuts OK-NOK-DOUBLON, OCR du numéro imprimé (zone sous le QR référence, Otsu, Tesseract), exports CSV / Excel des premières versions, onglet SAP masqué : voir **`HISTORIQUE.md`** (section « Détails techniques hérités »). Règle à retenir : **ne pas activer l'OCR de la référence** (pas fiable).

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
| `inv/{id}` (id = n° `INV-AAAAMMJJ-HHMM-STOCK-` (v8.2 ; avant : `INV-AAAAMMJJ-XXX-`) + clé secrète de 12 caractères) | `no, dt, mode: libre/reparti, mods[], ops{nom: [modules]}, shops[], open, by` ; v7.8 : `appr` (validation des entrées), `ok{uid: true}` (acceptés), `ko{uid: date}` (refusés) ; v7.25 : `obj` = 🎯 objectif de fin (ms), écrit à la publication ou ✏️ pendant l'inventaire ; v7.26 : `kr{v, n}` = s / Galia moyen des 5 derniers inventaires du même shopstock (pour l'écran TV) ; v8.3 : `vs{stock: ms}` = stocks validés (modules fermés aux opérateurs) | admin seulement (lister aussi) |
| `pub/live` (v7.8) | `l{<id inventaire>: {no, shops, mode, cb, ct, n, ops[], u{User N: nom}}}` : inventaires lancés affichés sur l'accueil des opérateurs (lu **sans connexion** par l'API REST) | admin (publier / clôturer / rouvrir) ; lecture libre |
| `inv/{id}/p/s` (v7.23) | **résumé du plan** : `s{<module>: {u: uid, s: e / o / x (en cours / validé / écart), nm, n, a: début, b: fin (ms, heure du téléphone)}}`, `k` = dernier module écrit ; créé vide par l'admin à la 1re publication ; suivi par les téléphones sur le plan de choix à la place de tous les verrous `m/` | l'opérateur (une seule entrée, la sienne, nommée par `k`) ; l'admin corrige les écarts de plus de 30 s (`pFix`) |
| `pub/q` (v7.22) | `d` (jour de quota, heure de Californie), `a{<appareil>: {r, w, t}}` : lectures / écritures mesurées sur chaque appareil admin (Excel, historique, analyses…) ; v7.24 : `i{<id inventaire>: {r, w, t}}` = somme des téléphones de l'inventaire (remplace `inv.fbq`) | admin |
| `inv/{id}/m/{module}` | verrou : `op, uid, st: encours/ok/ecart, pre, n, t0, t1` | création par l'opérateur (module du périmètre ; en réparti, module de son nom), mise à jour par son propriétaire, suppression (libérer) par l'admin |
| `inv/{id}/u/{uid}` | présence : `op` (lien : User 1…), `nm` (nom tapé) ; v7.8 : `jr` = demande d'entrée ; v7.22 : `fq{r, w}` (lectures / écritures mesurées par ce téléphone pour cet inventaire), `qx` (limite Firebase atteinte), `lk{t, e, c}` (réservation impossible) ; inventaire : `inv.fbq{r, w, t}` = somme écrite par l'admin | l'opérateur lui-même (son uid) ; lu en direct par l'admin |
| `inv/{id}/d/{uid}-{n}` | **journal d'analyse** (v4.4) : `uid, op, nm, ev[] (≤ 200), dv (diagnostic caméra), ua, ct (heure du téléphone), t (heure serveur), v` | créé une fois par le téléphone, lu seulement par l'admin |
| `inv/{id}/q/{module}` (v7.12) | **contrôle qualité** : `op, nm, uid, st: encours/ok, gl[] (Galia du contrôle), n, pre, t0, t1` ; seulement les modules de `inv.qc.mods` (`qc = {p, mods[], t}` écrit par l'admin), jamais par l'opérateur qui a fait le module | l'opérateur contrôleur (création / mise à jour / abandon si en cours), l'admin |
| `inv/{id}/g/{galia sans zéros}` | `g, e (module), op, uid, src, rt, t` | création seulement (un 2e scan du même Galia = refusé → DOUBLON), suppression par son auteur (Annuler) ou l'admin |

Fonctionnement : admin (lien `?admin`, connexion e-mail / mot de passe) → carte 🆕 Nouvel inventaire (Libre = 1 lien, Réparti = 1 lien par `User N`) → ☁️ Publier → 📊 Statut (tableau de bord, Clôturer / Rouvrir, Excel, 🧪 fichier d'analyse) + 📡 Suivi live (opérateurs, alertes, 🔓 Libérer) ; opérateur : plan de choix → confirmation du module (panneau) → comptage → scan (Galia envoyé tout de suite, refus = DOUBLON) → validation. **Détail version par version : `HISTORIQUE.md`** (section « Inventaire en ligne : fonctionnement détaillé »).

## Compétences Claude

| Compétence | Quand | Contenu |
|---|---|---|
| `nouvelle-version` | toute modification de l'app | liste de contrôle d'une livraison (`.claude/skills/nouvelle-version/SKILL.md`) |
| `analyse-inventaire` | Younes envoie un `analyse_<INV>.json` | `node .claude/skills/analyse-inventaire/scripts/rapport.js <json> [--hist h.json] [--notes n.json] --out r.png` → image du rapport |
| `economie` | à chaque tâche (06/12/2026) | moins de tokens sans toucher à la qualité : chercher au lieu de tout lire, tests ciblés puis suite complète 1 fois, maquettes réutilisées, `HISTORIQUE.md` lu seulement si besoin (`.claude/skills/economie/SKILL.md`) |

## Tests automatiques

- `tests/harness.js` : sert `index.html` en local, remplace les CDN par `tests/node_modules`, caméra factice (vidéo portrait avec un QR Galia).
- Un test par version : `tests/vXY.test.js` (en ligne : aides `tests/emu.js`, **émulateur Firebase** Auth + Firestore, Java requis, `tests/firebase.json`, vraies règles copiées dans `tests/`, admin de test, SDK gstatic servi depuis `tests/node_modules/firebase`, `openApp({emu:true})`, accès `window.__on` ; les anciens tests ouvrent les cartes repliées avec `window.__allOpen`). Liste complète par version : `HISTORIQUE.md`.
- Dernières versions : v8.10 : `v810.test.js` (ABL en 18 modules PN, familles, panneau du PN, simulateur) ; v8.9 : `v89.test.js` (temps actif, alertes TV, records, CQ d'office, panneaux à réimprimer, historique par module, analyse admin) ; v8.8 : `v88.test.js` (Refaire + raison, écart autorisé par l'admin, heure du serveur, téléphone lent, module suivant sans appui, accord auto, top départ, renfort, envois en attente, pastille Firebase) ; v8.7 : `v87.test.js` (veille, OCR, pause 60 s, écran sombre, arabe) ; v8.6 : `v86.test.js` (Comme hier, clôture auto, durée du simulateur) ; v8.5 : `v85.test.js` (admin replié, carte compacte, 🎯 Durée) ; v8.4 : `v84.test.js` (plusieurs shopstocks, layout plant, tout replié) ; v8.3 : `v83.test.js` (inventaire général, choix du stock, validation, Excel par stock, TV, fiche arabe) ; v8.2 : `v82.test.js` (1 inventaire par shopstock, TV multi, pastille, 🔄) ; v8.1 : `v81.test.js` (CN retiré, écran TV plant → stock) ; v8.0 : `v80.test.js` (opérateurs au total, propositions) ; v7.30 : `v730.test.js` (simulateur Auto / Personnalisé).
- Relevé des erreurs JS (v8.0) : `ERRLOG=<fichier> npm test` écrit chaque erreur de page et erreur console dans le fichier.

## Points ouverts

- **🧮 Simulateur d'inventaire** (06/12/2026) : bilan complet, données, décisions et cible dans **`SIMULATEUR.md`** (images dans `docs/simulateur/`).
- **Reprise d'une discussion** : lire aussi `BILAN.md` (état au dernier jour de travail : versions en attente de fusion, incidents, à faire).

- **V5 arabe** : textes choisis par les opérateurs = maquette ③ « mix » (arabe simple + mots de l'usine : موديل، بوكسات، سكان، OK / NOK) avec **الجرد remplacé par لانفونتير** ; image du classement en arabe : plus tard.

- Pas encore testé avec un **vrai export SAP** : à valider (nom exact de la colonne HU, zéros en tête).
- QR des **barres de rack** : texte imprimé `CH2-H04-N03` = rack + côté, module, niveau. **Les QR sont coupés à l'impression** (carré du bas à gauche tronqué, ~3 lignes sur 21) : illisibles par zxing / jsQR même recadrés (vérifié le 03/12 sur 7 photos). La v5.7 lit donc le **texte imprimé par OCR** (`ocrRack`) ; à réimprimer un jour avec le QR entier (marge en bas).
- **Panneaux de module** (v7.2) : panneau A5 imprimé avec le nom du module et un QR qui contient exactement le module (`GB1-B03`), posé sur chaque module ; lu par zxing / jsQR et `rackMod`.
- Étiquette de **niveau de module** (exemple du 03/12, pas encore collée) : texte `AD2-D04-N01` (A = AMS, D2 = rack AD côté 2, D04 = module, N01 = niveau), **QR entier** qui contient `PTOAD2-D04-N01` (préfixe `PTO`) : lu par zxing, `rackMod` et `ocrRack` donnent bien `AD2-D04` (vérifié).
- Vérifier sur le terrain la lecture auto du numéro (étiquettes DR50 abîmées, étiquettes vertes).

## Historique des versions (3 dernières)

**Historique complet depuis la v1.0 : `HISTORIQUE.md`.** À chaque version : ajouter la ligne ici en haut **et** dans `HISTORIQUE.md`, puis retirer d'ici la plus ancienne (garder 3 lignes).

| Version | Changement |
|---|---|
| v8.10 | **🟤 ABL découpé en modules PN** (demande de Younes, 07/12/2026 : « pour ABL je veux créer des modules, chaque module est un PN » ; choix A+B, liste = sa photo, couleurs = familles) · `ABLF` : 18 PN en 3 familles 🟨 Jaune (14 : 2921… / 3653…) · ⬜ Grise (417335104ABL, 417335204ABL) · 🟦 Bleue (91D2537408X08ABL, 91D2537407X07ABL) ; `allMods('ABL')` = 1 module par PN (`rk` = `dr` = famille) ; plan ABL en familles (`.pz.abl`, `.abf`, `.m.pn`, toucher le titre = toute la famille) ; listes famille / PN visibles ; libellé « ABL jaune » ; **panneau du PN** lu par `rackMod` (QR = exactement le PN ; Galia, référence `_KZ` ignorés) ; `modPos` connaît les PN (module le plus proche) ; admin 🖨️ « Imprimer les panneaux PN ABL (A5) » (`#a-ablp` → `rpPrint`, texte adapté à la longueur) ; simulateur : `GPM.ABL` = 17 Galia / PN, ABL reste « à part » en Mixte (`SOLO`) · anciens inventaires avec le module « ABL » : historique conservé mais plus relié au plan · règles Firebase **inchangées** · `sw.js` : cache `galia-v8.10` · `window.__abl1` = ancien module unique (harness, anciens tests), `window.__abl` · test `v810.test.js` |
| v8.9 | **🧪 Analyse : 7 améliorations validées une par une avec maquette** (demande de Younes, 07/12/2026 : « juste après stabilise 8.8 passer à 8.9 directement ») · **⑮ ⏱ temps actif** : plus de 3 min sans scan ni action = non actif, retiré du s / Galia (Statut, classement, TV, historique, KPI TV `kr`) ; chrono et fin prévue = vraie durée ; heures des scans prises dans la copie locale des Galia (`GTM`, `gtSet`, `gtLoad`, `g:<id>`), sinon seuls les trous entre modules sont retirés (`modSegs`, `actUnion`, `modAct`, `teamAct`, `sgt`, `h.da`) ; historique recalculé pour les inventaires dont la copie existe · **③ 🔔 alertes sur l'écran TV** (choix A, prénoms oui) : bandeau rouge en bas `.tval` / `#tv-al` (🆘 aide · 🙋 dérogation · ⚠️ écarts · 🚪 demande d'entrée · 🐢 téléphone lent), disparaît sans alerte (`tvAlerts`) · **⑯ 🏆 records** du stock calculés par l'admin (temps actif, `recOf`, `REC_MIN` = 300 Galia sans écart) et écrits dans `inv.rec{t, o, f}` (équipe, opérateur, plus rapide) : carte `.tvrc`, « 🔥 Record en vue ! » (< +10 %), grand écran « 🎉 NOUVEAU RECORD » 30 s `.tvrec` (`tvRec`, `TVREC`) · **⑬ 🔎 contrôle qualité d'office** : case « 🔎 CQ » + % à la création (`#a-cqo`, `#a-cqop` → `inv.qco{p}`), interrupteur `#a-qco` ; l'appareil admin choisit ⚠️ écart autorisé · 📍 dérogation · ⚡ trop vite (< 3 s / Galia actif) · 🎲 tirage stable p % (`qcAutoList`, `qcAuto`, `qcHash`) → `inv.qc.r` (raison affichée) ; opérateur « 🔎 Il reste n modules à contrôler », le plus proche d'abord ; « 3 NOK ou plus » **non fait** (le NOK n'est pas enregistré par module) · **⑩ 🏷️ panneaux à réimprimer** (📈 Historique, `#a-mh`) : dérogations des 5 derniers inventaires du stock (🔴 4-5 · 🟠 3 · 🟡 2), ✅ Reposé (`inv_rpos`), 🖨️ panneaux A5 nom + QR (`rpData`, `rpPrint`) · **⑱ 🗺️ historique par module** : plan coloré par s / Galia actif moyen (🟩 < 5 · 🟨 5-8 · 🟥 > 8), ⚠️ top 3 (lents, refaits, dérogations / écarts), détail jour par jour + conclusion module / personne (`mhData`, `mhConcl`, `HM`) · **⑫ 🧪 analyse dans le Statut** (`#a-ana`, `drawAna`, `anaData`) : verdict, s / Galia actif vs les 5 derniers, opérateurs + niveau, où part le temps, problèmes, ✅ à faire · aucune lecture Firebase en plus · règles Firebase **inchangées** (champs écrits par l'admin dans `inv`) · `sw.js` : cache `galia-v8.9` · test `v89.test.js` |
| v8.8 | **🛠️ Terrain : 12 améliorations validées une par une avec maquette** (demande de Younes, 07/12/2026, « go » : v8.8 terrain puis v8.9 analyse) · **① ☁️ pastille Firebase recalée** sur la vraie console (lectures × 0,8, écritures × 1,12, `FQK`) et affichée « 📖 n % · ✍️ n % » ; **lectures par source** (`fq(r,w,c)`, `fqSrc` : écoute / lecture / règles × inventaire, plan, verrous, présence…) envoyées dans la présence (`u.fq.c`) et dans le 🧪 fichier d'analyse (`lecturesParSource`) ; couper la source la plus chère = après mesure au prochain inventaire · **② 🚦 top départ groupé** (Libre, case `#a-go` à la 1re publication → `inv.go`) : opérateurs « ⏳ Prêt · en attente du top départ » (`goWait`, `#pick-go`), admin « 👷 Prêts : n » + **🚦 TOP DÉPART** (`#a-gow`, `inv.gt`), puis 3-2-1 🟢 GO (bip, vibreur), retardataire = tout de suite ; bandeau TV `.tvgo` · **④ 🏁 renfort de fin** (inventaire général) : stock fini → carte « 🏁 Renfort demandé <stock> · n modules libres · rangées » ➡️ Aller / Non merci (`rfTarget`, `.rfc2`) ; admin « 🏁 Renfort de fin · 😴 Libres » + 🏁 Envoyer en renfort (`#a-rfw`, `inv.rf`) · **⑤ 🤖 accord automatique des dérogations** (`#a-dga`, `inv.dga`, éteint par défaut, l'appareil admin ouvert accepte tout de suite : `dgGrant`, `dgaRun`, `dgl.auto`, compteur par rangée et par opérateur) · **⑥ 🐞** opérateur refusé ou en attente d'accord retiré de la liste, du compte des actifs et de la TV (`presOk`, `presV`) · **⑦ 🐞** analyse d'un stock = ses opérateurs, leurs journaux et ses dérogations seulement · **⑧ 🕐 heure du serveur** : décalage mesuré à l'entrée (présence relue dans la copie locale, `skewSet`, `SKEW`), `Date.now()` recalé sur tout le téléphone ; ≥ 2 min = message à l'opérateur (Réglages → Date et heure) + « 🕐 −1 h corrigé » chez l'admin (`u.sk`) · **⑨ 🐢 téléphone lent** : > 0,8 s / image pendant 1 min (`SLOW`, `slowChk`) → carte 3 conseils (`#slowc`) + alerte admin (`u.slow`) · **⑭ ➡️ module suivant sans appui** (Libre) : la caméra reste allumée après « Valider » (`keep`), « 📷 scannez le panneau de X » (`.nxcam`), panneau QR / Zebra lu sur le plan = module pris tout de suite (OCR : bouton gardé) · **⑯b ⛔ plus de « Valider avec écart »** : reprendre ou refaire ; boxe sans Galia lisible → « 🙋 appeler l'admin » (`#b-clo-adm`, aide `nogalia`) → admin **✅ Autoriser l'écart** (raison obligatoire, verrou `ea`) → « ✅ Valider : écart autorisé » (`eaDraw`) ; Excel « Écart autorisé (raison) » · **⑯c 🔄 Refaire le module toujours visible** (`#b-redo`) avec **raison à choisir** (`#rfc` : comptage, boxe oubliée / en trop, autre module, mauvais module, Autre + texte) → verrou `rf`, `rfr`, Excel « Refait (raison) », ligne admin « 🔄 n » · **⑲ 📶 envois en attente** : bandeau jaune après 5 s (`pendDraw`, `#pendc`), vert « ✅ tout est envoyé », alerte en quittant · textes arabes · règles Firebase **inchangées** · `sw.js` : cache `galia-v8.8` · accès de test `window.__oldEcart`, `__noKeep` (harness : anciens tests), `__presOk`, `__rackSeen`, `__pendDraw`, `__phoneOff`, `__skew`, `__slowMs`, `__slowDur`, `__go`, `__goMs`, `__fqSrc` · test `v88.test.js` ; `v68`, `v725`, `v82` adaptés |
