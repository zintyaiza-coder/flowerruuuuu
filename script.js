const canvas = document.getElementById('pixel-canvas');
const ctx = canvas.getContext('2d');
const musicBtn = document.getElementById('music-btn');
const resetBtn = document.getElementById('reset-btn');
const nextMsgBtn = document.getElementById('next-msg-btn');
const endingNoteEl = document.getElementById('ending-note');
const endingBodyEl = document.getElementById('ending-body');
const bgMusic = document.getElementById('bg-music');

// Grid lebih rapat agar bunga & objek jauh lebih besar dan jelas (3:4)
const VW = 112;
const VH = 156;
canvas.width = VW;
canvas.height = VH;
ctx.imageSmoothingEnabled = false;

const CX = 56;
const CY = 78;
const STEM_BASE = 146;

// Ganjil (13) -> kelopak terakhir selalu jatuh di BOLEH CAPEK
const PETAL_COUNT = 13;

const ENDING_MESSAGES = [
  'Boleh capek, asal jangan nyerah. Istirahat sebentar bukan berarti kamu kalah atau malas.',
  'Nggak apa-apa kalau hari ini cuma sanggup jalan pelan. Yang penting kamu masih di sini.',
  'Kalau kepalanya udah penuh, tutup dulu sebentar. Aku selalu dukung dan bangga sama kamu.'
];

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

const FONT_3X5 = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  E: ['111', '100', '110', '100', '111'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  ' ': ['000', '000', '000', '000', '000']
};

let tick = 0;
let petals = [];
let fallingPetals = [];
let hearts = [];
let clouds = [];
let stars = [];
let currentText = '';
let isFinished = false;
let musicStarted = false;
let msgIdx = 0;
let typeTimer = null;
let noteTimer = null;

function px(x, y, w, h, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  ctx.globalAlpha = 1;
}

function drawBitmapText(text, y, scale = 2, fill = '#ffbfd9', outline = '#181333') {
  const spacing = 1;
  const totalW = text.length * (3 + spacing) * scale - spacing * scale;
  let cursorX = Math.round((VW - totalW) / 2);

  for (const ch of text) {
    const glyph = FONT_3X5[ch] || FONT_3X5[' '];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (glyph[r][c] === '1') {
          const x = cursorX + c * scale;
          const pyY = y + r * scale;
          px(x - 1, pyY, scale + 2, scale, outline);
          px(x, pyY - 1, scale, scale + 2, outline);
          px(x, pyY, scale, scale, fill);
        }
      }
    }
    cursorX += (3 + spacing) * scale;
  }
}

function syncMusicBtn() {
  musicBtn.textContent = bgMusic && !bgMusic.paused ? 'Musik: On' : 'Musik: Off';
}

function playMusic() {
  if (!bgMusic || !bgMusic.paused) return;
  bgMusic.play().then(() => {
    musicStarted = true;
    syncMusicBtn();
  }).catch(() => {});
}

musicBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!bgMusic) return;
  if (bgMusic.paused) playMusic();
  else {
    bgMusic.pause();
    syncMusicBtn();
  }
});

function clearTimers() {
  if (typeTimer) clearInterval(typeTimer);
  if (noteTimer) clearTimeout(noteTimer);
  typeTimer = null;
  noteTimer = null;
}

function typeEndingMessage(text) {
  clearTimers();
  endingBodyEl.textContent = '';
  endingNoteEl.classList.remove('hidden');
  requestAnimationFrame(() => endingNoteEl.classList.add('show'));

  let i = 0;
  typeTimer = setInterval(() => {
    i++;
    endingBodyEl.textContent = text.slice(0, i);
    if (i >= text.length) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
  }, 30);
}

nextMsgBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  msgIdx = (msgIdx + 1) % ENDING_MESSAGES.length;
  typeEndingMessage(ENDING_MESSAGES[msgIdx]);
});

resetBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  initGame();
});

