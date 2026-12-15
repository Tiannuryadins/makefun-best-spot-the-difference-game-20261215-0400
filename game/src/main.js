// DOUBLETAKE — The Mirror Gallery (improvement round, 15 Dec 2026)
// Eight scenes drawn entirely in code hang twice: original left, altered mirror right.
// Find every difference before the clock dies. Campaign unlocks + stars, streak combos
// with a decaying combo meter, hearts, score-priced hints, magnifier lens, Blitz mode,
// accuracy + best-time records, synthesized audio, screenshot staging via ?shot=.

'use strict';

const SW = 600, SH = 490;
const PANEL_L = { x: 28, y: 124 }, PANEL_R = { x: 652, y: 124 };
const W = 1280, H = 760;

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- drawing helpers -------------------------------------------------------
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function circ(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } }
function ring(g, x, y, r, stroke, w) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.strokeStyle = stroke; g.lineWidth = w || 3; g.stroke(); }
function ell(g, x, y, rx, ry, fill, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } }
function tri(g, x1, y1, x2, y2, x3, y3, fill) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } }
function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function line(g, x1, y1, x2, y2, stroke, w) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.strokeStyle = stroke; g.lineWidth = w || 3; g.lineCap = 'round'; g.stroke(); }
function grad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; }
function star(g, x, y, r, fill, rot) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45, a = (rot || -Math.PI / 2) + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fillStyle = fill; g.fill();
}
function heart(g, x, y, s, fill) {
  g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9);
  g.fillStyle = fill; g.fill();
}
function cloud(g, x, y, s, fill) {
  ell(g, x, y, 34 * s, 17 * s, fill); ell(g, x - 26 * s, y + 5 * s, 24 * s, 13 * s, fill);
  ell(g, x + 27 * s, y + 5 * s, 25 * s, 14 * s, fill); ell(g, x + 2 * s, y - 10 * s, 24 * s, 15 * s, fill);
}
function bird(g, x, y, s, stroke) {
  g.beginPath(); g.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  g.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  g.strokeStyle = stroke; g.lineWidth = 2.6 * s; g.lineCap = 'round'; g.stroke();
}
function flower(g, x, y, s, petal, center) {
  line(g, x, y, x, y + 26 * s, '#2e7d46', 3.5 * s);
  ell(g, x - 8 * s, y + 16 * s, 8 * s, 4 * s, '#3f9e57', -0.6);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ell(g, x + Math.cos(a) * 9 * s, y + Math.sin(a) * 9 * s, 8 * s, 5.5 * s, petal, a); }
  circ(g, x, y, 5.5 * s, center);
}
function pine(g, x, y, s, green) {
  rect(g, x - 5 * s, y, 10 * s, 26 * s, '#6b4630');
  tri(g, x, y - 118 * s, x - 42 * s, y - 34 * s, x + 42 * s, y - 34 * s, green);
  tri(g, x, y - 88 * s, x - 50 * s, y - 6 * s, x + 50 * s, y - 6 * s, green);
  tri(g, x, y - 56 * s, x - 56 * s, y + 14 * s, x + 56 * s, y + 14 * s, green);
}
function catSit(g, x, y, s, fur, belly) {
  ell(g, x, y, 26 * s, 30 * s, fur); ell(g, x, y + 8 * s, 15 * s, 19 * s, belly);
  circ(g, x, y - 38 * s, 19 * s, fur);
  tri(g, x - 17 * s, y - 48 * s, x - 6 * s, y - 62 * s, x - 2 * s, y - 46 * s, fur);
  tri(g, x + 17 * s, y - 48 * s, x + 6 * s, y - 62 * s, x + 2 * s, y - 46 * s, fur);
  g.beginPath(); g.arc(x + 26 * s, y + 16 * s, 15 * s, Math.PI * 0.9, Math.PI * 1.9);
  g.strokeStyle = fur; g.lineWidth = 8 * s; g.lineCap = 'round'; g.stroke();
  circ(g, x - 7 * s, y - 40 * s, 2.6 * s, '#23202e'); circ(g, x + 7 * s, y - 40 * s, 2.6 * s, '#23202e');
  tri(g, x - 3 * s, y - 33 * s, x + 3 * s, y - 33 * s, x, y - 29 * s, '#e58aa5');
}
function fishShape(g, x, y, s, body, fin, flip) {
  const d = flip ? -1 : 1;
  ell(g, x, y, 26 * s, 13 * s, body);
  tri(g, x - 24 * s * d, y, x - 42 * s * d, y - 14 * s, x - 42 * s * d, y + 14 * s, fin);
  tri(g, x - 2 * s, y - 11 * s, x + 10 * s, y - 20 * s, x + 12 * s, y - 8 * s, fin);
  circ(g, x + 15 * s * d, y - 3 * s, 3 * s, '#17303d');
}
function moonShape(g, x, y, r, full, bg) {
  circ(g, x, y, r, '#f7e8b0');
  if (!full) circ(g, x + r * 0.55, y - r * 0.3, r * 0.85, bg || '#23204a');
  else { circ(g, x - r * 0.35, y - r * 0.2, r * 0.16, 'rgba(190,160,90,.5)'); circ(g, x + r * 0.3, y + r * 0.35, r * 0.13, 'rgba(190,160,90,.5)'); }
}
function glowDot(g, x, y, r, color) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function text(g, str, x, y, size, color, align, weight) {
  g.font = (weight || 700) + ' ' + size + 'px system-ui, "Segoe UI", sans-serif';
  g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillStyle = color;
  g.fillText(str, x, y);
}

// ---- scenes ----------------------------------------------------------------
// Each draw(g, v): v=0 original, v=1 mirror with diffs applied. diffs carry the
// click centre (x,y), optional extra hit centres, and the reveal label.
const LEVELS = [];

// 1. Sunny Cottage Garden — 5
LEVELS.push({
  name: 'Sunny Cottage Garden', sub: 'Scene 1 · a gentle warm-up', time: 120, clickR: 48,
  diffs: [
    { x: 86, y: 78, label: 'The sun lost its smile' },
    { x: 395, y: 104, label: 'The chimney smoke vanished' },
    { x: 262, y: 292, label: 'The round window turned square' },
    { x: 505, y: 208, label: 'The apples turned purple' },
    { x: 118, y: 424, label: 'The red tulip turned blue' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(101);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#7ec8f2'], [0.55, '#cdeffd'], [1, '#eafbe7']]));
    glowDot(g, 86, 78, 86, 'rgba(255,225,120,.75)');
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.4; line(g, 86 + Math.cos(a) * 42, 78 + Math.sin(a) * 42, 86 + Math.cos(a) * 56, 78 + Math.sin(a) * 56, '#ffb52e', 6); }
    circ(g, 86, 78, 38, '#ffd94d'); ring(g, 86, 78, 38, '#f2a81d', 4);
    if (!A) {
      circ(g, 72, 70, 4.5, '#8a5a12'); circ(g, 100, 70, 4.5, '#8a5a12');
      g.beginPath(); g.arc(86, 82, 15, 0.25, Math.PI - 0.25); g.strokeStyle = '#8a5a12'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
      ell(g, 63, 86, 7, 4.5, 'rgba(255,140,120,.75)'); ell(g, 109, 86, 7, 4.5, 'rgba(255,140,120,.75)');
    }
    cloud(g, 255, 66, 1.05, 'rgba(255,255,255,.95)'); cloud(g, 470, 52, 0.8, 'rgba(255,255,255,.9)'); cloud(g, 565, 118, 0.65, 'rgba(255,255,255,.85)');
    bird(g, 330, 118, 1, '#3c5a78'); bird(g, 372, 100, 0.8, '#3c5a78'); bird(g, 160, 140, 0.9, '#3c5a78');
    ell(g, 90, 392, 260, 78, '#8fd07a'); ell(g, 520, 398, 270, 84, '#7cc466');
    rect(g, 0, 388, SW, SH - 388, grad(g, 388, SH, [[0, '#69b455'], [1, '#4c9440']]));
    rect(g, 215, 252, 210, 140, '#fff3da'); g.strokeStyle = 'rgba(160,110,60,.35)'; g.lineWidth = 3; g.strokeRect(215, 252, 210, 140);
    tri(g, 192, 258, 320, 162, 448, 258, '#c94f3d');
    g.beginPath(); g.moveTo(192, 258); g.lineTo(320, 162); g.lineTo(448, 258); g.strokeStyle = '#9c3827'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
    rect(g, 378, 158, 34, 62, '#a85a4a'); rect(g, 372, 150, 46, 14, '#8a4436');
    if (!A) { ell(g, 395, 128, 15, 11, 'rgba(255,255,255,.92)'); ell(g, 408, 104, 19, 14, 'rgba(255,255,255,.85)'); ell(g, 388, 78, 24, 17, 'rgba(255,255,255,.75)'); }
    rr(g, 300, 308, 52, 84, 22); g.fillStyle = '#7a4a2b'; g.fill();
    rr(g, 308, 318, 36, 30, 8); g.fillStyle = '#a8dcf0'; g.fill(); circ(g, 342, 356, 4.5, '#ffd94d');
    if (!A) {
      circ(g, 262, 292, 27, '#ffe9a3'); ring(g, 262, 292, 27, '#7a4a2b', 6);
      line(g, 262, 267, 262, 317, '#7a4a2b', 4); line(g, 237, 292, 287, 292, '#7a4a2b', 4);
    } else {
      rr(g, 237, 267, 50, 50, 6); g.fillStyle = '#7fc4e8'; g.fill(); g.strokeStyle = '#7a4a2b'; g.lineWidth = 6; g.stroke();
      line(g, 262, 267, 262, 317, '#7a4a2b', 4); line(g, 237, 292, 287, 292, '#7a4a2b', 4);
    }
    rr(g, 366, 272, 46, 46, 6); g.fillStyle = '#ffe9a3'; g.fill(); g.strokeStyle = '#7a4a2b'; g.lineWidth = 6; g.stroke();
    line(g, 389, 272, 389, 318, '#7a4a2b', 4);
    flower(g, 378, 330, 0.8, '#ff8fab', '#fff3b0'); flower(g, 400, 330, 0.8, '#c39bff', '#fff3b0');
    g.beginPath(); g.moveTo(308, 392); g.lineTo(344, 392); g.lineTo(376, 490); g.lineTo(276, 490); g.closePath(); g.fillStyle = '#e8d3a8'; g.fill();
    for (let i = 0; i < 4; i++) ell(g, 326 + (rng() - 0.5) * 26, 408 + i * 22, 17 - i, 6, '#d9bf8d');
    rect(g, 496, 272, 18, 122, '#7a4a2b');
    line(g, 505, 292, 468, 248, '#7a4a2b', 10); line(g, 505, 282, 542, 240, '#7a4a2b', 10);
    circ(g, 505, 208, 66, '#3f9e57'); circ(g, 458, 240, 44, '#35914d'); circ(g, 552, 240, 44, '#47aa61'); circ(g, 505, 178, 46, '#4cb56a');
    for (const [ax, ay] of [[472, 196], [512, 168], [540, 214], [492, 238], [528, 252], [466, 238]]) {
      circ(g, ax, ay, 10, A ? '#9b5de5' : '#e63946'); ell(g, ax + 6, ay - 10, 7, 4, '#2e7d46', -0.6); circ(g, ax - 3, ay - 3, 3, 'rgba(255,255,255,.65)');
    }
    for (let x = 14; x < 200; x += 30) { rect(g, x, 356, 12, 52, '#d9a05b'); tri(g, x, 356, x + 6, 344, x + 12, 356, '#d9a05b'); }
    line(g, 8, 374, 204, 374, '#b97f3e', 7); line(g, 8, 396, 204, 396, '#b97f3e', 7);
    ell(g, 96, 338, 15, 11, '#4aa3df'); circ(g, 108, 330, 8, '#4aa3df');
    tri(g, 115, 330, 126, 334, 115, 338, '#ffb52e'); circ(g, 110, 328, 2.2, '#17303d'); tri(g, 82, 340, 66, 348, 84, 350, '#2f7fb8');
    for (const [fx, c] of [[40, '#ff8fab'], [76, '#ffd166'], [160, '#c39bff'], [196, '#ff8fab'], [440, '#ffd166'], [478, '#ff8fab'], [556, '#c39bff']]) flower(g, fx, 436 + rng() * 14, 0.95, c, '#fff3b0');
    flower(g, 118, 424, 1.35, A ? '#3a86ff' : '#e63946', '#ffe9a3');
    for (let i = 0; i < 26; i++) { const gx = rng() * SW, gy = 402 + rng() * 80; line(g, gx, gy, gx - 3, gy - 10, 'rgba(46,125,70,.8)', 2.4); line(g, gx + 4, gy, gx + 7, gy - 9, 'rgba(46,125,70,.8)', 2.4); }
    ell(g, 168, 300, 11, 7, '#ff9f1c', -0.6); ell(g, 188, 300, 11, 7, '#ff9f1c', 0.6); ell(g, 178, 304, 3.5, 9, '#5a3a1a');
  },
});

