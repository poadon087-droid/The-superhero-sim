import { validateWorld } from './simulation.js';

export const SAVE_KEY = 'living-earth-save-v1';

export function serialize(world) {
  if (!validateWorld(world)) throw new Error('Cannot save an invalid world.');
  return JSON.stringify({ version: 1, world });
}

export function deserialize(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Save data is not valid JSON.'); }
  if (!data || data.version !== 1 || !validateWorld(data.world)) throw new Error('Save data is invalid or from an unsupported version.');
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
