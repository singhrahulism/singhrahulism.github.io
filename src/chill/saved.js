const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { return; } };
const volume = (key) => ({ load() { const v = parseFloat(read(key)); return v >= 0 && v <= 1 ? v : 0.8; }, save(v) { write(key, v); } });
export const musicVolume = volume('rs-chill-volume'), sceneVolume = volume('rs-chill-scene');

const MINE = 'rs-chill-mine';
export function loadMine() {
  try { return JSON.parse(read(MINE) ?? '[]').filter((t) => /^[\w-]{11}$/.test(t?.id)).slice(0, 50).map(({ id, title }) => ({ id, title: typeof title === 'string' ? title : '', mine: true })); } catch { return []; }
}
export const saveMine = (tracks) => write(MINE, JSON.stringify(tracks.filter((t) => t.mine).map(({ id, title }) => ({ id, title }))));
