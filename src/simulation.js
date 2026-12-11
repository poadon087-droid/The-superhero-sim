import { ARCHETYPES, CITY_BY_ID, CITY_DEFS, COUNTRY_DEFS, SPECIALTIES } from './data.js';

import { fieldCall, SHIFT_DAYS } from './dispatch.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round = value => Math.round(value * 100) / 100;
const MAX_EVENTS = 80;
export const SITES = {
  patrol: { x: 0.10, y: 0.08, label: 'Incident' },
  relief: { x: -0.10, y: 0.08, label: 'Relief station' },
  rest: { x: 0, y: -0.13, label: 'Safehouse' }
};
export const INTERACTION_RADIUS = 0.055;

function event(world, source, affected, text) {
  world.events.unshift({ day: world.day, source, affected, text });
  world.events.length = Math.min(world.events.length, MAX_EVENTS);
}

function random(world) {
  // Numerical Recipes LCG; state is stored so save/load preserves the timeline.
  world.rng = (Math.imul(world.rng, 1664525) + 1013904223) >>> 0;
  return world.rng / 4294967296;
}

export function createWorld({ name = 'Avery', archetype = 'human', city = 'london', seed = 12345 } = {}) {
  if (!Object.hasOwn(ARCHETYPES, archetype) || !Object.hasOwn(CITY_BY_ID, city)) throw new Error('Unknown character or city.');
  name = String(name).trim().slice(0, 24) || 'Avery';
  const countries = Object.fromEntries(COUNTRY_DEFS.map(def => [def.id, {
    treasury: def.treasury, food: def.food, energy: def.energy, approval: def.approval, farms: 0, plants: 0, policy: 'Monitoring'
  }]));
  const cities = Object.fromEntries(CITY_DEFS.map(def => [def.id, { threat: def.threat, call: 'open', responded: false }]));
  const world = {
    day: 1, rng: (Number(seed) >>> 0), speed: 1, clockProgress: 0, countries, cities,
    player: { name, archetype, city, x: 0, y: -0.13, health: ARCHETYPES[archetype].maxHealth, stamina: 100, cash: 100, xp: 0, level: 1, specialty: null },
    events: []
  };
  event(world, 'World desk', ['world'], 'A new day begins. Governments and cities continue to act independently.');
  return world;
}

// Transfers are conservative: a unit of food costs two credits, paid to the seller.
export function tradeFood(world, buyerDef, sellerDef, requested) {
  if (buyerDef.id === sellerDef.id || !Number.isFinite(requested) || requested <= 0) return 0;
  const buyer = world.countries[buyerDef.id];
  const seller = world.countries[sellerDef.id];
  const available = Math.max(0, seller.food - sellerDef.foodUse * 4);
  // Round down, never spending a fraction of a credit the buyer does not own.
  const amount = Math.floor((Math.min(requested, available, buyer.treasury / 2) + 1e-9) * 100) / 100;
  if (amount <= 0) return 0;
  buyer.food = round(buyer.food + amount);
  seller.food = round(seller.food - amount);
  buyer.treasury = round(buyer.treasury - amount * 2);
  seller.treasury = round(seller.treasury + amount * 2);
  event(world, 'Trade desk', [buyerDef.id, sellerDef.id], `${buyerDef.name} bought ${amount} food from ${sellerDef.name} for ${amount * 2} credits.`);
  return amount;
}

