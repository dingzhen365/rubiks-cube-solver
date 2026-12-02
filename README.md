# Deterministic Rubik's Cube solver

Node 22, plain JavaScript in `main.ts`; no build, dependencies, network,
clock reads or random input. Run:

```sh
MAKEFUN_INPUT_DIR=<input> MAKEFUN_OUTPUT_DIR=<output> node main.ts
```

The submitted cubejs-derived cubie model, coordinates and fallback search
are retained under their original MIT notices. This iteration adds newly
written symmetry transformations, a phase-one distance table through depth
eight reduced by sixteen symmetries, twist/flip pruning, and a search over
three axes of both the cube and its inverse. All tables are generated at
startup, without reading or writing a disk cache.

A first solution and a cheap shorter fallback are retained while the solver
iteratively searches increasing total-length bounds. Search candidates,
including rejected candidates, consume a fixed work budget. Each cube gets
at most 65,000,000 search work units. A budget cutoff keeps the best solution
already found. No claim of optimality is made.

Tests (no external packages):

```sh
node tests/symmetry.mjs
node tests/pruning.mjs
node tests/quality.mjs <kit>/practice/input
```

See the work directory's REPORT.md for measured scores, timings and local
grader commands. The original dependencies and licenses are in NOTICE.
