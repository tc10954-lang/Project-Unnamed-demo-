import * as THREE from '../lib/three.module.js';
import { Collision } from './collision.js';
import { buildWorld } from './world.js';
import { Player } from './player.js';
import { Sound } from './audio.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

const FOG = 0x0a0e14;
const scene = new THREE.Scene();
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.FogExp2(FOG, 0.028);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 500);
scene.add(camera);

const collision = new Collision();
const sound = new Sound();
const world = buildWorld(scene, collision);
const player = new Player(camera, collision, world.bounds, sound);
player.spawn(world.spawn.x, world.spawn.z, world.spawn.yaw);

// Flashlight: a spotlight parented to the camera
const flash = new THREE.SpotLight(0xfff0d0, 110, 50, 0.42, 0.55, 2);
flash.position.set(0.25, -0.2, 0);
flash.target.position.set(0, 0, -5);
camera.add(flash, flash.target);
let flashOn = true;

// UI state
const overlay = document.getElementById('overlay'), hud = document.getElementById('hud');
const fpsEl = document.getElementById('fps'), titleEl = document.getElementById('title');
const startBtn = document.getElementById('start');
let running = false, started = false;

overlay.addEventListener('click', () => { sound.init(); canvas.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => {
  running = document.pointerLockElement === canvas;
  overlay.classList.toggle('hidden', running);
  hud.classList.toggle('hidden', !running);
  sound.setActive(running);
  if (running) started = true;
  else if (started) { titleEl.textContent = 'PAUSED'; startBtn.textContent = 'Resume'; }
});
addEventListener('keydown', e => {
  if (e.code === 'KeyF' && running) flashOn = !flashOn;
  if (e.code === 'F3') { e.preventDefault(); fpsEl.classList.toggle('hidden'); }
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();
let frames = 0, acc = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (running) player.update(dt);
  world.update(dt, t);
  const glitch = Math.sin(t * 1.3) * Math.sin(t * 2.9) > 0.97 ? 0.3 : 1; // occasional torch stutter
  flash.intensity = flashOn ? 110 * glitch * (0.96 + 0.04 * Math.sin(t * 37)) : 0;
  renderer.render(scene, camera);

  frames++; acc += dt;
  if (acc >= 0.5) { fpsEl.textContent = Math.round(frames / acc) + ' FPS'; frames = 0; acc = 0; }
});
