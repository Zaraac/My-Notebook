/* Roda nos emuladores do Firebase: npm run test:nuvem */
const { test, before, after } = require('node:test'), assert = require('node:assert');
const { chromium, servidor, abrir, guardado, paginas, tinta, tracos, irPara, risco, ate, RAIZ } = require('./apoio');
let b; const abertos = [], TELA = { viewport: { width: 420, height: 800 } };
before(async () => { b = await chromium.launch(); });
after(async () => { await b.close(); abertos.forEach(s => s.fechar()); });
const site = async nome => {
  const s = await servidor({ apiKey: 'demo', authDomain: 'demo-notebook.firebaseapp.com', projectId: 'demo-notebook', appId: 'demo',
    emulador: { auth: 'http://127.0.0.1:9099', firestore: 8080, pessoa: { sub: nome, email: nome + '@example.com', email_verified: true } } });
  abertos.push(s); return s.url;
};
async function entrar(url) {
  const c = await b.newContext(TELA), p = await abrir(c, url); p.c = c;
  await p.click('#home'); await p.click('text=Entrar com o Google'); await p.waitForSelector('text=Sair de'); return p;
}
const salvo = p => ate(async () => (await p.textContent('#shelf .state')) === 'Salvo na nuvem' && !(await paginas(p)).some(x => x.dirty) && !(await guardado(p, 'up:')).length, 'tudo salvo na nuvem');
const voltar = p => p.click('#books button:not(.new)');

test('dois aparelhos: texto, foto, edição ao vivo, sem internet e conflito', async () => {
  const url = await site('ana'), a = await entrar(url);
  await voltar(a); await irPara(a, /^1 de/); await risco(a);
  await a.setInputFiles('#file', RAIZ + '/icons/icon-512.png'); await a.click('text=Redondo'); await a.click('text=Colar no caderno');
  await ate(async () => (await paginas(a)).some(x => x.obj.some(o => o.k === 'photo')), 'foto colada'); await salvo(a);

  const z = await entrar(url);
  await ate(async () => (await tracos(z)) === 2, 'caderno chegou no segundo aparelho');
  assert.equal((await guardado(z, 'nb:')).length, 1, 'o exemplo não duplica');
  await voltar(z); await irPara(z, /^1 de/);
  await ate(async () => (await guardado(z, 'im:')).length === 1, 'foto baixada da nuvem');

  await risco(a, .75); await ate(async () => (await tracos(z)) === 3, 'edição ao vivo');

  await z.c.setOffline(true); await risco(z, .2);
  assert.equal((await paginas(z)).filter(x => x.dirty).length, 1);
  await risco(a, .85); await salvo(a);
  await z.c.setOffline(false);
  const com = async p => (await paginas(p)).map(tinta).filter(Boolean).sort().join();
  await ate(async () => (await com(z)) === '4,4', 'as duas versões guardadas', 60000);
  await salvo(z); await ate(async () => (await com(a)) === '4,4', 'e no primeiro aparelho também', 30000);
  assert.deepEqual([...a.erros, ...z.erros], []); await a.c.close(); await z.c.close();
});

test('foto maior que uma parte vai e volta igual', async () => {
  const p = await entrar(await site('bia'));
  const ok = await p.evaluate(async () => {
    const n = Nuvem.abrir({ ...FIREBASE_CONFIG, projectId: 'demo-notebook' }), uid = await new Promise(r => n.aoTrocar(u => u && r(u.id))), f = n.banco(uid).fotos;
    const d = new Uint8Array(2000000).map((_, i) => i * 7 % 251); await f.enviar('grande', new Blob([d], { type: 'image/png' }));
    const v = await f.baixar('grande'), w = new Uint8Array(await v.arrayBuffer()); return v.type === 'image/png' && w.length === d.length && w.every((x, i) => x === d[i]);
  }).catch(e => String(e));
  assert.equal(ok, true); await p.c.close();
});

test('ninguém lê nem grava os cadernos de outra pessoa', async () => {
  const token = async sub => (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ postBody: 'providerId=google.com&id_token=' + encodeURIComponent(JSON.stringify({ sub, email: sub + '@example.com', email_verified: true })), requestUri: 'http://localhost', returnSecureToken: true }) })).json());
  const [caio, duda] = [await token('caio'), await token('duda')], base = 'http://127.0.0.1:8080/v1/projects/demo-notebook/databases/(default)/documents/';
  const pede = async (t, path, method = 'GET') => (await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(t && { authorization: 'Bearer ' + t.idToken }) }, ...(method === 'PATCH' && { body: '{"fields":{"u":{"integerValue":"1"}}}' }) })).status;
  for (const path of [`data/users/${caio.localId}/nb_x`, `data/users/${caio.localId}/nb_x/pages/p`, `imagens/${caio.localId}/fotos/f`]) {
    assert.equal(await pede(caio, path, 'PATCH'), 200); assert.equal(await pede(caio, path), 200);
    for (const t of [duda, null]) for (const m of ['GET', 'PATCH', 'DELETE']) assert.equal(await pede(t, path, m), 403, m + ' ' + path);
  }
  assert.equal(await pede(caio, 'outra/coisa', 'PATCH'), 403);
});

test('sair volta ao modo local e outra conta não vê os cadernos', async () => {
  const p = await entrar(await site('eva')); await voltar(p); await irPara(p, /^1 de/); await risco(p); await p.click('#home'); await salvo(p);
  await Promise.all([p.waitForEvent('load'), p.click('text=Sair de')]); await p.waitForTimeout(800);
  await p.click('#home'); await p.waitForSelector('text=Entrar com o Google'); assert.equal(await tracos(p), 2);
  await p.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.FIREBASE_CONFIG=${JSON.stringify({ apiKey: 'demo', authDomain: 'x', projectId: 'demo-notebook', appId: 'demo', emulador: { auth: 'http://127.0.0.1:9099', firestore: 8080, pessoa: { sub: 'fabi', email: 'fabi@example.com', email_verified: true } } })}` }));
  await p.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
  await p.reload(); await p.waitForTimeout(800); await p.click('#home'); await p.click('text=Entrar com o Google'); await p.waitForSelector('text=Sair de fabi');
  await p.waitForTimeout(1500); const id = (await guardado(p, 'uid'))[0][1];
  assert.ok(id); assert.equal((await guardado(p, '')).filter(([k]) => /\/nb:/.test(k)).length, 0, 'conta nova começa sem os cadernos da outra');
  assert.deepEqual(p.erros, []); await p.c.close();
});
