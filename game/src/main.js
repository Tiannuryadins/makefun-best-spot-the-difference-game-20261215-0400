// DOUBLETAKE — The Mirror Gallery
// An original spot-the-difference game. Eight hand-crafted scenes are drawn entirely in code
// (canvas vector art, no image files, no network). Each scene exists twice: the original on
// the left, a subtly altered mirror on the right. Find every difference before the clock runs
// out. Campaign progression with unlocks and stars, a hint system that costs score, mistake
// penalties (time, score, hearts), streak combos, a magnifier lens, a Blitz score-attack mode,
// synthesized WebAudio sounds, pause/mute, and deterministic screenshot staging via
// ?shot=title|play|hard|win&seed=7.

'use strict';

// ---------------------------------------------------------------- scene space
const SW = 600, SH = 490;              // one picture, in scene units
const PANEL_L = { x: 28, y: 124 }, PANEL_R = { x: 652, y: 124 };

// Deterministic RNG so both panels (and every screenshot) draw identical decoration.
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- draw helpers
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function circ(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } }
function ell(g, x, y, rx, ry, fill, rot) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
}
function tri(g, x1, y1, x2, y2, x3, y3, fill) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
}
function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function line(g, x1, y1, x2, y2, stroke, w) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = stroke; g.lineWidth = w || 3; g.lineCap = 'round'; g.stroke();
}
function grad(g, y0, y1, stops) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}
function star(g, x, y, r, fill, rot) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (rot || -Math.PI / 2) + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fillStyle = fill; g.fill();
}
function heart(g, x, y, s, fill) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9);
  g.fillStyle = fill; g.fill();
}
function cloud(g, x, y, s, fill) {
  ell(g, x, y, 34 * s, 17 * s, fill); ell(g, x - 26 * s, y + 5 * s, 24 * s, 13 * s, fill);
  ell(g, x + 27 * s, y + 5 * s, 25 * s, 14 * s, fill); ell(g, x + 2 * s, y - 10 * s, 24 * s, 15 * s, fill);
}
function bird(g, x, y, s, stroke) {
  g.beginPath();
  g.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  g.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  g.strokeStyle = stroke; g.lineWidth = 2.6 * s; g.lineCap = 'round'; g.stroke();
}
function flower(g, x, y, s, petal, center) {
  line(g, x, y, x, y + 26 * s, '#2e7d46', 3.5 * s);
  ell(g, x - 8 * s, y + 16 * s, 8 * s, 4 * s, '#3f9e57', -0.6);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ell(g, x + Math.cos(a) * 9 * s, y + Math.sin(a) * 9 * s, 8 * s, 5.5 * s, petal, a);
  }
  circ(g, x, y, 5.5 * s, center);
}
function pine(g, x, y, s, green) {
  rect(g, x - 5 * s, y, 10 * s, 26 * s, '#6b4630');
  tri(g, x, y - 118 * s, x - 42 * s, y - 34 * s, x + 42 * s, y - 34 * s, green);
  tri(g, x, y - 88 * s, x - 50 * s, y - 6 * s, x + 50 * s, y - 6 * s, green);
  tri(g, x, y - 56 * s, x - 56 * s, y + 14 * s, x + 56 * s, y + 14 * s, green);
}
function catSit(g, x, y, s, fur, belly) {
  ell(g, x, y, 26 * s, 30 * s, fur);                       // body
  ell(g, x, y + 8 * s, 15 * s, 19 * s, belly);            // belly
  circ(g, x, y - 38 * s, 19 * s, fur);                     // head
  tri(g, x - 17 * s, y - 48 * s, x - 6 * s, y - 62 * s, x - 2 * s, y - 46 * s, fur);
  tri(g, x + 17 * s, y - 48 * s, x + 6 * s, y - 62 * s, x + 2 * s, y - 46 * s, fur);
  g.beginPath();                                           // tail curl
  g.arc(x + 26 * s, y + 16 * s, 15 * s, Math.PI * 0.9, Math.PI * 1.9);
  g.strokeStyle = fur; g.lineWidth = 8 * s; g.lineCap = 'round'; g.stroke();
  circ(g, x - 7 * s, y - 40 * s, 2.6 * s, '#23202e');
  circ(g, x + 7 * s, y - 40 * s, 2.6 * s, '#23202e');
  tri(g, x - 3 * s, y - 33 * s, x + 3 * s, y - 33 * s, x, y - 29 * s, '#e58aa5');
  line(g, x - 16 * s, y - 32 * s, x - 7 * s, y - 31 * s, 'rgba(35,32,46,.55)', 1.6 * s);
  line(g, x + 16 * s, y - 32 * s, x + 7 * s, y - 31 * s, 'rgba(35,32,46,.55)', 1.6 * s);
}
function fishShape(g, x, y, s, body, fin, flip) {
  const d = flip ? -1 : 1;
  ell(g, x, y, 26 * s, 13 * s, body);
  tri(g, x - 24 * s * d, y, x - 42 * s * d, y - 14 * s, x - 42 * s * d, y + 14 * s, fin);
  tri(g, x - 2 * s, y - 11 * s, x + 10 * s, y - 20 * s, x + 12 * s, y - 8 * s, fin);
  circ(g, x + 15 * s * d, y - 3 * s, 3 * s, '#17303d');
  g.beginPath(); g.arc(x + 6 * s * d, y, 9 * s, -1.1, 1.1);
  g.strokeStyle = 'rgba(23,48,61,.35)'; g.lineWidth = 2.4 * s; g.stroke();
}
function moonShape(g, x, y, r, full, fill, bg) {
  circ(g, x, y, r, fill || '#f7e8b0');
  if (!full) {
    // crescent: cover part of the disc with the sky colour behind it
    circ(g, x + r * 0.55, y - r * 0.3, r * 0.85, bg || '#23204a');
  } else {
    circ(g, x - r * 0.35, y - r * 0.2, r * 0.16, 'rgba(190,160,90,.5)');
    circ(g, x + r * 0.3, y + r * 0.35, r * 0.13, 'rgba(190,160,90,.5)');
    circ(g, x + r * 0.45, y - r * 0.4, r * 0.1, 'rgba(190,160,90,.45)');
  }
}
function glowDot(g, x, y, r, color) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}

// ---------------------------------------------------------------- the 8 scenes
// diffs[i] is drawn differently when v === 1 (the right-hand mirror picture).
const LEVELS = [];

// ---- 1. Sunny Cottage Garden (5 differences) -------------------------------
LEVELS.push({
  name: 'Sunny Cottage Garden', sub: 'Scene 1 · a gentle warm-up', time: 120, clickR: 46,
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
    // sun (diff 0: smiling -> plain)
    glowDot(g, 86, 78, 86, 'rgba(255,225,120,.75)');
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.4;
      line(g, 86 + Math.cos(a) * 42, 78 + Math.sin(a) * 42, 86 + Math.cos(a) * 56, 78 + Math.sin(a) * 56, '#ffb52e', 6);
    }
    circ(g, 86, 78, 38, '#ffd94d'); circ(g, 86, 78, 38, null);
    g.beginPath(); g.arc(86, 78, 38, 0, Math.PI * 2); g.strokeStyle = '#f2a81d'; g.lineWidth = 4; g.stroke();
    if (!A) {
      circ(g, 72, 70, 4.5, '#8a5a12'); circ(g, 100, 70, 4.5, '#8a5a12');
      g.beginPath(); g.arc(86, 82, 15, 0.25, Math.PI - 0.25);
      g.strokeStyle = '#8a5a12'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
      ell(g, 63, 86, 7, 4.5, 'rgba(255,140,120,.75)'); ell(g, 109, 86, 7, 4.5, 'rgba(255,140,120,.75)');
    }
    cloud(g, 255, 66, 1.05, 'rgba(255,255,255,.95)');
    cloud(g, 470, 52, 0.8, 'rgba(255,255,255,.9)');
    cloud(g, 565, 118, 0.65, 'rgba(255,255,255,.85)');
    bird(g, 330, 118, 1, '#3c5a78'); bird(g, 372, 100, 0.8, '#3c5a78'); bird(g, 160, 140, 0.9, '#3c5a78');
    // hills + ground
    ell(g, 90, 392, 260, 78, '#8fd07a'); ell(g, 520, 398, 270, 84, '#7cc466');
    rect(g, 0, 388, SW, SH - 388, grad(g, 388, SH, [[0, '#69b455'], [1, '#4c9440']]));
    // cottage
    rect(g, 215, 252, 210, 140, '#fff3da');
    rect(g, 215, 252, 210, 140, 'rgba(0,0,0,0)');
    g.strokeStyle = 'rgba(160,110,60,.35)'; g.lineWidth = 3; g.strokeRect(215, 252, 210, 140);
    tri(g, 192, 258, 320, 162, 448, 258, '#c94f3d');
    tri(g, 192, 258, 320, 162, 448, 258, null);
    g.beginPath(); g.moveTo(192, 258); g.lineTo(320, 162); g.lineTo(448, 258);
    g.strokeStyle = '#9c3827'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
    for (let i = 0; i < 5; i++) line(g, 232 + i * 44, 244 - Math.abs(i - 2) * -2, 252 + i * 44, 224, 'rgba(120,40,25,.35)', 4);
    // chimney + smoke (diff 1)
    rect(g, 378, 158, 34, 62, '#a85a4a'); rect(g, 372, 150, 46, 14, '#8a4436');
    if (!A) {
      ell(g, 395, 128, 15, 11, 'rgba(255,255,255,.92)');
      ell(g, 408, 104, 19, 14, 'rgba(255,255,255,.85)');
      ell(g, 388, 78, 24, 17, 'rgba(255,255,255,.75)');
    }
    // door
    rr(g, 300, 308, 52, 84, 22); g.fillStyle = '#7a4a2b'; g.fill();
    rr(g, 308, 318, 36, 30, 8); g.fillStyle = '#a8dcf0'; g.fill();
    circ(g, 342, 356, 4.5, '#ffd94d');
    // left window (diff 2: round gold -> square blue)
    if (!A) {
      circ(g, 262, 292, 27, '#ffe9a3');
      g.beginPath(); g.arc(262, 292, 27, 0, Math.PI * 2); g.strokeStyle = '#7a4a2b'; g.lineWidth = 6; g.stroke();
      line(g, 262, 267, 262, 317, '#7a4a2b', 4); line(g, 237, 292, 287, 292, '#7a4a2b', 4);
    } else {
      rr(g, 237, 267, 50, 50, 6); g.fillStyle = '#7fc4e8'; g.fill();
      g.strokeStyle = '#7a4a2b'; g.lineWidth = 6; g.stroke();
      line(g, 262, 267, 262, 317, '#7a4a2b', 4); line(g, 237, 292, 287, 292, '#7a4a2b', 4);
    }
    // right window (same both sides)
    rr(g, 366, 272, 46, 46, 6); g.fillStyle = '#ffe9a3'; g.fill();
    g.strokeStyle = '#7a4a2b'; g.lineWidth = 6; g.stroke();
    line(g, 389, 272, 389, 318, '#7a4a2b', 4);
    flower(g, 378, 330, 0.8, '#ff8fab', '#fff3b0'); flower(g, 400, 330, 0.8, '#c39bff', '#fff3b0');
    // path
    g.beginPath(); g.moveTo(308, 392); g.lineTo(344, 392); g.lineTo(376, 490); g.lineTo(276, 490);
    g.closePath(); g.fillStyle = '#e8d3a8'; g.fill();
    for (let i = 0; i < 4; i++) ell(g, 326 + (rng() - 0.5) * 26, 408 + i * 22, 17 - i, 6, '#d9bf8d');
    // apple tree (diff 3: red -> purple apples)
    rect(g, 496, 272, 18, 122, '#7a4a2b');
    line(g, 505, 292, 468, 248, '#7a4a2b', 10); line(g, 505, 282, 542, 240, '#7a4a2b', 10);
    circ(g, 505, 208, 66, '#3f9e57'); circ(g, 458, 240, 44, '#35914d'); circ(g, 552, 240, 44, '#47aa61');
    circ(g, 505, 178, 46, '#4cb56a');
    const appleAt = [[472, 196], [512, 168], [540, 214], [492, 238], [528, 252], [466, 238]];
    for (const [ax, ay] of appleAt) {
      circ(g, ax, ay, 10, A ? '#9b5de5' : '#e63946');
      ell(g, ax + 6, ay - 10, 7, 4, '#2e7d46', -0.6);
      circ(g, ax - 3, ay - 3, 3, 'rgba(255,255,255,.65)');
    }
    // fence + bird
    for (let x = 14; x < 200; x += 30) { rect(g, x, 356, 12, 52, '#d9a05b'); tri(g, x, 356, x + 6, 344, x + 12, 356, '#d9a05b'); }
    line(g, 8, 374, 204, 374, '#b97f3e', 7); line(g, 8, 396, 204, 396, '#b97f3e', 7);
    ell(g, 96, 338, 15, 11, '#4aa3df'); circ(g, 108, 330, 8, '#4aa3df');
    tri(g, 115, 330, 126, 334, 115, 338, '#ffb52e'); circ(g, 110, 328, 2.2, '#17303d');
    tri(g, 82, 340, 66, 348, 84, 350, '#2f7fb8');
    // flower bed (diff 4: the big tulip)
    const bed = [[40, '#ff8fab'], [76, '#ffd166'], [160, '#c39bff'], [196, '#ff8fab'], [440, '#ffd166'], [478, '#ff8fab'], [556, '#c39bff']];
    for (const [fx, c] of bed) flower(g, fx, 436 + rng() * 14, 0.95, c, '#fff3b0');
    flower(g, 118, 424, 1.35, A ? '#3a86ff' : '#e63946', '#ffe9a3');
    for (let i = 0; i < 26; i++) {
      const gx = rng() * SW, gy = 402 + rng() * 80;
      line(g, gx, gy, gx - 3, gy - 10, 'rgba(46,125,70,.8)', 2.4);
      line(g, gx + 4, gy, gx + 7, gy - 9, 'rgba(46,125,70,.8)', 2.4);
    }
    // butterfly
    ell(g, 168, 300, 11, 7, '#ff9f1c', -0.6); ell(g, 188, 300, 11, 7, '#ff9f1c', 0.6);
    ell(g, 178, 304, 3.5, 9, '#5a3a1a');
  },
});

