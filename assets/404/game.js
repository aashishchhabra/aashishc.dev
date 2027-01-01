// 404 page game: steer the lost request through the pipeline and back home.
// three.js (MIT, see LICENSE-three.txt) is bundled into ./three.js with only the classes imported here:
//   echo "export{WebGLRenderer,Scene,PerspectiveCamera,Fog,Color,Group,Mesh,BoxGeometry,SphereGeometry,PlaneGeometry,ConeGeometry,CylinderGeometry,TorusGeometry,EdgesGeometry,LineSegments,LineBasicMaterial,MeshBasicMaterial,MeshStandardMaterial,HemisphereLight,DirectionalLight,CanvasTexture,SRGBColorSpace,DoubleSide,BufferGeometry,Float32BufferAttribute,Points,PointsMaterial}from'three'" | npx esbuild --bundle --minify --format=esm --outfile=assets/404/three.js
import * as T from './three.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('scene'), overlay = $('overlay'), go = $('go');
const title = $('msgTitle'), text = $('msgText'), chips = [...document.querySelectorAll('#chips li')];
const STAGES = chips.map(c => c.textContent);
const LANE = 2.4, GAP = 12, STAGE_LEN = 72, FAR = -90;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); }
catch (e) { stage.hidden = true; $('nogame').hidden = false; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new T.Scene();
const camera = new T.PerspectiveCamera(58, 1, 0.1, 140);
camera.position.set(0, 4.6, 8); camera.lookAt(0, 0, -7);
scene.add(new T.HemisphereLight(0xcfe0ff, 0x3a1860, 2.4));
const sun = new T.DirectionalLight(0xffffff, 2); sun.position.set(4, 8, 6); scene.add(sun);

// The scene keeps its own neon night colours in both site themes.
const solid = (color, glow = .25) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: .4, metalness: .15 });
const flat = color => new T.MeshBasicMaterial({ color, fog: false });
const mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; };
const STAGE_COLOURS = ['#FF8A3D', '#FFD23F', '#3DF58A', '#29D3FF', '#FF4FD8'];

function texture(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
scene.background = texture(4, 256, x => {
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#07061F'); g.addColorStop(.28, '#2A1163'); g.addColorStop(.4, '#B4317F'); g.addColorStop(.47, '#3A1556'); g.addColorStop(1, '#0B0824');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
});
scene.fog = new T.Fog('#3A1556', 30, 90);

const starGeo = new T.BufferGeometry();
starGeo.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 220 }, () => [(Math.random() - .5) * 150, 1 + Math.random() * 30, -95 - Math.random() * 20]).flat(), 3));
scene.add(new T.Points(starGeo, new T.PointsMaterial({ color: '#FFFFFF', size: 2, sizeAttenuation: false, fog: false })));

const floor = mesh(new T.PlaneGeometry(LANE * 3 + .8, 130), new T.MeshStandardMaterial({ color: '#17123F', roughness: .7 }), 0, -.02, -50, scene);
floor.rotation.x = -Math.PI / 2;
[-1.5, -.5, .5, 1.5].forEach(x => mesh(new T.BoxGeometry(.09, .06, 130), flat(Math.abs(x) > 1 ? '#FF4FD8' : '#29D3FF'), x * LANE, 0, -50, scene));
const sleeperGeo = new T.BoxGeometry(LANE * 3, .02, .07), sleeperMat = new T.MeshBasicMaterial({ color: '#4B3A99' });
const sleepers = Array.from({ length: 24 }, (_, i) => mesh(sleeperGeo, sleeperMat, 0, 0, 8 - i * 4.2, scene));

// Server towers on both sides, to give a sense of speed.
const towerGeo = new T.BoxGeometry(1.4, 1, 1.4), towerMat = solid('#1D1750', .5), lampGeo = new T.BoxGeometry(1.42, .09, 1.42);
const lampMats = STAGE_COLOURS.map(flat);
const towers = Array.from({ length: 26 }, (_, i) => {
  const g = new T.Group(), h = 1.5 + Math.random() * 4.5;
  mesh(towerGeo, towerMat, 0, h / 2, 0, g).scale.y = h;
  for (let y = .6; y < h; y += 1) mesh(lampGeo, lampMats[(i + Math.floor(y)) % 5], 0, y, 0, g);
  g.position.set((i % 2 ? 1 : -1) * (7 + Math.random() * 3), 0, 8 - Math.floor(i / 2) * 7.5); scene.add(g); return g;
});

