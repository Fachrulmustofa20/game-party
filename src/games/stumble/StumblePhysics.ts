import * as THREE from 'three';
import { ControllerInputState } from '../../net/BinaryProtocol';
import { PlatformPlayer } from '../../sdk/GameSDK';
import { getStumbleCharacter } from '../../sdk/StumbleCharacters';
import { StumbleCourseData } from './StumbleCourse';

export interface StumbleRacer {
  id: string;
  slot: number;
  name: string;
  color: string;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  grounded: boolean;
  prevJumpPressed: boolean;
  prevDivePressed: boolean;
  prevGrabPressed: boolean;
  grabHoldTime: number;
  grabCooldown: number;
  pushAnimTimer: number;
  carryingId: string | null;
  carriedById: string | null;
  carriedTimer: number;
  diveTimer: number;
  diveCooldown: number;
  stunTimer: number;
  invulnTimer: number;
  checkpointIndex: number;
  respawnX: number;
  respawnY: number;
  respawnZ: number;
  finished: boolean;
  eliminated: boolean;
  finishTime: number;
  rank: number;
  progress: number;
  runCycle: number;
  mesh: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
}

export interface StumbleEvents {
  onJump?: (racer: StumbleRacer) => void;
  onDive?: (racer: StumbleRacer) => void;
  onPush?: (racer: StumbleRacer, target?: StumbleRacer) => void;
  onLift?: (racer: StumbleRacer, target: StumbleRacer) => void;
  onThrow?: (racer: StumbleRacer, target: StumbleRacer) => void;
  onHit?: (racer: StumbleRacer) => void;
  onBounce?: (racer: StumbleRacer) => void;
  onCheckpoint?: (racer: StumbleRacer, index: number) => void;
  onFinish?: (racer: StumbleRacer) => void;
}

const GRAVITY = -32;
const MOVE_SPEED = 11.5;
const JUMP_VY = 13.8;
const DIVE_SPEED = 16.5;
const DIVE_VY = 6.2;
const RACER_RADIUS = 0.55;
const RACER_HEIGHT = 1.65;

export function createBeanRacer(
  player: PlatformPlayer,
  spawnX: number,
  spawnY: number,
  spawnZ: number
): StumbleRacer {
  const mesh = new THREE.Group();
  mesh.position.set(spawnX, spawnY, spawnZ);

  const bodyGroup = new THREE.Group();
  mesh.add(bodyGroup);

  const hero = getStumbleCharacter(player.characterId, player.slot);
  const colorHex = new THREE.Color(hero.color);
  const accentHex = new THREE.Color(hero.accentColor);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.25,
    metalness: 0.25,
    emissive: accentHex.clone().multiplyScalar(0.18),
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  // Torso / Bean Capsule
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.58, 8, 14), bodyMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Superhero Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.475, 0.475, 0.14, 14), accentMat);
  belt.position.y = 0.7;
  bodyGroup.add(belt);

  // Chest Emblem
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), accentMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.96, -0.44);
  bodyGroup.add(emblem);

  // Optional Superhero Cape
  if (hero.hasCape) {
    const capeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hero.capeColor ?? hero.accentColor),
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.06), capeMat);
    cape.position.set(0, 0.88, 0.48);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    bodyGroup.add(cape);
  }

  // Optional Bat Ears
  if (hero.hasBatEars) {
    const earGeo = new THREE.ConeGeometry(0.1, 0.28, 6);
    const earL = new THREE.Mesh(earGeo, bodyMat);
    earL.position.set(-0.22, 1.54, 0);
    bodyGroup.add(earL);
    const earR = new THREE.Mesh(earGeo, bodyMat);
    earR.position.set(0.22, 1.54, 0);
    bodyGroup.add(earR);
  }

  // Faceplate / Visor (facing -Z forward)
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), hero.hasMask ? accentMat : whiteMat);
  face.scale.set(1.05, 0.72, 0.5);
  face.position.set(0, 1.16, -0.34);
  bodyGroup.add(face);

  // Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), darkMat);
  eyeL.position.set(-0.12, 1.18, -0.49);
  bodyGroup.add(eyeL);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), darkMat);
  eyeR.position.set(0.12, 1.18, -0.49);
  bodyGroup.add(eyeR);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.12, 0.34, 6, 8);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.56, 0.9, 0);
  leftArm.castShadow = true;
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.56, 0.9, 0);
  rightArm.castShadow = true;
  bodyGroup.add(rightArm);

  // Legs
  const legGeo = new THREE.CapsuleGeometry(0.14, 0.32, 6, 8);
  const leftLeg = new THREE.Mesh(legGeo, bodyMat);
  leftLeg.position.set(-0.2, 0.28, 0);
  leftLeg.castShadow = true;
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bodyMat);
  rightLeg.position.set(0.2, 0.28, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(rightLeg);

  return {
    id: player.id,
    slot: player.slot,
    name: player.name,
    color: player.color,
    isBot: player.isBot,
    x: spawnX,
    y: spawnY,
    z: spawnZ,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: 0,
    grounded: true,
    prevJumpPressed: false,
    prevDivePressed: false,
    prevGrabPressed: false,
    grabHoldTime: 0,
    grabCooldown: 0,
    pushAnimTimer: 0,
    carryingId: null,
    carriedById: null,
    carriedTimer: 0,
    diveTimer: 0,
    diveCooldown: 0,
    stunTimer: 0,
    invulnTimer: 0,
    checkpointIndex: 0,
    respawnX: spawnX,
    respawnY: spawnY + 0.5,
    respawnZ: spawnZ,
    finished: false,
    eliminated: false,
    finishTime: 0,
    rank: 1,
    progress: 0,
    runCycle: 0,
    mesh,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
  };
}

