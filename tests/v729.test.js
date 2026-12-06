// v7.29 : version à chaque fusion (choix B) ; la pastille et le cache du service worker doivent porter la même version.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
test('v7.29 : pastille et cache sw.js identiques', () => {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), s = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  const v = h.match(/id="ver">v(\d+\.\d+) · \d\d\/\d\d\/\d{4}</)[1];
  assert.strictEqual(v, '7.29');
  assert.match(s, new RegExp(`const V = 'galia-v${v.replace('.', '\\.')}';`));
});
