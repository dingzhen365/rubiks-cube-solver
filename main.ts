import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// Fixed per-instance node budgets keep work deterministic across executions.
const NODE_BUDGET = 100_000_000;
initTables();
for (const id of readdirSync(inputDir).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim());
  if (!cube) throw new Error(`Invalid cube for ${id}`);
  const { moves } = solve(cube, { maxLength: 22, nodes: NODE_BUDGET });
  if (!moves) throw new Error(`No solution found for ${id}`);
  const dir = join(outputDir, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