export function stepDay(world) {
  world.day++;
  // Production and fiscal flow precede trade. A deficit cannot make stocks negative.
  for (const def of COUNTRY_DEFS) {
    const c = world.countries[def.id];
    c.food = round(c.food + def.foodProduction + c.farms);
    c.energy = round(c.energy + def.energyProduction + c.plants);
    c.treasury = round(Math.max(0, c.treasury + def.revenue - def.upkeep));
  }
  for (const def of COUNTRY_DEFS) {
    const buyer = world.countries[def.id];
    if (buyer.food < def.foodUse * 3) {
      for (const seller of COUNTRY_DEFS) {
        const needed = def.foodUse * 4 - buyer.food;
        if (needed <= 0) break;
        tradeFood(world, def, seller, needed);
      }
    }
  }
  for (const def of COUNTRY_DEFS) {
    const c = world.countries[def.id];
    const city = world.cities[def.city];
    const foodShort = c.food < def.foodUse;
    const energyShort = c.energy < def.energyUse;
    c.food = round(Math.max(0, c.food - def.foodUse));
    c.energy = round(Math.max(0, c.energy - def.energyUse));
    city.responded = false;
    if ((world.day - 1) % SHIFT_DAYS === 0) {
      if (city.call === 'active') {
        city.threat = Math.min(100, city.threat + 4);
        event(world, 'Field dispatch', [def.city], `Missed the delivery window in ${CITY_BY_ID[def.city].name}. Local threat increased by up to 4.`);
      }
      city.call = 'open';
    }
    const previousThreat = city.threat;
    c.approval = round(clamp(c.approval + (foodShort ? -3 : 0.15) + (energyShort ? -2 : 0) - (city.threat > 60 ? 0.4 : 0), 0, 100));
    // New incidents keep emerging even in well-supported cities; pressure and shortages compound them.
    city.threat = round(clamp(city.threat + 1.3 + (50 - c.approval) * 0.02 + (foodShort ? 2.5 : 0) + (energyShort ? 1 : 0) + (random(world) - 0.4), 0, 100));

    // One policy per day, chosen from current needs and available resources.
    if (city.threat > 50 && c.treasury >= 8) {
      c.treasury = round(c.treasury - 8);
      city.threat = round(Math.max(0, city.threat - 4));
      c.policy = 'Public safety';
      if (world.day % 5 === 0) event(world, `${def.name} government`, [def.id, def.city], 'Funded public safety operations, reducing the local threat by 4.');
    } else if (def.foodProduction + c.farms < def.foodUse && c.treasury >= 35 && c.farms < 6) {
      c.treasury = round(c.treasury - 20);
      c.farms++;
      c.policy = 'Food investment';
      event(world, `${def.name} government`, [def.id], 'Invested 20 credits in food production (+1 per day).');
    } else if (def.energyProduction + c.plants < def.energyUse && c.treasury >= 35 && c.plants < 6) {
      c.treasury = round(c.treasury - 20);
      c.plants++;
      c.policy = 'Energy investment';
      event(world, `${def.name} government`, [def.id], 'Invested 20 credits in energy production (+1 per day).');
    } else if (c.approval < 45 && c.treasury >= 6) {
      c.treasury = round(c.treasury - 6);
      c.approval = round(clamp(c.approval + 1, 0, 100));
      c.policy = 'Public services';
    } else {
      c.policy = 'Monitoring';
    }
    if (foodShort || energyShort) event(world, `${def.name} government`, [def.id, def.city], `${foodShort ? 'Food' : 'Energy'} shortage reduced public approval and increased local pressure.`);
    if (previousThreat < 5 && city.threat >= 5) event(world, 'World desk', [def.id, def.city], `New incident reports in ${CITY_BY_ID[def.city].name} need attention.`);
    if (previousThreat < 60 && city.threat >= 60) event(world, 'World desk', [def.id, def.city], `Threat in ${CITY_BY_ID[def.city].name} has reached a critical level.`);
  }
  const p = world.player;
  p.stamina = Math.min(100, p.stamina + 8);
  p.health = Math.min(ARCHETYPES[p.archetype].maxHealth, p.health + 4);
  if (world.day % 10 === 0) event(world, 'World desk', ['world'], 'Ten-day briefing: governments have continued to produce, trade and respond to local pressures.');
}

// dt is active real seconds; a day takes five seconds at 1×. Fractional time is saved.
export function advanceTime(world, dt) {
  if (!Number.isFinite(dt) || dt < 0) return;
  world.clockProgress += dt * world.speed;
  while (world.clockProgress >= 5) {
    world.clockProgress -= 5;
    stepDay(world);
  }
}

