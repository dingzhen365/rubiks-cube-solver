import assert from 'node:assert/strict';
import { Cube } from '../cube.mjs';
const api = await import('../symmetry.mjs').catch(() => ({}));
assert.equal(typeof api.rotate, 'function', 'solver must support equivalent axis searches');
for(let axis=0;axis<3;axis++) {
  assert(api.rotate(new Cube(),axis).isSolved());
  for(let m=0;m<18;m++) {
    assert.equal(api.rotate(new Cube().turn(m),axis).toFacelets(),new Cube().turn(api.mapMove(m,axis)).toFacelets());
  }
}
const c=new Cube().apply([0,3,7,12,17,9,4,8]);
assert(c.clone().cornerMultiply(api.inverse(c)).edgeMultiply(api.inverse(c)).isSolved());
assert.equal(api.rotate(api.rotate(api.rotate(c,1),1),1).toFacelets(),c.toFacelets());
for (const sym of api.axisSymmetries) {
  assert(sym.transform(c));
  assert.equal(sym.transform(new Cube()).toFacelets(),new Cube().toFacelets());
}
console.log('symmetry tests passed');
