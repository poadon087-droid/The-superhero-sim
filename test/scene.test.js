import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from '../src/scene.js';
import { CITY_DEFS } from '../src/data.js';
import { fieldCall } from '../src/dispatch.js';
import { createWorld, movePlayer, runFieldCall } from '../src/simulation.js';

test('scene renders each zoom and selects a geographic marker', () => {
  const handlers = {};
  let draws = 0;
  const context = {
    setTransform(...n) { assert.ok(n.every(Number.isFinite)); },
    fillRect(...n) { assert.ok(n.every(Number.isFinite)); draws++; },
    beginPath() {}, closePath() {}, fill() {}, stroke() {},
    moveTo(...n) { assert.ok(n.every(Number.isFinite)); },
    lineTo(...n) { assert.ok(n.every(Number.isFinite)); },
    arc(...n) { assert.ok(n.every(Number.isFinite)); },
    fillText(_text, ...n) { assert.ok(n.every(Number.isFinite)); }
  };
  const canvas = {
    width: 0, height: 0,
    getContext: () => context,
    getBoundingClientRect: () => ({ width: 1200, height: 800, left: 0, top: 0 }),
    addEventListener(type, callback) { handlers[type] = callback; }
  };
  globalThis.window = { devicePixelRatio: 1 };
  let selected, level;
  const scene = new Scene(canvas, id => { selected = id; }, n => { level = n; });
  const world = createWorld();
  scene.render(world, 0.016);
  const marker = scene.markers.find(m => m.id === 'london');
  assert.ok(marker);
  handlers.click({ clientX: marker.x, clientY: marker.y });
  assert.equal(selected, 'london');
  let prevented = false;
  handlers.wheel({ deltaY: -1, preventDefault() { prevented = true; } });
  assert.equal(level, 1);
  assert.ok(prevented);
  for (let zoom = 1; zoom <= 3; zoom++) {
    scene.setLevel(zoom);
    for (let i = 0; i < 120; i++) scene.render(world, 1 / 60);
    assert.ok(Number.isFinite(scene.camera.height));
  }
  movePlayer(world, 0.1, 0.1);
  scene.render(world, 1 / 60);
  assert.ok(draws > 300);
  delete globalThis.window;
});

test('compact character view keeps each district’s active destination caption on screen', () => {
  globalThis.window = { devicePixelRatio: 2 };
  const labels = new Map(), palettes = new Set();
  const ctx = { setTransform(){}, fillRect(){}, beginPath(){}, closePath(){}, stroke(){}, moveTo(){}, lineTo(){}, arc(){},
    fill(){ palettes.add(this.fillStyle); }, fillText(text,x,y){ labels.set(text,[x,y]); } };
  const scene = new Scene({ getContext: () => ctx, addEventListener(){}, getBoundingClientRect: () => ({width:320,height:360}) });
  const pictures = new Set();
  for (const {id} of CITY_DEFS) {
    const world = createWorld({city: id}); runFieldCall(world);
    const before = structuredClone(world);
    scene.setLevel(3); labels.clear(); palettes.clear();
    for (let i = 0; i < 60; i++) scene.render(world, .1);
    const [x,y] = labels.get(fieldCall(world).stop.label.toUpperCase());
    assert.ok(x >= 50 && x <= 270 && y >= 14 && y <= 352);
    pictures.add([...palettes].sort().join(','));
    assert.deepEqual(world, before);
  }
  assert.equal(pictures.size, CITY_DEFS.length);
  delete globalThis.window;
});
