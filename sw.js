/* Faz o caderno abrir sem internet.
   Bibliotecas, fontes e ícones: direto da cópia guardada. Se trocar algum, mude o número da CAIXA.
   Página e código do app: rede primeiro, com a cópia guardada como reserva. */
const CAIXA = 'my-notebook-1';
const FIXOS = ['pdf.min.js', 'pdf.worker.min.js', 'vendor/firebase.js',
  'fonts/andika-latin-400-normal.woff2', 'fonts/andika-latin-700-normal.woff2', 'fonts/caveat-latin-500-normal.woff2',
  'fonts/oleo-script-latin-700-normal.woff2', 'fonts/patrick-hand-latin-400-normal.woff2', 'fonts/special-elite-latin-400-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', 'icons/apple-touch-icon.png'];
const APP = ['./', 'config.js', 'nuvem.js', 'manifest.webmanifest'];
const url = p => new URL(p, self.registration.scope).href;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CAIXA);
  await c.addAll([...FIXOS, ...APP].map(p => new Request(url(p), { cache: 'reload' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  /* outros sites do mesmo endereço (usuario.github.io) dividem este espaço: só apaga o que é nosso */
  for (const k of await caches.keys()) if (k.startsWith('my-notebook-') && k !== CAIXA) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const limpo = r.url.split(/[?#]/)[0];
  const alvo = r.mode === 'navigate' && [url('./'), url('index.html')].includes(limpo) ? url('./') : limpo;
  if (FIXOS.some(p => url(p) === alvo)) e.respondWith(caches.match(alvo).then(c => c || fetch(r)));
  else if (APP.some(p => url(p) === alvo)) e.respondWith(redePrimeiro(e, alvo));
});

async function redePrimeiro(e, alvo) {
  const c = await caches.open(CAIXA), guardada = await c.match(alvo);
  const rede = fetch(alvo, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await c.put(alvo, r.clone());
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  if (!guardada) return rede;
  const demora = new Promise(ok => setTimeout(() => ok(guardada), 3000));
  return Promise.race([rede.then(r => r.ok ? r : guardada, () => guardada), demora]);
}
