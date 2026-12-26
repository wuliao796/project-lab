const $ = id => document.getElementById(id);
const width = 21, height = 13, start = 127, goal = 145;
const walls = new Set();
const colors = ['#ff794f','#52e4d0'];
let plans, animation, elapsed, drag;

function reset() {
  walls.clear();
  const scene = $('scene').selectedIndex;
  function block(x, y, w, h) {
    for (let row = y; row < y+h; row++)
      for (let col = x; col < x+w; col++) walls.add(row*width+col);
  }
  if (scene === 0) {
    block(4,2,2,5);
    block(9,6,3,5);
    block(15,2,2,5);
    block(8,2,5,1);
    block(4,9,3,1);
    block(14,9,3,1);
    block(0,2,2,2);
    block(19,2,2,2);
  } else if (scene === 1) {
    for (const x of [3,7,12,16]) {
      block(x,1,2,4);
      block(x,8,2,4);
    }
    block(7,5,2,3);
    block(12,5,2,3);
  }
  $('penalty').value = 2;
  plan();
}

function edit(i, add) {
  if (i === start || i === goal || walls.has(i) === add) return;
  if (add) walls.add(i);
  else walls.delete(i);
  plan();
}

const cells = Array.from({length:width*height}, (_,i) => {
  const cell = document.createElement('button');
  cell.dataset.id = i;
  cell.disabled = i === start || i === goal;
  cell.setAttribute('aria-label', i === start ? '起点' : i === goal ? '终点'
    : (Math.floor(i/width)+1)+'行'+(i%width+1)+'列障碍');
  cell.onclick = e => { if (!e.detail) edit(i,!walls.has(i)); };
  cell.onpointerdown = e => {
    if (e.button !== 0 || cell.disabled) return;
    drag = {id:e.pointerId, add:!walls.has(i)};
    edit(i,drag.add);
  };
  $('cells').append(cell);
  return cell;
});
window.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const id = document.elementFromPoint(e.clientX,e.clientY)?.dataset.id;
  if (id !== undefined) edit(Number(id),drag.add);
});
for (const event of ['pointerup','pointercancel','blur'])
  window.addEventListener(event, () => { drag = null; });

const point = i => [40*(i%width)+20, 40*Math.floor(i/width)+20];
function routeLayer() {
  let svg = '';
  // 共用路段错开显示，让两条线都可见。
  plans.forEach(({path},i) => {
    const offset = i ? 4 : -4;
    svg += '<g transform="translate('+offset+' '+offset+')">';
    svg += '<polyline points="'+path.map(point).join(' ')+'" fill="none" stroke="'+colors[i]+
      '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" '+
      (i ? '' : 'stroke-dasharray="9 9"')+'/>';
    for (let k=1; k<path.length-1; k++) {
      if (path[k]-path[k-1] === path[k+1]-path[k]) continue;
      const [x,y] = point(path[k]);
      svg += '<circle cx="'+x+'" cy="'+y+'" r="6" fill="#121e2e" stroke="'+colors[i]+'" stroke-width="3"/>';
    }
    svg += '<g id="car'+i+'"><circle r="24" fill="'+colors[i]+'" opacity=".2"/><circle r="15" fill="'+colors[i]+'" stroke="#0b1019" stroke-width="3"/>'+
      '<path d="M-5 -6L6 0L-5 6Z" fill="#0b1019"/></g></g>';
  });
  for (const cell of [start,goal]) {
    svg += '<g transform="translate('+point(cell)+')"><circle r="18" fill="#f3f7ff"/>'+
      '<text text-anchor="middle" y="8" font-family="Arial" font-size="23" font-weight="bold">'+
      (cell === start?'A':'B')+'</text></g>';
  }
  $('routes').innerHTML = svg;
}

function plan() {
  cancelAnimationFrame(animation);
  animation = null;
  const penalty = Number($('penalty').value);
  $('value').textContent = penalty.toFixed(1)+' s';
  cells.forEach((cell,i) => {
    cell.classList.toggle('wall',walls.has(i));
    cell.setAttribute('aria-pressed',walls.has(i));
  });
  plans = [shortestPath, fastestPath].map(fn =>
    measure(fn(width,height,walls,start,goal,penalty),penalty));
  const ok = plans[0].path.length > 0;
  plans.forEach(({steps,turns,time},i) => {
    const values = [steps,turns,time];
    $(i?'fast':'short').innerHTML = '<div class="title">'+(i?'时间最短<small>DIJKSTRA':'步数最少<small>BFS')+
      '</small></div><div class="stats">'+['步数','转弯','用时 (s)'].map((label,k) =>
        '<span>'+label+'<strong>'+(ok?values[k]:'—')+'</strong></span>').join('')+'</div>';
  });
  const delta = plans[0].time - plans[1].time;
  $('summary').textContent = !ok ? '路线被阻断，请移开障碍' : !delta ? '两条路线同时到达'
    : '考虑转弯后，提前 '+delta+' 秒到达';
  $('play').disabled = !ok;
  $('play').textContent = '▶　开始对比';
  routeLayer();
  render(0);
}

function render(t) {
  elapsed = t;
  $('clock').textContent = t.toFixed(1)+' s';
  plans.forEach(({frames,time},i) => {
    const result = $(i?'fast':'short');
    const title = result.querySelector('small');
    const other = plans[1-i].time;
    result.classList.remove('turning');
    result.classList.toggle('winner',t > 0 && t >= time && time < other);
    title.textContent = t === 0 ? (i?'DIJKSTRA':'BFS') :
      t < time ? t.toFixed(1)+' s' : time === other ? '同时到达' : time < other ? '率先到达' : '已到达';
    const car = $('car'+i);
    car.style.display = t <= 0 || t >= time ? 'none' : '';
    if (t <= 0 || t >= time) return;
    const k = frames.findIndex(f => f.time > t);
    const a = frames[k-1], b = frames[k];
    if (a.cell === b.cell) {
      result.classList.add('turning');
      title.textContent = '转弯 '+(b.time-t).toFixed(1)+' s';
    }
    const [x,y] = point(a.cell), [u,v] = point(b.cell);
    const ratio = (t-a.time)/(b.time-a.time);
    const [nx,ny] = point(a.cell === b.cell ? frames[k+1].cell : b.cell);
    const angle = Math.atan2(ny-y,nx-x)*180/Math.PI;
    car.setAttribute('transform','translate('+(x+ratio*(u-x))+' '+(y+ratio*(v-y))+') rotate('+angle+')');
  });
}

$('play').onclick = () => {
  if (animation !== null) {
    cancelAnimationFrame(animation);
    animation = null;
    $('play').textContent = '▶　继续';
    return;
  }
  const duration = Math.max(...plans.map(p => p.time));
  if (elapsed >= duration) render(0);
  const origin = performance.now() - elapsed*1000/6;
  $('play').textContent = 'Ⅱ　暂停';
  function tick(now) {
    render(Math.max(0,Math.min(duration,(now-origin)*6/1000)));
    if (elapsed < duration) animation = requestAnimationFrame(tick);
    else {
      animation = null;
      $('play').textContent = '↻　再次对比';
    }
  }
  animation = requestAnimationFrame(tick);
};
$('reset').onclick = reset;
$('scene').onchange = reset;
$('penalty').oninput = plan;
reset();
