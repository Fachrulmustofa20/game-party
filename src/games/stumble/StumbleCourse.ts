import * as THREE from 'three';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: number;
  /** Optional horizontal oscillation */
  moveAmpX?: number;
  moveSpeed?: number;
  movePhase?: number;
  /** Optional forward conveyor push */
  conveyorZ?: number;
  /** Runtime computed position */
  curX: number;
  curY: number;
  curZ: number;
  prevX: number;
  mesh: THREE.Mesh;
}

export interface SweeperDef {
  x: number;
  y: number;
  z: number;
  length: number; // half-length of each arm
  radius: number;
  speed: number;
  angle: number;
  arms: number;
  pivotMesh: THREE.Group;
}

export interface PendulumDef {
  pivotX: number;
  pivotY: number;
  pivotZ: number;
  ropeLen: number;
  ballRadius: number;
  maxAngle: number;
  speed: number;
  phase: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  group: THREE.Group;
}

export interface PusherDef {
  baseX: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  ampX: number;
  speed: number;
  phase: number;
  curX: number;
  prevX: number;
  mesh: THREE.Mesh;
}

export interface BumperDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  mesh: THREE.Mesh;
}

export interface BouncePadDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  launchVy: number;
  mesh: THREE.Mesh;
}

export interface BoostStripDef {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  mesh: THREE.Mesh;
}

export interface CheckpointDef {
  index: number;
  z: number;
  y: number;
  archGroup: THREE.Group;
}

export interface StumbleCourseData {
  round: 1 | 2 | 3;
  courseName: string;
  skyColor: number;
  root: THREE.Group;
  platforms: PlatformDef[];
  sweepers: SweeperDef[];
  pendulums: PendulumDef[];
  pushers: PusherDef[];
  bumpers: BumperDef[];
  bouncePads: BouncePadDef[];
  boostStrips: BoostStripDef[];
  checkpoints: CheckpointDef[];
  finishZ: number;
  finishY: number;
  crownMesh: THREE.Group;
  clouds: THREE.Mesh[];
}