// 2. Harbor at Dawn — 6
LEVELS.push({
  name: 'Harbor at Dawn', sub: 'Scene 2 · first light on the water', time: 115, clickR: 46,
  diffs: [
    { x: 500, y: 245, hits: [[500, 180], [500, 315]], label: 'The lighthouse stripes changed colour' },
    { x: 215, y: 300, label: 'The sail gained red stripes' },
    { x: 524, y: 80, label: 'The lighthouse flag turned yellow' },
    { x: 118, y: 88, label: 'One gull flew away' },
    { x: 88, y: 350, label: 'The dock lantern went out' },
    { x: 148, y: 442, label: 'The star vanished from the crate' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(202);
    rect(g, 0, 0, SW, 300, grad(g, 0, 300, [[0, '#3a4a8c'], [0.55, '#e88ca0'], [1, '#ffc98a']]));
    for (let i = 0; i < 22; i++) circ(g, rng() * SW, rng() * 110, 1.8, 'rgba(255,255,255,.75)');
    glowDot(g, 300, 292, 120, 'rgba(255,190,110,.8)'); circ(g, 300, 296, 40, '#ffdf9e');
    cloud(g, 120, 150, 0.9, 'rgba(255,210,200,.85)'); cloud(g, 420, 120, 0.75, 'rgba(255,220,205,.8)');
    bird(g, 70, 70, 1, '#2c3558'); if (!A) bird(g, 118, 88, 0.9, '#2c3558'); bird(g, 168, 62, 0.8, '#2c3558');
    rect(g, 0, 300, SW, SH - 300, grad(g, 300, SH, [[0, '#2e6f9e'], [1, '#174a73']]));
    for (let i = 0; i < 40; i++) { const y = 312 + rng() * 160, x = rng() * SW; line(g, x, y, x + 22 + rng() * 30, y, 'rgba(255,220,180,.35)', 2.5); }
    ell(g, 300, 330, 60, 10, 'rgba(255,210,140,.45)');
    // sailboat
    tri(g, 215, 190, 215, 330, 300, 330, A ? '#ffffff' : '#fdf6e3');
    if (A) { g.save(); g.beginPath(); g.moveTo(215, 190); g.lineTo(215, 330); g.lineTo(300, 330); g.closePath(); g.clip();
      for (let y = 215; y < 340; y += 34) rect(g, 205, y, 110, 15, '#e63946'); g.restore(); }
    tri(g, 205, 215, 205, 330, 140, 330, '#f4e3c1');
    line(g, 210, 180, 210, 345, '#6b4630', 6);
    tri(g, 210, 182, 244, 192, 210, 202, '#e63946');
    g.beginPath(); g.moveTo(120, 345); g.lineTo(320, 345); g.lineTo(290, 382); g.lineTo(152, 382); g.closePath(); g.fillStyle = '#8a4b2d'; g.fill();
    rect(g, 120, 338, 200, 10, '#a85a38');
    circ(g, 180, 362, 8, '#ffe9a3'); circ(g, 220, 362, 8, '#ffe9a3'); circ(g, 260, 362, 8, '#ffe9a3');
    ell(g, 220, 398, 110, 9, 'rgba(255,255,255,.25)');
    // lighthouse on rocks
    ell(g, 505, 420, 105, 46, '#5a5f7a'); ell(g, 460, 438, 70, 32, '#4a4f68');
    const stripe = A ? '#3a86ff' : '#e63946';
    for (let i = 0; i < 5; i++) {
      const y = 150 + i * 46, wTop = 34 + i * 4, wBot = 38 + i * 4;
      g.beginPath(); g.moveTo(500 - wTop, y); g.lineTo(500 + wTop, y); g.lineTo(500 + wBot, y + 46); g.lineTo(500 - wBot, y + 46); g.closePath();
      g.fillStyle = i % 2 === 0 ? stripe : '#fdf6e3'; g.fill();
    }
    rect(g, 488, 330, 24, 42, '#4a3220'); circ(g, 500, 252, 10, '#ffe9a3'); ring(g, 500, 252, 10, '#4a3220', 3);
    rect(g, 466, 128, 68, 24, '#333a55'); circ(g, 500, 118, 17, '#ffe9a3'); glowDot(g, 500, 118, 52, 'rgba(255,230,150,.8)');
    tri(g, 458, 130, 500, 92, 542, 130, '#c94f3d');
    line(g, 500, 92, 500, 66, '#333a55', 4);
    tri(g, 500, 66, 548, 78, 500, 92, A ? '#ffd94d' : '#2ec4b6');
    // dock + lantern + crate
    rect(g, 0, 400, 230, 16, '#7a5230');
    for (let x = 12; x < 225; x += 42) rect(g, x, 416, 12, 52, '#5f3f24');
    line(g, 66, 400, 66, 330, '#333a55', 6); line(g, 66, 330, 92, 330, '#333a55', 5);
    if (!A) glowDot(g, 92, 352, 44, 'rgba(255,220,130,.85)');
    rr(g, 80, 332, 24, 30, 5); g.fillStyle = A ? '#6b7280' : '#ffd94d'; g.fill(); g.strokeStyle = '#333a55'; g.lineWidth = 3; g.stroke();
    rect(g, 112, 406, 72, 72, '#b97f3e'); g.strokeStyle = '#8a5a26'; g.lineWidth = 4; g.strokeRect(112, 406, 72, 72);
    line(g, 112, 406, 184, 478, '#8a5a26', 4); line(g, 184, 406, 112, 478, '#8a5a26', 4);
    if (!A) star(g, 148, 442, 17, '#ffe9a3');
    rect(g, 196, 428, 52, 52, '#a86f34'); g.strokeStyle = '#7c5220'; g.lineWidth = 4; g.strokeRect(196, 428, 52, 52);
    ell(g, 330, 452, 26, 14, '#e8b04b'); ell(g, 330, 442, 20, 10, '#f2c66d');
  },
});

// 3. The Cozy Bookshop — 6
LEVELS.push({
  name: 'The Cozy Bookshop', sub: 'Scene 3 · lamplight and paper', time: 110, clickR: 44,
  diffs: [
    { x: 300, y: 92, label: 'The clock jumped two hours' },
    { x: 512, y: 84, label: 'The moon filled out' },
    { x: 150, y: 300, label: 'A book leaned the other way' },
    { x: 452, y: 300, label: 'The lamp shade turned green' },
    { x: 360, y: 408, label: 'The shop cat changed colour' },
    { x: 84, y: 392, label: 'The plant grew a flower' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(303);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#2b2140'], [1, '#3d2c50']]));
    rect(g, 0, 428, SW, 62, '#241a33');
    for (let x = 0; x < SW; x += 60) line(g, x, 428, x + 30, 490, 'rgba(255,255,255,.06)', 3);
    // window with moon
    rr(g, 448, 36, 128, 128, 12); g.fillStyle = '#1c2a52'; g.fill(); g.strokeStyle = '#8a5a26'; g.lineWidth = 8; g.stroke();
    for (let i = 0; i < 14; i++) circ(g, 458 + rng() * 108, 46 + rng() * 108, 1.8, 'rgba(255,255,255,.8)');
    moonShape(g, 512, 84, 26, A, '#1c2a52');
    line(g, 512, 36, 512, 164, '#8a5a26', 5); line(g, 448, 100, 576, 100, '#8a5a26', 5);
    // clock
    circ(g, 300, 92, 44, '#fdf6e3'); ring(g, 300, 92, 44, '#8a5a26', 7);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; line(g, 300 + Math.cos(a) * 34, 92 + Math.sin(a) * 34, 300 + Math.cos(a) * 39, 92 + Math.sin(a) * 39, '#5a4632', 3); }
    const hr = A ? -Math.PI / 2 + (9 * Math.PI) / 6 : -Math.PI / 2 + (7 * Math.PI) / 6;
    line(g, 300, 92, 300 + Math.cos(hr) * 22, 92 + Math.sin(hr) * 22, '#33302e', 6);
    line(g, 300, 92, 300 + Math.cos(-Math.PI / 2 + Math.PI / 3) * 32, 92 + Math.sin(-Math.PI / 2 + Math.PI / 3) * 32, '#33302e', 4);
    circ(g, 300, 92, 5, '#c94f3d');
    // bookshelves
    const bookCols = ['#c94f3d', '#2ec4b6', '#ffd166', '#7c5cff', '#4aa3df', '#ff8fab', '#69b455'];
    function shelf(x, y, w, leanIdx) {
      rect(g, x - 8, y + 64, w + 16, 10, '#6b4630');
      let bx = x;
      for (let i = 0; bx < x + w - 16; i++) {
        const bw = 16 + rng() * 10, bh = 46 + rng() * 16;
        g.save();
        if (i === leanIdx) { g.translate(bx + bw / 2, y + 64); g.rotate(A ? 0.32 : -0.32); g.translate(-bw / 2, -bh); rect(g, 0, 0, bw, bh, bookCols[i % bookCols.length]); rect(g, 3, 6, bw - 6, 5, 'rgba(255,255,255,.5)'); }
        else { rect(g, bx, y + 64 - bh, bw, bh, bookCols[(i + 2) % bookCols.length]); rect(g, bx + 3, y + 70 - bh, bw - 6, 5, 'rgba(255,255,255,.5)'); }
        g.restore(); bx += bw + 3;
      }
    }
    shelf(36, 170, 240, -1); shelf(36, 258, 240, 5); shelf(320, 190, 110, -1);
    text(g, 'BOOKS', 156, 150, 22, '#ffd166', 'center', 800);
    // reading chair + lamp
    ell(g, 452, 428, 74, 16, 'rgba(0,0,0,.3)');
    rr(g, 398, 330, 108, 96, 26); g.fillStyle = '#7a3b4f'; g.fill();
    rr(g, 384, 362, 34, 70, 16); g.fillStyle = '#8c465c'; g.fill();
    rr(g, 486, 362, 34, 70, 16); g.fillStyle = '#8c465c'; g.fill();
    rr(g, 414, 386, 76, 34, 12); g.fillStyle = '#9c5468'; g.fill();
    line(g, 540, 428, 540, 330, '#33302e', 6); ell(g, 540, 432, 26, 7, '#33302e');
    glowDot(g, 452, 300, 90, 'rgba(255,220,140,.55)');
    tri(g, 420, 326, 484, 326, 468, 272, A ? '#3f9e57' : '#ffb52e'); tri(g, 420, 326, 436, 272, 468, 272, A ? '#35914d' : '#f29c1d');
    line(g, 452, 326, 452, 372, '#33302e', 5);
    // cat on rug
    ell(g, 330, 446, 130, 30, '#5a3a63'); ell(g, 330, 446, 96, 21, '#6d4878');
    catSit(g, 360, 408, 1.05, A ? '#8a8f9e' : '#e8913a', '#fdf0dd');
    // plant
    tri(g, 58, 428, 110, 428, 100, 468, '#b95c38'); tri(g, 58, 428, 68, 468, 100, 468, '#a34e2e');
    rect(g, 52, 414, 64, 16, '#c96a42');
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.38; ell(g, 84 + Math.cos(a) * 34, 392 + Math.sin(a) * 30, 22, 9, i % 2 ? '#3f9e57' : '#35914d', a); }
    if (A) flower(g, 84, 352, 1.1, '#ff8fab', '#fff3b0');
    // stacked books + mug
    rect(g, 210, 408, 74, 16, '#2ec4b6'); rect(g, 218, 392, 62, 16, '#c94f3d'); rect(g, 226, 376, 50, 16, '#ffd166');
    rr(g, 150, 398, 30, 26, 5); g.fillStyle = '#fdf6e3'; g.fill();
    g.beginPath(); g.arc(184, 411, 9, -1.2, 1.2); g.strokeStyle = '#fdf6e3'; g.lineWidth = 5; g.stroke();
    line(g, 158, 388, 158, 378, 'rgba(255,255,255,.6)', 3); line(g, 170, 388, 170, 378, 'rgba(255,255,255,.6)', 3);
  },
});

