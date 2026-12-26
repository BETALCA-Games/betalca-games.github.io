// Makes the link cards for X: chahan/r/<slug>/ with a picture and a page that leads to the game.
// Run after changing the titles or the look of the plate: node tools/chahan-cards.js (needs playwright)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const game = path.join(__dirname, '../chahan'), PAGE = 'https://betalca-games.github.io/chahan/';
// share of the serving: [raw, golden, burnt, spilled]
const LOOK = {
  kami: [0, 1, 0, 0], oh: [0.03, 0.93, 0.04, 0], tetsujin: [0.07, 0.85, 0.08, 0], meijin: [0.13, 0.75, 0.12, 0], parapara: [0.25, 0.62, 0.13, 0],
  madara: [0.36, 0.4, 0.24, 0], yuka: [0.1, 0.2, 0.05, 0.65], makkuro: [0.05, 0.15, 0.8, 0], namayake: [0.85, 0.15, 0, 0]
};
const DRAW = `window.__card = (title, [raw, good, burnt], bright) => {
  let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    const u = (i * 0.618034) % 1; lost[i] = 0;
    if (u < raw) heat[i] = rnd() * 0.22; else if (u < raw + good) heat[i] = 0.36 + rnd() * 0.28; else if (u < raw + good + burnt) heat[i] = 0.95 + rnd() * 0.3; else lost[i] = 1;
  }
  const c = canvas(1200, 630), g = c.getContext('2d'), sign = '"Dela Gothic One"';
  g.fillStyle = '#d5371f'; g.fillRect(0, 0, 1200, 630);
  if (bright) { g.fillStyle = '#e85a2c'; for (let i = 0; i < 24; i++) { const a = i * TAU / 24; g.beginPath(); g.moveTo(850, 330); g.arc(850, 330, 1200, a, a + TAU / 48); g.fill(); } }
  g.save(); servePlate({ lost, col, heat }, g, 850, 345, 1.6); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  const write = (t, x, y, size, color) => { g.font = '400 ' + size + 'px ' + sign; g.fillStyle = '#94200f'; g.fillText(t, x, y + size * 0.07); g.fillStyle = color; g.fillText(t, x, y); };
  write('振って！チャーハン', 60, 100, 42, '#ffc93c');
  const lines = title.length > 5 && title.endsWith('チャーハン') ? [title.slice(0, -5), 'チャーハン'] : title.startsWith('チャーハン') ? ['チャーハン', title.slice(5)] : [title];
  g.font = '400 100px ' + sign; const size = Math.min(118, 46000 / Math.max(...lines.map(t => g.measureText(t).width)));
  lines.forEach((t, i) => write(t, 54, 330 + (i - (lines.length - 1) / 2) * size * 1.2 + size * 0.35, size, '#fff4da'));
  write('30秒、鍋を振れ。', 60, 540, 36, '#fff4da');
  g.fillStyle = '#94200f'; g.fillRect(0, 598, 1200, 32); g.strokeStyle = '#ffc93c'; g.lineWidth = 3;
  for (let x = 2; x < 1200; x += 30) { g.beginPath(); g.moveTo(x, 625); g.lineTo(x + 27, 625); g.lineTo(x + 27, 603); g.lineTo(x + 6, 603); g.lineTo(x + 6, 618); g.lineTo(x + 20, 618); g.lineTo(x + 20, 610); g.lineTo(x + 13, 610); g.stroke(); }
  return c.toDataURL('image/jpeg', 0.86).split(',')[1];
}; window.__titles = CARDS;`;
const page = (title, slug) => `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>称号「${title}」 | 振って！チャーハン</title>
<meta name="description" content="スマホを振って中華鍋をあおる、30秒のチャーハンゲーム。">
<meta property="og:title" content="称号「${title}」 | 振って！チャーハン">
<meta property="og:description" content="スマホを振って中華鍋をあおる、30秒のチャーハンゲーム。">
<meta property="og:type" content="website">
<meta property="og:url" content="${PAGE}r/${slug}/">
<meta property="og:image" content="${PAGE}r/${slug}/card.jpg">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace('../../')</script>
</head>
<body><p><a href="../../">振って！チャーハンで遊ぶ</a></p></body>
</html>
`;
(async () => {
  const browser = await chromium.launch(), tab = await browser.newPage();
  const html = fs.readFileSync(path.join(game, 'index.html'), 'utf8').replace('window.__wok =', () => DRAW + '\nwindow.__wok =');
  await tab.route('https://cards.test/', r => r.fulfill({ contentType: 'text/html', body: html }));
  await tab.route('https://cards.test/plate.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(game, 'plate.js'), 'utf8') }));
  await tab.goto('https://cards.test/');
  const titles = await tab.evaluate(async () => { await document.fonts.load('40px "Dela Gothic One"', '振って！チャーハン30秒、鍋を振れ。' + Object.keys(__titles).join('')); return __titles; });
  if (!await tab.evaluate(() => document.fonts.check('40px "Dela Gothic One"', '鍋') && [...document.fonts].some(f => f.family.includes('Dela') && f.status === 'loaded'))) throw Error('The sign font did not load.');
  for (const [title, slug] of Object.entries(titles)) {
    const dir = path.join(game, 'r', slug); fs.mkdirSync(dir, { recursive: true });
    const jpg = await tab.evaluate(([t, look, bright]) => __card(t, look, bright), [title, LOOK[slug], LOOK[slug][1] >= 0.7]);
    fs.writeFileSync(path.join(dir, 'card.jpg'), Buffer.from(jpg, 'base64'));
    fs.writeFileSync(path.join(dir, 'index.html'), page(title, slug));
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
