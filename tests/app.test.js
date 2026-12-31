const { test, before, after } = require('node:test'), assert = require('node:assert'), fs = require('fs');
const { chromium, servidor, abrir, guardado, paginas, tracos, irPara, risco, ate, RAIZ } = require('./apoio');
let b, s; const TELA = { viewport: { width: 420, height: 800 }, acceptDownloads: true };
before(async () => { b = await chromium.launch(); s = await servidor(); });
after(async () => { await b.close(); s.fechar(); });
const foto = RAIZ + '/icons/icon-192.png';
const baixar = async (p, botao) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(botao)]); return d; };

test('escreve, guarda no aparelho e não chama nenhum site de fora', async () => {
  const c = await b.newContext(TELA), p = await abrir(c, s.url);
  await irPara(p, /^1 de/); await risco(p); await risco(p, .7);
  const antes = await paginas(p), n = await tracos(p);
  assert.equal(n, 3, 'dois riscos novos e o do exemplo');
  assert.ok(antes.some(x => x.obj.some(o => o.a === 'gato')), 'a página de exemplo também fica guardada');
  await p.reload(); await p.waitForTimeout(600);
  assert.equal(await tracos(p), n);
  assert.match(await p.textContent('#where'), /^1 de/);
  assert.equal(await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length >= 4), true);
  await p.click('#home');
  assert.equal(await p.isVisible('#conta'), false, 'sem Firebase não há botão de entrar');
  assert.deepEqual(p.erros, []); assert.deepEqual(p.fora, []); await c.close();
});

test('baixa o caderno em PDF e importa esse PDF', async () => {
  const c = await b.newContext(TELA), p = await abrir(c, s.url);
  await p.click('#menu'); await p.click('role=tab[name="Arquivos"]'); await p.click('text=Baixar o caderno em PDF'); await p.waitForSelector('text=Baixar PDF', { timeout: 60000 });
  const d = await baixar(p, '#sheet .big'), arq = await d.path(), bytes = fs.readFileSync(arq);
  assert.equal(d.suggestedFilename(), 'Meu caderno.pdf');
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  await p.setInputFiles('#file', { name: 'aula.pdf', mimeType: 'application/pdf', buffer: bytes });
  await p.click('text=Criar um caderno novo com ele');
  await ate(async () => (await guardado(p, 'im:')).length === 16, '16 páginas importadas', 40000);
  assert.deepEqual(p.erros, []); await c.close();
});

test('abre e guarda sem internet', async () => {
  const c = await b.newContext(TELA), p = await abrir(c, s.url);
  await p.evaluate(() => navigator.serviceWorker.ready); await ate(() => p.evaluate(() => !!navigator.serviceWorker.controller), 'service worker no comando');
  await c.setOffline(true);
  await p.reload(); await p.waitForFunction(() => document.getElementById('where').textContent);
  await irPara(p, /^1 de/); await risco(p);
  await p.reload(); await p.waitForTimeout(600);
  assert.equal(await tracos(p), 2);
  assert.equal(await p.evaluate(() => document.fonts.load('20px Caveat').then(f => f.length)), 1);
  assert.deepEqual(p.erros, []); await c.close();
});

test('a cópia de segurança leva cadernos e fotos para outro aparelho, sem duplicar nem apagar', async () => {
  const c1 = await b.newContext(TELA), p1 = await abrir(c1, s.url);
  await irPara(p1, /^1 de/); await risco(p1);
  await p1.setInputFiles('#file', foto); await p1.click('text=Redondo'); await p1.click('text=Colar no caderno');
  await ate(async () => (await paginas(p1)).some(x => x.obj.some(o => o.k === 'photo')), 'foto colada'); await p1.waitForTimeout(600);
  await p1.click('#home'); await p1.click('text=Baixar cópia de segurança'); await p1.waitForSelector('#sheet .big');
  const arq = await (await baixar(p1, '#sheet .big')).path(), copia = { name: 'c.json', mimeType: 'application/json', buffer: fs.readFileSync(arq) };

  const c2 = await b.newContext(TELA), p2 = await abrir(c2, s.url);
  await p2.click('#home'); await p2.setInputFiles('#bkp', copia); await p2.waitForSelector('text=1 caderno restaurado.');
  await p2.waitForTimeout(500);
  const limpa = l => l.map(({ k, ink, obj, paper }) => ({ k, ink, obj, paper })).sort((a, z) => a.k < z.k ? -1 : 1);
  assert.deepEqual(limpa(await paginas(p2)), limpa(await paginas(p1)));
  assert.equal((await guardado(p2, 'im:')).length, 1);
  await p2.setInputFiles('#bkp', copia); await p2.waitForSelector('text=Esses cadernos já estavam aqui.');

  await p1.click('#books button:not(.new)'); await risco(p1, .75); await p1.click('#home');
  await p1.setInputFiles('#bkp', copia); await p1.waitForSelector('text=1 caderno restaurado.');
  assert.equal((await guardado(p1, 'nb:')).length, 2, 'o caderno alterado continua, e a cópia entra ao lado');
  await p1.setInputFiles('#bkp', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"oi":1}') });
  await p1.waitForSelector('text=Esse arquivo não é uma cópia');
  assert.deepEqual([...p1.erros, ...p2.erros], []); await c1.close(); await c2.close();
});

