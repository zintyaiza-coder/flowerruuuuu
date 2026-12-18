const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const endingOverlay = document.getElementById('ending-overlay');
const petalCount = document.getElementById('petal-count');
const statusText = document.getElementById('status-text');
const hintText = document.getElementById('hint-text');

const replayBtn = document.getElementById('replay-btn');
const musicBtn = document.getElementById('music-btn');
const bgMusic = document.getElementById('bg-music');

let width, height, dpr;
let time = 0;
let musicStarted = false;

const HYPE_LINES = [
  'KAMU HEBAT',
  'PASTI BISA',
  'BERSINAR TERUS',
  'NGGAK SENDIRI',
  'PELAN TAPI PASTI',
  'KEREN BANGET'
];
const ENDING_LINE = 'ALWAYS PROUD OF YOU';
const TOTAL_PETALS = HYPE_LINES.length + 1;

let stars = [];
let shootingStars = [];
let fireflies = [];
let petals = [];
let fallingPetals = [];
let bursts = [];
let flyingFlowers = [];
let grassBlades = [];

let remainingPetals = TOTAL_PETALS;
let isEnding = false;
let endingGlow = 0;
let heartPop = 0;
let swayOffset = 0;
let endingTimer = null;

// Ukuran 1 blok pixel (menyesuaikan layar HP & laptop)
function getPx() {
  return Math.max(4, Math.floor(Math.min(width, height) / 90));
}

function drawPxRect(x, y, px, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), px, px);
  ctx.globalAlpha = 1;
}

function syncMusicButton() {
  const isPlaying = bgMusic && !bgMusic.paused;
  musicBtn.textContent = isPlaying ? 'Musik: On' : 'Musik: Off';
}

function playMusicSafe() {
  if (!bgMusic || !bgMusic.paused) return;
  bgMusic.play().then(() => {
    musicStarted = true;
    syncMusicButton();
  }).catch(() => {});
}

function toggleMusic() {
  if (!bgMusic) return;
  if (bgMusic.paused) {
    playMusicSafe();
  } else {
    bgMusic.pause();
    syncMusicButton();
  }
}

musicBtn.addEventListener('click', toggleMusic);

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  initEnvironment();
}