export function computeBotStumbleInput(
  racer: StumbleRacer,
  course: StumbleCourseData,
  time: number
): ControllerInputState {
  let targetX = 0;
  let jump = false;
  let dive = false;

  // Aim toward the nearest platform ahead
  let bestDist = Infinity;
  for (const p of course.platforms) {
    const frontEdge = p.z + p.d / 2;
    const backEdge = p.z - p.d / 2;
    if (backEdge < racer.z - 0.5 && frontEdge > racer.z - 16 && Math.abs(racer.y - p.y) < 4.5) {
      const dist = Math.max(0, racer.z - frontEdge);
      if (dist < bestDist) {
        bestDist = dist;
        targetX = p.curX;
        // Jump if approaching a gap to the next platform
        if (racer.grounded && dist > 1.2 && dist < 4.2) {
          jump = true;
        }
      }
    }
  }

  // Aim toward nearest bounce pad if one is ahead on our level
  let bestBounceDist = Infinity;
  for (const bp of course.bouncePads) {
    if (bp.z <= racer.z + 1.0 && bp.z > racer.z - 14 && Math.abs(racer.y - bp.y) < 2.2) {
      const d = Math.hypot(bp.x - racer.x, bp.z - racer.z);
      if (d < bestBounceDist) {
        bestBounceDist = d;
        targetX = bp.x;
        jump = false; // don't jump over the bounce pad
      }
    }
  }

  // Dodge sweepers by jumping when close
  for (const s of course.sweepers) {
    const distZ = Math.abs(racer.z - s.z);
    if (distZ < 3.2 && racer.grounded && Math.abs(racer.y - s.y) < 1.5) {
      jump = true;
    }
  }

  // Dodge pendulums
  for (const pen of course.pendulums) {
    const dz = Math.abs(racer.z - pen.pivotZ);
    if (dz < 4.5) {
      targetX = pen.ballX > 0 ? -3.5 : 3.5;
    }
  }

  // Slight organic weave
  targetX += Math.sin(time * 1.4 + racer.slot * 2.1) * 0.9;
  const dx = targetX - racer.x;
  const steer = Math.max(-1, Math.min(1, dx * 0.45));

  // Occasional dive on bounce pads or near finish
  if (!racer.grounded && racer.vy < 1 && racer.diveCooldown <= 0 && racer.z < -175) {
    dive = true;
  }

  return {
    seq: 0,
    timestamp: 0,
    steer,
    gas: true,
    brake: false,
    drift: jump,
    boost: dive,
    item: false,
  };
}

