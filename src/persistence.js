import { CITY_DEFS } from './data.js';
import { validateWorld } from './simulation.js';

export const SAVE_KEY = 'living-earth-save-v1';

export function serialize(world) {
  if (!validateWorld(world)) throw new Error('Cannot save an invalid world.');
  return JSON.stringify({ version: 2, world });
}

export function deserialize(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Save data is not valid JSON.'); }
  if (data?.version === 1) {
    if (data.world?.player && typeof data.world.player === 'object') data.world.player.specialty = null;
    for (const { id } of CITY_DEFS) {
      const city = data.world?.cities?.[id];
      if (city && typeof city === 'object') Object.assign(city, { call: 'open', responded: false });
    }
  }
  if (!data || ![1, 2].includes(data.version) || !validateWorld(data.world)) throw new Error('Save data is invalid or from an unsupported version.');
  return data.world;
}

export function saveGame(storage, world) {
  storage.setItem(SAVE_KEY, serialize(world));
}

export function loadGame(storage) {
  const text = storage.getItem(SAVE_KEY);
  if (text === null) throw new Error('No saved world found.');
  return deserialize(text);
}