function initEnvironment() {
  stars = [];
  const starCount = Math.floor((width * height) / 6500);
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height * 0.72,
      s: Math.random() > 0.7 ? 4 : 2,
      speed: Math.random() * 0.025 + 0.01,
      phase: Math.random() * Math.PI * 2
    });
  }

  fireflies = [];
  const fireflyCount = width < 600 ? 20 : 30;
  for (let i = 0; i < fireflyCount; i++) {
    fireflies.push({
      x: Math.random() * width,
      y: height * 0.45 + Math.random() * height * 0.5,
      s: Math.random() > 0.5 ? 4 : 3,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(Math.random() * 0.45 + 0.15),
      phase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.45 ? '255, 224, 125' : '115, 232, 255'
    });
  }

  grassBlades = [];
  const bladeCount = Math.floor(width / 10);
  for (let i = 0; i < bladeCount; i++) {
    grassBlades.push({
      x: i * 10 + (Math.random() * 6 - 3),
      h: 22 + Math.random() * 32,
      lean: Math.random() * 0.4 + 0.1,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function createFlyingFlower(fromCenter = false) {
  const center = getFlowerCenter();
  const palettes = [
    { petal: '#f2f6ff', shade: '#b7cde8', center: '#ffd166' },
    { petal: '#ffe3ec', shade: '#ffb3c6', center: '#ffd166' },
    { petal: '#fff0d6', shade: '#ffbd80', center: '#fff7b0' }
  ];
  const palette = palettes[Math.floor(Math.random() * palettes.length)];
  const angle = Math.random() * Math.PI * 2;
  const speed = fromCenter ? 1.4 + Math.random() * 2.5 : 0.4 + Math.random() * 0.7;

  return {
    x: fromCenter ? center.x : Math.random() * width,
    y: fromCenter ? center.y : height + 20 + Math.random() * 80,
    vx: fromCenter ? Math.cos(angle) * speed : (Math.random() - 0.5) * 0.8,
    vy: fromCenter ? Math.sin(angle) * speed - 1.2 : -(0.9 + Math.random() * 1.1),
    px: Math.max(3, Math.floor(getPx() * 0.75)),
    swayPhase: Math.random() * Math.PI * 2,
    palette
  };
}

function spawnEndingFlowers(cx, cy) {
  for (let i = 0; i < 16; i++) flyingFlowers.push(createFlyingFlower(true));
  for (let i = 0; i < 14; i++) {
    const f = createFlyingFlower(false);
    f.y = height * (0.25 + Math.random() * 0.75);
    flyingFlowers.push(f);
  }
  spawnCheerBurst(cx, cy);
}

function initFlower() {
  if (endingTimer) clearTimeout(endingTimer);
  petals = [];
  fallingPetals = [];
  bursts = [];
  flyingFlowers = [];
  remainingPetals = TOTAL_PETALS;
  isEnding = false;
  endingGlow = 0;
  heartPop = 0;

  statusText.textContent = '';
  petalCount.textContent = remainingPetals;
  hintText.textContent = 'Tap langsung kelopak bunganya ya';
  endingOverlay.classList.add('hidden');

  for (let i = 0; i < TOTAL_PETALS; i++) {
    const angle = (Math.PI * 2 * i) / TOTAL_PETALS - Math.PI / 2;
    petals.push({
      angle,
      alive: true,
      jitter: Math.random() * Math.PI * 2
    });
  }
}

function getFlowerCenter() {
  return {
    x: Math.round(width * 0.5),
    y: Math.round(height * 0.45 + Math.sin(time * 0.025) * 3)
  };
}

function spawnShootingStar() {
  shootingStars.push({
    x: Math.random() * width * 0.8,
    y: Math.random() * height * 0.28,
    len: 75 + Math.random() * 60,
    vx: 6 + Math.random() * 4,
    vy: 2.5 + Math.random() * 2,
    life: 1
  });
}

function spawnCheerBurst(cx, cy) {
  for (let i = 0; i < 46; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3.8 + 1.2;
    const palette = ['255, 195, 130', '255, 232, 135', '150, 232, 255'];
    bursts.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      size: Math.random() > 0.5 ? 6 : 4,
      life: 1,
      decay: Math.random() * 0.015 + 0.008,
      color: palette[i % palette.length]
    });
  }
}

function pluckPetalObj(picked) {
  if (!picked || !picked.alive) return;
  if (!musicStarted) playMusicSafe();

  picked.alive = false;
  remainingPetals--;
  petalCount.textContent = remainingPetals;

  const center = getFlowerCenter();
  const px = getPx();
  const dist = px * 11;
  fallingPetals.push({
    x: center.x + Math.cos(picked.angle) * dist,
    y: center.y + Math.sin(picked.angle) * dist,
    angle: picked.angle,
    vx: (Math.random() - 0.5) * 1.8,
    vy: 1.3 + Math.random() * 0.8,
    rotSpeed: (Math.random() - 0.5) * 0.06,
    swayPhase: Math.random() * Math.PI * 2,
    life: 1
  });

  const stepIndex = TOTAL_PETALS - 1 - remainingPetals;
  statusText.textContent =
    remainingPetals === 0
      ? ENDING_LINE
      : HYPE_LINES[stepIndex % HYPE_LINES.length];

  statusText.classList.remove('pop');
  void statusText.offsetWidth;
  statusText.classList.add('pop');

  if (remainingPetals === 0) {
    isEnding = true;
    hintText.textContent = '';
    spawnEndingFlowers(center.x, center.y);
    spawnShootingStar();

    endingTimer = setTimeout(() => {
      endingOverlay.classList.remove('hidden');
    }, 2600);
  } else if (remainingPetals === 1) {
    hintText.textContent = 'Satu kelopak terakhir, tap!';
  }
}

// Deteksi tap/klik langsung pada kelopak bunga
function handleCanvasTap(clientX, clientY) {
  if (isEnding) return;

  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const center = getFlowerCenter();
  const px = getPx();
  const petalDist = px * 11.5;

  let closest = null;
  let minDist = px * 10.5; // hitbox cukup besar biar nyaman di HP

  petals.forEach(p => {
    if (!p.alive) return;
    const wiggle = Math.sin(time * 0.03 + p.jitter) * 0.04;
    const pxPos = center.x + Math.cos(p.angle + wiggle) * petalDist;
    const pyPos = center.y + Math.sin(p.angle + wiggle) * petalDist;
    const d = Math.hypot(x - pxPos, y - pyPos);
    if (d < minDist) {
      minDist = d;
      closest = p;
    }
  });

  if (closest) {
    pluckPetalObj(closest);
  } else if (!musicStarted) {
    playMusicSafe();
  }
}

canvas.addEventListener('pointerdown', (e) => {
  handleCanvasTap(e.clientX, e.clientY);
});

replayBtn.addEventListener('click', initFlower);

function drawBackground() {
  const shift = Math.sin(time * 0.005) * 15;
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (isEnding) endingGlow = Math.min(endingGlow + 0.015, 1);

  grad.addColorStop(0, `rgb(${8 + Math.round(endingGlow * 22)}, ${12 + Math.round(endingGlow * 14)}, ${32 + Math.round(endingGlow * 20)})`);
  grad.addColorStop(0.55, `rgb(${20 + Math.round(shift * 0.3 + endingGlow * 34)}, ${24 + Math.round(endingGlow * 16)}, ${54 + Math.round(endingGlow * 16)})`);
  grad.addColorStop(1, `rgb(${12 + Math.round(endingGlow * 14)}, ${30 + Math.round(endingGlow * 18)}, ${44 + Math.round(endingGlow * 14)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (endingGlow > 0.01) {
    const aurora = ctx.createRadialGradient(
      width * 0.5, height * 0.4, 20,
      width * 0.5, height * 0.4, width * 0.68
    );
    aurora.addColorStop(0, `rgba(255, 198, 115, ${0.18 * endingGlow})`);
    aurora.addColorStop(0.5, `rgba(105, 226, 255, ${0.12 * endingGlow})`);
    aurora.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, width, height);
  }

  // Bulan pixel + halo glow
  const moonX = Math.round(width * 0.78);
  const moonY = Math.round(height * 0.16);
  const moonR = Math.min(width, height) * 0.055;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 4);
  moonHalo.addColorStop(0, 'rgba(255, 244, 206, 0.42)');
  moonHalo.addColorStop(0.4, 'rgba(130, 220, 255, 0.14)');
  moonHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 4, 0, Math.PI * 2);
  ctx.fill();

  const mPx = Math.max(4, Math.floor(getPx() * 0.9));
  for (let gx = -5; gx <= 5; gx++) {
    for (let gy = -5; gy <= 5; gy++) {
      if (gx * gx + gy * gy <= 24) {
        drawPxRect(moonX + gx * mPx, moonY + gy * mPx, mPx, gx + gy > 2 ? '#f3e5ab' : '#fff9e6');
      }
    }
  }

  // Bintang pixel kelap-kelip
  stars.forEach(s => {
    const alpha = 0.25 + 0.75 * Math.abs(Math.sin(time * s.speed + s.phase));
    drawPxRect(s.x, s.y, s.s, '#ffffff', alpha);
  });

  // Bintang jatuh sesekali
  if (Math.random() < 0.004 && shootingStars.length < 2) spawnShootingStar();
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const st = shootingStars[i];
    st.x += st.vx;
    st.y += st.vy;
    st.life -= 0.018;
    const g = ctx.createLinearGradient(st.x, st.y, st.x - st.len, st.y - st.len * 0.4);
    g.addColorStop(0, `rgba(255, 255, 255, ${st.life})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(st.x, st.y);
    ctx.lineTo(st.x - st.len, st.y - st.len * 0.4);
    ctx.stroke();
    if (st.life <= 0) shootingStars.splice(i, 1);
  }
}

function drawHillsAndGrass() {
  ctx.fillStyle = '#0d1932';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.76);
  ctx.quadraticCurveTo(width * 0.25, height * 0.67, width * 0.55, height * 0.75);
  ctx.quadraticCurveTo(width * 0.82, height * 0.81, width, height * 0.72);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#091224';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.82);
  ctx.quadraticCurveTo(width * 0.5, height * 0.75, width, height * 0.83);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  const mist = ctx.createLinearGradient(0, height * 0.68, 0, height * 0.88);
  mist.addColorStop(0, 'rgba(120, 210, 255, 0)');
  mist.addColorStop(0.5, 'rgba(120, 210, 255, 0.08)');
  mist.addColorStop(1, 'rgba(120, 210, 255, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height * 0.68, width, height * 0.2);

  swayOffset = Math.sin(time * 0.025) * 6;
  ctx.fillStyle = '#1b5e3a';
  grassBlades.forEach(b => {
    const baseY = height * 0.84;
    const tipX = b.x + swayOffset * b.lean + Math.sin(time * 0.02 + b.phase) * 3;
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const gx = b.x + (tipX - b.x) * t;
      const gy = baseY - b.h * t;
      drawPxRect(gx, gy, 4, i === steps ? '#35a15a' : '#1b5e3a');
    }
  });
}