// 4. Night Market — 7
LEVELS.push({
  name: 'Night Market', sub: 'Scene 4 · lanterns and oranges', time: 105, clickR: 42,
  diffs: [
    { x: 84, y: 76, label: 'The moon changed phase' },
    { x: 300, y: 120, label: 'One lantern turned blue' },
    { x: 300, y: 205, label: 'The awning stripes flipped' },
    { x: 180, y: 360, label: 'The oranges became grapes' },
    { x: 470, y: 249, label: 'The sign emblem changed' },
    { x: 512, y: 368, label: 'A jar went missing' },
    { x: 420, y: 448, label: 'The market cat woke up' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(404);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#191936'], [0.6, '#2c2150'], [1, '#3a2a55']]));
    for (let i = 0; i < 46; i++) circ(g, rng() * SW, rng() * 180, 1.7, 'rgba(255,255,255,.8)');
    moonShape(g, 84, 76, 30, A, '#191936');
    rect(g, 0, 440, SW, 50, '#241a3d');
    for (let i = 0; i < 12; i++) ell(g, rng() * SW, 452 + rng() * 30, 26, 6, 'rgba(255,255,255,.07)');
    // lantern strings
    function lantern(x, y, c) {
      line(g, x, y - 26, x, y - 12, 'rgba(255,255,255,.5)', 2);
      glowDot(g, x, y + 8, 40, 'rgba(255,200,110,.5)');
      ell(g, x, y + 8, 17, 20, c);
      for (const dx of [-10, -5, 0, 5, 10]) { g.beginPath(); g.ellipse(x, y + 8, Math.abs(dx) + 4, 20, 0, 0, Math.PI * 2); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.6; g.stroke(); }
      rect(g, x - 8, y - 14, 16, 6, '#8a5a26'); rect(g, x - 8, y + 26, 16, 6, '#8a5a26');
      line(g, x, y + 32, x, y + 46, '#ffd166', 3);
    }
    g.beginPath(); g.moveTo(0, 96); g.quadraticCurveTo(300, 150, 600, 92); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke();
    const lants = [[70, 112, '#ff6b6b'], [150, 128, '#ffd166'], [225, 138, '#ff8fab'], [300, 120, null], [375, 138, '#ffd166'], [455, 126, '#ff6b6b'], [530, 110, '#ff8fab']];
    for (const [x, y, c] of lants) lantern(x, y, c || (A ? '#3a86ff' : '#2ec4b6'));
    // stall
    rect(g, 96, 240, 14, 200, '#6b4630'); rect(g, 490, 240, 14, 200, '#6b4630');
    for (let i = 0; i < 8; i++) {
      const x = 80 + i * 55;
      g.beginPath(); g.moveTo(x, 240); g.lineTo(x + 55, 240); g.lineTo(x + 44, 196); g.lineTo(x + 11, 196); g.closePath();
      g.fillStyle = (i % 2 === 0) !== A ? '#c94f3d' : '#fdf6e3'; g.fill();
      ell(g, x + 27, 242, 27, 10, (i % 2 === 0) !== A ? '#b23f2e' : '#efe0c2');
    }
    rect(g, 80, 380, 440, 18, '#7a5230'); rect(g, 80, 398, 440, 42, '#5f3f24');
    // fruit crates
    function crate(x, fruit, leaf) {
      rect(g, x, 344, 104, 38, '#a86f34'); g.strokeStyle = '#7c5220'; g.lineWidth = 3; g.strokeRect(x, 344, 104, 38);
      for (let i = 0; i < 5; i++) { circ(g, x + 16 + i * 19, 338, 13, fruit); ell(g, x + 20 + i * 19, 326, 6, 3.5, leaf, -0.5); }
      for (let i = 0; i < 4; i++) circ(g, x + 26 + i * 19, 322, 12, fruit);
    }
    crate(128, A ? '#9b5de5' : '#ff9f1c', '#2e7d46');
    crate(252, '#e63946', '#2e7d46');
    // jars
    function jar(x, c) {
      rr(g, x, 330, 34, 52, 9); g.fillStyle = c; g.fill();
      rect(g, x + 4, 320, 26, 12, '#8a5a26');
      ell(g, x + 10, 348, 5, 12, 'rgba(255,255,255,.45)');
    }
    jar(392, '#ffb52e'); jar(436, '#ff6b6b'); if (!A) jar(495, '#2ec4b6');
    // hanging sign
    line(g, 448, 196, 448, 222, '#8a5a26', 3); line(g, 492, 196, 492, 222, '#8a5a26', 3);
    rr(g, 428, 222, 84, 54, 10); g.fillStyle = '#3d2c50'; g.fill(); g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.stroke();
    if (A) { circ(g, 470, 249, 15, '#ffd166'); circ(g, 478, 243, 12, '#3d2c50'); }
    else star(g, 470, 249, 17, '#ffd166');
    // cat: asleep (curled) vs awake (sitting)
    if (A) catSit(g, 420, 448, 0.85, '#4a4f68', '#c9cede');
    else {
      ell(g, 420, 458, 40, 18, '#4a4f68'); circ(g, 388, 448, 16, '#4a4f68');
      tri(g, 378, 438, 382, 424, 390, 436, '#4a4f68'); tri(g, 392, 436, 400, 424, 402, 438, '#4a4f68');
      g.beginPath(); g.arc(452, 452, 16, Math.PI * 0.8, Math.PI * 1.9); g.strokeStyle = '#4a4f68'; g.lineWidth = 8; g.lineCap = 'round'; g.stroke();
      text(g, 'z z', 366, 420, 18, 'rgba(255,255,255,.75)', 'center', 700);
    }
    // ground lanterns + bunting
    lantern(46, 420, '#ffd166'); lantern(556, 420, '#ff6b6b');
  },
});

// 5. Mountain Cabin in Snow — 7
LEVELS.push({
  name: 'Mountain Cabin in Snow', sub: 'Scene 5 · deep winter quiet', time: 105, clickR: 42,
  diffs: [
    { x: 512, y: 74, label: 'The moon shrank to a crescent' },
    { x: 96, y: 150, label: 'The pine lost its star' },
    { x: 388, y: 120, label: 'The chimney smoke vanished' },
    { x: 262, y: 318, label: 'A window went dark' },
    { x: 452, y: 272, label: 'The snowman swapped hat for earmuffs' },
    { x: 452, y: 356, label: 'The scarf turned green' },
    { x: 150, y: 436, label: 'The sled turned blue' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(505);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#1d2a52'], [0.55, '#4a6a9e'], [1, '#a8c8e8']]));
    for (let i = 0; i < 40; i++) circ(g, rng() * SW, rng() * 200, 1.8, 'rgba(255,255,255,.85)');
    moonShape(g, 512, 74, 30, !A, '#1d2a52');
    // mountains
    tri(g, -40, 330, 150, 130, 340, 330, '#5a74a8'); tri(g, 110, 180, 150, 130, 190, 180, '#eef6ff');
    tri(g, 260, 330, 450, 160, 640, 330, '#4a6396'); tri(g, 414, 202, 450, 160, 486, 202, '#eef6ff');
    rect(g, 0, 330, SW, 160, grad(g, 330, SH, [[0, '#eef6ff'], [1, '#cfe2f5']]));
    ell(g, 120, 380, 220, 42, '#f6fbff'); ell(g, 500, 400, 240, 48, '#e8f2fc');
    // decorated pine
    pine(g, 96, 330, 1.55, '#2e6b4f');
    for (let i = 0; i < 12; i++) { const y = 210 + i * 11, spread = 12 + i * 5; circ(g, 96 + (rng() - 0.5) * spread * 1.6, y, 4.5, ['#e63946', '#ffd166', '#3a86ff'][i % 3]); }
    if (!A) star(g, 96, 150, 17, '#ffd94d');
    pine(g, 548, 350, 1.05, '#35755a'); pine(g, 36, 372, 0.85, '#2e6b4f');
    // cabin
    rect(g, 205, 282, 200, 118, '#8a5a38');
    for (let y = 296; y < 400; y += 18) line(g, 205, y, 405, y, 'rgba(70,40,18,.4)', 3);
    tri(g, 185, 288, 305, 196, 425, 288, '#6b4630');
    g.beginPath(); g.moveTo(185, 288); g.lineTo(305, 196); g.lineTo(425, 288); g.lineTo(405, 288); g.lineTo(305, 214); g.lineTo(205, 288); g.closePath(); g.fillStyle = '#f6fbff'; g.fill();
    rect(g, 372, 206, 30, 52, '#7a4a3a'); rect(g, 366, 198, 42, 12, '#f6fbff');
    if (!A) { ell(g, 388, 176, 14, 10, 'rgba(255,255,255,.9)'); ell(g, 400, 150, 18, 13, 'rgba(255,255,255,.8)'); ell(g, 386, 120, 23, 16, 'rgba(255,255,255,.65)'); }
    rr(g, 286, 322, 46, 78, 8); g.fillStyle = '#5f3f24'; g.fill(); circ(g, 322, 364, 4.5, '#ffd94d');
    ring(g, 309, 306, 15, '#2e7d46', 7); circ(g, 309, 292, 5, '#e63946');
    // windows: left goes dark in mirror
    rr(g, 228, 298, 46, 42, 6); g.fillStyle = A ? '#33415e' : '#ffe9a3'; g.fill(); g.strokeStyle = '#5f3f24'; g.lineWidth = 5; g.stroke();
    if (!A) glowDot(g, 251, 319, 44, 'rgba(255,220,140,.6)');
    line(g, 251, 298, 251, 340, '#5f3f24', 4);
    rr(g, 348, 298, 46, 42, 6); g.fillStyle = '#ffe9a3'; g.fill(); g.strokeStyle = '#5f3f24'; g.lineWidth = 5; g.stroke();
    glowDot(g, 371, 319, 44, 'rgba(255,220,140,.6)'); line(g, 371, 298, 371, 340, '#5f3f24', 4);
    // snowman
    ell(g, 452, 452, 52, 14, 'rgba(120,160,210,.35)');
    circ(g, 452, 418, 38, '#ffffff'); circ(g, 452, 356, 28, '#ffffff'); circ(g, 452, 312, 21, '#ffffff');
    circ(g, 445, 306, 3, '#23202e'); circ(g, 459, 306, 3, '#23202e');
    tri(g, 452, 312, 478, 317, 452, 320, '#ff9f1c');
    circ(g, 452, 348, 4, '#23202e'); circ(g, 452, 366, 4, '#23202e');
    line(g, 428, 356, 392, 330, '#6b4630', 5); line(g, 476, 356, 512, 332, '#6b4630', 5);
    if (!A) { rect(g, 428, 282, 48, 10, '#23202e'); rect(g, 436, 250, 32, 34, '#23202e'); rect(g, 436, 274, 32, 9, '#c94f3d'); }
    else { g.beginPath(); g.arc(452, 310, 23, Math.PI, Math.PI * 2); g.strokeStyle = '#e63946'; g.lineWidth = 7; g.stroke();
      circ(g, 430, 312, 10, '#e63946'); circ(g, 474, 312, 10, '#e63946'); }
    rr(g, 426, 330, 52, 15, 7); g.fillStyle = A ? '#3f9e57' : '#e63946'; g.fill();
    rect(g, 462, 342, 14, 40, A ? '#35914d' : '#c92a3a');
    // sled
    g.save(); g.translate(150, 436); g.rotate(-0.06);
    const sledC = A ? '#3a86ff' : '#c94f3d';
    for (let i = 0; i < 4; i++) rect(g, -52, -16 + i * 9, 104, 6, sledC);
    line(g, -56, 22, 56, 22, '#8a5a26', 6); line(g, -40, 6, -40, 22, '#8a5a26', 5); line(g, 40, 6, 40, 22, '#8a5a26', 5);
    g.beginPath(); g.arc(62, 16, 12, -0.4, Math.PI * 0.9); g.strokeStyle = '#8a5a26'; g.lineWidth = 6; g.stroke();
    g.restore();
    // falling snow + footprints
    for (let i = 0; i < 60; i++) circ(g, rng() * SW, rng() * SH, 2.2, 'rgba(255,255,255,.85)');
    for (let i = 0; i < 5; i++) ell(g, 300 + (i % 2 ? 12 : -12), 416 + i * 15, 8, 4.5, 'rgba(140,175,220,.5)', 0.4);
  },
});

// 6. Coral Reef — 8
LEVELS.push({
  name: 'Coral Reef', sub: 'Scene 6 · under the blue', time: 100, clickR: 40,
  diffs: [
    { x: 150, y: 140, label: 'The lead fish turned purple' },
    { x: 470, y: 120, label: 'A jellyfish drifted away' },
    { x: 330, y: 300, label: 'The turtle lost its shell spots' },
    { x: 96, y: 410, label: 'The coral turned teal' },
    { x: 250, y: 210, label: 'A bubble popped' },
    { x: 500, y: 420, label: 'The treasure chest closed' },
    { x: 210, y: 452, label: 'The starfish turned blue' },
    { x: 400, y: 180, label: 'The clownfish hid away' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(606);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#1b7fa8'], [0.6, '#14648c'], [1, '#0d4a6e']]));
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(60 + i * 120, 0); g.lineTo(120 + i * 120, 0); g.lineTo(70 + i * 120, 300); g.lineTo(0 + i * 120, 300); g.closePath(); g.fillStyle = 'rgba(255,255,220,.07)'; g.fill(); }
    ell(g, 300, 505, 360, 62, '#e8d8a8'); ell(g, 90, 488, 180, 40, '#f0e2b8');
    // fish school
    fishShape(g, 150, 140, 1.25, A ? '#9b5de5' : '#ff9f1c', A ? '#7c3fd1' : '#e07b1d', false);
    fishShape(g, 92, 196, 0.9, '#ffd166', '#e8a83a', false);
    fishShape(g, 210, 96, 0.85, '#ff8fab', '#e56b8c', false);
    fishShape(g, 520, 250, 1.0, '#4aa3df', '#2f7fb8', true);
    fishShape(g, 452, 300, 0.8, '#ffd166', '#e8a83a', true);
    if (!A) fishShape(g, 400, 180, 0.95, '#ff7b33', '#ffffff', false);
    else { // anemone where clownfish hid
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3; line(g, 400, 208, 400 + Math.cos(a) * 30, 208 + Math.sin(a) * 30, '#c39bff', 6); circ(g, 400 + Math.cos(a) * 32, 208 + Math.sin(a) * 32, 5, '#e2ccff'); }
    }
    // jellyfish
    function jelly(x, y, c) {
      g.beginPath(); g.arc(x, y, 30, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill();
      ell(g, x - 10, y - 14, 9, 6, 'rgba(255,255,255,.55)', -0.5);
      for (let i = 0; i < 5; i++) { g.beginPath(); const tx = x - 22 + i * 11;
        g.moveTo(tx, y); g.quadraticCurveTo(tx + 8, y + 26, tx, y + 52); g.quadraticCurveTo(tx - 8, y + 74, tx + 2, y + 94);
        g.strokeStyle = c; g.lineWidth = 4.5; g.lineCap = 'round'; g.stroke(); }
    }
    jelly(96, 84, 'rgba(255,150,200,.85)');
    if (!A) jelly(470, 120, 'rgba(160,200,255,.85)');
    // turtle
    ell(g, 330, 300, 74, 48, '#3f9e57');
    ell(g, 330, 292, 60, 38, '#57b96e');
    if (!A) for (const [sx, sy, sr] of [[306, 282, 13], [348, 276, 11], [330, 306, 12], [296, 308, 9], [362, 302, 9]]) circ(g, sx, sy, sr, '#2e7d46');
    circ(g, 416, 288, 19, '#7cc98a'); circ(g, 424, 282, 3.5, '#17303d');
    ell(g, 282, 344, 26, 12, '#7cc98a', 0.7); ell(g, 378, 344, 26, 12, '#7cc98a', -0.7);
    ell(g, 262, 282, 22, 10, '#7cc98a', -0.6);
    // coral + seaweed
    function coral(x, y, s, c) {
      line(g, x, y, x, y - 56 * s, c, 13 * s);
      line(g, x, y - 34 * s, x - 30 * s, y - 66 * s, c, 10 * s);
      line(g, x, y - 44 * s, x + 30 * s, y - 78 * s, c, 10 * s);
      line(g, x - 30 * s, y - 66 * s, x - 42 * s, y - 92 * s, c, 8 * s);
      line(g, x + 30 * s, y - 78 * s, x + 44 * s, y - 100 * s, c, 8 * s);
      for (const [px, py] of [[0, -58], [-42, -94], [44, -102], [-30, -68], [30, -80]]) circ(g, x + px * s, y + py * s, 7 * s, c);
    }
    coral(96, 462, 1.0, A ? '#2ec4b6' : '#ff6b8a');
    coral(168, 470, 0.7, '#ff9f6b'); coral(556, 330, 0.65, '#c39bff');
    for (const wx of [36, 56, 300, 576]) {
      g.beginPath(); g.moveTo(wx, 478);
      g.quadraticCurveTo(wx + 16, 420, wx, 368); g.quadraticCurveTo(wx - 14, 322, wx + 4, 282);
      g.strokeStyle = '#2e9e6b'; g.lineWidth = 9; g.lineCap = 'round'; g.stroke();
    }
    // treasure chest
    rect(g, 452, 420, 96, 52, '#7a4a2b'); g.strokeStyle = '#4a2c14'; g.lineWidth = 4; g.strokeRect(452, 420, 96, 52);
    rect(g, 492, 420, 16, 52, '#c9a227');
    if (!A) {
      g.save(); g.translate(452, 420); g.rotate(-0.85); rect(g, 0, -30, 96, 30, '#8a5a38'); rect(g, 40, -30, 16, 30, '#c9a227'); g.restore();
      for (let i = 0; i < 9; i++) circ(g, 466 + rng() * 68, 414 - rng() * 12, 8, '#ffd94d');
      circ(g, 500, 398, 9, '#ff6b8a'); circ(g, 478, 404, 7, '#2ec4b6');
      glowDot(g, 500, 404, 56, 'rgba(255,220,120,.55)');
    } else {
      g.beginPath(); g.arc(500, 420, 48, Math.PI, 0); g.closePath(); g.fillStyle = '#8a5a38'; g.fill();
      rect(g, 492, 376, 16, 44, '#c9a227');
    }
    rr(g, 488, 434, 24, 26, 5); g.fillStyle = '#ffd94d'; g.fill(); circ(g, 500, 446, 5, '#7a4a2b');
    star(g, 210, 452, 24, A ? '#3a86ff' : '#ff9f1c', 0.4);
    circ(g, 210, 452, 4, 'rgba(255,255,255,.7)');
    // bubbles (one pops in mirror)
    const bubbles = [[250, 210, 13], [228, 168, 9], [268, 140, 7], [120, 300, 10], [142, 262, 7], [540, 140, 9]];
    bubbles.forEach(([bx, by, br], i) => {
      if (A && i === 0) return;
      ring(g, bx, by, br, 'rgba(255,255,255,.75)', 2.5); circ(g, bx - br * 0.35, by - br * 0.35, br * 0.28, 'rgba(255,255,255,.85)');
    });
    for (let i = 0; i < 24; i++) circ(g, rng() * SW, rng() * SH, 1.8, 'rgba(255,255,255,.35)');
  },
});

// 7. Autumn Park — 8
LEVELS.push({
  name: 'Autumn Park', sub: 'Scene 7 · amber hour', time: 100, clickR: 40,
  diffs: [
    { x: 204, y: 64, label: 'One bird left the flock' },
    { x: 470, y: 110, label: 'The kite turned purple' },
    { x: 100, y: 235, label: 'A branch stayed green' },
    { x: 330, y: 300, label: 'The lamp lit up early' },
    { x: 300, y: 416, label: 'A book appeared on the bench' },
    { x: 528, y: 452, label: 'One duck swam away' },
    { x: 84, y: 448, label: 'The pumpkin grew a face' },
    { x: 532, y: 400, label: 'The mushrooms multiplied' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(707);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#f2b880'], [0.5, '#f7d9a8'], [1, '#fbeed3']]));
    glowDot(g, 540, 70, 80, 'rgba(255,210,130,.8)'); circ(g, 540, 70, 30, '#ffdf9e');
    cloud(g, 140, 130, 0.85, 'rgba(255,240,220,.9)'); cloud(g, 380, 70, 0.7, 'rgba(255,240,220,.85)');
    bird(g, 96, 66, 1, '#6b4630'); bird(g, 150, 84, 0.9, '#6b4630'); if (!A) bird(g, 204, 64, 0.85, '#6b4630'); bird(g, 250, 92, 0.75, '#6b4630');
    // kite
    line(g, 470, 110, 396, 330, 'rgba(90,60,40,.6)', 2);
    tri(g, 470, 62, 508, 110, 470, 158, A ? '#9b5de5' : '#e63946');
    tri(g, 470, 62, 432, 110, 470, 158, A ? '#7c3fd1' : '#c92a3a');
    line(g, 470, 158, 486, 196, 'rgba(90,60,40,.6)', 2);
    for (let i = 0; i < 3; i++) tri(g, 476 + i * 4, 168 + i * 12, 492 + i * 4, 176 + i * 12, 474 + i * 4, 180 + i * 12, '#ffd166');
    // ground + path
    rect(g, 0, 360, SW, 130, grad(g, 360, SH, [[0, '#c98a4b'], [1, '#a86f34']]));
    g.beginPath(); g.moveTo(240, 490); g.lineTo(330, 360); g.lineTo(396, 360); g.lineTo(420, 490); g.closePath(); g.fillStyle = '#e0c090'; g.fill();
    // big tree (one green branch in mirror)
    rect(g, 104, 268, 26, 130, '#6b4630');
    line(g, 117, 300, 70, 240, '#6b4630', 12); line(g, 117, 286, 168, 226, '#6b4630', 12);
    circ(g, 117, 196, 74, '#e07b2a'); circ(g, 58, 240, 46, '#d96a24'); circ(g, 176, 238, 48, '#eb8c3a'); circ(g, 117, 150, 50, '#f09a44');
    if (A) circ(g, 84, 222, 34, '#4c9440');
    for (let i = 0; i < 20; i++) circ(g, 50 + rng() * 140, 140 + rng() * 130, 6, ['#c94f3d', '#ffb52e', '#e07b2a'][i % 3]);
    // smaller trees
    function autumnTree(x, y, s, c1, c2) {
      rect(g, x - 7 * s, y, 14 * s, 70 * s, '#6b4630');
      circ(g, x, y - 46 * s, 46 * s, c1); circ(g, x - 34 * s, y - 18 * s, 30 * s, c2); circ(g, x + 34 * s, y - 18 * s, 30 * s, c1);
    }
    autumnTree(540, 330, 0.9, '#c94f3d', '#e07b2a');
    autumnTree(428, 348, 0.65, '#eb8c3a', '#d96a24');
    // mushrooms under right tree (extra in mirror)
    function mushroom(x, y, s) {
      rect(g, x - 5 * s, y, 10 * s, 16 * s, '#fdf0dd');
      g.beginPath(); g.arc(x, y, 16 * s, Math.PI, 0); g.closePath(); g.fillStyle = '#c94f3d'; g.fill();
      circ(g, x - 6 * s, y - 8 * s, 3 * s, '#fff'); circ(g, x + 6 * s, y - 11 * s, 2.6 * s, '#fff');
    }
    mushroom(528, 392, 1); mushroom(556, 400, 0.75);
    if (A) { mushroom(500, 402, 0.85); mushroom(544, 416, 0.6); }
    // lamp (lit in mirror)
    line(g, 330, 428, 330, 306, '#33302e', 7); ell(g, 330, 432, 24, 7, '#33302e');
    if (A) glowDot(g, 330, 292, 64, 'rgba(255,220,140,.85)');
    circ(g, 330, 292, 17, A ? '#ffe9a3' : '#c9cede'); ring(g, 330, 292, 17, '#33302e', 4);
    tri(g, 306, 282, 330, 262, 354, 282, '#33302e');
    // bench (+ book in mirror)
    for (let i = 0; i < 3; i++) rect(g, 228, 384 + i * 13, 144, 8, '#7a5230');
    rect(g, 228, 428, 144, 9, '#8a5a38'); rect(g, 228, 441, 144, 8, '#7a5230');
    rect(g, 238, 449, 10, 30, '#33302e'); rect(g, 352, 449, 10, 30, '#33302e');
    if (A) { g.save(); g.translate(300, 416); g.rotate(-0.12); rect(g, -26, -8, 52, 16, '#2ec4b6'); rect(g, -3, -8, 6, 16, '#fdf6e3'); g.restore(); }
    catSit(g, 258, 404, 0.62, '#4a4f68', '#c9cede');
    // pond + ducks
    ell(g, 500, 448, 96, 34, '#7fc4e8'); ell(g, 500, 442, 80, 26, '#a8dcf0');
    function duck(x, y, s) {
      ell(g, x, y, 22 * s, 13 * s, '#fdf6e3'); circ(g, x + 18 * s, y - 12 * s, 10 * s, '#fdf6e3');
      tri(g, x + 26 * s, y - 12 * s, x + 40 * s, y - 8 * s, x + 26 * s, y - 5 * s, '#ffb52e');
      circ(g, x + 20 * s, y - 14 * s, 2.2 * s, '#23202e');
      ell(g, x - 4 * s, y - 2 * s, 12 * s, 7 * s, '#e8dcc0', -0.3);
    }
    duck(462, 442, 1); if (!A) duck(528, 456, 0.8);
    // pumpkin (face in mirror)
    ell(g, 84, 448, 36, 29, '#e07b2a'); ell(g, 84, 448, 22, 29, '#eb8c3a'); ell(g, 84, 448, 9, 29, '#f09a44');
    rect(g, 79, 412, 10, 14, '#2e7d46');
    if (A) {
      tri(g, 66, 440, 78, 440, 72, 430, '#4a2c14'); tri(g, 90, 440, 102, 440, 96, 430, '#4a2c14');
      g.beginPath(); g.arc(84, 452, 16, 0.3, Math.PI - 0.3); g.strokeStyle = '#4a2c14'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke();
      glowDot(g, 84, 448, 44, 'rgba(255,190,90,.5)');
    }
    // falling leaves
    for (let i = 0; i < 30; i++) ell(g, rng() * SW, 300 + rng() * 180, 7, 4, ['#c94f3d', '#ffb52e', '#e07b2a', '#d96a24'][i % 4], rng() * 3);
    for (let i = 0; i < 14; i++) ell(g, 180 + rng() * 220, 120 + rng() * 200, 6, 3.5, 'rgba(224,123,42,.8)', rng() * 3);
  },
});

// 8. The Mirror Gallery — 9 (finale)
LEVELS.push({
  name: 'The Mirror Gallery', sub: 'Scene 8 · the finale', time: 95, clickR: 38,
  diffs: [
    { x: 110, y: 150, label: 'The seascape lost its boat' },
    { x: 300, y: 140, label: 'The portrait gained a hat' },
    { x: 490, y: 150, label: 'The still life lost an apple' },
    { x: 200, y: 312, label: 'A candle went out' },
    { x: 400, y: 330, label: 'The roses turned white' },
    { x: 300, y: 66, label: 'The banner emblem changed' },
    { x: 84, y: 306, label: 'The clock hands moved' },
    { x: 300, y: 452, label: 'The rug diamond vanished' },
    { x: 512, y: 430, label: 'The gallery cat changed colour' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(808);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#3a2c50'], [0.7, '#4a3866'], [1, '#33264a']]));
    rect(g, 0, 404, SW, 86, '#2a1e3d');
    for (let x = 0; x < SW; x += 75) line(g, x, 404, x + 38, 490, 'rgba(255,255,255,.05)', 3);
    line(g, 0, 404, SW, 404, '#c9a227', 4);
    // banner
    rect(g, 232, 18, 136, 62, '#5a2c4f'); g.strokeStyle = '#c9a227'; g.lineWidth = 3; g.strokeRect(232, 18, 136, 62);
    tri(g, 232, 80, 300, 104, 368, 80, '#5a2c4f');
    if (A) { circ(g, 300, 49, 17, '#ffd166'); circ(g, 308, 43, 13, '#5a2c4f'); }
    else star(g, 300, 49, 19, '#ffd166');
    // paintings
    function frame(x, y, w, h) {
      rr(g, x - 10, y - 10, w + 20, h + 20, 8); g.fillStyle = '#c9a227'; g.fill();
      rr(g, x - 4, y - 4, w + 8, h + 8, 5); g.fillStyle = '#8a6a1a'; g.fill();
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    }
    // seascape
    frame(40, 96, 140, 108);
    rect(g, 40, 96, 140, 60, '#a8dcf0'); circ(g, 74, 122, 15, '#ffd94d');
    rect(g, 40, 152, 140, 52, '#2e6f9e');
    for (let i = 0; i < 8; i++) line(g, 48 + rng() * 110, 162 + rng() * 34, 74 + rng() * 110, 162 + rng() * 34, 'rgba(255,255,255,.5)', 2.5);
    if (!A) { tri(g, 110, 128, 110, 162, 140, 162, '#fdf6e3'); line(g, 108, 124, 108, 166, '#6b4630', 4);
      g.beginPath(); g.moveTo(88, 166); g.lineTo(142, 166); g.lineTo(132, 180); g.lineTo(98, 180); g.closePath(); g.fillStyle = '#8a4b2d'; g.fill(); }
    g.restore();
    // portrait
    frame(232, 92, 136, 116);
    rect(g, 232, 92, 136, 116, '#6d4878');
    ell(g, 300, 208, 52, 40, '#2c4a7c'); circ(g, 300, 140, 34, '#f2c9a0');
    g.beginPath(); g.arc(300, 132, 36, Math.PI, Math.PI * 2); g.fillStyle = '#4a3220'; g.fill();
    circ(g, 288, 140, 3.5, '#23202e'); circ(g, 312, 140, 3.5, '#23202e');
    g.beginPath(); g.arc(300, 150, 12, 0.3, Math.PI - 0.3); g.strokeStyle = '#a85a4a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.stroke();
    ell(g, 276, 152, 7, 4.5, 'rgba(255,140,120,.7)'); ell(g, 324, 152, 7, 4.5, 'rgba(255,140,120,.7)');
    if (A) { rect(g, 256, 104, 88, 12, '#23202e'); rect(g, 272, 66, 56, 40, '#23202e'); rect(g, 272, 94, 56, 11, '#c94f3d'); }
    g.restore();
    // still life
    frame(420, 96, 140, 108);
    rect(g, 420, 96, 140, 108, '#7a5a3a'); rect(g, 420, 168, 140, 36, '#5f4426');
    tri(g, 470, 168, 510, 168, 500, 196, '#c9cede'); tri(g, 470, 168, 480, 196, 500, 196, '#a8b2c4');
    circ(g, 468, 158, 15, '#e63946'); circ(g, 492, 150, 16, '#ff9f1c'); circ(g, 514, 158, 15, '#69b455');
    if (!A) circ(g, 490, 132, 14, '#e63946');
    ell(g, 490, 118, 8, 4.5, '#2e7d46', -0.5);
    g.restore();
    // candelabra (one candle out in mirror)
    line(g, 200, 404, 200, 348, '#c9a227', 6); ell(g, 200, 408, 30, 8, '#c9a227');
    for (const [cx, cy] of [[168, 336], [200, 322], [232, 336]]) {
      line(g, 200, 362, cx, cy + 16, '#c9a227', 5);
      rect(g, cx - 7, cy - 24, 14, 42, '#fdf6e3');
      const lit = !(A && cx === 200);
      if (lit) { glowDot(g, cx, cy - 34, 34, 'rgba(255,210,120,.8)'); ell(g, cx, cy - 34, 6, 11, '#ffb52e'); ell(g, cx, cy - 31, 3, 6, '#ffe9a3'); }
      else line(g, cx, cy - 26, cx + 4, cy - 38, 'rgba(200,200,210,.7)', 2.5);
    }
    // roses vase
    tri(g, 376, 404, 424, 404, 412, 348, '#2c4a7c'); tri(g, 376, 404, 388, 348, 412, 348, '#243d68');
    for (const [rx, ry] of [[372, 322], [400, 306], [428, 322], [386, 336], [414, 336]]) {
      line(g, 400, 356, rx, ry + 8, '#2e7d46', 3.5);
      circ(g, rx, ry, 13, A ? '#fdf6e3' : '#e63946');
      g.beginPath(); g.arc(rx, ry, 7, 0.5, Math.PI * 1.7); g.strokeStyle = A ? '#d9c9a8' : '#a81f30'; g.lineWidth = 3; g.stroke();
    }
    // grandfather clock
    rr(g, 48, 268, 72, 150, 10); g.fillStyle = '#5f3f24'; g.fill(); g.strokeStyle = '#c9a227'; g.lineWidth = 3; g.stroke();
    circ(g, 84, 306, 27, '#fdf6e3'); ring(g, 84, 306, 27, '#c9a227', 5);
    const hrA = A ? -Math.PI / 2 + (11 * Math.PI) / 6 : -Math.PI / 2 + (4 * Math.PI) / 6;
    line(g, 84, 306, 84 + Math.cos(hrA) * 15, 306 + Math.sin(hrA) * 15, '#33302e', 5);
    line(g, 84, 306, 84, 306 - 21, '#33302e', 3.5); circ(g, 84, 306, 4, '#c94f3d');
    line(g, 84, 344, 84, 392, '#c9a227', 4); circ(g, 84, 398, 11, '#ffd166');
    // rug (diamond vanishes)
    ell(g, 300, 452, 170, 34, '#5a2c4f'); ell(g, 300, 452, 138, 26, '#6d3860');
    if (!A) { g.beginPath(); g.moveTo(300, 428); g.lineTo(336, 452); g.lineTo(300, 476); g.lineTo(264, 452); g.closePath();
      g.fillStyle = '#ffd166'; g.fill(); g.beginPath(); g.moveTo(300, 440); g.lineTo(320, 452); g.lineTo(300, 464); g.lineTo(280, 452); g.closePath(); g.fillStyle = '#c94f3d'; g.fill(); }
    // bench + cat
    rect(g, 448, 392, 116, 14, '#7a5230'); rect(g, 458, 406, 10, 26, '#5f3f24'); rect(g, 544, 406, 10, 26, '#5f3f24');
    catSit(g, 512, 430, 0.95, A ? '#e8913a' : '#23202e', A ? '#fdf0dd' : '#4a4658');
    // wall sconces
    for (const sx of [196, 404]) { glowDot(g, sx, 140, 40, 'rgba(255,215,140,.55)'); circ(g, sx, 140, 10, '#ffe9a3'); ring(g, sx, 140, 10, '#c9a227', 3); }
  },
});

// ---- persistence -----------------------------------------------------------
const SAVE_KEY = 'doubletake-save-v2';
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && Array.isArray(s.stars)) return s;
  } catch (e) { /* fresh save */ }
  return { unlocked: 1, stars: LEVELS.map(() => 0), best: LEVELS.map(() => 0), bestTime: LEVELS.map(() => 0), blitzBest: 0, muted: false };
}
const save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

// ---- audio (synthesized, no files) -----------------------------------------
let audioCtx = null;
function beep(freq, dur, type, vol, slideTo) {
  if (save.muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* no audio */ }
}
const sfx = {
  found(streak) { beep(660 + streak * 60, 0.16, 'sine', 0.14, 990 + streak * 60); },
  wrong() { beep(180, 0.22, 'sawtooth', 0.07, 110); },
  hint() { beep(880, 0.3, 'triangle', 0.1, 1320); },
  tick() { beep(1200, 0.05, 'square', 0.04); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'triangle', 0.13), i * 110)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.11), i * 140)); },
  click() { beep(520, 0.06, 'triangle', 0.06); },
};

