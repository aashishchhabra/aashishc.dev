// 404 page game: steer the lost request through the pipeline and back home.
// three.js (MIT, see LICENSE-three.txt) is bundled into ./three.js with only the classes imported here:
//   echo "export{WebGLRenderer,Scene,PerspectiveCamera,Fog,Color,Group,Mesh,BoxGeometry,SphereGeometry,PlaneGeometry,EdgesGeometry,LineSegments,LineBasicMaterial,MeshBasicMaterial,MeshStandardMaterial,HemisphereLight,DirectionalLight,CanvasTexture,SRGBColorSpace,DoubleSide}from'three'" | npx esbuild --bundle --minify --format=esm --outfile=assets/404/three.js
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
const camera = new T.PerspectiveCamera(58, 1, 0.1, 120);
camera.position.set(0, 4.6, 8); camera.lookAt(0, 0, -7);
scene.add(new T.HemisphereLight(0xffffff, 0x334455, 2.2));
const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 8, 6); scene.add(sun);

const mat = () => new T.MeshStandardMaterial({ roughness: .55 });
const M = { floor: mat(), rail: new T.MeshBasicMaterial(), player: mat(), trim: new T.LineBasicMaterial(), bad: mat(), good: mat(), gate: mat() };

const floor = new T.Mesh(new T.PlaneGeometry(LANE * 3 + .8, 130), M.floor);
floor.rotation.x = -Math.PI / 2; floor.position.set(0, -.02, -50); scene.add(floor);
for (const x of [-1.5, -.5, .5, 1.5]) {
  const rail = new T.Mesh(new T.BoxGeometry(.07, .05, 130), M.rail);
  rail.position.set(x * LANE, 0, -50); scene.add(rail);
}
const sleepers = Array.from({ length: 24 }, (_, i) => {
  const s = new T.Mesh(new T.BoxGeometry(LANE * 3, .02, .06), M.rail);
  s.position.z = 8 - i * 4.2; scene.add(s); return s;
});

const player = new T.Group();
const cube = new T.BoxGeometry(1.1, 1.1, 1.1);
player.add(new T.Mesh(cube, M.player), new T.LineSegments(new T.EdgesGeometry(cube), M.trim));
player.position.y = .75; scene.add(player);

const badGeo = new T.BoxGeometry(1.7, 1.5, .8), badEdges = new T.EdgesGeometry(badGeo), goodGeo = new T.SphereGeometry(.34, 20, 14);

// A stage gate: two posts, a beam and the stage name.
const gates = STAGES.map(name => {
  const g = new T.Group(), w = LANE * 3 + .8;
  for (const x of [-w / 2, w / 2]) { const p = new T.Mesh(new T.BoxGeometry(.2, 3.4, .2), M.gate); p.position.set(x, 1.7, 0); g.add(p); }
  const beam = new T.Mesh(new T.BoxGeometry(w + .2, .2, .2), M.gate); beam.position.y = 3.4; g.add(beam);
  const c = document.createElement('canvas'); c.width = 512; c.height = 112;
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(6.4, 1.4), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
  sign.position.y = 4.2; g.add(sign); g.visible = false; scene.add(g);
  return { g, c, tex, name };
});

function theme() {
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  scene.background = new T.Color(v('--page')); scene.fog = new T.Fog(v('--page'), 25, 80);
  M.floor.color.set(v('--card')); M.rail.color.set(v('--line')); M.player.color.set(v('--blue'));
  M.trim.color.set(v('--ink')); M.bad.color.set('#D2483C'); M.good.color.set(v('--green')); M.gate.color.set(v('--blue'));
  for (const s of gates) {
    const x = s.c.getContext('2d');
    x.fillStyle = v('--blue'); x.fillRect(0, 0, 512, 112);
    x.fillStyle = v('--on-blue'); x.font = '700 58px Archivo, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(s.name, 256, 60); s.tex.needsUpdate = true;
  }
}

let state = 'ready', lane = 1, items = [], done = 0, dist = 0, nextRow = 0, msgs = 0, endless = false, last = 0;

function addRow(z) {
  const free = Math.floor(Math.random() * 3);
  const blocked = [0, 1, 2].filter(l => l !== free).sort(() => Math.random() - .5).slice(0, Math.random() < .45 ? 2 : 1);
  for (const l of [0, 1, 2]) {
    const bad = blocked.includes(l);
    if (!bad && !(l === free && Math.random() < .7)) continue;
    const m = new T.Mesh(bad ? badGeo : goodGeo, bad ? M.bad : M.good);
    if (bad) m.add(new T.LineSegments(badEdges, M.trim));
    m.position.set((l - 1) * LANE, .77, z); scene.add(m); items.push({ m, lane: l, bad });
  }
}

function reset() {
  items.forEach(i => scene.remove(i.m)); items = [];
  gates.forEach(s => s.g.visible = false);
  lane = 1; done = 0; dist = 0; msgs = 0; nextRow = 0; endless = false;
  player.position.x = 0; player.rotation.set(0, 0, 0);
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
  player.rotation.x -= d * .5; player.rotation.z = (player.position.x - (lane - 1) * LANE) * .12;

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
      if (i.bad) { end('fail'); return; }
      i.gone = true; msgs++; scene.remove(i.m); hud();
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
    else if (state === 'ready' && !still) player.rotation.y += dt * .8;
    renderer.render(scene, camera);
    if (state === 'run' || (state === 'ready' && !still)) frame = requestAnimationFrame(tick);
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
new MutationObserver(() => { theme(); renderer.render(scene, camera); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });

theme(); size(); hud(); loop();
document.fonts.ready.then(() => { theme(); renderer.render(scene, camera); });
