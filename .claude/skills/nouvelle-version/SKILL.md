---
name: nouvelle-version
description: Livrer une nouvelle version de l'app Inventaire Galia (index.html) de bout en bout, sans rien oublier - maquette validée, pastille vX.Y + date, historique et « état actuel » de CLAUDE.md, textes arabes, tests (nouveau test + suite complète), branche nommée comme la version, demande de fusion créée par Claude, lien unique pour Younes, rappel des règles Firebase. Utiliser dès que Younes demande une nouvelle fonction, une correction, un changement d'écran ou « fais la vX.Y », même s'il ne parle pas de version, et avant tout commit ou push dans ce dépôt.
---

# Nouvelle version de l'app Inventaire Galia

Younes travaille **uniquement depuis un iPhone**, en **français**, et il est **visuel** : il valide des images, pas du code. Chaque version doit donc arriver testée, avec une demande de fusion prête et des explications en tableaux. Cette compétence est la liste de contrôle d'une livraison. Les règles viennent de `CLAUDE.md` (c'est lui qui fait foi en cas de doute).

## 1. Avant de coder

| Étape | Pourquoi |
|---|---|
| Relire la partie de `CLAUDE.md` qui concerne la demande (écran, données, historique) | Beaucoup de choses existent déjà (ex. panneaux QR v7.2, prévision v7.6) : ne pas refaire ce qui existe |
| Si l'écran change : **maquette en image** (HTML → capture PNG avec Playwright, `deviceScaleFactor: 2`) envoyée avec `SendUserFile`, puis attendre « OK » | Younes valide visuellement ; un écran codé sans maquette est souvent à refaire |
| Si plusieurs choix sont possibles : tableau d'options avec une recommandation | Il répond par un numéro ou une lettre |
| Ne jamais demander ni afficher le mot de passe admin Firebase | Il est connu de Younes seulement |

## 2. Coder (index.html)

- Tout reste dans `index.html` (HTML + CSS + JS, script classique : les fonctions sont globales). Seuls fichiers à part : `sw.js`, `firestore.rules`.
- Textes visibles par les **opérateurs** (`#v-start`, `#v-scan`, `#v-rep`, `#live`) : ajouter la traduction arabe « mix » dans `AR_X` (texte exact) ou `AR_R` (motif avec valeurs), y compris les `confirm()`. L'admin, les Excel et l'écran TV restent en français.
- Nouvelle donnée dans Firebase ou nouvelle écriture d'un opérateur → modifier `firestore.rules` (commentaire `vX.Y`), le copier dans `tests/firestore.rules` (fichier ignoré par git, mais lu par l'émulateur) et prévoir le **rappel des règles à recoller**.
- Exposer ce qu'il faut pour les tests (`window.__xxx`) plutôt que de tester l'interface seulement.

## 3. Version et documentation (obligatoire à chaque changement)

1. Pastille : `<span class="ver" id="ver">vX.Y · JJ/MM/AAAA</span>` (version + 1, **date du jour**) — **à chaque demande de fusion, même de documentation seulement** (choix B de Younes, 06/12/2026). Si `sw.js` change, mettre aussi la version dans sa constante `V` (sinon les téléphones gardent l'ancienne copie).
2. `CLAUDE.md` :
   - « état actuel : vX.Y » ;
   - une ligne **en haut** du tableau « Historique des versions (3 dernières) » : demande de Younes, ce qui change, noms des fonctions / éléments (`#id`), tests ; **retirer la plus ancienne** (CLAUDE.md garde 3 lignes, il est relu à chaque message) ;
   - la **même ligne en haut** du tableau de `HISTORIQUE.md` (historique complet) et le nom du test dans sa « Liste des tests par version » ;
   - les tableaux de données (chemins Firebase, champs) et la ligne « Dernières versions » des tests si besoin ;
   - corriger toute ligne devenue fausse.
3. Vérifier la syntaxe JS :
   ```bash
   node -e "const h=require('fs').readFileSync('index.html','utf8');[...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].forEach(x=>new Function(x[1]));console.log('ok')"
   ```

## 4. Tests

- Nouveau test `tests/vXY.test.js` (en ligne, avec l'émulateur : aides `tests/emu.js`) et/ou `tests/vXYb.test.js` (local). Ajouter le nom dans la liste des tests de `CLAUDE.md`.
- Lancer le nouveau test, puis **toute la suite** (`cd tests && npm test`, en arrière-plan, **jamais 2 lancements en même temps** : l'émulateur est partagé).
- Si un ancien test casse : comprendre pourquoi. Si c'est le nouveau comportement voulu, adapter le test avec un commentaire `vX.Y` ; sinon c'est un bug, le corriger. Relancer les tests concernés. Un test qui casse puis passe seul (ex. `v614`) est instable, pas un bug de la version.
- Pour un écran visible : capture d'écran (`SHOT=<dossier> node --test …`), la regarder avant d'affirmer que c'est bon.

## 5. Branche, commit, demande de fusion

- **Jamais sur `main`.** Branche nommée comme la version : `git checkout -b vX.Y` depuis `main` à jour.
- Si une version précédente n'est pas encore fusionnée : construire par-dessus et créer la branche de la **dernière** version (l'ancienne demande est fermée par `gh api -X PATCH repos/yobl098/Inventaire/pulls/<n> -f state=closed`).
- Commit en français ; terminer le message par les lignes d'attribution demandées par la session. Pas de nom de modèle dans les commits. Ne pas committer de fichier d'analyse réel (données d'opérateurs).
- `git push -u origin vX.Y` (si le hook signale « pas de branche distante » alors que le push a réussi : `git update-ref refs/remotes/origin/vX.Y HEAD` + `git config branch.vX.Y.remote origin` + `git config branch.vX.Y.merge refs/heads/vX.Y`).
- Créer la demande de fusion soi-même (corps dans un fichier, terminé par les lignes de la session) :
  ```bash
  gh api repos/yobl098/Inventaire/pulls -f title="vX.Y : …" -f head=vX.Y -f base=main -F body=@pr.md --jq .html_url
  ```
  La fusion directe par Claude est refusée par l'environnement : c'est Younes qui fusionne.

## 6. Message final à Younes (en français, en tableaux)

1. Ce qui arrive : tableau `# · Nouveauté · Où la trouver`.
2. « À savoir » : limites honnêtes (mode Libre seulement, estimation, etc.).
3. Ses actions, toujours avec **le même lien** :
   https://github.com/yobl098/Inventaire/pulls → ouvrir « vX.Y » → « Merge pull request » → « Confirm merge » (jamais de lien `pull/new/…`).
4. Si `firestore.rules` a changé : « ⚠️ Règles Firebase à recoller » + proposer de les envoyer. Quand il le demande, donner le lien https://console.firebase.google.com/project/inventaire-galia/firestore/rules et le fichier complet dans un bloc de code (tout effacer → coller → Publier).

## Après la fusion (quand Younes dit « c'est fusionné »)

- `git fetch origin main` puis vérifier la pastille sur `main` (`git show origin/main:index.html | grep -o 'id="ver">[^<]*'`). Le site GitHub Pages n'est pas joignable depuis la session : lui demander de vérifier la pastille sur l'iPhone (1 à 2 minutes de mise en ligne).
- Rappeler d'envoyer le 🧪 fichier d'analyse après le prochain inventaire (compétence `analyse-inventaire`).
