/* Desenha os ícones do app. Precisa do Playwright: node tools/icons.js */
const { chromium } = require('playwright'), path = require('path');
const art = `<rect x="22" y="14" width="62" height="74" rx="6" fill="#8a5a00" opacity=".35"/><rect x="18" y="10" width="62" height="74" rx="6" fill="#d5333c"/><path d="M18 16a6 6 0 0 1 6-6h7v74h-7a6 6 0 0 1-6-6Z" fill="#000" opacity=".16"/><rect x="38" y="24" width="35" height="22" rx="3" fill="#fffefa"/><path d="M43 32h25M43 39h16" stroke="#14213d" stroke-width="3" stroke-linecap="round"/>${[20, 32, 44, 56, 68].map(y => `<path d="M12 ${y + 3}q0-6 7-6t7 6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`).join('')}`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, s, k] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable', 512, .72], ['apple-touch-icon', 180, .86]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" style="display:block"><rect width="100" height="100" fill="#f2b52d"/><g transform="translate(50 50) scale(${k}) translate(-49 -48)">${art}</g></svg>`);
    await p.screenshot({ path: path.join(__dirname, '../icons', n + '.png') });
  }
  await b.close();
})();