// ---- game state ------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const G = {
  screen: 'title',           // title | map | intro | play | pause | win | lose | blitzEnd
  mode: 'campaign',          // campaign | blitz
  levelIdx: 0,
  blitzQueue: [], blitzPos: 0, blitzScore: 0,
  found: [],                 // bool per diff
  score: 0, streak: 0, comboT: 0, hearts: 3, hints: 3,
  timeLeft: 0, timeTotal: 0, elapsed: 0,
  clicks: 0, goodClicks: 0, mistakes: 0, hintsUsed: 0,
  toast: '', toastT: 0,
  hintIdx: -1, hintT: 0,
  marks: [],                 // {x,y,side,ok,t} transient click marks (scene coords)
  particles: [], floaters: [], confetti: [],
  shake: 0, lastTickSec: -1,
  mouse: { x: 0, y: 0 }, magnifier: false,
  introT: 0, endT: 0, starsEarned: 0, newBest: false,
  buttons: [],
};

function level() { return LEVELS[G.levelIdx]; }
function foundCount() { return G.found.filter(Boolean).length; }
function remaining() { return level().diffs.length - foundCount(); }

function startLevel(idx, mode) {
  G.levelIdx = idx; G.mode = mode || 'campaign';
  const lv = level();
  G.found = lv.diffs.map(() => false);
  G.score = G.mode === 'blitz' ? G.blitzScore : 0;
  G.streak = 0; G.comboT = 0; G.hearts = 3;
  G.hints = G.mode === 'blitz' ? 1 : 3; G.hintsUsed = 0;
  G.timeTotal = G.mode === 'blitz' ? 60 : lv.time;
  G.timeLeft = G.timeTotal; G.elapsed = 0;
  G.clicks = 0; G.goodClicks = 0; G.mistakes = 0;
  G.hintIdx = -1; G.hintT = 0; G.marks = []; G.particles = []; G.floaters = []; G.confetti = [];
  G.toast = ''; G.toastT = 0; G.shake = 0; G.lastTickSec = -1; G.newBest = false;
  G.screen = 'intro'; G.introT = 0;
}
function startBlitz() {
  const order = LEVELS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  G.blitzQueue = order; G.blitzPos = 0; G.blitzScore = 0;
  startLevel(order[0], 'blitz');
}
function toast(msg) { G.toast = msg; G.toastT = 2.6; }