export function buildStumbleCourse(scene: THREE.Scene, round: 1 | 2 | 3 = 1): StumbleCourseData {
  const root = new THREE.Group();
  scene.add(root);

  const platforms: PlatformDef[] = [];
  const sweepers: SweeperDef[] = [];
  const pendulums: PendulumDef[] = [];
  const pushers: PusherDef[] = [];
  const bumpers: BumperDef[] = [];
  const bouncePads: BouncePadDef[] = [];
  const boostStrips: BoostStripDef[] = [];
  const checkpoints: CheckpointDef[] = [];
  const clouds: THREE.Mesh[] = [];

  const addPlatform = (
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    opts?: {
      moveAmpX?: number;
      moveSpeed?: number;
      movePhase?: number;
      conveyorZ?: number;
      trimColor?: number;
    }
  ): PlatformDef => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.08,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y - h / 2, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;

    // Decorative side trim for readability
    const trimGeo = new THREE.BoxGeometry(w + 0.14, 0.22, d + 0.14);
    const trimMat = new THREE.MeshStandardMaterial({
      color: opts?.trimColor ?? 0xffffff,
      roughness: 0.3,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = h / 2 - 0.12;
    mesh.add(trim);

    root.add(mesh);
    const def: PlatformDef = {
      id,
      x,
      y,
      z,
      w,
      h,
      d,
      color,
      moveAmpX: opts?.moveAmpX,
      moveSpeed: opts?.moveSpeed,
      movePhase: opts?.movePhase,
      conveyorZ: opts?.conveyorZ,
      curX: x,
      curY: y,
      curZ: z,
      prevX: x,
      mesh,
    };
    platforms.push(def);
    return def;
  };

  const addSweeper = (
    x: number,
    y: number,
    z: number,
    length: number,
    radius: number,
    speed: number,
    arms = 2,
    initialAngle = 0
  ) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.05, 1.8, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.2 })
    );
    hub.position.y = 0.9;
    hub.castShadow = true;
    group.add(hub);

    const barMat = new THREE.MeshStandardMaterial({
      color: 0xff3b6b,
      roughness: 0.25,
      emissive: 0x330011,
    });
    for (let i = 0; i < arms; i++) {
      const armGroup = new THREE.Group();
      armGroup.rotation.y = (i * Math.PI * 2) / arms;
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, length, 12),
        barMat
      );
      bar.rotation.z = Math.PI / 2;
      bar.position.set(length / 2, 0.72, 0);
      bar.castShadow = true;
      armGroup.add(bar);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.25, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      cap.position.set(length, 0.72, 0);
      armGroup.add(cap);
      group.add(armGroup);
    }

    root.add(group);
    sweepers.push({
      x,
      y,
      z,
      length,
      radius,
      speed,
      angle: initialAngle,
      arms,
      pivotMesh: group,
    });
  };

  const addPendulum = (
    pivotX: number,
    pivotY: number,
    pivotZ: number,
    ropeLen: number,
    ballRadius: number,
    maxAngle: number,
    speed: number,
    phase: number
  ) => {
    const group = new THREE.Group();
    group.position.set(pivotX, pivotY, pivotZ);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.6, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    group.add(frame);

    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, ropeLen, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 })
    );
    rope.position.y = -ropeLen / 2;
    group.add(rope);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(ballRadius, 18, 16),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        roughness: 0.28,
        metalness: 0.15,
      })
    );
    ball.position.y = -ropeLen;
    ball.castShadow = true;
    group.add(ball);

    root.add(group);
    pendulums.push({
      pivotX,
      pivotY,
      pivotZ,
      ropeLen,
      ballRadius,
      maxAngle,
      speed,
      phase,
      ballX: pivotX,
      ballY: pivotY - ropeLen,
      ballZ: pivotZ,
      group,
    });
  };

  const addPusher = (
    baseX: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ampX: number,
    speed: number,
    phase: number
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.3,
        metalness: 0.1,
      })
    );
    mesh.position.set(baseX, y + h / 2, z);
    mesh.castShadow = true;
    root.add(mesh);
    pushers.push({
      baseX,
      y,
      z,
      w,
      h,
      d,
      ampX,
      speed,
      phase,
      curX: baseX,
      prevX: baseX,
      mesh,
    });
  };

  const addBumper = (x: number, y: number, z: number, radius = 1.15, height = 2.0) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.05, height, 18),
      new THREE.MeshStandardMaterial({
        color: 0xec4899,
        roughness: 0.25,
        emissive: 0x2a081a,
      })
    );
    mesh.position.set(x, y + height / 2, z);
    mesh.castShadow = true;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.98, 0.16, 10, 22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0x422006 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    mesh.add(ring);

    root.add(mesh);
    bumpers.push({ x, y, z, radius, height, mesh });
  };

  const addBouncePad = (x: number, y: number, z: number, radius = 1.85, launchVy = 21) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.08, 0.45, 20),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x064e3b,
        roughness: 0.25,
      })
    );
    mesh.position.set(x, y + 0.16, z);
    root.add(mesh);
    bouncePads.push({ x, y, z, radius, launchVy, mesh });
  };

  const addBoostStrip = (x: number, y: number, z: number, w = 3.2, d = 8) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.14, d),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        roughness: 0.2,
      })
    );
    mesh.position.set(x, y + 0.07, z);
    root.add(mesh);
    boostStrips.push({ x, y, z, w, d, mesh });
  };

  const addCheckpoint = (index: number, y: number, z: number, width = 14) => {
    const archGroup = new THREE.Group();
    archGroup.position.set(0, y, z);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3 });
    const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6.5, 12), pillarMat);
    leftPillar.position.set(-width / 2 + 0.6, 3.25, 0);
    archGroup.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6.5, 12), pillarMat);
    rightPillar.position.set(width / 2 - 0.6, 3.25, 0);
    archGroup.add(rightPillar);

    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(width, 1.1, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1 })
    );
    banner.position.set(0, 6.2, 0);
    archGroup.add(banner);

    root.add(archGroup);
    checkpoints.push({ index, z, y, archGroup });
  };

  // ============================================================================
  // ROUND TRACK SELECTION (3 Distinct Long Obstacle Courses)
  // ============================================================================
  let courseName = 'Skyway Gauntlet';
  let skyColor = 0x38bdf8;
  let finishY = 5.5;
  let finishZ = -320;

  if (round === 1) {
    courseName = 'Skyway Gauntlet';
    skyColor = 0x38bdf8;

    // Start Plaza
    addPlatform('r1-start', 0, 0, -5, 16, 1.4, 18, 0x3b82f6, { trimColor: 0xfacc15 });
    addCheckpoint(0, 0, -2, 15);

    // Zone 1 — Triple Sweeper Alley
    addPlatform('r1-sweeper', 0, 0, -35, 14, 1.4, 42, 0x6366f1, { trimColor: 0xe0e7ff });
    addSweeper(0, 0, -23, 5.8, 0.42, 1.85, 2, 0);
    addSweeper(0, 0, -35, 6.2, 0.42, -2.15, 2, Math.PI / 4);
    addSweeper(0, 0, -47, 5.8, 0.42, 2.35, 3, 0.5);

    addPlatform('r1-cp1', 0, 0, -59, 14, 1.4, 7, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(1, 0, -59, 14);

    // Zone 2 — Shifting Sky Bridges & Boosts
    addPlatform('r1-shift1', -2.5, 0, -69, 6.5, 1.2, 9, 0xec4899, { moveAmpX: 4.5, moveSpeed: 1.55, movePhase: 0 });
    addPlatform('r1-shift2', 2.5, 0.3, -80, 6.5, 1.2, 9, 0xf43f5e, { moveAmpX: 4.5, moveSpeed: 1.7, movePhase: Math.PI });
    addPlatform('r1-mid', 0, 0.5, -92, 10, 1.2, 12, 0x8b5cf6, { trimColor: 0x38bdf8 });
    addBoostStrip(-2.6, 0.5, -92, 2.6, 8);
    addBoostStrip(2.6, 0.5, -92, 2.6, 8);
    addPlatform('r1-shift3', 0, 0.7, -104, 7.2, 1.2, 9, 0xf59e0b, { moveAmpX: 5.0, moveSpeed: 1.9, movePhase: 1.1 });

    addPlatform('r1-cp2', 0, 0.8, -115, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(2, 0.8, -115, 14);

    // Zone 3 — Pendulum & Bumper Gauntlet
    addPlatform('r1-pen-deck', 0, 0.8, -144, 13.5, 1.4, 48, 0x7c3aed, { trimColor: 0xfde047 });
    addPendulum(0, 10.5, -128, 8.7, 1.45, 0.95, 2.1, 0);
    addPendulum(0, 10.5, -138, 8.7, 1.45, 0.95, 2.1, Math.PI * 0.75);
    addPendulum(0, 10.5, -148, 8.7, 1.45, 1.0, 2.35, Math.PI * 1.4);
    addPendulum(0, 10.5, -158, 8.7, 1.45, 1.0, 2.25, 0.4);
    addBumper(-3.6, 0.8, -133, 1.1, 2.0);
    addBumper(3.6, 0.8, -143, 1.1, 2.0);
    addBumper(-3.2, 0.8, -153, 1.1, 2.0);
    addBumper(3.2, 0.8, -162, 1.1, 2.0);

    addPlatform('r1-cp3', 0, 0.8, -172, 14, 1.4, 7, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(3, 0.8, -172, 14);

    // Zone 4 — Bounce Canyon & Conveyor Sprint
    addPlatform('r1-launch', 0, 0.8, -181, 10, 1.2, 8, 0x0ea5e9);
    addBouncePad(-2.5, 0.8, -182, 1.8, 20.5);
    addBouncePad(2.5, 0.8, -182, 1.8, 20.5);
    addPlatform('r1-island', 0, 4.2, -196, 11, 1.4, 12, 0xf97316, { trimColor: 0xffffff });
    addSweeper(0, 4.2, -196, 4.8, 0.38, 2.2, 2, 0.3);

    addPlatform('r1-cp4', 0, 4.2, -210, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(4, 4.2, -210, 14);

    addPlatform('r1-conveyor', 0, 4.2, -234, 13, 1.4, 38, 0x06b6d4, { conveyorZ: -3.2, trimColor: 0xfef08a });
    addPusher(-5.2, 4.2, -222, 5.5, 2.2, 2.2, 3.6, 2.2, 0);
    addPusher(5.2, 4.2, -230, 5.5, 2.2, 2.2, 3.6, 2.2, Math.PI);
    addPusher(-5.2, 4.2, -238, 5.5, 2.2, 2.2, 3.8, 2.5, 0.8);
    addPusher(5.2, 4.2, -246, 5.5, 2.2, 2.2, 3.8, 2.5, 2.4);
    addBoostStrip(0, 4.2, -234, 3.0, 26);

    finishY = 4.6;
    finishZ = -270;
    addPlatform('r1-final-bridge', 0, 4.4, -256, 10, 1.4, 10, 0x8b5cf6);
    addPlatform('r1-finish', 0, finishY, -268, 18, 1.8, 20, 0xfacc15, { trimColor: 0xffffff });
  } else if (round === 2) {
    courseName = 'Bounce Fortress';
    skyColor = 0xfb923c;

    // Start Plaza
    addPlatform('r2-start', 0, 0, -5, 16, 1.4, 18, 0xea580c, { trimColor: 0xfef08a });
    addCheckpoint(0, 0, -2, 15);

    // Zone 1 — Narrow Balance Beams + Bumpers
    addPlatform('r2-beam-l', -3.8, 0, -24, 3.2, 1.2, 20, 0xa855f7, { trimColor: 0xffffff });
    addPlatform('r2-beam-r', 3.8, 0, -24, 3.2, 1.2, 20, 0xa855f7, { trimColor: 0xffffff });
    addBumper(-3.8, 0, -20, 0.95, 1.8);
    addBumper(3.8, 0, -28, 0.95, 1.8);

    // Zone 2 — Twin Counter-Rotating Sweepers
    addPlatform('r2-twin-deck', 0, 0, -56, 13.5, 1.4, 42, 0x4f46e5, { trimColor: 0xfde047 });
    addSweeper(-3.1, 0, -44, 4.4, 0.4, 2.45, 2, 0);
    addSweeper(3.1, 0, -44, 4.4, 0.4, -2.45, 2, Math.PI / 2);
    addSweeper(0, 0, -58, 6.2, 0.44, 2.65, 3, 0.2);
    addSweeper(-3.1, 0, -70, 4.4, 0.4, -2.55, 2, 0.7);
    addSweeper(3.1, 0, -70, 4.4, 0.4, 2.55, 2, 1.9);

    addPlatform('r2-cp1', 0, 0, -82, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(1, 0, -82, 14);

    // Zone 3 — Hyper Pendulum Zig-Zag Bridges
    addPlatform('r2-zig1', -3.0, 0, -94, 5.4, 1.2, 10, 0xf43f5e, { moveAmpX: 4.8, moveSpeed: 2.05, movePhase: 0 });
    addPendulum(0, 9.3, -94, 8.2, 1.4, 1.05, 2.5, 0.3);

    addPlatform('r2-zig-mid', 0, 0.2, -109, 8.5, 1.2, 11, 0x0ea5e9, { trimColor: 0xfef08a });
    addBoostStrip(0, 0.2, -109, 3.0, 8.5);
    addPusher(-4.8, 0.2, -109, 4.8, 2.0, 2.2, 3.5, 2.8, 0);

    addPlatform('r2-zig2', 3.0, 0.4, -124, 5.2, 1.2, 10, 0xec4899, { moveAmpX: 5.2, moveSpeed: 2.2, movePhase: Math.PI });
    addPendulum(0, 9.8, -124, 8.3, 1.45, 1.05, 2.6, 1.8);

    addPlatform('r2-cp2', 0, 0.6, -139, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(2, 0.6, -139, 14);

    // Zone 4 — Sky Fortress Bounce Tower
    addPlatform('r2-launch', 0, 0.6, -149, 11, 1.2, 9, 0x0284c7);
    addBouncePad(-2.8, 0.6, -150, 1.8, 21.5);
    addBouncePad(2.8, 0.6, -150, 1.8, 21.5);

    addPlatform('r2-fortress', 0, 4.0, -172, 12.5, 1.4, 32, 0x7c3aed, { trimColor: 0x38bdf8 });
    addPusher(-5.2, 4.0, -162, 5.5, 2.2, 2.2, 4.0, 2.7, 0);
    addPusher(5.2, 4.0, -170, 5.5, 2.2, 2.2, 4.0, 2.7, Math.PI);
    addSweeper(0, 4.0, -178, 5.6, 0.42, 2.65, 2, 0.4);
    addBumper(-3.4, 4.0, -184, 1.1, 2.0);
    addBumper(3.4, 4.0, -184, 1.1, 2.0);

    addPlatform('r2-cp3', 0, 4.0, -194, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(3, 4.0, -194, 14);

    // Zone 5 — Dual Hop & Final Pushers
    addPlatform('r2-hop-l', -3.8, 4.0, -206, 4.6, 1.2, 9, 0xeab308);
    addPlatform('r2-hop-r', 3.8, 4.0, -206, 4.6, 1.2, 9, 0xeab308);
    addBouncePad(-3.8, 4.0, -208.5, 1.55, 18.5);
    addBouncePad(3.8, 4.0, -208.5, 1.55, 18.5);

    addPlatform('r2-conveyor', 0, 4.8, -230, 12, 1.4, 30, 0x06b6d4, { conveyorZ: -3.8, trimColor: 0xfacc15 });
    addPendulum(0, 14.0, -224, 8.1, 1.45, 1.0, 2.5, 0.2);
    addSweeper(0, 4.8, -234, 5.4, 0.42, -2.8, 3, 0);
    addBoostStrip(0, 4.8, -240, 3.4, 10);

    finishY = 5.2;
    finishZ = -258;
    addPlatform('r2-finish', 0, finishY, -256, 18, 1.8, 22, 0xfacc15, { trimColor: 0xffffff });
  } else {
    courseName = 'Crown Ascent Finale';
    skyColor = 0x312e81;

    // Start Plaza
    addPlatform('r3-start', 0, 0, -5, 16, 1.4, 18, 0x6366f1, { trimColor: 0xfacc15 });
    addCheckpoint(0, 0, -2, 15);

    // Zone 1 — High-Speed Boost & Twin Sweepers
    addPlatform('r3-boost-deck', 0, 0, -34, 14, 1.4, 40, 0x1d4ed8, { trimColor: 0x38bdf8 });
    addBoostStrip(-3.5, 0, -22, 2.6, 10);
    addBoostStrip(3.5, 0, -22, 2.6, 10);
    addSweeper(0, 0, -32, 6.2, 0.42, 2.7, 3, 0);
    addSweeper(-3.0, 0, -46, 4.2, 0.4, -2.8, 2, 0.3);
    addSweeper(3.0, 0, -46, 4.2, 0.4, 2.8, 2, 1.4);

    addPlatform('r3-cp1', 0, 0, -58, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(1, 0, -58, 14);

    // Zone 2 — Triple Moving Bridges + Pendulums
    addPlatform('r3-m1', -3.2, 0, -70, 5.2, 1.2, 10, 0xec4899, { moveAmpX: 5.0, moveSpeed: 2.25, movePhase: 0 });
    addPendulum(0, 9.5, -70, 8.2, 1.45, 1.05, 2.55, 0);
    addPlatform('r3-m2', 3.2, 0.4, -84, 5.2, 1.2, 10, 0xf43f5e, { moveAmpX: 5.0, moveSpeed: 2.35, movePhase: Math.PI });
    addPendulum(0, 9.9, -84, 8.2, 1.45, 1.05, 2.65, 1.3);
    addPlatform('r3-m3', 0, 0.8, -98, 5.4, 1.2, 10, 0xf59e0b, { moveAmpX: 5.4, moveSpeed: 2.45, movePhase: 0.7 });

    addPlatform('r3-cp2', 0, 1.0, -112, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(2, 1.0, -112, 14);

    // Zone 3 — Double Bounce Ascent & Sky Piston Maze
    addPlatform('r3-bounce1', 0, 1.0, -122, 10, 1.2, 8, 0x0ea5e9);
    addBouncePad(-2.5, 1.0, -123, 1.8, 21.5);
    addBouncePad(2.5, 1.0, -123, 1.8, 21.5);

    addPlatform('r3-sky1', 0, 4.4, -146, 13, 1.4, 34, 0x7c3aed, { trimColor: 0xfde047 });
    addPusher(-5.2, 4.4, -135, 5.5, 2.2, 2.2, 4.2, 2.9, 0);
    addPusher(5.2, 4.4, -143, 5.5, 2.2, 2.2, 4.2, 2.9, Math.PI);
    addSweeper(0, 4.4, -152, 5.8, 0.42, 2.9, 3, 0.2);
    addBumper(-3.5, 4.4, -159, 1.1, 2.0);
    addBumper(3.5, 4.4, -159, 1.1, 2.0);

    addPlatform('r3-cp3', 0, 4.4, -169, 14, 1.4, 8, 0x10b981, { trimColor: 0xffffff });
    addCheckpoint(3, 4.4, -169, 14);

    // Zone 4 — Final Conveyor & Crown Gauntlet
    addPlatform('r3-conveyor', 0, 4.4, -195, 12.5, 1.4, 40, 0x06b6d4, { conveyorZ: -4.2, trimColor: 0xfacc15 });
    addPendulum(0, 13.8, -183, 8.2, 1.45, 1.05, 2.6, 0.4);
    addPendulum(0, 13.8, -196, 8.2, 1.45, 1.05, 2.75, 2.1);
    addSweeper(0, 4.4, -206, 5.6, 0.42, -3.0, 3, 0);
    addBoostStrip(0, 4.4, -210, 3.4, 10);

    finishY = 5.0;
    finishZ = -230;
    addPlatform('r3-finish', 0, finishY, -228, 18, 1.8, 22, 0xfacc15, { trimColor: 0xffffff });
  }

  // Finish Arch
  const finishArch = new THREE.Group();
  finishArch.position.set(0, finishY, finishZ);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.45,
    roughness: 0.2,
  });
  const fLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 8, 14), goldMat);
  fLeft.position.set(-7.5, 4, 0);
  finishArch.add(fLeft);
  const fRight = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 8, 14), goldMat);
  fRight.position.set(7.5, 4, 0);
  finishArch.add(fRight);
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.6, 1.1), goldMat);
  fTop.position.set(0, 8, 0);
  finishArch.add(fTop);
  root.add(finishArch);

  // Spinning Crown at Finish
  const crownMesh = new THREE.Group();
  crownMesh.position.set(0, finishY + 2.5, finishZ - 3.5);
  const crownBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.1, 1.1, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xca8a04,
      metalness: 0.6,
      roughness: 0.15,
    })
  );
  crownMesh.add(crownBase);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 6), goldMat);
    spike.position.set(Math.cos(a) * 1.05, 0.9, Math.sin(a) * 1.05);
    crownMesh.add(spike);
  }
  root.add(crownMesh);

  // Decorative floating clouds along the long course
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 42; i++) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(3.5 + (i % 3) * 1.5, 10, 8), cloudMat);
    cloud.scale.set(2.1, 0.7, 1.4);
    const side = i % 2 === 0 ? -1 : 1;
    cloud.position.set(side * (18 + (i % 4) * 7), 4 + (i % 6) * 3, -i * 12.8);
    root.add(cloud);
    clouds.push(cloud);
  }

  return {
    round,
    courseName,
    skyColor,
    root,
    platforms,
    sweepers,
    pendulums,
    pushers,
    bumpers,
    bouncePads,
    boostStrips,
    checkpoints,
    finishZ,
    finishY,
    crownMesh,
    clouds,
  };
}

