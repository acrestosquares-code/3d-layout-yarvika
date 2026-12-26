import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {serve} from '../worker.js';

const origin='https://layout.example.test';
const testPin='2841'; // Test-only PIN; the production PIN is a server secret.
function environment(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(readFileSync(new URL('../drizzle/0000_layout_pin.sql',import.meta.url),'utf8'));
 const db={
  prepare(sql){
   const statement=sqlite.prepare(sql);
   return {bind(...values){return {first:async()=>statement.get(...values),run:async()=>statement.run(...values)}}};
  },
  batch:async statements=>Promise.all(statements.map(s=>s.run()))
 };
 return {DB:db,LAYOUT_ACCESS_PIN:testPin,ASSETS:{fetch:async()=>new Response('protected map asset')}};
}
function request(path,headers={}){return new Request(origin+path,{headers});}
function submit(pin,ip='203.0.113.10',from=origin){
 return new Request(origin+'/unlock',{method:'POST',headers:{origin:from,'Content-Type':'application/x-www-form-urlencoded','cf-connecting-ip':ip},body:new URLSearchParams({pin})});
}
test('unauthenticated requests see PIN form; asset and inventory are not public',async()=>{
 const env=environment();
 const r=await serve(request('/'),env);assert.equal(r.status,200);const page=await r.text();
 assert.match(page,/Enter access PIN/);assert.ok(!page.includes(testPin));assert.equal(r.headers.get('cache-control'),'private, no-store');
 assert.equal((await serve(request('/app.js'),env)).status,401);assert.equal((await serve(request('/api/plot-status'),env)).status,401);
 assert.equal((await serve(request('/'),{...env,LAYOUT_ACCESS_PIN:undefined})).status,503);
});
test('valid PIN creates secure session, which gates assets, and logout revokes it',async()=>{
 const env=environment();
 const login=await serve(submit(testPin),env);
 assert.equal(login.status,303);const cookie=login.headers.get('set-cookie');
 assert.match(cookie,/Secure; HttpOnly; SameSite=Strict/);
 const session=cookie.split(';')[0];
 assert.equal(await (await serve(request('/app.js',{cookie:session}),env)).text(),'protected map asset');
 assert.equal((await serve(request('/app.js',{cookie:session}),{...env,LAYOUT_ACCESS_PIN:'8271'})).status,401);
 const logout=await serve(new Request(origin+'/logout',{method:'POST',headers:{origin,cookie:session}}),env);
 assert.equal(logout.status,303);assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
 assert.equal((await serve(request('/app.js',{cookie:session}),env)).status,401);
});
test('wrong PIN and cross-origin login fail; sixth attempt locked even with correct PIN',async()=>{
 const env=environment();
 assert.equal((await serve(submit(testPin,'203.0.113.10','https://other.example'),env)).status,403);
 for(let i=0;i<5;i++)assert.equal((await serve(submit('0000'),env)).status,401);
 assert.equal((await serve(submit(testPin),env)).status,429);
 assert.equal((await serve(submit(testPin,'203.0.113.11'),env)).status,303);
});