function burst(x, y, colors) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 220;
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, t: 0, life: 0.55 + Math.random() * 0.4, c: colors[i % colors.length], r: 2.5 + Math.random() * 3.5 });
  }
}
function floater(x, y, str, color) { G.floaters.push({ x, y, str, color, t: 0 }); }
function confettiRain() {
  const cols = ['#ffd166', '#2ec4b6', '#ff8fab', '#7c5cff', '#69b455', '#4aa3df'];
  for (let i = 0; i < 130; i++) G.confetti.push({ x: Math.random() * W, y: -30 - Math.random() * 320, vx: -30 + Math.random() * 60, vy: 130 + Math.random() * 170, rot: Math.random() * 6.3, vr: -3 + Math.random() * 6, c: cols[i % cols.length], w: 7 + Math.random() * 7 });
}

function panelAt(mx, my) {
  for (const [side, p] of [[0, PANEL_L], [1, PANEL_R]]) {
    if (mx >= p.x && mx < p.x + SW && my >= p.y && my < p.y + SH) return { side, sx: mx - p.x, sy: my - p.y, px: p.x, py: p.y };
  }
  return null;
}

function clickScene(mx, my) {
  const hit = panelAt(mx, my);
  if (!hit) return;
  const lv = level();
  G.clicks++;
  let best = -1, bestD = 1e9;
  lv.diffs.forEach((d, i) => {
    if (G.found[i]) return;
    const centres = [[d.x, d.y]].concat(d.hits || []);
    for (const [cx, cy] of centres) {
      const dist = Math.hypot(hit.sx - cx, hit.sy - cy);
      if (dist < bestD) { bestD = dist; best = i; }
    }
  });
  if (best >= 0 && bestD <= lv.clickR) {
    const d = lv.diffs[best];
    G.found[best] = true; G.goodClicks++;
    G.streak++; G.comboT = 6;
    const pts = 1000 + (G.streak - 1) * 150;
    G.score += pts;
    if (G.mode === 'blitz') G.blitzScore = G.score;
    if (G.hintIdx === best) { G.hintIdx = -1; G.hintT = 0; }
    toast('Found it! ' + d.label + '.');
    burst(PANEL_L.x + d.x, PANEL_L.y + d.y, ['#ffd166', '#2ec4b6', '#ffffff']);
    burst(PANEL_R.x + d.x, PANEL_R.y + d.y, ['#ffd166', '#ff8fab', '#ffffff']);
    floater(mx, my - 26, '+' + pts.toLocaleString(), '#ffd166');
    sfx.found(G.streak);
    if (remaining() === 0) finishLevel(true);
  } else {
    G.mistakes++; G.streak = 0; G.comboT = 0; G.hearts--;
    G.score = Math.max(G.mode === 'blitz' ? G.blitzScore - 150 : 0, G.score - 150);
    if (G.mode === 'blitz') G.blitzScore = G.score;
    G.timeLeft = Math.max(0, G.timeLeft - 5);
    G.shake = 0.35;
    G.marks.push({ x: hit.sx, y: hit.sy, side: hit.side, t: 0 });
    floater(mx, my - 26, '-150 · -5s', '#ff6b6b');
    toast(G.hearts > 0 ? 'Not a difference — ' + G.hearts + (G.hearts === 1 ? ' heart' : ' hearts') + ' left.' : 'Out of hearts!');
    sfx.wrong();
    if (G.hearts <= 0) finishLevel(false);
  }
}

