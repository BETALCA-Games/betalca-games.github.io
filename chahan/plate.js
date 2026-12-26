// Shared by the game (index.html), the page that saves the picture (save/) and tools/chahan-cards.js:
// how a serving is scored, how it is drawn on its plate, and how it is packed into an address.
// "rice" is { lost, col, heat }: one entry per grain.
const TAU = Math.PI * 2;
const COOKED = 0.3;

function keptOf({ lost }) { let c = 0; for (const gone of lost) c += gone ? 0 : 1; return c / lost.length; }
function donenessOf({ lost, heat }) {
  const N = lost.length;
  // Use the original serving as the denominator. Spilled grains earn no credit.
  let raw = 0, good = 0, burnt = 0;
  for (let i = 0; i < N; i++) {
    if (lost[i]) continue;
    if (heat[i] < COOKED) raw++;
    else if (heat[i] <= 0.8) good++;
    else burnt++;
  }
  // Two decimals, rounded down. A perfect score requires every grain to be cooked and still in the wok.
  return { raw: Math.round(raw * 100 / N), good: Math.floor(good * 10000 / N) / 100, burnt: Math.round(burnt * 100 / N),
    grains: { good, raw, burnt, lost: N - good - raw - burnt, total: N } };
}
function resultTitle(remaining, { good, burnt, raw }, tossCount) {
  if (remaining < 60) return '床がチャーハン';
  if (burnt >= 30) return '真っ黒チャーハン';
  if (raw >= 50) return '生焼けチャーハン';
  if (tossCount >= 20) {
    if (good >= 95) return 'チャーハン神';
    if (good >= 90) return 'チャーハン王';
    if (good >= 80) return '中華の鉄人';
    if (good >= 70) return '鍋振り名人';
  }
  return good >= 50 ? 'パラパラ' : 'まだら焼き';
}
function summary(rice, tosses) { // everything the picture says
  const d = donenessOf(rice), k = Math.round(keptOf(rice) * 100);
  return { title: resultTitle(k, d, tosses), score: d.good.toFixed(2) + '%', bright: d.good >= 80,
    facts: [['あおり', tosses + '回'], ['焦げ', d.burnt + '%'], ['生焼け', d.raw + '%'], ['鍋の中', k + '%']] };
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
const rgb = c => `rgb(${c.join(',')})`;
function gradient(g, x0, y0, x1, y1, ...stops) {
  const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => l.addColorStop(p, c)); return l;
}
function glow(g, x, y, rad, c0, c1) { const l = g.createRadialGradient(x, y, 0, x, y, rad); l.addColorStop(0, c0); l.addColorStop(1, c1); return l; }
function box(g, x, y, w, h, q) { g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); }