function drawFireflies() {
  fireflies.forEach(f => {
    f.x += f.vx + Math.sin(time * 0.02 + f.phase) * 0.25;
    f.y += f.vy;
    if (f.y < height * 0.25) {
      f.y = height * 0.88;
      f.x = Math.random() * width;
    }
    const alpha = 0.25 + 0.75 * Math.abs(Math.sin(time * 0.04 + f.phase));
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.s * 4);
    g.addColorStop(0, `rgba(${f.hue}, ${alpha * 0.6})`);
    g.addColorStop(1, `rgba(${f.hue}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.s * 4, 0, Math.PI * 2);
    ctx.fill();
    drawPxRect(f.x - f.s / 2, f.y - f.s / 2, f.s, `rgba(${f.hue}, ${alpha})`);
  });
}

// Menggambar kelopak daisy pixel art
function drawPixelPetal(cx, cy, angle, px, alpha = 1) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  const pattern = [
    '  XXXXXX  ',
    ' XWWWWWXX ',
    'XWSSSSSWXX',
    'XWWWWWSSSX',
    ' XWWWWWXX ',
    '  XXXXXX  '
  ];

  const rows = pattern.length;
  const cols = pattern[0].length;
  const startX = px * 2.5;
  const startY = -(rows * px) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = pattern[r][c];
      if (ch === ' ') continue;
      let color = '#e9f2ff';
      if (ch === 'X') color = '#c7d9ee';
      else if (ch === 'S') color = '#b0c9e8';
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(startX + c * px), Math.round(startY + r * px), px, px);
    }
  }
  ctx.restore();
}

// Hati pixel art pas ending
function drawPixelHeart(cx, cy, px) {
  heartPop = Math.min(heartPop + 0.08, 1);
  const pulse = (1 + Math.sin(time * 0.08) * 0.08) * (0.4 + 0.6 * heartPop);
  const size = Math.max(3, Math.round(px * 1.15 * pulse));

  const pattern = [
    ' XX  XX ',
    'XXXXXXX ',
    'XWWXXXX ',
    'XXXXXXX ',
    ' XXXXX  ',
    '  XXX   ',
    '   X    '
  ];

  const startX = cx - (pattern[0].length * size) / 2;
  const startY = cy - (pattern.length * size) / 2;

  ctx.save();
  ctx.shadowColor = '#ff8ec0';
  ctx.shadowBlur = 18;
  for (let r = 0; r < pattern.length; r++) {
    for (let c = 0; c < pattern[r].length; c++) {
      const ch = pattern[r][c];
      if (ch === ' ') continue;
      ctx.fillStyle = ch === 'W' ? '#ffd1e3' : '#ff5f9e';
      ctx.fillRect(Math.round(startX + c * size), Math.round(startY + r * size), size, size);
    }
  }
  ctx.restore();
}

// Bunga mini pixel art berterbangan
function drawMiniPixelFlower(f) {
  const px = f.px;
  const { petal, shade, center } = f.palette;
  const pattern = [
    ' P ',
    'PCP',
    ' S '
  ];
  const sx = f.x - (3 * px) / 2;
  const sy = f.y - (3 * px) / 2;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const ch = pattern[r][c];
      if (ch === ' ') continue;
      drawPxRect(sx + c * px, sy + r * px, px, ch === 'C' ? center : ch === 'S' ? shade : petal);
    }
  }
}

function drawFlower() {
  const center = getFlowerCenter();
  const baseY = height * 0.85;
  const px = getPx();

  // Batang pixel art
  const steps = Math.floor((baseY - center.y) / px);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = width * 0.5 + Math.sin(t * Math.PI) * swayOffset * 0.45;
    const y = baseY - i * px;
    drawPxRect(x - px, y, px, '#1c6e3b');
    drawPxRect(x, y, px, '#2fae5c');
    drawPxRect(x + px, y, px, '#175a31');
  }

  // Daun kiri & kanan pixel art
  const leafY = baseY - (baseY - center.y) * 0.42;
  const leafLeft = [
    ' XXX  ',
    'XXXXX ',
    ' XXX  '
  ];
  leafLeft.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === 'X') {
        drawPxRect(width * 0.5 - (7 - c) * px, leafY + r * px, px, r === 0 ? '#3fd172' : '#218a49');
      }
    });
  });

  const leafRight = [
    '  XXX ',
    ' XXXXX',
    '  XXX '
  ];
  leafRight.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === 'X') {
        drawPxRect(width * 0.5 + (1 + c) * px, leafY - px * 4 + r * px, px, r === 0 ? '#3fd172' : '#218a49');
      }
    });
  });

  // Kelopak aktif
  petals.forEach(p => {
    if (!p.alive) return;
    const wiggle = Math.sin(time * 0.03 + p.jitter) * 0.04;
    drawPixelPetal(center.x, center.y, p.angle + wiggle, Math.max(3, Math.round(px * 0.9)));
  });

  // Tengah bunga pixel art (kuning-oranye seperti di video)
  const corePx = Math.max(3, Math.round(px * 0.95));
  for (let gx = -3; gx <= 3; gx++) {
    for (let gy = -3; gy <= 3; gy++) {
      if (gx * gx + gy * gy <= 10) {
        let color = '#ffbe2e';
        if (gx < -1 && gy < -1) color = '#fff08a';
        else if (gx > 1 || gy > 1) color = '#e68a00';
        drawPxRect(center.x + gx * corePx, center.y + gy * corePx, corePx, color);
      }
    }
  }

  if (isEnding) {
    drawPixelHeart(center.x, center.y - px * 11, px);
  }
}

function drawFallingPetalsAndBursts() {
  const px = Math.max(3, Math.round(getPx() * 0.85));
  for (let i = fallingPetals.length - 1; i >= 0; i--) {
    const p = fallingPetals[i];
    p.x += p.vx + Math.sin(time * 0.05 + p.swayPhase) * 0.9;
    p.y += p.vy;
    p.angle += p.rotSpeed;
    p.life -= 0.008;
    drawPixelPetal(p.x, p.y, p.angle, px, Math.max(p.life, 0));
    if (p.life <= 0 || p.y > height) fallingPetals.splice(i, 1);
  }

  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.x += b.vx;
    b.y += b.vy;
    b.vy += 0.03;
    b.life -= b.decay;
    drawPxRect(b.x, b.y, b.size, `rgba(${b.color}, ${Math.max(b.life, 0)})`);
    if (b.life <= 0) bursts.splice(i, 1);
  }

  if (isEnding && flyingFlowers.length < 36 && Math.random() < 0.25) {
    flyingFlowers.push(createFlyingFlower(false));
  }

  for (let i = flyingFlowers.length - 1; i >= 0; i--) {
    const f = flyingFlowers[i];
    f.x += f.vx + Math.sin(time * 0.03 + f.swayPhase) * 0.7;
    f.y += f.vy;
    f.vx *= 0.99;
    drawMiniPixelFlower(f);
    if (f.y < -40 || f.x < -50 || f.x > width + 50) {
      flyingFlowers.splice(i, 1);
    }
  }
}

function animate() {
  time++;
  drawBackground();
  drawHillsAndGrass();
  drawFireflies();
  drawFlower();
  drawFallingPetalsAndBursts();
  requestAnimationFrame(animate);
}

window.addEventListener('resize', resize);
resize();
initFlower();
syncMusicButton();
animate();