test('página cheia continua leve no traço e na borracha', async t => {
  const c = await b.newContext(TELA), p = await abrir(c, s.url);
  await irPara(p, /^1 de/); await risco(p);
  /* enche a página com 1.500 traços curtos, pela própria cópia de segurança */
  await p.click('#home'); await p.click('text=Baixar cópia de segurança'); await p.waitForSelector('#sheet .big');
  const d = JSON.parse(fs.readFileSync(await (await baixar(p, '#sheet .big')).path())), cheia = d.paginas.find(x => JSON.parse(x[1]).obj.some(o => o.a === 'gato'));
  const pg = JSON.parse(cheia[1]);
  pg.ink = Array.from({ length: 1500 }, (_, i) => { const x = 95 + i % 50 * 9, y = 120 + Math.floor(i / 50) * 22; return { t: 'c', c: '#1d2b53', p: [x, y, 2, x + 4, y + 9, 2, x + 7, y, 2] }; });
  cheia[1] = JSON.stringify(pg); d.livros[0].id = 'cheio'; d.paginas = d.paginas.map(([k, v]) => ['cheio:' + k.split(':')[1], v]);
  const c2 = await b.newContext(TELA), q = await abrir(c2, s.url);
  await q.click('#home'); await q.setInputFiles('#bkp', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); await q.waitForSelector('text=1 caderno restaurado.');
  await q.click('#books button:not(.new)'); await irPara(q, /^1 de/);
  const medir = async f => {
    await q.evaluate(() => { window.q = []; let a = performance.now(); (function l() { const n = performance.now(); window.q.push(n - a); a = n; window.r = requestAnimationFrame(l); })(); });
    await f(); return q.evaluate(() => { cancelAnimationFrame(r); return window.q.sort((a, b) => a - b)[Math.floor(window.q.length * .95)]; });
  };
  const traco = await medir(() => risco(q));
  await q.click('#t-borracha'); const bx = await q.locator('#cv').boundingBox(), n0 = await tracos(q);
  const borracha = await medir(async () => { await q.mouse.move(bx.x + 120, bx.y + 250); await q.mouse.down(); await q.mouse.move(bx.x + 300, bx.y + 300, { steps: 15 }); await q.mouse.up(); await q.waitForTimeout(700); });
  t.diagnostic(`95% dos quadros: traço ${traco.toFixed(1)} ms, borracha ${borracha.toFixed(1)} ms`);
  assert.notEqual(await tracos(q), n0, 'a borracha apagou');
  assert.ok(traco < 100 && borracha < 100); assert.deepEqual(q.erros, []); await c.close(); await c2.close();
});

test('menu em abas: painel ao lado no tablet, capa e modo escuro ficam guardados', async () => {
  const c = await b.newContext({ viewport: { width: 1180, height: 820 } }), p = await abrir(c, s.url);
  await p.click('#next'); await p.waitForTimeout(1000); await p.click('#menu');
  const folha = await p.locator('#cv').boundingBox(), painel = await p.locator('#sheet').boundingBox();
  assert.ok(folha.x + folha.width <= painel.x + 1, 'o painel não cobre o caderno');
  await p.click('text=Quadriculada'); await p.click('role=tab[name="Capa"]'); await p.fill('#in-title', 'Biologia'); await p.click('text=Bolinhas');
  await p.click('role=tab[name="Tela"]'); await p.click('text="Escuro"'); await p.click('#close'); await p.waitForTimeout(700);
  assert.equal((await p.locator('#cv').boundingBox()).width, 1088);
  await p.reload(); await p.waitForTimeout(600);
  assert.equal(await p.evaluate(() => document.body.hasAttribute('data-escuro')), true);
  const [, cad] = (await guardado(p, 'nb:'))[0]; assert.equal(cad.cover.title, 'Biologia'); assert.equal(cad.cover.pat, 3);
  assert.ok((await paginas(p)).some(x => x.paper === 1));
  await p.click('#home'); await p.click('#novo'); await p.waitForSelector('#in-title'); assert.equal(await p.inputValue('#in-title'), 'Caderno novo');
  assert.deepEqual(p.erros, []); await c.close();
});

test('as cores da capa têm contraste e a barra cabe em qualquer tela', async () => {
  const c = await b.newContext({ viewport: { width: 1180, height: 820 } }), p = await abrir(c, s.url);
  await p.click('#menu'); await p.click('role=tab[name="Capa"]');
  const lum = h => { const [r, g, z] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * z; };
  const contraste = (a, z) => { const [x, y] = [lum(a), lum(z)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  const cores = () => p.evaluate(() => ['--spine', '--desk', '--on'].map(k => document.body.style.getPropertyValue(k)));
  for (const modo of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme: modo });
    for (let i = 1; i <= 10; i++) {
      await p.click(`[aria-label="Cor ${i}"]`); const [barra, fundo, texto] = await cores();
      assert.ok(contraste('#ffffff', barra) >= 4.5, `barra ${i} ${modo}`); assert.ok(contraste(texto, fundo) >= 7, `texto ${i} ${modo}`);
    }
  }
  await p.click('#close');
  for (const [w, h] of [[1180, 820], [1024, 640], [844, 390], [820, 1180], [390, 844], [360, 640]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const t of ['#t-caneta', '#t-texto']) {
      await p.click(t); await p.waitForTimeout(100);
      const ruim = await p.evaluate(() => { const r = [...document.querySelectorAll('#tools button,#opts button')].map(e => e.getBoundingClientRect()); return r.some(a => a.left < 0 || a.top < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) || r.some((a, i) => r.some((z, j) => j > i && a.left < z.right - 1 && z.left < a.right - 1 && a.top < z.bottom - 1 && z.top < a.bottom - 1)); });
      assert.equal(ruim, false, `${w}x${h} ${t}`);
    }
  }
  assert.deepEqual(p.erros, []); await c.close();
});
