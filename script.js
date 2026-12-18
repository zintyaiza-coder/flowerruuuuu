const canvas = document.getElementById('pixel-canvas');
const ctx = canvas.getContext('2d');
const musicBtn = document.getElementById('music-btn');
const resetBtn = document.getElementById('reset-btn');
const endingNoteEl = document.getElementById('ending-note');
const endingBodyEl = document.getElementById('ending-body');
const bgMusic = document.getElementById('bg-music');

// Ganjil (7) agar kelopak terakhir selalu jatuh di BOLEH CAPEK
const PETAL_COUNT = 7;

const ENDING_MESSAGES = [
  'Boleh capek, asal jangan nyerah. Istirahat sebentar bukan berarti kamu kalah atau malas.',
  'Kalau hari ini terasa berat, tarik napas dulu. Kamu nggak harus selalu kuat setiap jam.',
  'Pelan-pelan aja ya—aku selalu di sini, bangga sama usaha kecil yang udah kamu lewatin.'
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

let viewW = 180;
let viewH = 270;
let cx = 90;
let cy = 134;
let stemBase = 236;
let pixelScale = 3;

let tick = 0;
let petals = [];
let fallingPetals = [];
let risingHearts = [];
let miniFlowers = [];
let currentText = '';
let isFinished = false;
let musicStarted = false;
let noteTimer = null;
let typewriterTimer = null;
let messageIndex = 0;

function px(x, y, w, h, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  ctx.globalAlpha = 1;
}

function resizeCanvas() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isPortrait = h >= w;

  // Virtual pixel grid otomatis mengikuti rasio layar HP vs laptop
  viewH = 270;
  viewW = Math.max(150, Math.min(340, Math.round((w / Math.max(1, h)) * viewH)));

  canvas.width = viewW;
  canvas.height = viewH;
  ctx.imageSmoothingEnabled = false;

  pixelScale = isPortrait ? 3 : 4;
  cx = Math.round(viewW * 0.5);
  cy = Math.round(viewH * (isPortrait ? 0.48 : 0.46));
  stemBase = Math.round(viewH * (isPortrait ? 0.84 : 0.86));

  for (const p of petals) {
    if (p.alive) {
      p.x = cx + Math.cos(p.angle) * 6;
      p.y = cy + Math.sin(p.angle) * 6;
    }
  }
}

function drawBitmapText(text, y, scale = 3, color = '#ffd6e7', shadow = '#23133b') {
  const spacing = 1;
  const totalW = text.length * (3 + spacing) * scale - spacing * scale;
  let startX = Math.round((viewW - totalW) / 2);

  for (const ch of text) {
    const glyph = FONT_3X5[ch] || FONT_3X5[' '];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (glyph[r][c] === '1') {
          px(startX + c * scale + 1, y + r * scale + 1, scale, scale, shadow);
          px(startX + c * scale, y + r * scale, scale, scale, color);
        }
      }
    }
    startX += (3 + spacing) * scale;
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

resetBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  initGame();
});

function clearEndingTimers() {
  if (noteTimer) clearTimeout(noteTimer);
  if (typewriterTimer) clearInterval(typewriterTimer);
  noteTimer = null;
  typewriterTimer = null;
}

function startEndingMessage() {
  clearEndingTimers();
  const fullText = ENDING_MESSAGES[messageIndex % ENDING_MESSAGES.length];
  messageIndex++;

  endingBodyEl.textContent = '';
  endingNoteEl.classList.remove('hidden');
  requestAnimationFrame(() => endingNoteEl.classList.add('show'));

  let idx = 0;
  typewriterTimer = setInterval(() => {
    idx++;
    endingBodyEl.textContent = fullText.slice(0, idx);
    if (idx >= fullText.length) {
      clearInterval(typewriterTimer);
      typewriterTimer = null;
    }
  }, 36);
}

function initGame() {
  clearEndingTimers();
  petals = [];
  fallingPetals = [];
  risingHearts = [];
  miniFlowers = [];
  currentText = '';
  isFinished = false;
  resetBtn.classList.add('hidden');
  endingNoteEl.classList.remove('show');
  endingNoteEl.classList.add('hidden');
  endingBodyEl.textContent = '';

  for (let i = 0; i < PETAL_COUNT; i++) {
    const angle = (Math.PI * 2 * i) / PETAL_COUNT - Math.PI / 2;
    petals.push({
      id: i,
      angle,
      alive: true,
      x: cx + Math.cos(angle) * 6,
      y: cy + Math.sin(angle) * 6
    });
  }
}

