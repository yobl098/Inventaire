# Upstream Cycle Count (ex-Inventaire Galia) — contexte du projet

Application web (un seul fichier `index.html`) pour l'inventaire physique quotidien du magasin FORVIA de Salé.
Utilisateur : Younes (Master Scheduler & Digitalization Leader). Il travaille uniquement depuis un iPhone, sans PC.
Langue : toujours répondre en **français**, avec des tableaux quand c'est utile.

## Hébergement

- Dépôt : `yobl098/Inventaire` (branche `main`, fichier `index.html` à la racine).
- En ligne via GitHub Pages : https://yobl098.github.io/Inventaire/ (le **I** majuscule compte).
- **2 liens (v7.9)** : opérateurs = https://yobl098.github.io/Inventaire/ (pas de bouton « Mode admin ») ; admin = https://yobl098.github.io/Inventaire/?admin (admin ouvert tout de suite ; plus de code admin depuis la v7.11, protection = compte Firebase admin).
- Pas de build, pas de dépendances locales : tout est dans `index.html` (HTML + CSS + JS), plus `sw.js` (v7.12 : service worker pour l'app sans réseau, seul fichier à part avec `firestore.rules`).
- **Écran TV (v7.12)** : https://yobl098.github.io/Inventaire/?tv (dernier inventaire publié avec validation des entrées) ou `?tv=<id>` (bouton « 📺 Ouvrir l'écran TV du magasin » dans le Statut admin) ; v8.3 : 1 inventaire général multi-stock → vue plant, stock validé « ✅ VALIDÉ hh:mm » ; v8.2 : `?tv` suit tous les inventaires en cours ; v13.0 : tout le magasin en cases d'abord (plusieurs shopstocks), toucher un stock → son écran, « Admin » → l'app admin (plan de l'usine retiré).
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
- **Comparaison avec SAP : la chaîne réelle** (expliquée par Younes, 11/12/2026, à garder très clair avant toute décision) :

  | Étape | Source | Contenu |
  |---|---|---|
  | ① | Inventaire (app) | **HU seulement** (N° Galia, module, heure) |
  | ② | **MES + WMS** (réseau interne, **confidentiel**) | HU → **PN + quantité** (+ statut, date) |
  | ③ | Excel au bureau | somme par **PN × storage location** |
  | ④ | **SAP** | PN + quantité **par storage location seulement : pas de HU** |

  → on ne peut **jamais** comparer l'inventaire avec SAP sans passer par MES + WMS ; l'écart se lit **en quantité par PN**, pas par HU. L'app s'arrête à l'Excel des HU ; ② ③ ④ se font **hors app**, dans l'Excel Statut Galia du bureau (choix B obligatoire). Un HU introuvable dans MES / WMS n'a pas de PN : à mettre à part avant la somme.
- **🎯 Objectif de l'app** (défini par Younes, 11/12/2026) :
  - **Niveau 1, chaque HU scanné** (app → MES + WMS) : détecter chaque **HU NOK** = statut MES **différent de Produced**, **ou mauvaise storage location** (SL du HU ≠ SL du shopstock scanné), **ou mauvais emplacement WMS** (≠ module scanné), **ou pas d'emplacement dans le WMS**. **HU OK** = Produced + bonne SL + bon emplacement WMS.
  - **Niveau 2, chaque PN** : on compare **Qté inventaire PN × SL** (tous les HU scannés, PN et Qté via MES / WMS, SL = celle du shopstock **où le HU a été scanné**) avec **Qté SAP PN × SL**.
  - **Démarche en 2 inventaires** : **inventaire 1** → corriger tous les HU NOK du niveau 1 (statut, SL, emplacement WMS) ; puis **inventaire 2** → comparer PN × SL avec SAP et corriger les écarts.
  - **Emplacement WMS** : au niveau (`GC1-C01-N02`) ; l'app ne note que le **module** (`GC1-C01`) → on compare le **début de l'emplacement WMS** (module) avec le module scanné ; le niveau (`-N02`) n'est pas contrôlé pour l'instant (étiquettes de niveau `PTO…` : voir Points ouverts).
  - **Libellés des défauts** (Younes, 11/12/2026) : statut MES ≠ Produced → **« Non déclaré »** ; autre SL → **« Transfert vers SL PRx »** (PRx = SL du shopstock où le HU a été scanné, là où il est physiquement) ; emplacement WMS ≠ module → **« Mauvais emplacement sur RCSoft »** ; pas d'emplacement dans le WMS → **« Non booké sur RCSoft »** (RCSoft = le WMS).
  - **Colonne « Action corrective »** (Younes, 11/12/2026) à côté des défauts, une action par défaut (phrases courtes depuis la v13.1 / Excel V8.3) : Non déclaré → « Déclarer sur MII » ; Transfert vers SL PRx → « Transférer la boxe de PRy à PRx » ; Mauvais emplacement sur RCSoft → « Libérer le HU de <emplacement RCSoft> et le booker sur <module scanné> » (v13.3 / V8.5 ; avant, sans l'ancien emplacement) ; Non booké sur RCSoft → « Booker sur RCSoft : <module scanné> ». Colonne **« Corrigé ? »** (☑ + date, à la main) gardée : le bandeau ⚠️ de la feuille Écarts PN ne compte que les HU NOK non corrigés.
  - Un HU NOK affiche **tous ses défauts** (Younes, 11/12/2026). Les anomalies du niveau 1 sont **corrigées réellement avant** la comparaison avec SAP (niveau 2).
- **Inventaire tournant (piste ⑩) écarté** (Younes, 11/12/2026) : un inventaire partiel ne donne que le niveau 1 (statut NOK, emplacement NOK), **pas l'écart vs SAP** ; Younes planifie avec la **fiabilité du stock** → on garde l'**inventaire complet** par SL, **à une fréquence X** (voir plus bas). **Fiabilité** (formule de Younes) : (Σ Qté inventaire PN × SL − Σ Qté SAP PN × SL) / total SAP ; **validé (Younes, 11/12/2026) : les 2** = écart net (formule de Younes, avec le signe) **+** écart absolu Σ |écart| par PN / total SAP (les + et − ne s'annulent pas), **+ Qté positive** (Σ des écarts > 0, surplus) **et Qté négative** (Σ des écarts < 0, manque), par SL. **Fréquence X = selon la fiabilité de la SL** (Younes, 11/12/2026) : 🔴 < 90 % → tous les jours · 🟠 90 à 98 % → 2× / semaine · 🟢 ≥ 98 % → 1× / semaine (seuils proposés par Claude, ajustables).
- **v13.4** : **🐞 9 bugs corrigés** : 2 inventaires de suite sans fermer l'app, box scannée juste avant « Module fini », 2e box même n° (photo) effacée avec son module, PIN toujours demandé (réseau coupé, lien, nouveau compte), date = jour de publication, Excel du contrôle juste, recomptage confirmé = VALIDÉ, inventaire rouvert pas reclôturé.
- **v13.3** : **📍 l'ancien emplacement RCSoft** est dit dans la mission (« Libérer le HU de CD1-D02-N01 et le booker sur CC1-C04 ») ; Excel du bureau **V8.5**.
- **v13.2** : **🔎 contrôle** : recomptage jamais donné à la même personne (nom comparé aussi), n° des boxes à chercher chez l'admin, pas de 100 % si un recomptage n'est pas fait ; message clair si le fichier missions n'a pas la fiabilité. Excel du bureau **V8.4** : **PR20 / PR30 entrent dans la courbe et dans l'app seulement si tous les shopstocks du magasin sont comptés dans le même inventaire** ; sinon « compté en partie » (Excel seulement), les boxes par shopstock sont toujours enregistrées.
- **v13.1** : **✏️ missions en une phrase courte** (« Déclarer sur MII », « Transférer la boxe de PR30 à PR20 », « Libérer le HU et le booker sur … », « Booker sur RCSoft : … »), sans étapes ; **MII** = le mot du terrain pour déclarer un HU ; Excel du bureau **V8.3** aux mêmes phrases.
- **v13.0** : **🟡 admin et écran TV en noir et jaune** : l'admin n'a qu'un seul bouton jaune à la fois (Préparer → Démarrer → Direct → Contrôler → Finir) ; rouge plein écran = quelqu'un attend une réponse ; bouton « Admin » sur la TV.
- **v12.0** : **📱 écran opérateur noir et jaune** : jaune = où je suis et où appuyer, vert = validé, rouge = problème, violet = déjà scanné / contrôle ; parcours Aller → Compter → Scanner → Module fini, le reste dans « Un problème ? ».
- **v11.4** : **📈 fiabilité automatique** : le fichier missions de l'Excel V8.2 apporte aussi l'audit par shopstock (boxes OK, 4 défauts) et PR20 / PR30 vs SAP ; tendance de chaque KPI ; l'admin ne tape plus rien ; en ligne (admin seulement, `adm/cfg`) des nombres de boxes et des totaux par SL, jamais de PN.
- **v11.3** : **🔧 missions** : les HU NOK trouvés par l'Excel du bureau sont donnés à **une personne**, guidée box par box ; en ligne seulement N° Galia, module, action (`PR20` / `PR30` pour un transfert, ancien emplacement RCSoft depuis la v13.3) et prénom, **jamais PN, quantité ni valeur** (accord de Younes, 23/12/2026) ; « C'est fait » = déclaré par la personne, l'app ne voit ni MES ni RCSoft : la preuve est l'inventaire suivant (🔁 dans l'Excel).
- **v11.2** : PIN de **4 ou 5 chiffres** (`pub/ops` : `l` = longueur).
- **v11.1** : **équipe** : ⑩ 👷 comptes opérateurs + PIN (`pub/ops`, empreinte seulement ; PIN à l'entrée et après une pause > 1 min) ; ⑨ 🔄 synchro des appareils admin (`adm/cfg`, `adm/hc-<id>`, Galia à la demande) ; ⑫ 🎓 entraînement (rien n'est envoyé ni compté). Fin de la série « next level ».
- **v11.0** : **fiabilité** : ① 🧭 module deviné (carte `inv/{id}/p/gm` du dernier inventaire) ; ② 📸 2e box avec le même n° prouvée par photo (`inv/{id}/x`, feuille « Galia en double ») ; ⑪ 📋 Copier pour Statut Galia.
- **v10.9** : Découpe **424 modules** (racks CN + CO1) ; **🚀 plan de départ conseillé** (propose, n'impose rien, vitesse par stock, `inv.pd`) ; renfort vers le stock le plus en retard ; 🔓 libérer les 2 modules + cause ; 🏆 classement dans le rapport en image. v11.0 et v11.1 : voir ci-dessus.
- **v10.8** : **ABL = rack `BL` 4 × 4** : 16 modules `BL1-L01` → `BL1-L16` (en lignes) à la place des 18 PN ; anciens inventaires ABL toujours lus.
- **v10.7** : non commencés = 0 Galia même avec un module ouvert ; % QR de l'historique **calculé tout seul** (une fois).
- **v10.6** : **📷 % de lecture QR** = KPI (🎯 95 %), gardé sur le téléphone + dans l'inventaire (calculé une seule fois) ; inventaires non commencés masqués + 🗑.
- **v10.5** : **🧮 simulateur refait** : une seule entrée (👷 opérateurs **ou** ⏱ durée), appris sur la présence réelle des 3 derniers inventaires (± 6 % sur la structure) ; 📉 régularité en % + 🐢 dans 🩺 Diagnostic (cartes).
- **v10.4** : **👷 vitesse moyenne de l'équipe** = indicateur principal (🎯 5 s ; l'ancien s / Galia équipe = 👥 cadence magasin) ; **🩺 Diagnostic** automatique à la clôture (☰ Analyse). 🚦 Démarrer ensemble et 🏁 Équilibrer la fin **refusés** (disponibilité des personnes).
- **v10.3** : niveau **💎 Élite < 4 s** (النخبة) ; notion **« écart » supprimée** (plus d'accord admin : scannés = comptés, sinon refaire) ; **design homogène** de l'admin.
- **v10.2** : app renommée **Upstream Cycle Count** ; admin en **cockpit** (barre ☰ + pages, étapes, « À faire maintenant », tableaux Stocks / Équipe).
- **v10.1** : plus de critère « trop vite » dans le choix des modules à contrôler (écart, dérogation, refait, puis tirage).
- **v10.0** : mode **Libre seulement** (Réparti retiré) ; 🚦 top départ **toujours actif** ; pas de clôture auto pendant le contrôle qualité.
- **v9.9** : contrôle qualité visible en inventaire général + ⏭ secours admin (valider sans les contrôles restants, raison).
- **v9.8** : 📈 dashboard fiabilité dans l'admin ; l'Excel calcule, Younes tape 4 chiffres par SL (fiabilité %, net %, Qté +, Qté −) ; gardés sur le téléphone (depuis la v11.1 copiés entre les appareils admin, `adm/cfg` ; depuis la v11.4 remplis par le fichier missions), pas sur la TV ; courbe d'évolution + 📅 prochain inventaire complet par SL selon la règle 🔴 / 🟠 / 🟢.
- **Storage locations SAP** (Younes, 11/12/2026) :

  | Storage location | Shopstocks |
  |---|---|
  | **PR20** | ABL · Glaçage · Découpe |
  | **PR30** | AMS · ZUND |
- **Priorité actuelle (v3.0)** : inventaire **par module** au téléphone (caméra), **N° Galia uniquement**, à plusieurs opérateurs (répartition par l'admin, lien par opérateur) puis **Excel consolidé** envoyé par mail. La partie **SAP est mise de côté** : l'onglet « Rapport d'écarts » est masqué (`<nav class="hide">`), son code est conservé pour plus tard.
- **ABL n'est pas géré par le WMS (RCSoft)** (Younes, 12/12/2026) : pas d'emplacement → les défauts « Mauvais emplacement sur RCSoft » et « Non booké sur RCSoft » **ne s'appliquent pas à ABL** (seulement statut MES et SL).
- **Export SAP = MB52** (photo de Younes, 12/12/2026) : colonnes `Numéro d'article` (PN, souvent un nombre, parfois du texte ex. `173003110A_02`) · `Désignation article` · `A utilisation` (Qté libre, peut être **négative**) · `Magasin` (SL : PR20 / PR30) · `Type d'article` (`COMP`, `SFIN`…) · `Val. utilis. libre` (valeur). Pas de HU. **Niveau 2 : seulement les lignes `SFIN`** (choix de Younes, 12/12/2026) : les `COMP` (moquette, non-tissé…) ne comptent ni dans l'écart ni dans le total SAP de la fiabilité.
- **Excel Statut Galia du bureau** (photo, 12/12/2026), feuille de synthèse par shopstock : Galia · ☑ OK · ⚠ Non déclaré · ⚠ Mauvais magasin · ⚠ Statut anormal · ? Introuvable · % OK · Source WMS · Source API (un Galia avec plusieurs anomalies compte dans chaque colonne). Inventaire général du 12/12 : 7 810 Galia, 7 774 OK, 7 non déclarés, 27 mauvais magasin, 2 statut anormal, 2 introuvables.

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

## Fonctionnement de l'app (état actuel : v13.4)

### Écrans (`view()` : `start` / `admin` / `home` (v9.0) / `scan` / `rep`)

> **v13.0 : admin et TV refaits en noir et jaune** (couche `U13` : `#a13` écran, `#sh13` fenêtre, `#to13` message, `kind13()` = écran en cours, `P13` = onglet ou page ; TV : `tvAll13`, `tvOne13`, `tvEnd13`) ; elle pilote l'ancien admin, caché, décrit ci-dessous. Une nouvelle alerte s'ajoute dans `alertList` **et** `al13`.
> **v12.0 : écrans opérateur refaits en noir et jaune** (couche `U12` : `#t12` bandeau, `#m12` écran noir, `#n12` compteur, `#f12` boutons, `#k12` clavier, `#sh12` fenêtre, `kind12()` = écran en cours) ; elle pilote les anciens boutons, cachés, décrits ci-dessous : ligne v12.0 de l'historique.
> v9.0 : interface opérateur refaite (1 écran = 1 action, 🏠 Home, étapes ①②③④) : voir la ligne v9.0 de l'historique ; le tableau ci-dessous décrit le contenu des écrans.

| Écran | Contenu |
|---|---|
| **Accueil – mode libre** | Opérateur · Shopstock (Découpe · AMS · ABL · ZUND · Glaçage) · Rack / Demi-rack / Module (listes, chaque niveau peut rester « Tous ») **ou plan interactif** (toucher rack / côté / modules, zoom ➖ / ➕) → « ▶ Commencer » |
| **Accueil – inventaire assigné** | Ouvert par un lien admin (`#a=…`) : « 📋 Inventaire assigné : <opérateur> · <INV> · N modules » ; seuls ses modules ; « Quitter cette affectation » revient au mode libre |
| **Mode admin** (lien `?admin` ; plus de code depuis la v7.11) | (v10.2) **cockpit** : barre ☰ + une page par entrée du menu (Cockpit · Nouvel inventaire · Contrôle · Missions · Historique · Fiabilité · Classement · Simulateur · Étiquettes · Consolidation · Firebase) ; (v7.27) connexion sur 1 ligne « ✅ Connecté · 📂 n en cours ▾ · ⏏ » ; 📊 Statut seulement une fois publié ; **🧮 Simulateur** replié sous Nouvel inventaire (shopstocks, v7.30 : ⚙️ réglages par stock 🤖 Auto / ✏️ Personnalisé (v8.14 : Auto relit l’historique tout seul, inventaires généraux compris), v8.0 : 👷 opérateurs au total → ⭐ propositions Mixte / En même temps / En série, opérateurs ➖ ➕, début / 🎯 → fin, Firebase %, ⭐ meilleure config) ; (v7.26) une seule carte **🆕 Nouvel inventaire** en 3 étapes : ① shopstock + Libre / Réparti, ② périmètre (plan) + affectations en 1 ligne 🗑, ③ Créé par + 🎯 Finir avant côte à côte, ☁️ Publier · 📤 Lien · 📱 QR sur la même ligne ; N° `INV-AAAAMMJJ-HHMM-STOCK` (v8.2 ; v8.3 : plusieurs shopstocks = **1 inventaire général** `INV-AAAAMMJJ-HHMM`, validé stock par stock dans le Statut : 🔒 Valider <stock>, ⬇ Excel / 🧪 Analyse du stock) ; affectation de périmètres par opérateur (module déjà affecté à un autre = refusé ; v8.4 : plusieurs shopstocks choisis → layout plant, « Ajouter » = stocks entiers ; v8.5 : tout replié à l'ouverture, layout compris, carte compacte, 🎯 Finir avant OU ⏱ Durée ; v8.6 : 🔁 Comme hier, ⏏ clôture auto après 1 h sans scan) ; « 📤 Envoyer le lien » ; **Consolidation** : import des Excel opérateurs (cumulatif) → contrôles → « ⬇ Excel consolidé » |
| **Scan** | Bandeau shopstock · périmètre · « Module x / N » ; bloc jaune « Module en cours » ; « 📷 Démarrer / ⏹ Arrêter le scan » + « ✅ Valider le module » ; caméra 4:3 ; « ⌨️ Saisir le n° à la main » + « ↩ Annuler » (module en cours seulement) ; compteurs Galia OK / NOK / Doublons / Durée ; « ✖ Quitter l'inventaire » |
| **Comptage d'un module** | Avant de scanner : nombre de boxes comptées (non modifiable) → « ▶ Commencer le module » |
| **Validation d'un module** | Compare scannés / comptés avant le scan : égal → module suivant ; écart → « 🔄 Refaire tout le module » (v6.10), « Reprendre le module » ou « Valider avec écart ». Dernier module validé → rapport |
| **Rapport** | (v7.4) l'essentiel en haut : verdict, ⏱ Votre performance, 📈 Votre convergence, 🔍 Où part votre temps ; le tableau complet est dans « 📋 Détails » replié. VALIDÉ si tous les modules sont validés sans écart ; n° d'inventaire, périmètre, modules validés, durées (moyenne par Galia en X.XX s), temps de lecture moyen / max, diagnostic caméra, détail par module ; 📤 Envoyer le rapport, Reprendre, Nouvel inventaire |

### Données et règles

- Plans d'adresses dans `SH` (rack → [modules côté 1, côté 2] ; v8.1 : Découpe 379 modules, CN retiré, places vides `LAY.ph` ; v10.9 : CN + CO1 construits → **424 modules**) ; module = `<rack><côté>-<lettre rack><NN>` ; ZZ sans côté (`ZZ-Z01…07`) ; ABL = **rack `BL` 4 × 4** (v10.8 : `BL1-L01` → `BL1-L16`, en lignes ; avant : un module par PN, v8.10, `ABLF` gardé pour l'historique ; encore avant : un seul module `ABL`).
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
| `inv/{id}` (id = n° `INV-AAAAMMJJ-HHMM-STOCK-` (v8.2 ; avant : `INV-AAAAMMJJ-XXX-`) + clé secrète de 12 caractères) | `no, dt, mode: libre/reparti, mods[], ops{nom: [modules]}, shops[], open, by` ; v7.8 : `appr` (validation des entrées), `ok{uid: true}` (acceptés), `ko{uid: date}` (refusés) ; v7.25 : `obj` = 🎯 objectif de fin (ms), écrit à la publication ou ✏️ pendant l'inventaire ; v7.26 : `kr{v, n}` = s / Galia moyen des 5 derniers inventaires du même shopstock (pour l'écran TV) ; v8.3 : `vs{stock: ms}` = stocks validés (modules fermés aux opérateurs) ; v10.9 : `pd{a{uid: stock}, t}` = 🚀 plan de départ conseillé envoyé aux téléphones ; v13.4 : `ra` = heure de réouverture (ms) ; la date affichée vient de `ct`, plus de `dt` | admin seulement (lister aussi) |
| `pub/live` (v7.8) | `l{<id inventaire>: {no, shops, mode, cb, ct, n, ops[], u{User N: nom}}}` : inventaires lancés affichés sur l'accueil des opérateurs (lu **sans connexion** par l'API REST) | admin (publier / clôturer / rouvrir) ; lecture libre |
| `inv/{id}/p/s` (v7.23) | **résumé du plan** : `s{<module>: {u: uid, s: e / o / x (en cours / validé / écart), nm, n, a: début, b: fin (ms, heure du téléphone)}}`, `k` = dernier module écrit ; créé vide par l'admin à la 1re publication ; suivi par les téléphones sur le plan de choix à la place de tous les verrous `m/` | l'opérateur (une seule entrée, la sienne, nommée par `k`) ; l'admin corrige les écarts de plus de 30 s (`pFix`) |
| `pub/rank` (v8.13) | classement des inventoristes (30 derniers jours) : `t` (calcul), `j` (jours), `n` (inventaires), `G` (Galia), `L[{n nom, s s/Galia, b meilleur, g Galia, m modules, i inventaires, e écarts, st stocks}]`, `lt` (dernier inventaire compté, v8.16), `al` (noms fusionnés, v8.16) ; lu **sans connexion** par l'accueil des inventoristes (REST) | admin (après chargement de l'historique / clôture, seulement s'il a changé) ; lecture libre |
| `pub/ops` (v11.1) | **comptes opérateurs** : `L[{n nom, h empreinte SHA-256 de « nom + PIN », l longueur 4 / 5 (v11.2)}]`, `t` ; lu **sans connexion** par l'accueil (REST) | admin ; lecture libre |
| `mis/{id}` (v11.3) | **missions** : `no` (inventaire), `t`, `open`, `L[{g galia, e module, a[codes], s shopstock, f magasin de départ (v13.1, `PR20` / `PR30`, seulement s'il est connu), o ancien emplacement RCSoft (v13.3, action R), p personne}]`, `ks[]` (clés), `r{<clé>: {st: ok / ko / nf, w raison, x, d, by, t}}`, `k` (dernière box écrite) | admin (création, liste, suppression) ; un téléphone connecté qui a l'id peut lire et changer **une seule entrée** de `r` par écriture |
| `pub/mis` (v11.3) | qui a des missions : `l{<id>: {no, t, p{personne: restantes}}}` ; lu **sans connexion** par l'accueil (REST) | admin ; lecture libre |
| `adm/cfg`, `adm/hc-<id>` (v11.1) | **synchro des appareils admin** : `k{clé localStorage: {v, t}}` (v11.4 : dont `inv_aud_v1`, fiabilité par shopstock), `hc[]` (inventaires résumés), `t` ; `adm/hc-<id>` = `{d: JSON du résumé inv_hc}` | admin seulement (lecture et écriture) |
| `pub/noms` (v8.16) | noms fusionnés par l'admin : `m{nom tapé: nom gardé}`, `no[]` (paires « 2 personnes », « nom1, nom2 » triés et reliés par une barre), `t` ; appliqué par `nmk` | admin ; lecture libre |
| `pub/q` (v7.22) | `d` (jour de quota, heure de Californie), `a{<appareil>: {r, w, t}}` : lectures / écritures mesurées sur chaque appareil admin (Excel, historique, analyses…) ; v7.24 : `i{<id inventaire>: {r, w, t}}` = somme des téléphones de l'inventaire (remplace `inv.fbq`) | admin |
| `inv/{id}/m/{module}` | verrou : `op, uid, st: encours/ok/ecart, pre, n, t0, t1` | création par l'opérateur (module du périmètre ; en réparti, module de son nom), mise à jour par son propriétaire, suppression (libérer) par l'admin |
| `inv/{id}/u/{uid}` | présence : `op` (lien : User 1…), `nm` (nom tapé) ; v7.8 : `jr` = demande d'entrée ; v7.22 : `fq{r, w}` (lectures / écritures mesurées par ce téléphone pour cet inventaire), `qx` (limite Firebase atteinte), `lk{t, e, c}` (réservation impossible) ; inventaire : `inv.fbq{r, w, t}` = somme écrite par l'admin | l'opérateur lui-même (son uid) ; lu en direct par l'admin |
| `inv/{id}/d/{uid}-{n}` | **journal d'analyse** (v4.4) : `uid, op, nm, ev[] (≤ 200), dv (diagnostic caméra), ua, ct (heure du téléphone), t (heure serveur), v` | créé une fois par le téléphone, lu seulement par l'admin |
| `inv/{id}/q/{module}` (v7.12) | **contrôle qualité** : `op, nm, uid, st: encours/ok, gl[] (Galia du contrôle), n, pre, t0, t1` ; seulement les modules de `inv.qc.mods` (`qc = {p, mods[], t}` écrit par l'admin ; v8.15 : `as{module: uid}` contrôleur choisi (seul autorisé), `cn{uid: nom}`, `r` raisons, `sh{stock: {p, t, n}}` lancement, `ac{module: 1}` écart accepté, `vf{stock: {t, f}}` ✅ validation finale ; v9.4 : `h{module: [comptages NOK]}` historique des recomptages, `cf{module: [Galia]}` liste confirmée (= inventaire corrigé), `rs{module: o/x}` résultat pour la TV), jamais par l'opérateur qui a fait le module | l'opérateur contrôleur (création / mise à jour / abandon si en cours), l'admin |
| `inv/{id}/x/{galia}_{module}` (v11.0) | **2e box avec le même n°** : `g, e (module de la box 2), e0 (module de la box 1), by, uid, nm, op, ph (photo JPEG en data URL ≤ 300 000), t`, `vu` (admin) | création, renvoi et suppression de SA photo par l'opérateur (v13.4) ; lecture / mise à jour / suppression par l'admin |
| `inv/{id}/p/gm` (v11.0) | **carte du dernier inventaire** : `m{module: 'galia galia …'}` (sans zéros en tête), `src[]` (n° des inventaires), `t` | admin (1re publication) ; lu 1 fois par chaque téléphone |
| `inv/{id}/g/{galia sans zéros}` | `g, e (module), op, uid, src, rt, t` | création seulement (un 2e scan du même Galia = refusé → DOUBLON), suppression par son auteur (Annuler) ou l'admin |

Fonctionnement : admin (lien `?admin`, connexion e-mail / mot de passe) → carte 🆕 Nouvel inventaire (v10.0 : toujours Libre = 1 lien pour tous ; avant : Réparti = 1 lien par `User N`) → ☁️ Publier → 📊 Statut (tableau de bord, Clôturer / Rouvrir, Excel, 🧪 fichier d'analyse) + 📡 Suivi live (opérateurs, alertes, 🔓 Libérer) ; opérateur : plan de choix → confirmation du module (panneau) → comptage → scan (Galia envoyé tout de suite, refus = DOUBLON) → validation. **Détail version par version : `HISTORIQUE.md`** (section « Inventaire en ligne : fonctionnement détaillé »).

## Compétences Claude

| Compétence | Quand | Contenu |
|---|---|---|
| `nouvelle-version` | toute modification de l'app | liste de contrôle d'une livraison (`.claude/skills/nouvelle-version/SKILL.md`) |
| `analyse-inventaire` | Younes envoie un `analyse_<INV>.json` | `node .claude/skills/analyse-inventaire/scripts/rapport.js <json> [--hist h.json] [--notes n.json] --out r.png` → image du rapport |
| `economie` | à chaque tâche (06/12/2026) | moins de tokens sans toucher à la qualité : chercher au lieu de tout lire, tests ciblés puis suite complète 1 fois, maquettes réutilisées, `HISTORIQUE.md` lu seulement si besoin (`.claude/skills/economie/SKILL.md`) |

## Tests automatiques

- `tests/harness.js` : sert `index.html` en local, remplace les CDN par `tests/node_modules`, caméra factice (vidéo portrait avec un QR Galia).
- Un test par version : `tests/vXY.test.js` (en ligne : aides `tests/emu.js`, **émulateur Firebase** Auth + Firestore, Java requis, `tests/firebase.json`, vraies règles copiées dans `tests/`, admin de test, SDK gstatic servi depuis `tests/node_modules/firebase`, `openApp({emu:true})`, accès `window.__on` ; les anciens tests ouvrent les cartes repliées avec `window.__allOpen`). Liste complète par version : `HISTORIQUE.md`.
- Dernières versions : v13.4 : `v134.test.js` (2 inventaires de suite, box pendant « Module fini », 2e box refaite / retirée / rendue / libérée et ses règles, contrôle et Excel, PIN sans réseau / nouveau compte / lien, date, réouverture) ; v13.3 : `v133.test.js` (ancien emplacement lu, en ligne, à l'écran avec 1 et 3 défauts, Excel de retour, anciennes phrases, arabe) ; v13.2 : `v132.test.js` (même personne sur 2 téléphones exclue, n° à chercher chez l'admin et jamais chez l'opérateur, recomptage non fait = 66,7 % et pas 100 %, fichier missions sans fiabilité, magasin compté en partie) ; v13.1 : `v131.test.js` (phrases V8.3 et V8.2 lues, magasin de départ, écran sans étapes qui tient sur 390 × 664, 2 défauts, aperçu admin, Excel de retour, arabe) ; v13.0 : `v130.test.js` (parcours admin complet avec 2 opérateurs : préparer, accepter, top départ, alerte plein écran, plus tard, libérer, valider, contrôler, accepter une différence, clôturer, Excel, rouvrir ; 2e appareil admin ; toutes les pages de « Plus » ; TV : magasin, stock, cloche, contrôle, top départ, fin, 4 tailles d'écran, « Admin ») ; v12.0 : `v120.test.js` (parcours complet et hauteur 664 px, « Un problème ? », maison, « J'ai fini » dans tous les cas, contrôle qualité après la fin, PIN depuis l'accueil, vraie caméra, entraînement, arabe, admin et TV sans la couche) ; v11.4 : `v114.test.js` (feuille Audit, lignes fausses ignorées, total, tableau, courbes, même fichier 2 fois, fichier sans mission, sauvegarde, synchro admin, aucun PN) ; v11.3 : `v113.test.js` (lecture des actions, parcours admin → personne → retour → terminer, PIN, mauvaise box, 2 défauts, bloqué, introuvable, redonner, aucun PN en ligne, règles `mis/`, caméra, arabe, vrai accueil) ; v11.2 : `v112.test.js` (pastille, PIN 5 chiffres refusé à 3 / 6, longueur gardée, ancien compte = 4, accueil et 🔒 vérifiés au bon nombre) ; v11.1 : `v111.test.js` (pastille, règles adm/, comptes : ajout, PIN refusé / accepté, jamais en clair, 🔒 après pause, opérateur sans écriture pub/ops ni lecture adm/, 🗑 ; synchro réglages + fiabilité + historique entre 2 admins dans les 2 sens ; 🎓 entraînement) ; v11.0 : `v110.test.js` (pastille, règles x/, 2e box + photo comptée sans doublon, photo illisible pour un opérateur, alerte 📸, copie N° Galia ⇥ Module, ✔ Vu, carte p/gm, panneau 🧭 et « Je passe sur Y », arabe) ; v10.9 : `v109.test.js` (424 modules, cause des doublons, plan de départ conseillé + badge, renfort vers le stock en retard, 🔓 libérer les 2) ; v10.8 : `v108.test.js` (16 modules BL, plan 4 × 4 en lignes, panneaux, anciens PN rangés dans ABL) ; v10.7 : `v107.test.js` (module ouvert sans Galia → non commencé masqué et 🗑, pas de « Invalid Date », % QR calculé tout seul) ; v10.6 : `v106.test.js` (pastille, % QR et couleurs, clôture → % QR gardé téléphone + Firebase, non commencé masqué puis 🗑, bouton 📷 une seule fois) ; v10.5 : `v105.test.js` (pastille, text-size-adjust, cartes, ancien simulateur retiré, régularité, simulateur opérateurs ↔ durée, apprentissage) ; v10.4 : `v104.test.js` (pastille, objectif 5 s, calcul de la vitesse moyenne, cockpit → clôture → 🩺 Diagnostic ouvert tout seul, Pareto, qualité de lecture, image) ; v10.3 : `v103.test.js` (pastille, seuils, plus de mot « écart », 💎 Élite, Simulateur / Consolidation pendant un inventaire, design `ck2`, scannés ≠ comptés sans accord admin) ; v10.2 : `v102.test.js` (nom partout, menu ☰, pages, cockpit : étapes, À faire maintenant, Valider, Contrôle, déconnexion) ; v10.1 : `v101.test.js` (choix des modules à contrôler sans « trop vite ») ; v10.0 : `v100.test.js` (choix du mode caché, 🚦 toujours actif, panneau refusé avant le top, « 🔓 Rouvrir et valider », pas de clôture auto pendant le contrôle) ; v9.9 : `v99.test.js` (inventaire général ZUND + ABL : carte 🔎 visible sur « Quel shopstock ? », contrôle, ⏭ secours admin, Excel, plus de liste) ; v9.8 : `v98.test.js` (fiabilité du stock : saisie, règle du prochain inventaire, carte, historique, restauration, rien dans Firebase) ; v9.7 : `v97.test.js` (critère « trop rapide » absent, libération : `relSweep` n'efface que les scans de l'ancien opérateur, le téléphone libéré efface les siens) ; v9.6 : `v96.test.js` (mémoire du téléphone incomplète : pas de plantage) + `v96b.test.js` (écran TV iPad / Safari / 16:9) + `v96c.test.js` (rechargement en plein inventaire, nouvelle interface, FR / AR) ; v9.5 : `v95.test.js` (caméra du panneau de module collée en haut) ; v9.4 : `v94b.test.js` (caméra visible en entier) + `v94.test.js` (TV top 5, TERMINÉ, cloche, contrôle qualité violet + Contrôleurs ; contrôle vide refusé, recomptage ② par un autre, historique, liste confirmée, Excel, trop rapide) ; v9.3 : `v93.test.js` (contrôle qualité : code du panneau tapé sans dérogation, mauvais code refusé, 🔄 Refaire sans raison, contrôle envoyé) ; v9.2 : `v92.test.js` (frise TV : cartes, ordre, badge, rien sur la barre, sans « Maintenant ») ; v9.1 : `v91.test.js` (Home à l'ouverture, tuiles, 📝 formulaire, 🗺 Plan = rejoindre, classement gardé, arabe) ; v9.0 : `v90.test.js` (Home, étapes, − / +, anneau, 🏠 pause, ✖ Quitter et ⏏ inactivité libèrent le module, Mon résultat + fiche, Terminer → contrôle, arabe sans français) ; v8.16 : `v816.test.js` (même classement admin / inventoristes, sans icônes, arabe en cartes sans français, noms fusionnés) ; v8.15 : `v815.test.js` (contrôle qualité à la fin : répartition, parcours complet admin → contrôleurs → ✅ VALIDÉ ; arabe sans français) ; v8.14 : `v814.test.js` (mode Auto : inventaires généraux par stock, historique relu tout seul, source par stock) ; v8.13 : `v813.test.js` (classement des inventoristes : calcul, pub/rank, vue B, image) ; v8.11 : `v811.test.js` (options de publication en liste avec interrupteurs, Libre / Réparti) ; v8.10 : `v810.test.js` (ABL en 18 modules PN, familles, panneau du PN, simulateur) ; v8.9 : `v89.test.js` (temps actif, alertes TV, records, CQ d'office, panneaux à réimprimer, historique par module, analyse admin) ; v8.8 : `v88.test.js` (Refaire + raison, écart autorisé par l'admin, heure du serveur, téléphone lent, module suivant sans appui, accord auto, top départ, renfort, envois en attente, pastille Firebase) ; v8.7 : `v87.test.js` (veille, OCR, pause 60 s, écran sombre, arabe) ; v8.6 : `v86.test.js` (Comme hier, clôture auto, durée du simulateur) ; v8.5 : `v85.test.js` (admin replié, carte compacte, 🎯 Durée) ; v8.4 : `v84.test.js` (plusieurs shopstocks, layout plant, tout replié) ; v8.3 : `v83.test.js` (inventaire général, choix du stock, validation, Excel par stock, TV, fiche arabe) ; v8.2 : `v82.test.js` (1 inventaire par shopstock, TV multi, pastille, 🔄) ; v8.1 : `v81.test.js` (CN retiré, écran TV plant → stock) ; v8.0 : `v80.test.js` (opérateurs au total, propositions) ; v7.30 : `v730.test.js` (simulateur Auto / Personnalisé).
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
| v13.4 | **🐞 9 bugs corrigés** (Younes, 28/12/2026 : « Analyse l'app et cherche les bugs », puis « Go » ; chacun reproduit sur la v13.3 avant d'être corrigé) · **① 2 inventaires de suite sans fermer l'app** : le téléphone suit le nouvel inventaire (`qcWatch` / `QCI`, `goWait` / `GOI`), plus bloqué « En attente du top départ » · **② box vue juste avant « Module fini »** : la box encore en route est attendue (≤ 2 s, `ENDW`) puis comptée ; module rendu, refait ou quitté pendant l'envoi : le scan est effacé de la base au lieu d'y rester sans être sur le téléphone (vrais cas CB1-B14 le 05/12, AB1-B03 le 16/12) · **③ 2e box même n° (photo)** : retirer, refaire, rendre ou libérer efface aussi sa photo (`scDel`, `scRef`, `relMod`, `relSweep`) et on peut la renvoyer ; le contrôle qualité la connaît (`qcOrig`), l'Excel ne la compte plus deux fois après un recomptage · **④ PIN** : liste des comptes relue tant qu'elle n'est pas arrivée et avant chaque entrée si elle a plus de 30 s (`opsFresh`) ; sans réseau on n'entre plus sans PIN ; le lien avec un nom déjà connu demande aussi le PIN ; pareil dans les missions · **⑤ date** = jour de la publication (`dtInv`, calculée depuis `ct` : les 3 anciens inventaires mal datés s'affichent bien) · **⑥ ⑦ Excel, feuille « Contrôle qualité »** : seulement cet inventaire et tous ses shopstocks, avec une ligne par shopstock (`qcXlsSum`) · **⑧** un recomptage confirmé ne rend plus l'inventaire « NON VALIDÉ » (la ligne reste dans Anomalies) · **⑨** inventaire rouvert : la clôture automatique (1 h sans scan) repart de la réouverture (`inv.ra`) · ⚠️ **règles Firebase à recoller** (`x/` : l'opérateur efface ou renvoie SA photo) · `sw.js` : cache `galia-v13.4` · test `v134.test.js` (les 8 échouent sur la v13.3) |
| v13.3 | **📍 Mission « mauvais emplacement » : l'ancien emplacement RCSoft est dit** (Younes, 28/12/2026 : « lui dire l'ancien emplacement pour qu'il puisse corriger », maquette validée, « Go V8.5 et v13.3 ») · phrase : « Libérer le HU de **CD1-D02-N01** et le booker sur **CC1-C04** » (avec le niveau, comme dans RCSoft), les 2 emplacements en grand ; aussi dans « Mes missions » et l'Excel de retour ; aperçu admin : « l'ancien emplacement » (1 ligne par action) ; arabe fait · `miAct` lit la phrase de l'Excel **V8.5** ; celles des V8.2 à V8.4 marchent toujours (ancienne phrase) ; nouveau champ `o` dans `mis/{id}` · box avec 2 ou 3 défauts : les actions faites tiennent sur 1 ligne (`.mid`) pour que l'action en cours reste visible en entier (390 × 664) · Excel Statut Galia **V8.5** (hors app, jamais dans le dépôt) : l'action corrective contient l'emplacement RCSoft (colonne G de Statut), donc le fichier missions aussi · règles Firebase **inchangées** · `sw.js` : cache `galia-v13.3` · test `v133.test.js` |
| v13.2 | **🔎 Contrôle sans faux 100 % et message clair pour la fiabilité** (Younes, 28/12/2026 : « rien n'est changé sur historique fiabilité », puis analyse de INV-20261228-0843-GLACAGE, « Go v13.2 ») · **Missions** : fichier sans feuilles Audit / Fiabilité = encadré « Ce fichier ne contient pas la fiabilité » (`MIA4.no`, `miAud`) ; un magasin compté en partie = « PR20 / PR30 pas comparés à SAP ce jour-là » (`auImport().v`) · **Recomptage** : jamais proposé à une personne qui a déjà fait ou contrôlé le module, même reconnectée ou sur un 2e téléphone : comparaison par identifiant **et par nom** (`qcSame2`, dans `qcCands`, `qcAssign`, `qcPickList`, listes ✏️) · **N° des boxes à chercher** affichés chez l'admin (écran violet, « Qui le recompte ? », attente du recomptage : `qcDf13`, `qcTx13`) ; l'opérateur recompte toujours à l'aveugle · **Fiabilité du contrôle** : le 1er contrôle compte même si le recomptage n'est pas fait (28/12 : 100 % affiché, vrai résultat 98,4 %), 100 % seulement si toutes les boxes sont retrouvées (`qcF`), « recomptage non fait » séparé de « non contrôlé » (`qcSkTx`, Statut, Excel) ; même règle dans `rapport.js` (analyse) · nombre de boxes et date lisibles en entier dans le tableau Fiabilité · Excel Statut Galia **V8.4** (hors app, jamais dans le dépôt) : un inventaire d'un seul shopstock est enregistré (la V8.3 refusait quand PR30 était vide), « PN en écart » n'est plus toujours à 0 · opérateur, TV et règles Firebase **inchangés** · `sw.js` : cache `galia-v13.2` · test `v132.test.js` ; `v114.test.js` adapté au nouveau texte |
