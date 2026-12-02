// Coordinates, original pruning tables and fallback search retained from the
// submitted make.fun / cubejs baseline (MIT; see NOTICE). The symmetry group,
// symmetry-reduced depth-eight pruning, bounded search and search scheduler
// were written in this session from the mathematical algorithm descriptions.
// Tables are generated in memory. Work is deterministic and never timed.

import { BASIC, Cube } from './cube.mjs';
import { rotate, inverse, mapMove, inverseMove, axisSymmetries, inverseSymmetry } from './symmetry.mjs';

// ---------------------------------------------------------------- coordinates (cubejs's Include)

const Cnk = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) {
    s *= i;
    s /= j;
  }
  return s;
};
const factorial = (n) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};
const rotateLeft = (a, l, r) => {
  const t = a[l];
  for (let i = l; i < r; i++) a[i] = a[i + 1];
  a[r] = t;
};
const rotateRight = (a, l, r) => {
  const t = a[r];
  for (let i = r; i > l; i--) a[i] = a[i - 1];
  a[l] = t;
};

/** cubejs's permutationIndex: {get(cube), set(cube, index)} for the cubies start..end of the corners or the edges. */
function permutationIndex(corners, start, end, fromEnd = false) {
  const maxOur = end - start;
  const maxB = factorial(maxOur + 1);
  const maxAll = corners ? 7 : 11;
  const name = corners ? 'cp' : 'ep';
  const our = new Array(maxOur + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB;
      let a = (index / maxB) | 0;
      const perm = cube[name];
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1);
        b = (b / (j + 1)) | 0;
        while (k > 0) {
          rotateRight(our, 0, j);
          k--;
        }
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[maxOur - x];
            a -= c;
            x--;
          }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[x];
            a -= c;
            x--;
          }
        }
      }
      return cube;
    },
    get(cube) {
      const perm = cube[name];
      for (let i = 0; i <= maxOur; i++) our[i] = -1;
      let a = 0;
      let b = 0;
      let x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(maxAll - j, x + 1);
            our[maxOur - x] = perm[j];
            x++;
          }
        }
      } else {
        for (let j = 0; j <= maxAll; j++) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(j, x + 1);
            our[x] = perm[j];
            x++;
          }
        }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) {
          rotateLeft(our, 0, j);
          k++;
        }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
  };
}

const COORD = {
  twist: {
    set(cube, twist) {
      let parity = 0;
      for (let i = 6; i >= 0; i--) {
        const ori = twist % 3;
        twist = (twist / 3) | 0;
        cube.co[i] = ori;
        parity += ori;
      }
      cube.co[7] = (3 - (parity % 3)) % 3;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 6; i++) v = 3 * v + cube.co[i];
      return v;
    },
  },
  flip: {
    set(cube, flip) {
      let parity = 0;
      for (let i = 10; i >= 0; i--) {
        const ori = flip % 2;
        flip = (flip / 2) | 0;
        cube.eo[i] = ori;
        parity += ori;
      }
      cube.eo[11] = (2 - (parity % 2)) % 2;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 10; i++) v = 2 * v + cube.eo[i];
      return v;
    },
  },
  URFtoDLF: permutationIndex(true, 0, 5),
  URtoUL: permutationIndex(false, 0, 2),
  UBtoDF: permutationIndex(false, 3, 5),
  URtoDF: permutationIndex(false, 0, 5),
  FRtoBR: permutationIndex(false, 8, 11, true),
};

const cornerParity = (cube) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (cube.cp[j] > cube.cp[i]) s++;
  return s % 2;
};

// ---------------------------------------------------------------- tables (cubejs's moveTables and pruningTables)

const N_TWIST = 2187;
const N_FLIP = 2048;
const N_FRtoBR = 11880;
const N_SLICE1 = 495;
const N_SLICE2 = 24;
const N_URFtoDLF = 20160;
const N_URtoDF = 20160;
const N_URtoUL = 1320;
const N_UBtoDF = 1320;
const N_PARITY = 2;

const PARITY_MOVE = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
];

/** Phase 2's moves: U, U2, U', R2, F2, D, D2, D', L2, B2. */
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;

