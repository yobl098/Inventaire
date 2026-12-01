# v2.4 — Temps de lecture, réglages simplifiés, quitter l'inventaire, durée X.XX — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Livrer la v2.4 : mesurer le temps de lecture réel de chaque Galia, ne garder que la validation automatique, permettre de quitter/annuler un inventaire, afficher la durée moyenne par Galia en `X.XX s`.

**Architecture:** Tout reste dans `index.html` (une seule page, sans build). Les tests sont des scripts Node + Playwright (Chromium déjà installé) qui servent `index.html` en local, redirigent les CDN vers des copies locales (`tests/node_modules`) et utilisent une fausse caméra (`--use-file-for-fake-video-capture`).

**Tech Stack:** HTML/CSS/JS sans framework, SheetJS `xlsx@0.18.5`, `jsqr@1.4.0`, Playwright (préinstallé), Node 22.

**Spec:** `docs/superpowers/specs/2026-12-01-inventaire-multi-operateurs-design.md` (§7 et §7 bis)

## Global Constraints

- Un seul fichier applicatif : `index.html` ; vérifier la syntaxe JS avant chaque commit (`node --check` sur les scripts extraits).
- Pastille : `v2.4 · 01/12/2026` ; ajouter la ligne v2.4 en tête de l'historique de `CLAUDE.md`.
- Interface en **français**.
- Durée moyenne par Galia : **secondes avec 2 décimales**, affichage `X.XX s` (ex. `3.85 s`) ; dans l'Excel, **un nombre** (format `0.00`).
- Aucune modification du décodage QR lui-même (étape 0 = mesurer seulement).
- Données existantes (`localStorage` clé `inv_galia_v1`) : ne pas casser un inventaire en cours ouvert avec la v2.3.

## Review Focus

1. **Saisie manuelle au clavier** (doit **toujours** rester possible quand la caméra ne lit pas) après suppression du mode « Touche Entrée » : un opérateur qui tape un n° Galia lentement ne doit pas voir son numéro partiel envoyé puis effacé → le mode automatique n'envoie seul qu'un code **complet** ; Entrée envoie toujours. (Test : Task 2.)
2. **Quitter par erreur** : appui accidentel sur « Quitter » → confirmation obligatoire, rien n'est effacé si on annule. (Test : Task 3.)
3. **Inventaire en cours ouvert depuis la v2.3** (scans sans temps de lecture) : rapport et Excel s'affichent sans erreur, temps de lecture « non mesuré ». (Test : Task 4.)
4. **Galia saisi à la main ou lu par OCR** : pas de temps de lecture caméra fiable → exclu de la moyenne, cellule vide dans l'Excel. (Test : Task 4.)
5. **Inventaire avec 0 Galia** clôturé : durée moyenne `—` (pas `NaN s`), Excel sans erreur. (Test : Task 1.)

---

### Task 1: Banc de test + durée moyenne par Galia en X.XX s

**Files:**
- Create: `tests/package.json` (devDependencies : `xlsx@0.18.5`, `jsqr@1.4.0`, `qrcode@1.5.4` pour générer la vidéo de test)
- Create: `tests/harness.js`
- Create: `tests/v24.test.js`
- Create: `tests/.gitignore` (`node_modules/`, `*.y4m`, `out/`)
- Modify: `index.html` (`repLines()` ligne ~234, `xlsBlob()` ~309, pastille)
- Modify: `CLAUDE.md` (historique)

**Interfaces:**
- Produces: `harness.js` exporte `async function openApp({camera?:boolean, storage?:object}) -> {page, browser, errors:string[]}` (serveur HTTP local sur `index.html`, routes `**/xlsx.full.min.js` et `**/jsQR.min.js` vers `tests/node_modules`, `**/zxing-wasm*/**` interrompu, profil `iPhone 13`, `acceptDownloads`, caméra factice depuis `tests/out/cam.y4m` générée par `async function makeCam()` si `camera`), `async function startInventory(page,{rack,shop})`, `async function typeScan(page, code)` (ouvre Réglages si fermé, tape, Entrée), `async function closeInventory(page, n)`, `async function downloadXlsx(page) -> object` (feuilles lues par SheetJS en tableaux).
- Produces: `fmtPer(ms:number) -> string` dans `index.html` : `'3.85 s'` ; `'—'` si `ms` n'est pas un nombre > 0.

- [ ] **Step 1: Écrire les tests**