// The lost request: a little rocket.
const player = new T.Group(), ship = new T.Group(); player.add(ship);
const white = solid('#F4F7FF', .2), orange = solid('#FF6B35', .45);
mesh(new T.CylinderGeometry(.42, .42, 1, 24), white, 0, 0, 0, ship).rotation.x = Math.PI / 2;
mesh(new T.ConeGeometry(.42, .72, 24), orange, 0, 0, -.86, ship).rotation.x = -Math.PI / 2;
mesh(new T.TorusGeometry(.43, .07, 10, 28), orange, 0, 0, -.18, ship);
mesh(new T.SphereGeometry(.2, 18, 12), solid('#29D3FF', .8), 0, .36, -.12, ship);
for (const x of [-1, 1]) mesh(new T.BoxGeometry(.55, .08, .42), orange, x * .56, -.08, .34, ship).rotation.z = -x * .35;
mesh(new T.BoxGeometry(.08, .5, .42), orange, 0, .5, .34, ship);
const flame = new T.Group(); flame.position.z = .5; ship.add(flame);
mesh(new T.ConeGeometry(.3, 1, 16), flat('#FF9F1C'), 0, 0, .5, flame).rotation.x = Math.PI / 2;
mesh(new T.ConeGeometry(.16, .65, 12), flat('#FFF275'), 0, .01, .34, flame).rotation.x = Math.PI / 2;
player.position.y = .85; scene.add(player);

// Obstacle 1: a software bug.
const bug = new T.Group();
const shell = solid('#FF2E63', .45), dark = solid('#2B0A3D', .2), ball = new T.SphereGeometry(1, 22, 16);
mesh(ball, shell, 0, .05, -.1, bug).scale.set(.8, .6, .72);
mesh(new T.BoxGeometry(.06, .05, 1.2), dark, 0, .66, -.1, bug);
for (const [x, z] of [[-.4, -.35], [.4, -.35], [-.45, .15], [.45, .15]]) mesh(ball, dark, x, .5, z, bug).scale.setScalar(.14);
mesh(ball, dark, 0, -.02, .6, bug).scale.setScalar(.38);
for (const x of [-1, 1]) {
  mesh(ball, flat('#FFF275'), x * .17, .1, .93, bug).scale.setScalar(.11);
  mesh(new T.CylinderGeometry(.03, .03, .55, 6), dark, x * .24, .45, .72, bug).rotation.set(.5, 0, -x * .45);
  mesh(ball, shell, x * .36, .7, .85, bug).scale.setScalar(.09);
  for (const z of [-.45, -.05, .35]) mesh(new T.CylinderGeometry(.05, .04, .65, 6), dark, x * .82, -.35, z, bug).rotation.z = x * .9;
}

// Obstacle 2: a crashed server.
const server = new T.Group(), lamp = flat('#FF3B30');
const rack = mesh(new T.BoxGeometry(1.6, 1.55, .8), solid('#5A4B9C', .25), 0, .02, 0, server);
rack.add(new T.LineSegments(new T.EdgesGeometry(rack.geometry), new T.LineBasicMaterial({ color: '#FF7AD9' })));
for (const y of [-.45, 0, .45]) {
  mesh(new T.BoxGeometry(1.35, .32, .06), dark, 0, y, .42, server);
  mesh(new T.SphereGeometry(.08, 10, 8), lamp, -.48, y, .47, server);
  mesh(new T.BoxGeometry(.6, .06, .02), flat('#8C7BE0'), .2, y, .46, server);
}
mesh(new T.ConeGeometry(.22, .5, 10), flat('#FF9F1C'), .35, 1.02, 0, server);
mesh(new T.ConeGeometry(.14, .34, 8), flat('#FFF275'), .12, .94, .1, server);