/** The moves allowed after a move of face f (no face twice running, opposite faces only in the order U D, R L, F B). */
const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let face = 0; face < 6; face++) if (last === 6 || (face !== last && face !== last - 3)) for (let p = 0; p < 3; p++) out.push(face * 3 + p);
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) => Int8Array.from(MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3))));

const T = {};

function moveTable(corners, coord, size) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  const apply = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let i = 0; i < size; i++) {
    COORD[coord].set(cube, i);
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) {
        cube[apply](BASIC[j]);
        table[i * 18 + j * 3 + k] = COORD[coord].get(cube);
      }
      cube[apply](BASIC[j]);
    }
  }
  return table;
}

function pruningTable(size, moves, next) {
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  let done = 1;
  for (let depth = 0; done < size; depth++) {
    for (let i = 0; i < size; i++) {
      if (table[i] !== depth) continue;
      for (const m of moves) {
        const j = next(i, m);
        if (table[j] === 255) {
          table[j] = depth + 1;
          done++;
        }
      }
    }
  }
  return table;
}

/** Builds every table once. */
export function initTables() {
  if (T.ready) return;
  T.twist = moveTable(true, 'twist', N_TWIST);
  T.flip = moveTable(false, 'flip', N_FLIP);
  T.FRtoBR = moveTable(false, 'FRtoBR', N_FRtoBR);
  T.URFtoDLF = moveTable(true, 'URFtoDLF', N_URFtoDLF);
  T.URtoDF = moveTable(false, 'URtoDF', N_URtoDF);
  T.URtoUL = moveTable(false, 'URtoUL', N_URtoUL);
  T.UBtoDF = moveTable(false, 'UBtoDF', N_UBtoDF);
  T.merge = new Int32Array(336 * 336);
  const a = new Cube();
  const b = new Cube();
  for (let x = 0; x < 336; x++) {
    for (let y = 0; y < 336; y++) {
      COORD.URtoUL.set(a, x);
      COORD.UBtoDF.set(b, y);
      let v = 0;
      for (let i = 0; i < 8; i++) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) {
            v = -1;
            break;
          }
          b.ep[i] = a.ep[i];
        }
      }
      T.merge[x * 336 + y] = v === -1 ? -1 : COORD.URtoDF.get(b);
    }
  }
  const all = Array.from({ length: 18 }, (_, m) => m);
  T.sliceTwist = pruningTable(N_SLICE1 * N_TWIST, all, (i, m) => {
    const slice = i % N_SLICE1;
    const twist = (i / N_SLICE1) | 0;
    return T.twist[twist * 18 + m] * N_SLICE1 + ((T.FRtoBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceFlip = pruningTable(N_SLICE1 * N_FLIP, all, (i, m) => {
    const slice = i % N_SLICE1;
    const flip = (i / N_SLICE1) | 0;
    return T.flip[flip * 18 + m] * N_SLICE1 + ((T.FRtoBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceURFtoDLFParity = pruningTable(N_SLICE2 * N_URFtoDLF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2;
    const slice = ((i / 2) | 0) % N_SLICE2;
    const c = ((i / 2 / N_SLICE2) | 0);
    return (T.URFtoDLF[c * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.sliceURtoDFParity = pruningTable(N_SLICE2 * N_URtoDF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2;
    const slice = ((i / 2) | 0) % N_SLICE2;
    const c = ((i / 2 / N_SLICE2) | 0);
    return (T.URtoDF[c * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.slice = new Uint16Array(495 * 18);
  for (let i=0;i<495;i++) for(let m=0;m<18;m++) T.slice[i*18+m]=T.FRtoBR[i*24*18+m]/24|0;
  T.twistFlip = pruningTable(N_TWIST * N_FLIP, all, (i,m) =>
    T.twist[(i/N_FLIP|0)*18+m]*N_FLIP+T.flip[(i%N_FLIP)*18+m]);
  buildSymmetricPruning();
  T.ready = true;
}

// ---------------------------------------------------------------- the search

/**
 * The shortest solution of `cube` the search finds: phase 1 by iterative deepening to the subgroup <U, D, R2, F2, L2,
 * B2>, then for each phase-1 solution phase 2 inside the moves left. With `first` it stops at its first solution (as
 * cubejs's solve does); otherwise it goes on for shorter ones until `nodes` are spent. {moves, nodes}; moves null when
 * none fits maxLength.
 */
function originalSolve(cube, { maxLength = 22, nodes = Infinity, first = false } = {}) {
  initTables();
  const flip0 = COORD.flip.get(cube);
  const twist0 = COORD.twist.get(cube);
  const frtobr0 = COORD.FRtoBR.get(cube);
  const slice0 = (frtobr0 / 24) | 0;
  const parity0 = cornerParity(cube);
  const urftodlf0 = COORD.URFtoDLF.get(cube);
  const urtoul0 = COORD.URtoUL.get(cube);
  const ubtodf0 = COORD.UBtoDF.get(cube);

  const path = new Int8Array(64);
  let best = null;
  let bestLen = maxLength + 1;
  let spent = 0;
  let stop = false;

  const dist1 = (flip, twist, slice) => Math.max(T.sliceFlip[N_SLICE1 * flip + slice], T.sliceTwist[N_SLICE1 * twist + slice]);
  const dist2 = (urtodf, urftodlf, frtobr, parity) =>
    Math.max(T.sliceURtoDFParity[(N_SLICE2 * urtodf + frtobr) * 2 + parity], T.sliceURFtoDLFParity[(N_SLICE2 * urftodlf + frtobr) * 2 + parity]);

  function phase2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
    if (++spent > nodes) {
      stop = true;
      return false;
    }
    if (togo === 0) return dist2(urtodf, urftodlf, frtobr, parity) === 0;
    if (dist2(urtodf, urftodlf, frtobr, parity) > togo) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, T.URtoDF[urtodf * 18 + m], T.URFtoDLF[urftodlf * 18 + m], T.FRtoBR[frtobr * 18 + m], PARITY_MOVE[parity][m], (m / 3) | 0)) return true;
      if (stop) return false;
    }
    return false;
  }

  function startPhase2(d1) {
    let urftodlf = urftodlf0;
    let frtobr = frtobr0;
    let parity = parity0;
    let urtoul = urtoul0;
    let ubtodf = ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      urftodlf = T.URFtoDLF[urftodlf * 18 + m];
      frtobr = T.FRtoBR[frtobr * 18 + m];
      parity = PARITY_MOVE[parity][m];
      urtoul = T.URtoUL[urtoul * 18 + m];
      ubtodf = T.UBtoDF[ubtodf * 18 + m];
    }
    const urtodf = T.merge[urtoul * 336 + ubtodf];
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    const d2min = dist2(urtodf, urftodlf, frtobr, parity);
    for (let d2 = d2min; d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, urtodf, urftodlf, frtobr, parity, last)) {
        best = Array.from(path.subarray(0, d1 + d2));
        bestLen = d1 + d2;
        if (first) stop = true;
        return;
      }
      if (stop) return;
    }
  }

  function phase1(depth, togo, flip, twist, slice, last) {
    if (++spent > nodes) {
      stop = true;
      return;
    }
    if (togo === 0) {
      if (dist1(flip, twist, slice) === 0 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) startPhase2(depth);
      return;
    }
    if (dist1(flip, twist, slice) > togo) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      phase1(depth + 1, togo - 1, T.flip[flip * 18 + m], T.twist[twist * 18 + m], (T.FRtoBR[slice * 24 * 18 + m] / 24) | 0, (m / 3) | 0);
      if (stop) return;
    }
  }

  for (let d1 = 0; d1 < bestLen && !stop; d1++) phase1(0, d1, flip0, twist0, slice0, 6);
  return { moves: best, nodes: Math.min(spent, nodes) };
}

// Session-written bounded two-phase search. Each candidate move consumes one unit
// of work, including candidates rejected by a pruning-table bound.
function boundedSearch(cube, limit, budget, minDepth=0, maxDepth=14, phase2Cap=12) {
  const f0=COORD.flip.get(cube), t0=COORD.twist.get(cube), r0=COORD.FRtoBR.get(cube);
  const c0=COORD.URFtoDLF.get(cube), a0=COORD.URtoUL.get(cube), b0=COORD.UBtoDF.get(cube), p0=cornerParity(cube);
  const path=new Int8Array(32);
  let spent=0, found=null;
  function h1(f,t,s) {return phase1Distance(f,t,s);}
  function h2(e,c,s,p) {return Math.max(T.sliceURtoDFParity[(e*24+s)*2+p],T.sliceURFtoDLFParity[(c*24+s)*2+p]);}
  function p2(d,left,e,c,s,p,last) {
    if(h2(e,c,s,p)>left) return false;
    if(left===0) {found=Array.from(path.subarray(0,d));return true;}
    const next=NEXT2[last];
    for(let k=0;k<next.length;k++) {
      if(spent++>=budget)return false;
      const m=next[k];path[d]=m;
      if(p2(d+1,left-1,T.URtoDF[e*18+m],T.URFtoDLF[c*18+m],T.FRtoBR[s*18+m],PARITY_MOVE[p][m],m/3|0)) return true;
    }
    return false;
  }
  function enter(d) {
    let c=c0,s=r0,p=p0,a=a0,b=b0;
    for(let i=0;i<d;i++) {const m=path[i];c=T.URFtoDLF[c*18+m];s=T.FRtoBR[s*18+m];p=PARITY_MOVE[p][m];a=T.URtoUL[a*18+m];b=T.UBtoDF[b*18+m];}
    const e=T.merge[a*336+b], last=d===0?6:path[d-1]/3|0;
    const max=Math.min(phase2Cap,limit-d);
    for(let left=h2(e,c,s,p);left<=max && spent<budget;left++) if(p2(d,left,e,c,s,p,last))return true;
    return false;
  }
  function p1(d,left,f,t,s,last) {
    if(left<=7 && (T.sliceFlip[f*495+s]>left || T.sliceTwist[t*495+s]>left || T.twistFlip[t*2048+f]>left))return false;
    const h=h1(f,t,s);
    if(h>left)return false;
    if(left===0)return h===0 && (d===0 || !IN_MOVES2[path[d-1]]) && enter(d);
    const next=NEXT1[last];
    for(let k=0;k<next.length;k++) {
      if(spent++>=budget)return false;
      const m=next[k];path[d]=m;
      if(p1(d+1,left-1,T.flip[f*18+m],T.twist[t*18+m],T.slice[s*18+m],m/3|0))return true;
    }
    return false;
  }
  for(let d=Math.max(minDepth,h1(f0,t0,r0/24|0));d<=Math.min(limit,maxDepth) && spent<budget;d++) if(p1(0,d,f0,t0,r0/24|0,6))break;
  return {moves:found,nodes:Math.min(spent,budget)};
}

export function solve(cube,{maxLength=22,nodes=65_000_000}={}) {
  initTables();
  // A cheap first solution is retained even if every improvement search exhausts.
  const fallback=originalSolve(cube,{maxLength,nodes:Math.min(nodes,2_000_000),first:true});
  let best=fallback.moves,spent=fallback.nodes;
  const variants=[];
  for(let inv=0;inv<2;inv++)for(let axis=0;axis<3;axis++)variants.push({cube:rotate(inv?inverse(cube):cube,axis),axis,inv});
  // Secure an inexpensive short fallback before spending work on rare
  // decompositions at 17 moves. Its answer survives any later budget cutoff.
  for(const v of variants) {
    if(best && best.length<=19)break;
    const allowance=Math.min(nodes-spent,1_000_000);
    if(allowance<=0)break;
    const r=boundedSearch(v.cube,Math.min(maxLength,20,best?best.length-1:20),allowance,0,12);
    spent+=r.nodes;
    if(r.moves) {
      let moves=r.moves.map(m=>mapMove(m,(3-v.axis)%3));
      if(v.inv)moves=moves.reverse().map(inverseMove);
      if(!best || moves.length<best.length)best=moves;
    }
  }
  for(let length=17;length<=Math.min(maxLength,best?best.length-1:20) && spent<nodes;length++) {
    for(const [minDepth,maxDepth,work] of [[0,12,6_000_000],[13,14,6_000_000]]) {
      for(const v of variants) {
        if(best && best.length<=length)break;
        const allowance=Math.min(nodes-spent,work);
        if(allowance<=0)break;
        const r=boundedSearch(v.cube,length,allowance,minDepth,maxDepth);
        spent+=r.nodes;
        if(r.moves) {
          let moves=r.moves.map(m=>mapMove(m,(3-v.axis)%3));
          if(v.inv)moves=moves.reverse().map(inverseMove);
          best=moves;
        }
      }
    }
  }
  return {moves:best,nodes:spent};
}

// A complete phase-one projection through depth eight, quotiented by the
// sixteen symmetries of the U/D axis. Unvisited entries have lower bound nine.
// No table is shipped: the small coordinate system generates it on startup.
function buildSymmetricPruning() {
  const flipSym=[],twistSym=[],sliceSym=[],delta=[];
  for(let sym=0;sym<16;sym++) {
    const transform=axisSymmetries[sym].transform;
    const fs=new Uint16Array(2048),ts=new Uint16Array(2187),ss=new Uint16Array(495),ds=new Uint16Array(495);
    for(let f=0;f<2048;f++){const a=new Cube();COORD.flip.set(a,f);fs[f]=COORD.flip.get(transform(a));}
    for(let t=0;t<2187;t++){const a=new Cube();COORD.twist.set(a,t);ts[t]=COORD.twist.get(transform(a));}
    for(let s=0;s<495;s++) {
      const a=new Cube();COORD.FRtoBR.set(a,s*24);
      let e=0;for(let i=0;i<12;i++)if(a.ep[i]===-1)a.ep[i]=e++;
      let parity=0;for(let i=0;i<12;i++)for(let j=0;j<i;j++)if(a.ep[j]>a.ep[i])parity^=1;
      if(parity)[a.cp[0],a.cp[1]]=[a.cp[1],a.cp[0]];
      const b=transform(a);ss[s]=COORD.FRtoBR.get(b)/24|0;ds[s]=COORD.flip.get(b);
    }
    flipSym.push(fs);twistSym.push(ts);sliceSym.push(ss);delta.push(ds);
  }
  const canonical=new Uint32Array(2048*495).fill(0xffffffff);
  const representatives=[],stabilizers=[];
  for(let raw=0;raw<canonical.length;raw++) {
    if(canonical[raw]!==0xffffffff)continue;
    const cls=representatives.length,f=raw/495|0,s=raw%495;
    representatives.push(raw);let mask=0;
    for(let sym=0;sym<16;sym++) {
      const image=(flipSym[sym][f]^delta[sym][s])*495+sliceSym[sym][s];
      if(image===raw)mask|=1<<sym;
      if(canonical[image]===0xffffffff)canonical[image]=(cls<<4)|inverseSymmetry[sym];
    }
    stabilizers.push(mask);
  }
  const transitions=new Uint32Array(representatives.length*18);
  for(let cls=0;cls<representatives.length;cls++) {
    const raw=representatives[cls],f=raw/495|0,s=raw%495;
    for(let m=0;m<18;m++)transitions[cls*18+m]=canonical[T.flip[f*18+m]*495+T.slice[s*18+m]];
  }
  const table=new Uint8Array(representatives.length*2187).fill(9);
  const queue=new Uint32Array(2_000_000);
  let tail=1,head=0;queue[0]=0;table[0]=0;
  for(let depth=0;depth<8;depth++) {
    const end=tail;
    while(head<end) {
      const index=queue[head++],cls=index/2187|0,t=index%2187;
      for(let m=0;m<18;m++) {
        const edge=transitions[cls*18+m],nc=edge>>>4,nt=twistSym[edge&15][T.twist[t*18+m]],ni=nc*2187+nt;
        if(table[ni]!==9)continue;
        const mask=stabilizers[nc];
        for(let sym=0;sym<16;sym++)if(mask&(1<<sym)) {
          const j=nc*2187+twistSym[sym][nt];
          if(table[j]!==9)continue;
          table[j]=depth+1;
          if(depth<7) {if(tail===queue.length)throw Error('pruning queue capacity');queue[tail++]=j;}
        }
      }
    }
  }
  T.canonical=canonical;T.twistSym=twistSym;T.phase1=table;
}
function phase1Distance(f,t,s) {
  const edge=T.canonical[f*495+s];
  return T.phase1[(edge>>>4)*2187+T.twistSym[edge&15][t]];
}
export function phase1Bound(cube) {
  initTables();return phase1Distance(COORD.flip.get(cube),COORD.twist.get(cube),COORD.FRtoBR.get(cube)/24|0);
}
