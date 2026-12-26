const assert = require('node:assert/strict');
const shortestPath = require('./docs/01-grid/path.js');
const route = (walls, end = 2) => shortestPath(3, 3, new Set(walls), 0, end);
assert.deepEqual(route([]), [0, 1, 2]);
assert.deepEqual(route([1]), [0, 3, 4, 5, 2]);
assert.deepEqual(route([1, 3]), []);
assert.deepEqual(route([], 0), [0]);
assert.equal(shortestPath(3, 2, new Set(), 2, 3).length, 4);
console.log('5 tests passed');
