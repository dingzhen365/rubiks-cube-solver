// Regression gate: a search that wastes its budget on long phase-2 tails
// fails to meet the set-wide quality floor, even if every cube is solved.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Cube } from '../cube.mjs';
import { solve, initTables } from '../twophase.mjs';
const input = process.argv[2];
assert(input, 'usage: node tests/quality.mjs <kit>/practice/input');
initTables();
let total = 0;
for (const id of readdirSync(input).sort()) {
  const cube = Cube.fromFacelets(readFileSync(`${input}/${id}/cube.txt`, 'utf8').trim());
  const result = solve(cube, { maxLength: 22, nodes: 65_000_000 });
  assert(result.moves && cube.clone().apply(result.moves).isSolved(), `${id}: invalid solution`);
  assert(result.nodes <= 65_000_000, `${id}: exceeded fixed work budget`);
  assert(result.moves.length <= 20, `${id}: poor fallback after search cutoff`);
  total += result.moves.length;
  console.log(id, result.moves.length, result.nodes);
}
assert(total <= 170, `quality regression: ${total} moves; require <=170`);
