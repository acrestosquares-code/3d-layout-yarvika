// Feet and inches transcribed from the Yarvika brochure. A blank edge has no
// readable full-edge label. A printed label on a shared edge applies to both plots.
const measurements = new Map();

function record(plot, North, East, South, West) {
  measurements.set(plot, { North, East, South, West });
}

function repeat(first, last, ...edges) {
  for (let plot = first; plot <= last; plot++) record(plot, ...edges);
}

// Values use feet or feet.inches, preserving inches as a separate unit.
record(1, '48', '27.9', '48', '28.9');
repeat(2, 6, '', '30', '', '30');
record(2, '48', '30', '48', '30');
record(3, '48', '30', '', '30');
record(6, '', '30', '48', '30');
record(7, '41.9', '60.3', '37.6', '60');
record(8, '32', '60', '32', '60');
repeat(9, 18, '', '30', '', '30');
record(9, '50', '30', '', '30');
record(18, '', '30', '50', '30');
record(19, '50', '61.9', '50.3', '56.3');

record(20, '50', '53', '50.6', '47.6');
repeat(21, 29, '', '30', '', '');
record(21, '', '30', '50', '');
record(29, '50', '30', '', '');
record(30, '50', '30', '50', '30');
record(31, '50.9', '30', '50', '30');
record(32, '50.6', '30', '50.9', '30');
record(33, '50', '30', '50.6', '30');
record(34, '49.6', '30', '50', '30');
record(35, '48.9', '30', '49.6', '30');
record(36, '48.9', '30', '48.9', '30');
record(37, '48.3', '30', '48.9', '31.9');

record(38, '48.3', '25.9', '48', '26.3');
repeat(39, 47, '', '', '', '30');
record(39, '48', '', '', '30');
record(47, '', '', '48', '30');
record(48, '48', '47.6', '48.3', '42.6');

record(49, '48', '39.3', '48.3', '34');
repeat(50, 58, '', '30', '', '');
record(50, '', '30', '48', '');
record(59, '48', '26.8', '', '27.3');
record(60, '48', '27.3', '', '28');
repeat(61, 69, '', '', '', '30');
record(69, '', '', '48', '30');
record(70, '48', '34', '48.3', '28.9');

record(71, '48', '55.6', '48.3', '50.3');
repeat(72, 79, '', '30', '', '');
record(72, '', '30', '48', '');
record(80, '48', '28.3', '', '29');
record(81, '48', '29', '', '29.6');
repeat(82, 89, '', '', '', '30');
record(89, '', '', '48', '30');
record(90, '48', '50.3', '48.3', '45.3');

record(91, '48', '42', '48.3', '36.9');
repeat(92, 97, '', '30', '', '');
record(92, '', '30', '48', '');
record(97, '48', '30', '', '');
record(98, '', '27.6', '48', '27.9');
record(99, '48', '27.9', '48', '28');
repeat(100, 105, '', '', '', '30');
record(100, '48', '', '', '30');
record(105, '', '', '48', '30');
record(106, '48', '36.9', '48.3', '31.6');

record(107, '54.9', '30', '54.3', '35.11');
record(108, '54.3', '30', '54.1', '30');
record(109, '54.1', '34', '54', '31.7');
record(110, '71.6', '41.6', '71.3', '42.6');
record(111, '71.9', '40', '71.6', '40');
record(112, '72', '40', '71.9', '40');
record(113, '72.3', '40', '72', '40');
record(114, '72.6', '40', '72.3', '39.3');

export function getPlotMeasurements(plot) {
  return measurements.get(plot);
}

export function formatPlotMeasurement(value) {
  if (!value) return 'Not labelled';
  const [feet, inches] = value.split('.');
  return inches ? `${feet} ft ${inches} in` : `${feet} ft`;
}

// Interior plots in these straight strips share the depth marked at the ends.
// Use it only when neither edge on that axis has a printed length for the plot.
function getStripDepth(plot) {
  const strips = [
    [2, 6, '48'], [9, 18, '50'], [21, 30, '50'],
    [39, 47, '48'], [50, 58, '48'], [61, 69, '48'],
    [72, 79, '48'], [82, 89, '48'], [92, 97, '48'], [100, 105, '48']
  ];
  return strips.find(([first, last]) => plot >= first && plot <= last)?.[2];
}

function toInches(value) {
  const [feet, inches = 0] = value.split('.');
  return Number(feet) * 12 + Number(inches);
}

function summarizeAxis(first, second, stripDepth) {
  const printed = [first, second].filter(Boolean);
  const values = printed.length ? printed : [stripDepth];
  const ordered = [...values].sort((a, b) => toInches(a) - toInches(b));
  const [shortest] = ordered;
  const longest = ordered.at(-1);
  return {
    display: shortest === longest
      ? formatPlotMeasurement(shortest)
      : `${formatPlotMeasurement(shortest)}–${formatPlotMeasurement(longest)}`,
    averageFeet: values.reduce((sum, value) => sum + toInches(value), 0) / (values.length * 12),
    confirmedEqual: printed.length === 2 && shortest === longest,
    fromStrip: printed.length === 0
  };
}

export function getPlotSize(plot, front) {
  const { North, East, South, West } = getPlotMeasurements(plot);
  const acrossEastWest = summarizeAxis(North, South, getStripDepth(plot));
  const acrossNorthSouth = summarizeAxis(East, West);
  const [width, depth] = front === 'North' || front === 'South'
    ? [acrossEastWest, acrossNorthSouth]
    : [acrossNorthSouth, acrossEastWest];

  return {
    width: width.display,
    depth: depth.display,
    squareFeet: Math.round(width.averageFeet * depth.averageFeet),
    estimated: !width.confirmedEqual || !depth.confirmedEqual,
    usedStripDepth: width.fromStrip || depth.fromStrip
  };
}
