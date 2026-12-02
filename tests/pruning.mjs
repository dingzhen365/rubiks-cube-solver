import assert from 'node:assert/strict';
import { Cube } from '../cube.mjs';
import {axisSymmetries} from '../symmetry.mjs';
const api=await import('../twophase.mjs');
assert.equal(typeof api.phase1Bound,'function','symmetry-reduced phase-one lower bound is available');
for(let length=0;length<=8;length++) {
  for(let seed=0;seed<20;seed++) {
    const c=new Cube();let r=seed+19;
    for(let j=0;j<length;j++){r=(Math.imul(r,1664525)+1013904223)>>>0;c.turn(r%18);}
    const bound=api.phase1Bound(c);
    for(const sym of axisSymmetries) assert.equal(api.phase1Bound(sym.transform(c)),bound,'phase-one distance must respect symmetry');
    assert(bound<=length,`bound overestimates ${length}-move scramble`);
  }
}
assert.equal(api.phase1Bound(new Cube()),0);
console.log('pruning admissibility tests passed');

for(let m=0;m<18;m++)assert.equal(api.phase1Bound(new Cube().turn(m)),m%3===1 || (m/3|0)%3===0 ? 0:1);
