// Fictional gameplay values, not real-world statistics or political assertions.
export const COUNTRY_DEFS = [
  { id: 'usa', name: 'United States', city: 'nyc', treasury: 150, food: 80, energy: 72, approval: 62, foodProduction: 10, foodUse: 8, energyProduction: 8, energyUse: 7, revenue: 8, upkeep: 5 },
  { id: 'gbr', name: 'United Kingdom', city: 'london', treasury: 110, food: 14, energy: 55, approval: 58, foodProduction: 5, foodUse: 7, energyProduction: 6, energyUse: 6, revenue: 7, upkeep: 5 },
  { id: 'bra', name: 'Brazil', city: 'sao', treasury: 105, food: 90, energy: 52, approval: 55, foodProduction: 11, foodUse: 7, energyProduction: 6, energyUse: 6, revenue: 6, upkeep: 5 },
  { id: 'jpn', name: 'Japan', city: 'tokyo', treasury: 125, food: 16, energy: 48, approval: 60, foodProduction: 4, foodUse: 7, energyProduction: 5, energyUse: 6, revenue: 8, upkeep: 6 },
  { id: 'ken', name: 'Kenya', city: 'nairobi', treasury: 75, food: 55, energy: 42, approval: 57, foodProduction: 7, foodUse: 6, energyProduction: 5, energyUse: 5, revenue: 5, upkeep: 4 }
];

export const CITY_DEFS = [
  { id: 'nyc', name: 'New York', country: 'usa', lon: -74.006, lat: 40.713, threat: 43 },
  { id: 'london', name: 'London', country: 'gbr', lon: -0.128, lat: 51.507, threat: 38 },
  { id: 'sao', name: 'São Paulo', country: 'bra', lon: -46.633, lat: -23.55, threat: 49 },
  { id: 'tokyo', name: 'Tokyo', country: 'jpn', lon: 139.692, lat: 35.69, threat: 34 },
  { id: 'nairobi', name: 'Nairobi', country: 'ken', lon: 36.822, lat: -1.292, threat: 45 }
];

export const ARCHETYPES = {
  human: { label: 'Operative', description: 'Resourceful human · lower travel costs', power: 12, maxHealth: 100, travelCost: 15 },
  titan: { label: 'Titan', description: 'Super strength · powerful patrols', power: 20, maxHealth: 120, travelCost: 25 },
  flash: { label: 'Velocity', description: 'Super speed · cheaper travel', power: 15, maxHealth: 90, travelCost: 10 }
};

// One permanent field specialization unlocks at level 2.
export const SPECIALTIES = {
  endurance: { label: 'Endurance', effect: 'Patrols cost 15 stamina instead of 25.' },
  logistics: { label: 'Logistics', effect: 'Relief costs 20 credits instead of 30.' }
};

export const CITY_BY_ID = Object.fromEntries(CITY_DEFS.map(city => [city.id, city]));
