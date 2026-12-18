const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const introOverlay = document.getElementById('intro-overlay');
const endingOverlay = document.getElementById('ending-overlay');
const mainUi = document.getElementById('main-ui');
const counter = document.getElementById('counter');
const petalCount = document.getElementById('petal-count');
const statusText = document.getElementById('status-text');
const hintText = document.getElementById('hint-text');

const startBtn = document.getElementById('start-btn');
const actionBtn = document.getElementById('action-btn');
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

startBtn.addEventListener('click', () => {
  playMusicSafe();
  introOverlay.classList.add('hidden');
  mainUi.classList.remove('hidden');
  counter.classList.remove('hidden');
});

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  initEnvironment();
}

function initEnvironment() {
  stars = [];
  const starCount = Math.floor((width * height) / 7000);
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height * 0.72,
      r: Math.random() * 1.6 + 0.4,
      speed: Math.random() * 0.02 + 0.008,
      phase: Math.random() * Math.PI * 2
    });
  }

  fireflies = [];
  const fireflyCount = width < 600 ? 20 : 30;
  for (let i = 0; i < fireflyCount; i++) {
    fireflies.push({
      x: Math.random() * width,
      y: height * 0.45 + Math.random() * height * 0.5,
      r: Math.random() * 2.2 + 1.2,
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
      x: i * 10 + (Math.random() * 8 - 4),
      h: 22 + Math.random() * 34,
      lean: Math.random() * 0.4 + 0.1,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function createFlyingFlower(fromCenter = false) {
  const center = getFlowerCenter();
  const palettes = [
    { petal: '#ff9a76', center: '#fff3b0' },
    { petal: '#ffd166', center: '#fff9db' },
    { petal: '#9be7ff', center: '#ffffff' },
    { petal: '#ffb3c6', center: '#fff0f5' }
  ];
  const palette = palettes[Math.floor(Math.random() * palettes.length)];
  const angle = Math.random() * Math.PI * 2;
  const speed = fromCenter ? 1.4 + Math.random() * 2.6 : 0.4 + Math.random() * 0.7;

  return {
    x: fromCenter ? center.x : Math.random() * width,
    y: fromCenter ? center.y : height + 20 + Math.random() * 80,
    vx: fromCenter ? Math.cos(angle) * speed : (Math.random() - 0.5) * 0.8,
    vy: fromCenter ? Math.sin(angle) * speed - 1.2 : -(0.9 + Math.random() * 1.1),
    size: 7 + Math.random() * 8,
    petals: Math.random() > 0.5 ? 5 : 6,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.045,
    swayPhase: Math.random() * Math.PI * 2,
    alpha: 0.95,
    palette
  };
}

function spawnEndingFlowers(cx, cy) {
  for (let i = 0; i < 16; i++) {
    flyingFlowers.push(createFlyingFlower(true));
  }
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
  hintText.textContent = 'Klik tombol di atas buat petik kelopak';
  actionBtn.classList.remove('hidden');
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
    x: width * 0.5,
    y: height * 0.45 + Math.sin(time * 0.02) * 3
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
  for (let i = 0; i < 48; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 3.8 + 1.2;
    const palette = ['255, 178, 128', '255, 226, 130', '120, 232, 255'];
    bursts.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      size: Math.random() * 4 + 2,
      life: 1,
      decay: Math.random() * 0.015 + 0.008,
      color: palette[i % palette.length]
    });
  }
}

function pluckPetal() {
  if (!musicStarted) playMusicSafe();

  const alivePetals = petals.filter(p => p.alive);
  if (alivePetals.length === 0) return;

  const picked = alivePetals[Math.floor(Math.random() * alivePetals.length)];
  picked.alive = false;
  remainingPetals--;
  petalCount.textContent = remainingPetals;

  const center = getFlowerCenter();
  const radius = Math.min(width, height) * 0.075;
  fallingPetals.push({
    x: center.x + Math.cos(picked.angle) * radius,
    y: center.y + Math.sin(picked.angle) * radius,
    angle: picked.angle,
    vx: (Math.random() - 0.5) * 1.8,
    vy: 1.2 + Math.random() * 0.8,
    rotSpeed: (Math.random() - 0.5) * 0.08,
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
    actionBtn.classList.add('hidden');
    hintText.textContent = '';
    spawnEndingFlowers(center.x, center.y);
    spawnShootingStar();

    endingTimer = setTimeout(() => {
      endingOverlay.classList.remove('hidden');
    }, 2400);
  } else if (remainingPetals === 1) {
    hintText.textContent = 'Satu kelopak terakhir!';
  }
}

actionBtn.addEventListener('click', pluckPetal);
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

  const moonX = width * 0.8;
  const moonY = height * 0.16;
  const moonR = Math.min(width, height) * 0.055;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 4);
  moonHalo.addColorStop(0, 'rgba(255, 244, 206, 0.42)');
  moonHalo.addColorStop(0.4, 'rgba(130, 220, 255, 0.14)');
  moonHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  stars.forEach(s => {
    const alpha = 0.3 + 0.7 * Math.abs(Math.sin(time * s.speed + s.phase));
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });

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
    ctx.lineWidth = 1.8;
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
  ctx.strokeStyle = '#16314a';
  ctx.lineWidth = 2;
  grassBlades.forEach(b => {
    const baseY = height * 0.83;
    const tipX = b.x + swayOffset * b.lean + Math.sin(time * 0.02 + b.phase) * 3;
    const tipY = baseY - b.h;
    ctx.beginPath();
    ctx.moveTo(b.x, height);
    ctx.quadraticCurveTo(b.x, baseY, tipX, tipY);
    ctx.stroke();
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
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4);
    g.addColorStop(0, `rgba(${f.hue}, ${alpha})`);
    g.addColorStop(1, `rgba(${f.hue}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r * 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawPetalShape(x, y, angle, scale, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, 0, scale * 1.4, 0);
  g.addColorStop(0, '#ff9a76');
  g.addColorStop(0.65, '#ffd49b');
  g.addColorStop(1, '#fff6d6');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(scale * 0.75, 0, scale * 0.75, scale * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(x, y, size) {
  heartPop = Math.min(heartPop + 0.08, 1);
  ctx.save();
  ctx.translate(x, y);
  const pulse = (1 + Math.sin(time * 0.08) * 0.1) * (0.4 + 0.6 * heartPop);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff7b9c';
  ctx.shadowColor = '#ffd166';
  ctx.shadowBlur = 26;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 1.1, -size * 0.4, -size * 0.55, -size * 1.2, 0, -size * 0.48);
  ctx.bezierCurveTo(size * 0.55, -size * 1.2, size * 1.1, -size * 0.4, 0, size * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawMiniFlower(f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.rotation);
  ctx.globalAlpha = f.alpha;

  ctx.fillStyle = f.palette.petal;
  for (let i = 0; i < f.petals; i++) {
    const a = (Math.PI * 2 * i) / f.petals;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(f.size * 0.55, 0, f.size * 0.48, f.size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = f.palette.center;
  ctx.beginPath();
  ctx.arc(0, 0, f.size * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlower() {
  const center = getFlowerCenter();
  const baseY = height * 0.84;
  const petalSize = Math.min(width, height) * 0.075;

  ctx.strokeStyle = '#409872';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width * 0.5, baseY);
  ctx.quadraticCurveTo(width * 0.5 + swayOffset * 0.6, (baseY + center.y) / 2, center.x, center.y);
  ctx.stroke();

  ctx.fillStyle = '#31825e';
  ctx.save();
  ctx.translate(width * 0.5 - 2, (baseY + center.y) / 2 + 25);
  ctx.rotate(-0.6 + swayOffset * 0.01);
  ctx.beginPath();
  ctx.ellipse(-20, 0, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(width * 0.5 + 2, (baseY + center.y) / 2 + 10);
  ctx.rotate(0.55 + swayOffset * 0.01);
  ctx.beginPath();
  ctx.ellipse(20, 0, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  petals.forEach(p => {
    if (!p.alive) return;
    const wiggle = Math.sin(time * 0.03 + p.jitter) * 0.04;
    drawPetalShape(center.x, center.y, p.angle + wiggle, petalSize);
  });

  const coreGrad = ctx.createRadialGradient(center.x - 4, center.y - 4, 2, center.x, center.y, petalSize * 0.35);
  coreGrad.addColorStop(0, '#fff7c2');
  coreGrad.addColorStop(1, '#f7b23b');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(center.x, center.y, petalSize * 0.33, 0, Math.PI * 2);
  ctx.fill();

  if (isEnding) {
    drawHeart(center.x, center.y - petalSize * 0.9, petalSize * 0.62);
  }
}

function drawFallingPetalsAndBursts() {
  const petalSize = Math.min(width, height) * 0.07;
  for (let i = fallingPetals.length - 1; i >= 0; i--) {
    const p = fallingPetals[i];
    p.x += p.vx + Math.sin(time * 0.05 + p.swayPhase) * 0.9;
    p.y += p.vy;
    p.angle += p.rotSpeed;
    p.life -= 0.008;
    drawPetalShape(p.x, p.y, p.angle, petalSize * 0.85, Math.max(p.life, 0));
    if (p.life <= 0 || p.y > height) fallingPetals.splice(i, 1);
  }

  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.x += b.vx;
    b.y += b.vy;
    b.vy += 0.03;
    b.life -= b.decay;
    ctx.fillStyle = `rgba(${b.color}, ${Math.max(b.life, 0)})`;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
    ctx.fill();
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
    f.rotation += f.rotSpeed;
    drawMiniFlower(f);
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
