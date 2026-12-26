import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAvailability,visibleStatus,STATUS_LABELS} from '../availability.js';
const payload=()=>({project:'yarvika',total:114,plots:Array.from({length:114},(_,i)=>({number:i+1,status:'unconfirmed'}))});
test('booked, sold and available match exact plot numbers',()=>{
 const data=payload();data.plots[47].status='booked';data.plots[65].status='sold';data.plots[113].status='available';
 const map=parseAvailability(data);
 assert.equal(visibleStatus(map,48),'booked');assert.equal(visibleStatus(map,66),'sold');assert.equal(visibleStatus(map,114),'available');assert.equal(STATUS_LABELS.booked,'Booked / Reserved');
 data.plots[47].status='sold';assert.equal(visibleStatus(parseAvailability(data),48),'sold');
});
test('feed missing plots, duplicates, wrong project and invalid status rejected',()=>{
 const bad=payload();bad.plots[0].number=2;assert.throws(()=>parseAvailability(bad));
 const wrong=payload();wrong.project='other';assert.throws(()=>parseAvailability(wrong));
 const missing=payload();missing.plots.pop();assert.throws(()=>parseAvailability(missing));
 const invalid=payload();invalid.plots[0].status='unknown';assert.throws(()=>parseAvailability(invalid));
});
test('network failure never presents a stale available plot as confirmed',()=>{
 const data=payload();data.plots[0].status='available';data.plots[1].status='booked';data.plots[2].status='sold';
 const map=parseAvailability(data);
 assert.equal(visibleStatus(map,1,true),'unconfirmed');assert.equal(visibleStatus(map,2,true),'booked');assert.equal(visibleStatus(map,3,true),'sold');
});

import {serveAuthorized as serve} from '../worker.js';
test('private proxy sends server secret only to CRM and rejects writes',async()=>{
 const original=globalThis.fetch;
 const secret='test-only-secret-minimum-length-for-local-checks';
 globalThis.fetch=async (url,options)=>{
   assert.equal(new URL(url).hostname,'crm.acrestosquares.com');
   assert.equal(options.headers.Authorization,'Bearer '+secret);
   return Response.json(payload());
 };
 try{
  const url='https://layout.example.test/api/plot-status';
  const response=await serve(new Request(url),{PLOT_AVAILABILITY_KEY:secret});
  assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.plots.length,114);assert.equal(JSON.stringify(data).includes(secret),false);
  assert.equal((await serve(new Request(url,{method:'POST'}),{PLOT_AVAILABILITY_KEY:secret})).status,405);
  assert.equal((await serve(new Request(url),{})).status,503);
 }finally{globalThis.fetch=original;}
});