// Collectible: a message envelope.
const envelope = new T.Group();
mesh(new T.BoxGeometry(.95, .62, .12), solid('#FFD23F', .6), 0, 0, 0, envelope);
const fold = new T.BufferGeometry();
fold.setAttribute('position', new T.Float32BufferAttribute([-.47, .31, 0, 0, -.04, 0, 0, -.04, 0, .47, .31, 0, -.47, -.31, 0, -.13, .06, 0, .47, -.31, 0, .13, .06, 0], 3));
const ink = new T.LineBasicMaterial({ color: '#8A4B00' });
for (const z of [.065, -.065]) { const l = new T.LineSegments(fold, ink); l.position.z = z; envelope.add(l); }

// Sparks for a collected message or a crash.
const sparkGeo = new T.SphereGeometry(.09, 8, 6);
let sparks = [];
function burst(pos, colour, n) {
  const mat = flat(colour);
  for (let i = 0; i < n; i++) {
    const m = mesh(sparkGeo, mat, pos.x, pos.y, pos.z, scene);
    sparks.push({ m, life: .5 + Math.random() * .3, v: [(Math.random() - .5) * 9, Math.random() * 7, (Math.random() - .5) * 9] });
  }
}
function animate(dt) {
  flame.scale.z = .8 + Math.random() * .45;
  ship.position.y = Math.sin(performance.now() / 180) * .06;
  for (const p of sparks) { p.life -= dt; p.v[1] -= 16 * dt; p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt; if (p.life <= 0) scene.remove(p.m); }
  sparks = sparks.filter(p => p.life > 0);
}

// A stage gate: a neon arch in the stage's colour, with its name on top.
const gates = STAGES.map((name, i) => {
  const g = new T.Group(), colour = STAGE_COLOURS[i], neon = flat(colour), r = LANE * 1.5 + .4;
  mesh(new T.TorusGeometry(r, .16, 10, 48, Math.PI), neon, 0, 0, 0, g);
  mesh(new T.TorusGeometry(r - .45, .05, 8, 48, Math.PI), neon, 0, 0, 0, g);
  const sign = { name, colour, tex: null };
  sign.mat = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false });
  mesh(new T.PlaneGeometry(5.6, 1.22), sign.mat, 0, r + .8, 0, g);
  g.visible = false; scene.add(g);
  return Object.assign(sign, { g });
});

function paintSigns() {
  for (const s of gates) {
    s.mat.map?.dispose();
    s.mat.map = texture(512, 112, x => {
      x.fillStyle = s.colour; x.fillRect(0, 0, 512, 112);
      x.fillStyle = '#120A33'; x.font = '700 64px Archivo, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(s.name.toUpperCase(), 256, 60);
    });
    s.mat.needsUpdate = true;
  }
}

let state = 'ready', lane = 1, items = [], done = 0, dist = 0, nextRow = 0, msgs = 0, endless = false, last = 0;

function addRow(z) {
  const free = Math.floor(Math.random() * 3);
  const blocked = [0, 1, 2].filter(l => l !== free).sort(() => Math.random() - .5).slice(0, Math.random() < .45 ? 2 : 1);
  for (const l of [0, 1, 2]) {
    const bad = blocked.includes(l);
    if (!bad && !(l === free && Math.random() < .7)) continue;
    const m = (bad ? (Math.random() < .55 ? bug : server) : envelope).clone();
    m.position.set((l - 1) * LANE, .85, z); scene.add(m); items.push({ m, lane: l, bad });
  }
}

function reset() {
  items.forEach(i => scene.remove(i.m)); items = [];
  gates.forEach(s => s.g.visible = false);
  sparks.forEach(p => scene.remove(p.m)); sparks = [];
  lane = 1; done = 0; dist = 0; msgs = 0; nextRow = 0; endless = false;
  player.position.x = 0; player.rotation.set(0, 0, 0); player.visible = true;
  hud();
}

function hud() {
  chips.forEach((c, i) => { c.className = i < done ? 'done' : (i === done && state === 'run') ? 'now' : state === 'fail' && i === done ? 'fail' : ''; });
  $('count').textContent = msgs;
}

function show(h, p, button) {
  title.textContent = h; text.textContent = p; go.textContent = button; overlay.hidden = false;
  go.focus({ preventScroll: true });
}