function useHint() {
  if (G.screen !== 'play') return;
  const open = level().diffs.map((d, i) => i).filter((i) => !G.found[i]);
  if (!open.length) return;
  if (G.hints <= 0) { toast('No hints left this scene.'); sfx.wrong(); return; }
  G.hints--; G.hintsUsed++;
  G.score = Math.max(0, G.score - 200);
  if (G.mode === 'blitz') G.blitzScore = G.score;
  G.hintIdx = open[Math.floor(Math.random() * open.length)];
  G.hintT = 3.2;
  toast('Hint: watch the pulsing ring on both pictures. (-200)');
  sfx.hint();
}

function finishLevel(won) {
  G.endT = 0;
  if (G.mode === 'blitz') {
    G.blitzScore = G.score;
    if (won) G.blitzScore += Math.round(G.timeLeft) * 25;
    G.score = G.blitzScore;
    if (G.blitzPos + 1 < G.blitzQueue.length) {
      G.blitzPos++;
      const next = G.blitzQueue[G.blitzPos];
      const keepScore = G.blitzScore;
      startLevel(next, 'blitz');
      G.blitzScore = keepScore; G.score = keepScore;
      toast(won ? 'Scene clear! Next…' : 'Time! Next scene…');
      return;
    }
    G.newBest = G.blitzScore > save.blitzBest;
    if (G.newBest) { save.blitzBest = G.blitzScore; persist(); }
    G.screen = 'blitzEnd';
    if (won) { confettiRain(); sfx.win(); }
    return;
  }
  if (won) {
    const timeBonus = Math.round(G.timeLeft) * 25;
    G.score += timeBonus;
    G.starsEarned = G.mistakes === 0 && G.hintsUsed === 0 ? 3 : (G.mistakes <= 1 && G.hintsUsed <= 1 ? 2 : 1);
    const i = G.levelIdx;
    save.stars[i] = Math.max(save.stars[i], G.starsEarned);
    G.newBest = G.score > save.best[i];
    save.best[i] = Math.max(save.best[i], G.score);
    if (!save.bestTime[i] || G.elapsed < save.bestTime[i]) save.bestTime[i] = Math.round(G.elapsed);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
    persist();
    confettiRain(); sfx.win();
    G.screen = 'win';
  } else {
    sfx.lose();
    G.screen = 'lose';
  }
}

function blitzRank(score) {
  if (score >= 42000) return 'Master of Mirrors';
  if (score >= 32000) return 'Eagle-Eyed Curator';
  if (score >= 22000) return 'Sharp Observer';
  if (score >= 12000) return 'Gallery Regular';
  return 'Casual Looker';
}
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// ---- rendering -------------------------------------------------------------
function button(x, y, w, h, label, action, opts) {
  opts = opts || {};
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.disabled ? '#3a3550' : (hover ? (opts.hover || '#ffd166') : (opts.bg || '#2c2750'));
  ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#4a4568' : 'rgba(255,209,102,.65)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#8a86a8' : (hover ? '#241d3d' : '#f5eedd'), 'center', 800);
  if (!opts.disabled) G.buttons.push({ x, y, w, h, action });
  return hover;
}

