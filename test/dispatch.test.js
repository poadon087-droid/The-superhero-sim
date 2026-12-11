import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY_DEFS } from '../src/data.js';
import { fieldCall, SHIFT_DAYS } from '../src/dispatch.js';
import { createWorld, runFieldCall, SITES, stepDay, travel, specialize, interact } from '../src/simulation.js';
import { serialize, deserialize } from '../src/persistence.js';

const standAt = (w, { x, y }) => Object.assign(w.player, { x, y });

test('every district rotates through all three calls, pays once and spends real stock', () => {
  for (const def of CITY_DEFS) {
    let w = createWorld({ city: def.id });
    const seen = new Set();
    for (let shift = 0; shift < 3; shift++) {
      const call = fieldCall(w), p = w.player, country = w.countries[def.country];
      seen.add(call.title);
      standAt(w, call.stop);
      assert.match(runFieldCall(w), /safehouse/);
      standAt(w, SITES.rest);
      const reserve = country[call.resource];
      assert.match(runFieldCall(w), /Supplies ready/);
      assert.equal(country[call.resource], reserve - call.units);
      assert.match(runFieldCall(w), /closer/);
      w = deserialize(serialize(w)); // continue a run mid-route
      assert.equal(fieldCall(w).status, 'active');
      standAt(w, call.stop);
      const threat = w.cities[def.id].threat, credits = p.cash;
      assert.match(runFieldCall(w), /complete/);
      assert.equal(w.player.cash, credits + call.reward);
      assert.equal(w.cities[def.id].threat, Math.round((threat - call.calm)*100)/100);
      const paid = serialize(w);
      runFieldCall(w);
      assert.equal(serialize(w), paid);
      for (let i = 0; i < SHIFT_DAYS; i++) stepDay(w);
      assert.equal(fieldCall(w).status, 'open');
    }
    assert.equal(seen.size, 3);
  }
});

test('underfunded calls stay open; leaving an active call behind cannot avoid expiry', () => {
  const w = createWorld();
  const {resource, units} = fieldCall(w);
  w.countries.gbr[resource] = units - 1;
  const before = serialize(w);
  assert.match(runFieldCall(w), /reserve/);
  assert.equal(serialize(w), before);
  w.countries.gbr[resource]++;
  runFieldCall(w);
  travel(w, 'sao');
  for (let i = 0; i < SHIFT_DAYS-1; i++) stepDay(w);
  assert.equal(w.cities.london.call, 'active');
  const ignored = deserialize(serialize(w));
  ignored.cities.london.call = 'open';
  stepDay(ignored); stepDay(w);
  assert.equal(w.cities.london.call, 'open');
  assert.ok(w.cities.london.threat > ignored.cities.london.threat);
  assert.equal(w.events.filter(e => e.text.includes('Missed the delivery window')).length, 1);
  assert.equal(w.player.xp, 0);
});

test('fieldwork opens a permanent level-two training choice; patrol cannot be farmed on pause', () => {
  for (const id of ['logistics','endurance']) {
    const w = createWorld();
    assert.match(specialize(w, id), /unavailable/);
    w.speed = 0;
    runFieldCall(w); standAt(w, fieldCall(w).stop); runFieldCall(w);
    standAt(w, SITES.patrol); interact(w, 'patrol');
    const resolved = serialize(w);
    assert.match(interact(w, 'patrol'), /tomorrow/);
    assert.equal(serialize(w), resolved);
    standAt(w, SITES.relief); interact(w, 'relief');
    assert.equal(w.player.level, 2);
    assert.match(specialize(w, id), /trained/);
    assert.match(specialize(w, id === 'endurance' ? 'logistics' : 'endurance'), /unavailable/);
    const next = deserialize(serialize(w)); stepDay(next);
    const stamina = next.player.stamina, cash = next.player.cash;
    standAt(next, SITES.patrol); interact(next, 'patrol');
    assert.equal(next.player.stamina, stamina - (id === 'endurance' ? 15 : 25));
    standAt(next, SITES.relief); interact(next, 'relief');
    assert.equal(next.player.cash, cash + 15 - (id === 'logistics' ? 20 : 30));
  }
});

test('v1 slot upgrades without losing progress; v2 requires valid dispatch and training state', () => {
  const w = createWorld({seed: 72}); stepDay(w);
  const old = structuredClone(w);
  for (const city of Object.values(old.cities)) { delete city.call; delete city.responded; }
  delete old.player.specialty;
  const restored = deserialize(JSON.stringify({version: 1, world: old}));
  assert.deepEqual(restored, w);
  for (const corrupt of [w => delete w.cities.london.call, w => w.cities.london.responded = 'maybe', w => w.player.specialty = 'endurance']) {
    const envelope = JSON.parse(serialize(w)); corrupt(envelope.world);
    assert.throws(() => deserialize(JSON.stringify(envelope)), /invalid/);
  }
});
