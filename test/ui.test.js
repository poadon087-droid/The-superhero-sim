import test from 'node:test';
import assert from 'node:assert/strict';

// Lightweight DOM/canvas harness: exercises wiring without claiming visual browser coverage.
test('creation, movement, intervention, travel and save/load are wired together', async () => {
  const handlers = {};
  const makeElement = (id = '') => ({
    id, innerHTML: '', textContent: '', hidden: false, value: '', dataset: {},
    events: {}, classList: { toggle() {} }, setAttribute() {},
    addEventListener(type, fn) { this.events[type] = fn; },
    closest(selector) { return selector === 'button' && this.isButton ? this : null; }
  });
  const ids = ['app','shell','intro','creator','city-select','intro-note','map','day','map-caption','zoom-list','player-info','region-info','news','action-dock','notice'];
  const elements = Object.fromEntries(ids.map(id => [id, makeElement(id)]));
  const context = { setTransform() {}, fillRect() {}, beginPath() {}, closePath() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, arc() {}, fillText() {} };
  Object.assign(elements.map, { width: 0, height: 0, getContext: () => context, getBoundingClientRect: () => ({ width: 1200, height: 800, left: 0, top: 0 }) });
  const speeds = [0, 0.5, 1, 2, 4].map(n => ({ dataset: { speed: String(n) }, classList: { toggle() {} }, setAttribute() {} }));
  globalThis.document = {
    querySelector: () => elements.app, getElementById: id => elements[id],
    querySelectorAll: () => speeds, activeElement: { tagName: 'BODY' }, addEventListener() {}
  };
  globalThis.window = { devicePixelRatio: 1, addEventListener(type, fn) { handlers[type] = fn; } };
  globalThis.FormData = class { get(name) { return { name: 'Test Hero', archetype: 'human', city: 'london' }[name]; } };
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  let nextFrame;
  globalThis.requestAnimationFrame = fn => { nextFrame = fn; };
  await import('../src/main.js');
  elements.creator.events.submit({ preventDefault() {}, currentTarget: elements.creator });
  assert.equal(elements.intro.hidden, true);
  assert.match(elements['player-info'].innerHTML, /Test Hero/);
  assert.match(elements['region-info'].innerHTML, /London/);
  const click = dataset => elements.app.events.click({ target: { isButton: true, dataset, closest() { return this; } } });
  click({ level: '2' });
  let time = 1000;
  const frames = count => { for (let i = 0; i < count; i++) { time += 1000 / 60; nextFrame(time); } };
  const key = (type, k) => handlers[type]({ key: k, preventDefault() {} });
  key('keydown', 'w'); frames(125); key('keyup', 'w');
  key('keydown', 'd'); frames(60); key('keyup', 'd');
  assert.match(elements['action-dock'].innerHTML, /data-interact="patrol"\s*>/);
  click({ interact: 'patrol' });
  assert.match(elements.news.innerHTML, /Resolved an incident/);
  assert.match(elements['player-info'].innerHTML, /115/);
  click({ action: 'save' });
  assert.match(elements.notice.textContent, /saved/);
  elements['city-select'].events.change({ target: { value: 'tokyo' } });
  click({ action: 'travel' });
  assert.match(elements['player-info'].innerHTML, /Tokyo/);
  click({ action: 'load' });
  assert.match(elements['player-info'].innerHTML, /London/);
  assert.match(elements.notice.textContent, /restored/);
  storage.set([...storage.keys()][0], '{bad');
  click({ action: 'load' });
  assert.match(elements.notice.textContent, /Load failed/);
  assert.match(elements['player-info'].innerHTML, /London/);
});