function spawnEndingEffects() {
  for (let i = 0; i < 26; i++) {
    risingHearts.push({
      x: cx + (Math.random() - 0.5) * 32,
      y: cy - 6 - Math.random() * 24,
      vy: -(0.45 + Math.random() * 0.55),
      phase: Math.random() * Math.PI * 2,
      color: i % 3 === 0 ? '#ff8fb8' : '#ff4d79'
    });
  }
  for (let i = 0; i < 16; i++) {
    miniFlowers.push({
      x: Math.random() * viewW,
      y: viewH + Math.random() * 40,
      vy: -(0.5 + Math.random() * 0.6),
      phase: Math.random() * Math.PI * 2,
      color: i % 2 === 0 ? '#ffd166' : '#ffe3ec'
    });
  }
}

function pluckPetal(target) {
  if (!target || !target.alive || isFinished) return;
  if (!musicStarted) playMusic();

  target.alive = false;
  const remaining = petals.filter(p => p.alive).length;
  const step = PETAL_COUNT - 1 - remaining;

  fallingPetals.push({
    x: target.x + Math.cos(target.angle) * 10,
    y: target.y + Math.sin(target.angle) * 10,
    vx: (Math.random() - 0.5) * 0.9,
    vy: 0.4 + Math.random() * 0.4,
    angle: target.angle,
    va: (Math.random() - 0.5) * 0.08,
    alpha: 1
  });

  if (remaining === 0) {
    currentText = 'BOLEH CAPEK';
    isFinished = true;
    resetBtn.classList.remove('hidden');
    spawnEndingEffects();
    noteTimer = setTimeout(startEndingMessage, 450);
  } else {
    currentText = step % 2 === 0 ? 'BOLEH CAPEK' : 'GA BOLEH CAPEK';
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (isFinished) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * viewW;
  const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * viewH;

  let best = null;
  let bestDist = 28;
  for (const p of petals) {
    if (!p.alive) continue;
    const pxHit = cx + Math.cos(p.angle) * 18;
    const pyHit = cy + Math.sin(p.angle) * 18;
    const d = Math.hypot(x - pxHit, y - pyHit);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best && Math.hypot(x - cx, y - cy) < 44) {
    best = petals.find(p => p.alive);
  }
  if (best) pluckPetal(best);
});

function drawSkyAndMoon() {
  const bands = ['#10183a', '#182452', '#22316b', '#2b3d82', '#202e63'];
  const horizonY = Math.round(viewH * 0.72);
  const bandH = Math.ceil(horizonY / bands.length);
  bands.forEach((col, i) => px(0, i * bandH, viewW, bandH + 1, col));

  for (let y = 10; y < horizonY - 8; y += 6) {
    for (let x = (y % 12 === 0 ? 2 : 6); x < viewW; x += 12) {
      if ((x + y + tick) % 29 === 0) px(x, y, 2, 2, '#9db4f0');
    }
  }

  const mx = Math.round(viewW * 0.8);
  const my = Math.round(viewH * 0.17);
  for (let dy = -12; dy <= 12; dy++) {
    for (let dx = -12; dx <= 12; dx++) {
      if (dx * dx + dy * dy <= 130) {
        const col = dx + dy > 8 ? '#d6c89a' : '#fff6d6';
        px(mx + dx, my + dy, 1, 1, col);
      }
    }
  }
}

function drawHillsAndGrass() {
  const hBase = Math.round(viewH * 0.7);
  for (let x = 0; x < viewW; x += 2) {
    const h1 = Math.round(hBase + Math.sin(x * 0.03) * 12 + Math.cos(x * 0.07) * 5);
    px(x, h1, 2, viewH - h1, '#263973');
    const h2 = Math.round(hBase + 24 + Math.cos(x * 0.04 + 1) * 8);
    px(x, h2, 2, viewH - h2, '#18264d');
  }

  const sway = Math.round(Math.sin(tick * 0.05) * 2);
  for (let x = 2; x < viewW; x += 4) {
    const gh = 8 + (x % 9);
    px(x, stemBase, 2, gh, '#1f6e43');
    px(x + sway * 0.5, stemBase - gh + 3, 2, 3, '#38a863');
  }
}

function drawPixelPetal(x, y, angle, alpha = 1) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  px(4, -5, 14, 10, '#9db4d8');
  px(5, -4, 12, 8, '#eef4ff');
  px(12, -3, 5, 6, '#c6d6ee');
  ctx.restore();
}