function initEnvironment() {
  stars = Array.from({ length: 28 }, () => ({
    x: Math.floor(Math.random() * VW),
    y: Math.floor(Math.random() * 88),
    phase: Math.random() * Math.PI * 2,
    speed: 0.03 + Math.random() * 0.04
  }));

  clouds = [
    { x: 8, y: 30, w: 22, speed: 0.05 },
    { x: 70, y: 48, w: 18, speed: 0.035 },
    { x: -28, y: 40, w: 20, speed: 0.045 }
  ];
}

function initGame() {
  clearTimers();
  petals = [];
  fallingPetals = [];
  hearts = [];
  currentText = '';
  isFinished = false;
  resetBtn.classList.add('hidden');
  endingNoteEl.classList.remove('show');
  endingNoteEl.classList.add('hidden');
  endingBodyEl.textContent = '';

  for (let i = 0; i < PETAL_COUNT; i++) {
    const angle = (Math.PI * 2 * i) / PETAL_COUNT - Math.PI / 2;
    petals.push({ id: i, angle, alive: true });
  }
}

function spawnHeart(spread = 22) {
  hearts.push({
    x: CX + (Math.random() - 0.5) * spread,
    y: CY - 4 + (Math.random() - 0.5) * 12,
    vy: -(0.34 + Math.random() * 0.36),
    phase: Math.random() * Math.PI * 2,
    tone: Math.random() > 0.35 ? '#ff5d8f' : '#ff9ebb',
    scale: Math.random() > 0.55 ? 2 : 1,
    age: 0
  });
}

function pluckPetal(petal) {
  if (!petal || !petal.alive || isFinished) return;
  if (!musicStarted) playMusic();

  petal.alive = false;
  const remaining = petals.filter(p => p.alive).length;
  const step = PETAL_COUNT - 1 - remaining;

  const dirX = Math.cos(petal.angle);
  const dirY = Math.sin(petal.angle);
  fallingPetals.push({
    x: CX + dirX * 22,
    y: CY + dirY * 22,
    vx: dirX * 0.8 + 0.25,
    vy: dirY * 0.55 - 0.2,
    angle: petal.angle,
    va: (dirX >= 0 ? 1 : -1) * 0.075,
    phase: Math.random() * Math.PI * 2,
    life: 1
  });

  if (remaining === 0) {
    currentText = 'BOLEH CAPEK';
    isFinished = true;
    resetBtn.classList.remove('hidden');
    for (let i = 0; i < 14; i++) spawnHeart(30);
    noteTimer = setTimeout(() => {
      typeEndingMessage(ENDING_MESSAGES[msgIdx]);
    }, 650);
  } else {
    currentText = step % 2 === 0 ? 'BOLEH CAPEK' : 'GA BOLEH CAPEK';
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (isFinished) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VW;
  const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VH;

  let best = null;
  let bestDist = 24;
  for (const p of petals) {
    if (!p.alive) continue;
    const hx = CX + Math.cos(p.angle) * 26;
    const hy = CY + Math.sin(p.angle) * 26;
    const d = Math.hypot(x - hx, y - hy);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best && Math.hypot(x - CX, y - CY) < 46) {
    best = petals.find(p => p.alive);
  }
  if (best) pluckPetal(best);
});

