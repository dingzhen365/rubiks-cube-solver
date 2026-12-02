// Cube conjugation by a proper rotation around the U/R/F body diagonal.
// Written for this iteration; no search or table data is imported.
import { Cube } from './cube.mjs';
const normals=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const spin = ([x,y,z]) => [y,z,x];
const positions=[];
for(let f=0;f<6;f++) for(let r=0;r<3;r++) for(let c=0;c<3;c++) {
  positions.push([
    [c-1,1,r-1], [1,1-r,1-c], [c-1,1-r,1],
    [c-1,-1,1-r], [-1,1-r,c-1], [1-c,1-r,-1]
  ][f]);
}
const faceMap=normals.map(n=>normals.findIndex(v=>v.join()==spin(n).join()));
const stickerMap=positions.map((p,i)=>positions.findIndex((q,j)=>q.join()==spin(p).join() && normals[j/9|0].join()==spin(normals[i/9|0]).join()));
export function mapMove(m,axis) {
  let f=m/3|0;
  for(let k=0;k<axis;k++) f=faceMap[f];
  return f*3+m%3;
}
export function rotate(cube,axis) {
  let s=cube.toFacelets();
  for(let k=0;k<axis;k++) {
    const out=Array(54);
    for(let i=0;i<54;i++) out[stickerMap[i]]='URFDLB'[faceMap['URFDLB'.indexOf(s[i])]];
    s=out.join('');
  }
  return Cube.fromFacelets(s);
}
export function inverse(cube) {
  const out=new Cube();
  for(let i=0;i<8;i++) {out.cp[cube.cp[i]]=i;out.co[cube.cp[i]]=(3-cube.co[i])%3;}
  for(let i=0;i<12;i++) {out.ep[cube.ep[i]]=i;out.eo[cube.ep[i]]=cube.eo[i];}
  return out;
}
export const inverseMove = m => (m/3|0)*3+2-m%3;

// All sixteen signed coordinate permutations preserving the U/D axis.
// Reflections conjugate both the positions and colour names, so the result
// is still an ordinary cube state with consistent corner orientation.
const key=v=>v.join(',');
const descriptors=[];
for(let swap=0;swap<2;swap++)for(let x of [1,-1])for(let y of [1,-1])for(let z of [1,-1]) {
  descriptors.push(v=>[x*v[swap?2:0],y*v[1],z*v[swap?0:2]]);
}
export const axisSymmetries=descriptors.map(fn=>{
  const faces=normals.map(n=>normals.findIndex(v=>key(v)===key(fn(n))));
  const stickers=positions.map((p,i)=>positions.findIndex((q,j)=>key(q)===key(fn(p)) && key(normals[j/9|0])===key(fn(normals[i/9|0]))));
  const transform=cube=>{
    const s=cube.toFacelets(),out=Array(54);
    for(let i=0;i<54;i++)out[stickers[i]]='URFDLB'[faces['URFDLB'.indexOf(s[i])]];
    return Cube.fromFacelets(out.join(''));
  };
  return {faces,transform};
});
export const inverseSymmetry=axisSymmetries.map(a=>axisSymmetries.findIndex(b=>a.faces.every((f,i)=>b.faces[f]===i)));