export function stepStumblePhysics(
  racers: StumbleRacer[],
  course: StumbleCourseData,
  inputs: Map<string, ControllerInputState>,
  dt: number,
  raceTime: number,
  events: StumbleEvents
): void {
  for (const r of racers) {
    if (r.eliminated) {
      r.mesh.visible = false;
      continue;
    }
    r.mesh.visible = true;
    if (r.finished && r.isBot) {
      // Bots celebrate in place after finishing
      r.vy += GRAVITY * dt;
      r.y += r.vy * dt;
      if (r.y < course.finishY) {
        r.y = course.finishY;
        r.vy = 4.2;
      }
      r.mesh.position.set(r.x, r.y, r.z);
      r.mesh.rotation.y += dt * 3;
      continue;
    }

    r.diveCooldown = Math.max(0, r.diveCooldown - dt);
    r.grabCooldown = Math.max(0, r.grabCooldown - dt);
    r.pushAnimTimer = Math.max(0, r.pushAnimTimer - dt);
    r.invulnTimer = Math.max(0, r.invulnTimer - dt);
    if (r.stunTimer > 0) r.stunTimer = Math.max(0, r.stunTimer - dt);
    if (r.diveTimer > 0) r.diveTimer = Math.max(0, r.diveTimer - dt);

    const input = inputs.get(r.id) ?? {
      steer: 0,
      gas: false,
      brake: false,
      drift: false,
      boost: false,
      item: false,
    };

    const jumpPressed = input.drift;
    const divePressed = input.boost;
    const grabPressed = input.item;
    const dancePressed = input.gas && input.brake;
    const jumpJustPressed = jumpPressed && !r.prevJumpPressed;
    const diveJustPressed = divePressed && !r.prevDivePressed;
    const grabJustReleased = !grabPressed && r.prevGrabPressed;
    r.prevJumpPressed = jumpPressed;
    r.prevDivePressed = divePressed;
    r.prevGrabPressed = grabPressed;

    // If currently being carried by another player
    if (r.carriedById) {
      const carrier = racers.find((c) => c.id === r.carriedById);
      if (!carrier || carrier.eliminated || carrier.finished || carrier.stunTimer > 0 || carrier.y < -8) {
        if (carrier && carrier.carryingId === r.id) carrier.carryingId = null;
        r.carriedById = null;
      } else {
        r.carriedTimer += dt;
        r.x = carrier.x;
        r.y = carrier.y + 1.85;
        r.z = carrier.z;
        r.vx = 0;
        r.vy = 0;
        r.vz = 0;
        r.heading = carrier.heading;
        r.grounded = false;
        r.progress = Math.max(0, Math.min(1, -r.z / -course.finishZ));

        // Struggle / break free with Jump or after 2.6s
        if (jumpJustPressed || r.carriedTimer > 2.6) {
          carrier.carryingId = null;
          r.carriedById = null;
          r.carriedTimer = 0;
          r.vy = 9.5;
          r.vx = (Math.random() - 0.5) * 6;
          events.onJump?.(r);
        }

        // Wiggle animation while lifted
        r.leftLeg.rotation.x = Math.sin(raceTime * 18) * 0.5;
        r.rightLeg.rotation.x = -Math.sin(raceTime * 18) * 0.5;
        r.leftArm.rotation.x = -Math.PI * 0.65;
        r.rightArm.rotation.x = -Math.PI * 0.65;
        r.mesh.position.set(r.x, r.y, r.z);
        r.mesh.rotation.y = r.heading;
        continue;
      }
    }

    // Drop carried victim if carrier gets stunned
    if (r.carryingId && r.stunTimer > 0) {
      const victim = racers.find((v) => v.id === r.carryingId);
      if (victim) {
        victim.carriedById = null;
        victim.vy = 5;
      }
      r.carryingId = null;
    }

    // Push & Lift/Throw logic using `item` button
    if (grabPressed) {
      r.grabHoldTime += dt;
      if (!r.carryingId && r.grabCooldown <= 0 && r.stunTimer <= 0 && r.grabHoldTime >= 0.16) {
        let closest: StumbleRacer | null = null;
        let bestDist = 2.35;
        for (const other of racers) {
          if (other.id === r.id || other.eliminated || other.finished || other.carriedById || other.carryingId) {
            continue;
          }
          if (Math.abs(other.y - r.y) > 1.6) continue;
          const d = Math.hypot(other.x - r.x, other.z - r.z);
          if (d < bestDist) {
            bestDist = d;
            closest = other;
          }
        }
        if (closest) {
          r.carryingId = closest.id;
          closest.carriedById = r.id;
          closest.carriedTimer = 0;
          closest.diveTimer = 0;
          events.onLift?.(r, closest);
        }
      }
    } else if (grabJustReleased) {
      if (r.carryingId) {
        const victim = racers.find((v) => v.id === r.carryingId);
        r.carryingId = null;
        r.grabCooldown = 0.55;
        if (victim) {
          victim.carriedById = null;
          victim.carriedTimer = 0;
          const dirX = -Math.sin(r.heading);
          const dirZ = -Math.cos(r.heading);
          victim.vx = dirX * 16.5;
          victim.vz = dirZ * 16.5;
          victim.vy = 10.5;
          victim.grounded = false;
          victim.stunTimer = 0.5;
          events.onThrow?.(r, victim);
        }
      } else if (r.grabHoldTime < 0.28 && r.grabCooldown <= 0 && r.stunTimer <= 0) {
        // Quick tap: Push nearby players away!
        r.pushAnimTimer = 0.25;
        r.grabCooldown = 0.42;
        const dirX = -Math.sin(r.heading);
        const dirZ = -Math.cos(r.heading);
        let pushedSomeone = false;
        for (const other of racers) {
          if (other.id === r.id || other.eliminated || other.finished || other.carriedById) continue;
          if (Math.abs(other.y - r.y) > 1.6) continue;
          const dx = other.x - r.x;
          const dz = other.z - r.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.6) {
            const inv = d > 0.01 ? 1 / d : 1;
            other.vx = (dx * inv * 0.6 + dirX * 0.4) * 15.5;
            other.vz = (dz * inv * 0.6 + dirZ * 0.4) * 15.5;
            other.vy = 6.2;
            other.grounded = false;
            other.stunTimer = 0.42;
            pushedSomeone = true;
            events.onPush?.(r, other);
          }
        }
        if (!pushedSomeone) {
          events.onPush?.(r, undefined);
        }
      }
      r.grabHoldTime = 0;
    } else {
      r.grabHoldTime = 0;
    }

    if (r.stunTimer <= 0 && r.diveTimer <= 0) {
      const moveX = input.steer;
      const moveZ = dancePressed ? 0 : (input.gas ? -1 : 0) + (input.brake ? 1 : 0);
      const mag = Math.hypot(moveX, moveZ);
      const nx = mag > 1 ? moveX / mag : moveX;
      const nz = mag > 1 ? moveZ / mag : moveZ;

      const accel = r.grounded ? 14 : 7.5;
      const targetVx = nx * MOVE_SPEED;
      const targetVz = nz * MOVE_SPEED;
      r.vx += (targetVx - r.vx) * Math.min(1, accel * dt);
      r.vz += (targetVz - r.vz) * Math.min(1, accel * dt);

      if (mag > 0.12) {
        const desiredHeading = Math.atan2(-nx, -nz);
        let diff = desiredHeading - r.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        r.heading += diff * Math.min(1, 14 * dt);
      }

      if (jumpJustPressed && r.grounded) {
        r.vy = JUMP_VY;
        r.grounded = false;
        events.onJump?.(r);
      }

      if (diveJustPressed && r.diveCooldown <= 0) {
        r.diveTimer = 0.42;
        r.diveCooldown = 0.85;
        const dirX = -Math.sin(r.heading);
        const dirZ = -Math.cos(r.heading);
        r.vx = dirX * DIVE_SPEED;
        r.vz = dirZ * DIVE_SPEED;
        r.vy = Math.max(r.vy, DIVE_VY);
        r.grounded = false;
        events.onDive?.(r);
      }
    } else if (r.stunTimer > 0) {
      r.vx *= Math.pow(0.25, dt);
      r.vz *= Math.pow(0.25, dt);
    }

    // Gravity
    r.vy += GRAVITY * dt;

    // Integrate
    const prevY = r.y;
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.z += r.vz * dt;

    // Platform collisions
    r.grounded = false;
    for (const p of course.platforms) {
      const halfW = p.w / 2 + RACER_RADIUS * 0.65;
      const halfD = p.d / 2 + RACER_RADIUS * 0.65;
      if (Math.abs(r.x - p.curX) <= halfW && Math.abs(r.z - p.curZ) <= halfD) {
        const topY = p.curY;
        if (prevY >= topY - 0.55 && r.y <= topY && r.vy <= 0) {
          r.y = topY;
          r.vy = 0;
          r.grounded = true;
          // Carry by moving platform
          r.x += p.curX - p.prevX;
          // Conveyor push
          if (p.conveyorZ) {
            r.z += p.conveyorZ * dt;
          }
          break;
        }
      }
    }

    // Bounce pads
    for (const bp of course.bouncePads) {
      const dx = r.x - bp.x;
      const dz = r.z - bp.z;
      if (Math.hypot(dx, dz) <= bp.radius + 0.35 && Math.abs(r.y - bp.y) < 1.2) {
        r.vy = bp.launchVy;
        r.grounded = false;
        r.diveTimer = 0;
        events.onBounce?.(r);
      }
    }

    // Boost strips
    for (const bs of course.boostStrips) {
      if (
        Math.abs(r.x - bs.x) <= bs.w / 2 + 0.2 &&
        Math.abs(r.z - bs.z) <= bs.d / 2 + 0.2 &&
        Math.abs(r.y - bs.y) < 0.9
      ) {
        r.vz = Math.min(r.vz, -17.5);
      }
    }

    // Obstacle collisions (only if not invulnerable)
    if (r.invulnTimer <= 0) {
      // 1. Rotating sweepers
      for (const s of course.sweepers) {
        if (r.y > s.y + 1.45 || r.y + RACER_HEIGHT < s.y + 0.15) continue;
        for (let a = 0; a < s.arms; a++) {
          const ang = s.angle + (a * Math.PI * 2) / s.arms;
          const dirX = Math.cos(ang);
          const dirZ = -Math.sin(ang);
          const relX = r.x - s.x;
          const relZ = r.z - s.z;
          const proj = Math.max(0, Math.min(s.length, relX * dirX + relZ * dirZ));
          const closestX = s.x + dirX * proj;
          const closestZ = s.z + dirZ * proj;
          const dist = Math.hypot(r.x - closestX, r.z - closestZ);
          if (dist < s.radius + RACER_RADIUS) {
            const tangentX = -dirZ * Math.sign(s.speed);
            const tangentZ = dirX * Math.sign(s.speed);
            r.vx = tangentX * 14 + (r.x - closestX) * 5;
            r.vz = tangentZ * 14 + (r.z - closestZ) * 5;
            r.vy = 8.5;
            r.grounded = false;
            r.stunTimer = 0.55;
            r.invulnTimer = 0.65;
            events.onHit?.(r);
            break;
          }
        }
      }

      // 2. Swinging pendulums
      for (const pen of course.pendulums) {
        const dx = r.x - pen.ballX;
        const dy = r.y + 0.85 - pen.ballY;
        const dz = r.z - pen.ballZ;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < pen.ballRadius + RACER_RADIUS) {
          const inv = dist > 0.01 ? 1 / dist : 1;
          r.vx = dx * inv * 16;
          r.vy = 9.5;
          r.vz = dz * inv * 12;
          r.grounded = false;
          r.stunTimer = 0.6;
          r.invulnTimer = 0.7;
          events.onHit?.(r);
        }
      }

      // 3. Sliding pushers
      for (const push of course.pushers) {
        if (
          Math.abs(r.x - push.curX) < push.w / 2 + RACER_RADIUS &&
          Math.abs(r.z - push.z) < push.d / 2 + RACER_RADIUS &&
          r.y < push.y + push.h &&
          r.y + RACER_HEIGHT > push.y
        ) {
          const pushDir = r.x >= push.curX ? 1 : -1;
          r.vx = pushDir * 15;
          r.vy = 6.5;
          r.grounded = false;
          r.stunTimer = 0.4;
          r.invulnTimer = 0.5;
          events.onHit?.(r);
        }
      }

      // 4. Bumpers
      for (const b of course.bumpers) {
        if (r.y > b.y + b.height || r.y + RACER_HEIGHT < b.y) continue;
        const dx = r.x - b.x;
        const dz = r.z - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist < b.radius + RACER_RADIUS) {
          const inv = dist > 0.01 ? 1 / dist : 1;
          r.vx = dx * inv * 15;
          r.vz = dz * inv * 15;
          r.vy = 6.0;
          r.grounded = false;
          r.invulnTimer = 0.3;
          events.onBounce?.(r);
        }
      }
    }

    // Checkpoints
    for (const cp of course.checkpoints) {
      if (cp.index > r.checkpointIndex && r.z <= cp.z + 1.5 && Math.abs(r.y - cp.y) < 4) {
        r.checkpointIndex = cp.index;
        r.respawnX = (r.slot - 1.5) * 1.8;
        r.respawnY = cp.y + 0.6;
        r.respawnZ = cp.z;
        events.onCheckpoint?.(r, cp.index);
      }
    }

    // Fall into void -> respawn
    if (r.y < -9) {
      r.x = r.respawnX;
      r.y = r.respawnY + 1.0;
      r.z = r.respawnZ;
      r.vx = 0;
      r.vy = 0;
      r.vz = 0;
      r.stunTimer = 0.25;
      r.diveTimer = 0;
    }

    // Finish line
    if (!r.finished && r.z <= course.finishZ && r.y >= course.finishY - 1.5) {
      r.finished = true;
      r.finishTime = raceTime;
      r.respawnX = 0;
      r.respawnY = course.finishY + 0.6;
      r.respawnZ = course.finishZ;
      events.onFinish?.(r);
    }

    // Progress (0..1)
    r.progress = r.finished ? 1 : Math.max(0, Math.min(1, -r.z / -course.finishZ));

    // Character limb & body animations
    const horizSpeed = Math.hypot(r.vx, r.vz);
    if (r.diveTimer > 0) {
      r.bodyGroup.rotation.x = -Math.PI * 0.42;
      r.bodyGroup.position.y = 0.35;
    } else if (r.stunTimer > 0) {
      r.bodyGroup.rotation.x = Math.sin(raceTime * 24) * 0.35;
      r.bodyGroup.rotation.z = Math.cos(raceTime * 20) * 0.35;
      r.bodyGroup.position.y = 0;
    } else if (dancePressed) {
      r.bodyGroup.rotation.x = Math.sin(raceTime * 10) * 0.14;
      r.bodyGroup.rotation.z = Math.sin(raceTime * 14) * 0.28;
      r.bodyGroup.position.y = Math.abs(Math.sin(raceTime * 14)) * 0.22;
    } else {
      r.bodyGroup.rotation.x = 0;
      r.bodyGroup.rotation.z = 0;
      r.bodyGroup.position.y = 0;
    }

    if (dancePressed && r.diveTimer <= 0 && r.stunTimer <= 0) {
      r.leftArm.rotation.x = -Math.PI * 0.75 + Math.sin(raceTime * 16) * 0.55;
      r.rightArm.rotation.x = -Math.PI * 0.75 - Math.sin(raceTime * 16) * 0.55;
      r.leftLeg.rotation.x = Math.sin(raceTime * 14) * 0.35;
      r.rightLeg.rotation.x = -Math.sin(raceTime * 14) * 0.35;
    } else if (r.grounded && horizSpeed > 0.6 && r.diveTimer <= 0) {
      r.runCycle += horizSpeed * dt * 1.6;
      const swing = Math.sin(r.runCycle) * 0.65;
      r.leftLeg.rotation.x = swing;
      r.rightLeg.rotation.x = -swing;
      r.leftArm.rotation.x = -swing * 0.8;
      r.rightArm.rotation.x = swing * 0.8;
    } else {
      r.leftLeg.rotation.x = 0;
      r.rightLeg.rotation.x = 0;
      r.leftArm.rotation.x = r.grounded ? 0 : -0.7;
      r.rightArm.rotation.x = r.grounded ? 0 : -0.7;
    }

    if (r.carryingId) {
      r.leftArm.rotation.x = -Math.PI * 0.9;
      r.rightArm.rotation.x = -Math.PI * 0.9;
    } else if (r.pushAnimTimer > 0) {
      r.leftArm.rotation.x = -Math.PI * 0.55;
      r.rightArm.rotation.x = -Math.PI * 0.55;
    }

    r.mesh.position.set(r.x, r.y, r.z);
    r.mesh.rotation.y = r.heading;
  }

  // Soft racer-vs-racer bumping
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      if (a.finished || b.finished || a.eliminated || b.eliminated) continue;
      if (Math.abs(a.y - b.y) > 1.4) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = RACER_RADIUS * 2;
      if (dist > 0.001 && dist < minDist) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;
      }
    }
  }

  // Compute ranks
  const sorted = [...racers].sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((r, idx) => {
    r.rank = idx + 1;
  });
}
