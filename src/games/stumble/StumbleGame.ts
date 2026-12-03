import * as THREE from 'three';
import { ControllerInputState } from '../../net/BinaryProtocol';
import { HostSDKContext, PlatformGame, PlatformPlayer } from '../../sdk/GameSDK';
import { STUMBLE_CHARACTERS, getStumbleCharacter } from '../../sdk/StumbleCharacters';
import { buildStumbleCourse, StumbleCourseData, updateStumbleCourse } from './StumbleCourse';
import {
  computeBotStumbleInput,
  createBeanRacer,
  stepStumblePhysics,
  StumbleRacer,
} from './StumblePhysics';

interface ViewportRect {
  vx: number;
  vy: number;
  vw: number;
  vh: number;
  cssLeft: string;
  cssTop: string;
  cssWidth: string;
  cssHeight: string;
}

export class StumbleGame implements PlatformGame {
  readonly id = 'stumble-guys-3d';
  readonly title = 'Stumble Rush 3D';
  readonly subtitle = '4-player 3D obstacle race with dynamic split-screen cameras';
  readonly badge = '1-4P • Obstacle Race';
  readonly accentColor = '#f43f5e';
  readonly coverImage = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="320" cy="180" r="88" fill="#facc15" opacity="0.22"/><text x="320" y="175" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="44" fill="#ffffff">STUMBLE RUSH</text><text x="320" y="215" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="18" fill="#fef08a">4-PLAYER OBSTACLE RACE</text></svg>'
  )}`;
  readonly minPlayers = 1;
  readonly maxPlayers = 4;
  readonly controllerLayout = 'arena-dpad' as const;

  private container: HTMLElement | null = null;
  private sdk: HostSDKContext | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private course: StumbleCourseData | null = null;
  private racers: StumbleRacer[] = [];
  private cameras: THREE.PerspectiveCamera[] = [];
  private camTargets: THREE.Vector3[] = [];
  private rafId: number | null = null;
  private lastTime = 0;
  private raceTime = 0;
  private countdown = 3.2;
  private showAllFourViewports = false;
  private currentRound: 1 | 2 | 3 = 1;
  private roundEnded = false;
  private roundTransitionTimer = 0;
  private finishGraceTimer = 0;

  private hudLayer: HTMLElement | null = null;
  private roundBannerEl: HTMLElement | null = null;
  private centerBanner: HTMLElement | null = null;
  private podiumOverlay: HTMLElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private viewportCells: Array<{
    root: HTMLElement;
    rankEl: HTMLElement;
    progressBar: HTMLElement;
    progressTxt: HTMLElement;
    statusEl: HTMLElement;
  }> = [];

  mount(container: HTMLElement, sdk: HostSDKContext): void {
    this.container = container;
    this.sdk = sdk;
    this.raceTime = 0;
    this.countdown = 3.2;
    this.showAllFourViewports = false;
    this.currentRound = 1;
    this.roundEnded = false;
    this.roundTransitionTimer = 0;
    this.finishGraceTimer = 0;

    container.innerHTML = '';
    container.style.position = 'relative';
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.overflow = 'hidden';
    container.style.background = '#0f172a';

    // Three.js Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setScissorTest(true);
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    // Scene & Sky
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x38bdf8);
    scene.fog = new THREE.Fog(0x38bdf8, 65, 210);
    this.scene = scene;

    // Lights
    const hemi = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.95);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.25);
    dir.position.set(28, 52, 24);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 5;
    dir.shadow.camera.far = 160;
    dir.shadow.camera.left = -40;
    dir.shadow.camera.right = 40;
    dir.shadow.camera.top = 40;
    dir.shadow.camera.bottom = -40;
    scene.add(dir);

    // Course (Round 1)
    this.course = buildStumbleCourse(scene, 1);
    scene.background = new THREE.Color(this.course.skyColor);
    scene.fog = new THREE.Fog(this.course.skyColor, 65, 210);

    // Build 4 racers with unique superhero characters (no duplicates allowed)
    const usedHeroIds = new Set<string>();
    const pickUnusedHero = (preferredId: string | undefined, slot: number) => {
      if (preferredId && !usedHeroIds.has(preferredId)) {
        const found = STUMBLE_CHARACTERS.find((c) => c.id === preferredId);
        if (found) {
          usedHeroIds.add(found.id);
          return found;
        }
      }
      const fallback =
        STUMBLE_CHARACTERS.find((c) => !usedHeroIds.has(c.id)) ??
        getStumbleCharacter(undefined, slot);
      usedHeroIds.add(fallback.id);
      return fallback;
    };

    const connected = sdk.getPlayers().slice(0, 4);
    const roster: PlatformPlayer[] = connected.map((p) => {
      const hero = pickUnusedHero(p.characterId, p.slot);
      return {
        ...p,
        characterId: hero.id,
        color: hero.color,
      };
    });

    for (let i = roster.length; i < 4; i++) {
      const hero = pickUnusedHero(undefined, i);
      roster.push({
        id: `stumble-bot-${i}`,
        slot: i,
        name: `${hero.name} (Bot)`,
        color: hero.color,
        characterId: hero.id,
        isBot: true,
        botLevel: 'medium',
        connected: true,
        transport: 'bot',
        pingMs: 0,
      });
    }

    this.racers = [];
    this.cameras = [];
    this.camTargets = [];

    roster.forEach((p, idx) => {
      const spawnX = (idx - 1.5) * 2.6;
      const racer = createBeanRacer(p, spawnX, 0.1, 1.0);
      scene.add(racer.mesh);
      this.racers.push(racer);

      const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.2, 280);
      cam.position.set(spawnX, 5.2, 9.5);
      const tgt = new THREE.Vector3(spawnX, 1.5, -4);
      cam.lookAt(tgt);
      this.cameras.push(cam);
      this.camTargets.push(tgt);
    });

    this.buildOverlayUI(container);
    this.updateRoundBanner();
    this.updateSkipButtonVisibility();
    this.rebuildViewportHUD();

    window.addEventListener('resize', this.handleResize);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private buildOverlayUI(container: HTMLElement): void {
    const hudLayer = document.createElement('div');
    hudLayer.style.cssText =
      'position:absolute;inset:0;pointer-events:none;z-index:10;font-family:system-ui,-apple-system,sans-serif;';
    container.appendChild(hudLayer);
    this.hudLayer = hudLayer;

    // Top-center Round & Elimination banner
    const roundBanner = document.createElement('div');
    roundBanner.style.cssText =
      'position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:30;padding:7px 16px;border-radius:999px;background:rgba(15,23,42,0.82);border:1.5px solid rgba(250,204,21,0.55);color:#fef08a;font-weight:900;font-size:12px;letter-spacing:0.6px;pointer-events:none;backdrop-filter:blur(6px);white-space:nowrap;';
    container.appendChild(roundBanner);
    this.roundBannerEl = roundBanner;

    // Top-right toolbar (View toggle + Exit)
    const toolbar = document.createElement('div');
    toolbar.style.cssText =
      'position:absolute;top:12px;right:12px;z-index:30;display:flex;gap:8px;pointer-events:auto;';

    const viewBtn = document.createElement('button');
    viewBtn.textContent = 'View: Auto';
    viewBtn.style.cssText =
      'padding:7px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.78);color:#fff;font-weight:700;font-size:12px;cursor:pointer;backdrop-filter:blur(6px);';
    viewBtn.onclick = () => {
      this.showAllFourViewports = !this.showAllFourViewports;
      viewBtn.textContent = this.showAllFourViewports ? 'View: 4 Split' : 'View: Auto';
      this.rebuildViewportHUD();
    };
    toolbar.appendChild(viewBtn);

    const skipBtn = document.createElement('button');
    skipBtn.textContent = 'Skip AI → Winner';
    skipBtn.style.cssText =
      'display:none;padding:7px 14px;border-radius:10px;border:1px solid rgba(250,204,21,0.7);background:rgba(234,179,8,0.92);color:#0f172a;font-weight:900;font-size:12px;cursor:pointer;';
    skipBtn.onclick = () => this.skipToWinner();
    toolbar.appendChild(skipBtn);
    this.skipBtn = skipBtn;

    const exitBtn = document.createElement('button');
    exitBtn.textContent = 'Exit to Hub';
    exitBtn.style.cssText =
      'padding:7px 14px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(244,63,94,0.88);color:#fff;font-weight:800;font-size:12px;cursor:pointer;';
    exitBtn.onclick = () => this.sdk?.exitToHub();
    toolbar.appendChild(exitBtn);

    container.appendChild(toolbar);

    // Center countdown banner
    const banner = document.createElement('div');
    banner.style.cssText =
      'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:25;padding:16px 34px;border-radius:20px;background:rgba(15,23,42,0.82);border:2px solid rgba(250,204,21,0.7);color:#facc15;font-size:54px;font-weight:900;letter-spacing:2px;text-shadow:0 4px 16px rgba(0,0,0,0.6);pointer-events:none;';
    container.appendChild(banner);
    this.centerBanner = banner;

    // Podium overlay (hidden until race ends)
    const podium = document.createElement('div');
    podium.style.cssText =
      'display:none;position:absolute;inset:0;z-index:35;background:rgba(15,23,42,0.82);backdrop-filter:blur(8px);align-items:center;justify-content:center;flex-direction:column;gap:16px;color:#fff;';
    container.appendChild(podium);
    this.podiumOverlay = podium;
  }

  private updateSkipButtonVisibility(): void {
    if (!this.skipBtn) return;
    const activeHumans = this.racers.filter((r) => !r.eliminated && !r.isBot);
    const isFinalComplete = this.roundEnded && this.currentRound === 3;
    this.skipBtn.style.display = activeHumans.length === 0 && !isFinalComplete ? 'block' : 'none';
  }

  private skipToWinner(): void {
    const active = this.racers.filter((r) => !r.eliminated);
    if (active.length === 0) return;

    this.currentRound = 3;
    this.roundEnded = true;
    this.roundTransitionTimer = 0;
    this.finishGraceTimer = 0;
    if (this.centerBanner) this.centerBanner.style.display = 'none';

    const sortedActive = [...active].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      if (Math.abs(b.progress - a.progress) > 0.001) return b.progress - a.progress;
      return Math.random() - 0.5;
    });

    sortedActive.forEach((r, idx) => {
      if (idx > 0) r.eliminated = true;
    });

    const winner = sortedActive[0];
    this.updateRoundBanner();
    this.updateSkipButtonVisibility();

    if (this.podiumOverlay) {
      this.podiumOverlay.innerHTML = `
        <div style="font-size:38px;font-weight:900;color:#facc15;letter-spacing:1px;">CHAMPION CROWNED!</div>
        <div style="font-size:13px;font-weight:700;color:#94a3b8;">AI vs AI Skipped</div>
        <div style="font-size:20px;font-weight:800;color:#fff;">Winner: <span style="color:${winner.color};">${winner.name}</span></div>
        <div style="display:flex;flex-direction:column;gap:10px;min-width:320px;">
          ${sortedActive
            .map(
              (r, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-radius:12px;background:rgba(255,255,255,0.1);border-left:5px solid ${r.color};">
              <span style="font-weight:800;">#${idx + 1} ${r.name}</span>
              <span style="color:${idx === 0 ? '#fde047' : '#f87171'};font-weight:800;">${idx === 0 ? 'CHAMPION' : 'ELIMINATED'}</span>
            </div>`
            )
            .join('')}
        </div>
      `;
      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:12px;margin-top:8px;';
      const hubBtn = document.createElement('button');
      hubBtn.textContent = 'Back to Hub';
      hubBtn.style.cssText =
        'padding:10px 20px;border-radius:12px;border:none;background:#f43f5e;color:#fff;font-weight:800;cursor:pointer;';
      hubBtn.onclick = () => this.sdk?.exitToHub();
      btnRow.appendChild(hubBtn);
      this.podiumOverlay.appendChild(btnRow);
      this.podiumOverlay.style.display = 'flex';
    }
  }

  private getQualifyCount(): number {
    if (this.currentRound === 1) return 3;
    if (this.currentRound === 2) return 2;
    return 1;
  }

  private updateRoundBanner(): void {
    if (!this.roundBannerEl || !this.course) return;
    const q = this.getQualifyCount();
    const goalTxt = q === 1 ? 'WINNER TAKES ALL' : `TOP ${q} QUALIFY (1 ELIMINATED)`;
    const timerTxt =
      this.finishGraceTimer > 0 ? ` • ENDING IN ${Math.ceil(this.finishGraceTimer)}s` : '';
    this.roundBannerEl.textContent = `ROUND ${this.currentRound}/3 • ${this.course.courseName.toUpperCase()} • ${goalTxt}${timerTxt}`;
  }

  private getSplitTargets(): StumbleRacer[] {
    const active = this.racers.filter((r) => !r.eliminated);
    if (this.showAllFourViewports) {
      return active;
    }
    const activeHumans = active.filter((r) => !r.isBot);
    if (activeHumans.length >= 1) {
      return activeHumans;
    }
    return active;
  }

  /**
   * Computes exact WebGL & CSS viewport rectangles:
   * - 1 player: Fullscreen
   * - 2 players: Left | Right
   * - 3 players: Left | Center | Right
   * - 4 players: Top-Left | Top-Right | Bottom-Left | Bottom-Right
   */
  private computeViewports(count: number, w: number, h: number): ViewportRect[] {
    if (count <= 1) {
      return [
        {
          vx: 0,
          vy: 0,
          vw: w,
          vh: h,
          cssLeft: '0%',
          cssTop: '0%',
          cssWidth: '100%',
          cssHeight: '100%',
        },
      ];
    }

    if (count === 2) {
      const halfW = Math.floor(w / 2);
      return [
        {
          vx: 0,
          vy: 0,
          vw: halfW,
          vh: h,
          cssLeft: '0%',
          cssTop: '0%',
          cssWidth: '50%',
          cssHeight: '100%',
        },
        {
          vx: halfW,
          vy: 0,
          vw: w - halfW,
          vh: h,
          cssLeft: '50%',
          cssTop: '0%',
          cssWidth: '50%',
          cssHeight: '100%',
        },
      ];
    }

    if (count === 3) {
      // 3 players: Left | Center | Right
      const colW = Math.floor(w / 3);
      return [
        {
          vx: 0,
          vy: 0,
          vw: colW,
          vh: h,
          cssLeft: '0%',
          cssTop: '0%',
          cssWidth: '33.3333%',
          cssHeight: '100%',
        },
        {
          vx: colW,
          vy: 0,
          vw: colW,
          vh: h,
          cssLeft: '33.3333%',
          cssTop: '0%',
          cssWidth: '33.3334%',
          cssHeight: '100%',
        },
        {
          vx: colW * 2,
          vy: 0,
          vw: w - colW * 2,
          vh: h,
          cssLeft: '66.6667%',
          cssTop: '0%',
          cssWidth: '33.3333%',
          cssHeight: '100%',
        },
      ];
    }

    // 4 players: Top-Left | Top-Right | Bottom-Left | Bottom-Right
    const halfW = Math.floor(w / 2);
    const halfH = Math.floor(h / 2);
    return [
      {
        // Top-Left (WebGL vy is from bottom)
        vx: 0,
        vy: halfH,
        vw: halfW,
        vh: h - halfH,
        cssLeft: '0%',
        cssTop: '0%',
        cssWidth: '50%',
        cssHeight: '50%',
      },
      {
        // Top-Right
        vx: halfW,
        vy: halfH,
        vw: w - halfW,
        vh: h - halfH,
        cssLeft: '50%',
        cssTop: '0%',
        cssWidth: '50%',
        cssHeight: '50%',
      },
      {
        // Bottom-Left
        vx: 0,
        vy: 0,
        vw: halfW,
        vh: halfH,
        cssLeft: '0%',
        cssTop: '50%',
        cssWidth: '50%',
        cssHeight: '50%',
      },
      {
        // Bottom-Right
        vx: halfW,
        vy: 0,
        vw: w - halfW,
        vh: halfH,
        cssLeft: '50%',
        cssTop: '50%',
        cssWidth: '50%',
        cssHeight: '50%',
      },
    ];
  }

  private rebuildViewportHUD(): void {
    if (!this.hudLayer) return;
    this.hudLayer.innerHTML = '';
    this.viewportCells = [];

    const targets = this.getSplitTargets();
    const rects = this.computeViewports(targets.length, 100, 100);

    targets.forEach((racer, idx) => {
      const rect = rects[idx];
      const cell = document.createElement('div');
      cell.style.cssText = `position:absolute;left:${rect.cssLeft};top:${rect.cssTop};width:${rect.cssWidth};height:${rect.cssHeight};border:1.5px solid rgba(255,255,255,0.28);box-sizing:border-box;pointer-events:none;`;

      const topBar = document.createElement('div');
      topBar.style.cssText =
        'position:absolute;top:10px;left:10px;display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(15,23,42,0.72);color:#fff;font-size:12px;font-weight:700;backdrop-filter:blur(4px);';

      const dot = document.createElement('span');
      dot.style.cssText = `width:10px;height:10px;border-radius:50%;background:${racer.color};display:inline-block;`;
      topBar.appendChild(dot);

      const nameEl = document.createElement('span');
      nameEl.textContent = racer.name;
      topBar.appendChild(nameEl);

      const rankEl = document.createElement('span');
      rankEl.style.cssText =
        'padding:2px 6px;border-radius:6px;background:rgba(250,204,21,0.2);color:#facc15;font-weight:900;';
      rankEl.textContent = '#1';
      topBar.appendChild(rankEl);

      cell.appendChild(topBar);

      // Progress bar at bottom of viewport
      const progWrap = document.createElement('div');
      progWrap.style.cssText =
        'position:absolute;bottom:10px;left:10px;right:10px;display:flex;align-items:center;gap:8px;background:rgba(15,23,42,0.65);padding:4px 8px;border-radius:8px;';
      const track = document.createElement('div');
      track.style.cssText =
        'flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,0.18);overflow:hidden;';
      const bar = document.createElement('div');
      bar.style.cssText = `width:0%;height:100%;background:${racer.color};transition:width 80ms linear;`;
      track.appendChild(bar);
      progWrap.appendChild(track);

      const progTxt = document.createElement('span');
      progTxt.style.cssText = 'color:#e2e8f0;font-size:11px;font-weight:700;min-width:34px;text-align:right;';
      progTxt.textContent = '0%';
      progWrap.appendChild(progTxt);
      cell.appendChild(progWrap);

      const statusEl = document.createElement('div');
      statusEl.style.cssText =
        'display:none;position:absolute;top:48px;left:10px;padding:6px 12px;border-radius:10px;background:rgba(16,185,129,0.92);color:#fff;font-weight:900;font-size:13px;letter-spacing:0.5px;box-shadow:0 4px 12px rgba(0,0,0,0.3);';
      cell.appendChild(statusEl);

      this.hudLayer!.appendChild(cell);
      this.viewportCells.push({
        root: cell,
        rankEl,
        progressBar: bar,
        progressTxt: progTxt,
        statusEl,
      });
    });
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
  };

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.course && this.renderer && this.scene) {
      updateStumbleCourse(this.course, this.raceTime, dt);

      if (this.roundEnded) {
        if (this.roundTransitionTimer > 0) {
          this.roundTransitionTimer -= dt;
          if (this.roundTransitionTimer <= 0 && this.currentRound < 3) {
            this.startRound((this.currentRound + 1) as 1 | 2 | 3);
          }
        }
      } else if (this.countdown > 0) {
        this.countdown -= dt;
        if (this.centerBanner) {
          if (this.countdown > 0.6) {
            this.centerBanner.textContent = String(Math.ceil(this.countdown - 0.6));
          } else if (this.countdown > 0) {
            this.centerBanner.textContent = 'GO!';
          } else {
            this.centerBanner.style.display = 'none';
          }
        }
      } else {
        this.raceTime += dt;
        const inputs = new Map<string, ControllerInputState>();
        for (const r of this.racers) {
          if (r.isBot) {
            inputs.set(r.id, computeBotStumbleInput(r, this.course, this.raceTime));
          } else {
            const inp = this.sdk?.getInput(r.id);
            if (inp) inputs.set(r.id, inp);
          }
        }

        stepStumblePhysics(this.racers, this.course, inputs, dt, this.raceTime, {
          onPush: (racer, target) => {
            if (!racer.isBot) this.sdk?.sendVibrate(racer.id, 35);
            if (target && !target.isBot) this.sdk?.sendVibrate(target.id, [60, 20, 60]);
          },
          onLift: (racer, target) => {
            if (!racer.isBot) this.sdk?.sendVibrate(racer.id, 45);
            if (!target.isBot) this.sdk?.sendVibrate(target.id, 80);
          },
          onThrow: (racer, target) => {
            if (!racer.isBot) this.sdk?.sendVibrate(racer.id, 55);
            if (!target.isBot) this.sdk?.sendVibrate(target.id, [90, 30, 90]);
          },
          onHit: (racer) => {
            if (!racer.isBot) this.sdk?.sendVibrate(racer.id, [70, 30, 70]);
          },
          onBounce: (racer) => {
            if (!racer.isBot) this.sdk?.sendVibrate(racer.id, 45);
          },
          onFinish: (racer) => {
            if (!racer.isBot) this.sdk?.sendVibrate(racer.id, [100, 50, 150]);
            const active = this.racers.filter((r) => !r.eliminated);
            const finished = active.filter((r) => r.finished);
            const activeHumans = active.filter((r) => !r.isBot);
            const allHumansDone =
              activeHumans.length > 0 && activeHumans.every((r) => r.finished);
            const qualifyReached = finished.length >= this.getQualifyCount();

            if (qualifyReached) {
              // Give 5s celebration delay so finished players can move & dance
              if (this.finishGraceTimer <= 0 || this.finishGraceTimer > 5.0) {
                this.finishGraceTimer = 5.0;
              }
            } else if (this.finishGraceTimer <= 0) {
              this.finishGraceTimer = allHumansDone ? 5.0 : 14.0;
            } else if (allHumansDone && this.finishGraceTimer > 5.0) {
              this.finishGraceTimer = 5.0;
            }
          },
        });

        if (!this.roundEnded && this.finishGraceTimer > 0) {
          this.finishGraceTimer -= dt;
          this.updateRoundBanner();
          if (this.finishGraceTimer <= 0) {
            this.checkRaceComplete(true);
          }
        }
      }

      this.updateHUD();
      this.renderSplitScreen(dt);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateHUD(): void {
    const targets = this.getSplitTargets();
    const ord = ['1st', '2nd', '3rd', '4th'];
    targets.forEach((r, idx) => {
      const cell = this.viewportCells[idx];
      if (!cell) return;
      cell.rankEl.textContent = ord[r.rank - 1] ?? `#${r.rank}`;
      const pct = Math.round(r.progress * 100);
      cell.progressBar.style.width = `${pct}%`;
      cell.progressTxt.textContent = `${pct}%`;
      if (r.finished) {
        cell.statusEl.style.display = 'block';
        cell.statusEl.textContent = `FINISHED (${ord[r.rank - 1] ?? r.rank})!`;
      }
    });
  }

  private checkRaceComplete(forceEnd = false): void {
    if (this.roundEnded) return;
    const active = this.racers.filter((r) => !r.eliminated);
    const finished = active.filter((r) => r.finished);
    const qualifyCount = this.getQualifyCount();

    if (!forceEnd && finished.length < qualifyCount) return;

    this.roundEnded = true;
    this.finishGraceTimer = 0;
    const sortedActive = [...active].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });

    // Eliminate racers outside the qualification cutoff
    sortedActive.forEach((r, idx) => {
      if (idx >= qualifyCount) {
        r.eliminated = true;
      }
    });
    this.updateSkipButtonVisibility();

    if (!this.podiumOverlay) return;

    if (this.currentRound < 3) {
      this.roundTransitionTimer = 4.0;
      const nextRound = (this.currentRound + 1) as 1 | 2 | 3;
      this.podiumOverlay.innerHTML = `
        <div style="font-size:32px;font-weight:900;color:#facc15;letter-spacing:1px;">ROUND ${this.currentRound} COMPLETE!</div>
        <div style="font-size:14px;color:#cbd5e1;font-weight:700;">Top ${qualifyCount} advance to Round ${nextRound}</div>
        <div style="display:flex;flex-direction:column;gap:10px;min-width:320px;">
          ${sortedActive
            .map(
              (r, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-radius:12px;background:rgba(255,255,255,0.1);border-left:5px solid ${r.color};opacity:${idx < qualifyCount ? '1' : '0.6'};">
              <span style="font-weight:800;">#${idx + 1} ${r.name}</span>
              <span style="font-weight:900;color:${idx < qualifyCount ? '#4ade80' : '#f87171'};">
                ${
                  idx < qualifyCount
                    ? `QUALIFIED (${r.finished ? `${r.finishTime.toFixed(1)}s` : `${Math.round(r.progress * 100)}%`})`
                    : 'ELIMINATED'
                }
              </span>
            </div>`
            )
            .join('')}
        </div>
      `;
      const nextBtn = document.createElement('button');
      nextBtn.textContent = `Start Round ${nextRound} Now`;
      nextBtn.style.cssText =
        'padding:10px 22px;border-radius:12px;border:none;background:#22c55e;color:#052e16;font-weight:900;cursor:pointer;margin-top:8px;';
      nextBtn.onclick = () => this.startRound(nextRound);
      this.podiumOverlay.appendChild(nextBtn);
      this.podiumOverlay.style.display = 'flex';
    } else {
      const winner = sortedActive[0];
      this.podiumOverlay.innerHTML = `
        <div style="font-size:38px;font-weight:900;color:#facc15;letter-spacing:1px;">CHAMPION CROWNED!</div>
        <div style="font-size:20px;font-weight:800;color:#fff;">Winner: <span style="color:${winner.color};">${winner.name}</span> (${winner.finishTime.toFixed(1)}s)</div>
        <div style="display:flex;flex-direction:column;gap:10px;min-width:320px;">
          ${sortedActive
            .map(
              (r, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px;border-radius:12px;background:rgba(255,255,255,0.1);border-left:5px solid ${r.color};">
              <span style="font-weight:800;">#${idx + 1} ${r.name}</span>
              <span style="color:${idx === 0 ? '#fde047' : '#f87171'};font-weight:800;">${idx === 0 ? 'CHAMPION' : 'ELIMINATED'}</span>
            </div>`
            )
            .join('')}
        </div>
      `;
      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:12px;margin-top:8px;';
      const hubBtn = document.createElement('button');
      hubBtn.textContent = 'Back to Hub';
      hubBtn.style.cssText =
        'padding:10px 20px;border-radius:12px;border:none;background:#f43f5e;color:#fff;font-weight:800;cursor:pointer;';
      hubBtn.onclick = () => this.sdk?.exitToHub();
      btnRow.appendChild(hubBtn);
      this.podiumOverlay.appendChild(btnRow);
      this.podiumOverlay.style.display = 'flex';
    }
  }

  private startRound(round: 1 | 2 | 3): void {
    if (!this.scene) return;
    this.currentRound = round;
    this.roundEnded = false;
    this.roundTransitionTimer = 0;
    this.finishGraceTimer = 0;
    this.raceTime = 0;
    this.countdown = 3.2;

    if (this.podiumOverlay) {
      this.podiumOverlay.style.display = 'none';
    }
    if (this.centerBanner) {
      this.centerBanner.style.display = 'block';
    }

    if (this.course) {
      this.scene.remove(this.course.root);
    }
    this.course = buildStumbleCourse(this.scene, round);
    this.scene.background = new THREE.Color(this.course.skyColor);
    this.scene.fog = new THREE.Fog(this.course.skyColor, 65, 210);

    const active = this.racers.filter((r) => !r.eliminated);
    active.forEach((r, idx) => {
      const spawnX = (idx - (active.length - 1) / 2) * 2.6;
      r.x = spawnX;
      r.y = 0.1;
      r.z = 1.0;
      r.vx = 0;
      r.vy = 0;
      r.vz = 0;
      r.heading = 0;
      r.grounded = true;
      r.diveTimer = 0;
      r.diveCooldown = 0;
      r.grabHoldTime = 0;
      r.grabCooldown = 0;
      r.pushAnimTimer = 0;
      r.carryingId = null;
      r.carriedById = null;
      r.carriedTimer = 0;
      r.stunTimer = 0;
      r.invulnTimer = 0;
      r.checkpointIndex = 0;
      r.respawnX = spawnX;
      r.respawnY = 0.6;
      r.respawnZ = 1.0;
      r.finished = false;
      r.finishTime = 0;
      r.progress = 0;
      r.mesh.visible = true;
      r.mesh.position.set(r.x, r.y, r.z);
      r.mesh.rotation.set(0, 0, 0);

      const racerIdx = this.racers.indexOf(r);
      if (this.cameras[racerIdx] && this.camTargets[racerIdx]) {
        this.cameras[racerIdx].position.set(spawnX, 5.2, 9.5);
        this.camTargets[racerIdx].set(spawnX, 1.5, -4);
      }
    });

    this.updateRoundBanner();
    this.updateSkipButtonVisibility();
    this.rebuildViewportHUD();
  }

  private renderSplitScreen(dt: number): void {
    if (!this.renderer || !this.scene || !this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const targets = this.getSplitTargets();
    const viewports = this.computeViewports(targets.length, w, h);
    const lerpAlpha = 1 - Math.exp(-10 * dt);

    for (let i = 0; i < targets.length; i++) {
      const r = targets[i];
      const racerIdx = this.racers.indexOf(r);
      const cam = this.cameras[racerIdx];
      const tgt = this.camTargets[racerIdx];
      const vp = viewports[i];

      const camDist = targets.length === 3 ? 9.5 : 8.5;
      const camHeight = targets.length === 3 ? 5.2 : 4.6;
      const desiredPos = new THREE.Vector3(r.x, r.y + camHeight, r.z + camDist);
      const desiredTgt = new THREE.Vector3(r.x, r.y + 1.4, r.z - 5.5);

      cam.position.lerp(desiredPos, lerpAlpha);
      tgt.lerp(desiredTgt, lerpAlpha);
      cam.lookAt(tgt);
      cam.aspect = vp.vw / Math.max(1, vp.vh);
      cam.updateProjectionMatrix();

      this.renderer.setViewport(vp.vx, vp.vy, vp.vw, vp.vh);
      this.renderer.setScissor(vp.vx, vp.vy, vp.vw, vp.vh);
      this.renderer.render(this.scene, cam);
    }
  }

  unmount(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.scene = null;
    this.course = null;
    this.racers = [];
    this.cameras = [];
    this.camTargets = [];
    this.viewportCells = [];
    this.hudLayer = null;
    this.roundBannerEl = null;
    this.centerBanner = null;
    this.podiumOverlay = null;
    this.skipBtn = null;
    this.container = null;
    this.sdk = null;
  }
}