function drawBackdrop() {
  rect(ctx, 0, 0, W, H, grad(ctx, 0, H, [[0, '#1d1838'], [0.6, '#241d47'], [1, '#17122e']]));
  const rng = mulberry(42);
  for (let i = 0; i < 70; i++) circ(ctx, rng() * W, rng() * H, 1.6, 'rgba(255,240,200,.35)');
  ell(ctx, 640, 760, 720, 130, 'rgba(90,60,160,.18)');
}

function drawPanel(p, variant) {
  ctx.save();
  rr(ctx, p.x - 8, p.y - 8, SW + 16, SH + 16, 16);
  ctx.fillStyle = '#c9a227'; ctx.fill();
  rr(ctx, p.x - 3, p.y - 3, SW + 6, SH + 6, 12);
  ctx.fillStyle = '#8a6a1a'; ctx.fill();
  ctx.beginPath(); ctx.rect(p.x, p.y, SW, SH); ctx.clip();
  ctx.translate(p.x, p.y);
  level().draw(ctx, variant);
  ctx.restore();
}

function drawMarkers(now) {
  const lv = level();
  lv.diffs.forEach((d, i) => {
    if (!G.found[i]) return;
    for (const p of [PANEL_L, PANEL_R]) {
      const x = p.x + d.x, y = p.y + d.y;
      ring(ctx, x, y, 30, 'rgba(46,196,182,.95)', 5);
      ring(ctx, x, y, 30, 'rgba(255,255,255,.85)', 2);
      circ(ctx, x + 22, y - 22, 11, '#2ec4b6');
      text(ctx, '✓', x + 22, y - 21, 14, '#0d2b28', 'center', 900);
    }
  });
  if (G.hintIdx >= 0 && G.hintT > 0) {
    const d = lv.diffs[G.hintIdx];
    const r = 34 + Math.sin(now * 6) * 8;
    for (const p of [PANEL_L, PANEL_R]) {
      ring(ctx, p.x + d.x, p.y + d.y, r, 'rgba(255,209,102,.95)', 5);
      ring(ctx, p.x + d.x, p.y + d.y, r + 9, 'rgba(255,209,102,.4)', 3);
    }
  }
  for (const m of G.marks) {
    const p = m.side === 0 ? PANEL_L : PANEL_R;
    const x = p.x + m.x, y = p.y + m.y, a = Math.max(0, 1 - m.t / 0.9);
    ctx.globalAlpha = a;
    line(ctx, x - 13, y - 13, x + 13, y + 13, '#ff4757', 6);
    line(ctx, x + 13, y - 13, x - 13, y + 13, '#ff4757', 6);
    ctx.globalAlpha = 1;
  }
}

function drawHUD(now) {
  const lv = level();
  text(ctx, 'DOUBLETAKE', 28, 34, 27, '#ffd166', 'left', 900);
  text(ctx, lv.name + (G.mode === 'blitz' ? '  ·  Blitz ' + (G.blitzPos + 1) + '/' + G.blitzQueue.length : '  ·  ' + lv.sub), 28, 64, 17, '#cfc8ee', 'left', 600);
  // found pips + remaining counter
  const total = lv.diffs.length;
  lv.diffs.forEach((d, i) => {
    const x = 28 + i * 30, y = 94;
    circ(ctx, x + 11, y, 11, G.found[i] ? '#2ec4b6' : 'rgba(255,255,255,.14)');
    if (G.found[i]) text(ctx, '✓', x + 11, y + 1, 13, '#0d2b28', 'center', 900);
  });
  text(ctx, remaining() + ' left', 28 + total * 30 + 12, 94, 18, remaining() === 1 ? '#ffd166' : '#f5eedd', 'left', 800);
  // timer bar
  const frac = Math.max(0, G.timeLeft / G.timeTotal);
  rr(ctx, 470, 22, 340, 20, 10); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
  if (frac > 0) { rr(ctx, 470, 22, Math.max(20, 340 * frac), 20, 10); ctx.fillStyle = G.timeLeft <= 10 ? '#ff4757' : (G.timeLeft <= 30 ? '#ffb52e' : '#2ec4b6'); ctx.fill(); }
  text(ctx, fmtTime(G.timeLeft), 640, 64, 30, G.timeLeft <= 10 ? '#ff6b6b' : '#f5eedd', 'center', 900);
  // hearts, score, streak + combo meter
  for (let i = 0; i < 3; i++) heart(ctx, 884 + i * 34, 36, 13, i < G.hearts ? '#ff6b8a' : 'rgba(255,255,255,.16)');
  text(ctx, 'Score ' + G.score.toLocaleString(), 1252, 34, 24, '#f5eedd', 'right', 900);
  if (G.streak >= 2) {
    const pulse = 1 + Math.sin(now * 8) * 0.05;
    ctx.save(); ctx.translate(1252, 66); ctx.scale(pulse, pulse);
    text(ctx, 'Streak ×' + G.streak + '  ·  next +' + (1000 + G.streak * 150).toLocaleString(), 0, 0, 18, '#ffd166', 'right', 800);
    ctx.restore();
    rr(ctx, 1052, 82, 200, 8, 4); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
    rr(ctx, 1052, 82, 200 * Math.max(0, G.comboT / 6), 8, 4); ctx.fillStyle = '#ffd166'; ctx.fill();
  } else {
    text(ctx, 'Find a difference on either picture', 1252, 66, 16, '#a49cc8', 'right', 600);
  }
  // toolbar
  button(852, 86, 128, 40, 'Hint (' + G.hints + ')  H', useHint, { size: 16, disabled: G.hints <= 0 });
  button(992, 86, 128, 40, (G.magnifier ? 'Lens ON' : 'Lens') + '  Z', () => { G.magnifier = !G.magnifier; sfx.click(); }, { size: 16, bg: G.magnifier ? '#5a4a1a' : '#2c2750' });
  button(1132, 86, 120, 40, 'Pause  P', () => { G.screen = 'pause'; sfx.click(); }, { size: 16 });
  // toast
  if (G.toastT > 0 && G.toast) {
    ctx.globalAlpha = Math.min(1, G.toastT / 0.4);
    const w = Math.min(900, 60 + G.toast.length * 10.5);
    rr(ctx, 640 - w / 2, 640, w, 46, 23); ctx.fillStyle = 'rgba(20,16,44,.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.7)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, G.toast, 640, 664, 20, '#ffe9b8', 'center', 700);
    ctx.globalAlpha = 1;
  }
  text(ctx, 'ORIGINAL', PANEL_L.x + SW / 2, 632, 15, '#8a86b8', 'center', 800);
  text(ctx, 'MIRROR — spot the changes', PANEL_R.x + SW / 2, 632, 15, '#8a86b8', 'center', 800);
}

function drawMagnifier() {
  if (!G.magnifier || G.screen !== 'play') return;
  const hit = panelAt(G.mouse.x, G.mouse.y);
  if (!hit) return;
  const R = 96, zoom = 2.1;
  ctx.save();
  ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#17122e'; ctx.fillRect(G.mouse.x - R, G.mouse.y - R, R * 2, R * 2);
  ctx.translate(G.mouse.x, G.mouse.y); ctx.scale(zoom, zoom); ctx.translate(-hit.sx, -hit.sy);
  level().draw(ctx, hit.side);
  // markers inside lens
  level().diffs.forEach((d, i) => { if (G.found[i]) ring(ctx, d.x, d.y, 30, 'rgba(46,196,182,.95)', 4); });
  ctx.restore();
  ring(ctx, G.mouse.x, G.mouse.y, R, '#ffd166', 5);
  ring(ctx, G.mouse.x, G.mouse.y, R + 5, 'rgba(0,0,0,.45)', 3);
  line(ctx, G.mouse.x + R * 0.72, G.mouse.y + R * 0.72, G.mouse.x + R * 1.12, G.mouse.y + R * 1.12, '#ffd166', 13);
}

function drawPlay(now) {
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * G.shake * 2.6, (Math.random() - 0.5) * 10 * G.shake * 2.6);
  drawPanel(PANEL_L, 0);
  drawPanel(PANEL_R, 1);
  drawMarkers(now);
  ctx.restore();
  drawHUD(now);
  drawMagnifier();
}

function overlayCard(w, h) {
  rect(ctx, 0, 0, W, H, 'rgba(12,9,28,.72)');
  rr(ctx, 640 - w / 2, 380 - h / 2, w, h, 24);
  ctx.fillStyle = '#241d47'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 3; ctx.stroke();
}

function drawTitle(now) {
  // two mini framed scenes behind the title
  ctx.save(); ctx.globalAlpha = 0.5;
  const keep = G.levelIdx; G.levelIdx = 7;
  drawPanel({ x: 60, y: 150 }, 0); drawPanel({ x: 620, y: 150 }, 1);
  G.levelIdx = keep; ctx.restore();
  rect(ctx, 0, 0, W, H, 'rgba(16,12,36,.55)');
  text(ctx, 'DOUBLETAKE', 640, 128, 84, '#ffd166', 'center', 900);
  text(ctx, 'The Mirror Gallery', 640, 188, 34, '#f5eedd', 'center', 700);
  text(ctx, 'Eight scenes hang twice — once true, once quietly wrong.', 640, 238, 21, '#cfc8ee', 'center', 600);
  text(ctx, 'Find every difference before the clock runs out.', 640, 268, 21, '#cfc8ee', 'center', 600);
  const totalStars = save.stars.reduce((a, b) => a + b, 0);
  button(490, 330, 300, 62, '▶  Campaign', () => { G.screen = 'map'; sfx.click(); }, { size: 24, bg: '#3a2f6e' });
  button(490, 408, 300, 62, '⚡  Blitz mode', () => { startBlitz(); sfx.click(); }, { size: 24, bg: '#3a2f6e' });
  text(ctx, 'Progress: ' + totalStars + ' / ' + (LEVELS.length * 3) + ' ★' + (save.blitzBest ? '   ·   Blitz best ' + save.blitzBest.toLocaleString() : ''), 640, 512, 19, '#ffd166', 'center', 700);
  text(ctx, 'Click a difference on either picture · wrong clicks cost a heart, 150 pts and 5s', 640, 560, 18, '#a49cc8', 'center', 600);
  text(ctx, 'Keys: H hint · Z magnifier · P pause · R restart · M sound ' + (save.muted ? '(muted)' : '(on)'), 640, 592, 18, '#a49cc8', 'center', 600);
  button(1140, 676, 112, 44, save.muted ? '🔇 Sound' : '🔊 Sound', () => { save.muted = !save.muted; persist(); sfx.click(); }, { size: 16 });
}