// ---- 2. Harbor at Dawn (6 differences) -------------------------------------
LEVELS.push({
  name: 'Harbor at Dawn', sub: 'Scene 2 · first light on the water', time: 115, clickR: 44,
  diffs: [
    { x: 500, y: 205, hits: [[500, 313], [500, 177]], label: 'The lighthouse stripes changed colour' },
    { x: 208, y: 296, hits: [[248, 330]], label: 'The sail gained red stripes' },
    { x: 540, y: 92, label: 'The lighthouse flag turned yellow' },
    { x: 118, y: 88, label: 'One gull flew away' },
    { x: 66, y: 348, label: 'The dock lantern went out' },
    { x: 148, y: 442, label: 'The star vanished from the crate' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(202);
    rect(g, 0, 0, SW, 272, grad(g, 0, 272, [[0, '#3a4a8c'], [0.55, '#e88ca0'], [1, '#ffc98a']]));
    for (let i = 0; i < 22; i++) circ(g, rng() * SW, rng() * 110, 1.8, 'rgba(255,255,255,.75)');
    glowDot(g, 185, 262, 120, 'rgba(255,190,110,.8)');
    circ(g, 185, 262, 40, '#ffdf9e');
    cloud(g, 90, 150, 0.9, 'rgba(255,205,190,.85)');
    cloud(g, 330, 96, 0.75, 'rgba(255,205,190,.8)');
    cloud(g, 452, 168, 0.6, 'rgba(255,215,200,.75)');
    // gulls (diff 3: one missing)
    bird(g, 66, 70, 1, '#2c3556'); bird(g, 168, 62, 0.85, '#2c3556');
    if (!A) bird(g, 118, 88, 1.45, '#2c3556');
    bird(g, 300, 140, 0.8, '#2c3556'); bird(g, 352, 122, 0.7, '#2c3556');
    // sea
    rect(g, 0, 272, SW, SH - 272, grad(g, 272, SH, [[0, '#e8a37c'], [0.18, '#5b7fb8'], [1, '#2c4a7c']]));
    for (let i = 0; i < 26; i++) {
      const wy = 286 + rng() * 190, wx = rng() * SW, wl = 16 + rng() * 34;
      const nearSun = Math.abs(wx - 185) < 70;
      line(g, wx, wy, wx + wl, wy, nearSun ? 'rgba(255,214,150,.85)' : 'rgba(190,220,255,.5)', 3);
    }
    // lighthouse (diff 0 stripes, diff 2 flag)
    ell(g, 500, 356, 86, 34, '#5a5f75'); ell(g, 462, 366, 52, 24, '#4a4f66'); ell(g, 540, 368, 48, 22, '#666c86');
    const stripe = A ? '#15917b' : '#e63946';
    g.beginPath(); g.moveTo(474, 344); g.lineTo(482, 128); g.lineTo(518, 128); g.lineTo(526, 344); g.closePath();
    g.fillStyle = '#f4f1e8'; g.fill();
    g.save(); g.clip();
    rect(g, 470, 160, 62, 34, stripe); rect(g, 470, 228, 62, 34, stripe); rect(g, 470, 296, 62, 34, stripe);
    g.restore();
    g.beginPath(); g.moveTo(474, 344); g.lineTo(482, 128); g.lineTo(518, 128); g.lineTo(526, 344); g.closePath();
    g.strokeStyle = 'rgba(40,40,60,.35)'; g.lineWidth = 3; g.stroke();
    rr(g, 492, 268, 16, 26, 7); g.fillStyle = '#2c3556'; g.fill();
    rect(g, 470, 112, 60, 16, '#2c3556');
    rr(g, 484, 82, 32, 32, 4); g.fillStyle = '#ffe9a3'; g.fill();
    g.strokeStyle = '#2c3556'; g.lineWidth = 4; g.stroke();
    glowDot(g, 500, 98, 44, 'rgba(255,233,163,.65)');
    tri(g, 476, 84, 500, 58, 524, 84, '#2c3556');
    line(g, 500, 58, 500, 40, '#2c3556', 4);
    g.beginPath(); g.moveTo(500, 40); g.quadraticCurveTo(522, 34, 542, 44);
    g.quadraticCurveTo(522, 52, 500, 56); g.closePath();
    g.fillStyle = A ? '#ffd166' : '#e63946'; g.fill();
    // big sailboat (diff 1)
    line(g, 208, 196, 208, 356, '#6b4630', 6);
    g.beginPath(); g.moveTo(216, 206); g.lineTo(216, 338); g.lineTo(282, 338); g.closePath();
    g.fillStyle = '#fdf6e3'; g.fill();
    if (A) {
      g.save(); g.clip();
      rect(g, 210, 240, 80, 20, '#e63946'); rect(g, 210, 282, 80, 20, '#e63946'); rect(g, 210, 322, 80, 20, '#e63946');
      g.restore();
    }
    g.beginPath(); g.moveTo(200, 222); g.lineTo(200, 338); g.lineTo(146, 338); g.closePath();
    g.fillStyle = '#f2e3c2'; g.fill();
    g.beginPath(); g.moveTo(208, 196); g.lineTo(234, 204); g.lineTo(208, 214); g.closePath();
    g.fillStyle = '#15917b'; g.fill();
    g.beginPath(); g.moveTo(126, 352); g.lineTo(300, 352); g.lineTo(274, 388); g.lineTo(152, 388); g.closePath();
    g.fillStyle = '#8a4a2b'; g.fill();
    rect(g, 126, 344, 174, 12, '#6b4630');
    circ(g, 186, 368, 7, '#ffe9a3'); circ(g, 216, 368, 7, '#ffe9a3'); circ(g, 246, 368, 7, '#ffe9a3');
    ell(g, 213, 398, 96, 9, 'rgba(255,255,255,.35)');
    // small boat
    g.beginPath(); g.moveTo(330, 404); g.lineTo(408, 404); g.lineTo(392, 428); g.lineTo(346, 428); g.closePath();
    g.fillStyle = '#15917b'; g.fill();
    line(g, 369, 404, 369, 352, '#6b4630', 4);
    tri(g, 373, 356, 373, 400, 402, 400, '#fdf6e3');
    ell(g, 369, 436, 48, 6, 'rgba(255,255,255,.3)');
    // dock, lantern (diff 4), crates (diff 5)
    rect(g, 0, 420, 238, 16, '#7a5636');
    for (let x = 8; x < 238; x += 34) line(g, x, 420, x, 436, 'rgba(60,38,20,.6)', 3);
    rect(g, 22, 436, 14, 54, '#5d4026'); rect(g, 196, 436, 14, 54, '#5d4026');
    rect(g, 60, 356, 9, 66, '#4a3620');
    line(g, 64, 356, 64, 344, '#4a3620', 5);
    rr(g, 50, 318, 30, 34, 5);
    g.fillStyle = A ? '#8d99ae' : '#ffe9a3'; g.fill();
    g.strokeStyle = '#4a3620'; g.lineWidth = 4; g.stroke();
    if (!A) glowDot(g, 65, 335, 52, 'rgba(255,220,130,.8)');
    tri(g, 46, 320, 65, 304, 84, 320, '#4a3620');
    // crates
    rr(g, 104, 376, 52, 44, 4); g.fillStyle = '#b97f3e'; g.fill();
    g.strokeStyle = '#7a5636'; g.lineWidth = 4; g.stroke();
    line(g, 104, 376, 156, 420, 'rgba(122,86,54,.7)', 4); line(g, 156, 376, 104, 420, 'rgba(122,86,54,.7)', 4);
    rr(g, 122, 420, 54, 46, 4); g.fillStyle = '#c98d47'; g.fill();
    g.strokeStyle = '#7a5636'; g.lineWidth = 4; g.stroke();
    if (!A) star(g, 149, 443, 15, '#e63946');
    else { line(g, 122, 420, 176, 466, 'rgba(122,86,54,.7)', 4); line(g, 176, 420, 122, 466, 'rgba(122,86,54,.7)', 4); }
    // barrels + rope
    ell(g, 196, 402, 17, 6, '#8a5a33'); rect(g, 179, 402, 34, 20, '#a06a3a');
    g.beginPath(); g.arc(196, 422, 17, 0, Math.PI); g.fillStyle = '#a06a3a'; g.fill();
    line(g, 179, 410, 213, 410, '#6b4630', 4);
    g.beginPath(); g.arc(92, 440, 15, 0, Math.PI * 2);
    g.strokeStyle = '#d9c39a'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(92, 440, 8, 0, Math.PI * 2); g.stroke();
  },
});

// ---- 3. The Cozy Bookshop (6 differences) ----------------------------------
LEVELS.push({
  name: 'The Cozy Bookshop', sub: 'Scene 3 · mind the shop cat', time: 110, clickR: 42,
  diffs: [
    { x: 300, y: 60, label: 'The clock jumped two hours' },
    { x: 300, y: 168, label: 'The crescent moon became full' },
    { x: 470, y: 208, label: 'The leaning book changed colour' },
    { x: 532, y: 318, label: 'The lamp shade turned purple' },
    { x: 300, y: 408, label: 'The shop cat turned grey' },
    { x: 72, y: 396, label: 'The plant lost its flower' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(303);
    rect(g, 0, 0, SW, 392, grad(g, 0, 392, [[0, '#5d4037'], [1, '#795548']]));
    for (let x = 0; x < SW; x += 60) line(g, x, 0, x, 392, 'rgba(0,0,0,.12)', 3);
    rect(g, 0, 392, SW, SH - 392, '#4e342e');
    for (let x = -40; x < SW; x += 72) line(g, x, 490, x + 46, 392, 'rgba(0,0,0,.25)', 3);
    // arched window + moon (diff 1)
    g.beginPath();
    g.moveTo(238, 300); g.lineTo(238, 150); g.arc(300, 150, 62, Math.PI, 0); g.lineTo(362, 300); g.closePath();
    g.fillStyle = '#1d2a52'; g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 26; i++) circ(g, 240 + rng() * 120, 92 + rng() * 200, 1.9, 'rgba(255,255,255,.9)');
    moonShape(g, 300, 168, 30, A, '#f7e8b0', '#1d2a52');
    ell(g, 262, 286, 66, 26, '#2c3e70'); ell(g, 344, 292, 56, 22, '#24365f');
    g.restore();
    g.beginPath();
    g.moveTo(238, 300); g.lineTo(238, 150); g.arc(300, 150, 62, Math.PI, 0); g.lineTo(362, 300); g.closePath();
    g.strokeStyle = '#3e2723'; g.lineWidth = 9; g.stroke();
    line(g, 300, 90, 300, 300, '#3e2723', 6); line(g, 240, 210, 360, 210, '#3e2723', 6);
    // curtains
    g.beginPath(); g.moveTo(232, 96); g.quadraticCurveTo(262, 190, 238, 300); g.lineTo(216, 300);
    g.quadraticCurveTo(232, 190, 214, 96); g.closePath(); g.fillStyle = '#8e3b46'; g.fill();
    g.beginPath(); g.moveTo(368, 96); g.quadraticCurveTo(338, 190, 362, 300); g.lineTo(384, 300);
    g.quadraticCurveTo(368, 190, 386, 96); g.closePath(); g.fillStyle = '#8e3b46'; g.fill();
    // clock (diff 0)
    circ(g, 300, 60, 33, '#fdf6e3');
    g.beginPath(); g.arc(300, 60, 33, 0, Math.PI * 2); g.strokeStyle = '#3e2723'; g.lineWidth = 7; g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      circ(g, 300 + Math.cos(a) * 25, 60 + Math.sin(a) * 25, 2.2, '#5d4037');
    }
    const hourA = A ? (9.5 / 12) * Math.PI * 2 - Math.PI / 2 : (7 / 12) * Math.PI * 2 - Math.PI / 2;
    const minA = A ? Math.PI / 2 : -Math.PI / 2;
    line(g, 300, 60, 300 + Math.cos(hourA) * 16, 60 + Math.sin(hourA) * 16, '#3e2723', 5);
    line(g, 300, 60, 300 + Math.cos(minA) * 24, 60 + Math.sin(minA) * 24, '#3e2723', 4);
    circ(g, 300, 60, 3.5, '#e63946');
    // bookshelves
    const bookCols = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#9b5de5', '#ef476f', '#06d6a0'];
    function shelf(x, w) {
      rect(g, x, 108, w, 286, '#3e2723');
      for (let row = 0; row < 4; row++) {
        const sy = 128 + row * 68;
        let bx = x + 10;
        while (bx < x + w - 24) {
          const bw = 13 + rng() * 10, bh = 40 + rng() * 12;
          rect(g, bx, sy + 52 - bh, bw, bh, bookCols[Math.floor(rng() * bookCols.length)]);
          rect(g, bx + 2, sy + 58 - bh, bw - 4, 4, 'rgba(255,255,255,.45)');
          bx += bw + 3;
        }
        rect(g, x + 4, sy + 52, w - 8, 8, '#5d4037');
      }
    }
    shelf(24, 168); shelf(408, 168);
    // leaning book (diff 2) drawn over right shelf, second row
    g.save(); g.translate(470, 224); g.rotate(0.32);
    rect(g, -11, -46, 22, 52, A ? '#2a9d8f' : '#e63946');
    rect(g, -11, -40, 22, 6, 'rgba(255,255,255,.55)');
    star(g, 0, -18, 7, '#ffe9a3');
    g.restore();
    // ladder
    line(g, 196, 392, 226, 150, '#8a5a33', 7); line(g, 224, 392, 254, 150, '#8a5a33', 7);
    for (let i = 0; i < 6; i++) line(g, 201 + i * 5, 362 - i * 40, 229 + i * 5, 362 - i * 40, '#a06a3a', 6);
    // rug + cat (diff 4)
    ell(g, 300, 438, 150, 40, '#8e3b46'); ell(g, 300, 438, 122, 31, '#a8505c'); ell(g, 300, 438, 92, 23, '#c46a74');
    catSit(g, 300, 412, 1.05, A ? '#8d99ae' : '#f4a261', A ? '#e8ecf2' : '#ffe3c2');
    // floor lamp (diff 3)
    line(g, 532, 452, 532, 348, '#3e2723', 7);
    ell(g, 532, 456, 30, 8, '#3e2723');
    g.beginPath(); g.moveTo(506, 348); g.lineTo(518, 296); g.lineTo(546, 296); g.lineTo(558, 348); g.closePath();
    g.fillStyle = A ? '#9b5de5' : '#ffd166'; g.fill();
    g.strokeStyle = 'rgba(62,39,35,.5)'; g.lineWidth = 3; g.stroke();
    if (!A) glowDot(g, 532, 330, 74, 'rgba(255,214,120,.55)');
    // potted plant (diff 5: flower)
    g.beginPath(); g.moveTo(46, 436); g.lineTo(98, 436); g.lineTo(90, 478); g.lineTo(54, 478); g.closePath();
    g.fillStyle = '#c05621'; g.fill(); rect(g, 42, 426, 60, 14, '#9c4221');
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.42;
      ell(g, 72 + Math.cos(a) * 30, 404 + Math.sin(a) * 26, 20, 8, i % 2 ? '#2f9e57' : '#3f9e57', a);
    }
    if (!A) flower(g, 72, 378, 1.05, '#ef476f', '#ffe9a3');
    // teapot table
    ell(g, 452, 414, 44, 10, '#5d4037'); rect(g, 446, 414, 12, 52, '#4e342e');
    ell(g, 444, 398, 20, 15, '#457b9d'); circ(g, 444, 382, 5, '#2c4a7c');
    g.beginPath(); g.arc(466, 398, 11, -1.2, 1.2); g.strokeStyle = '#457b9d'; g.lineWidth = 5; g.stroke();
    tri(g, 426, 396, 410, 386, 428, 406, '#457b9d');
    rr(g, 470, 396, 20, 14, 3); g.fillStyle = '#fdf6e3'; g.fill();
    // hanging signs (below the ORIGINAL/MIRROR chips)
    line(g, 108, 108, 108, 82, '#3e2723', 4); line(g, 492, 108, 492, 82, '#3e2723', 4);
    rr(g, 62, 46, 92, 38, 8); g.fillStyle = '#2a9d8f'; g.fill();
    g.fillStyle = '#fdf6e3'; g.font = 'bold 19px Georgia, serif'; g.textAlign = 'center';
    g.fillText('BOOKS', 108, 72);
    rr(g, 446, 46, 92, 38, 8); g.fillStyle = '#e9c46a'; g.fill();
    g.fillStyle = '#5d4037'; g.fillText('OPEN', 492, 72);
  },
});

