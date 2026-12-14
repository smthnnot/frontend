const RATING_KEY = 'volleyball.rating';
const LAST_GAME_KEY = 'volleyball.lastGame';
const SOLO_KEY = 'volleyball.solo';
const SOLO_PROGRESS_KEY = 'volleyball.soloProgress';
const SOLO_NAME_KEY = 'volleyball.soloName';

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
}

function loadRating() {
  const data = readJSON(RATING_KEY, []);
  return Array.isArray(data) ? data : [];
}

function saveRating(rows) {
  writeJSON(RATING_KEY, rows);
}

function loadLastGame() {
  return readJSON(LAST_GAME_KEY, null);
}

function saveLastGame(data) {
  writeJSON(LAST_GAME_KEY, data);
}

function loadSolo() {
  const data = readJSON(SOLO_KEY, []);
  return Array.isArray(data) ? data : [];
}

function saveSolo(rows) {
  writeJSON(SOLO_KEY, rows);
}

function loadSoloProgress() {
  const data = readJSON(SOLO_PROGRESS_KEY, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

function loadSoloLevel(name) {
  const progress = loadSoloProgress();
  const level = Number(progress[String(name).toLowerCase()]);
  return Number.isInteger(level) && level >= 1 && level <= 3 ? level : 1;
}

function saveSoloLevel(name, level) {
  const progress = loadSoloProgress();
  progress[String(name).toLowerCase()] = Math.max(1, Math.min(3, level));
  writeJSON(SOLO_PROGRESS_KEY, progress);
}

function loadSoloName() {
  const name = readJSON(SOLO_NAME_KEY, '');
  return typeof name === 'string' ? name : '';
}

function saveSoloName(name) {
  writeJSON(SOLO_NAME_KEY, name);
}