// Ingredients: rice, egg, spring onion, roast pork. The colour stops follow the scoring limits:
// raw up to COOKED, golden up to 0.8, then burnt.
const LV = 12, COOK_STOPS = [[0, null], [COOKED, '#f7d88f'], [0.55, '#e9a63c'], [0.8, '#a9622a'], [1, '#3a2117'], [1.3, '#24140f']];
const COLS = ['#fffaf0', '#ffd23f', '#5cb84a', '#e2553f'], TINT = [1, 0.45, 0.35, 0.4];
function cooked(c, h) {
  const raw = hex(COLS[c]);
  const at = ([, col], i) => col === null ? raw : i > 3 ? hex(col) : mix(raw, hex(col), TINT[c]);
  for (let i = 1; i < COOK_STOPS.length; i++) if (h <= COOK_STOPS[i][0] || i === COOK_STOPS.length - 1) {
    const p = COOK_STOPS[i - 1], q = COOK_STOPS[i];
    return mix(at(p, i - 1), at(q, i), Math.min(1, (h - p[0]) / (q[0] - p[0])));
  }
}
const level = h => Math.min(LV - 1, Math.round(h / 1.3 * (LV - 1)));
const SPAN = 14;                      // sprite size in world px
function sprites(k) {                 // k: device px per world px
  return COLS.map((_, c) => Array.from({ length: LV }, (_, l) => {
    const s = canvas(SPAN * k, SPAN * k), g = s.getContext('2d'), base = cooked(c, l / (LV - 1) * 1.3);
    const dark = rgb(mix(base, [70, 30, 10], 0.38)), light = rgb(mix(base, [255, 255, 245], 0.6));
    g.scale(k, k); g.translate(SPAN / 2, SPAN / 2);
    if (c === 0) {
      g.fillStyle = dark; g.beginPath(); g.ellipse(0, 0.35, 5.2, 3.15, 0, 0, TAU); g.fill();
      g.fillStyle = rgb(base); g.beginPath(); g.ellipse(0, -0.25, 4.9, 2.6, 0, 0, TAU); g.fill();
      g.fillStyle = light; g.beginPath(); g.ellipse(-1.2, -1.1, 2.3, 0.75, -0.12, 0, TAU); g.fill();
    } else if (c === 1) {
      const blob = (dy, q) => { g.beginPath(); for (const [bx, by, br] of [[-2.4, 0.5, 2.8], [1.2, -1.3, 3.1], [2.6, 1.3, 2.5], [-0.6, 1.7, 2.6]]) { g.moveTo(bx + br * q, by + dy); g.arc(bx, by + dy, br * q, 0, TAU); } g.fill(); };
      g.fillStyle = dark; blob(0.6, 1.06); g.fillStyle = rgb(base); blob(-0.1, 0.98);
      g.fillStyle = light; g.beginPath(); g.ellipse(0.6, -2.3, 1.8, 0.8, -0.3, 0, TAU); g.fill();
    } else if (c === 2) {
      g.lineWidth = 2.5; g.strokeStyle = dark; g.beginPath(); g.ellipse(0, 0.5, 3.6, 3, 0, 0, TAU); g.stroke();
      g.strokeStyle = rgb(base); g.beginPath(); g.ellipse(0, -0.1, 3.6, 3, 0, 0, TAU); g.stroke();
      g.lineWidth = 0.9; g.strokeStyle = light; g.beginPath(); g.ellipse(0, -0.1, 3.3, 2.7, 0, 3.4, 5); g.stroke();
    } else {
      g.fillStyle = dark; box(g, -4, -3.4, 8, 7.8, 1.4); g.fill();
      g.fillStyle = rgb(base); box(g, -4, -4.1, 8, 7.2, 1.4); g.fill();
      g.fillStyle = light; box(g, -4, -4.1, 8, 2, 1); g.fill();
      g.fillRect(-3, 0, 5.4, 0.9);
    }
    return s;
  }));
}
function stamp(g, s, px, py, a, k, size = SPAN) { // k: device px per world px
  const c = Math.cos(a) * k, sn = Math.sin(a) * k;
  g.transform(c, sn, -sn, c, px, py); g.drawImage(s, -size / 2, -size / 2, size, size);
}