```js
// tests/v24.test.js (extrait Task 1)
test('durée moyenne par Galia en X.XX s', async () => {
  const {page} = await openApp();
  await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await typeScan(page,'S400111111'); await typeScan(page,'S400111112');
  await closeInventory(page,2);
  const txt = await page.textContent('#rtab');
  assert.match(txt, /Durée moyenne par Galia\s*\d+\.\d{2} s/);
  const x = await downloadXlsx(page);
  const row = x.Rapport.find(r=>r[0]==='Durée moyenne par Galia (s)');
  assert.equal(typeof row[1],'number');
});
test('0 Galia : durée moyenne = —', async () => {
  const {page,errors} = await openApp();
  await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await closeInventory(page,0);
  assert.match(await page.textContent('#rtab'), /Durée moyenne par Galia\s*—/);
  assert.deepEqual(errors,[]);
});
```

- [ ] **Step 2: `cd tests && npm install && node v24.test.js` → FAIL** (format actuel `3 s`, pas de ligne `(s)` numérique)

- [ ] **Step 3: Implémenter** `fmtPer(ms)` ; `repLines()` affiche `fmtPer(r.per)` ; dans `xlsBlob()` la ligne Excel devient `['Durée moyenne par Galia (s)', Number((r.per/1000).toFixed(2))]` (cellule `z:'0.00'`), ou `'—'` si 0 Galia. Pastille `v2.4 · 01/12/2026`.

- [ ] **Step 4: `node v24.test.js` → PASS ; `node --check` sur le JS extrait → OK**

- [ ] **Step 5: Commit** `v2.4 (1/4) : banc de test + durée par Galia en X.XX s`

### Task 2: Réglages — validation automatique seule

**Files:** Modify `index.html` (`<select id="mode">` ligne ~138, écouteur `input` ~263, `$('mode')` ~285)

**Interfaces:**
- Consumes: `openApp`, `typeScan` (Task 1).
- Produces: `isComplete(v:string) -> boolean` : vrai si `normG(v)` non vide, ou `/^(400\d{6}|0\d{8})$/`, ou `isRef(v)`.

- [ ] **Step 1: Tests**

```js
test('bouton saisie manuelle visible et fonctionnel', async () => {
  const {page} = await openApp(); await startInventory(page,{rack:'C01',shop:'Glaçage'});
  assert.ok(await page.isVisible('#b-man'));
  await page.click('#b-man'); await page.keyboard.type('400111111'); await page.keyboard.press('Enter');
  assert.match(await page.textContent('#fb'), /400111111/);
});
test('plus de choix Touche Entrée ni mention Zebra', async () => {
  const {page} = await openApp();
  assert.equal(await page.$('#mode'), null);
  assert.doesNotMatch(await page.textContent('details'), /Zebra/i);
});
test('saisie lente : un numéro partiel n\'est pas envoyé', async () => {
  const {page} = await openApp(); await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await page.click('summary'); await page.type('#scan','40011',{delay:400});
  await page.waitForTimeout(600);
  assert.equal(await page.inputValue('#scan'),'40011');
  await page.type('#scan','1111',{delay:400});   // numéro complet → envoi auto
  await page.waitForTimeout(600);
  assert.match(await page.textContent('#fb'), /400111111/);
});
```

