
const playerParam = new URLSearchParams(location.search).get('player') || '';
const rating = loadRating().sort((a, b) =>
  b.rating - a.rating || b.wins - a.wins || a.name.localeCompare(b.name, 'ru')
);
const lastGame = loadLastGame();
const tableBox = document.getElementById('ratingTable');
const soloTableBox = document.getElementById('soloRatingTable');

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function currentName() {
  if (playerParam) return playerParam;
  return lastGame && lastGame.winner ? lastGame.winner : '';
}

function showTable() {
  if (!rating.length) {
    tableBox.append(element('p', 'empty', 'Рейтинг появится после первого матча.'));
    return;
  }

  const wrap = element('div', 'rating-table-wrap');
  const table = element('table', 'rating-table');
  const thead = element('thead');
  const headRow = element('tr');

  ['#', 'Игрок', 'Игры', 'Победы', 'Очки', 'Рейтинг'].forEach((title, index) => {
    headRow.append(element('th', index > 1 ? 'num' : '', title));
  });
  thead.append(headRow);

  const tbody = element('tbody');
  const activeName = currentName().toLowerCase();

  rating.forEach((row, index) => {
    const tr = element('tr');
    if (row.name.toLowerCase() === activeName) tr.classList.add('is-current');
    tr.append(
      element('td', 'rank', index + 1),
      element('td', 'name', row.name),
      element('td', 'num', row.games),
      element('td', 'num', row.wins),
      element('td', 'num', row.points),
      element('td', 'num rating', row.rating)
    );
    tbody.append(tr);
  });

  table.append(thead, tbody);
  wrap.append(table);
  tableBox.append(wrap);
}

function soloRating(best, level) {
  if (!(best > 0) || !(level > 0)) return 0;
  return Math.ceil(best * level / 10);
}

function showSoloTable() {
  const rows = new Map();

  loadSolo().forEach((game) => {
    const key = game.name.toLowerCase();
    const score = Number(game.score) || 0;
    const level = Number(game.level) || 0;
    let row = rows.get(key);

    if (!row) {
      row = { name: game.name, games: 0, best: -Infinity, bestLevel: 0, passed: 0 };
      rows.set(key, row);
    }

    row.name = game.name;
    row.games += 1;

    if (score > row.best) {
      row.best = score;
      row.bestLevel = level;
    } else if (score === row.best) {
      row.bestLevel = Math.max(row.bestLevel, level);
    }

    if (game.reason === 'win') {
      row.passed = Math.max(row.passed, level);
    }
  });

  const ratingSolo = Array.from(rows.values())
    .map((row) => ({ ...row, rating: soloRating(row.best, row.bestLevel) }))
    .sort((a, b) =>
      b.rating - a.rating || b.best - a.best ||
      b.passed - a.passed || a.name.localeCompare(b.name, 'ru')
    );

  if (!ratingSolo.length) {
    soloTableBox.append(element('p', 'empty', 'Рейтинг соло появится после первой игры.'));
    return;
  }

  const wrap = element('div', 'rating-table-wrap');
  const table = element('table', 'rating-table');
  const thead = element('thead');
  const headRow = element('tr');
  const tbody = element('tbody');

  ['#', 'Игрок', 'Игры', 'Лучшие очки', 'Уровень лучших очков', 'Лучший уровень', 'Рейтинг'].forEach((title, index) => {
    headRow.append(element('th', index > 1 ? 'num' : '', title));
  });
  thead.append(headRow);

  ratingSolo.forEach((row, index) => {
    const tr = element('tr');
    const best = Number.isFinite(row.best) ? row.best : 0;
    tr.append(
      element('td', 'rank', index + 1),
      element('td', 'name', row.name),
      element('td', 'num', row.games),
      element('td', 'num rating', best),
      element('td', 'num', row.bestLevel || '-'),
      element('td', 'num', row.passed || '-'),
      element('td', 'num rating', row.rating)
    );
    tbody.append(tr);
  });

  table.append(thead, tbody);
  wrap.append(table);
  soloTableBox.append(wrap);
}

showTable();
showSoloTable();