function start(keepGoing) {
  if (keepGoing) endless = true; else reset();
  state = 'run'; overlay.hidden = true; stage.dataset.state = 'run';
  canvas.focus({ preventScroll: true }); hud(); last = 0; loop();
}

function end(result) {
  state = result; stage.dataset.state = result; hud();
  if (result === 'fail') show(`Failed at ${STAGES[done % STAGES.length]}`, `You collected ${msgs} message${msgs === 1 ? '' : 's'}. The pipeline can run again.`, 'Retry');
  else show('Deployed', `All five stages passed with ${msgs} message${msgs === 1 ? '' : 's'} collected. Your request can go home now.`, 'Keep running');
}

function step(dt) {
  const speed = Math.min(13 + dist / 45, 24), d = speed * dt;
  dist += d;
  for (const s of sleepers) { s.position.z += d; if (s.position.z > 10) s.position.z -= 24 * 4.2; }
  player.position.x += ((lane - 1) * LANE - player.position.x) * Math.min(1, dt * 16);
  player.rotation.z = (player.position.x - (lane - 1) * LANE) * .18; // bank into a lane change
  for (const t of towers) { t.position.z += d; if (t.position.z > 12) t.position.z -= 13 * 7.5; }

  // The gate for the current stage appears ahead and passes the player at the end of that stage.
  const passed = endless ? Math.floor(dist / STAGE_LEN) : done;
  const index = (endless ? passed : done) % STAGES.length;
  const target = ((endless ? passed : done) + 1) * STAGE_LEN;
  const gate = gates[index];
  if (target - dist < -FAR) { gate.g.visible = true; gate.g.position.z = -(target - dist); }
  for (const s of gates) if (s !== gate && s.g.visible) { s.g.position.z += d; if (s.g.position.z > 9) s.g.visible = false; }
  if (!endless && dist >= target) { done++; hud(); if (done === STAGES.length) { end('won'); return; } }

  nextRow -= d;
  if (nextRow <= 0) { addRow(-55); nextRow = GAP; }
  for (const i of items) {
    i.m.position.z += d;
    if (!i.bad) i.m.rotation.y += dt * 3;
    if (!i.gone && Math.abs(i.m.position.z) < .8 && Math.abs(i.m.position.x - player.position.x) < 1.25) {
      if (i.bad) { burst(player.position, '#FF6B35', 40); player.visible = false; end('fail'); return; }
      i.gone = true; msgs++; burst(i.m.position, '#FFD23F', 10); scene.remove(i.m); hud();
    }
    if (i.m.position.z > 9) { i.gone = true; scene.remove(i.m); }
  }
  items = items.filter(i => !i.gone);
}

let frame = 0;
function loop() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(function tick(t) {
    const dt = last ? Math.min((t - last) / 1000, .05) : 0; last = t;
    if (state === 'run') step(dt);
    else if (state === 'ready' && !still) player.rotation.y = Math.sin(t / 900) * .5;
    if (!still || state === 'run') animate(dt);
    renderer.render(scene, camera);
    if (state === 'run' || sparks.length || (state === 'ready' && !still)) frame = requestAnimationFrame(tick);
  });
}

function size() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 1 ? 74 : 58; // keep all three lanes in view on a narrow screen
  camera.updateProjectionMatrix(); renderer.render(scene, camera);
}

const move = d => { if (state === 'run') lane = Math.max(0, Math.min(2, lane + d)); };
addEventListener('keydown', e => {
  const d = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 }[e.key];
  if (d && state === 'run') { e.preventDefault(); move(d); }
});
canvas.addEventListener('pointerdown', e => { const r = canvas.getBoundingClientRect(); move(e.clientX < r.left + r.width / 2 ? -1 : 1); });
$('left').addEventListener('click', () => move(-1));
$('right').addEventListener('click', () => move(1));
go.addEventListener('click', () => start(state === 'won'));
addEventListener('resize', size);
document.addEventListener('visibilitychange', () => { last = 0; });
paintSigns(); size(); hud(); loop();
document.fonts.ready.then(() => { paintSigns(); renderer.render(scene, camera); });
