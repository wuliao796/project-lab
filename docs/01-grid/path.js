// 按行编号。方向按顺时针排列，初始方向不限。
const directions = [[1,0], [0,1], [-1,0], [0,-1]];

function neighbors(width, height, walls, cell) {
  const result = [];
  directions.forEach(([dx,dy], dir) => {
    const x = cell % width + dx, y = Math.floor(cell / width) + dy;
    const next = y * width + x;
    if (x >= 0 && x < width && y >= 0 && y < height && !walls.has(next))
      result.push({next, dir});
  });
  return result;
}

function trace(parent, key, decode) {
  const path = [];
  for (; key !== null; key = parent.get(key)) path.push(decode(key));
  return path.reverse();
}

// BFS 每轮向外扩展一格，第一次遇到终点就得到一条最短路径。
function shortestPath(width, height, walls, start, goal) {
  const queue = [start], parent = new Map([[start, null]]);
  for (const cell of queue) {
    if (cell === goal) return trace(parent, goal, key => key);
    for (const {next} of neighbors(width, height, walls, cell)) {
      if (parent.has(next)) continue;
      parent.set(next, cell);
      queue.push(next);
    }
  }
  return [];
}

// Dijkstra。同一格从不同方向进入，下一步的转向代价可能不同。
// 用 cell * 4 + dir 编号，-1 表示起点没有初始朝向。
function fastestPath(width, height, walls, start, goal, penalty) {
  const costs = new Map([[-1, 0]]), parent = new Map([[-1, null]]);
  const open = new Set([-1]);
  while (open.size) {
    let key;
    for (const candidate of open)
      if (key === undefined || costs.get(candidate) < costs.get(key)) key = candidate;
    open.delete(key);
    const cell = key === -1 ? start : Math.floor(key / 4);
    if (cell === goal)
      return trace(parent, key, k => k === -1 ? start : Math.floor(k / 4));
    for (const {next, dir} of neighbors(width, height, walls, cell)) {
      const dest = next * 4 + dir;
      const turn = key !== -1 && key % 4 !== dir;
      const cost = costs.get(key) + 1 + (turn ? penalty : 0);
      if (cost >= (costs.get(dest) ?? Infinity)) continue;
      costs.set(dest, cost);
      parent.set(dest, key);
      open.add(dest);
    }
  }
  return [];
}

// 时间单位为秒。转弯时先停留，再前进。
function measure(path, penalty) {
  let turns = 0, time = 0;
  const frames = [];
  path.forEach((cell, i) => {
    if (i > 1 && cell - path[i-1] !== path[i-1] - path[i-2]) {
      turns++;
      time += penalty;
      frames.push({cell: path[i-1], time});
    }
    if (i) time++;
    frames.push({cell, time});
  });
  return {path, frames, turns, time, steps: Math.max(0,path.length - 1)};
}

if (typeof module !== 'undefined') {
  module.exports = shortestPath;
  Object.assign(module.exports, {shortestPath, fastestPath, measure});
}
