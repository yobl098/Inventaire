# Bilan : 🧮 simulateur d'inventaire (06/12/2026, entrées mises à jour le 08/12/2026)

> **Version :** l'app est en **v8.0** : simulateur **complet** = ⚙️ réglages 🤖 Auto / ✏️ Personnalisé (v7.30) + **👷 opérateurs au total → ⭐ propositions** Mixte / En même temps / En série + ± 5 opérateurs (v8.0), calé sur les 4 derniers grands inventaires (section « Rejeu »).

> **À lire au début d'une nouvelle discussion consacrée au simulateur.** Ce fichier complète `CLAUDE.md` (règles, modes 💡 / 🛠️, branche, lien de fusion). Les images sont dans `docs/simulateur/`.
>
> **Phrase à coller dans la nouvelle discussion :**
> « Lis CLAUDE.md et SIMULATEUR.md, montre-moi l'image 6 et reprenons le simulateur. »

## 1. Ce que veut Younes (sa dernière demande, 06/12/2026)

> « Moi je fixe le scope de l'inventaire, multiple ou seul, et le nombre d'opérateurs. Toi tu calcules la durée, la façon et l'affectation des opérateurs par shopstock, en te basant sur le rythme de chaque stock, pour finir le plus tôt possible, toujours avec 80 % de consommation comme marge max. Et tu proposes des simulations multiples avec des propositions. »

| Younes fixe | L'app calcule |
|---|---|
| ① **Périmètre** : un ou plusieurs shopstocks (Découpe, AMS, Glaçage, ABL, ZUND) | La **répartition** des opérateurs par shopstock |
| ② **Nombre d'opérateurs** (total) | La **durée** et l'heure de fin, **le plus tôt possible** |
| | Avec le **rythme de chaque stock** (historique) |
| | **Firebase ≤ 80 %** du quota du jour (marge max) |

> 🚫 **« Pas de demain ! »** (Younes, 06/12/2026) : le simulateur ne propose **jamais** de couper l'inventaire sur plusieurs jours. Tout se fait **le même jour**. Si le périmètre dépasse 80 %, voir la question ouverte n° 0 (image `8_pas_de_demain_AB.png`).
| | **Plusieurs propositions classées** (⭐ meilleure en premier), puis « 🆕 Préparer le plan » |

Il **n'a pas aimé le réglage manuel** (➖ ➕ par shopstock, début / 🎯 à taper) livré dans la v7.27 : il faut le **remplacer** par ce mode automatique.

## 2. Historique des décisions

| Date | Étape | Image |
|---|---|---|
| 05/12 | Matrice « 10 000 boxes en 1 passage » : durée et Firebase selon le nombre d'opérateurs (5 → 20) ; 14 opérateurs ⭐ | `1_matrice_10000.png` |
| 06/12 | « Plusieurs shopstocks en même temps ? » : ① un après l'autre ≈ 2 h 10, ② **3 inventaires en parallèle ⭐** ≈ 1 h 30 (même coût), ③ magasin 2 fois / jour ❌ (130 % des écritures) | `2_shopstocks_paralleles.png` |
| 06/12 | Proposition « Planificateur » (questions 1A / 2B jamais tranchées, remplacées par la suite) | — |
| 06/12 | Younes donne les **Galia par module** (enregistrés dans `CLAUDE.md`) → magasin ≈ **12 000 Galia** (et non 8 200) | `3_galia_par_module.png` |
| 06/12 | « Simulateur où je choisis toutes les configs + l'app dit la meilleure » → maquette, **choix A** (meilleure = finir avant 🎯 avec le moins d'opérateurs) | `4_simulateur_v727_manuel.png` |
| 06/12 | « A et A go » → **v7.27 codée** (simulateur manuel + connexion sur 1 ligne + plus de Brouillon) | `7_capture_v727.png` |
| 06/12 | « C'est quoi l'entrée de l'équation ? » → schéma entrées / calcul / sorties ; A (3 blocs) / B (1 tableau) proposé | `5_equation.png` |
| 08/12 | **Entrées mises à jour** : Découpe 379, ABL 18 PN × 17 Galia, défauts V8 (6 s + 45 s), propositions recalculées (En série ⭐ 1 h 35) | — |
| 06/12 | **Nouvelle logique** (section 1) → maquette des plans automatiques + question renfort A / B | `6_cible_auto_renfort_AB.png` |