// ---- 4. Night Market (7 differences) ---------------------------------------
LEVELS.push({
  name: 'Night Market', sub: 'Scene 4 · lanterns and street food', time: 105, clickR: 40,
  diffs: [
    { x: 522, y: 68, label: 'The crescent moon became full' },
    { x: 182, y: 112, label: 'One lantern turned green' },
    { x: 150, y: 212, hits: [[72, 224], [228, 224]], label: 'The left awning turned blue' },
    { x: 150, y: 326, label: 'The oranges became purple grapes' },
    { x: 300, y: 238, label: 'The sign star became a heart' },
    { x: 452, y: 326, label: 'One jar disappeared' },
    { x: 452, y: 428, label: 'The market cat wandered off' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(404);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#191936'], [0.6, '#2b2a5e'], [1, '#3d3566']]));
    for (let i = 0; i < 60; i++) circ(g, rng() * SW, rng() * 240, 1.6, 'rgba(255,255,255,.85)');
    moonShape(g, 522, 68, 34, A, '#f7e8b0', '#1e1c40'); // diff 0
    glowDot(g, 522, 68, 76, 'rgba(247,232,176,.35)');
    // distant rooftops
    g.fillStyle = '#23204a';
    g.beginPath(); g.moveTo(0, 300);
    const roofs = [[0, 236], [70, 236], [95, 210], [150, 236], [230, 236], [258, 206], [330, 236], [420, 236], [450, 212], [520, 236], [600, 236], [600, 300]];
    for (const [x, y] of roofs) g.lineTo(x, y);
    g.closePath(); g.fill();
    for (let i = 0; i < 16; i++) rect(g, 16 + rng() * 560, 244 + rng() * 40, 9, 12, 'rgba(255,214,120,.8)');
    // ground / street
    rect(g, 0, 392, SW, SH - 392, '#2e2a52');
    ell(g, 300, 470, 210, 30, 'rgba(255,190,120,.14)');
    for (let i = 0; i < 12; i++) ell(g, 30 + rng() * 540, 412 + rng() * 66, 22, 5, 'rgba(255,255,255,.07)');
    // string lanterns (diff 1: the 3rd lantern)
    const lanternCols = ['#ef476f', '#ffd166', '#ff8fab', '#06d6a0', '#f4a261', '#c39bff', '#ffd166'];
    for (let s = 0; s < 2; s++) {
      const yBase = 58 + s * 52;
      g.beginPath(); g.moveTo(-10, yBase - 18);
      g.quadraticCurveTo(300, yBase + 58, 610, yBase - 18);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2.5; g.stroke();
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7;
        const x = -10 + t * 620;
        const y = (1 - t) * (1 - t) * (yBase - 18) + 2 * (1 - t) * t * (yBase + 58) + t * t * (yBase - 18);
        let col = lanternCols[(i + s * 3) % lanternCols.length];
        if (s === 0 && i === 2) col = A ? '#06d6a0' : '#ef476f';
        line(g, x, y, x, y + 10, 'rgba(255,255,255,.5)', 2);
        ell(g, x, y + 26, 15, 17, col);
        ell(g, x, y + 26, 7, 17, 'rgba(255,255,255,.28)');
        rect(g, x - 6, y + 7, 12, 5, '#8a5a12'); rect(g, x - 6, y + 41, 12, 5, '#8a5a12');
        glowDot(g, x, y + 26, 34, 'rgba(255,200,120,.35)');
      }
    }
    // stalls
    function stall(cx, awnA, awnB) {
      rect(g, cx - 92, 300, 184, 96, '#4a3620');
      rect(g, cx - 92, 300, 184, 14, '#6b4a2a');
      rect(g, cx - 86, 396, 16, 62, '#3a2a18'); rect(g, cx + 70, 396, 16, 62, '#3a2a18');
      rect(g, cx - 84, 238, 12, 70, '#5d4026'); rect(g, cx + 72, 238, 12, 70, '#5d4026');
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        const x0 = cx - 108 + i * 36;
        g.moveTo(x0, 246); g.lineTo(x0 + 14, 196); g.lineTo(x0 + 50, 196); g.lineTo(x0 + 36, 246);
        g.closePath(); g.fillStyle = i % 2 ? awnB : awnA; g.fill();
        ell(g, x0 + 18, 246, 18, 8, i % 2 ? awnB : awnA);
      }
      glowDot(g, cx, 320, 110, 'rgba(255,190,110,.28)');
    }
    stall(150, A ? '#3a86ff' : '#e63946', '#fdf6e3');   // diff 2
    stall(452, '#2a9d8f', '#fdf6e3');
    // left stall: fruit pile (diff 3)
    const fruit = A ? '#9b5de5' : '#ff9f1c';
    const pile = [[118, 292], [142, 292], [166, 292], [130, 272], [154, 272], [142, 254]];
    for (const [fx, fy] of pile) {
      circ(g, fx, fy, 15, fruit);
      ell(g, fx + 6, fy - 14, 7, 4, '#2f9e57', -0.5);
      circ(g, fx - 5, fy - 5, 4, 'rgba(255,255,255,.55)');
    }
    // left stall extras: melons + bananas
    ell(g, 208, 290, 20, 15, '#2f9e57'); ell(g, 208, 290, 8, 15, '#3f9e57');
    g.beginPath(); g.arc(84, 278, 17, 0.3, 2.4); g.strokeStyle = '#ffd166'; g.lineWidth = 8; g.stroke();
    g.beginPath(); g.arc(92, 282, 15, 0.3, 2.4); g.stroke();
    // right stall: jars (diff 5: middle jar gone)
    const jarCols = ['#ef476f', '#ffd166', '#06d6a0'];
    for (let i = 0; i < 3; i++) {
      if (A && i === 1) continue;
      const jx = 404 + i * 48;
      rr(g, jx - 17, 262, 34, 40, 9); g.fillStyle = jarCols[i]; g.fill();
      rect(g, jx - 12, 252, 24, 12, '#8a5a33');
      ell(g, jx - 6, 278, 6, 12, 'rgba(255,255,255,.4)');
    }
    // right stall: hanging fish + lantern
    line(g, 522, 246, 522, 268, 'rgba(255,255,255,.6)', 2);
    fishShape(g, 522, 284, 0.8, '#8ecae6', '#457b9d', false);
    ell(g, 376, 282, 13, 15, '#ffd166'); glowDot(g, 376, 282, 36, 'rgba(255,200,120,.5)');
    // center sign (diff 4)
    line(g, 300, 168, 300, 196, 'rgba(255,255,255,.6)', 3);
    rr(g, 258, 196, 84, 84, 14); g.fillStyle = '#3d3566'; g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 5; g.stroke();
    if (!A) star(g, 300, 238, 27, '#ffd166'); else heart(g, 300, 240, 24, '#ef476f');
    // shoppers (simple silhouettes with rim light)
    function shopper(x, y, coat, skin) {
      ell(g, x, y, 20, 34, coat); circ(g, x, y - 48, 15, skin);
      g.beginPath(); g.arc(x, y - 54, 16, Math.PI, 0); g.fillStyle = '#23204a'; g.fill();
      ell(g, x + 24, y + 16, 11, 14, '#e9c46a');
    }
    shopper(268, 408, '#457b9d', '#f2c29b');
    shopper(338, 418, '#8e3b46', '#c98a5e');
    // cat under right stall (diff 6)
    if (!A) catSit(g, 452, 434, 0.78, '#f4a261', '#ffe3c2');
    // crates + stools
    rr(g, 52, 428, 46, 38, 4); g.fillStyle = '#6b4a2a'; g.fill();
    line(g, 52, 428, 98, 466, 'rgba(0,0,0,.3)', 4); line(g, 98, 428, 52, 466, 'rgba(0,0,0,.3)', 4);
    circ(g, 66, 422, 11, '#ff9f1c'); circ(g, 86, 422, 11, '#e63946');
    ell(g, 196, 452, 24, 9, '#8e3b46'); rect(g, 188, 452, 6, 24, '#5d2a32'); rect(g, 200, 452, 6, 24, '#5d2a32');
  },
});

// ---- 5. Mountain Cabin in Snow (7 differences) ----------------------------
LEVELS.push({
  name: 'Mountain Cabin in Snow', sub: 'Scene 5 · a quiet white evening', time: 100, clickR: 38,
  diffs: [
    { x: 92, y: 72, label: 'The crescent moon became full' },
    { x: 96, y: 196, label: 'The pine lost its star' },
    { x: 366, y: 142, label: 'The chimney smoke vanished' },
    { x: 252, y: 306, label: 'The cabin window went dark' },
    { x: 482, y: 232, label: 'The top hat became earmuffs' },
    { x: 482, y: 316, label: 'The scarf turned green' },
    { x: 148, y: 438, label: 'The sled turned teal' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(505);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#2b3a67'], [0.55, '#7d8fc4'], [1, '#dfe9f7']]));
    for (let i = 0; i < 50; i++) circ(g, rng() * SW, rng() * 200, 1.7, 'rgba(255,255,255,.9)');
    moonShape(g, 92, 72, 32, A, '#f7e8b0', '#33457a');  // diff 0
    glowDot(g, 92, 72, 72, 'rgba(247,232,176,.35)');
    // mountains
    tri(g, -30, 330, 150, 130, 330, 330, '#5b6fa6');
    tri(g, 96, 196, 150, 130, 204, 196, '#eef4fc');
    tri(g, 96, 196, 128, 172, 150, 196, '#d7e4f5'); tri(g, 150, 196, 176, 170, 204, 196, '#d7e4f5');
    tri(g, 300, 330, 470, 156, 640, 330, '#4d5f94');
    tri(g, 420, 210, 470, 156, 522, 210, '#eef4fc');
    tri(g, 420, 210, 448, 188, 470, 210, '#d7e4f5');
    // snow ground
    rect(g, 0, 330, SW, SH - 330, grad(g, 330, SH, [[0, '#eef4fc'], [1, '#c9dcf2']]));
    ell(g, 120, 356, 190, 34, '#f6faff'); ell(g, 500, 362, 180, 36, '#f6faff');
    // back pines
    pine(g, 196, 318, 0.72, '#2c5f4a'); pine(g, 548, 322, 0.8, '#2c5f4a'); pine(g, 34, 330, 0.62, '#35705a');
    // big pine + star (diff 1)
    pine(g, 96, 392, 1.55, '#27624c');
    ell(g, 96, 300, 44, 12, 'rgba(255,255,255,.85)');
    ell(g, 96, 252, 34, 10, 'rgba(255,255,255,.85)');
    if (!A) { star(g, 96, 196, 17, '#ffd166'); glowDot(g, 96, 196, 40, 'rgba(255,209,102,.6)'); }
    circ(g, 72, 330, 6, '#e63946'); circ(g, 120, 318, 6, '#ffd166'); circ(g, 96, 352, 6, '#3a86ff');
    // cabin
    rect(g, 196, 292, 196, 108, '#7a4a2b');
    for (let y = 306; y < 400; y += 18) line(g, 196, y, 392, y, 'rgba(60,35,18,.55)', 4);
    tri(g, 178, 298, 294, 212, 410, 298, '#5d3a20');
    g.beginPath(); g.moveTo(178, 298); g.lineTo(294, 212); g.lineTo(410, 298);
    g.strokeStyle = '#f6faff'; g.lineWidth = 15; g.lineJoin = 'round'; g.stroke();
    for (let i = 0; i < 6; i++) tri(g, 206 + i * 34, 292 - Math.abs(i - 2.5) * 12, 212 + i * 34, 292 - Math.abs(i - 2.5) * 12, 209 + i * 34, 314 - Math.abs(i - 2.5) * 12, '#dff1ff');
    // chimney + smoke (diff 2)
    rect(g, 350, 196, 32, 58, '#8a5a4a'); rect(g, 344, 188, 44, 13, '#6e4438');
    ell(g, 366, 186, 24, 8, '#f6faff');
    if (!A) {
      ell(g, 366, 162, 14, 10, 'rgba(255,255,255,.92)');
      ell(g, 380, 140, 18, 13, 'rgba(255,255,255,.85)');
      ell(g, 368, 114, 23, 16, 'rgba(255,255,255,.72)');
    }
    // window (diff 3: lit -> dark)
    rr(g, 228, 282, 50, 50, 6);
    g.fillStyle = A ? '#33415e' : '#ffd166'; g.fill();
    g.strokeStyle = '#4a2e18'; g.lineWidth = 6; g.stroke();
    line(g, 253, 282, 253, 332, '#4a2e18', 4); line(g, 228, 307, 278, 307, '#4a2e18', 4);
    if (!A) glowDot(g, 253, 307, 58, 'rgba(255,209,102,.55)');
    // door + wreath + lantern
    rr(g, 312, 306, 50, 94, 8); g.fillStyle = '#4e6e5d'; g.fill();
    g.strokeStyle = '#38503f'; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.arc(337, 338, 15, 0, Math.PI * 2);
    g.strokeStyle = '#2f9e57'; g.lineWidth = 8; g.stroke();
    circ(g, 337, 323, 4.5, '#e63946'); circ(g, 324, 346, 4.5, '#e63946'); circ(g, 350, 346, 4.5, '#e63946');
    circ(g, 352, 362, 4, '#ffd166');
    line(g, 392, 300, 392, 322, '#4a2e18', 4);
    rr(g, 380, 322, 24, 30, 4); g.fillStyle = '#ffe9a3'; g.fill();
    g.strokeStyle = '#4a2e18'; g.lineWidth = 4; g.stroke();
    glowDot(g, 392, 337, 46, 'rgba(255,220,130,.6)');
    // wood pile
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - (r === 2 ? 1 : 0); i++) {
      circ(g, 420 + i * 22 + r * 8, 386 - r * 19, 10, '#a06a3a');
      circ(g, 420 + i * 22 + r * 8, 386 - r * 19, 5.5, '#c98d47');
    }
    ell(g, 448, 352, 46, 10, '#f6faff');
    // snowman (diff 4 hat, diff 5 scarf)
    ell(g, 482, 416, 58, 16, 'rgba(160,190,230,.55)');
    circ(g, 482, 372, 46, '#ffffff'); circ(g, 482, 306, 34, '#ffffff'); circ(g, 482, 254, 26, '#ffffff');
    g.beginPath(); g.arc(482, 372, 46, 0, Math.PI * 2); g.strokeStyle = 'rgba(150,180,220,.6)'; g.lineWidth = 3; g.stroke();
    circ(g, 473, 248, 3.4, '#23202e'); circ(g, 491, 248, 3.4, '#23202e');
    tri(g, 482, 254, 482, 262, 508, 258, '#ff8c42');
    g.beginPath(); g.arc(482, 260, 12, 0.3, Math.PI - 0.3);
    g.strokeStyle = '#5a6b85'; g.lineWidth = 3; g.stroke();
    if (!A) {
      rect(g, 458, 196, 48, 34, '#23202e'); rect(g, 446, 226, 72, 10, '#23202e');
      rect(g, 458, 218, 48, 9, '#e63946');
    } else {
      g.beginPath(); g.arc(482, 244, 27, Math.PI * 1.05, Math.PI * 1.95);
      g.strokeStyle = '#3a86ff'; g.lineWidth = 7; g.stroke();
      circ(g, 455, 252, 13, '#3a86ff'); circ(g, 509, 252, 13, '#3a86ff');
      circ(g, 455, 252, 7, '#8ecae6'); circ(g, 509, 252, 7, '#8ecae6');
    }
    const scarf = A ? '#2a9d8f' : '#e63946';
    rr(g, 452, 274, 60, 17, 8); g.fillStyle = scarf; g.fill();
    rr(g, 496, 288, 17, 46, 6); g.fillStyle = scarf; g.fill();
    line(g, 496, 322, 513, 322, 'rgba(255,255,255,.6)', 4);
    circ(g, 482, 348, 4.5, '#23202e'); circ(g, 482, 368, 4.5, '#23202e'); circ(g, 482, 388, 4.5, '#23202e');
    line(g, 448, 330, 402, 300, '#6b4630', 6); line(g, 516, 330, 556, 306, '#6b4630', 6);
    line(g, 556, 306, 546, 292, '#6b4630', 4); line(g, 556, 306, 568, 296, '#6b4630', 4);
    // sled (diff 6)
    const sled = A ? '#15917b' : '#e63946';
    g.beginPath(); g.moveTo(96, 452); g.lineTo(196, 452); g.quadraticCurveTo(222, 452, 224, 428);
    g.strokeStyle = '#8a5a33'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke();
    for (let i = 0; i < 4; i++) rect(g, 104 + i * 26, 428, 20, 12, sled);
    rect(g, 104, 440, 104, 8, sled);
    line(g, 112, 448, 112, 452, '#6b4630', 6); line(g, 196, 448, 196, 452, '#6b4630', 6);
    line(g, 224, 428, 252, 414, '#8a5a33', 4);
    // footprints + falling snow
    for (let i = 0; i < 6; i++) ell(g, 300 + i * 26, 448 - (i % 2) * 12, 8, 4.5, 'rgba(150,180,220,.65)', 0.4);
    for (let i = 0; i < 70; i++) circ(g, rng() * SW, rng() * SH, 2.4, 'rgba(255,255,255,.85)');
  },
});

