export const TILE_SIZE = 32;
export const MAP_WIDTH = 48;
export const MAP_HEIGHT = 32;

export const CAMPUS_MAP = buildCampusMap();

const SOLID_TILES = new Set(['#', 'A', 'B', 'G', 'C', 'T', 'H', 'V', 'D', 'L']);
const DIRECTIONS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function createGameState() {
  const spawn = { x: 24 * TILE_SIZE, y: 28 * TILE_SIZE };
  const goal = { x: 32 * TILE_SIZE, y: 10 * TILE_SIZE };

  return {
    spawn,
    goal,
    player: { x: spawn.x, y: spawn.y, facing: 'up' },
    monsters: [
      { x: 9 * TILE_SIZE, y: 15 * TILE_SIZE, dir: { x: 0, y: 1 }, stepTimer: 0 },
      { x: 18 * TILE_SIZE, y: 13 * TILE_SIZE, dir: { x: 1, y: 0 }, stepTimer: 80 },
      { x: 26 * TILE_SIZE, y: 16 * TILE_SIZE, dir: { x: 0, y: 1 }, stepTimer: 140 },
      { x: 36 * TILE_SIZE, y: 18 * TILE_SIZE, dir: { x: -1, y: 0 }, stepTimer: 40 },
      { x: 29 * TILE_SIZE, y: 24 * TILE_SIZE, dir: { x: 1, y: 0 }, stepTimer: 120 },
      { x: 15 * TILE_SIZE, y: 23 * TILE_SIZE, dir: { x: -1, y: 0 }, stepTimer: 60 },
      { x: 40 * TILE_SIZE, y: 13 * TILE_SIZE, dir: { x: 0, y: 1 }, stepTimer: 180 },
    ],
    dangerCount: 0,
    won: false,
    message: '\uC815\uBB38\uC5D0\uC11C \uCD9C\uBC1C\uD574 \uBCF8\uAD00 \uACC4\uB2E8 \uC785\uAD6C\uAE4C\uC9C0 \uB3C4\uCC29\uD558\uC138\uC694.',
  };
}

export function tileAtPixel(x, y) {
  const tileX = Math.round(x / TILE_SIZE);
  const tileY = Math.round(y / TILE_SIZE);

  if (tileY < 0 || tileY >= MAP_HEIGHT || tileX < 0 || tileX >= MAP_WIDTH) {
    return '#';
  }

  return CAMPUS_MAP[tileY][tileX];
}

export function isBlockedPixel(x, y) {
  return SOLID_TILES.has(tileAtPixel(x, y));
}

export function movePlayer(state, delta) {
  if (state.won) {
    return;
  }

  const nextX = state.player.x + delta.x;
  const nextY = state.player.y + delta.y;

  if (!isBlockedPixel(nextX, nextY)) {
    state.player.x = nextX;
    state.player.y = nextY;
  }

  if (delta.x > 0) state.player.facing = 'right';
  if (delta.x < 0) state.player.facing = 'left';
  if (delta.y > 0) state.player.facing = 'down';
  if (delta.y < 0) state.player.facing = 'up';
}

export function updateMonsters(state, elapsedMs) {
  for (const monster of state.monsters) {
    monster.stepTimer += elapsedMs;

    if (monster.stepTimer < 220) {
      continue;
    }

    monster.stepTimer = 0;
    const nextX = monster.x + monster.dir.x * TILE_SIZE;
    const nextY = monster.y + monster.dir.y * TILE_SIZE;

    if (isBlockedPixel(nextX, nextY)) {
      monster.dir = reverseDirection(monster.dir);
      continue;
    }

    monster.x = nextX;
    monster.y = nextY;

    if (Math.random() < 0.18) {
      monster.dir = chooseOpenDirection(monster.x, monster.y, monster.dir);
    }
  }
}

export function checkPlayerMonsterCollision(state) {
  const touching = state.monsters.some((monster) => (
    Math.abs(monster.x - state.player.x) < TILE_SIZE * 0.65
    && Math.abs(monster.y - state.player.y) < TILE_SIZE * 0.65
  ));

  if (!touching || state.won) {
    return false;
  }

  state.player.x = state.spawn.x;
  state.player.y = state.spawn.y;
  state.dangerCount += 1;
  state.message = '\uBAAC\uC2A4\uD130\uB97C \uB9CC\uB0AC\uC2B5\uB2C8\uB2E4. \uC815\uBB38\uC5D0\uC11C \uB2E4\uC2DC \uC2DC\uC791!';
  return true;
}

export function checkWin(state) {
  if (tileAtPixel(state.player.x, state.player.y) === 'E') {
    state.won = true;
    state.message = '\uBCF8\uAD00 \uACC4\uB2E8 \uC785\uAD6C \uB3C4\uCC29! \uCEA0\uD37C\uC2A4 \uD0D0\uD5D8 \uC131\uACF5!';
    return true;
  }

  return false;
}

function buildCampusMap() {
  const map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill('#'));

  fillRect(map, 1, 1, MAP_WIDTH - 2, MAP_HEIGHT - 2, 'g');
  fillRect(map, 1, 1, MAP_WIDTH - 2, 3, 'L');
  fillRect(map, 1, 28, MAP_WIDTH - 2, 3, 'R');
  fillRect(map, 2, 11, 9, 11, 'K');

  fillRect(map, 23, 24, 3, 5, 'P');
  fillRect(map, 23, 11, 3, 14, 'P');
  fillRect(map, 11, 11, 24, 2, 'P');
  fillRect(map, 28, 19, 12, 2, 'P');
  fillRect(map, 29, 10, 7, 3, 'S');
  setTile(map, 32, 10, 'E');

  fillRect(map, 13, 5, 8, 5, 'A');
  fillRect(map, 27, 3, 15, 7, 'B');
  fillRect(map, 37, 16, 5, 4, 'V');
  fillRect(map, 13, 16, 9, 6, 'F');

  fillRect(map, 3, 9, 9, 1, 'H');
  fillRect(map, 12, 14, 10, 1, 'H');
  fillRect(map, 26, 14, 10, 1, 'H');
  fillRect(map, 29, 22, 8, 1, 'H');

  [
    [7, 7], [12, 8], [17, 13], [25, 8], [36, 12],
    [8, 23], [16, 24], [28, 18], [33, 23], [41, 22],
    [5, 27], [19, 27], [35, 27], [43, 26],
  ].forEach(([x, y]) => setTile(map, x, y, 'C'));

  [
    [2, 4], [45, 4], [2, 24], [45, 24],
  ].forEach(([x, y]) => setTile(map, x, y, 'T'));

  return map.map((row) => row.join(''));
}

function fillRect(map, x, y, width, height, tile) {
  for (let row = y; row < y + height; row += 1) {
    for (let col = x; col < x + width; col += 1) {
      setTile(map, col, row, tile);
    }
  }
}

function setTile(map, x, y, tile) {
  if (y <= 0 || y >= MAP_HEIGHT - 1 || x <= 0 || x >= MAP_WIDTH - 1) {
    return;
  }

  map[y][x] = tile;
}

function chooseOpenDirection(x, y, fallback) {
  const openDirections = DIRECTIONS.filter((direction) => (
    !isBlockedPixel(x + direction.x * TILE_SIZE, y + direction.y * TILE_SIZE)
  ));

  if (openDirections.length === 0) {
    return fallback;
  }

  return openDirections[Math.floor(Math.random() * openDirections.length)];
}

function reverseDirection(direction) {
  return {
    x: direction.x === 0 ? 0 : -direction.x,
    y: direction.y === 0 ? 0 : -direction.y,
  };
}