## 3. Données

### Galia par module : entrées à jour (08/12/2026, app v8.11)

| Shopstock | Modules (`SH` / `ABLF` dans `index.html`) | Galia / module (capacité max, `GPM`) | Galia au total | Temps d'un module (6 s / Galia + 45 s) |
|---|---|---|---|---|
| Découpe | **379** (v8.1 : rack CN retiré) | 18 | 6 822 | 2 min 33 |
| AMS | 112 | 27 | 3 024 | 3 min 27 |
| Glaçage | 58 | 21 | 1 218 | 2 min 51 |
| ABL | **18 PN** (v8.10 : 1 module par PN, familles 🟨 14 · ⬜ 2 · 🟦 2) | **17** (≈ 300 ÷ 18) | 306 | 2 min 27 (ABL entier à 1 opérateur ≈ 44 min) |
| ZUND | 7 | 15 | 105 | 2 min 15 |
| **Magasin** | **574** | | **11 475** | |

Autres entrées par défaut (🤖 Auto sans historique, `SU_DEF`, `SU_TM`, `SU_MG`) : **6 s / Galia**, **45 s / module**, écarts **5 %**, contrôle **10 %**, marge Firebase **80 %** ; quota Spark `FBQ` = 50 000 lectures · 20 000 écritures / jour.

<details><summary>Ancienne table (06/12, avant v8.1 et v8.10)</summary>

| Shopstock | Modules | Galia / module | Galia au total |
|---|---|---|---|
| Découpe | 409 | 18 | 7 362 |
| AMS | 112 | 27 | 3 024 |
| Glaçage | 58 | 21 | 1 218 |
| ABL | 1 | 300 | 300 |
| ZUND | 7 | 15 | 105 |
| Magasin | 587 | | 12 009 |

</details>

### Rythme mesuré par shopstock (inventaires réels, image `10_rythme_stocks.png`)

Rythme par opérateur = s / Galia équipe × nombre d'opérateurs (déplacements compris).

| Shopstock · inventaire | Galia | Opérateurs | Durée | s / Galia équipe | **s / Galia / opérateur** | Galia / module mesuré |
|---|---|---|---|---|---|---|
| Découpe · INV-20261204-673 | 1 240 | 7 | 27 min | 1,32 | **9,3** | 14,1 |
| Découpe · INV-20261205-IWR | 3 662 | 9 | 61 min | 1,00 | **9,0** | 14,3 |
| AMS · INV-20261205-FOY | 1 860 | 9 | 40 min | 1,28 | **11,5** | 16,6 |
| AMS · INV-20261205-0J2 | 1 862 | 6 | 34 min | 1,08 | **6,5** | 16,6 |
| Glaçage · ABL · ZUND | — | — | — | — | 6 s + 45 s / module (défaut V8) | pas encore d'inventaire réel (essais seulement) ; ABL en PN depuis la v8.10 |

➕ À compléter avec les prochains 🧪 fichiers d'analyse (le mode 🤖 Auto prend déjà les 5 derniers inventaires de chaque stock).