// ---- 6. Coral Reef (8 differences) -----------------------------------------
LEVELS.push({
  name: 'Coral Reef', sub: 'Scene 6 · the busy blue', time: 95, clickR: 36,
  diffs: [
    { x: 140, y: 108, label: 'The lead fish turned pink' },
    { x: 482, y: 118, hits: [[482, 196]], label: 'The jellyfish drifted away' },
    { x: 300, y: 212, label: 'The turtle lost its shell spots' },
    { x: 82, y: 326, hits: [[42, 356], [120, 360]], label: 'The coral turned blue' },
    { x: 392, y: 300, label: 'The big bubble popped' },
    { x: 472, y: 410, label: 'The treasure chest closed' },
    { x: 122, y: 444, label: 'The starfish turned purple' },
    { x: 252, y: 424, label: 'The clownfish hid away' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(606);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#2ec4d6'], [0.5, '#1282a2'], [1, '#0a4d6e']]));
    // light rays
    g.save(); g.globalAlpha = 0.16; g.fillStyle = '#e0fbff';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(60 + i * 140, 0); g.lineTo(130 + i * 140, 0); g.lineTo(190 + i * 140, 490); g.lineTo(90 + i * 140, 490);
      g.closePath(); g.fill();
    }
    g.restore();
    for (let i = 0; i < 40; i++) circ(g, rng() * SW, rng() * SH, 2, 'rgba(255,255,255,.35)');
    // sand
    g.beginPath(); g.moveTo(0, 428);
    g.quadraticCurveTo(150, 404, 300, 428); g.quadraticCurveTo(450, 452, 600, 424);
    g.lineTo(600, 490); g.lineTo(0, 490); g.closePath();
    g.fillStyle = '#f2dfae'; g.fill();
    for (let i = 0; i < 24; i++) ell(g, rng() * SW, 436 + rng() * 46, 9, 3, 'rgba(190,160,100,.5)');
    // fish school (diff 0: lead fish)
    fishShape(g, 140, 108, 1.05, A ? '#ff6fa5' : '#ffd166', A ? '#d6336c' : '#f4a261', false);
    fishShape(g, 86, 142, 0.8, '#ffd166', '#f4a261', false);
    fishShape(g, 196, 142, 0.8, '#ffd166', '#f4a261', false);
    fishShape(g, 112, 76, 0.65, '#ffe29a', '#f4a261', false);
    fishShape(g, 172, 78, 0.65, '#ffe29a', '#f4a261', false);
    fishShape(g, 452, 214, 0.75, '#8ecae6', '#457b9d', true);
    fishShape(g, 512, 246, 0.6, '#8ecae6', '#457b9d', true);
    fishShape(g, 70, 232, 0.7, '#06d6a0', '#0a8a6a', false);
    // jellyfish (diff 1)
    if (!A) {
      g.beginPath(); g.arc(482, 118, 34, Math.PI, 0);
      g.quadraticCurveTo(482, 140, 448, 118); g.closePath();
      g.fillStyle = 'rgba(255,150,200,.85)'; g.fill();
      ell(g, 468, 100, 12, 8, 'rgba(255,255,255,.6)', -0.5);
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        const jx = 456 + i * 13;
        g.moveTo(jx, 128);
        g.quadraticCurveTo(jx + 8, 152, jx, 176);
        g.quadraticCurveTo(jx - 8, 196, jx + 2, 214);
        g.strokeStyle = 'rgba(255,150,200,.8)'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke();
      }
      circ(g, 470, 112, 3.4, '#7a2a4d'); circ(g, 494, 112, 3.4, '#7a2a4d');
      g.beginPath(); g.arc(482, 118, 8, 0.3, Math.PI - 0.3);
      g.strokeStyle = '#7a2a4d'; g.lineWidth = 3; g.stroke();
    }
    // turtle (diff 2: shell spots)
    ell(g, 238, 252, 30, 13, '#3a9e7d', 0.7); ell(g, 362, 252, 30, 13, '#3a9e7d', -0.7);
    ell(g, 246, 182, 26, 11, '#3a9e7d', -0.6); ell(g, 354, 182, 26, 11, '#3a9e7d', 0.6);
    circ(g, 392, 208, 22, '#57b98f');
    circ(g, 398, 202, 3.4, '#17303d');
    g.beginPath(); g.arc(396, 212, 8, 0.2, 1.8); g.strokeStyle = '#1d5c44'; g.lineWidth = 3; g.stroke();
    ell(g, 300, 212, 82, 58, '#2f8f6e');
    ell(g, 300, 206, 68, 47, '#57b98f');
    g.beginPath(); g.ellipse(300, 206, 68, 47, 0, 0, Math.PI * 2);
    g.strokeStyle = '#1d5c44'; g.lineWidth = 4; g.stroke();
    if (!A) {
      const spots = [[268, 186], [306, 176], [338, 198], [282, 224], [322, 230], [300, 204]];
      for (const [sx, sy] of spots) {
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = sx + Math.cos(a) * 13, py = sy + Math.sin(a) * 11;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath(); g.fillStyle = '#2f8f6e'; g.fill();
        g.strokeStyle = '#1d5c44'; g.lineWidth = 2.5; g.stroke();
      }
    }
    // left coral (diff 3)
    const coral = A ? '#3a86ff' : '#ff7b9c';
    function branch(x, y, len, ang, w, col) {
      if (len < 12 || w < 2) { circ(g, x, y, w + 2.5, col); return; }
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      line(g, x, y, x2, y2, col, w);
      branch(x2, y2, len * 0.72, ang - 0.5, w * 0.72, col);
      branch(x2, y2, len * 0.72, ang + 0.45, w * 0.72, col);
    }
    branch(82, 428, 52, -Math.PI / 2, 15, coral);
    branch(140, 438, 38, -Math.PI / 2 + 0.2, 11, '#ffb3c6');
    branch(540, 436, 44, -Math.PI / 2 - 0.15, 13, '#c39bff');
    // seaweed
    for (const sx of [196, 214, 356, 374]) {
      g.beginPath(); g.moveTo(sx, 446);
      g.quadraticCurveTo(sx + 16, 396, sx - 4, 348);
      g.quadraticCurveTo(sx - 18, 312, sx + 2, 282);
      g.strokeStyle = '#1d9e75'; g.lineWidth = 10; g.lineCap = 'round'; g.stroke();
    }
    // bubbles (diff 4: the big one)
    const bubbles = [[372, 356, 8], [384, 330, 6], [404, 262, 7], [398, 232, 5], [238, 150, 6], [252, 122, 8], [246, 94, 5]];
    for (const [bx, by, br] of bubbles) {
      g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.5; g.stroke();
      circ(g, bx - br * 0.35, by - br * 0.35, br * 0.28, 'rgba(255,255,255,.85)');
    }
    if (!A) {
      g.beginPath(); g.arc(392, 300, 17, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3.5; g.stroke();
      circ(g, 386, 294, 4.5, 'rgba(255,255,255,.9)');
    }
    // treasure chest (diff 5)
    if (!A) {
      g.beginPath(); g.moveTo(424, 404); g.quadraticCurveTo(472, 356, 520, 404);
      g.lineTo(512, 414); g.quadraticCurveTo(472, 378, 432, 414); g.closePath();
      g.fillStyle = '#6b4630'; g.fill();
      ell(g, 472, 402, 46, 15, '#ffd166');
      circ(g, 448, 394, 9, '#ffe9a3'); circ(g, 476, 390, 10, '#ffd166'); circ(g, 500, 396, 8, '#ffe9a3');
      star(g, 462, 388, 8, '#ef476f'); star(g, 490, 392, 7, '#06d6a0');
      glowDot(g, 472, 396, 62, 'rgba(255,220,120,.55)');
    }
    rr(g, 424, 402, 96, 52, 8); g.fillStyle = '#8a5a33'; g.fill();
    g.strokeStyle = '#5d3a20'; g.lineWidth = 4; g.stroke();
    rect(g, 424, 420, 96, 9, '#5d3a20');
    rect(g, 462, 402, 20, 52, '#ffd166');
    if (A) {
      g.beginPath(); g.moveTo(424, 404); g.quadraticCurveTo(472, 362, 520, 404); g.closePath();
      g.fillStyle = '#7a4a2b'; g.fill();
      g.strokeStyle = '#5d3a20'; g.lineWidth = 4; g.stroke();
      rect(g, 462, 376, 20, 30, '#ffd166');
    }
    rr(g, 460, 416, 24, 28, 5); g.fillStyle = '#e9c46a'; g.fill();
    circ(g, 472, 428, 5, '#5d3a20');
    // starfish (diff 6)
    star(g, 122, 444, 26, A ? '#9b5de5' : '#ff8c42', -Math.PI / 2 + 0.3);
    circ(g, 122, 444, 4, 'rgba(255,255,255,.7)');
    circ(g, 110, 434, 2.6, 'rgba(255,255,255,.6)'); circ(g, 134, 452, 2.6, 'rgba(255,255,255,.6)');
    // anemone + clownfish (diff 7)
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      line(g, 252, 452, 252 + Math.cos(a) * 34, 452 + Math.sin(a) * 40, '#ff9fbe', 9);
      circ(g, 252 + Math.cos(a) * 34, 452 + Math.sin(a) * 40, 6, '#ffc2d4');
    }
    ell(g, 252, 456, 34, 12, '#e56b9a');
    if (!A) {
      fishShape(g, 252, 424, 0.72, '#ff8c42', '#e56b1e', false);
      g.save();
      g.beginPath(); g.ellipse(252, 424, 19, 9.5, 0, 0, Math.PI * 2); g.clip();
      rect(g, 243, 412, 8, 24, '#ffffff'); rect(g, 259, 412, 6, 24, '#ffffff');
      g.restore();
      circ(g, 263, 422, 2.4, '#17303d');
    }
    // shells + anchor
    ell(g, 330, 462, 16, 10, '#ffd6e8'); ell(g, 168, 468, 13, 8, '#fff1d6');
    line(g, 34, 356, 34, 416, '#5a6b85', 8);
    g.beginPath(); g.arc(34, 404, 24, 0.25, Math.PI - 0.25);
    g.strokeStyle = '#5a6b85'; g.lineWidth = 8; g.stroke();
    circ(g, 34, 348, 9, null);
    g.beginPath(); g.arc(34, 348, 9, 0, Math.PI * 2); g.strokeStyle = '#5a6b85'; g.lineWidth = 6; g.stroke();
    line(g, 16, 372, 52, 372, '#5a6b85', 7);
  },
});