export function updateStumbleCourse(course: StumbleCourseData, time: number, dt: number): void {
  // Moving platforms
  for (const p of course.platforms) {
    p.prevX = p.curX;
    if (p.moveAmpX && p.moveSpeed) {
      p.curX = p.x + Math.sin(time * p.moveSpeed + (p.movePhase ?? 0)) * p.moveAmpX;
      p.mesh.position.x = p.curX;
    }
  }

  // Rotating sweepers
  for (const s of course.sweepers) {
    s.angle += s.speed * dt;
    s.pivotMesh.rotation.y = s.angle;
  }

  // Swinging pendulums
  for (const pen of course.pendulums) {
    const a = Math.sin(time * pen.speed + pen.phase) * pen.maxAngle;
    pen.group.rotation.z = a;
    pen.ballX = pen.pivotX + Math.sin(a) * pen.ropeLen;
    pen.ballY = pen.pivotY - Math.cos(a) * pen.ropeLen;
    pen.ballZ = pen.pivotZ;
  }

  // Sliding pushers
  for (const push of course.pushers) {
    push.prevX = push.curX;
    push.curX = push.baseX + Math.sin(time * push.speed + push.phase) * push.ampX;
    push.mesh.position.x = push.curX;
  }

  // Crown spin & bob
  course.crownMesh.rotation.y = time * 1.8;
  course.crownMesh.position.y = course.finishY + 2.5 + Math.sin(time * 3) * 0.35;
}
