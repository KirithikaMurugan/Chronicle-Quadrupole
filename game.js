(() => {
  "use strict";

  // DOM Elements
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const scoreEl = document.getElementById("score-value");
  const waveEl = document.getElementById("wave-value");
  const ionProgressEl = document.getElementById("ion-progress-value");
  const attemptsEl = document.getElementById("attempts-value");
  const inkDangerEl = document.getElementById("ink-danger-value");
  const healthBar = document.getElementById("health-bar");
  const energyBar = document.getElementById("energy-bar");
  const muteBtn = document.getElementById("mute-btn");

  const startScreen = document.getElementById("start-screen");
  const levelScreen = document.getElementById("level-screen");
  const instructionsScreen = document.getElementById("instructions-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const gameoverScreen = document.getElementById("gameover-screen");
  const levelCompleteScreen = document.getElementById("level-complete-screen");

  const startBtn = document.getElementById("start-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const menuCompleteBtn = document.getElementById("menu-complete-btn");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const menuSoundBtn = document.getElementById("menu-sound-btn");
  const levelBackBtn = document.getElementById("level-back-btn");
  const instructionsBackBtn = document.getElementById("instructions-back-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const restartPauseBtn = document.getElementById("restart-pause-btn");
  const restartBtn = document.getElementById("restart-btn");
  const menuGameoverBtn = document.getElementById("menu-gameover-btn");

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
    if (gameState === "playing" || gameState === "paused") {
      initLabLayout();
    }
  }

  // Lightweight Web Audio Synthesizer & Ambient Medieval Pad
  const audio = {
    ctx: null,
    muted: false,
    bgmTimer: null,
    bgmStep: 0,
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      this.startBGM();
    },
    startBGM() {
      if (this.bgmTimer || !this.ctx) return;
      const notes = [220, 261.63, 293.66, 329.63, 293.66, 261.63]; // A minor / Dorian medieval motif
      this.bgmTimer = setInterval(() => {
        if (this.muted || !this.ctx || gameState !== "playing") return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[this.bgmStep % notes.length], now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.025, now + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 1.1);
        this.bgmStep++;
      }, 1200);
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
      } else if (type === "switch") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.11);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === "victory") {
        const chord = [523.25, 659.25, 783.99];
        chord.forEach((freq, idx) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = "triangle";
          o.frequency.setValueAtTime(freq, now + idx * 0.08);
          g.gain.setValueAtTime(0.07, now + idx * 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
          o.connect(g);
          g.connect(this.ctx.destination);
          o.start(now + idx * 0.08);
          o.stop(now + idx * 0.08 + 0.45);
        });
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
  let ionsGuided = 0;
  let ionsRequired = 5;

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
  let tubePoints = [];
  let mirrors = [];
  let switches = [];
  let marginaliaObstacles = [];
  let driftingIons = [];
  let tubeQuadrupole = { x: 0, y: 0, radius: 68, angle: 0, inverted: false, phaseTime: 0, phase: 1 };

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

  function initLabLayout(currentWave = wave) {
    // Winding tube control points: Level 1 (7 pts), Level 2 (9 pts), Level 3 & 5 (11 pts)
    if (currentWave === 3 || currentWave >= 5) {
      tubePoints = [
        { x: width * 0.06, y: height * 0.78 },
        { x: width * 0.14, y: height * 0.22 },
        { x: width * 0.23, y: height * 0.76 },
        { x: width * 0.32, y: height * 0.24 },
        { x: width * 0.41, y: height * 0.72 },
        { x: width * 0.50, y: height * 0.30 },
        { x: width * 0.59, y: height * 0.74 },
        { x: width * 0.68, y: height * 0.24 },
        { x: width * 0.77, y: height * 0.76 },
        { x: width * 0.86, y: height * 0.22 },
        { x: width * 0.94, y: height * 0.72 },
      ];
    } else if (currentWave >= 2) {
      tubePoints = [
        { x: width * 0.06, y: height * 0.78 },
        { x: width * 0.16, y: height * 0.24 },
        { x: width * 0.28, y: height * 0.74 },
        { x: width * 0.40, y: height * 0.26 },
        { x: width * 0.50, y: height * 0.54 },
        { x: width * 0.62, y: height * 0.24 },
        { x: width * 0.74, y: height * 0.74 },
        { x: width * 0.86, y: height * 0.26 },
        { x: width * 0.94, y: height * 0.72 },
      ];
    } else {
      tubePoints = [
        { x: width * 0.08, y: height * 0.74 },
        { x: width * 0.20, y: height * 0.28 },
        { x: width * 0.36, y: height * 0.66 },
        { x: width * 0.50, y: height * 0.34 },
        { x: width * 0.64, y: height * 0.68 },
        { x: width * 0.80, y: height * 0.28 },
        { x: width * 0.92, y: height * 0.68 },
      ];
    }

    // Mirror panels placed at strategic bends (with targetAngle for smooth 45° rotation)
    mirrors = [
      { x: width * 0.26, y: height * 0.24, angle: Math.PI * 0.22, targetAngle: Math.PI * 0.22, len: 54 },
      { x: width * 0.74, y: height * 0.22, angle: -Math.PI * 0.22, targetAngle: -Math.PI * 0.22, len: 54 },
      { x: width * 0.50, y: height * 0.78, angle: 0, targetAngle: 0, len: 62 },
    ];
    if (currentWave >= 2) {
      mirrors.push({ x: width * 0.50, y: height * 0.20, angle: Math.PI * 0.15, targetAngle: Math.PI * 0.15, len: 54 });
    }

    // Interactive switches (1: Mirror Panels, 2: Quadrupole Field)
    switches = [
      { x: width * 0.18, y: height * 0.52, radius: 16, active: false, label: "I", role: "mirrors", pulse: 0 },
      { x: width * 0.82, y: height * 0.50, radius: 16, active: true, label: "II", role: "field", pulse: 0 },
    ];

    // Fading & moving marginalia ink obstacles along the margins
    const moveAmp = currentWave >= 4 ? 68 : (currentWave >= 2 ? 48 : 0);
    const inkSpeed = currentWave >= 4 ? 1.35 : 0.95;
    marginaliaObstacles = [
      { baseX: width * 0.12, baseY: height * 0.20, x: width * 0.12, y: height * 0.20, radius: 22, glyph: "❖", phase: 0, speed: inkSpeed, alpha: 1, moveAmp, moveFreq: 1.2 },
      { baseX: width * 0.88, baseY: height * 0.20, x: width * 0.88, y: height * 0.20, radius: 22, glyph: "❖", phase: 1.6, speed: inkSpeed, alpha: 1, moveAmp, moveFreq: 1.2 },
      { baseX: width * 0.14, baseY: height * 0.84, x: width * 0.14, y: height * 0.84, radius: 20, glyph: "✶", phase: 3.1, speed: inkSpeed + 0.15, alpha: 1, moveAmp, moveFreq: 1.5 },
      { baseX: width * 0.86, baseY: height * 0.84, x: width * 0.86, y: height * 0.84, radius: 20, glyph: "✶", phase: 4.7, speed: inkSpeed + 0.15, alpha: 1, moveAmp, moveFreq: 1.5 },
    ];
    if (currentWave >= 4) {
      marginaliaObstacles.push(
        { baseX: width * 0.34, baseY: height * 0.18, x: width * 0.34, y: height * 0.18, radius: 20, glyph: "❖", phase: 0.8, speed: inkSpeed, alpha: 1, moveAmp, moveFreq: 1.4 },
        { baseX: width * 0.66, baseY: height * 0.82, x: width * 0.66, y: height * 0.82, radius: 20, glyph: "✶", phase: 2.4, speed: inkSpeed + 0.1, alpha: 1, moveAmp, moveFreq: 1.4 }
      );
    }

    // Four-pole quadrupole system centered around the winding tube
    tubeQuadrupole = {
      x: width * 0.50,
      y: height * 0.52,
      radius: 68,
      angle: 0,
      inverted: false,
    };

    // Drifting ions with position, velocity, and faster speed in Level 2+
    const speedBase = currentWave >= 2 ? 0.075 : 0.045;
    const speedStep = currentWave >= 2 ? 0.015 : 0.01;
    driftingIons = [];
    for (let i = 0; i < 8; i++) {
      const t = i / 8;
      const pos = getTubePoint(t);
      driftingIons.push({
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        t,
        speed: speedBase + (i % 3) * speedStep,
        polarity: i % 2 === 0 ? "lapis" : "vermilion",
        radius: 7,
        offPathTimer: 0,
      });
    }
  }

  function resetGame(startingWave = 1) {
    score = 0;
    wave = startingWave;
    ionsRequired = startingWave <= 2 ? 5 : 5 + (startingWave - 2);
    waveTimer = 0;
    combo = 1;
    comboTimer = 0;
    screenShake = 0;
    spawnTimer = 0.6;
    ionsGuided = 0;
    player = createPlayer();
    bullets = [];
    enemies = [];
    particles = [];
    motes = [];
    initLabLayout();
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
    levelCompleteScreen.classList.add("hidden");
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

  function completeLevel1() {
    gameState = "levelcomplete";
    hud.classList.add("hidden");
    nextLevelBtn.classList.toggle("hidden", wave >= 5);
    levelCompleteScreen.classList.remove("hidden");
    audio.play("victory");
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
    if (ionProgressEl) {
      ionProgressEl.textContent = `${ionsGuided} / ${ionsRequired}`;
    }
    if (attemptsEl && player) {
      const attemptsLeft = Math.max(0, Math.ceil((player.health / player.maxHealth) * 3));
      attemptsEl.textContent = `${attemptsLeft} ♥`;
    }
    if (inkDangerEl) {
      const anyDangerous = marginaliaObstacles.some((obs) => obs.alpha > 0.35);
      inkDangerEl.textContent = anyDangerous ? "DANGER!" : "SAFE";
      inkDangerEl.style.color = anyDangerous ? COLORS.vermilion : COLORS.lapis;
    }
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

  function getTubePoint(t) {
    if (tubePoints.length < 2) return { x: width / 2, y: height / 2 };
    const segCount = tubePoints.length - 1;
    const scaled = Math.max(0, Math.min(segCount - 0.0001, t * segCount));
    const idx = Math.floor(scaled);
    const localT = scaled - idx;
    const p0 = tubePoints[idx];
    const p1 = tubePoints[idx + 1];
    return {
      x: p0.x + (p1.x - p0.x) * localT,
      y: p0.y + (p1.y - p0.y) * localT,
    };
  }

  function toggleSwitch(sw) {
    sw.active = !sw.active;
    sw.pulse = 1;
    if (sw.role === "mirrors") {
      for (const mir of mirrors) {
        mir.targetAngle += Math.PI / 4; // Rotate mirror panels 45 degrees
      }
    } else if (sw.role === "field") {
      tubeQuadrupole.inverted = !tubeQuadrupole.inverted; // Invert quadrupole field
    }
    spawnParticles(sw.x, sw.y, sw.active ? COLORS.gold : COLORS.lapis, 10, 140);
    audio.play("switch");
  }

  function getClosestTubePoint(x, y) {
    let bestDist = Infinity;
    let bestX = x;
    let bestY = y;
    for (let i = 0; i < tubePoints.length - 1; i++) {
      const a = tubePoints[i];
      const b = tubePoints[i + 1];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const lenSq = abx * abx + aby * aby || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / lenSq));
      const cx = a.x + abx * t;
      const cy = a.y + aby * t;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestDist) {
        bestDist = d;
        bestX = cx;
        bestY = cy;
      }
    }
    return { x: bestX, y: bestY, dist: bestDist };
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

    // Smoothly animate mirror panel rotation toward targetAngle
    for (const mir of mirrors) {
      mir.angle += (mir.targetAngle - mir.angle) * Math.min(1, 10 * dt);
    }

    // Update fading & moving marginalia ink obstacles & check player collision penalty
    for (const obs of marginaliaObstacles) {
      obs.phase += obs.speed * dt;
      obs.alpha = 0.5 + 0.5 * Math.sin(obs.phase);
      if (obs.moveAmp > 0) {
        obs.x = obs.baseX + Math.sin(obs.phase * obs.moveFreq) * obs.moveAmp;
        obs.y = obs.baseY + Math.cos(obs.phase * obs.moveFreq * 0.8) * (obs.moveAmp * 0.5);
      }

      if (obs.alpha > 0.35 && player && player.invulnTimer <= 0) {
        const dist = Math.hypot(player.x - obs.x, player.y - obs.y);
        if (dist < player.radius + obs.radius) {
          player.health -= 15;
          player.invulnTimer = 0.7;
          combo = 1;
          screenShake = 10;
          audio.play("damage");
          spawnParticles(player.x, player.y, COLORS.vermilion, 16, 220);
          if (player.health <= 0) {
            player.health = 0;
            updateHUD();
            endGame();
            return;
          }
        }
      }
    }

    // Decay switch pulse animations
    for (const sw of switches) {
      if (sw.pulse > 0) sw.pulse = Math.max(0, sw.pulse - dt * 2.5);
    }

    // Rotate tube quadrupole field alignment with Q / E
    if (keys.has("KeyQ")) tubeQuadrupole.angle -= 2.2 * dt;
    if (keys.has("KeyE")) tubeQuadrupole.angle += 2.2 * dt;

    // Alternating electric field: switches between positive and negative phases over time
    tubeQuadrupole.phaseTime += dt;
    tubeQuadrupole.phase = Math.sin(tubeQuadrupole.phaseTime * 2.4);
    const phaseSign = tubeQuadrupole.phase >= 0 ? 1 : -1;

    // Update drifting ions: tube-following, alternating quadrupole forces, and collisions
    for (const ion of driftingIons) {
      ion.t += ion.speed * dt;
      if (ion.t >= 1) {
        ion.t -= 1;
        ionsGuided = Math.min(ionsRequired, ionsGuided + 1);
        const exitPt = tubePoints[tubePoints.length - 1] || { x: width * 0.9, y: height * 0.7 };
        spawnParticles(exitPt.x, exitPt.y, COLORS.gold, 12, 160);
        audio.play("pickup");
        if (ionsGuided >= ionsRequired) {
          completeLevel1();
          return;
        }
      }

      const target = getTubePoint(ion.t);
      // Simplified physics: forward tube-guide force + subtle cross-tube drift in Level 2+
      const driftOffset = wave >= 2 ? Math.sin(ion.t * Math.PI * 4 + tubeQuadrupole.phaseTime) * 14 : 0;
      ion.vx += (target.x + driftOffset - ion.x) * 4.5 * dt;
      ion.vy += (target.y - ion.y) * 4.5 * dt;

      // Respond to the alternating 4-pole quadrupole system around the tube
      for (let i = 0; i < 4; i++) {
        const a = tubeQuadrupole.angle + (i * Math.PI) / 2;
        const px = tubeQuadrupole.x + Math.cos(a) * tubeQuadrupole.radius;
        const py = tubeQuadrupole.y + Math.sin(a) * tubeQuadrupole.radius;
        const baseLapis = tubeQuadrupole.inverted ? i % 2 !== 0 : i % 2 === 0;
        const isLapis = phaseSign > 0 ? baseLapis : !baseLapis;
        const polePolarity = isLapis ? "lapis" : "vermilion";

        const dx = ion.x - px;
        const dy = ion.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist > 6 && dist < 190) {
          const strength = (28000 * Math.abs(tubeQuadrupole.phase)) / (dist * dist + 140);
          const sign = polePolarity === ion.polarity ? 1 : -1;
          ion.vx += (dx / dist) * strength * sign * dt;
          ion.vy += (dy / dist) * strength * sign * dt;
        }
      }

      // Respond to the 4-pole quadrupole mechanism
      if (player) {
        for (let i = 0; i < 4; i++) {
          const a = player.angle + (i * Math.PI) / 2;
          const px = player.x + Math.cos(a) * player.poleRadius;
          const py = player.y + Math.sin(a) * player.poleRadius;
          const polePolarity = i % 2 === 0 ? "lapis" : "vermilion";

          const dx = ion.x - px;
          const dy = ion.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist > 4 && dist < 150) {
            const strength = 22000 / (dist * dist + 120);
            const sign = polePolarity === ion.polarity ? 1 : -1; // like repels, opposite attracts
            ion.vx += (dx / dist) * strength * sign * dt;
            ion.vy += (dy / dist) * strength * sign * dt;
          }
        }
      }

      // Damping & integration
      ion.vx *= Math.pow(0.25, dt);
      ion.vy *= Math.pow(0.25, dt);
      ion.x += ion.vx * dt;
      ion.y += ion.vy * dt;
      if (ion.offPathTimer > 0) ion.offPathTimer = Math.max(0, ion.offPathTimer - dt);

      // Keep ions inside the winding tube boundaries & give feedback on path loss
      const tubeRadius = 28;
      const closest = getClosestTubePoint(ion.x, ion.y);
      const maxOffset = tubeRadius - ion.radius;
      if (closest.dist > maxOffset && closest.dist > 0.001) {
        const nx = (ion.x - closest.x) / closest.dist;
        const ny = (ion.y - closest.y) / closest.dist;
        ion.x = closest.x + nx * maxOffset;
        ion.y = closest.y + ny * maxOffset;
        const dot = ion.vx * nx + ion.vy * ny;
        if (dot > 0) {
          ion.vx -= 1.6 * dot * nx;
          ion.vy -= 1.6 * dot * ny;
        }
        if (ion.offPathTimer <= 0) {
          ion.offPathTimer = 0.45;
          spawnParticles(ion.x, ion.y, COLORS.vermilion, 5, 90);
        }
      }

      // Collision with active marginalia ink obstacles
      for (const obs of marginaliaObstacles) {
        if (obs.alpha <= 0.35) continue;
        const dx = ion.x - obs.x;
        const dy = ion.y - obs.y;
        const dist = Math.hypot(dx, dy);
        const minDist = obs.radius + ion.radius;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          ion.x = obs.x + nx * minDist;
          ion.y = obs.y + ny * minDist;
          const dot = ion.vx * nx + ion.vy * ny;
          ion.vx -= 2 * dot * nx;
          ion.vy -= 2 * dot * ny;
        }
      }

      // Collision with mirror panels
      for (const mir of mirrors) {
        const dx = ion.x - mir.x;
        const dy = ion.y - mir.y;
        const cos = Math.cos(-mir.angle);
        const sin = Math.sin(-mir.angle);
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        if (Math.abs(lx) <= mir.len / 2 && Math.abs(ly) <= ion.radius + 5) {
          const nx = -Math.sin(mir.angle);
          const ny = Math.cos(mir.angle);
          const dot = ion.vx * nx + ion.vy * ny;
          ion.vx -= 2 * dot * nx;
          ion.vy -= 2 * dot * ny;
          ion.x += nx * (ly >= 0 ? 5 : -5);
          ion.y += ny * (ly >= 0 ? 5 : -5);
        }
      }

      // Collision with switches
      for (const sw of switches) {
        if (Math.hypot(ion.x - sw.x, ion.y - sw.y) < sw.radius + ion.radius) {
          toggleSwitch(sw);
          ion.vx *= -0.8;
          ion.vy *= -0.8;
        }
      }
    }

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

    // Beginner-friendly spawn rate in Level 1 tutorial room
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnTimer = wave === 1 ? 3.2 : Math.max(0.28, 1.25 - wave * 0.08);
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      // Mirror panel reflection
      for (const mir of mirrors) {
        const dx = b.x - mir.x;
        const dy = b.y - mir.y;
        const cos = Math.cos(-mir.angle);
        const sin = Math.sin(-mir.angle);
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        if (Math.abs(lx) <= mir.len / 2 && Math.abs(ly) <= b.radius + 5) {
          const nx = -Math.sin(mir.angle);
          const ny = Math.cos(mir.angle);
          const dot = b.vx * nx + b.vy * ny;
          b.vx -= 2 * dot * nx;
          b.vy -= 2 * dot * ny;
          b.x += nx * (ly >= 0 ? 6 : -6);
          b.y += ny * (ly >= 0 ? 6 : -6);
          spawnParticles(b.x, b.y, COLORS.gold, 4, 90);
          break;
        }
      }

      // Switch activation
      for (const sw of switches) {
        if (Math.hypot(b.x - sw.x, b.y - sw.y) < sw.radius + b.radius) {
          toggleSwitch(sw);
          bullets.splice(i, 1);
          b.life = 0;
          break;
        }
      }

      if (b.life <= 0 || b.x < -30 || b.x > width + 30 || b.y < -30 || b.y > height + 30) {
        if (bullets[i] === b) bullets.splice(i, 1);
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
    // Draw Level 1 Tutorial Room Instructions
    if (gameState === "playing" && wave === 1) {
      ctx.save();
      const boxW = Math.min(width - 40, 600);
      const boxX = (width - boxW) / 2;
      const boxY = 78;
      ctx.fillStyle = "rgba(246, 235, 208, 0.88)";
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.5;
      ctx.fillRect(boxX, boxY, boxW, 56);
      ctx.strokeRect(boxX, boxY, boxW, 56);

      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = "center";
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillText(`✦ FOLIO I — OBJECTIVE: GUIDE IONS (${ionsGuided} / ${ionsRequired}) ✦`, width / 2, boxY + 16);
      ctx.font = "11.5px Georgia, serif";
      ctx.fillStyle = "#5a4228";
      ctx.fillText("Q / E: Align Quadrupole  •  R: Invert Poles  •  1 / 2 or Click: Toggle Switches", width / 2, boxY + 34);
      ctx.fillText("Steer drifting ions through the winding tube & shatter anomalies with matching pulses.", width / 2, boxY + 48);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawLabApparatus() {
    // 1. Winding Tube
    if (tubePoints.length >= 2) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Outer brass/ink casing
      ctx.strokeStyle = "rgba(43, 29, 14, 0.35)";
      ctx.lineWidth = 58;
      ctx.beginPath();
      ctx.moveTo(tubePoints[0].x, tubePoints[0].y);
      for (let i = 1; i < tubePoints.length; i++) {
        ctx.lineTo(tubePoints[i].x, tubePoints[i].y);
      }
      ctx.stroke();

      // Inner glass/vellum channel
      ctx.strokeStyle = "rgba(246, 235, 208, 0.78)";
      ctx.lineWidth = 50;
      ctx.stroke();

      // Gold-leaf center guide
      ctx.strokeStyle = "rgba(154, 116, 22, 0.35)";
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 1.5 Four-Pole Quadrupole System around the tube
    if (tubeQuadrupole.x > 0) {
      ctx.save();
      // Outer brass housing ring
      ctx.strokeStyle = "rgba(154, 116, 22, 0.5)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(tubeQuadrupole.x, tubeQuadrupole.y, tubeQuadrupole.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 visually distinct electric poles (reflecting alternating phase)
      const phaseSign = tubeQuadrupole.phase >= 0 ? 1 : -1;
      const haloRadius = 18 + Math.abs(tubeQuadrupole.phase) * 10;
      for (let i = 0; i < 4; i++) {
        const a = tubeQuadrupole.angle + (i * Math.PI) / 2;
        const px = tubeQuadrupole.x + Math.cos(a) * tubeQuadrupole.radius;
        const py = tubeQuadrupole.y + Math.sin(a) * tubeQuadrupole.radius;
        const baseLapis = tubeQuadrupole.inverted ? i % 2 !== 0 : i % 2 === 0;
        const isLapis = phaseSign > 0 ? baseLapis : !baseLapis;
        const poleColor = isLapis ? COLORS.lapis : COLORS.vermilion;

        // Subtle electric field halo
        ctx.fillStyle = isLapis ? "rgba(27, 77, 137, 0.14)" : "rgba(158, 42, 43, 0.14)";
        ctx.beginPath();
        ctx.arc(px, py, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        // Pole body
        ctx.fillStyle = poleColor;
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pole sigil (+ / -)
        ctx.fillStyle = COLORS.parchmentLight;
        ctx.font = "bold 13px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isLapis ? "+" : "−", px, py + 0.5);
      }
      ctx.restore();
    }

    // 2. Drifting Ions (using their simulated x, y position)
    for (const ion of driftingIons) {
      const color = ion.polarity === "lapis" ? COLORS.lapis : COLORS.vermilion;
      ctx.save();
      if (ion.offPathTimer > 0) {
        ctx.strokeStyle = `rgba(158, 42, 43, ${ion.offPathTimer * 1.8})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ion.x, ion.y, ion.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ion.x, ion.y, ion.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.parchmentLight;
      ctx.font = "bold 9px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ion.polarity === "lapis" ? "+" : "−", ion.x, ion.y + 0.5);
      ctx.restore();
    }

    // 3. Mirror Panels
    for (const mir of mirrors) {
      ctx.save();
      ctx.translate(mir.x, mir.y);
      ctx.rotate(mir.angle);
      ctx.fillStyle = "#d9e6f2";
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.5;
      ctx.fillRect(-mir.len / 2, -4, mir.len, 8);
      ctx.strokeRect(-mir.len / 2, -4, mir.len, 8);
      ctx.restore();
    }

    // 4. Switches (with clear active/inactive states & pulse feedback)
    for (const sw of switches) {
      ctx.save();
      if (sw.pulse > 0) {
        ctx.strokeStyle = `rgba(200, 155, 43, ${sw.pulse * 0.8})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius + (1 - sw.pulse) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = sw.active ? COLORS.gold : COLORS.parchmentMid;
      ctx.strokeStyle = sw.active ? COLORS.ink : "rgba(43, 29, 14, 0.5)";
      ctx.lineWidth = sw.active ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.ink;
      ctx.font = "bold 12px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sw.label, sw.x, sw.y + 1);

      // Clear active/inactive state label underneath
      ctx.font = "bold 9px Georgia, serif";
      ctx.fillStyle = sw.active ? COLORS.vermilion : COLORS.inkSoft;
      ctx.fillText(sw.active ? "ON" : "OFF", sw.x, sw.y + sw.radius + 11);
      ctx.restore();
    }

    // 5. Fading Marginalia Ink Obstacles
    for (const obs of marginaliaObstacles) {
      ctx.save();
      ctx.globalAlpha = obs.alpha;
      const dangerous = obs.alpha > 0.35;
      ctx.fillStyle = dangerous ? "rgba(158, 42, 43, 0.16)" : "rgba(43, 29, 14, 0.08)";
      ctx.strokeStyle = dangerous ? COLORS.vermilion : COLORS.ink;
      ctx.lineWidth = dangerous ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dangerous ? COLORS.vermilion : COLORS.ink;
      ctx.font = "18px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(obs.glyph, obs.x, obs.y + 1);
      ctx.restore();
    }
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

    drawLabApparatus();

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

    // Draw Level 1 Tutorial Room Instructions
    if (gameState === "playing" && wave === 1) {
      ctx.save();
      const boxW = Math.min(width - 40, 600);
      const boxX = (width - boxW) / 2;
      const boxY = 78;
      ctx.fillStyle = "rgba(246, 235, 208, 0.88)";
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.5;
      ctx.fillRect(boxX, boxY, boxW, 56);
      ctx.strokeRect(boxX, boxY, boxW, 56);

      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = "center";
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillText(`✦ FOLIO I — OBJECTIVE: GUIDE IONS (${ionsGuided} / ${ionsRequired}) ✦`, width / 2, boxY + 16);
      ctx.font = "11.5px Georgia, serif";
      ctx.fillStyle = "#5a4228";
      ctx.fillText("Q / E: Align Quadrupole  •  R: Invert Poles  •  1 / 2 or Click: Toggle Switches", width / 2, boxY + 34);
      ctx.fillText("Steer drifting ions through the winding tube & shatter anomalies with matching pulses.", width / 2, boxY + 48);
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
    } else if (e.code === "Digit1" && gameState === "playing" && switches[0]) {
      toggleSwitch(switches[0]);
    } else if (e.code === "Digit2" && gameState === "playing" && switches[1]) {
      toggleSwitch(switches[1]);
    } else if (e.code === "KeyR") {
      if (gameState === "playing") {
        tubeQuadrupole.inverted = !tubeQuadrupole.inverted;
        audio.play("dash");
      } else if (gameState === "gameover" || gameState === "levelcomplete" || gameState === "paused") {
        startGame(wave);
      }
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
    if (e.button === 0) {
      if (gameState === "playing") {
        for (const sw of switches) {
          if (Math.hypot(e.clientX - sw.x, e.clientY - sw.y) <= sw.radius + 6) {
            toggleSwitch(sw);
            return;
          }
        }
      }
      mouse.down = true;
    }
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
  nextLevelBtn.addEventListener("click", () => startGame(wave + 1));
  menuCompleteBtn.addEventListener("click", () => {
    levelCompleteScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    gameState = "start";
  });
  menuGameoverBtn.addEventListener("click", () => {
    gameoverScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    gameState = "start";
  });
  resumeBtn.addEventListener("click", togglePause);
  restartPauseBtn.addEventListener("click", () => startGame(1));
  restartBtn.addEventListener("click", () => startGame(1));

  // Initialize
  resizeCanvas();
  requestAnimationFrame(loop);
})();
