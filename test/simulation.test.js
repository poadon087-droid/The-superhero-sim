import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY_DEFS, COUNTRY_DEFS } from '../src/data.js';
import { advanceTime, atSite, createWorld, interact, movePlayer, SITES, stepDay, tradeFood, travel, validateWorld } from '../src/simulation.js';
import { deserialize, loadGame, saveGame, serialize } from '../src/persistence.js';

const country = id => COUNTRY_DEFS.find(c => c.id === id);
const go = (world, site) => { world.player.x = SITES[site].x; world.player.y = SITES[site].y; };

test('clock supports pause and speeds and preserves fractional progress in saves', () => {
  const w = createWorld();
  advanceTime(w, 2);
  assert.equal(w.day, 1);
  assert.equal(w.clockProgress, 2);
  w.speed = 0;
  advanceTime(w, 20);
  assert.equal(w.clockProgress, 2);
  const restored = deserialize(serialize(w));
  restored.speed = 0.5;
  advanceTime(restored, 6);
  assert.equal(restored.day, 2);
  assert.equal(restored.clockProgress, 0);
  restored.speed = 4;
  advanceTime(restored, 2.5);
  assert.equal(restored.day, 4);
  advanceTime(restored, -1);
  assert.equal(restored.day, 4);
});

test('a player can recover over time even without credits', () => {
  const w = createWorld();
  w.player.health = 0; w.player.stamina = 0; w.player.cash = 0;
  go(w, 'rest');
  assert.match(interact(w, 'rest'), /requires/);
  stepDay(w);
  assert.equal(w.player.health, 4);
  assert.equal(w.player.stamina, 8);
});

test('new incidents emerge even after a well-supported city is cleared', () => {
  const w = createWorld({ seed: 1 });
  w.cities.london.threat = 0;
  w.countries.gbr.approval = 100;
  for (let i = 0; i < 20; i++) stepDay(w);
  assert.ok(w.cities.london.threat >= 5);
  assert.ok(w.events.some(e => e.text.includes('New incident reports in London')));
});

test('independent world is deterministic and continues identically after a save', () => {
  const a = createWorld({ seed: 17 });
  const b = createWorld({ seed: 17 });
  for (let i = 0; i < 25; i++) { stepDay(a); stepDay(b); }
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.countries, createWorld({ seed: 17 }).countries);
  const restored = deserialize(serialize(a));
  for (let i = 0; i < 120; i++) { stepDay(a); stepDay(restored); }
  assert.deepEqual(restored, a);
  assert.ok(a.events.length <= 80);
  assert.ok(a.events.every(e => e.day <= a.day && e.source && e.affected.length && e.text));
});

test('trade conserves food and money, reserves seller needs and respects buyer funds', () => {
  const w = createWorld();
  const buyer = w.countries.gbr, seller = w.countries.bra;
  buyer.food = 2; buyer.treasury = 9; seller.food = 31; seller.treasury = 10;
  const food = buyer.food + seller.food, money = buyer.treasury + seller.treasury;
  assert.equal(tradeFood(w, country('gbr'), country('bra'), 20), 3);
  assert.equal(buyer.food + seller.food, food);
  assert.equal(buyer.treasury + seller.treasury, money);
  assert.equal(seller.food, country('bra').foodUse * 4);
  assert.equal(tradeFood(w, country('gbr'), country('bra'), 1), 0);
  seller.food = 40; buyer.treasury = 0.01;
  assert.equal(tradeFood(w, country('gbr'), country('bra'), 10), 0);
  assert.equal(buyer.treasury, 0.01);
  buyer.treasury = 1;
  assert.equal(tradeFood(w, country('gbr'), country('bra'), 10), 0.5);
  assert.equal(buyer.treasury, 0);
  assert.equal(tradeFood(w, country('gbr'), country('gbr'), 1), 0);
});

test('daily production, consumption, fiscal flows and policy costs reconcile globally', () => {
  const w = createWorld();
  const total = key => Object.values(w.countries).reduce((sum, c) => sum + c[key], 0);
  const initialFood = total('food'), initialMoney = total('treasury');
  stepDay(w);
  const foodFlow = COUNTRY_DEFS.reduce((sum, d) => sum + d.foodProduction - d.foodUse, 0);
  const fiscalFlow = COUNTRY_DEFS.reduce((sum, d) => sum + d.revenue - d.upkeep, 0);
  const costs = { 'Food investment': 20, 'Energy investment': 20, 'Public safety': 8, 'Public services': 6, Monitoring: 0 };
  const policyCost = Object.values(w.countries).reduce((sum, c) => sum + costs[c.policy], 0);
  assert.equal(total('food'), initialFood + foodFlow);
  assert.equal(total('treasury'), initialMoney + fiscalFlow - policyCost);
});

test('player relief changes a government trade decision the next day', () => {
  const baseline = createWorld({ seed: 23 });
  const helped = createWorld({ seed: 23 });
  go(helped, 'relief');
  interact(helped, 'relief');
  stepDay(baseline); stepDay(helped);
  assert.ok(baseline.events.some(e => e.source === 'Trade desk' && e.affected.includes('gbr')));
  assert.ok(!helped.events.some(e => e.source === 'Trade desk' && e.affected.includes('gbr')));
  assert.ok(helped.countries.gbr.approval > baseline.countries.gbr.approval);
  assert.ok(helped.countries.gbr.treasury > baseline.countries.gbr.treasury);
});

