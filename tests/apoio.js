/* Servidor local e gestos usados pelos testes. O site fica em /My-Notebook/, como no GitHub Pages. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { html: 'text/html', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', woff2: 'font/woff2' };
async function servidor(config) {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (!p.startsWith('/My-Notebook/')) { r.writeHead(404); return r.end(); }
    p = p.slice('/My-Notebook/'.length) || 'index.html';
    if (p === 'config.js' && config) { r.writeHead(200, { 'content-type': TIPOS.js }); return r.end('window.FIREBASE_CONFIG=' + JSON.stringify(config)); }
    fs.readFile(path.join(RAIZ, p), (e, b) => {
      r.writeHead(e ? 404 : 200, { 'content-type': TIPOS[p.split('.').pop()] || 'text/plain' }); r.end(b);
    });
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/My-Notebook/`, fechar: () => { s.closeAllConnections(); s.close(); } };
}
async function abrir(ctx, url) {
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  p.erros = []; p.fora = [];
  p.on('pageerror', e => p.erros.push(String(e)));
  p.on('request', q => { if (!/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(q.url())) p.fora.push(q.url()); });
  await p.goto(url);
  await p.waitForFunction(() => document.getElementById('where').textContent);
  await p.waitForTimeout(400);
  return p;
}
/* lê o que está guardado no aparelho */
const guardado = (p, pre) => p.evaluate(pre => new Promise(ok => {
  const q = indexedDB.open('my-notebook', 1);
  q.onsuccess = () => {
    const s = q.result.transaction('kv').objectStore('kv'), r = IDBKeyRange.bound(pre, pre + '\uffff');
    const k = s.getAllKeys(r), v = s.getAll(r);
    v.onsuccess = () => { ok(k.result.map((x, i) => [x, v.result[i]])); q.result.close(); };
  };
}), pre);
const paginas = async p => (await guardado(p, 'pg:')).map(([k, r]) => ({ k, u: r.u, dirty: r.dirty, ...JSON.parse(r.s) }));
/* conta também a tinta que ficou dentro dos post-its */
const tinta = x => x.ink.length + x.obj.reduce((n, o) => n + (o.ink?.length || 0), 0);
const tracos = async p => (await paginas(p)).reduce((n, x) => n + tinta(x), 0);
async function irPara(p, texto) {
  for (let i = 0; i < 20 && !(await p.textContent('#where')).match(texto); i++) { await p.click('#next'); await p.waitForTimeout(900); }
}
async function risco(p, y = .5) {
  const b = await p.locator('#cv').boundingBox(), x = b.x + b.width * .4, Y = b.y + b.height * y;
  await p.click('#t-caneta');
  await p.mouse.move(x, Y); await p.mouse.down();
  for (let i = 1; i <= 12; i++) await p.mouse.move(x + i * 5, Y + Math.sin(i) * 8);
  await p.mouse.up(); await p.waitForTimeout(700);
}
async function ate(fn, oque, ms = 15000) {
  const fim = Date.now() + ms; let e;
  while (Date.now() < fim) { try { if (await fn()) return; } catch (x) { e = x; } await new Promise(r => setTimeout(r, 200)); }
  throw new Error('não aconteceu: ' + oque + (e ? ' (' + e.message + ')' : ''));
}
module.exports = { chromium, servidor, abrir, guardado, paginas, tinta, tracos, irPara, risco, ate, RAIZ };