function drawDitheredSky() {
  const stops = ['#10183c', '#1a275e', '#293c82', '#3c539e', '#2d407c'];
  const skyH = 114;

  for (let y = 0; y < skyH; y += 2) {
    const pos = (y / skyH) * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(pos));
    const frac = pos - idx;
    const cA = stops[idx];
    const cB = stops[idx + 1];

    for (let x = 0; x < VW; x += 2) {
      const bayer = BAYER_4X4[(y >> 1) & 3][(x >> 1) & 3] / 16;
      px(x, y, 2, 2, frac > bayer ? cB : cA);
    }
  }

  const mx = 88;
  const my = 28;
  for (let r = 20; r >= 8; r -= 3) {
    px(mx - r, my - r, r * 2, r * 2, '#9ec5ff', 0.035);
  }

  for (let dy = -9; dy <= 9; dy++) {
    for (let dx = -9; dx <= 9; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= 82) {
        let col = '#fff8dc';
        if (d2 >= 66) col = '#465d9c';
        else if (dx + dy > 5) col = '#d7cfa8';
        px(mx + dx, my + dy, 1, 1, col);
      }
    }
  }

  for (const s of stars) {
    const v = Math.sin(tick * s.speed + s.phase);
    if (v > -0.25) {
      px(s.x, s.y, 1, 1, v > 0.72 ? '#ffffff' : '#9fb8f2');
      if (v > 0.85) {
        px(s.x - 1, s.y, 1, 1, '#dce8ff', 0.7);
        px(s.x + 1, s.y, 1, 1, '#dce8ff', 0.7);
      }
    }
  }

  for (const c of clouds) {
    c.x += c.speed;
    if (c.x > VW + 12) c.x = -c.w - 10;
    const x = Math.round(c.x);
    const y = Math.round(c.y);
    px(x + 2, y - 2, c.w - 4, 2, '#5e76b8', 0.45);
    px(x, y, c.w, 3, '#7b94d6', 0.52);
    px(x + 1, y + 3, c.w - 2, 2, '#3b4e87', 0.5);
  }
}

function drawHillsAndGrass() {
  for (let x = 0; x < VW; x++) {
    const h1 = Math.round(108 + Math.sin(x * 0.055) * 8 + Math.cos(x * 0.11) * 3);
    px(x, h1, 1, VH - h1, '#263975');
  }

  for (let x = 0; x < VW; x++) {
    const h2 = Math.round(124 + Math.cos(x * 0.065 + 0.8) * 6 + Math.sin(x * 0.03) * 3);
    px(x, h2, 1, VH - h2, '#17254d');
    if (x % 3 === 0) px(x, h2, 1, 1, '#2f4b8c');
  }

  const sway = Math.round(Math.sin(tick * 0.06) * 2);
  for (let x = 1; x < VW; x += 3) {
    const h = 5 + ((x * 7) % 6);
    const tipX = x + Math.round((sway * h) / 8);
    px(x, STEM_BASE - h, 1, h + 14, '#1a5c38');
    px(tipX, STEM_BASE - h, 1, 2, '#38b567');
  }
}

function drawDaisyPetal(angle, dist = 0, xOverride = null, yOverride = null, alpha = 1) {
  ctx.save();
  const baseX = xOverride !== null ? xOverride : CX + Math.cos(angle) * dist;
  const baseY = yOverride !== null ? yOverride : CY + Math.sin(angle) * dist;
  ctx.translate(Math.round(baseX), Math.round(baseY));
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  px(8, -7, 25, 14, '#161d42');
  px(7, -6, 27, 12, '#161d42');
  px(9, -5, 23, 10, '#f2f7ff');
  px(21, -5, 11, 10, '#c3d5ef');
  px(9, 2, 21, 3, '#dae6f7');
  px(10, -5, 11, 2, '#ffffff');
  ctx.restore();
}

