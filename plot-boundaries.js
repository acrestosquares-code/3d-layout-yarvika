const road30 = 'Proposed 30-foot road';
const road40 = 'Proposed 40-foot road';
const road100 = 'Proposed 100-foot road';
const edge = 'Layout boundary';
const northGreen = 'Green area marked 0.364 on the plan';
const southGreen = 'Green area marked 0.38 on the plan';

const boundaries = new Map();
const plot = id => `Plot ${id}`;

// Numbers increase or decrease along a single column of the brochure, north to south.
function column(ids, { west, east, north = edge, south = edge, front }) {
  ids.forEach((id, index) => {
    boundaries.set(id, {
      front,
      North: index === 0 ? north : plot(ids[index - 1]),
      East: typeof east === 'function' ? east(id) : east,
      South: index === ids.length - 1 ? south : plot(ids[index + 1]),
      West: typeof west === 'function' ? west(id) : west
    });
  });
}

const range = (start, end) => Array.from({ length: Math.abs(end - start) + 1 },
  (_, index) => start + index * (start <= end ? 1 : -1));

column(range(1, 6), { west: road30, east: northGreen, south: road30, front: 'West' });
column([7], { north: road30, east: edge, south: southGreen, west: plot(8), front: 'North' });
column([8], { north: road30, east: plot(7), south: southGreen, west: 'Plots 9 and 10', front: 'North' });
column(range(9, 19), {
  north: road30, east: id => id <= 10 ? plot(8) : southGreen,
  west: road30, south: road100, front: 'West'
});
column(range(37, 20), {
  east: road30, west: id => id >= 31 ? edge : plot(68 - id), south: road100, front: 'East'
});
column(range(38, 48), { west: road30, east: id => plot(68 - id), south: road100, front: 'West' });
column(range(59, 49), { west: id => plot(119 - id), east: road30, south: road100, front: 'East' });
column(range(60, 70), { west: road30, east: id => plot(119 - id), south: road100, front: 'West' });
column(range(80, 71), { west: id => plot(161 - id), east: road30, south: road100, front: 'East' });
column(range(81, 90), { west: road30, east: id => plot(161 - id), south: road100, front: 'West' });
column(range(98, 91), {
  west: id => id === 98 ? 'Plot 99 and layout boundary' : plot(197 - id),
  east: road30, south: road100, front: 'East'
});
column(range(99, 106), { west: road40, east: id => plot(197 - id), south: road100, front: 'West' });
column(range(107, 109), { west: road40, east: edge, north: road100, front: 'West' });
column(range(114, 110), { west: edge, east: road40, front: 'East' });

const relativeDirections = {
  North: { Front: 'North', Left: 'East', Back: 'South', Right: 'West' },
  East: { Front: 'East', Left: 'South', Back: 'West', Right: 'North' },
  South: { Front: 'South', Left: 'West', Back: 'North', Right: 'East' },
  West: { Front: 'West', Left: 'North', Back: 'East', Right: 'South' }
};

export function getPlotBoundaries(id) {
  const { front, ...sides } = boundaries.get(id);
  const roadSides = [front, ...Object.keys(sides).filter(direction =>
    direction !== front && sides[direction].startsWith('Proposed')
  )];
  return { sides, roadSides };
}

export function getRelativeSides(sides, front) {
  return Object.entries(relativeDirections[front]).map(([label, direction]) => ({
    label, direction, feature: sides[direction]
  }));
}
