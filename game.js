import {
  TILE_SIZE,
  CAMPUS_MAP,
  MAP_WIDTH,
  MAP_HEIGHT,
  createGameState,
  movePlayer,
  updateMonsters,
  checkPlayerMonsterCollision,
  checkWin,
} from './game-core.mjs';

const canvas = document.querySelector('#gameCanvas');
const ctx = canvas.getContext('2d');
const messageEl = document.querySelector('#message');
const dangerCountEl = document.querySelector('#dangerCount');
const resetButton = document.querySelector('#resetButton');

const assetSources = {
  map: 'assets/generated/hsmu-large-campus-map.png',
  player: 'assets/generated/student-walk-sheet.png',
  monsters: 'assets/generated/campus-monster-pack.png',
};

const assets = {
  map: null,
  player: null,
  monsters: null,
};

const fallbackColors = {
  '#': '#1a2421',
  g: '#3f8b4e',
  P: '#d6c48a',
  R: '#6c7477',
  K: '#50575d',
  A: '#375eaa',
  B: '#4b6f9f',
  S: '#9a9a9a',
  T: '#235b37',
  C: '#eeb1cf',
  H: '#2d6d39',
  F: '#3e9f54',
  V: '#f3f0de',
  L: '#37633b',
  E: '#c58b3f',
};

let state = createGameState();
let lastTime = performance.now();
let playerFrame = 0;

function resetGame() {
  state = createGameState();
  updateHud();
}

function updateHud() {
  messageEl.textContent = state.message;
  dangerCountEl.textContent = String(state.dangerCount);
}

