import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const directory = fileURLToPath(new URL('.', import.meta.url));
// Package-author unit test only. Platform runs rules in a Chromium Worker.
const context = { self: {} }; vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(directory, '../environment/rules.js'), 'utf8'), context);
const game = context.self.turfEnvironment;
test('initial state, legality, pickup, immutability and deterministic replay', () => {
  let state = game.initial(42); const initial = JSON.stringify(state);
  assert.equal(game.observe(state).actions.some(a => a.id === 'west'), false);
  assert.throws(() => game.step(state, 1, { action: 'west', args: {} }), /回合/);
  assert.throws(() => game.step(state, 0, { action: 'west', args: {} }), /非法/);
  const actions = ['east','west','east','south','north','south','west','north'];
  for (const action of actions) { const view = game.observe(state); const selected = view.actions.find(a => a.id === action) || view.actions[0]; state = game.step(state, view.seat, { action: selected.id, args: {} }); }
  const result = game.observe(state); assert.equal(result.scores.length, 2);
  assert.ok(result.scores.some(score => score > 0));
  assert.equal(JSON.stringify(game.initial(42)), initial);
  let replayed = game.initial(42); for (const action of actions) { const view = game.observe(replayed); replayed = game.step(replayed, view.seat, { action: (view.actions.find(a => a.id === action) || view.actions[0]).id, args: {} }); }
  assert.equal(JSON.stringify(state), JSON.stringify(replayed));
});
