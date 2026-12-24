(() => {
  "use strict";

  // DOM Elements
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const scoreEl = document.getElementById("score-value");
  const waveEl = document.getElementById("wave-value");
  const comboEl = document.getElementById("combo-value");
  const healthBar = document.getElementById("health-bar");
  const energyBar = document.getElementById("energy-bar");
  const muteBtn = document.getElementById("mute-btn");

  const startScreen = document.getElementById("start-screen");
  const levelScreen = document.getElementById("level-screen");
  const instructionsScreen = document.getElementById("instructions-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const gameoverScreen = document.getElementById("gameover-screen");

  const startBtn = document.getElementById("start-btn");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const menuSoundBtn = document.getElementById("menu-sound-btn");
  const levelBackBtn = document.getElementById("level-back-btn");
  const instructionsBackBtn = document.getElementById("instructions-back-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const restartPauseBtn = document.getElementById("restart-pause-btn");
  const restartBtn = document.getElementById("restart-btn");

  const finalScoreEl = document.getElementById("final-score");
  const finalWaveEl = document.getElementById("final-wave");
  const bestScoreEl = document.getElementById("best-score");

  // Illuminated Manuscript & Physics Lab Palette
  const COLORS = {
    lapis: "#1b4d89",
    vermilion: "#9e2a2b",
    gold: "#c89b2b",
    ink: "#2b1d0e",
    inkSoft: "rgba(43, 29, 14, 0.14)",
    parchmentLight: "#f6ebd0",
    parchmentMid: "#e5d3a7",
    parchmentDark: "#cbb483",
  };

  const GLYPHS = ["⊕", "⊖", "∇", "∮", "λ", "☿", "✶", "✦", "❖"];

  // Responsive Canvas State
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (motesBg.length === 0) {
      initBackgroundMotes();
    }
  }

  // Lightweight Web Audio Synthesizer
  const audio = {
    ctx: null,
    muted: false,
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    },
    play(type) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      if (type === "shoot") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.13);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === "dash") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === "pickup") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(990, now + 0.1);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === "damage") {
        osc.type = "square";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    },
  };

  // Game State
  let gameState = "start"; // "start" | "playing" | "paused" | "gameover"
  let score = 0;
  let bestScore = Number(localStorage.getItem("chronicle_quadrupole_best") || 0);
  let wave = 1;
  let waveTimer = 0;
  let combo = 1;
  let comboTimer = 0;
  let screenShake = 0;
  let spawnTimer = 0;

  // Input State
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false };

  // Entities
  const motesBg = [];
  let player = null;
  let bullets = [];
  let enemies = [];
  let particles = [];
  let motes = [];

  function initBackgroundMotes() {
    motesBg.length = 0;
    for (let i = 0; i < 42; i++) {
      motesBg.push({
        x: Math.random() * width,
        y: Math.random() * height,
        glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        size: 11 + Math.random() * 10,
        speed: 6 + Math.random() * 12,
        alpha: 0.08 + Math.random() * 0.12,
      });
    }
  }

  function createPlayer() {
    return {
      x: width / 2,
      y: height / 2,
      vx: 0,
      vy: 0,
      radius: 16,
      poleRadius: 42,
      angle: 0,
      health: 100,
      maxHealth: 100,
      energy: 100,
      maxEnergy: 100,
      fireCooldown: 0,
      dashCooldown: 0,
      invulnTimer: 0,
    };
  }

  function resetGame(startingWave = 1) {
    score = 0;
    wave = startingWave;
    waveTimer = 0;
    combo = 1;
    comboTimer = 0;
    screenShake = 0;
    spawnTimer = 0.6;
    player = createPlayer();
    bullets = [];
    enemies = [];
    particles = [];
    motes = [];
    updateHUD();
  }

  function startGame(startingWave = 1) {
    audio.init();
    resetGame(startingWave);
    gameState = "playing";
    startScreen.classList.add("hidden");
    levelScreen.classList.add("hidden");
    instructionsScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    hud.classList.remove("hidden");
  }

  function toggleSound() {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? "🔇" : "🔊";
    menuSoundBtn.textContent = audio.muted ? "🔇 SOUND: OFF" : "🔊 SOUND: ON";
  }

  function togglePause() {
    if (gameState === "playing") {
      gameState = "paused";
      pauseScreen.classList.remove("hidden");
    } else if (gameState === "paused") {
      gameState = "playing";
      pauseScreen.classList.add("hidden");
    }
  }

  function endGame() {
    gameState = "gameover";
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem("chronicle_quadrupole_best", String(bestScore));
    }
    finalScoreEl.textContent = score.toLocaleString();
    finalWaveEl.textContent = wave;
    bestScoreEl.textContent = bestScore.toLocaleString();
    hud.classList.add("hidden");
    gameoverScreen.classList.remove("hidden");
  }

  function updateHUD() {
    scoreEl.textContent = score.toLocaleString();
    waveEl.textContent = wave;
    comboEl.textContent = `x${combo}`;
    healthBar.style.width = `${Math.max(0, (player.health / player.maxHealth) * 100)}%`;
    energyBar.style.width = `${Math.max(0, (player.energy / player.maxEnergy) * 100)}%`;
  }

  function spawnParticles(x, y, color, count = 12, speed = 180) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        r: Math.random() * 3 + 1.5,
        color,
      });
    }
  }

  function spawnEnemy() {
    const margin = 40;
    const side = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = Math.random() * width;
      y = -margin;
    } else if (side === 1) {
      x = width + margin;
      y = Math.random() * height;
    } else if (side === 2) {
      x = Math.random() * width;
      y = height + margin;
    } else {
      x = -margin;
      y = Math.random() * height;
    }

    const polarity = Math.random() < 0.5 ? "lapis" : "vermilion";
    const isHeavy = Math.random() < Math.min(0.32, 0.08 + wave * 0.03);
    const baseSpeed = 75 + wave * 10 + Math.random() * 35;

    enemies.push({
      x,
      y,
      radius: isHeavy ? 22 : 15,
      hp: isHeavy ? 3 : 1,
      maxHp: isHeavy ? 3 : 1,
      speed: isHeavy ? baseSpeed * 0.72 : baseSpeed,
      polarity,
      color: polarity === "lapis" ? COLORS.lapis : COLORS.vermilion,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2.5,
    });
  }

  function fireQuadrupole() {
    if (player.fireCooldown > 0 || player.energy < 6) return;
    player.fireCooldown = 0.16;
    player.energy = Math.max(0, player.energy - 6);
    audio.play("shoot");

    for (let i = 0; i < 4; i++) {
      const a = player.angle + (i * Math.PI) / 2;
      const polarity = i % 2 === 0 ? "lapis" : "vermilion";
      const px = player.x + Math.cos(a) * player.poleRadius;
      const py = player.y + Math.sin(a) * player.poleRadius;
      bullets.push({
        x: px,
        y: py,
        vx: Math.cos(a) * 560,
        vy: Math.sin(a) * 560,
        radius: 5.5,
        polarity,
        color: polarity === "lapis" ? COLORS.lapis : COLORS.vermilion,
        life: 1.4,
      });
    }
  }

  function performDash() {
    if (player.dashCooldown > 0 || player.energy < 25) return;
    let dx = 0;
    let dy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(player.angle);
      dy = Math.sin(player.angle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    player.vx = dx * 680;
    player.vy = dy * 680;
    player.dashCooldown = 0.7;
    player.invulnTimer = 0.28;
    player.energy = Math.max(0, player.energy - 25);
    audio.play("dash");
    spawnParticles(player.x, player.y, COLORS.gold, 16, 220);
  }

  function update(dt) {
    for (const m of motesBg) {
      m.y += m.speed * dt;
      if (m.y > height + 20) {
        m.y = -20;
        m.x = Math.random() * width;
      }
    }

    if (gameState !== "playing") return;

    waveTimer += dt;
    if (waveTimer >= 18) {
      waveTimer = 0;
      wave += 1;
    }

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    if (screenShake > 0) {
      screenShake = Math.max(0, screenShake - dt * 28);
    }

    let mx = 0;
    let my = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) my -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) my += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    }

    const accel = 1500;
    player.vx += mx * accel * dt;
    player.vy += my * accel * dt;

    const damping = Math.pow(0.0018, dt);
    player.vx *= damping;
    player.vy *= damping;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const pad = player.poleRadius + 10;
    player.x = Math.max(pad, Math.min(width - pad, player.x));
    player.y = Math.max(pad, Math.min(height - pad, player.y));

    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    player.fireCooldown = Math.max(0, player.fireCooldown - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    player.energy = Math.min(player.maxEnergy, player.energy + 24 * dt);

    if (mouse.down || keys.has("Space")) {
      fireQuadrupole();
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnTimer = Math.max(0.28, 1.25 - wave * 0.08);
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -30 || b.x > width + 30 || b.y < -30 || b.y > height + 30) {
        bullets.splice(i, 1);
      }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      e.x += Math.cos(ang) * e.speed * dt;
      e.y += Math.sin(ang) * e.speed * dt;
      e.rot += e.rotSpeed * dt;

      let destroyed = false;
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        const dist = Math.hypot(e.x - b.x, e.y - b.y);
        if (dist < e.radius + b.radius) {
          bullets.splice(j, 1);
          const dmg = b.polarity === e.polarity ? 2 : 1;
          e.hp -= dmg;
          spawnParticles(b.x, b.y, b.color, 6, 120);
          audio.play("hit");

          if (e.hp <= 0) {
            destroyed = true;
            const bonus = b.polarity === e.polarity ? 25 : 10;
            score += bonus * combo;
            combo = Math.min(12, combo + 1);
            comboTimer = 3.0;
            screenShake = Math.min(10, screenShake + 3);
            spawnParticles(e.x, e.y, e.color, 18, 220);
            motes.push({ x: e.x, y: e.y, r: 7, life: 8 });
            enemies.splice(i, 1);
            break;
          }
        }
      }
      if (destroyed) continue;

      const pDist = Math.hypot(e.x - player.x, e.y - player.y);
      if (pDist < e.radius + player.radius) {
        if (player.invulnTimer <= 0) {
          player.health -= 20;
          player.invulnTimer = 0.65;
          combo = 1;
          screenShake = 12;
          audio.play("damage");
          spawnParticles(player.x, player.y, COLORS.vermilion, 20, 260);
          if (player.health <= 0) {
            player.health = 0;
            updateHUD();
            endGame();
            return;
          }
        }
        enemies.splice(i, 1);
      }
    }

    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.life -= dt;
      const dist = Math.hypot(player.x - m.x, player.y - m.y);
      if (dist < 140) {
        const ang = Math.atan2(player.y - m.y, player.x - m.x);
        m.x += Math.cos(ang) * 320 * dt;
        m.y += Math.sin(ang) * 320 * dt;
      }
      if (dist < player.radius + m.r + 6) {
        score += 15 * combo;
        player.energy = Math.min(player.maxEnergy, player.energy + 12);
        audio.play("pickup");
        motes.splice(i, 1);
        continue;
      }
      if (m.life <= 0) motes.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    updateHUD();
  }

  function drawParchmentBackground() {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    grad.addColorStop(0, COLORS.parchmentLight);
    grad.addColorStop(0.65, COLORS.parchmentMid);
    grad.addColorStop(1, COLORS.parchmentDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle ruled manuscript & physics compass lines
    ctx.save();
    ctx.strokeStyle = "rgba(43, 29, 14, 0.055)";
    ctx.lineWidth = 1;
    const step = 64;
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Floating handwritten alchemical / physics glyphs
    ctx.save();
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const m of motesBg) {
      ctx.globalAlpha = m.alpha;
      ctx.font = `${m.size}px "Palatino Linotype", Georgia, serif`;
      ctx.fillText(m.glyph, m.x, m.y);
    }
    ctx.restore();

    // Golden manuscript page border
    ctx.save();
    ctx.strokeStyle = "rgba(154, 116, 22, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, width - 20, height - 20);
    ctx.restore();
  }

  function draw() {
    ctx.save();

    if (screenShake > 0) {
      const sx = (Math.random() - 0.5) * screenShake;
      const sy = (Math.random() - 0.5) * screenShake;
      ctx.translate(sx, sy);
    }

    drawParchmentBackground();

    if (gameState === "start") {
      ctx.restore();
      return;
    }

    // Draw Gold Leaf Motes
    for (const m of motes) {
      ctx.save();
      ctx.fillStyle = COLORS.gold;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Ink Pulses (Bullets)
    for (const b of bullets) {
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Anomalies (Enemies)
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.rot);
      ctx.strokeStyle = e.color;
      ctx.fillStyle = "rgba(246, 235, 208, 0.9)";
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      const sides = e.maxHp > 1 ? 6 : 4;
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides;
        const rx = Math.cos(a) * e.radius;
        const ry = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner polarity sigil
      ctx.fillStyle = e.color;
      ctx.font = `bold ${e.maxHp > 1 ? 14 : 11}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(e.polarity === "lapis" ? "⊕" : "⊖", 0, 1);
      ctx.restore();
    }

    // Draw Ink/Gold Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Player Astrolabe & Quadrupole Ring
    if (player) {
      ctx.save();
      if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 20) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Engraved brass ring
      ctx.strokeStyle = "rgba(154, 116, 22, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.poleRadius, 0, Math.PI * 2);
      ctx.stroke();

      // 4 Poles
      for (let i = 0; i < 4; i++) {
        const a = player.angle + (i * Math.PI) / 2;
        const px = player.x + Math.cos(a) * player.poleRadius;
        const py = player.y + Math.sin(a) * player.poleRadius;
        const poleColor = i % 2 === 0 ? COLORS.lapis : COLORS.vermilion;

        ctx.fillStyle = poleColor;
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Core Brass Astrolabe Pointer
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);
      ctx.fillStyle = COLORS.gold;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();
  }

  // Main Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Event Listeners
  window.addEventListener("resize", resizeCanvas);

  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "KeyP" || e.code === "Escape") {
      if (gameState === "playing" || gameState === "paused") {
        togglePause();
      }
    } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      if (gameState === "playing") performDash();
    } else if (e.code === "KeyM") {
      toggleSound();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0) mouse.down = true;
    if (e.button === 2 && gameState === "playing") performDash();
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length > 0) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
      mouse.down = true;
    }
  }, { passive: true });

  canvas.addEventListener("touchend", () => {
    mouse.down = false;
  });

  muteBtn.addEventListener("click", toggleSound);
  menuSoundBtn.addEventListener("click", toggleSound);

  levelSelectBtn.addEventListener("click", () => {
    startScreen.classList.add("hidden");
    levelScreen.classList.remove("hidden");
  });

  levelBackBtn.addEventListener("click", () => {
    levelScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
  });

  instructionsBtn.addEventListener("click", () => {
    startScreen.classList.add("hidden");
    instructionsScreen.classList.remove("hidden");
  });

  instructionsBackBtn.addEventListener("click", () => {
    instructionsScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
  });

  document.querySelectorAll(".level-card").forEach((card) => {
    card.addEventListener("click", () => {
      const selectedWave = Number(card.dataset.wave || 1);
      startGame(selectedWave);
    });
  });

  startBtn.addEventListener("click", () => startGame(1));
  resumeBtn.addEventListener("click", togglePause);
  restartPauseBtn.addEventListener("click", () => startGame(1));
  restartBtn.addEventListener("click", () => startGame(1));

  // Initialize
  resizeCanvas();
  requestAnimationFrame(loop);
})();
