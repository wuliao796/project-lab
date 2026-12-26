// 每个格子按行编号。队列从近到远扩展，每个格子只入队一次。
function shortestPath(width, height, walls, start, goal) {
  const queue = [start];
  const parent = new Map([[start, null]]);
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    if (here === goal) {
      const path = [];
      for (let p = goal; p !== null; p = parent.get(p)) path.push(p);
      return path.reverse();
    }
    const x = here % width;
    const y = Math.floor(here / width);
    for (const [dx, dy] of [[1,0], [0,-1], [-1,0], [0,1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = ny * width + nx;
      if (walls.has(next) || parent.has(next)) continue;
      parent.set(next, here);
      queue.push(next);
    }
  }
  return [];
}

if (typeof module !== 'undefined') module.exports = shortestPath;