function drawMap() {
  text(ctx, 'The Gallery Map', 640, 84, 46, '#ffd166', 'center', 900);
  text(ctx, 'Clear a scene to unlock the next. ★★★ needs zero mistakes and zero hints.', 640, 128, 19, '#cfc8ee', 'center', 600);
  LEVELS.forEach((lv, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 92 + col * 284, y = 176 + row * 216, w = 256, h = 188;
    const locked = i >= save.unlocked;
    rr(ctx, x, y, w, h, 18);
    ctx.fillStyle = locked ? '#221c40' : '#2c2750'; ctx.fill();
    ctx.strokeStyle = locked ? '#3a3550' : 'rgba(255,209,102,.6)'; ctx.lineWidth = 2; ctx.stroke();
    if (!locked) {
      ctx.save(); ctx.beginPath(); rr(ctx, x + 12, y + 12, w - 24, 92, 10); ctx.clip();
      ctx.translate(x + 12, y + 12); ctx.scale((w - 24) / SW, 92 / SH);
      lv.draw(ctx, 0); ctx.restore();
      G.buttons.push({ x, y, w, h, action: () => { startLevel(i, 'campaign'); sfx.click(); } });
    } else {
      text(ctx, '🔒', x + w / 2, y + 58, 40, '#8a86a8', 'center', 700);
    }
    text(ctx, (i + 1) + '. ' + lv.name, x + w / 2, y + 128, 18, locked ? '#8a86a8' : '#f5eedd', 'center', 800);
    let stars = '';
    for (let s = 0; s < 3; s++) stars += s < save.stars[i] ? '★' : '☆';
    text(ctx, locked ? lv.diffs.length + ' differences' : stars + '  ·  ' + lv.diffs.length + ' diffs' + (save.best[i] ? '  ·  best ' + save.best[i].toLocaleString() : ''), x + w / 2, y + 158, 16, '#ffd166', 'center', 700);
  });
  button(28, 676, 150, 48, '← Title', () => { G.screen = 'title'; sfx.click(); }, { size: 18 });
  button(1102, 676, 150, 48, '⚡ Blitz', () => { startBlitz(); sfx.click(); }, { size: 18 });
}

function drawIntro() {
  drawPlay(performance.now() / 1000);
  rect(ctx, 0, 0, W, H, 'rgba(12,9,28,.62)');
  const lv = level();
  text(ctx, G.mode === 'blitz' ? 'Blitz ' + (G.blitzPos + 1) + ' of ' + G.blitzQueue.length : lv.sub, 640, 300, 22, '#ffd166', 'center', 800);
  text(ctx, lv.name, 640, 352, 54, '#f5eedd', 'center', 900);
  text(ctx, 'Find ' + lv.diffs.length + ' differences in ' + fmtTime(G.timeTotal) + ' · 3 hearts · ' + G.hints + (G.hints === 1 ? ' hint' : ' hints'), 640, 404, 22, '#cfc8ee', 'center', 600);
  text(ctx, 'Click anywhere to start', 640, 462, 20, '#ffd166', 'center', 800);
}

function drawPause() {
  drawPlay(performance.now() / 1000);
  overlayCard(460, 420);
  text(ctx, 'Paused', 640, 246, 44, '#ffd166', 'center', 900);
  text(ctx, level().name + ' · ' + remaining() + ' differences left', 640, 296, 19, '#cfc8ee', 'center', 600);
  button(510, 336, 260, 56, '▶  Resume', () => { G.screen = 'play'; sfx.click(); }, { size: 21 });
  button(510, 406, 260, 56, '↻  Restart scene', () => { const s = G.blitzScore; startLevel(G.levelIdx, G.mode); if (G.mode === 'blitz') { G.blitzScore = s; G.score = s; } G.screen = 'play'; sfx.click(); }, { size: 21 });
  button(510, 476, 260, 56, save.muted ? '🔇  Sound off' : '🔊  Sound on', () => { save.muted = !save.muted; persist(); sfx.click(); }, { size: 21 });
  button(510, 546, 260, 56, '✕  Quit to title', () => { G.screen = 'title'; sfx.click(); }, { size: 21 });
}

function statsLines() {
  const acc = G.clicks ? Math.round((G.goodClicks / G.clicks) * 100) : 100;
  return [
    'Score  ' + G.score.toLocaleString() + (G.newBest ? '   ★ new best!' : ''),
    'Time  ' + fmtTime(G.elapsed) + '   ·   Accuracy  ' + acc + '%   ·   Mistakes  ' + G.mistakes + '   ·   Hints  ' + G.hintsUsed,
  ];
}

function drawWin() {
  drawPlay(performance.now() / 1000);
  overlayCard(640, 470);
  text(ctx, 'Scene Clear!', 640, 216, 50, '#ffd166', 'center', 900);
  for (let i = 0; i < 3; i++) {
    const pop = Math.max(0, Math.min(1, G.endT * 2.2 - i * 0.35));
    star(ctx, 560 + i * 80, 292, 34 * (0.4 + 0.6 * pop), i < G.starsEarned ? '#ffd166' : 'rgba(255,255,255,.18)');
  }
  const lines = statsLines();
  text(ctx, lines[0], 640, 356, 24, '#f5eedd', 'center', 800);
  text(ctx, lines[1], 640, 394, 19, '#cfc8ee', 'center', 600);
  const last = G.levelIdx >= LEVELS.length - 1;
  if (!last) button(400, 448, 220, 58, 'Next scene ▶', () => { startLevel(G.levelIdx + 1, 'campaign'); sfx.click(); }, { size: 21, bg: '#3a2f6e' });
  else text(ctx, '🏆 The whole gallery is true again. Master of Mirrors!', 640, 478, 21, '#ffd166', 'center', 800);
  button(last ? 400 : 660, 448, 220, 58, 'Gallery map', () => { G.screen = 'map'; sfx.click(); }, { size: 21 });
  if (last) button(660, 448, 220, 58, '⚡ Blitz', () => { startBlitz(); sfx.click(); }, { size: 21 });
}

function drawLose() {
  drawPlay(performance.now() / 1000);
  overlayCard(680, 500);
  text(ctx, G.hearts <= 0 ? 'Out of Hearts' : 'Time Up!', 640, 196, 48, '#ff8fab', 'center', 900);
  text(ctx, 'Still hiding (' + remaining() + '):', 640, 250, 20, '#ffd166', 'center', 800);
  const hiding = level().diffs.filter((d, i) => !G.found[i]).map((d) => '• ' + d.label);
  hiding.slice(0, 6).forEach((s, i) => text(ctx, s, 640, 288 + i * 30, 19, '#f5eedd', 'center', 600));
  if (hiding.length > 6) text(ctx, '…and ' + (hiding.length - 6) + ' more', 640, 288 + 6 * 30, 18, '#a49cc8', 'center', 600);
  button(400, 520, 220, 58, '↻  Try again', () => { startLevel(G.levelIdx, 'campaign'); G.screen = 'play'; sfx.click(); }, { size: 21, bg: '#3a2f6e' });
  button(660, 520, 220, 58, 'Gallery map', () => { G.screen = 'map'; sfx.click(); }, { size: 21 });
}

function drawBlitzEnd() {
  drawBackdrop();
  text(ctx, '⚡ Blitz Complete', 640, 190, 56, '#ffd166', 'center', 900);
  text(ctx, blitzRank(G.blitzScore), 640, 258, 34, '#f5eedd', 'center', 800);
  text(ctx, 'Final score  ' + G.blitzScore.toLocaleString() + (G.newBest ? '   ★ new best!' : '   ·   best ' + save.blitzBest.toLocaleString()), 640, 322, 26, '#cfc8ee', 'center', 700);
  button(400, 400, 220, 60, '⚡  Blitz again', () => { startBlitz(); sfx.click(); }, { size: 21, bg: '#3a2f6e' });
  button(660, 400, 220, 60, 'Title', () => { G.screen = 'title'; sfx.click(); }, { size: 21 });
}

function drawFx(dt) {
  for (const p of G.particles) { circ(ctx, p.x, p.y, p.r, p.c); }
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
    text(ctx, f.str, f.x, f.y, 24, f.color, 'center', 900);
    ctx.globalAlpha = 1;
  }
  for (const c of G.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    rect(ctx, -c.w / 2, -c.w / 4, c.w, c.w / 2, c.c); ctx.restore();
  }
}

// ---- update loop -----------------------------------------------------------
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  const now = ts / 1000;
  G.buttons = [];
  drawBackdrop();
  if (G.screen === 'title') drawTitle(now);
  else if (G.screen === 'map') drawMap();
  else if (G.screen === 'intro') { G.introT += dt; drawIntro(); if (G.introT > 2.4) G.screen = 'play'; }
  else if (G.screen === 'play') {
    G.elapsed += dt; G.timeLeft -= dt;
    if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.streak = 0; }
    const sec = Math.ceil(G.timeLeft);
    if (sec <= 10 && sec >= 1 && sec !== G.lastTickSec) { G.lastTickSec = sec; sfx.tick(); }
    if (G.timeLeft <= 0) { G.timeLeft = 0; finishLevel(false); }
    drawPlay(now);
  }
  else if (G.screen === 'pause') drawPause();
  else if (G.screen === 'win') { G.endT += dt; drawWin(); }
  else if (G.screen === 'lose') { G.endT += dt; drawLose(); }
  else if (G.screen === 'blitzEnd') drawBlitzEnd();

  // fx update
  if (G.toastT > 0) G.toastT -= dt;
  if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) G.hintIdx = -1; }
  if (G.shake > 0) G.shake -= dt;
  G.marks = G.marks.filter((m) => (m.t += dt) < 0.9);
  G.particles = G.particles.filter((p) => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; return p.t < p.life; });
  G.floaters = G.floaters.filter((f) => { f.t += dt; f.y -= 46 * dt; return f.t < 1.1; });
  G.confetti = G.confetti.filter((c) => { c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; return c.y < H + 40; });
  drawFx(dt);
  canvas.style.cursor = G.screen === 'play' && panelAt(G.mouse.x, G.mouse.y) ? (G.magnifier ? 'none' : 'crosshair') : 'default';
  requestAnimationFrame(frame);
}

// ---- input -----------------------------------------------------------------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
canvas.addEventListener('mousemove', (e) => { G.mouse = canvasPos(e); });
canvas.addEventListener('click', (e) => {
  const p = canvasPos(e); G.mouse = p;
  for (const b of G.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  if (G.screen === 'intro') { G.screen = 'play'; return; }
  if (G.screen === 'play') clickScene(p.x, p.y);
});
canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) G.mouse = canvasPos(t); }, { passive: true });
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { save.muted = !save.muted; persist(); return; }
  if (G.screen === 'play') {
    if (k === 'h') useHint();
    else if (k === 'z') G.magnifier = !G.magnifier;
    else if (k === 'p' || k === 'escape') G.screen = 'pause';
    else if (k === 'r') { const s = G.blitzScore; startLevel(G.levelIdx, G.mode); if (G.mode === 'blitz') { G.blitzScore = s; G.score = s; } G.screen = 'play'; }
  } else if (G.screen === 'pause' && (k === 'p' || k === 'escape' || k === 'enter')) G.screen = 'play';
  else if (G.screen === 'intro' && (k === 'enter' || k === ' ')) G.screen = 'play';
  else if (G.screen === 'win' && k === 'enter' && G.levelIdx < LEVELS.length - 1) startLevel(G.levelIdx + 1, 'campaign');
  else if (G.screen === 'lose' && k === 'enter') { startLevel(G.levelIdx, 'campaign'); G.screen = 'play'; }
});

// ---- screenshot staging (?shot=title|play|hard|win) ------------------------
if (shot === 'play' || shot === 'hard' || shot === 'win') {
  const idx = shot === 'hard' ? 5 : shot === 'win' ? 7 : 1;
  startLevel(idx, 'campaign');
  G.screen = 'play';
  const n = shot === 'win' ? level().diffs.length : 3;
  for (let i = 0; i < n; i++) G.found[i] = true;
  G.score = n * 1150; G.streak = 3; G.comboT = 6; G.elapsed = 42;
  G.timeLeft = G.timeTotal - 42;
  if (shot === 'hard') { G.magnifier = true; G.mouse = { x: PANEL_R.x + 330, y: PANEL_R.y + 300 }; useHintSilent(); }
  if (shot === 'win') { G.starsEarned = 3; G.screen = 'win'; G.endT = 1.2; }
  function useHintSilent() { G.hintIdx = level().diffs.findIndex((d, i) => !G.found[i]); G.hintT = 99; }
}
requestAnimationFrame(frame);
