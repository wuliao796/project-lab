const assert = require('node:assert/strict');
const shortestPath = require('./docs/01-grid/path.js');
const route = (walls, end = 2) => shortestPath(3, 3, new Set(walls), 0, end);
assert.deepEqual(route([]), [0, 1, 2]);
assert.deepEqual(route([1]), [0, 3, 4, 5, 2]);
assert.deepEqual(route([1, 3]), []);
assert.deepEqual(route([], 0), [0]);
assert.equal(shortestPath(3, 2, new Set(), 2, 3).length, 4);
console.log('5 tests passed');

// 枚举 3×3 网格上的简单路径。代价非负，绕圈不会缩短路程或减少转弯。
const {fastestPath, measure} = shortestPath;
function exhaustive(walls, penalty) {
  let best = Infinity;
  function visit(i, last, cost, seen) {
    if (cost >= best) return;
    if (i === 8) {best = cost; return;}
    for (let j = 0; j < 9; j++) {
      const adjacent = Math.abs(j%3-i%3) + Math.abs(Math.floor(j/3)-Math.floor(i/3)) === 1;
      if (!adjacent || seen.includes(j) || walls.has(j)) continue;
      visit(j,j-i,cost+1+(last && last !== j-i ? penalty : 0),[...seen,j]);
    }
  }
  visit(0,0,0,[0]);
  return best;
}

for (let mask = 0; mask < 128; mask++) {
  const walls = new Set();
  for (let k=0; k<7; k++) if (mask & (1<<k)) walls.add(k+1);
  for (const penalty of [0,0.5,2,5]) {
    const path = fastestPath(3,3,walls,0,8,penalty);
    const time = path.length ? measure(path,penalty).time : Infinity;
    assert.equal(time,exhaustive(walls,penalty));
  }
}
console.log('512 exhaustive comparisons passed');