function drawMap() {
  if (assets.map) {
    ctx.drawImage(assets.map, 0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
    drawLabel('\uC815\uBB38', 23 * TILE_SIZE, 26 * TILE_SIZE, '#f7f1dc');
    drawLabel('A\uAD00', 15 * TILE_SIZE, 10 * TILE_SIZE, '#ffffff');
    drawLabel('\uBCF8\uAD00', 31 * TILE_SIZE, 10 * TILE_SIZE, '#ffffff');
    drawLabel('\uC6B4\uB3D9\uC7A5', 15 * TILE_SIZE, 17 * TILE_SIZE, '#ffffff');
    drawLabel('\uCDA9\uC804\uC18C', 4 * TILE_SIZE, 20 * TILE_SIZE, '#ffffff');
    return;
  }

  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    for (let x = 0; x < MAP_WIDTH; x += 1) {
      const tile = CAMPUS_MAP[y][x];
      ctx.fillStyle = fallbackColors[tile] ?? fallbackColors.g;
      ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
  }
}

function drawLabel(text, x, y, color) {
  ctx.fillStyle = '#111820';
  ctx.fillRect(x - 3, y - 14, text.length * 16 + 8, 18);
  ctx.fillStyle = color;
  ctx.font = '14px "Courier New", monospace';
  ctx.fillText(text, x, y);
}

function drawPlayer() {
  if (!assets.player) {
    ctx.fillStyle = '#1a5fb4';
    ctx.fillRect(state.player.x + 8, state.player.y + 8, 16, 20);
    return;
  }

  const rowByFacing = { down: 0, left: 1, right: 2, up: 3 };
  const row = rowByFacing[state.player.facing] ?? 0;
  const source = spriteFrame(assets.player, 4, 4, row, playerFrame % 4, 0.16);

  ctx.drawImage(
    assets.player,
    source.x,
    source.y,
    source.w,
    source.h,
    state.player.x - 4,
    state.player.y - 14,
    TILE_SIZE + 8,
    TILE_SIZE + 12,
  );
}

function drawMonster(monster, index) {
  if (!assets.monsters) {
    ctx.fillStyle = '#c2413d';
    ctx.fillRect(monster.x + 6, monster.y + 8, 20, 20);
    return;
  }

  const row = Math.floor((index % 9) / 3);
  const col = index % 3;
  const source = spriteFrame(assets.monsters, 3, 3, row, col, 0.12);
  const bob = Math.sin((performance.now() / 260) + index) * 2;

  ctx.drawImage(
    assets.monsters,
    source.x,
    source.y,
    source.w,
    source.h,
    monster.x - 7,
    monster.y - 12 + bob,
    TILE_SIZE + 14,
    TILE_SIZE + 12,
  );
}

function spriteFrame(image, cols, rows, row, col, insetRatio) {
  const cellW = image.width / cols;
  const cellH = image.height / rows;
  const insetX = cellW * insetRatio;
  const insetY = cellH * insetRatio;

  return {
    x: col * cellW + insetX,
    y: row * cellH + insetY,
    w: cellW - insetX * 2,
    h: cellH - insetY * 2,
  };
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const camera = getCamera();

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawMap();
  state.monsters.forEach(drawMonster);
  drawPlayer();
  ctx.restore();

  if (state.won) {
    ctx.fillStyle = 'rgba(16, 22, 28, 0.86)';
    ctx.fillRect(64, 176, 512, 112);
    ctx.strokeStyle = '#f0e3b2';
    ctx.strokeRect(64, 176, 512, 112);
    ctx.fillStyle = '#f7f1dc';
    ctx.font = '28px "Courier New", monospace';
    ctx.fillText('\uD0D0\uD5D8 \uC131\uACF5!', 238, 226);
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('\uB2E4\uC2DC \uC2DC\uC791 \uBC84\uD2BC\uC73C\uB85C \uC7AC\uB3C4\uC804\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.', 166, 258);
  }
}

function getCamera() {
  const worldWidth = MAP_WIDTH * TILE_SIZE;
  const worldHeight = MAP_HEIGHT * TILE_SIZE;
  const targetX = state.player.x - canvas.width / 2 + TILE_SIZE / 2;
  const targetY = state.player.y - canvas.height / 2 + TILE_SIZE / 2;

  return {
    x: clamp(targetX, 0, Math.max(0, worldWidth - canvas.width)),
    y: clamp(targetY, 0, Math.max(0, worldHeight - canvas.height)),
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function tick(now) {
  const elapsedMs = now - lastTime;
  lastTime = now;

  updateMonsters(state, elapsedMs * 0.34);
  checkPlayerMonsterCollision(state);
  checkWin(state);
  updateHud();
  render();
  requestAnimationFrame(tick);
}

function keyToDelta(key) {
  if (key === 'ArrowUp' || key === 'w' || key === 'W') return { x: 0, y: -TILE_SIZE };
  if (key === 'ArrowDown' || key === 's' || key === 'S') return { x: 0, y: TILE_SIZE };
  if (key === 'ArrowLeft' || key === 'a' || key === 'A') return { x: -TILE_SIZE, y: 0 };
  if (key === 'ArrowRight' || key === 'd' || key === 'D') return { x: TILE_SIZE, y: 0 };
  return null;
}

window.addEventListener('keydown', (event) => {
  const delta = keyToDelta(event.key);
  if (!delta) {
    return;
  }

  event.preventDefault();
  movePlayer(state, delta);
  playerFrame = (playerFrame + 1) % 4;
  checkPlayerMonsterCollision(state);
  checkWin(state);
  updateHud();
  render();
});

resetButton.addEventListener('click', resetGame);

loadGameAssets()
  .catch((error) => {
    console.error('Asset loading failed:', error);
    state.message = '\uC790\uC0B0 \uB85C\uB4DC\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68\uD558\uAC70\uB098 \uC11C\uBC84\uB97C \uB2E4\uC2DC \uC2DC\uC791\uD574\uC8FC\uC138\uC694.';
  })
  .finally(() => {
    updateHud();
    requestAnimationFrame(tick);
  });

async function loadGameAssets() {
  const [map, player, monsters] = await Promise.all([
    loadImage(assetSources.map),
    loadImage(assetSources.player),
    loadImage(assetSources.monsters),
  ]);

  assets.map = map;
  assets.player = makeMagentaTransparent(player);
  assets.monsters = makeMagentaTransparent(monsters);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function makeMagentaTransparent(image) {
  const offscreen = document.createElement('canvas');
  offscreen.width = image.width;
  offscreen.height = image.height;
  const offscreenContext = offscreen.getContext('2d');
  offscreenContext.drawImage(image, 0, 0);
  const imageData = offscreenContext.getImageData(0, 0, offscreen.width, offscreen.height);

  for (let i = 0; i < imageData.data.length; i += 4) {
    const red = imageData.data[i];
    const green = imageData.data[i + 1];
    const blue = imageData.data[i + 2];

    if (red > 190 && green < 90 && blue > 190) {
      imageData.data[i + 3] = 0;
    }
  }

  offscreenContext.putImageData(imageData, 0, 0);
  return offscreen;
}