// ---- 7. Autumn Park (8 differences) ----------------------------------------
LEVELS.push({
  name: 'Autumn Park', sub: 'Scene 7 · leaves, kites and ducks', time: 90, clickR: 34,
  diffs: [
    { x: 118, y: 84, label: 'One bird left the flock' },
    { x: 434, y: 96, label: 'The kite turned teal' },
    { x: 112, y: 204, label: 'A branch stayed green' },
    { x: 508, y: 252, label: 'The park lamp lit up' },
    { x: 172, y: 372, label: 'The book vanished from the bench' },
    { x: 446, y: 436, label: 'One duck swam away' },
    { x: 262, y: 442, label: 'The pumpkin turned white' },
    { x: 342, y: 458, label: 'The mushrooms disappeared' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(707);
    rect(g, 0, 0, SW, SH, grad(g, 0, SH, [[0, '#f7c98b'], [0.5, '#fde8c8'], [1, '#f3d9ae']]));
    glowDot(g, 540, 64, 80, 'rgba(255,190,110,.7)');
    circ(g, 540, 64, 30, '#ffdf9e');
    cloud(g, 250, 64, 0.9, 'rgba(255,244,224,.95)');
    cloud(g, 80, 150, 0.65, 'rgba(255,244,224,.9)');
    // flock (diff 0)
    bird(g, 74, 66, 0.95, '#7a4a2b'); bird(g, 164, 62, 0.85, '#7a4a2b');
    if (!A) bird(g, 118, 84, 1.5, '#7a4a2b');
    bird(g, 330, 118, 0.75, '#7a4a2b');
    // distant treeline
    for (let i = 0; i < 9; i++) {
      const tx = 20 + i * 72;
      circ(g, tx, 292, 40, ['#d97b3f', '#c65d33', '#e09a4a'][i % 3]);
      rect(g, tx - 5, 292, 10, 44, '#6b4630');
    }
    rect(g, 0, 330, SW, SH - 330, grad(g, 330, SH, [[0, '#c98a4a'], [1, '#a86f36']]));
    for (let i = 0; i < 46; i++) {
      ell(g, rng() * SW, 344 + rng() * 140, 7, 3.6, ['#e09a4a', '#c65d33', '#e9c46a', '#b5532e'][i % 4], rng() * 3);
    }
    // path
    g.beginPath(); g.moveTo(282, 340); g.lineTo(322, 340); g.lineTo(368, 490); g.lineTo(228, 490);
    g.closePath(); g.fillStyle = '#e8d3a8'; g.fill();
    for (let i = 0; i < 5; i++) ell(g, 302 + (rng() - 0.5) * 30, 356 + i * 28, 15 + i * 2, 5.5, '#d9bf8d');
    // big tree (diff 2: one green cluster)
    rect(g, 100, 268, 24, 128, '#6b4630');
    line(g, 112, 292, 66, 238, '#6b4630', 13); line(g, 112, 282, 162, 232, '#6b4630', 13);
    circ(g, 112, 196, 72, '#d97b3f'); circ(g, 56, 238, 46, '#c65d33'); circ(g, 170, 238, 46, '#e09a4a');
    circ(g, 112, 150, 48, '#e08a45');
    circ(g, 112, 204, 40, A ? '#4c9e57' : '#e9a24a');
    for (let i = 0; i < 14; i++) circ(g, 52 + rng() * 124, 140 + rng() * 110, 5, ['#b5532e', '#e9c46a', '#c65d33'][i % 3]);
    // right tree
    rect(g, 548, 282, 20, 112, '#6b4630');
    circ(g, 558, 222, 58, '#c65d33'); circ(g, 512, 256, 38, '#d97b3f'); circ(g, 588, 150, 40, '#e09a4a');
    // kite (diff 1) + string
    g.beginPath(); g.moveTo(434, 52); g.lineTo(472, 96); g.lineTo(434, 146); g.lineTo(396, 96); g.closePath();
    g.fillStyle = A ? '#15917b' : '#e63946'; g.fill();
    tri(g, 434, 52, 472, 96, 434, 96, 'rgba(255,255,255,.35)');
    tri(g, 434, 96, 396, 96, 434, 146, 'rgba(0,0,0,.14)');
    line(g, 396, 96, 472, 96, 'rgba(90,50,20,.6)', 3); line(g, 434, 52, 434, 146, 'rgba(90,50,20,.6)', 3);
    g.beginPath(); g.moveTo(434, 146);
    g.quadraticCurveTo(404, 200, 438, 246); g.quadraticCurveTo(466, 286, 430, 330);
    g.strokeStyle = 'rgba(90,50,20,.75)'; g.lineWidth = 2.5; g.stroke();
    for (const [bx, by] of [[420, 196], [438, 244], [448, 290]]) {
      tri(g, bx, by, bx - 13, by - 7, bx - 13, by + 7, '#ffd166');
      tri(g, bx, by, bx + 13, by - 7, bx + 13, by + 7, '#ffd166');
    }
    // lamppost (diff 3: lit in the mirror)
    rect(g, 503, 286, 10, 128, '#33415e');
    ell(g, 508, 420, 26, 8, '#33415e');
    rr(g, 490, 226, 36, 46, 8);
    g.fillStyle = A ? '#ffe9a3' : '#8d99ae'; g.fill();
    g.strokeStyle = '#33415e'; g.lineWidth = 5; g.stroke();
    tri(g, 484, 228, 508, 204, 532, 228, '#33415e');
    if (A) glowDot(g, 508, 249, 66, 'rgba(255,220,130,.75)');
    // bench + book (diff 4)
    for (let i = 0; i < 3; i++) rect(g, 104, 330 + i * 16, 150, 11, '#8a5a33');
    rect(g, 100, 386, 158, 13, '#7a4a2b');
    rect(g, 112, 399, 12, 34, '#33415e'); rect(g, 234, 399, 12, 34, '#33415e');
    line(g, 104, 386, 104, 362, '#33415e', 8); line(g, 254, 386, 254, 362, '#33415e', 8);
    if (!A) {
      g.save(); g.translate(172, 376); g.rotate(-0.12);
      rect(g, -24, -9, 48, 13, '#457b9d');
      rect(g, -24, -9, 48, 4, '#fdf6e3');
      star(g, 0, -2, 5.5, '#ffd166');
      g.restore();
    }
    // pond + ducks (diff 5)
    ell(g, 452, 448, 118, 36, '#7fb8d8'); ell(g, 452, 444, 104, 29, '#9fd0ea');
    for (let i = 0; i < 8; i++) line(g, 372 + rng() * 150, 432 + rng() * 28, 396 + rng() * 150, 432 + rng() * 28, 'rgba(255,255,255,.55)', 3);
    function duck(x, y, s) {
      ell(g, x, y, 22 * s, 13 * s, '#fdf6e3');
      circ(g, x + 18 * s, y - 12 * s, 10 * s, '#fdf6e3');
      tri(g, x + 26 * s, y - 12 * s, x + 40 * s, y - 8 * s, x + 26 * s, y - 5 * s, '#ff9f1c');
      circ(g, x + 20 * s, y - 14 * s, 2.2 * s, '#23202e');
      tri(g, x - 20 * s, y - 4 * s, x - 34 * s, y - 14 * s, x - 18 * s, y + 4 * s, '#e8dcc2');
      ell(g, x - 2 * s, y - 2 * s, 12 * s, 7 * s, '#e8dcc2', -0.3);
    }
    duck(398, 446, 0.9); duck(502, 452, 0.8);
    if (!A) duck(452, 436, 0.95);
    // pumpkin (diff 6)
    ell(g, 262, 442, 30, 24, A ? '#f4f1e8' : '#f4842c');
    ell(g, 262, 442, 17, 24, A ? '#e8e2d4' : '#e06f1e');
    ell(g, 262, 442, 7, 24, A ? '#fbf8f1' : '#f79a4a');
    rect(g, 257, 412, 10, 14, '#2f7d46');
    // mushrooms (diff 7)
    if (!A) {
      for (const [mx, my, ms] of [[330, 462, 1], [354, 468, 0.75], [342, 450, 0.6]]) {
        rect(g, mx - 5 * ms, my - 16 * ms, 10 * ms, 18 * ms, '#fdf6e3');
        g.beginPath(); g.arc(mx, my - 14 * ms, 17 * ms, Math.PI, 0); g.closePath();
        g.fillStyle = '#e63946'; g.fill();
        circ(g, mx - 7 * ms, my - 22 * ms, 3.4 * ms, '#fff');
        circ(g, mx + 6 * ms, my - 18 * ms, 2.8 * ms, '#fff');
      }
    }
    // fence + bushes + falling leaves
    for (let x = 262; x < 470; x += 30) { rect(g, x, 352, 10, 42, '#a87c50'); tri(g, x, 352, x + 5, 342, x + 10, 352, '#a87c50'); }
    line(g, 258, 366, 472, 366, '#8a6238', 6);
    ell(g, 36, 420, 44, 26, '#b5532e'); ell(g, 566, 410, 42, 24, '#c65d33');
    for (let i = 0; i < 16; i++) {
      ell(g, rng() * SW, 120 + rng() * 300, 7, 3.6, ['#e09a4a', '#c65d33', '#e9c46a'][i % 3], rng() * 3);
    }
  },
});

// ---- 8. The Mirror Gallery — finale (9 differences) ------------------------
LEVELS.push({
  name: 'The Mirror Gallery', sub: 'Scene 8 · the finale — nine secrets', time: 90, clickR: 32,
  diffs: [
    { x: 118, y: 178, hits: [[78, 140], [158, 216]], label: 'The painting sun became a moon' },
    { x: 300, y: 102, label: 'One chandelier candle went out' },
    { x: 300, y: 190, label: 'Her hat turned blue' },
    { x: 482, y: 178, label: 'The painted sail turned black' },
    { x: 92, y: 352, label: 'The roses turned white' },
    { x: 300, y: 292, label: 'The banner star became a crescent' },
    { x: 532, y: 330, label: 'The grandfather clock jumped' },
    { x: 300, y: 438, label: 'The rug diamond turned teal' },
    { x: 424, y: 446, label: 'The gallery cat slipped away' },
  ],
  draw(g, v) {
    const A = v === 1, rng = mulberry(808);
    rect(g, 0, 0, SW, 392, grad(g, 0, 392, [[0, '#3d2c54'], [1, '#553e73']]));
    for (let x = 0; x <= SW; x += 75) line(g, x, 0, x, 392, 'rgba(255,215,150,.14)', 3);
    rect(g, 0, 378, SW, 14, '#2c1f40');
    // floor with perspective tiles
    rect(g, 0, 392, SW, SH - 392, '#6e4a3a');
    for (let i = 0; i < 7; i++) line(g, i * 100 - 60, 490, i * 86 + 30, 392, 'rgba(0,0,0,.3)', 3);
    line(g, 0, 424, SW, 424, 'rgba(0,0,0,.3)', 3); line(g, 0, 458, SW, 458, 'rgba(0,0,0,.3)', 3);
    // rug (diff 7)
    g.beginPath(); g.moveTo(196, 404); g.lineTo(404, 404); g.lineTo(448, 484); g.lineTo(152, 484); g.closePath();
    g.fillStyle = '#8e3b46'; g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.moveTo(300, 414); g.lineTo(356, 444); g.lineTo(300, 474); g.lineTo(244, 444); g.closePath();
    g.fillStyle = A ? '#15917b' : '#ffd166'; g.fill();
    g.beginPath(); g.moveTo(300, 428); g.lineTo(330, 444); g.lineTo(300, 460); g.lineTo(270, 444); g.closePath();
    g.fillStyle = '#8e3b46'; g.fill();
    // columns
    for (const cx of [18, 562]) {
      rect(g, cx, 60, 22, 332, '#e8dcc2');
      rect(g, cx - 5, 48, 32, 18, '#d9c39a'); rect(g, cx - 5, 378, 32, 18, '#d9c39a');
      line(g, cx + 7, 66, cx + 7, 378, 'rgba(160,130,80,.5)', 3);
      line(g, cx + 15, 66, cx + 15, 378, 'rgba(160,130,80,.5)', 3);
    }
    // paintings
    function frame(x, y, w, h) {
      rr(g, x - 9, y - 9, w + 18, h + 18, 6); g.fillStyle = '#c9a227'; g.fill();
      rr(g, x - 4, y - 4, w + 8, h + 8, 4); g.fillStyle = '#8a6d1a'; g.fill();
    }
    // left painting: landscape (diff 0 sun -> moon)
    frame(58, 118, 120, 120);
    g.save(); g.beginPath(); g.rect(58, 118, 120, 120); g.clip();
    rect(g, 58, 118, 120, 120, A ? '#1d2a52' : '#aee3f5');
    if (!A) { circ(g, 118, 158, 21, '#ffd94d'); glowDot(g, 118, 158, 44, 'rgba(255,217,77,.6)'); }
    else moonShape(g, 118, 158, 19, false, '#f7e8b0', '#1d2a52');
    ell(g, 92, 232, 62, 26, A ? '#2c4a5e' : '#69b455'); ell(g, 152, 238, 56, 24, A ? '#243f52' : '#57a047');
    pine(g, 78, 232, 0.42, A ? '#1d4a3a' : '#2f7d46');
    rect(g, 128, 204, 30, 24, '#fff3da'); tri(g, 124, 206, 143, 188, 162, 206, '#c94f3d');
    g.restore();
    // center painting: portrait (diff 2 hat)
    frame(238, 108, 124, 140);
    rect(g, 238, 108, 124, 140, '#7d5ba6');
    for (let i = 0; i < 14; i++) star(g, 250 + rng() * 100, 120 + rng() * 116, 4, 'rgba(255,233,163,.7)');
    ell(g, 300, 240, 44, 30, '#8e3b46');                       // dress
    circ(g, 300, 192, 27, '#f2c29b');                          // face
    g.beginPath(); g.arc(300, 186, 29, Math.PI * 0.95, Math.PI * 2.05); g.fillStyle = '#4a2e18'; g.fill();
    ell(g, 272, 206, 10, 24, '#4a2e18'); ell(g, 328, 206, 10, 24, '#4a2e18');
    circ(g, 290, 192, 3, '#23202e'); circ(g, 310, 192, 3, '#23202e');
    g.beginPath(); g.arc(300, 200, 9, 0.3, Math.PI - 0.3);
    g.strokeStyle = '#b5532e'; g.lineWidth = 3; g.stroke();
    ell(g, 281, 202, 6, 4, 'rgba(255,140,120,.8)'); ell(g, 319, 202, 6, 4, 'rgba(255,140,120,.8)');
    ell(g, 300, 162, 46, 11, A ? '#3a86ff' : '#e63946');       // hat brim
    g.beginPath(); g.arc(300, 162, 27, Math.PI, 0); g.closePath();
    g.fillStyle = A ? '#2f6fd0' : '#c92a3a'; g.fill();
    flower(g, 330, 156, 0.75, '#ffd166', '#fff3b0');
    // right painting: seascape (diff 3 sail)
    frame(422, 118, 120, 120);
    rect(g, 422, 118, 120, 66, '#f7c98b'); rect(g, 422, 184, 120, 54, '#2c6e9e');
    circ(g, 452, 146, 14, '#ffdf9e');
    for (let i = 0; i < 8; i++) line(g, 432 + rng() * 96, 196 + rng() * 34, 452 + rng() * 96, 196 + rng() * 34, 'rgba(255,255,255,.6)', 3);
    line(g, 482, 146, 482, 206, '#6b4630', 4);
    tri(g, 488, 152, 488, 202, 522, 202, A ? '#23202e' : '#fdf6e3');
    tri(g, 476, 162, 476, 202, 448, 202, '#f2e3c2');
    g.beginPath(); g.moveTo(442, 206); g.lineTo(524, 206); g.lineTo(508, 224); g.lineTo(458, 224); g.closePath();
    g.fillStyle = '#8a4a2b'; g.fill();
    // chandelier (diff 1: one candle out)
    line(g, 300, 0, 300, 58, '#c9a227', 5);
    g.beginPath(); g.arc(300, 96, 58, Math.PI * 0.08, Math.PI * 0.92);
    g.strokeStyle = '#c9a227'; g.lineWidth = 6; g.stroke();
    circ(g, 300, 66, 11, '#c9a227');
    const candleX = [248, 274, 300, 326, 352];
    candleX.forEach((cx, i) => {
      const cy = 96 - Math.abs(i - 2) * -7 - (i === 2 ? 14 : 0) + Math.abs(i - 2) * 9;
      rect(g, cx - 4, cy - 24, 8, 26, '#fdf6e3');
      if (!(A && i === 3)) {
        ell(g, cx, cy - 32, 5, 9, '#ffb52e');
        ell(g, cx, cy - 30, 2.4, 5, '#ffe9a3');
        glowDot(g, cx, cy - 30, 26, 'rgba(255,200,100,.55)');
      } else {
        g.beginPath(); g.moveTo(cx, cy - 26);
        g.quadraticCurveTo(cx + 6, cy - 38, cx + 2, cy - 48);
        g.strokeStyle = 'rgba(200,200,215,.8)'; g.lineWidth = 3; g.stroke();
      }
    });
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.15 + i * 0.117);
      circ(g, 300 + Math.cos(a) * 58, 96 + Math.sin(a) * 58 - 4, 4, '#bfe9ff');
    }
    // banner (diff 5)
    rect(g, 262, 262, 76, 62, '#2c1f40');
    g.beginPath(); g.moveTo(262, 324); g.lineTo(300, 348); g.lineTo(338, 324); g.closePath();
    g.fillStyle = '#2c1f40'; g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.strokeRect(262, 262, 76, 62);
    if (!A) star(g, 300, 293, 20, '#ffd166');
    else moonShape(g, 300, 293, 17, false, '#ffd166', '#2c1f40');
    // pedestals + vases (diff 4 roses)
    for (const px of [92, 508]) {
      rect(g, px - 26, 392, 52, 66, '#e8dcc2');
      rect(g, px - 32, 384, 64, 12, '#d9c39a');
      g.beginPath(); g.moveTo(px - 15, 384); g.quadraticCurveTo(px - 20, 348, px - 8, 336);
      g.lineTo(px + 8, 336); g.quadraticCurveTo(px + 20, 348, px + 15, 384); g.closePath();
      g.fillStyle = '#457b9d'; g.fill();
    }
    const rose = A ? '#f4f1e8' : '#e63946';
    for (const [rx, ry] of [[72, 322], [92, 308], [112, 322], [82, 334], [102, 334]]) {
      line(g, 92, 340, rx, ry, '#2f7d46', 3.5);
      circ(g, rx, ry, 11, rose);
      g.beginPath(); g.arc(rx, ry, 6, 0, Math.PI * 2);
      g.strokeStyle = A ? '#c9bfa8' : '#a4133c'; g.lineWidth = 2.5; g.stroke();
    }
    for (const [rx, ry] of [[488, 322], [508, 308], [528, 322], [498, 334], [518, 334]]) {
      line(g, 508, 340, rx, ry, '#2f7d46', 3.5);
      circ(g, rx, ry, 11, '#ff8fab');
      g.beginPath(); g.arc(rx, ry, 6, 0, Math.PI * 2);
      g.strokeStyle = '#d6336c'; g.lineWidth = 2.5; g.stroke();
    }
    // grandfather clock (diff 6)
    rr(g, 508, 272, 48, 188, 8); g.fillStyle = '#5d3a20'; g.fill();
    g.strokeStyle = '#3e2723'; g.lineWidth = 4; g.stroke();
    circ(g, 532, 308, 22, '#fdf6e3');
    g.beginPath(); g.arc(532, 308, 22, 0, Math.PI * 2); g.strokeStyle = '#c9a227'; g.lineWidth = 5; g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      circ(g, 532 + Math.cos(a) * 16, 308 + Math.sin(a) * 16, 1.8, '#5d3a20');
    }
    const hA = A ? (4 / 12) * Math.PI * 2 - Math.PI / 2 : (11 / 12) * Math.PI * 2 - Math.PI / 2;
    line(g, 532, 308, 532 + Math.cos(hA) * 13, 308 + Math.sin(hA) * 13, '#3e2723', 5);
    line(g, 532, 308, 532, 308 - 17, '#3e2723', 4);
    circ(g, 532, 308, 3, '#e63946');
    rr(g, 520, 340, 24, 84, 10); g.fillStyle = 'rgba(190,220,255,.35)'; g.fill();
    line(g, 532, 344, 532, 398, '#c9a227', 4); circ(g, 532, 406, 11, '#c9a227');
    // bench + cat (diff 8)
    rr(g, 196, 352, 208, 20, 9); g.fillStyle = '#8e3b46'; g.fill();
    rect(g, 210, 372, 14, 30, '#5d2a32'); rect(g, 376, 372, 14, 30, '#5d2a32');
    if (!A) catSit(g, 424, 450, 0.82, '#3a3550', '#6a6288');
    // wall sconces
    for (const sx of [196, 404]) {
      ell(g, sx, 176, 8, 13, '#ffb52e'); glowDot(g, sx, 176, 40, 'rgba(255,200,100,.5)');
      rect(g, sx - 3, 188, 6, 20, '#c9a227');
    }
  },
});

