import * as THREE from '../lib/three.module.js';

// Builds the Fairview outskirts from plain data lists. Everything solid is
// registered with the collision system as it is created.
export function buildWorld(scene, col) {
  const lights = [];
  const rnd = (() => { let s = 1337; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
  const spawn = { x: -55, z: 2, yaw: -Math.PI / 2 }; // facing east along the road

  // ---------- lighting ----------
  scene.add(new THREE.HemisphereLight(0x5a6e96, 0x1a1a12, 0.9));
  const moon = new THREE.DirectionalLight(0x8fa6d8, 1.1);
  moon.position.set(-60, 80, -40); scene.add(moon);
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xe6edff, fog: false }));
  moonDisc.position.set(-150, 110, -300); scene.add(moonDisc);

  // ---------- procedural textures ----------
  const tex = (draw, rx, ry) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const speckle = (g, base, n, a) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) {
      g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
  };
  const grass = tex(g => speckle(g, '#2a3326', 3500, 0.12), 90, 90);
  const asphalt = tex(g => {
    speckle(g, '#2b2d31', 3000, 0.1);
    g.fillStyle = '#8a8466'; g.fillRect(0, 125, 128, 6);          // dashed centre line
    g.fillStyle = '#bdbdb0'; g.fillRect(0, 10, 256, 4); g.fillRect(0, 242, 256, 4); // edge lines
  }, 25, 1);
  const wallTex = tex(g => {
    speckle(g, '#d8d8d8', 2500, 0.08);
    g.fillStyle = '#10151c'; g.fillRect(40, 60, 70, 90); g.fillRect(146, 60, 70, 90);
    g.fillStyle = '#9a9a9a'; g.fillRect(36, 150, 78, 6); g.fillRect(142, 150, 78, 6);
  }, 1, 1);

  const flat = c => new THREE.MeshLambertMaterial({ color: c });
  const wallMat = (c, rx, ry) => {
    const t = wallTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    return new THREE.MeshLambertMaterial({ color: c, map: t });
  };
  const box = (w, h, d, x, y, z, m) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o;
  };
  const solid = (w, h, d, x, z, m) => { box(w, h, d, x, h / 2, z, m); col.add({ x, z, hx: w / 2, hz: d / 2 }); };

  // ---------- ground and road ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: grass }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 8), new THREE.MeshLambertMaterial({ map: asphalt }));
  road.rotation.x = -Math.PI / 2; road.position.y = 0.02; scene.add(road);

  // ---------- buildings: [x, z, width, depth, height, colour] ----------
  const rects = [];
  const B = [
    [-50, -14, 14, 10, 7, 0x7a6a5a], [-28, -14, 10, 9, 5, 0x5f6b6e], [-6, -14, 16, 12, 9, 0x6e5a52],
    [22, -14, 12, 10, 6, 0x66705f], [46, -14, 14, 10, 8, 0x756a62],
    [-40, 14, 12, 10, 6, 0x6a5f6e], [-14, 14, 9, 9, 5, 0x72665a], [14, 14, 18, 12, 4.5, 0x585d60],
    [44, 14, 10, 10, 6, 0x7a6a5a],
  ];
  for (const [x, z, w, d, h, c] of B) {
    solid(w, h, d, x, z, wallMat(c, Math.round((w + d) / 8), Math.max(1, Math.round(h / 3.2))));
    box(w + 0.6, 0.4, d + 0.6, x, h + 0.2, z, flat(0x1d1f22));                    // roof cap
    box(1.3, 2.2, 0.25, x, 1.1, z + (z < 0 ? 1 : -1) * (d / 2 + 0.1), flat(0x2a1d14)); // door
    rects.push([x, z, w / 2, d / 2]);
  }

  // ---------- fences ----------
  const fenceMat = flat(0x3b3228);
  const fence = (x0, x1, z) => solid(x1 - x0, 1.2, 0.12, (x0 + x1) / 2, z, fenceMat);
  fence(-62, -36, -7); fence(4, 15, -7); fence(30, 60, -7);
  fence(-62, -48, 7); fence(-30, -20, 7); fence(26, 38, 7);

  // ---------- lamp posts: [x, z, lit] ----------
  const poleMat = flat(0x1b1d20), bulbOn = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  for (const [x, z, lit] of [[-60, 5, 0], [-36, -5, 1], [-12, 5, 1], [12, -5, 1], [36, 5, 0], [60, -5, 0]]) {
    box(0.2, 5, 0.2, x, 2.5, z, poleMat);
    box(0.9, 0.15, 0.3, x, 5.05, z, poleMat);
    box(0.5, 0.08, 0.2, x, 4.95, z, lit ? bulbOn : flat(0x333333));
    col.add({ x, z, r: 0.15 });
    if (lit) {
      const L = new THREE.PointLight(0xffc27a, 40, 22, 2);
      L.position.set(x, 4.6, z); scene.add(L); lights.push(L);
    }
  }

  // ---------- wrecked cars ----------
  const car = (x, z, rot, c) => {
    const g = new THREE.Group(), paint = flat(c), dark = flat(0x15171a);
    const part = (w, h, d, px, py, pz, m) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(px, py, pz); g.add(o);
    };
    part(4.2, 0.8, 1.9, 0, 0.6, 0, paint);
    part(2.2, 0.7, 1.7, -0.2, 1.3, 0, dark);
    for (const wx of [-1.3, 1.3]) for (const wz of [-0.95, 0.95]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 10), dark);
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.35, wz); g.add(w);
    }
    g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const side = Math.abs(Math.sin(rot)) > 0.5; // rotations are multiples of 90°, so a box fits exactly
    col.add({ x, z, hx: side ? 0.95 : 2.1, hz: side ? 2.1 : 0.95 });
  };
  car(-30, 1.6, 0, 0x6b2a2a); car(8, -1.5, 0, 0x2f4a5e);
  car(30, 0, Math.PI / 2, 0x4e4e2e); car(-24, 9.5, 0, 0x555a5e);

  // ---------- crates and barrels ----------
  const crateMat = flat(0x5a4630), barrelMat = flat(0x2d4a3a);
  for (const [x, z] of [[-20, -8], [-19, -8.2], [20, 7]]) solid(1, 1, 1, x, z, crateMat);
  for (const [x, z] of [[9, -8], [10, -7.5], [-47, 7.5], [3, 8]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 8), barrelMat);
    b.position.set(x, 0.5, z); scene.add(b); col.add({ x, z, r: 0.4 });
  }

  // ---------- road debris (visual only) ----------
  const dm = [flat(0x3a3a3a), flat(0x4a4036), flat(0x2a2a2e)];
  for (let i = 0; i < 40; i++) {
    const o = box(0.4 + rnd() * 0.8, 0.04, 0.3 + rnd() * 0.6, (rnd() - 0.5) * 140, 0.05, (rnd() - 0.5) * 7, dm[i % 3]);
    o.rotation.y = rnd() * 6.28;
  }

  // ---------- trees (instanced: two draw calls for the whole forest) ----------
  const T = [];
  for (let i = 0; i < 2600 && T.length < 750; i++) {
    const x = (rnd() - 0.5) * 250, z = (rnd() - 0.5) * 200;
    const inside = Math.abs(x) < 72 && Math.abs(z) < 50;
    if (inside && rnd() < 0.72) continue;                       // keep the play area fairly open
    if (Math.abs(z) < 7 && Math.abs(x) < 76) continue;           // keep the road clear
    if (rects.some(r => Math.abs(x - r[0]) < r[2] + 3 && Math.abs(z - r[1]) < r[3] + 3)) continue;
    if (Math.hypot(x - spawn.x, z - spawn.z) < 6) continue;
    T.push([x, z, 0.8 + rnd() * 0.7]);
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 3, 6), flat(0x3a2a1e), T.length);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 5.5, 7), flat(0x1c2e22), T.length);
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  T.forEach(([x, z, k], i) => {
    q.setFromAxisAngle(up, rnd() * 6.28); sc.set(k, k, k);
    m4.compose(p.set(x, 1.5 * k, z), q, sc); trunks.setMatrixAt(i, m4);
    m4.compose(p.set(x, 5.25 * k, z), q, sc); crowns.setMatrixAt(i, m4);
    col.add({ x, z, r: 0.35 * k });
  });
  trunks.frustumCulled = crowns.frustumCulled = false;
  scene.add(trunks, crowns);

  return {
    spawn,
    bounds: { minX: -72, maxX: 72, minZ: -50, maxZ: 50 },
    update(dt, t) { // dying streetlights
      if (lights[0]) lights[0].intensity = 40 * (0.9 + 0.1 * Math.sin(t * 23) * Math.sin(t * 7.3));
      if (lights[1]) lights[1].intensity = Math.sin(t * 3.1) * Math.sin(t * 17) > 0.6 ? 6 : 40;
    },
  };
}
