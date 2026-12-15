import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x829096);
scene.fog = new THREE.Fog(0x829096, 28, 145);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 250);
camera.position.set(0, 1.7, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.querySelector('#game').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xb8c9ce, 0x343a31, 1.6));
const moon = new THREE.DirectionalLight(0xd6e0e2, 1.5);
moon.position.set(-25, 35, 20);
moon.castShadow = true;
scene.add(moon);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(240, 240),
  new THREE.MeshStandardMaterial({ color: 0x414a42, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 180),
  new THREE.MeshStandardMaterial({ color: 0x252b2d, roughness: 1 })
);
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.012, -35);
scene.add(road);

// Simple road markings.
const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xb7b6a0 });
for (let z = 45; z > -115; z -= 12) {
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 5), lineMaterial);
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(0, 0.025, z);
  scene.add(dash);
}

const buildingMaterial = new THREE.MeshStandardMaterial({ color: 0x626b68, roughness: 1 });
const darkBuildingMaterial = new THREE.MeshStandardMaterial({ color: 0x424b4a, roughness: 1 });
function building(x, z, w, h, d, material = buildingMaterial) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x303839, roughness: 1 })
  );
  roof.position.set(x, h + 0.12, z);
  roof.castShadow = true;
  scene.add(roof);
  return mesh;
}

building(-14, -12, 13, 7, 12);
building(17, -24, 16, 9, 14, darkBuildingMaterial);
building(-20, -48, 18, 8, 13, darkBuildingMaterial);
building(19, -62, 14, 6, 11);

// Distant silhouettes give the prototype a sense of scale.
const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x343a32 });
const treeTopMat = new THREE.MeshStandardMaterial({ color: 0x28352f });
function tree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18 * scale, .28 * scale, 2.4 * scale, 6), treeTrunkMat);
  trunk.position.set(x, 1.2 * scale, z);
  trunk.castShadow = true;
  scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(1.35 * scale, 4 * scale, 7), treeTopMat);
  crown.position.set(x, 3.1 * scale, z);
  crown.castShadow = true;
  scene.add(crown);
}
for (let i = 0; i < 45; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const x = side * (13 + Math.random() * 34);
  const z = 35 - Math.random() * 145;
  tree(x, z, .75 + Math.random() * .8);
}

// A few streetlights, deliberately dim.
const lampMat = new THREE.MeshStandardMaterial({ color: 0x303738 });
for (const z of [18, -18, -54, -90]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 6, 8), lampMat);
  pole.position.set(7.5, 3, z);
  scene.add(pole);
  const bulb = new THREE.PointLight(0xd7c99e, 1.2, 15);
  bulb.position.set(7.5, 5.8, z);
  scene.add(bulb);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
  glow.position.copy(bulb.position);
  scene.add(glow);
}

// First-person controls.
let yaw = 0;
let pitch = 0;
let locked = false;
const keys = new Set();
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();
const clock = new THREE.Clock();
const overlay = document.querySelector('#overlay');
const message = document.querySelector('#message');

function showMessage(text) {
  message.textContent = text;
  window.clearTimeout(showMessage.timer);
  showMessage.timer = window.setTimeout(() => message.textContent = '', 2600);
}

document.querySelector('#start').addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  overlay.style.display = locked ? 'none' : 'grid';
  if (!locked) showMessage('PAUSED');
});
document.addEventListener('mousemove', (event) => {
  if (!locked) return;
  yaw -= event.movementX * 0.0022;
  pitch -= event.movementY * 0.0022;
  pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);
});
document.addEventListener('keydown', (event) => keys.add(event.code));
document.addEventListener('keyup', (event) => keys.delete(event.code));

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);

  if (locked) {
    direction.set(0, 0, 0);
    if (keys.has('KeyW')) direction.z -= 1;
    if (keys.has('KeyS')) direction.z += 1;
    if (keys.has('KeyA')) direction.x -= 1;
    if (keys.has('KeyD')) direction.x += 1;
    direction.normalize();

    const speed = keys.has('ShiftLeft') ? 8 : 5;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    velocity.set(0, 0, 0);
    velocity.addScaledVector(forward, direction.z * speed * delta);
    velocity.addScaledVector(right, direction.x * speed * delta);
    camera.position.add(velocity);

    // Keep the player inside the prototype's test area.
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -48, 48);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -118, 48);
    camera.position.y = 1.7;

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
