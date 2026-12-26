import {getPlotMeasurements, getPlotSize, formatPlotMeasurement} from './plot-measurements.js';
import {getPlotBoundaries} from './plot-boundaries.js';

// Acres to Squares conversion supplied for YARVIKA.
export const SQFT_PER_AKKANAM = 36;
const number = new Intl.NumberFormat('en-IN', {maximumFractionDigits:2});

export function getPlotDetails(plotNumber){
  const n = Number(plotNumber);
  if(!Number.isInteger(n)||n<1||n>114)return null;
  const {sides,roadSides}=getPlotBoundaries(n);
  const facing=roadSides[0];
  const size=getPlotSize(n,facing);
  const measurements=getPlotMeasurements(n);
  return {
    number:n,
    squareFeet:size.squareFeet,
    akkanams:size.squareFeet/SQFT_PER_AKKANAM,
    facing,
    roadSides,
    roads:roadSides.map(direction=>({direction,feature:sides[direction]})),
    width:size.width,
    depth:size.depth,
    estimated:size.estimated,
    usedStripDepth:size.usedStripDepth,
    edgeLengths:Object.fromEntries(Object.entries(measurements).map(([direction,value])=>[direction,formatPlotMeasurement(value)]))
  };
}
export function formatArea(value){return number.format(value);}
