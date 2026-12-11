// Each district gets one four-day call. Deriving the board from the clock means
// the save only needs the status of each city's current call, not a quest log.
import { CITY_BY_ID, CITY_DEFS } from './data.js';

export const SHIFT_DAYS = 4;
const ROUTES = [
  { title: 'Cold-chain run', resource: 'food', units: 4, stop: { label: 'Clinic', x: -.20, y: .20 }, reward: 24, calm: 6 },
  { title: 'Grid restart', resource: 'energy', units: 5, stop: { label: 'Substation', x: .20, y: -.20 }, reward: 30, calm: 8 },
  { title: 'Shelter kitchen', resource: 'food', units: 6, stop: { label: 'Shelter', x: .20, y: .20 }, reward: 28, calm: 7 }
];
export function fieldCall(world, id = world.player.city) {
  const shift = Math.floor((world.day - 1) / SHIFT_DAYS);
  const district = CITY_DEFS.indexOf(CITY_BY_ID[id]);
  return { ...ROUTES[(shift + district) % ROUTES.length], status: world.cities[id].call, lastDay: (shift + 1) * SHIFT_DAYS };
}