function servePlate({ lost, col, heat }, g, cx, cy, k) { // k: canvas px per unit; the plate is about 400 units wide
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const base = () => g.setTransform(k, 0, 0, k, cx, cy);
  const oval = (px, py, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, TAU); g.fill(); };
  base();
  oval(8, 62, 192, 74, '#6d1509'); oval(0, 48, 190, 74, '#b9ad97');
  oval(0, 42, 190, 74, gradient(g, -190, 0, 190, 0, [0, '#fffdf6'], [0.6, '#f3ead8'], [1, '#d6c9ae']));
  g.strokeStyle = '#1b7065'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 42, 173, 65, 0, 0, TAU); g.stroke();
  g.strokeStyle = '#f6eedd'; g.lineWidth = 2.2; g.setLineDash([9, 7]); g.beginPath(); g.ellipse(0, 42, 173, 65, 0, 0, TAU); g.stroke(); g.setLineDash([]);
  oval(0, 45, 146, 51, '#dccfb5'); oval(0, 48, 144, 49, '#fbf5e8');
  const N = lost.length, inside = [], out = []; for (let i = 0; i < N; i++) (lost[i] ? out : inside).push(i);
  const share = inside.length / N, set = sprites(Math.max(1, k));
  const put = (i, px, py, s) => { base(); stamp(g, set[col[i]][level(heat[i])], px, py, rnd() * TAU, s); };
  if (inside.length) {
    const s = Math.max(0.3, Math.cbrt(share)), rx = 112 * s, ry = 36 * s, dome = 112 * s, by = 50;
    oval(10, by + 5, rx + 8, ry + 5, '#8d7d6080');
    const mean = inside.reduce((m, i) => m + heat[i], 0) / inside.length;
    g.fillStyle = rgb(mix(cooked(0, mean), [70, 30, 10], 0.3));
    g.beginPath(); g.ellipse(0, by, rx, ry, 0, 0, Math.PI); g.bezierCurveTo(-rx, by - dome * 0.8, -rx * 0.6, by - dome, 0, by - dome); g.bezierCurveTo(rx * 0.6, by - dome, rx, by - dome * 0.8, rx, by); g.fill();
    const pile = [];
    for (let n = 0; n < 2600 * s * s; n++) {
      const a = rnd() * TAU, z = rnd(), q = Math.sqrt(1 - z * z), depth = Math.sin(a) * q;
      if (depth < -0.35) continue;
      pile.push([Math.cos(a) * q * rx, by + depth * ry - Math.pow(z, 0.9) * dome * 0.97, depth - z * 0.4, inside[n % inside.length]]);
    }
    pile.sort((a, b) => a[2] - b[2]);
    for (const [px, py, , i] of pile) put(i, px, py, 1.12);
    base(); g.save(); g.globalAlpha = 0.2; // shade away from the light
    g.beginPath(); g.moveTo(rx * 0.35, by - dome * 0.93); g.bezierCurveTo(rx * 0.7, by - dome * 0.9, rx, by - dome * 0.7, rx, by); g.bezierCurveTo(rx * 0.95, by + ry * 0.6, rx * 0.6, by + ry * 0.9, rx * 0.2, by + ry); g.bezierCurveTo(rx * 0.75, by, rx * 0.8, by - dome * 0.5, rx * 0.35, by - dome * 0.93); g.fillStyle = '#4a1c08'; g.fill(); g.restore();
  }
  base();
  out.slice(0, 90).forEach((i, n) => { const a = rnd() * TAU, d = 1.02 + rnd() * 0.16; put(i, Math.cos(a) * 190 * d, 52 + Math.sin(a) * 74 * d, 1.05); });
}
// The picture attached to a post: 1200 x 675, the shape X shows without cropping.
function shareCard(rice, tosses) {
  const { title, score, facts, bright } = summary(rice, tosses);
  const c = canvas(1200, 675), g = c.getContext('2d'), sign = '"Dela Gothic One","Hiragino Sans","Noto Sans JP",sans-serif';
  g.fillStyle = '#d5371f'; g.fillRect(0, 0, 1200, 675);
  if (bright) {
    g.fillStyle = '#e85a2c';
    for (let i = 0; i < 24; i++) { const a = i * TAU / 24; g.beginPath(); g.moveTo(860, 350); g.arc(860, 350, 1200, a, a + TAU / 48); g.fill(); }
  }
  g.save(); servePlate(rice, g, 860, 372, 1.55); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  const write = (t, px, py, size, color, drop) => {
    g.font = `400 ${size}px ${sign}`;
    if (drop) { g.fillStyle = '#94200f'; g.fillText(t, px, py + size * 0.07); }
    g.fillStyle = color; g.fillText(t, px, py);
  };
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  write('振って！チャーハン', 60, 96, 38, '#ffc93c');
  let size = 84; g.font = `400 ${size}px ${sign}`; size = Math.min(size, size * 500 / g.measureText(title).width);
  write(title, 56, 226, size, '#fff4da', true);
  write('ちょうど良い', 60, 306, 30, '#fff4da');
  g.font = `400 142px ${sign}`; write(score, 54, 440, Math.min(142, 142 * 520 / g.measureText(score).width), '#ffc93c', true);
  facts.forEach(([n, v], i) => {
    const px = 60 + (i % 2) * 235, py = 520 + (i >> 1) * 54;
    write(n, px, py, 25, '#fff4da'); const w = g.measureText(n).width; write(v, px + w + 14, py, 35, '#fff4da');
  });
  g.fillStyle = '#94200f'; g.fillRect(0, 643, 1200, 32);
  g.strokeStyle = '#ffc93c'; g.lineWidth = 3;
  for (let tx = 2; tx < 1200; tx += 30) { g.beginPath(); g.moveTo(tx, 670); g.lineTo(tx + 27, 670); g.lineTo(tx + 27, 648); g.lineTo(tx + 6, 648); g.lineTo(tx + 6, 663); g.lineTo(tx + 20, 663); g.lineTo(tx + 20, 655); g.lineTo(tx + 13, 655); g.stroke(); }
  return c;
}

