# Rubik's Cube Solver

Deterministic Rubik's Cube solver built for make.fun's
"Build the best Rubik's Cube solver, 29 November 2026" bounty ($175 in USDC).

## How it works

Kociemba's two-phase algorithm (cubejs 1.3.2, MIT — see `twophase.mjs`,
`cube.mjs`, `NOTICE`) with a **fixed node budget** instead of stopping at the
first solution: `main.ts` lets the search run for 100,000,000 nodes per cube
and keeps the shortest solution found. The budget is counted in nodes, never
in wall-clock time, so the two grading executions produce byte-identical
outputs.

## Results (practice set, 10 cubes)

- Score **675,609 / 1,000,000** (house baseline two-phase 1.0.0: 564,967)
- Solutions 16–20 moves (half-turn metric), average 19.2
- Runtime ~22–26 s of the 60 s wall budget, 1 CPU / 512 MB
- Entry size ~24 KB (limit 1 MiB)

## Run it

```sh
MAKEFUN_INPUT_DIR=<dir with <id>/cube.txt> MAKEFUN_OUTPUT_DIR=<out dir> node main.ts
```

Requires Node 22 (type-stripping runs `main.ts` directly, no build step).
Each input cube gets `<id>/solution.txt` with space-separated moves.

## License

MIT. The two-phase engine is cubejs 1.3.2, MIT, see `NOTICE`.
