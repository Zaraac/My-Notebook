/* Desenha os ícones do app. Precisa do Playwright: node tools/icons.js */
const { chromium } = require('playwright'), path = require('path');
const art = `<path d="M34 30h31M34 45h20" stroke="#fff" stroke-width="8.5" stroke-linecap="round"/>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, s, k] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable', 512, .72], ['apple-touch-icon', 180, .86]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" style="display:block"><rect width="100" height="100" fill="#d5333c"/><rect width="${50 - 34 * k}" height="100" fill="#a52835"/><rect x="${50 + 28 * k}" width="${7 * k}" height="100" fill="#8d1f30"/><g transform="translate(50 50) scale(${k}) translate(-50 -50)">${art}</g></svg>`);
    await p.screenshot({ path: path.join(__dirname, '../icons', n + '.png') });
  }
  await b.close();
})();