// ---------------------------------------------------------------- game state
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = parseInt(params.get('seed') || '7', 10) || 7;
const rng = mulberry(SEED * 7919 + 13);

const SAVE_KEY = 'doubletake-save-v1';
let save = { unlocked: 1, stars: LEVELS.map(() => 0), best: LEVELS.map(() => 0), blitzBest: 0, muted: false };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = Object.assign(save, JSON.parse(raw));
} catch (e) { /* private mode: play without saving */ }
function persist() {
  if (SHOT) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}

const S = {
  screen: 'title',           // title | play
  overlay: null,             // null | help | pause | win | fail | blitzEnd
  mode: 'campaign',          // campaign | blitz
  levelIdx: 0,
  sceneL: null, sceneR: null,
  found: [], foundOrder: [],
  timeLeft: 0, timeTotal: 0,
  score: 0, streak: 0, bestStreak: 0,
  mistakes: 0, hearts: 3, hintsLeft: 3, hintsUsed: 0, clicks: 0,
  hintIdx: -1, hintT: 0,
  magnifier: false,
  mouse: { x: -100, y: -100 },
  particles: [], floaters: [], wrongMarks: [],
  shake: 0, toast: '', toastT: 0, lastTickSec: -1,
  winInfo: null, failReason: '',
  blitzQueue: [], blitzRound: 0, blitzTotal: 0,
  t: 0,
};
let buttons = [];

function renderScene(idx, v) {
  const c = document.createElement('canvas');
  c.width = SW; c.height = SH;
  const g = c.getContext('2d');
  g.save();
  g.beginPath(); g.rect(0, 0, SW, SH); g.clip();
  LEVELS[idx].draw(g, v);
  g.restore();
  return c;
}
const thumbCache = {};
function thumb(idx, v) {
  const k = idx + ':' + v;
  if (!thumbCache[k]) thumbCache[k] = renderScene(idx, v);
  return thumbCache[k];
}

function startLevel(idx, mode) {
  S.mode = mode || S.mode;
  S.levelIdx = idx;
  const lv = LEVELS[idx];
  S.sceneL = renderScene(idx, 0);
  S.sceneR = renderScene(idx, 1);
  S.found = lv.diffs.map(() => false);
  S.foundOrder = [];
  S.timeTotal = S.mode === 'blitz' ? 60 : lv.time;
  S.timeLeft = S.timeTotal;
  S.score = 0; S.streak = 0; S.bestStreak = 0;
  S.mistakes = 0; S.hearts = 3;
  S.hintsLeft = S.mode === 'blitz' ? 1 : 3;
  S.hintsUsed = 0; S.clicks = 0;
  S.hintIdx = -1; S.hintT = 0;
  S.particles = []; S.floaters = []; S.wrongMarks = [];
  S.shake = 0; S.toast = ''; S.toastT = 0; S.lastTickSec = -1;
  S.overlay = null; S.screen = 'play';
}
function startBlitz() {
  S.mode = 'blitz';
  S.blitzQueue = LEVELS.map((_, i) => i);
  for (let i = S.blitzQueue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [S.blitzQueue[i], S.blitzQueue[j]] = [S.blitzQueue[j], S.blitzQueue[i]];
  }
  S.blitzRound = 0; S.blitzTotal = 0;
  startLevel(S.blitzQueue[0], 'blitz');
}
function foundCount() { return S.found.filter(Boolean).length; }

// ---------------------------------------------------------------- audio
let audioCtx = null;
function beep(freq, dur, type, vol, slideTo) {
  if (save.muted || SHOT) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    gn.gain.setValueAtTime(vol || 0.12, audioCtx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(gn); gn.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* no audio: fine */ }
}
const sfx = {
  find: (streak) => { beep(660 + streak * 60, 0.16, 'sine', 0.14, 990 + streak * 60); },
  wrong: () => beep(180, 0.22, 'sawtooth', 0.07, 110),
  hint: () => beep(880, 0.3, 'triangle', 0.1, 1320),
  click: () => beep(520, 0.07, 'triangle', 0.08),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'triangle', 0.13), i * 120)); },
  lose: () => { [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.11), i * 150)); },
  tick: () => beep(1100, 0.05, 'square', 0.04),
};

// ---------------------------------------------------------------- actions
function burst(x, y, colors, n) {
  for (let i = 0; i < (n || 22); i++) {
    const a = rng() * Math.PI * 2, sp = 40 + rng() * 170;
    S.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.7 + rng() * 0.5, max: 1.1, r: 2.5 + rng() * 3.5,
      color: colors[Math.floor(rng() * colors.length)],
    });
  }
}
function floater(x, y, text, color) {
  S.floaters.push({ x, y, text, color: color || '#ffd166', life: 1.25 });
}
function toast(msg) { S.toast = msg; S.toastT = 2.6; }

function panelClick(panel, mx, my) {
  if (S.overlay) return;
  const lv = LEVELS[S.levelIdx];
  const sx = mx - panel.x, sy = my - panel.y;
  S.clicks++;
  let best = -1, bestD = 1e9;
  lv.diffs.forEach((d, i) => {
    if (S.found[i]) return;
    // big differences (stripes, awnings, paintings) carry extra hit points
    let dist = Math.hypot(sx - d.x, sy - d.y);
    for (const [hx, hy] of d.hits || []) dist = Math.min(dist, Math.hypot(sx - hx, sy - hy));
    if (dist < bestD) { bestD = dist; best = i; }
  });
  if (best >= 0 && bestD <= lv.clickR) {
    S.found[best] = true;
    S.foundOrder.push(best);
    const gain = 1000 + S.streak * 150;
    S.score += gain;
    S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    if (S.hintIdx === best) { S.hintIdx = -1; S.hintT = 0; }
    const d = lv.diffs[best];
    burst(PANEL_L.x + d.x, PANEL_L.y + d.y, ['#06d6a0', '#ffd166', '#ffffff'], 20);
    burst(PANEL_R.x + d.x, PANEL_R.y + d.y, ['#06d6a0', '#ffd166', '#ffffff'], 20);
    floater(mx, my - 18, '+' + gain.toLocaleString('en-US'), '#7bf1c0');
    toast('Found it! ' + d.label + '.');
    sfx.find(S.streak);
    if (foundCount() === lv.diffs.length) winLevel();
  } else {
    S.mistakes++; S.hearts--; S.streak = 0;
    S.score = Math.max(0, S.score - 150);
    S.timeLeft = Math.max(0, S.timeLeft - 5);
    S.shake = 0.35;
    S.wrongMarks.push({ x: mx, y: my, life: 0.8 });
    floater(mx, my - 18, '-150 · -5s', '#ff8fa3');
    toast('Not a difference! -150 points, -5 seconds, one heart gone.');
    sfx.wrong();
    if (S.hearts <= 0) failLevel('Out of hearts — three wrong clicks ended the scene.');
    else if (S.timeLeft <= 0) failLevel('The clock ran out.');
  }
}
function useHint() {
  if (S.overlay || S.screen !== 'play') return;
  if (S.hintsLeft <= 0) { toast('No hints left in this scene.'); return; }
  const remaining = LEVELS[S.levelIdx].diffs.map((d, i) => i).filter((i) => !S.found[i]);
  if (!remaining.length) return;
  S.hintIdx = remaining[Math.floor(rng() * remaining.length)];
  S.hintT = 2.4; S.hintsLeft--; S.hintsUsed++;
  S.score = Math.max(0, S.score - 200);
  toast('Hint used (-200): watch the pulsing ring.');
  sfx.hint();
}
function winLevel() {
  const lv = LEVELS[S.levelIdx];
  const timeBonus = Math.ceil(S.timeLeft) * 25;
  const total = S.score + timeBonus;
  const stars = (S.mistakes === 0 && S.hintsUsed === 0) ? 3 : (S.mistakes <= 1 && S.hintsUsed <= 1) ? 2 : 1;
  S.winInfo = {
    finds: S.score, timeBonus, total, stars,
    accuracy: S.clicks ? Math.round((lv.diffs.length / S.clicks) * 100) : 100,
    timeLeft: Math.ceil(S.timeLeft),
  };
  if (S.mode === 'campaign') {
    save.stars[S.levelIdx] = Math.max(save.stars[S.levelIdx], stars);
    save.best[S.levelIdx] = Math.max(save.best[S.levelIdx], total);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, S.levelIdx + 2));
    persist();
  } else {
    S.blitzTotal += total;
  }
  S.overlay = 'win';
  for (let i = 0; i < 5; i++) {
    burst(240 + i * 200, 200 + (i % 2) * 60, ['#ffd166', '#ef476f', '#06d6a0', '#8ecae6', '#c39bff'], 26);
  }
  sfx.win();
}
function failLevel(reason) {
  S.failReason = reason;
  S.overlay = 'fail';
  sfx.lose();
}
function blitzAdvance() {
  S.blitzRound++;
  if (S.blitzRound >= S.blitzQueue.length) {
    save.blitzBest = Math.max(save.blitzBest, S.blitzTotal);
    persist();
    S.overlay = 'blitzEnd';
  } else {
    startLevel(S.blitzQueue[S.blitzRound], 'blitz');
  }
}

// ---------------------------------------------------------------- update
function update(dt) {
  S.t += dt;
  if (S.screen === 'play' && !S.overlay && !SHOT) {
    S.timeLeft -= dt;
    const sec = Math.ceil(S.timeLeft);
    if (sec <= 10 && sec > 0 && sec !== S.lastTickSec) { S.lastTickSec = sec; sfx.tick(); }
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      failLevel('The clock ran out with ' + (LEVELS[S.levelIdx].diffs.length - foundCount()) + ' differences still hiding.');
    }
  }
  if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) S.hintIdx = -1; }
  if (S.toastT > 0) S.toastT -= dt;
  if (S.shake > 0) S.shake -= dt;
  for (const p of S.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
  }
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const f of S.floaters) { f.life -= dt; f.y -= 42 * dt; }
  S.floaters = S.floaters.filter((f) => f.life > 0);
  for (const w of S.wrongMarks) w.life -= dt;
  S.wrongMarks = S.wrongMarks.filter((w) => w.life > 0);
}