test('governments invest, respond to threats and do not spend unavailable money', () => {
  const w = createWorld();
  stepDay(w);
  assert.equal(w.countries.gbr.policy, 'Food investment');
  assert.equal(w.countries.gbr.farms, 1);
  assert.ok(w.events.some(e => e.source === 'United Kingdom government' && e.affected.includes('gbr')));
  assert.ok(w.events.some(e => e.source === 'Trade desk' && e.affected.includes('gbr')));
  w.cities.sao.threat = 80;
  const treasury = w.countries.bra.treasury;
  stepDay(w);
  assert.equal(w.countries.bra.policy, 'Public safety');
  assert.ok(w.cities.sao.threat < 80);
  assert.equal(w.countries.bra.treasury, treasury + 1 - 8);
  for (let i = 0; i < 15; i++) stepDay(w);
  assert.equal(w.countries.jpn.plants, 1);
  assert.ok(w.events.some(e => e.text.includes('energy production')));
});

test('shortages reduce approval and stocks never go negative', () => {
  const w = createWorld({ seed: 9 });
  for (const c of Object.values(w.countries)) { c.food = 0; c.treasury = 0; }
  const approval = w.countries.jpn.approval;
  w.countries.jpn.energy = 0;
  stepDay(w);
  assert.ok(w.countries.jpn.approval < approval);
  assert.equal(w.countries.jpn.food, 0);
  assert.equal(w.countries.jpn.energy, 0);
  assert.ok(w.events.some(e => e.text.includes('shortage') && e.affected.includes('jpn')));
  for (let i = 0; i < 1000; i++) {
    stepDay(w);
    assert.ok(validateWorld(w), `invalid on day ${w.day}`);
  }
});

test('personal actions require proximity and resources and affect the simulation', () => {
  const w = createWorld({ archetype: 'titan' });
  const original = structuredClone(w);
  assert.match(interact(w, 'patrol'), /closer/);
  assert.deepEqual(w, original);
  go(w, 'patrol');
  assert.ok(atSite(w.player, SITES.patrol));
  const before = w.cities.london.threat;
  assert.match(interact(w, 'patrol'), /resolved/i);
  assert.equal(w.cities.london.threat, before - 20);
  assert.equal(w.player.stamina, 75);
  assert.ok(w.player.health < 120);
  assert.equal(w.player.cash, 115);
  assert.equal(w.countries.gbr.approval, 59);
  assert.ok(w.events[0].affected.includes('london'));
  w.player.stamina = 0;
  assert.match(interact(w, 'patrol'), /stamina/);
  go(w, 'relief');
  const food = w.countries.gbr.food;
  assert.match(interact(w, 'relief'), /delivered/);
  assert.equal(w.countries.gbr.food, food + 8);
  assert.equal(w.player.cash, 85);
  go(w, 'rest');
  assert.match(interact(w, 'rest'), /Recovered/);
  assert.equal(w.player.health, 120);
  assert.equal(w.player.stamina, 50);
  assert.equal(w.player.cash, 75);
  assert.ok(validateWorld(w));
});

test('travel charges the chosen archetype, changes location and resets local position', () => {
  const w = createWorld({ archetype: 'flash' });
  movePlayer(w, 2, 2);
  assert.equal(w.player.x, 0.28);
  assert.equal(w.player.y, 0.28);
  assert.match(travel(w, 'tokyo'), /Arrived/);
  assert.equal(w.player.cash, 90);
  assert.equal(w.player.city, 'tokyo');
  assert.deepEqual([w.player.x, w.player.y], [0, -0.13]);
  assert.match(travel(w, 'tokyo'), /already/);
  w.player.cash = 0;
  assert.match(travel(w, 'nairobi'), /requires/);
  assert.equal(w.player.city, 'tokyo');
  assert.match(travel(w, '__proto__'), /Unknown/);
  assert.throws(() => createWorld({ archetype: '__proto__' }));
  assert.equal(CITY_DEFS.length, 5);
});

test('save storage round trips and rejects malformed or unsupported state', () => {
  const storage = { data: new Map(), setItem(k,v) { this.data.set(k,v); }, getItem(k) { return this.data.get(k) ?? null; } };
  assert.throws(() => loadGame(storage), /No saved/);
  const w = createWorld({ name: 'Test', seed: 42 });
  stepDay(w); go(w, 'relief'); interact(w, 'relief'); w.speed = 0.5;
  saveGame(storage, w);
  assert.deepEqual(loadGame(storage), w);
  assert.throws(() => deserialize('{'), /JSON/);
  assert.throws(() => deserialize(JSON.stringify({ version: 999, world: w })), /unsupported/);
  for (const mutate of [
    x => { x.player.cash = -1; }, x => { x.player.city = '__proto__'; },
    x => { delete x.countries.gbr; }, x => { x.cities.tokyo.threat = 101; },
    x => { x.events = [{ day: 1000 }]; }, x => { x.speed = 123; },
    x => { x.countries.jpn.plants = null; },
  ]) {
    const bad = structuredClone(w); mutate(bad);
    assert.equal(validateWorld(bad), false);
    assert.throws(() => deserialize(JSON.stringify({ version: 1, world: bad })), /invalid/);
  }
});