- [ ] **Step 2: Lancer → FAIL**
- [ ] **Step 3: Implémenter** : supprimer le bloc `select#mode` et son écouteur ; `S.mode='auto'` forcé au chargement ; dans l'écouteur `input`, n'appeler `handle()` après 250 ms que si `isComplete(inp.value.trim())` ; Entrée inchangée ; libellé du champ : « Saisie manuelle (Entrée pour valider) ». Ajouter sous la caméra (à côté de `#b-ocr`, visible dès que l'écran de scan est affiché, caméra allumée ou non) un bouton `#b-man` « ⌨️ Saisir le n° à la main » qui ouvre Réglages, fait défiler jusqu'à `#scan` et lui donne le focus (clavier numérique : `inputmode="numeric"`).
- [ ] **Step 4: Lancer → PASS (tests Task 1 compris)**
- [ ] **Step 5: Commit** `v2.4 (2/4) : réglages, validation automatique seule`

### Task 3: Quitter / annuler l'inventaire

**Files:** Modify `index.html` (zone `.act` ligne ~129 + gestionnaires près de `b-new-ok`)

**Interfaces:**
- Produces: boutons `#b-quit` (écran scan, sous la zone d'actions, style `dan`), modale `#m-quit` avec `#b-quit-xls` (« Exporter Excel d'abord »), `#b-quit-ok` (« Oui, quitter »), `#b-quit-no` (« Continuer l'inventaire »).

- [ ] **Step 1: Tests**

```js
test('quitter : annuler ne perd rien', async () => {
  const {page} = await openApp(); await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await typeScan(page,'S400111111');
  await page.click('#b-quit'); await page.click('#b-quit-no');
  assert.equal(await page.textContent('#c-g'),'1');
});
test('quitter : confirmer revient à l\'accueil et vide l\'inventaire', async () => {
  const {page} = await openApp(); await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await typeScan(page,'S400111111');
  await page.click('#b-quit'); await page.click('#b-quit-ok');
  assert.ok(await page.isVisible('#v-start'));
  const S = await page.evaluate(()=>JSON.parse(localStorage.inv_galia_v1));
  assert.equal(S.sess,null); assert.equal(S.scans.length,0);
});
```

- [ ] **Step 2: Lancer → FAIL**
- [ ] **Step 3: Implémenter** : texte de la modale « Quitter l'inventaire ? Les N Galia scannés seront effacés. » ; `#b-quit-xls` appelle `exportXls()` (fonctionne avant clôture : rapport avec Fin = maintenant, comptage manuel « — ») ; `#b-quit-ok` arrête la caméra et fait comme `#b-new-ok`.
- [ ] **Step 4: Lancer → PASS**
- [ ] **Step 5: Commit** `v2.4 (3/4) : quitter / annuler l'inventaire`

### Task 4: Temps de lecture

**Files:** Modify `index.html` (objet `D` et `loop()` ~439, `handle()` ~240, `diagLines()`, `xlsBlob()`) ; `CLAUDE.md` (historique v2.4 + section diagnostic)

**Interfaces:**
- Consumes: `D`, `S.sess.diag`, `diagLines(d)` (v2.3).
- Produces: variable `seenAt:number|0` ; chaque scan caméra porte `rt` (ms) ; `S.sess.diag` gagne `rtAvg`, `rtMax`, `rtN` ; `diagLines` ajoute `['Temps de lecture moyen / max', 'X.XX s / X.XX s (N Galia)']` ou `'non mesuré'`.

- [ ] **Step 1: Tests**

```js
test('caméra : temps de lecture mesuré', async () => {
  const {page,errors} = await openApp({camera:true}); await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await page.click('#b-cam'); await page.waitForTimeout(4000); await page.click('#b-cam');
  await closeInventory(page,1);
  assert.match(await page.textContent('#rtab'), /Temps de lecture moyen \/ max\s*\d+\.\d{2} s \/ \d+\.\d{2} s \(1 Galia\)/);
  const x = await downloadXlsx(page);
  assert.equal(typeof x.Galia[1][x.Galia[0].indexOf('Temps lecture (s)')],'number');
  assert.deepEqual(errors,[]);
});
test('saisie manuelle : exclue de la moyenne', async () => {
  const {page} = await openApp(); await startInventory(page,{rack:'C01',shop:'Glaçage'});
  await typeScan(page,'S400111111'); await closeInventory(page,1);
  assert.match(await page.textContent('#rtab'), /Temps de lecture[^\n]*non mesuré/);
});
test('inventaire ouvert en v2.3 (sans rt) : pas d\'erreur', async () => {
  const old={scans:[{g:'400111111',r:'',e:'',t:Date.now()-5000,o:'',m:0}],dup:0,nok:0,
    sess:{rack:'C01',shop:'Glaçage',op:'',start:Date.now()-9000,end:null,man:null}};
  const {page,errors} = await openApp({storage:old});
  await closeInventory(page,1);
  assert.match(await page.textContent('#rtab'), /VALIDÉ/); assert.deepEqual(errors,[]);
});
```

- [ ] **Step 2: Lancer → FAIL**
- [ ] **Step 3: Implémenter** : dans `loop()`, si l'image contient au moins un code et `seenAt===0` → `seenAt=performance.now()` ; si aucune image avec code pendant 1500 ms → `seenAt=0`. Dans `handle()`, à l'ajout d'un nouveau Galia avec `manual` falsy et `seenAt>0` → `rt=Math.round(performance.now()-seenAt)`, puis `seenAt=0`. Les Galia saisis (`m=1`) ou lus par OCR (`m=2`) n'ont pas de `rt`. À la clôture, calculer `rtAvg/rtMax/rtN` dans `S.sess.diag` (même si `D.n===0`, alors `'non mesuré'`). Colonne Excel `Temps lecture (s)` (nombre `0.00`, vide sans `rt`). Pastille déjà à v2.4 ; ligne v2.4 dans `CLAUDE.md`.
- [ ] **Step 4: Lancer tous les tests → PASS ; `node --check` → OK**
- [ ] **Step 5: Commit + push** `v2.4 (4/4) : temps de lecture` sur la branche `v2.4-temps-lecture`, lien de merge à Younes.
