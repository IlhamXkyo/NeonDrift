/**
 * NightDrift // Main Game Controller & Camera Loop
 */

class GameEngine {
  constructor() {
    this.container = document.getElementById('game-canvas');
    this.screenMenu = document.getElementById('screen-menu');
    this.screenGameover = document.getElementById('screen-gameover');

    // UI Elements
    this.hudScore = document.getElementById('hud-score');
    this.hudDistance = document.getElementById('hud-distance');
    this.hudSpeed = document.getElementById('hud-speed');
    this.hudGear = document.getElementById('hud-gear');
    this.nitroFill = document.getElementById('nitro-fill');
    this.nitroPct = document.getElementById('nitro-pct');
    this.driftBar = document.getElementById('drift-bar-container');
    this.driftMultText = document.getElementById('drift-mult');
    this.driftProgress = document.getElementById('drift-progress');
    this.alertBox = document.getElementById('hud-alert-box');
    this.alertText = document.getElementById('hud-alert-text');

    // Game Over stats
    this.goScore = document.getElementById('go-score');
    this.goDistance = document.getElementById('go-distance');
    this.goDrift = document.getElementById('go-drift');
    this.goBest = document.getElementById('go-best');

    // State
    this.state = 'MENU'; // 'MENU', 'PLAYING', 'GAMEOVER'
    this.score = 0;
    this.distance = 0; // in meters
    this.driftScore = 0;
    this.maxDriftScore = 0;
    this.driftMultiplier = 1.0;
    this.driftDuration = 0;
    this.bestScore = this.loadBestScore();

    // Pending UI timers
    this.gameoverTimer = null;
    this.alertTimer = null;

    // Inputs
    this.inputs = {
      steer: 0,
      drift: false,
      boost: false
    };

    // Camera shake
    this.shakeIntensity = 0;

    this.init();
  }

  loadBestScore() {
    try {
      const raw = localStorage.getItem('nightdrift_best');
      return window.NeonDriftLogic ? window.NeonDriftLogic.parseBestScore(raw) : Math.max(0, parseInt(raw || '0', 10) || 0);
    } catch {
      return 0;
    }
  }

  saveBestScore(value) {
    try {
      localStorage.setItem('nightdrift_best', String(value));
    } catch {
      // Ignore storage errors in restricted/private contexts.
    }
  }

  init() {
    // 1. Scene & Renderer
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0d0f14, 0.005);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(55, aspect, 0.1, 800);
    this.camera.position.set(0, 3.8, 7.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x0d0f14, 1);
    this.container.appendChild(this.renderer.domElement);