export function atSite(player, site) {
  return Math.hypot(player.x - site.x, player.y - site.y) <= INTERACTION_RADIUS;
}

export function movePlayer(world, dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
  world.player.x = clamp(world.player.x + dx, -0.28, 0.28);
  world.player.y = clamp(world.player.y + dy, -0.28, 0.28);
}

export function travel(world, cityId) {
  if (!Object.hasOwn(CITY_BY_ID, cityId)) return 'Unknown destination.';
  const city = CITY_BY_ID[cityId];
  const p = world.player;
  if (p.city === cityId) return 'You are already in this city.';
  const cost = ARCHETYPES[p.archetype].travelCost;
  if (p.cash < cost) return `Travel requires ${cost} credits.`;
  p.cash -= cost;
  p.city = cityId;
  p.x = 0; p.y = -0.13;
  event(world, p.name, [cityId], `Arrived in ${city.name}; travel cost ${cost} credits.`);
  return `Arrived in ${city.name}.`;
}

function awardXP(player, amount) {
  player.xp += amount;
  if (player.xp >= player.level * 60) { player.xp -= player.level * 60; player.level++; }
}

export function specialize(world, id) {
  const p = world.player;
  if (!Object.hasOwn(SPECIALTIES, id) || p.level < 2 || p.specialty !== null) return 'Training unavailable.';
  p.specialty = id;
  return `${SPECIALTIES[id].label} trained. ${SPECIALTIES[id].effect}`;
}

export const patrolCost = p => p.specialty === 'endurance' ? 15 : 25;
export const reliefCost = p => p.specialty === 'logistics' ? 20 : 30;

export function runFieldCall(world) {
  const p = world.player, city = world.cities[p.city];
  const countryId = CITY_BY_ID[p.city].country, country = world.countries[countryId];
  const call = fieldCall(world);
  if (city.call === 'complete') return 'Call complete. Check back next shift.';
  if (city.call === 'open') {
    if (!atSite(p, SITES.rest)) return 'Collect supplies at the safehouse first.';
    if (country[call.resource] < call.units) return `Dispatch needs ${call.units} ${call.resource} in reserve.`;
    country[call.resource] = round(country[call.resource] - call.units);
    city.call = 'active';
    event(world, 'Field dispatch', [p.city, countryId], `${call.title}: released ${call.units} ${call.resource} from reserves.`);
    return `Supplies ready. Reach the ${call.stop.label} by the end of day ${call.lastDay}.`;
  }
  if (!atSite(p, call.stop)) return `Move closer to the ${call.stop.label}.`;
  city.call = 'complete';
  city.threat = round(Math.max(0, city.threat - call.calm));
  country.approval = round(Math.min(100, country.approval + 2));
  p.cash += call.reward;
  awardXP(p, 30);
  const result = `${call.title} complete. Local threat eased; earned ${call.reward} credits and 30 XP.`;
  event(world, 'Field dispatch', [p.city, countryId], result);
  return result;
}

