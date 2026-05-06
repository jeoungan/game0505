import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TILE_SIZE,
  createGameState,
  movePlayer,
  updateMonsters,
  checkPlayerMonsterCollision,
  checkWin,
} from '../game-core.mjs';

test('player can move onto path tiles', () => {
  const state = createGameState();
  state.player.x = state.spawn.x;
  state.player.y = state.spawn.y;

  movePlayer(state, { x: TILE_SIZE, y: 0 });

  assert.equal(state.player.x, state.spawn.x + TILE_SIZE);
  assert.equal(state.player.y, state.spawn.y);
});

test('player cannot move through building collision', () => {
  const state = createGameState();
  state.player.x = 13 * TILE_SIZE;
  state.player.y = 10 * TILE_SIZE;

  movePlayer(state, { x: 0, y: -TILE_SIZE });

  assert.equal(state.player.x, 13 * TILE_SIZE);
  assert.equal(state.player.y, 10 * TILE_SIZE);
});

test('touching a monster respawns the player and increments danger count', () => {
  const state = createGameState();
  state.player.x = state.monsters[0].x;
  state.player.y = state.monsters[0].y;

  checkPlayerMonsterCollision(state);

  assert.equal(state.player.x, state.spawn.x);
  assert.equal(state.player.y, state.spawn.y);
  assert.equal(state.dangerCount, 1);
});

test('reaching B Hall sets the win flag', () => {
  const state = createGameState();
  state.player.x = state.goal.x;
  state.player.y = state.goal.y;

  checkWin(state);

  assert.equal(state.won, true);
});

test('monsters move and reverse when blocked', () => {
  const state = createGameState();
  state.monsters = [{ x: 1 * TILE_SIZE, y: 1 * TILE_SIZE, dir: { x: -1, y: 0 }, stepTimer: 0 }];

  updateMonsters(state, 250);

  assert.equal(state.monsters[0].x, 1 * TILE_SIZE);
  assert.deepEqual(state.monsters[0].dir, { x: 1, y: 0 });
});
