import * as THREE from '../lib/three.module.js';

const RADIUS = 0.4, EYE = 1.7, WALK = 4, SPRINT = 7;

export class Player {
  constructor(camera, collision, bounds, sound) {
    this.camera = camera; this.col = collision; this.bounds = bounds; this.sound = sound;
    this.pos = new THREE.Vector3(); this.vel = { x: 0, z: 0 };
    this.yaw = 0; this.pitch = 0; this.keys = {}; this.bob = 0; this.lastStep = 0;
    camera.rotation.order = 'YXZ';

    addEventListener('keydown', e => { this.keys[e.code] = true; });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    document.addEventListener('mousemove', e => {
      if (!document.pointerLockElement) return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - e.movementY * 0.0022));
    });
  }

  spawn(x, z, yaw) { this.pos.set(x, 0, z); this.yaw = yaw; this.pitch = 0; }

  update(dt) {
    const k = this.keys;
    let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const len = Math.hypot(f, s) || 1; f /= len; s /= len;
    const sprint = (k.ShiftLeft || k.ShiftRight) && f > 0;
    const speed = sprint ? SPRINT : WALK;

    // Yaw 0 faces -Z. Forward = (-sin, -cos), right = (cos, -sin). So W = forward.
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const tx = (-sy * f + cy * s) * speed, tz = (-cy * f - sy * s) * speed;
    const a = Math.min(1, dt * 12);
    this.vel.x += (tx - this.vel.x) * a; this.vel.z += (tz - this.vel.z) * a;

    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.col.resolve(this.pos, RADIUS);
    const b = this.bounds;
    this.pos.x = Math.max(b.minX, Math.min(b.maxX, this.pos.x));
    this.pos.z = Math.max(b.minZ, Math.min(b.maxZ, this.pos.z));

    const sp = Math.hypot(this.vel.x, this.vel.z);
    let bobY = 0;
    if (sp > 0.5) {
      this.bob += dt * sp * 1.9;
      bobY = Math.sin(this.bob) * 0.045 * Math.min(1, sp / WALK);
      const phase = Math.floor(this.bob / Math.PI);
      if (phase !== this.lastStep) { this.lastStep = phase; this.sound.step(sprint); }
    }
    this.camera.position.set(this.pos.x, EYE + bobY, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