export function interact(world, action) {
  if (!Object.hasOwn(SITES, action)) return 'Unknown action.';
  const site = SITES[action];
  const p = world.player;
  if (!atSite(p, site)) return `Move closer to the ${site.label.toLowerCase()} first.`;
  const city = world.cities[p.city];
  const cityDef = CITY_BY_ID[p.city];
  const country = world.countries[cityDef.country];
  if (action === 'patrol') {
    if (p.health <= 0) return 'You are injured. Return to the safehouse to recover.';
    if (p.stamina < patrolCost(p)) return `Patrolling requires ${patrolCost(p)} stamina. Rest or wait for a new day.`;
    if (city.responded) return 'Already responded here today. Check back tomorrow.';
    if (city.threat < 5) return 'The area is quiet. There is no incident to resolve.';
    const reduction = Math.min(city.threat, ARCHETYPES[p.archetype].power + (p.level - 1) * 2);
    const damage = Math.max(4, Math.round(city.threat / 8));
    city.threat = round(city.threat - reduction);
    p.health = Math.max(0, p.health - damage);
    p.stamina -= patrolCost(p);
    city.responded = true;
    p.cash += 15;
    awardXP(p, 20);
    country.approval = round(clamp(country.approval + 1, 0, 100));
    event(world, p.name, [p.city, cityDef.country], `Resolved an incident in ${cityDef.name}: threat −${reduction}, health −${damage}, approval +1.`);
    return p.health === 0 ? 'Incident resolved, but you were injured. Return to the safehouse.' : `Incident resolved. Threat −${reduction}; earned 15 credits and 20 XP.`;
  }
  if (action === 'relief') {
    if (p.cash < reliefCost(p)) return `Relief requires ${reliefCost(p)} credits.`;
    p.cash -= reliefCost(p);
    country.food = round(country.food + 8);
    country.approval = round(clamp(country.approval + 3, 0, 100));
    city.threat = round(Math.max(0, city.threat - 3));
    awardXP(p, 10);
    event(world, p.name, [p.city, cityDef.country], `Funded relief in ${cityDef.name}: food +8, approval +3, threat −3.`);
    return 'Relief delivered. Food +8, approval +3, threat −3; earned 10 XP.';
  }
  if (p.health === ARCHETYPES[p.archetype].maxHealth && p.stamina === 100) return 'You are already fully rested.';
  if (p.cash < 10) return 'Recovery requires 10 credits.';
  p.cash -= 10;
  p.health = Math.min(ARCHETYPES[p.archetype].maxHealth, p.health + 40);
  p.stamina = Math.min(100, p.stamina + 50);
  return 'Recovered 40 health and 50 stamina for 10 credits.';
}

export function validateWorld(w) {
  const num = (n, min, max) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max;
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(w) || !Number.isSafeInteger(w.day) || w.day < 1 || !Number.isInteger(w.rng) || !num(w.rng, 0, 4294967295) || ![0, 0.5, 1, 2, 4].includes(w.speed) || !num(w.clockProgress, 0, 4.999999999999999) || !obj(w.countries) || !obj(w.cities) || !obj(w.player) || !Array.isArray(w.events) || w.events.length > MAX_EVENTS) return false;
  const p = w.player;
  if (p.specialty !== null && (p.level < 2 || typeof p.specialty !== 'string' || !Object.hasOwn(SPECIALTIES, p.specialty))) return false;
  if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 24 || !Object.hasOwn(ARCHETYPES, p.archetype) || !Object.hasOwn(CITY_BY_ID, p.city) || !num(p.x, -0.28, 0.28) || !num(p.y, -0.28, 0.28) || !num(p.health, 0, ARCHETYPES[p.archetype].maxHealth) || !num(p.stamina, 0, 100) || !num(p.cash, 0, 1e12) || !num(p.xp, 0, 1e12) || !Number.isSafeInteger(p.level) || p.level < 1) return false;
  for (const def of COUNTRY_DEFS) {
    const c = w.countries[def.id];
    if (!obj(c) || !num(c.treasury, 0, 1e12) || !num(c.food, 0, 1e12) || !num(c.energy, 0, 1e12) || !num(c.approval, 0, 100) || !Number.isInteger(c.farms) || !num(c.farms, 0, 6) || !Number.isInteger(c.plants) || !num(c.plants, 0, 6) || !['Monitoring', 'Public safety', 'Food investment', 'Energy investment', 'Public services'].includes(c.policy)) return false;
  }
  for (const def of CITY_DEFS) if (!obj(w.cities[def.id]) || !num(w.cities[def.id].threat, 0, 100) || typeof w.cities[def.id].responded !== 'boolean' || !['open', 'active', 'complete'].includes(w.cities[def.id].call)) return false;
  return w.events.every(e => obj(e) && Number.isSafeInteger(e.day) && e.day >= 1 && e.day <= w.day && typeof e.source === 'string' && e.source.length <= 100 && Array.isArray(e.affected) && e.affected.length <= 5 && e.affected.every(id => typeof id === 'string' && id.length <= 100) && typeof e.text === 'string' && e.text.length <= 500);
}