// ---------- packing ----------
// "<tosses>.<grains>", one byte per grain: the kind in the top two bits, then the heat in 63 steps, or 63 for a spilled grain.
const doneClass = h => h < COOKED ? 0 : h <= 0.8 ? 1 : 2;
const heatOf = q => Math.fround(q * 1.3 / 62);
function packRice({ lost, col, heat }, tosses) {
  let bytes = '';
  for (let i = 0; i < lost.length; i++) {
    let q = Math.min(62, Math.round(heat[i] / 1.3 * 62));
    const want = doneClass(heat[i]); // rounding must not change the score
    while (doneClass(heatOf(q)) < want) q++;
    while (doneClass(heatOf(q)) > want) q--;
    bytes += String.fromCharCode(col[i] << 6 | (lost[i] ? 63 : q));
  }
  return `${tosses}.` + btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
function unpackRice(data) {
  const [tosses, grains] = data.split('.'), bytes = atob(grains.replace(/-/g, '+').replace(/_/g, '/')), n = bytes.length;
  const rice = { lost: new Uint8Array(n), col: new Uint8Array(n), heat: new Float32Array(n) };
  for (let i = 0; i < n; i++) { const b = bytes.charCodeAt(i), q = b & 63; rice.col[i] = b >> 6; rice.lost[i] = q === 63 ? 1 : 0; rice.heat[i] = q === 63 ? 0 : heatOf(q); }
  return { rice, tosses: Number(tosses) };
}

// ---------- saving ----------
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const cannotSave = iOS ? !navigator.canShare : /Android/.test(navigator.userAgent) && (/; wv\)|Twitter/.test(navigator.userAgent) || !navigator.share);
async function savePicture(file) { // false: it certainly failed. A dropped download cannot be noticed.
  if (iOS && navigator.canShare?.({ files: [file] })) { // the share sheet can put it in Photos; a download goes to Files
    try { await navigator.share({ files: [file] }); return true; } catch (err) { return err.name === 'AbortError'; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(file);
  a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
// Asks the phone to open an https address outside the app this page is shown in. There is no answer to read:
// if the page is still in front after a moment, the app refused. False then.
async function openOutside(address) {
  let left = false;
  const leave = () => { left = true; }, hidden = () => { if (document.hidden) left = true; };
  addEventListener('pagehide', leave); addEventListener('blur', leave); document.addEventListener('visibilitychange', hidden);
  location.href = iOS ? address.replace(/^https:/, 'x-safari-https:') : address.replace(/^https:/, 'intent:') + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';
  await new Promise(done => setTimeout(done, 1800));
  removeEventListener('pagehide', leave); removeEventListener('blur', leave); document.removeEventListener('visibilitychange', hidden);
  return left;
}