function drawFlower() {
  const sway = Math.round(Math.sin(tick * 0.045) * 2);

  for (let y = CY + 10; y <= STEM_BASE; y++) {
    const t = (y - CY) / (STEM_BASE - CY);
    const sx = CX + Math.round(Math.sin(t * Math.PI) * sway);
    px(sx - 4, y, 1, 1, '#103320');
    px(sx + 3, y, 1, 1, '#103320');
    px(sx - 3, y, 3, 1, '#2da85f');
    px(sx, y, 3, 1, '#1c7340');
    px(sx - 2, y, 1, 1, '#54d984');
  }

  const leafY = 119;
  px(CX - 28 + sway, leafY, 23, 8, '#103320');
  px(CX - 26 + sway, leafY + 1, 19, 6, '#238c4c');
  px(CX - 22 + sway, leafY + 1, 12, 2, '#4fd47e');

  px(CX + 5 + sway, leafY - 9, 23, 8, '#103320');
  px(CX + 7 + sway, leafY - 8, 19, 6, '#238c4c');
  px(CX + 11 + sway, leafY - 8, 12, 2, '#4fd47e');

  for (const p of petals) {
    if (!p.alive) continue;
    const jitter = Math.sin(tick * 0.045 + p.id) * 0.025;
    drawDaisyPetal(p.angle + jitter, 2);
  }

  for (let dy = -13; dy <= 13; dy++) {
    for (let dx = -13; dx <= 13; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= 172) {
        let col = '#f6b93b';
        if (d2 >= 145) col = '#161d42';
        else if ((dx + dy) % 2 === 0 && d2 > 36) col = '#d97a1e';
        else if (dx < -4 && dy < -4) col = '#fff3a1';
        px(CX + dx, CY + dy, 1, 1, col);
      }
    }
  }
}

function drawHeartSprite(x, y, color, scale = 1, alpha = 1) {
  const sprite = [
    '.11.11.',
    '1211111',
    '1111111',
    '.11111.',
    '..111..',
    '...1...'
  ];
  const sx = Math.round(x) - 3 * scale;
  const sy = Math.round(y) - 3 * scale;

  for (let r = 0; r < sprite.length; r++) {
    for (let c = 0; c < sprite[r].length; c++) {
      if (sprite[r][c] !== '.') {
        px(sx + c * scale - 1, sy + r * scale, scale + 2, scale, '#261028', alpha * 0.75);
        px(sx + c * scale, sy + r * scale - 1, scale, scale + 2, '#261028', alpha * 0.75);
      }
    }
  }
  for (let r = 0; r < sprite.length; r++) {
    for (let c = 0; c < sprite[r].length; c++) {
      const ch = sprite[r][c];
      if (ch === '1') px(sx + c * scale, sy + r * scale, scale, scale, color, alpha);
      if (ch === '2') px(sx + c * scale, sy + r * scale, scale, scale, '#ffd9e8', alpha);
    }
  }
}

function updateAndDrawEffects() {
  for (let i = fallingPetals.length - 1; i >= 0; i--) {
    const p = fallingPetals[i];
    p.x += p.vx + Math.sin(tick * 0.09 + p.phase) * 0.35;
    p.y += p.vy;
    p.vy = Math.min(p.vy + 0.032, 1.5);
    p.vx *= 0.99;
    p.angle += p.va;
    if (p.y > STEM_BASE - 4) p.life -= 0.04;

    drawDaisyPetal(p.angle, 0, p.x, p.y, Math.max(0, p.life));
    if (p.life <= 0 || p.y > VH + 18) fallingPetals.splice(i, 1);
  }

  if (isFinished && hearts.length < 24 && tick % 9 === 0) {
    spawnHeart(30);
  }

  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.age++;
    h.x += Math.sin(tick * 0.06 + h.phase) * 0.35;
    h.y += h.vy;
    const alpha = h.y < 32 ? Math.max(0, (h.y - 12) / 20) : 1;
    drawHeartSprite(h.x, h.y, h.tone, h.scale, alpha);
    if (h.y < 12) hearts.splice(i, 1);
  }
}

function loop() {
  tick++;
  drawDitheredSky();
  drawHillsAndGrass();
  drawFlower();
  updateAndDrawEffects();

  if (currentText) {
    const scale = currentText.length > 10 ? 2 : 2;
    const color = currentText === 'BOLEH CAPEK' ? '#ffbfd9' : '#b7cbfa';
    drawBitmapText(currentText, 9, scale, color, '#181333');
  }
  requestAnimationFrame(loop);
}

initEnvironment();
initGame();
syncMusicBtn();
loop();