    // 2. Night Lighting
    const hemiLight = new THREE.HemisphereLight(0x334155, 0x0f172a, 0.6);
    this.scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0x94a3b8, 0.7);
    moonLight.position.set(20, 50, -40);
    this.scene.add(moonLight);

    // 3. Audio & Subsystems
    this.sound = new SoundSystem();
    this.player = new PlayerCar(this.scene);
    this.world = new WorldManager(this.scene);

    // 4. Input & UI Bindings
    this.setupInputs();
    this.setupUI();

    // 5. Window Resize & Lifecycle
    this.rafId = null;
    this.isDisposed = false;
    this._onResize = () => this.onResize();
    this._onVisibilityChange = () => {
      if (document.hidden) {
        this.sound.silenceEffects();
      } else {
        this.lastTime = performance.now();
      }
    };
    this._onBeforeUnload = () => this.cleanup();
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    window.addEventListener('beforeunload', this._onBeforeUnload);

    // 6. Game Loop
    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  cleanup() {
    if (this.isDisposed) return;
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.gameoverTimer !== null) clearTimeout(this.gameoverTimer);
    if (this.alertTimer !== null) clearTimeout(this.alertTimer);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    window.removeEventListener('beforeunload', this._onBeforeUnload);
    this.sound.cleanup();
    this.world.dispose();
    this.renderer.dispose();
  }

  setupInputs() {
    const keys = {};
    const touchState = { steer: 0, drift: false, boost: false };

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keys[e.code] = true;
      if (this.state === 'MENU' && (e.code === 'Enter' || e.code === 'Space')) {
        this.startGame();
      } else if (this.state === 'GAMEOVER' && (e.code === 'Enter' || e.code === 'Space')) {
        this.restartGame();
      } else if (e.code === 'KeyM') {
        this.toggleRadio();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      Object.keys(keys).forEach((code) => {
        keys[code] = false;
      });
      touchState.steer = 0;
      touchState.drift = false;
      touchState.boost = false;
    });

    this.pollKeys = () => {
      let steer = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) steer -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer += 1;
      if (touchState.steer !== 0) steer = touchState.steer;

      this.inputs.steer = steer;
      this.inputs.drift = Boolean(keys['Space'] || keys['KeyS'] || keys['ArrowDown'] || touchState.drift);
      this.inputs.boost = Boolean(keys['KeyW'] || keys['ShiftLeft'] || keys['ShiftRight'] || keys['ArrowUp'] || touchState.boost);
    };

    // Touch controls for mobile
    const btnLeft = document.getElementById('touch-left');
    const btnRight = document.getElementById('touch-right');
    const btnDrift = document.getElementById('touch-drift');
    const btnBoost = document.getElementById('touch-boost');

    const bindTouch = (elem, onPress, onRelease) => {
      if (!elem) return;
      elem.addEventListener('touchstart', (e) => { e.preventDefault(); onPress(); }, { passive: false });
      elem.addEventListener('touchend', (e) => { e.preventDefault(); onRelease(); }, { passive: false });
      elem.addEventListener('touchcancel', () => { onRelease(); });
    };

    bindTouch(btnLeft, () => { touchState.steer = -1; }, () => { if (touchState.steer === -1) touchState.steer = 0; });
    bindTouch(btnRight, () => { touchState.steer = 1; }, () => { if (touchState.steer === 1) touchState.steer = 0; });
    bindTouch(btnDrift, () => { touchState.drift = true; }, () => { touchState.drift = false; });
    bindTouch(btnBoost, () => { touchState.boost = true; }, () => { touchState.boost = false; });
  }

  toggleRadio() {
    const active = this.sound.toggleMute();
    const btn = document.getElementById('btn-radio-toggle');
    if (btn) {
      btn.textContent = active ? 'ON' : 'OFF';
      btn.setAttribute('aria-pressed', active ? 'false' : 'true');
      btn.setAttribute('aria-label', active ? 'Mute radio' : 'Unmute radio');
    }
  }

  setupUI() {
    // Start button
    document.getElementById('btn-start').addEventListener('click', () => this.startGame());
    document.getElementById('btn-retry').addEventListener('click', () => this.restartGame());

    // Radio Mute
    document.getElementById('btn-radio-toggle').addEventListener('click', () => {
      this.toggleRadio();
    });

    // Car Selection
    const carOpts = document.querySelectorAll('.car-opt');
    carOpts.forEach((opt) => {
      opt.addEventListener('click', () => {
        carOpts.forEach((o) => {
          o.classList.remove('active');
          o.setAttribute('aria-pressed', 'false');
        });
        opt.classList.add('active');
        opt.setAttribute('aria-pressed', 'true');
        const carType = opt.dataset.car;
        this.player.setCarTheme(carType);
      });
    });
  }

  async startGame() {
    try {
      await this.sound.init();
    } catch {
      // Allow gameplay to start even if Web Audio is blocked by browser policy.
    }
    this.screenMenu.classList.remove('active');
    this.state = 'PLAYING';
  }

  restartGame() {
    if (this.gameoverTimer !== null) {
      clearTimeout(this.gameoverTimer);
      this.gameoverTimer = null;
    }
    if (this.alertTimer !== null) {
      clearTimeout(this.alertTimer);
      this.alertTimer = null;
    }

    this.screenGameover.classList.remove('active');
    this.alertBox.className = 'hud-center-alert';
    this.alertText.textContent = '';

    this.score = 0;
    this.distance = 0;
    this.driftScore = 0;
    this.maxDriftScore = 0;
    this.driftMultiplier = 1.0;
    this.driftDuration = 0;
    this.shakeIntensity = 0;

    this.player.reset();
    this.world.reset();
    this.updateHUD();
    this.state = 'PLAYING';
  }

  triggerAlert(text, type) {
    if (this.alertTimer !== null) {
      clearTimeout(this.alertTimer);
    }
    this.alertText.textContent = text;
    this.alertBox.className = `hud-center-alert show ${type}`;
    this.alertTimer = setTimeout(() => {
      this.alertBox.classList.remove('show');
      this.alertTimer = null;
    }, 1200);
  }

  onNearMiss() {
    this.sound.playNearMiss();
    const bonus = window.NeonDriftLogic
      ? window.NeonDriftLogic.calculateNearMissBonus(this.driftMultiplier)
      : 500 * Math.round(this.driftMultiplier);
    this.score += bonus;
    this.triggerAlert(`CLOSE CALL +${bonus}`, 'near-miss');
    this.shakeIntensity = 0.3;
  }

  gameOver() {
    this.state = 'GAMEOVER';
    this.sound.silenceEffects();
    this.sound.playCrash();
    this.shakeIntensity = 1.5;

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveBestScore(this.bestScore);
    }

    this.goScore.textContent = this.score.toLocaleString();
    this.goDistance.textContent = `${(this.distance / 1000).toFixed(1)} km`;
    this.goDrift.textContent = `${Math.round(this.maxDriftScore)} pts`;
    this.goBest.textContent = this.bestScore.toLocaleString();

    if (this.gameoverTimer !== null) {
      clearTimeout(this.gameoverTimer);
    }
    this.gameoverTimer = setTimeout(() => {
      this.gameoverTimer = null;
      if (this.state === 'GAMEOVER') {
        this.screenGameover.classList.add('active');
      }
    }, 800);
  }

  updateCamera(dt) {
    // Third-person smooth chase camera
    const targetX = this.player.position.x * 0.7;
    const targetY = 3.4;
    const targetZ = this.player.position.z + 7.2;

    this.camera.position.x += (targetX - this.camera.position.x) * dt * 8;
    this.camera.position.y += (targetY - this.camera.position.y) * dt * 8;
    this.camera.position.z = targetZ;

    // Look slightly ahead of car
    const lookTarget = new THREE.Vector3(
      this.player.position.x * 0.4,
      1.2,
      this.player.position.z - 25
    );

    // Apply Camera Shake
    if (this.shakeIntensity > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 3.0);
    }

    this.camera.lookAt(lookTarget);

    // Dynamic FOV for high speed / nitro sensation
    const targetFOV = this.player.isBoosting ? 65 : 55;
    this.camera.fov += (targetFOV - this.camera.fov) * dt * 4;
    this.camera.updateProjectionMatrix();
  }

  updateHUD() {
    const spd = Math.round(this.player.speed);
    this.hudSpeed.textContent = spd;
    this.hudScore.textContent = this.score.toLocaleString();
    this.hudDistance.textContent = `${(this.distance / 1000).toFixed(1)} `;
    const unit = document.createElement('small');
    unit.textContent = 'km';
    this.hudDistance.appendChild(unit);

    // Gear logic
    const gear = window.NeonDriftLogic
      ? window.NeonDriftLogic.calculateGear(spd)
      : (spd > 180 ? 5 : spd > 140 ? 4 : spd > 95 ? 3 : spd > 50 ? 2 : 1);
    this.hudGear.textContent = gear;

    // Nitro gauge
    const nitroPct = Math.round(this.player.nitro);
    this.nitroFill.style.width = `${nitroPct}%`;
    this.nitroPct.textContent = `${nitroPct}%`;

    // Drift UI
    if (this.player.isDrifting) {
      this.driftBar.classList.add('active');
      this.driftMultText.textContent = `x${this.driftMultiplier.toFixed(1)}`;
      const progress = ((this.driftMultiplier - 1.0) / 4.0) * 100;
      this.driftProgress.style.width = `${progress}%`;
    } else {
      this.driftBar.classList.remove('active');
    }
  }

  loop(currentTime) {
    if (this.isDisposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    if (document.hidden) return;

    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.05);
    this.lastTime = currentTime;

    if (this.state === 'PLAYING') {
      this.pollKeys();

      // Update Player
      this.player.update(dt, this.inputs);

      // Distance & Score increment
      const speedMs = this.player.speed / 3.6;
      this.distance += speedMs * dt;
      this.score += Math.round(speedMs * dt * 1.5);

      // Drift Score Multiplier
      if (this.player.isDrifting) {
        this.driftDuration += dt;
        this.driftMultiplier = window.NeonDriftLogic
          ? window.NeonDriftLogic.calculateDriftMultiplier(this.driftDuration)
          : Math.min(5.0, 1.0 + this.driftDuration * 1.2);
        const driftPoints = Math.round(dt * 120 * this.driftMultiplier);
        this.driftScore += driftPoints;
        this.score += driftPoints;
        this.maxDriftScore = Math.max(this.maxDriftScore, this.driftScore);
      } else {
        this.driftDuration = 0;
        this.driftMultiplier = 1.0;
        this.driftScore = 0;
      }

      // Update World (Traffic & Road)
      this.world.update(
        dt,
        this.player.speed,
        this.player.position,
        this.player.driftIntensity,
        () => this.onNearMiss()
      );

      // Update Audio
      this.sound.updateEngine(this.player.speed, this.player.isBoosting);
      this.sound.updateSkid(this.player.driftIntensity);

      // Check Collision with Traffic
      if (this.world.checkCollision(this.player.position)) {
        this.gameOver();
      }

      this.updateHUD();
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }
}

// Instantiate on load
document.addEventListener('DOMContentLoaded', () => {
  new GameEngine();
});
