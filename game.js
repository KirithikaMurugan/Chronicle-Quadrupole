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
  const pauseScreen = document.getElementById("pause-screen");
  const gameoverScreen = document.getElementById("gameover-screen");

  const startBtn = document.getElementById("start-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const restartPauseBtn = document.getElementById("restart-pause-btn");
  const restartBtn = document.getElementById("restart-btn");

  const finalScoreEl = document.getElementById("final-score");
  const finalWaveEl = document.getElementById("final-wave");
  const bestScoreEl = document.getElementById("best-score");

  // Colors
  const COLORS = {
    cyan: "#00f0ff",
    magenta: "#ff2a85",
    gold: "#ffd166",
    white: "#eef4ff",
    bg: "#070913",
  };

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

    if (stars.length === 0) {
      initStars();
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
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.14);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === "dash") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.12);
        gain.gain.setValueAtTime(0.09, now);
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
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.22);
        gain.gain.setValueAtTime(0.12, now);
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
  const stars = [];
  let player = null;
  let bullets = [];
  let enemies = [];
  let particles = [];
  let motes = [];

  function initStars() {
    stars.length = 0;
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.6 + 0.4,
        speed: Math.random() * 18 + 6,
        alpha: Math.random() * 0.6 + 0.2,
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
      poleRadius: 40,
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

  function resetGame() {
    score = 0;
    wave = 1;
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

  function startGame() {
    audio.init();
    resetGame();
    gameState = "playing";
    startScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    hud.classList.remove("hidden");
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

    const polarity = Math.random() < 0.5 ? "cyan" : "magenta";
    const isHeavy = Math.random() < Math.min(0.32, 0.08 + wave * 0.03);
    const baseSpeed = 75 + wave * 10 + Math.random() * 35;

    enemies.push({
      x,
      y,
      radius: isHeavy ? 22 : 14,
      hp: isHeavy ? 3 : 1,
      maxHp: isHeavy ? 3 : 1,
      speed: isHeavy ? baseSpeed * 0.72 : baseSpeed,
      polarity,
      color: polarity === "cyan" ? COLORS.cyan : COLORS.magenta,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3,
    });
  }

  function fireQuadrupole() {
    if (player.fireCooldown > 0 || player.energy < 6) return;
    player.fireCooldown = 0.16;
    player.energy = Math.max(0, player.energy - 6);
    audio.play("shoot");

    for (let i = 0; i < 4; i++) {
      const a = player.angle + (i * Math.PI) / 2;
      const polarity = i % 2 === 0 ? "cyan" : "magenta";
      const px = player.x + Math.cos(a) * player.poleRadius;
      const py = player.y + Math.sin(a) * player.poleRadius;
      bullets.push({
        x: px,
        y: py,
        vx: Math.cos(a) * 560,
        vy: Math.sin(a) * 560,
        radius: 5,
        polarity,
        color: polarity === "cyan" ? COLORS.cyan : COLORS.magenta,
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
    spawnParticles(player.x, player.y, COLORS.cyan, 16, 220);
  }

  function update(dt) {
    // Stars always drift
    for (const s of stars) {
      s.y += s.speed * dt;
      if (s.y > height) {
        s.y = -2;
        s.x = Math.random() * width;
      }
    }

    if (gameState !== "playing") return;

    // Timers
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

    // Player movement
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

    // Damping
    const damping = Math.pow(0.0018, dt);
    player.vx *= damping;
    player.vy *= damping;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Clamp to screen
    const pad = player.poleRadius + 8;
    player.x = Math.max(pad, Math.min(width - pad, player.x));
    player.y = Math.max(pad, Math.min(height - pad, player.y));

    // Aim quadrupole toward mouse
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

    // Cooldowns & energy regen
    player.fireCooldown = Math.max(0, player.fireCooldown - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    player.energy = Math.min(player.maxEnergy, player.energy + 24 * dt);

    if (mouse.down || keys.has("Space")) {
      fireQuadrupole();
    }

    // Spawn enemies
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnTimer = Math.max(0.28, 1.25 - wave * 0.08);
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -30 || b.x > width + 30 || b.y < -30 || b.y > height + 30) {
        bullets.splice(i, 1);
      }
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      e.x += Math.cos(ang) * e.speed * dt;
      e.y += Math.sin(ang) * e.speed * dt;
      e.rot += e.rotSpeed * dt;

      // Bullet collisions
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
            motes.push({
              x: e.x,
              y: e.y,
              r: 6,
              life: 8,
            });
            enemies.splice(i, 1);
            break;
          }
        }
      }
      if (destroyed) continue;

      // Player collision
      const pDist = Math.hypot(e.x - player.x, e.y - player.y);
      if (pDist < e.radius + player.radius) {
        if (player.invulnTimer <= 0) {
          player.health -= 20;
          player.invulnTimer = 0.65;
          combo = 1;
          screenShake = 12;
          audio.play("damage");
          spawnParticles(player.x, player.y, COLORS.magenta, 20, 260);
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

    // Update motes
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

    // Update particles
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

  function draw() {
    ctx.save();
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    if (screenShake > 0) {
      const sx = (Math.random() - 0.5) * screenShake;
      const sy = (Math.random() - 0.5) * screenShake;
      ctx.translate(sx, sy);
    }

    // Draw starfield
    for (const s of stars) {
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = COLORS.white;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (gameState === "start") {
      ctx.restore();
      return;
    }

    // Draw motes
    for (const m of motes) {
      ctx.save();
      ctx.fillStyle = COLORS.gold;
      ctx.shadowColor = COLORS.gold;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw bullets
    for (const b of bullets) {
      ctx.save();
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw enemies
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.rot);
      ctx.strokeStyle = e.color;
      ctx.fillStyle = "rgba(10, 14, 28, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 14;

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
      ctx.restore();
    }

    // Draw particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Player & Quadrupole Ring
    if (player) {
      ctx.save();
      if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 20) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Quadrupole ring
      ctx.strokeStyle = "rgba(238, 244, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.poleRadius, 0, Math.PI * 2);
      ctx.stroke();

      // 4 Poles
      for (let i = 0; i < 4; i++) {
        const a = player.angle + (i * Math.PI) / 2;
        const px = player.x + Math.cos(a) * player.poleRadius;
        const py = player.y + Math.sin(a) * player.poleRadius;
        const poleColor = i % 2 === 0 ? COLORS.cyan : COLORS.magenta;

        ctx.fillStyle = poleColor;
        ctx.shadowColor = poleColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Core ship
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);
      ctx.fillStyle = COLORS.white;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();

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
      audio.muted = !audio.muted;
      muteBtn.textContent = audio.muted ? "🔇" : "🔊";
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

  // Touch support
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

  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? "🔇" : "🔊";
  });

  startBtn.addEventListener("click", startGame);
  resumeBtn.addEventListener("click", togglePause);
  restartPauseBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);

  // Initialize
  resizeCanvas();
  requestAnimationFrame(loop);
})();