function drawFlower() {
  const sway = Math.round(Math.sin(tick * 0.04) * 2);
  const leafY = Math.round(cy + (stemBase - cy) * 0.52);

  for (let y = cy; y <= stemBase; y += 2) {
    const t = (y - cy) / Math.max(1, stemBase - cy);
    const sx = cx + Math.round(Math.sin(t * Math.PI) * sway);
    px(sx - 3, y, 2, 2, '#185c37');
    px(sx - 1, y, 3, 2, '#2ea35c');
    px(sx + 2, y, 2, 2, '#13472b');
  }

  px(cx - 18 + sway, leafY, 14, 5, '#25874c');
  px(cx - 14 + sway, leafY - 2, 9, 2, '#44c473');
  px(cx + 5 + sway, leafY - 10, 14, 5, '#25874c');
  px(cx + 9 + sway, leafY - 12, 9, 2, '#44c473');

  for (const p of petals) {
    if (!p.alive) continue;
    drawPixelPetal(cx, cy, p.angle);
  }

  for (let dy = -11; dy <= 11; dy++) {
    for (let dx = -11; dx <= 11; dx++) {
      if (dx * dx + dy * dy <= 120) {
        const col = (dx + dy) % 2 === 0 ? '#f6b93b' : '#e58e26';
        px(cx + dx, cy + dy, 1, 1, (dx < -4 && dy < -4) ? '#ffeaa7' : col);
      }
    }
  }
}

function drawPixelHeart(x, y, color) {
  const map = [
    '.11.11.',
    '1111111',
    '1111111',
    '.11111.',
    '..111..',
    '...1...'
  ];
  map.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '1') px(x - 3 + c, y - 3 + r, 1, 1, color);
    });
  });
}

function updateAndDrawEffects() {
  for (let i = fallingPetals.length - 1; i >= 0; i--) {
    const p = fallingPetals[i];
    p.x += p.vx + Math.sin(tick * 0.08 + i) * 0.4;
    p.y += p.vy;
    p.vy = Math.min(p.vy + 0.025, 1.8);
    p.angle += p.va;
    p.alpha -= 0.008;
    drawPixelPetal(p.x, p.y, p.angle, Math.max(p.alpha, 0));
    if (p.alpha <= 0 || p.y > viewH + 10) fallingPetals.splice(i, 1);
  }

  if (isFinished) {
    if (risingHearts.length < 30 && tick % 8 === 0) {
      risingHearts.push({
        x: cx + (Math.random() - 0.5) * 32,
        y: cy + 4,
        vy: -(0.45 + Math.random() * 0.5),
        phase: Math.random() * Math.PI * 2,
        color: tick % 16 === 0 ? '#ff9ebb' : '#ff4d79'
      });
    }
    if (miniFlowers.length < 18 && tick % 16 === 0) {
      miniFlowers.push({
        x: Math.random() * viewW,
        y: viewH + 6,
        vy: -(0.5 + Math.random() * 0.5),
        phase: Math.random() * Math.PI * 2,
        color: tick % 32 === 0 ? '#ffd166' : '#ffe3ec'
      });
    }
  }

  for (let i = risingHearts.length - 1; i >= 0; i--) {
    const h = risingHearts[i];
    h.x += Math.sin(tick * 0.05 + h.phase) * 0.35;
    h.y += h.vy;
    drawPixelHeart(h.x, h.y, h.color);
    if (h.y < 36) risingHearts.splice(i, 1);
  }

  for (let i = miniFlowers.length - 1; i >= 0; i--) {
    const f = miniFlowers[i];
    f.x += Math.sin(tick * 0.04 + f.phase) * 0.4;
    f.y += f.vy;
    px(f.x - 1, f.y, 1, 1, f.color);
    px(f.x + 1, f.y, 1, 1, f.color);
    px(f.x, f.y - 1, 1, 1, f.color);
    px(f.x, f.y + 1, 1, 1, f.color);
    px(f.x, f.y, 1, 1, '#fff6d6');
    if (f.y < -8) miniFlowers.splice(i, 1);
  }
}

function loop() {
  tick++;
  drawSkyAndMoon();
  drawHillsAndGrass();
  drawFlower();
  updateAndDrawEffects();

  if (currentText) {
    const textColor = currentText === 'BOLEH CAPEK' ? '#ffd6e7' : '#b8c8f5';
    drawBitmapText(currentText, Math.round(viewH * 0.06), pixelScale, textColor, '#23133b');
  }
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
initGame();
syncMusicBtn();
loop();