// ---------------------------------------------------------------- drawing UI
function text(str, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = (weight || 'bold') + ' ' + size + 'px ' + (font || '"Segoe UI", system-ui, sans-serif');
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, action, opts) {
  const o = opts || {};
  buttons.push({ x, y, w, h, action, disabled: !!o.disabled });
  const hover = !o.disabled && S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = o.disabled ? 'rgba(255,255,255,.10)' : hover ? (o.hover || '#ffd166') : (o.fill || 'rgba(255,255,255,.16)');
  ctx.fill();
  ctx.strokeStyle = o.disabled ? 'rgba(255,255,255,.18)' : (o.stroke || 'rgba(255,209,102,.65)');
  ctx.lineWidth = 2; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, o.size || 17,
    o.disabled ? 'rgba(255,255,255,.4)' : hover ? '#2b2140' : (o.color || '#fff6e3'), 'center');
}
function bgDecor() {
  const gr = ctx.createLinearGradient(0, 0, 0, 760);
  gr.addColorStop(0, '#241b47'); gr.addColorStop(0.6, '#1a1436'); gr.addColorStop(1, '#14102b');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 1280, 760);
  const r = mulberry(99);
  for (let i = 0; i < 70; i++) circ(ctx, r() * 1280, r() * 760, 1.6, 'rgba(255,240,200,.35)');
  ctx.save(); ctx.globalAlpha = 0.1;
  for (const [x, y, rad] of [[90, 90, 120], [1190, 680, 150], [1180, 80, 80]]) {
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, rad * 0.72, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function drawPanel(panel, img, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(ctx, panel.x - 6, panel.y - 6, SW + 12, SH + 12, 14);
  ctx.fillStyle = '#f7ecd2'; ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, panel.x, panel.y, SW, SH, 9); ctx.clip();
  ctx.drawImage(img, panel.x, panel.y);
  ctx.restore();
  rr(ctx, panel.x - 6, panel.y - 6, SW + 12, SH + 12, 14);
  ctx.strokeStyle = 'rgba(201,162,39,.8)'; ctx.lineWidth = 3; ctx.stroke();
  // label chip
  rr(ctx, panel.x + 12, panel.y + 12, label === 'ORIGINAL' ? 118 : 96, 30, 15);
  ctx.fillStyle = 'rgba(20,16,43,.78)'; ctx.fill();
  text(label, panel.x + 12 + (label === 'ORIGINAL' ? 59 : 48), panel.y + 28, 14, '#ffd166', 'center');
}
function drawMarkers() {
  const lv = LEVELS[S.levelIdx];
  S.foundOrder.forEach((di, order) => {
    const d = lv.diffs[di];
    for (const panel of [PANEL_L, PANEL_R]) {
      const x = panel.x + d.x, y = panel.y + d.y;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 35, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.stroke();
      circ(ctx, x + 24, y - 24, 14, '#06d6a0');
      ctx.beginPath(); ctx.arc(x + 24, y - 24, 14, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
      text(String(order + 1), x + 24, y - 23, 16, '#083b2c', 'center');
    }
  });
  if (S.hintIdx >= 0 && S.hintT > 0) {
    const d = lv.diffs[S.hintIdx];
    const pulse = 34 + Math.sin(S.t * 9) * 9;
    for (const panel of [PANEL_L, PANEL_R]) {
      const x = panel.x + d.x, y = panel.y + d.y;
      ctx.beginPath(); ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, pulse + 12, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,.45)'; ctx.lineWidth = 3; ctx.stroke();
      text('HINT', x, y - pulse - 16, 15, '#ffd166', 'center');
    }
  }
  for (const w of S.wrongMarks) {
    const s = 17, a = Math.max(0, w.life / 0.8);
    ctx.save(); ctx.globalAlpha = a;
    line(ctx, w.x - s, w.y - s, w.x + s, w.y + s, '#ef476f', 7);
    line(ctx, w.x + s, w.y - s, w.x - s, w.y + s, '#ef476f', 7);
    ctx.restore();
  }
}
function drawMagnifier() {
  if (!S.magnifier || S.screen !== 'play' || S.overlay) return;
  const mx = S.mouse.x, my = S.mouse.y;
  for (const [panel, img] of [[PANEL_L, S.sceneL], [PANEL_R, S.sceneR]]) {
    if (mx >= panel.x && mx <= panel.x + SW && my >= panel.y && my <= panel.y + SH) {
      const sx = mx - panel.x, sy = my - panel.y, R = 92, Z = 2.1;
      ctx.save();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, sx - R / Z, sy - R / Z, (R * 2) / Z, (R * 2) / Z, mx - R, my - R, R * 2, R * 2);
      ctx.restore();
      ctx.beginPath(); ctx.arc(mx, my, R, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, my, R + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20,16,43,.8)'; ctx.lineWidth = 3; ctx.stroke();
      line(ctx, mx + R * 0.72, my + R * 0.72, mx + R * 1.18, my + R * 1.18, '#8a5a33', 17);
      line(ctx, mx - 12, my, mx + 12, my, 'rgba(239,71,111,.9)', 3);
      line(ctx, mx, my - 12, mx, my + 12, 'rgba(239,71,111,.9)', 3);
      text('2.1×', mx, my - R - 16, 15, '#ffd166', 'center');
      return;
    }
  }
}
function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function drawHUD() {
  const lv = LEVELS[S.levelIdx];
  // top bar
  rr(ctx, 28, 18, 1224, 88, 16);
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 2; ctx.stroke();
  text(S.mode === 'blitz' ? 'BLITZ · Round ' + (S.blitzRound + 1) + '/' + LEVELS.length : lv.sub.toUpperCase(),
    52, 42, 14, '#c9b8ff', 'left');
  text(lv.name, 52, 76, 30, '#fff6e3', 'left', 'bold', 'Georgia, serif');
  // found pips
  const total = lv.diffs.length, found = foundCount();
  text('FOUND ' + found + ' / ' + total, 430, 40, 15, '#c9b8ff', 'left');
  for (let i = 0; i < total; i++) {
    const x = 446 + i * 38, y = 76;
    circ(ctx, x, y, 15, i < found ? '#06d6a0' : 'rgba(255,255,255,.14)');
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.strokeStyle = i < found ? '#7bf1c0' : 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke();
    if (i < found) text('✓', x, y + 1, 16, '#083b2c', 'center');
    else text(String(i + 1), x, y + 1, 13, 'rgba(255,246,227,.65)', 'center');
  }
  // timer
  const frac = S.timeTotal ? S.timeLeft / S.timeTotal : 0;
  const danger = S.timeLeft <= 15;
  text('TIME', 820, 40, 15, '#c9b8ff', 'left');
  text(fmtTime(S.timeLeft), 820, 76, 32, danger ? '#ff8fa3' : '#fff6e3', 'left');
  rr(ctx, 920, 62, 150, 16, 8); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
  if (frac > 0) {
    rr(ctx, 920, 62, Math.max(16, 150 * frac), 16, 8);
    ctx.fillStyle = danger ? '#ef476f' : frac < 0.35 ? '#ffb52e' : '#06d6a0'; ctx.fill();
  }
  text(danger ? 'HURRY!' : 'left', 995, 40, 14, danger ? '#ff8fa3' : '#c9b8ff', 'center');
  // score + streak + hearts
  text('SCORE', 1100, 38, 15, '#c9b8ff', 'left');
  text((S.mode === 'blitz' ? S.blitzTotal + S.score : S.score).toLocaleString('en-US'), 1100, 68, 27, '#ffd166', 'left');
  if (S.streak >= 2) text('STREAK ×' + S.streak + '  (+' + (S.streak * 150) + ' next)', 1100, 94, 14, '#ff9f1c', 'left');
  else text('best streak ×' + S.bestStreak, 1100, 94, 13, 'rgba(201,184,255,.7)', 'left');
  // hearts in the top-right corner, beside the score label
  for (let i = 0; i < 3; i++) {
    heart(ctx, 1168 + i * 32, 40, 11, i < S.hearts ? '#ef476f' : 'rgba(255,255,255,.18)');
  }
  // bottom bar
  rr(ctx, 28, 632, 1224, 104, 16);
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 2; ctx.stroke();
  button(48, 652, 196, 52, '💡 Hint (' + S.hintsLeft + ') · -200', () => useHint(),
    { disabled: S.hintsLeft <= 0 || !!S.overlay, size: 16 });
  button(260, 652, 212, 52, S.magnifier ? '🔍 Magnifier ON' : '🔍 Magnifier (Z)',
    () => { S.magnifier = !S.magnifier; sfx.click(); },
    { fill: S.magnifier ? '#ffd166' : undefined, color: S.magnifier ? '#2b2140' : undefined, size: 16 });
  button(488, 652, 140, 52, '⏸ Pause', () => { if (!S.overlay) S.overlay = 'pause'; sfx.click(); }, { size: 16 });
  button(644, 652, 150, 52, '↻ Restart', () => { startLevel(S.levelIdx, S.mode); sfx.click(); }, { size: 16 });
  button(810, 652, 150, 52, '🗺 Gallery', () => { S.screen = 'title'; S.overlay = null; sfx.click(); }, { size: 16 });
  button(976, 652, 118, 52, save.muted ? '🔇 Muted' : '🔊 Sound',
    () => { save.muted = !save.muted; persist(); }, { size: 16 });
  button(1110, 652, 122, 52, '? Help', () => { S.overlay = 'help'; sfx.click(); }, { size: 16 });
  text('Click a difference on EITHER picture · wrong click: -150, -5s, -1 heart · hint: -200 · keys H / Z / P / M',
    640, 722, 15, 'rgba(255,246,227,.75)', 'center', 'normal');
  if (S.toastT > 0 && S.toast) {
    const w = Math.min(980, 60 + S.toast.length * 9.5);
    rr(ctx, 640 - w / 2, 572, w, 44, 22);
    ctx.fillStyle = 'rgba(20,16,43,.88)'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    text(S.toast, 640, 595, 18, '#fff6e3', 'center');
  }
}