- À utiliser : **Découpe ≈ 9 s, AMS ≈ 9 s** (6,5 à 11,5 selon l'équipe), autres = 9 s par défaut, à remplacer par l'historique dès qu'il existe.
- ⚠️ **Galia / module mesurés plus bas** que les chiffres donnés par Younes (Découpe 14 au lieu de 18, AMS 16,6 au lieu de 27) : à confirmer avec lui (bacs vides ? capacité maximale ?). Avec les valeurs mesurées, tout le magasin ferait ≈ 9 300 Galia au lieu de 12 000, soit ≈ 74 % d’écritures au lieu de 96 % (sous la marge de 80 %).

### Rythme et Firebase

| Donnée | Valeur | Source |
|---|---|---|
| Rythme d'un opérateur | **≈ 9 s / Galia**, déplacements compris | Inventaires du 05/12 ; record Découpe : 1,00 s / Galia équipe avec 9 opérateurs = 9 s par opérateur |
| Rythme **par shopstock** (souhaité) | s / Galia équipe × nombre de personnes, moyenne des **5 derniers inventaires clôturés** du shopstock | Déjà calculé côté admin : `kpiRef` / `KREF` (équipe) et `teamKpi()` (s / Galia + `pers`) ; à défaut **9 s** |
| Quota gratuit (Spark) | **50 000 lectures · 20 000 écritures** par jour, remis à zéro vers 9 h (heure du Maroc) | `FBQ` dans `index.html` |
| Écritures | ≈ **1,6 par Galia** (Galia + verrous + résumé + présence + journaux) ; ne dépend presque pas du nombre d'opérateurs | Mesures v7.22–v7.23 (8 200 Galia ≈ 13 000 écritures) |
| Lectures | ≈ **2,4 par Galia + 360 par opérateur** | Mesures v7.23 |
| Déjà utilisé aujourd'hui | `fqDayTot()` → `{r, w}` (compteur `pub/q`) | v7.22 / v7.24 |
| Incident de référence | 05/12 : 57 000 lectures > 50 000 → réservations bloquées (inventaire IWR incomplet) | `BILAN.md` |

👉 **Conséquence clé (08/12, 11 475 Galia) :** tout le magasin ≈ **91 % des écritures** avec le modèle V8 (avant : 12 009 × 1,6 ≈ 19 200 = 96 %) → au-dessus de la marge de 80 % en un jour. **Couper sur 2 jours est refusé** (« Pas de demain ! ») : il faut soit lever la marge (A), soit réduire les écritures par Galia (B), voir section 6.

## 4. État du code (08/12/2026 : `main` = v8.11)

| Élément | État |
|---|---|
| Simulateur | `<details id="a-simu">` sous Nouvel inventaire : 🤖 Auto / ✏️ Personnalisé par stock (v7.30), 👷 opérateurs au total → ⭐ propositions Mixte / En même temps / En série (v8.0), durée ⏱ (v8.6) |
| Calcul | `simuCalc(o)`, `simuBest(o)`, `suAlloc(o,N,org)`, `simuProps(o,N)`, `suAuto` ; accès de test `window.__simu` |
| Entrées | `GPM` (Galia / module max), `SU_DEF` = {s: 6, e: 5, q: 10}, `SU_TM` = 45 s / module, `SU_MG` = 80 %, `SU_WG` = 1,2 · `SU_WM` = 5 · `SU_WQ` = 2 (écritures), `SU_R` = 2,4 · `SU_RO` = 360 (lectures) |
| ABL (v8.10) | 18 modules PN ; `GPM.ABL` = 17 ; ABL reste « à part » (1 opérateur) en Mixte (`SOLO`) |
| Tests | `v727`, `v730`, `v80`, `v86`, `v810` |

## 5. Cible : simulateur automatique (maquette `6_cible_auto_renfort_AB.png`)

### Écran

1. ① Périmètre : puces des 5 shopstocks (un ou plusieurs), total Galia et modules.
2. ② Opérateurs : ➖ **N** ➕ (le total).
3. Ligne d'info : « ⚡ rythme de chaque stock (5 derniers inventaires, sinon 9 s) · 🛡️ Firebase max 80 % ».
4. **Propositions** (cartes classées) :
   - ⭐ **1 · Le plus rapide** : répartition par shopstock (pastilles « Découpe 11 · AMS 5 · … »), durée, ✍️ % ; **toujours le même jour** (pas de « Demain ») ; en rouge avec consignes si > 80 % ;
   - **2 · Un shopstock après l'autre** (tous ensemble ; 1 seul inventaire à suivre) ;
   - **3 · Plus ou moins d'opérateurs** : tableau N − 5 / N / N + 5 avec le gain en minutes ;
5. Bouton **🆕 Préparer le plan ⭐** (pré-remplit Nouvel inventaire : shopstock, et en Réparti peut-être les opérateurs).

### Calculs proposés

| Besoin | Méthode |
|---|---|
| Répartir N opérateurs (affectation fixe) | **Glouton min-max** : 1 opérateur par shopstock, puis chaque opérateur suivant va au shopstock dont la durée est la plus longue (sans dépasser 1 opérateur par module). Optimal pour ce problème |
| Avec **renfort** (si choix B) | Les opérateurs qui ont fini passent sur le shopstock le plus en retard : durée ≈ max(travail total ÷ N, plus long module seul, ex. ABL 45 min) ; à affiner par une petite simulation minute par minute |
| Marge 80 % | Écritures et lectures (avec ce qui est déjà utilisé aujourd'hui) ≤ 80 % ; **jamais de découpage en jours** ; si dépassé : selon la question n° 0 |
| Rythme par stock | historique par shopstock (5 derniers clôturés, ≥ 100 Galia) converti en s / Galia **par opérateur** ; sinon 9 s |

### Exemple (tout le magasin, 20 opérateurs, 9 s partout)

| Plan | Répartition | Durée | ✍️ |
|---|---|---|---|
| ⭐ 1 (affectation fixe) | Découpe 11 · AMS 5 · Glaçage 2 · ABL 1 · ZUND 1 | 1 h 43 | **96 %** ⚠️ |
| 3 | Plan ⭐ avec 15 / 20 / 25 opérateurs (affectation fixe) | 2 h 34 / 1 h 43 / 1 h 21 | 96 % |
| (ancien, refusé) | ~~Aujourd'hui sans AMS (72 %) + demain AMS~~ | — | « Pas de demain ! » |
| Renfort (B) | Tout le magasin, 20 opérateurs | ≈ 1 h 30 | 96 % |

## 5 bis. Les 4 façons d'organiser (demande de Younes : « un par un, en série ou une répartition ? », image `9_organisation_4modes.png`)

Le simulateur doit **calculer et classer ces 4 organisations** pour le périmètre et le nombre d'opérateurs donnés (exemple : tout le magasin, 20 opérateurs, 9 s / Galia, estimations) :

| Organisation | Comment | Durée | 📖 Lectures | ✍️ Écritures | Inventaires à suivre |
|---|---|---|---|---|---|
| ① Un par un | 1 shopstock à la fois, tous ensemble (ABL : 19 attendent 45 min) | 2 h 18 | ≈ 56 % | ≈ 96 % | 1 |
| ② En parallèle | 1 inventaire par shopstock, en même temps, affectation fixe | 1 h 43 | ≈ 59 % | ≈ 96 % | 5 |
| ③ **Mixte ⭐** | ABL à part (1 opérateur) + les autres un par un | 1 h 39 | ≈ 57 % | ≈ 96 % | 2 |
| ④ Un seul gros inventaire | Tout le magasin en Libre, chacun prend un module libre (renfort naturel) | ≈ 1 h 30 | ≈ 79 % ⚠️ | ≈ 96 % | 1 (mais chaque téléphone suit 587 modules) |

👉 L'organisation change la **durée** et les **lectures** (1 gros inventaire ≈ +20 points, car chaque téléphone suit tous les modules), **pas les écritures** (≈ 1,6 par Galia dans tous les cas). Pour passer sous 80 % d'écritures, il faut la solution **B** de la question n° 0.

Calcul : ① = somme des durées avec min(N, modules) opérateurs par shopstock ; ② = glouton min-max ; ③ = shopstocks à 1 seul module (ABL) en parallèle sur 1 opérateur, le reste en ① avec N − 1 ; ④ ≈ max(travail total ÷ N, plus long module). Lectures : base v7.23 (≈ 38–40 % pour 8 200 Galia en ① / ②, ≈ 54 % en ④), mises à l'échelle de 12 000 Galia.

### Série ou en même temps : la différence (question de Younes, 06/12/2026, image `11_serie_vs_parallele.png`)

Même équipe (20 opérateurs), même charge Galia : **seule la façon de répartir le temps change**.

| | ① En série (= « un par un ») | ② En même temps (= « en parallèle ») |
|---|---|---|
| Comment | Les 20 ensemble sur Découpe, puis AMS, puis Glaçage… | 1 inventaire par stock : Découpe 11 · AMS 5 · Glaçage 2 · ABL 1 · ZUND 1 |
| ⏱ Durée | **2 h 18** (Découpe 57 min → AMS 24 → Glaçage → ZUND → ABL 45 min) | **1 h 43** (Découpe 1 h 43, AMS 1 h 33, Glaçage 1 h 00, ABL 45, ZUND 16) |
| Pourquoi | ABL = 1 seul module de 300 Galia → **19 opérateurs attendent 45 min** | Personne n'attend, tout finit presque ensemble |
| 👀 Suivi admin / TV | **1 seul inventaire**, simple | 5 inventaires, l'admin et la TV en suivent **un à la fois** |
| 👷 Terrain | Tout le monde au même endroit | Un chef par zone |
| ✍️ Écritures | ≈ 96 % | ≈ 96 % (**identique** : 1,6 par Galia) |
| 📖 Lectures | ≈ 56 % | ≈ 59 % (presque pareil) |

👉 La consommation **ne change presque pas** entre ① et ② ; la grosse différence de lectures vient seulement d'**un seul gros inventaire** (④, ≈ +20 points). Recommandation : **③ Mixte ⭐** = ABL à part (1 opérateur) + les 19 autres en série → **1 h 39**, 2 inventaires à suivre.

### Nouveaux paramètres (demande de Younes, 06/12/2026, image `12_controle_erreurs_galia.png`)

> « Ajoute 10 % de recomptage contrôle plus le % d'erreur libérer et relire, ajoute l'option de changer le nombre de Galia par stock (ce que je t'ai donné est la **capacité max**), j'espère que tu as compté la lecture des modules. »

| Paramètre | Valeur par défaut | Effet sur la durée | Effet sur Firebase |
|---|---|---|---|
| ① **Galia par module, par shopstock** | Choix : 📦 **Capacité max** (Découpe 18, AMS 27, Glaçage 21, ABL 300, ZUND 15) · 📊 **Mesuré** (moyenne des 5 derniers inventaires du shopstock : Découpe ≈ 14, AMS ≈ 17 ; sinon capacité max) · ✏️ saisie libre | Galia × temps par Galia | ≈ 1,2 écriture par Galia |
| ② 🔁 **Recomptage contrôle** | **10 %** des modules (contrôle qualité v7.12, par un autre opérateur) | + 10 % du temps des modules | ≈ 2 écritures par module contrôlé (1 document `q/{module}`, Galia en tableau `gl[]`) |
| ③ ❌ **Modules en écart** → 🔓 libérer + relire | **5 %** (à remplacer par le taux mesuré : modules `ecart` ÷ modules) | + 5 % du temps des modules (module refait en entier) | par module refait : Galia effacés (1 par Galia) + relus (1,2 par Galia) + ≈ 5 |
| ④ 📍 **Temps par module** (compter les bacs, panneau, valider) | **30 s** (estimation, à mesurer dans les journaux : `p/s` a → b et 1er scan) | modules × 30 s | ≈ **5 écritures par module** (verrou `m/` + résumé `p/s`) |
| ⑤ ⚡ **Temps par Galia** | **7 s** | Galia × 7 s | — |

> v8.15 : le contrôle qualité se fait **à la fin**, après la 🔒 1re validation du stock (l'admin choisit le %, les contrôleurs et la répartition). Il s'ajoute donc **après** la fin du comptage, il ne se chevauche plus avec lui.


- **Lecture des modules : oui, elle était déjà comptée**, mais elle était mélangée dans la moyenne. Les 9 s / Galia mesurés = 7 s × 14 Galia + 30 s par module. Les 1,6 écriture / Galia mesurés = 1,2 par Galia + 5 par module ÷ 14. Désormais elle est **comptée à part**, pour rester juste quand on change le nombre de Galia par module.
- Lectures du plan : le plan `p/s` n'est suivi que sur l'écran de choix (v7.14), donc ≈ 1 à 2 lectures par module et par opérateur (dans les 360 par opérateur).

Exemple (tout le magasin, 20 opérateurs, ⭐ mixte : ABL à part + 19 en série, contrôle 10 %, écarts 5 %) :

| | 📦 Capacité max | 📊 Mesuré |
|---|---|---|
| Galia | 12 009 | ≈ 9 250 |
| ⏱ Durée | **1 h 41** (ABL 41 min) | **1 h 21** |
| ✍️ Écritures | 14 400 Galia + 2 950 modules + 120 contrôle + 1 450 relire ≈ **18 900 = 95 % ❌** | ≈ 15 300 = **77 % ✅** |

Calcul : temps d'un module = Galia/module × 7 s + 30 s ; travail d'un shopstock = modules × temps d'un module × (1 + contrôle % + écarts %) ; puis répartition (glouton / série / mixte) comme plus haut.

### Mode ✏️ Personnalisé (demande de Younes, 06/12/2026, image `13_mode_personnalise.png`)

> « Tu as ajouté mode personnalisé (nbr boxes, rythme, % erreur, recomptage…) ? »

En haut des réglages, un interrupteur **🤖 Auto (historique) | ✏️ Personnalisé** :

| Réglage (par shopstock) | 🤖 Auto | ✏️ Personnalisé |
|---|---|---|
| 📦 **Galia du stock (total)** | moyenne des 5 derniers inventaires du stock, sinon capacité max (modules × Galia / module max) | Younes tape le **total de Galia du stock** ; l'app **déduit Galia / module = total ÷ nombre de modules** (ex. Découpe 6 400 ÷ 409 = 15,6) |
| ⚡ s / Galia | 5 derniers inventaires, sinon 9 s (7 s + 30 s / module) | valeur saisie |
| ❌ % écart (libérer + relire) | mesuré dans l'historique, sinon 5 % | valeur saisie |
| 🔁 % recomptage contrôle | 10 % | valeur saisie |
| 📍 Temps / module · 🛡️ marge Firebase (globaux) | 30 s · 80 % | valeurs saisies |

- Demande de Younes (06/12/2026) : « je dois rentrer le nombre de Galia sur tout le stock, tu peux déduire par module ». Sous la case : « ÷ 409 mod. = 15,6 / mod. » ; en bas : total magasin (Galia · modules).
- Tableau 1 ligne par shopstock (Découpe, AMS, Glaçage, ABL, ZUND) ; sous chaque case, la valeur auto en petit ; case **orange** = changée par Younes.
- Boutons **↩ Revenir à Auto** et **📦 Tout en capacité max** (pire cas).
- Réglages gardés sur le téléphone (`localStorage`, comme `inv_simu`), aucune lecture Firebase en plus.
- Toutes les propositions (⭐ mixte, série, parallèle, ± opérateurs) se recalculent à chaque changement.

### Rejeu des 4 derniers grands inventaires (v8.0, image `14_rejeu_4_inventaires.png`)

| Inventaire | Stock | Modules | Galia | 👷 | ⏱ Réel | 🧮 Prévu | Écart |
|---|---|---|---|---|---|---|---|
| INV-20261204-673 | Découpe | 88 | 1 240 | 7 | 27 min | 28 min | +3 % |
| INV-20261205-IWR | Découpe | 256 (sur 379) | 3 662 | 9 | 61 min | 63 min | +3 % |
| INV-20261205-FOY | AMS | 112 | 1 860 | 9 | 40 min | 31 min | −21 % |
| INV-20261205-0J2 | AMS | 112 | 1 862 | 6 | 34 min | 46 min | +37 % |

- Temps d'un module mesuré (phases des journaux) : compter 10–17 s, caméra 5–9 s, valider 3–6 s, entre 2 modules 15–24 s → **38 à 50 s** ; par Galia (lire + manipuler) **3,0 à 3,8 s**.
- Défauts V8 : **6 s / Galia + 45 s / module** (même résultat que 7 s + 30 s à 14–17 Galia / module, plus juste pour ABL et quand les Galia / module changent).
- Découpe : prévu à 3 % près. AMS dépend de l'équipe (6 opérateurs rapides = 34 min, 9 opérateurs = 40 min) : le mode 🤖 Auto prend le rythme des 5 derniers inventaires de chaque stock.
- IWR complet (379 modules, 9 opérateurs) aurait pris ≈ 1 h 34.

### Propositions V8 (tout le magasin, 20 opérateurs, 🤖 Auto sans historique : capacité max, 6 s, 45 s, 5 %, 10 %)

| # | Organisation | Répartition | Durée | Inventaires à suivre |
|---|---|---|---|---|
| ⭐ 1 | Mixte | ABL 1 + 19 en série | 1 h 44 | 2 |
| 2 | En même temps | Découpe 12 · AMS 4 · Glaçage 2 · ABL 1 · ZUND 1 | 1 h 51 | 5 |
| 3 | En série | 20 ensemble | 2 h 13 | 1 |

± opérateurs (meilleure organisation) : 15 → 2 h 19 · 20 → 1 h 44 · 25 → 1 h 25. Écritures ≈ 95 % (capacité max) : ⚠️ au-dessus de 80 %.

### Propositions à jour (08/12, v8.11 : Découpe 379, ABL 18 PN ; tout le magasin, 20 opérateurs, mêmes réglages)

| # | Organisation | Répartition | Durée | Inventaires à suivre |
|---|---|---|---|---|
| ⭐ 1 | **En série** | 20 ensemble, un stock après l'autre (ABL : 18 opérateurs, ZUND : 7) | **1 h 35** | 1 |
| 2 | Mixte | ABL 1 + 19 en série | 1 h 38 | 2 |
| 3 | En même temps | Découpe 11 · AMS 5 · Glaçage 2 · ABL 1 · ZUND 1 | 1 h 43 | 5 |

± opérateurs : 15 → 2 h 09 · 20 → 1 h 35 · 25 → 1 h 19. Galia 11 475 · écritures ≈ **91 %** ⚠️ (au-dessus de 80 %) · lectures ≈ 78 %.
👉 Depuis la v8.10, ABL n'est plus un bloc de 45 min : **En série devient la meilleure organisation** (avant : Mixte).

## 6. Questions ouvertes (à poser en maquettes A / B, très peu de texte)

| # | Question | Options | Recommandation |
|---|---|---|---|
| 0 | 🚫 Pas de demain : que faire quand le périmètre dépasse 80 % (tout le magasin = 96 %) ? (`8_pas_de_demain_AB.png`) | **A** marge levée : plan affiché en rouge + consignes (pas de TV, pas de 2e admin, 🧪 analyse le lendemain, aucun autre inventaire) · **B** réduire les écritures par Galia (≈ 1,6 → ≈ 1,25 : moins de mises à jour de présence et de journaux pendant le scan, les scans eux-mêmes intacts) → tout le magasin ≈ 75 % | **B**, avec **A** en attendant |
| 1 | Un opérateur qui a fini son shopstock… | **A** reste sur son shopstock (affectation fixe) · **B** part en renfort sur le shopstock le plus en retard, l'app le lui dit | **B** (plus rapide, plus réaliste) |
| 2 | Nouveau simulateur dans la v7.27 (avant fusion) ou en v7.28 ? | v7.27 · v7.28 | Selon l'état de la fusion |
| 3 | « 🆕 Préparer le plan » en mode Réparti : créer aussi les affectations par opérateur ? | oui · non (shopstock seulement) | À montrer en maquette |
| 4 | Heure de début : utile pour afficher l'heure de fin, ou durée seule ? | heure · durée seule | Durée + heure si tapée |

## 7. Rappels pour la nouvelle discussion

- Commencer en **💡 Mode Idées** : maquette en image à chaque réponse ; coder seulement après « go ».
- Lire `index.html` par recherche (`grep -n "simuCalc\|a-simu\|GPM" index.html`), pas en entier (compétence `economie`).
- **Jamais 2 lancements de tests en même temps** (émulateur partagé) : si une autre discussion fait tourner la suite, attendre.
- Livraison : compétence `nouvelle-version` ; même lien de fusion : https://github.com/yobl098/Inventaire/pulls → ouvrir la demande → « Merge pull request » → « Confirm merge ».
