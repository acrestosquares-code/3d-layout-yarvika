// A2S CRM is the sole source of truth for the Yarvika layout.
export const AVAILABILITY_URL = '/api/plot-status';
export const STATUS_LABELS = Object.freeze({available:'Available',booked:'Booked / Reserved',sold:'Sold',unconfirmed:'Status unconfirmed'});
export const REFRESH_MS = 30000;

export function parseAvailability(payload) {
  if (payload?.project !== 'yarvika' || payload.total !== 114 || !Array.isArray(payload.plots) || payload.plots.length !== 114) throw Error('Invalid inventory response');
  const map = new Map();
  for (const plot of payload.plots) {
    if (!Number.isInteger(plot?.number) || plot.number < 1 || plot.number > 114 || !Object.hasOwn(STATUS_LABELS,plot.status) || map.has(plot.number)) throw Error('Invalid plot status');
    map.set(plot.number,plot.status);
  }
  return map;
}
export function visibleStatus(map, number, stale=false) {
  const status = map.get(number) || 'unconfirmed';
  // Never continue to advertise availability when the CRM is unreachable.
  return stale && status === 'available' ? 'unconfirmed' : status;
}
export async function fetchAvailability(signal) {
  const res = await fetch(AVAILABILITY_URL,{cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'},signal});
  if (!res.ok) throw Error('CRM availability unavailable');
  return parseAvailability(await res.json());
}