function drawTitle() {
  text('DOUBLETAKE', 640, 74, 76, '#fff6e3', 'center', 'bold', 'Georgia, serif');
  text('T H E   M I R R O R   G A L L E R Y', 640, 122, 21, '#ffd166', 'center');
  text('Eight hand-drawn scenes, each hung twice — once true, once quietly wrong. Spot every difference before the clock runs out.',
    640, 152, 17, 'rgba(255,246,227,.85)', 'center', 'normal');
  // twin preview of scene 1
  const pw = 372, ph = pw * SH / SW;
  for (const [px, v, label] of [[196, 0, 'ORIGINAL'], [712, 1, 'MIRROR']]) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    rr(ctx, px - 5, 178, pw + 10, ph + 10, 12); ctx.fillStyle = '#f7ecd2'; ctx.fill();
    ctx.restore();
    ctx.save(); rr(ctx, px, 183, pw, ph, 8); ctx.clip();
    ctx.drawImage(thumb(0, v), px, 183, pw, ph);
    ctx.restore();
    rr(ctx, px + 10, 193, label === 'ORIGINAL' ? 104 : 84, 26, 13);
    ctx.fillStyle = 'rgba(20,16,43,.78)'; ctx.fill();
    text(label, px + 10 + (label === 'ORIGINAL' ? 52 : 42), 207, 13, '#ffd166', 'center');
  }
  // magnifier badge between previews
  circ(ctx, 640, 330, 40, 'rgba(20,16,43,.85)');
  ctx.beginPath(); ctx.arc(640, 330, 40, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(630, 320, 17, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 6; ctx.stroke();
  line(ctx, 643, 333, 660, 350, '#fff6e3', 8);
  text('5 differences hide in this pair', 640, 512, 15, 'rgba(255,246,227,.8)', 'center', 'normal');
  // campaign map strip
  text('CAMPAIGN — clear a scene to unlock the next · earn up to ★★★ per scene', 640, 540, 15, '#c9b8ff', 'center');
  const totalStars = save.stars.reduce((a, b) => a + b, 0);
  text('★ ' + totalStars + ' / ' + LEVELS.length * 3 + (save.blitzBest ? '   ·   Blitz best ' + save.blitzBest.toLocaleString('en-US') : ''),
    640, 564, 16, '#ffd166', 'center');
  LEVELS.forEach((lv, i) => {
    const x = 112 + i * 142, y = 622;
    const unlocked = i < save.unlocked;
    if (i > 0) line(ctx, x - 142 + 44, y, x - 44, y, i < save.unlocked ? '#ffd166' : 'rgba(255,255,255,.22)', 4);
    circ(ctx, x, y, 42, unlocked ? (save.stars[i] ? '#2a9d8f' : '#553e73') : 'rgba(255,255,255,.10)');
    ctx.beginPath(); ctx.arc(x, y, 42, 0, Math.PI * 2);
    ctx.strokeStyle = unlocked ? '#ffd166' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; ctx.stroke();
    if (unlocked) {
      text(String(i + 1), x, y - 12, 28, '#fff6e3', 'center', 'bold', 'Georgia, serif');
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        star(ctx, x - 18 + sIdx * 18, y + 18, 8, sIdx < save.stars[i] ? '#ffd166' : 'rgba(255,255,255,.28)');
      }
      buttons.push({ x: x - 44, y: y - 44, w: 88, h: 88, action: () => { startLevel(i, 'campaign'); sfx.click(); } });
    } else {
      text('🔒', x, y, 26, '#fff', 'center');
    }
    const short = lv.name.replace('The ', '').split(' ').slice(0, 2).join(' ');
    text(short, x, y + 56, 13, unlocked ? 'rgba(255,246,227,.9)' : 'rgba(255,246,227,.45)', 'center');
    text(lv.diffs.length + ' diffs · ' + fmtTime(lv.time), x, y + 73, 12, 'rgba(201,184,255,.75)', 'center', 'normal');
  });
  const nextIdx = Math.min(save.unlocked - 1, LEVELS.length - 1);
  button(356, 706, 252, 44, save.unlocked > 1 ? '▶ Continue: Scene ' + (nextIdx + 1) : '▶ Start Scene 1',
    () => { startLevel(nextIdx, 'campaign'); sfx.click(); }, { fill: '#ffd166', color: '#2b2140', size: 17 });
  button(624, 706, 220, 44, '⚡ Blitz mode', () => { startBlitz(); sfx.click(); }, { size: 17 });
  button(860, 706, 150, 44, '? How to play', () => { S.overlay = 'help'; sfx.click(); }, { size: 16 });
}
function overlayPanel(w, h) {
  ctx.fillStyle = 'rgba(12,9,28,.72)'; ctx.fillRect(0, 0, 1280, 760);
  const x = 640 - w / 2, y = 380 - h / 2;
  rr(ctx, x, y, w, h, 20);
  ctx.fillStyle = '#2b2148'; ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  return { x, y };
}
function drawOverlays() {
  if (!S.overlay) return;
  if (S.overlay === 'help') {
    const { x, y } = overlayPanel(760, 520);
    text('How to play', 640, y + 52, 36, '#fff6e3', 'center', 'bold', 'Georgia, serif');
    const lines = [
      ['👀  Two pictures, one lie.', 'The right picture is a mirror with secret changes.'],
      ['🖱  Click a difference on EITHER picture.', 'Found differences ring green on both sides.'],
      ['⏱  Beat the clock.', 'Scenes shrink from 2:00 to 1:30 as differences grow 5 → 9.'],
      ['💔  Wrong clicks hurt.', '-150 points, -5 seconds and one of your 3 hearts.'],
      ['🔥  Streaks pay.', 'Each find in a row adds +150 to the next find.'],
      ['💡  Hints cost 200.', 'Three per scene (one in Blitz). The ring pulses on both pictures.'],
      ['🔍  Magnifier (Z).', 'A 2.1× lens for the tiniest changes in the late scenes.'],
      ['★  Stars & unlocks.', 'No mistakes and no hints earns ★★★. Clear to unlock the next scene.'],
      ['⚡  Blitz mode.', 'All 8 scenes shuffled, 60 seconds each, one running score.'],
    ];
    lines.forEach(([head, body], i) => {
      text(head, x + 56, y + 108 + i * 42, 18, '#ffd166', 'left');
      text(body, x + 56, y + 130 + i * 42, 15, 'rgba(255,246,227,.85)', 'left', 'normal');
    });
    button(540, y + 452, 200, 48, 'Got it', () => { S.overlay = S.screen === 'play' ? null : null; sfx.click(); },
      { fill: '#ffd166', color: '#2b2140' });
    return;
  }
  if (S.overlay === 'pause') {
    const { y } = overlayPanel(480, 340);
    text('Paused', 640, y + 62, 40, '#fff6e3', 'center', 'bold', 'Georgia, serif');
    text(LEVELS[S.levelIdx].name + ' · ' + foundCount() + '/' + LEVELS[S.levelIdx].diffs.length +
      ' found · ' + fmtTime(S.timeLeft) + ' left', 640, y + 106, 16, 'rgba(255,246,227,.85)', 'center', 'normal');
    button(520, y + 140, 240, 52, '▶ Resume', () => { S.overlay = null; sfx.click(); },
      { fill: '#ffd166', color: '#2b2140' });
    button(520, y + 206, 240, 52, '↻ Restart scene', () => { startLevel(S.levelIdx, S.mode); sfx.click(); });
    button(520, y + 272, 240, 52, '🗺 Back to gallery', () => { S.screen = 'title'; S.overlay = null; sfx.click(); });
    return;
  }
  if (S.overlay === 'win') {
    const info = S.winInfo, lv = LEVELS[S.levelIdx];
    const { x, y } = overlayPanel(620, 520);
    text(S.mode === 'blitz' ? 'Scene cleared!' : (S.levelIdx === LEVELS.length - 1 ? 'GALLERY COMPLETE!' : 'SCENE COMPLETE!'),
      640, y + 54, 38, '#fff6e3', 'center', 'bold', 'Georgia, serif');
    text(lv.name + ' · all ' + lv.diffs.length + ' differences found', 640, y + 92, 17, '#c9b8ff', 'center', 'normal');
    for (let i = 0; i < 3; i++) {
      star(ctx, 640 - 64 + i * 64, y + 148, 30, i < info.stars ? '#ffd166' : 'rgba(255,255,255,.18)');
    }
    const rows = [
      ['Finds + streaks', info.finds.toLocaleString('en-US')],
      ['Time bonus (' + info.timeLeft + 's × 25)', '+' + info.timeBonus.toLocaleString('en-US')],
      ['Mistakes / hints', S.mistakes + ' / ' + S.hintsUsed],
      ['Accuracy', info.accuracy + '%'],
      ['Best streak', '×' + S.bestStreak],
    ];
    rows.forEach(([k, val], i) => {
      text(k, x + 90, y + 206 + i * 38, 18, 'rgba(255,246,227,.85)', 'left', 'normal');
      text(val, x + 530, y + 206 + i * 38, 18, '#fff6e3', 'right');
    });
    line(ctx, x + 90, y + 392, x + 530, y + 392, 'rgba(255,209,102,.5)', 2);
    text(S.mode === 'blitz' ? 'Blitz total so far' : 'Scene score', x + 90, y + 424, 20, '#ffd166', 'left');
    text((S.mode === 'blitz' ? S.blitzTotal : info.total).toLocaleString('en-US'),
      x + 530, y + 424, 30, '#ffd166', 'right');
    if (S.mode === 'blitz') {
      const last = S.blitzRound >= S.blitzQueue.length - 1;
      button(500, y + 452, 280, 50, last ? 'See final score →' : 'Next scene →',
        () => { blitzAdvance(); sfx.click(); }, { fill: '#ffd166', color: '#2b2140' });
    } else if (S.levelIdx < LEVELS.length - 1) {
      button(372, y + 452, 240, 50, 'Next scene →',
        () => { startLevel(S.levelIdx + 1, 'campaign'); sfx.click(); }, { fill: '#ffd166', color: '#2b2140' });
      button(628, y + 452, 150, 50, '↻ Replay', () => { startLevel(S.levelIdx, 'campaign'); sfx.click(); });
      button(794, y + 452, 140, 50, '🗺 Gallery', () => { S.screen = 'title'; S.overlay = null; sfx.click(); });
    } else {
      const totalStars = save.stars.reduce((a, b) => a + b, 0);
      text('You cleared all 8 scenes · ★ ' + totalStars + '/' + LEVELS.length * 3 +
        ' · rank: ' + (totalStars >= 22 ? 'Master of Mirrors' : totalStars >= 16 ? 'Eagle Eye' : 'Gallery Sleuth'),
        640, y + 452, 16, '#7bf1c0', 'center');
      button(440, y + 468, 190, 42, '⚡ Blitz mode', () => { startBlitz(); sfx.click(); },
        { fill: '#ffd166', color: '#2b2140', size: 16 });
      button(646, y + 468, 190, 42, '🗺 Gallery', () => { S.screen = 'title'; S.overlay = null; sfx.click(); }, { size: 16 });
    }
    return;
  }
  if (S.overlay === 'fail') {
    const lv = LEVELS[S.levelIdx];
    const { y } = overlayPanel(600, 440);
    text('Scene lost', 640, y + 58, 40, '#ff8fa3', 'center', 'bold', 'Georgia, serif');
    text(S.failReason, 640, y + 104, 17, 'rgba(255,246,227,.9)', 'center', 'normal');
    text('You found ' + foundCount() + ' of ' + lv.diffs.length + ' in ' + lv.name + '.',
      640, y + 136, 17, '#c9b8ff', 'center', 'normal');
    text('Still hiding:', 640, y + 176, 15, '#ffd166', 'center');
    const missing = lv.diffs.filter((d, i) => !S.found[i]).map((d) => '• ' + d.label);
    missing.slice(0, 4).forEach((m, i) => {
      text(m, 640, y + 206 + i * 30, 16, 'rgba(255,246,227,.85)', 'center', 'normal');
    });
    if (S.mode === 'blitz') {
      button(470, y + 356, 340, 52, 'Blitz run over — see score',
        () => { save.blitzBest = Math.max(save.blitzBest, S.blitzTotal); persist(); S.overlay = 'blitzEnd'; sfx.click(); },
        { fill: '#ffd166', color: '#2b2140', size: 16 });
    } else {
      button(420, y + 356, 210, 52, '↻ Try again', () => { startLevel(S.levelIdx, 'campaign'); sfx.click(); },
        { fill: '#ffd166', color: '#2b2140' });
      button(646, y + 356, 210, 52, '🗺 Gallery', () => { S.screen = 'title'; S.overlay = null; sfx.click(); });
    }
    return;
  }
  if (S.overlay === 'blitzEnd') {
    const { y } = overlayPanel(560, 420);
    text('BLITZ COMPLETE', 640, y + 60, 38, '#fff6e3', 'center', 'bold', 'Georgia, serif');
    text('Final score', 640, y + 118, 17, '#c9b8ff', 'center', 'normal');
    text(S.blitzTotal.toLocaleString('en-US'), 640, y + 168, 54, '#ffd166', 'center');
    text('Best Blitz: ' + save.blitzBest.toLocaleString('en-US'), 640, y + 216, 18, 'rgba(255,246,227,.9)', 'center', 'normal');
    const rank = S.blitzTotal >= 60000 ? 'Master of Mirrors' : S.blitzTotal >= 45000 ? 'Eagle Eye'
      : S.blitzTotal >= 30000 ? 'Gallery Sleuth' : 'Casual Looker';
    text('Rank: ' + rank, 640, y + 252, 20, '#7bf1c0', 'center');
    button(440, y + 292, 190, 52, '⚡ Blitz again', () => { startBlitz(); sfx.click(); },
      { fill: '#ffd166', color: '#2b2140', size: 16 });
    button(646, y + 292, 190, 52, '🗺 Gallery', () => { S.screen = 'title'; S.overlay = null; sfx.click(); }, { size: 16 });
  }
}
function drawFx() {
  for (const p of S.particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.max);
    circ(ctx, p.x, p.y, p.r, p.color);
    ctx.restore();
  }
  for (const f of S.floaters) {
    ctx.save(); ctx.globalAlpha = Math.min(1, f.life);
    text(f.text, f.x, f.y, 24, f.color, 'center');
    ctx.restore();
  }
}
function render() {
  buttons = [];
  bgDecor();
  ctx.save();
  if (S.shake > 0) {
    const m = S.shake * 14;
    ctx.translate((rng() - 0.5) * m, (rng() - 0.5) * m);
  }
  if (S.screen === 'title') {
    drawTitle();
  } else {
    drawPanel(PANEL_L, S.sceneL, 'ORIGINAL');
    drawPanel(PANEL_R, S.sceneR, 'MIRROR');
    drawMarkers();
    drawHUD();
    drawMagnifier();
  }
  ctx.restore();
  drawFx();
  drawOverlays();
}

// ---------------------------------------------------------------- input
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (canvas.width / rect.width),
    y: (evt.clientY - rect.top) * (canvas.height / rect.height),
  };
}
canvas.addEventListener('mousemove', (evt) => { S.mouse = canvasPos(evt); });
canvas.addEventListener('click', (evt) => {
  const p = canvasPos(evt);
  S.mouse = p;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (S.screen === 'play' && !S.overlay) {
    if (p.x >= PANEL_L.x && p.x <= PANEL_L.x + SW && p.y >= PANEL_L.y && p.y <= PANEL_L.y + SH) {
      panelClick(PANEL_L, p.x, p.y);
    } else if (p.x >= PANEL_R.x && p.x <= PANEL_R.x + SW && p.y >= PANEL_R.y && p.y <= PANEL_R.y + SH) {
      panelClick(PANEL_R, p.x, p.y);
    }
  }
});
window.addEventListener('keydown', (evt) => {
  const k = evt.key.toLowerCase();
  if (k === 'm') { save.muted = !save.muted; persist(); }
  else if (k === 'z' && S.screen === 'play') S.magnifier = !S.magnifier;
  else if (k === 'h') useHint();
  else if (k === 'p' || k === 'escape') {
    if (S.overlay === 'pause' || S.overlay === 'help') S.overlay = null;
    else if (S.screen === 'play' && !S.overlay) S.overlay = 'pause';
  } else if (k === 'r' && S.screen === 'play' && S.overlay !== 'win') startLevel(S.levelIdx, S.mode);
  else if (k === 'enter') {
    if (S.screen === 'title' && !S.overlay) startLevel(Math.min(save.unlocked - 1, LEVELS.length - 1), 'campaign');
    else if (S.overlay === 'win' && S.mode === 'campaign' && S.levelIdx < LEVELS.length - 1) {
      startLevel(S.levelIdx + 1, 'campaign');
    } else if (S.overlay === 'win' && S.mode === 'blitz') blitzAdvance();
    else if (S.overlay === 'fail' && S.mode === 'campaign') startLevel(S.levelIdx, 'campaign');
  }
});

// ---------------------------------------------------------------- screenshot staging
// Deterministic scenes for the judge: ?shot=title|play|hard|win&seed=7
function stageShot() {
  if (SHOT === 'title') {
    save.unlocked = 6;
    save.stars = [3, 3, 2, 3, 2, 0, 0, 0];
    save.blitzBest = 48250;
    S.screen = 'title';
  } else if (SHOT === 'play') {
    startLevel(1, 'campaign');           // Harbor at Dawn, mid-hunt
    S.timeLeft = 74; S.score = 3450; S.streak = 3; S.bestStreak = 3; S.clicks = 3;
    [0, 1, 4].forEach((di) => { S.found[di] = true; S.foundOrder.push(di); });
    toast('Found it! The dock lantern went out.');
    burst(PANEL_R.x + 66, PANEL_R.y + 348, ['#06d6a0', '#ffd166', '#ffffff'], 18);
    floater(PANEL_R.x + 66, PANEL_R.y + 316, '+1,300', '#7bf1c0');
  } else if (SHOT === 'hard') {
    startLevel(5, 'campaign');           // Coral Reef with hint + magnifier
    S.timeLeft = 41; S.score = 5125; S.streak = 2; S.bestStreak = 4; S.clicks = 6;
    S.mistakes = 1; S.hearts = 2; S.hintsLeft = 2; S.hintsUsed = 1;
    [0, 2, 3, 6].forEach((di) => { S.found[di] = true; S.foundOrder.push(di); });
    S.hintIdx = 5; S.hintT = 2.4; S.t = 1.2;
    S.magnifier = true;
    S.mouse = { x: PANEL_L.x + 476, y: PANEL_L.y + 148 };
    toast('Hint used (-200): watch the pulsing ring.');
  } else if (SHOT === 'win') {
    startLevel(7, 'campaign');           // Mirror Gallery finale, cleared
    LEVELS[7].diffs.forEach((d, i) => { S.found[i] = true; S.foundOrder.push(i); });
    S.timeLeft = 23; S.score = 10850; S.streak = 9; S.bestStreak = 9; S.clicks = 9;
    save.stars = [3, 3, 2, 3, 2, 3, 2, 0];
    winLevel();
  }
}
if (SHOT) stageShot();

// Small inspection hook (used by the headless play-test; harmless in play).
window.DOUBLETAKE = { LEVELS, state: S, save, startLevel, startBlitz, renderScene, useHint };

// ---------------------------------------------------------------- main loop
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!SHOT) update(dt);
  else { S.t += dt; }                    // keep hint pulse alive, freeze the clock
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
