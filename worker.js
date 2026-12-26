// The PIN gate protects this entire app, including static assets and CRM availability.
// CRM credentials never leave the server; the layout cannot write inventory.
const privateAssets=/*__PRIVATE_MAP_ASSETS__*/ null;
const CRM_URL='https://crm.acrestosquares.com/api/public/yarvika/availability';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
function json(data,status=200){return Response.json(data,{status,headers});}
export async function serveAuthorized(request,env){
  const path=new URL(request.url).pathname;
  if(path==='/api/plot-status'){
    if(request.method!=='GET')return json({error:'Inventory is read-only'},405);
    if(typeof env.PLOT_AVAILABILITY_KEY!=='string'||env.PLOT_AVAILABILITY_KEY.length<32)return json({error:'Inventory unavailable'},503);
    try{
      const response=await fetch(CRM_URL,{headers:{Authorization:'Bearer '+env.PLOT_AVAILABILITY_KEY,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error('CRM unavailable');
      const data=await response.json();
      if(data?.project!=='yarvika'||data.total!==114||!Array.isArray(data.plots)||data.plots.length!==114)throw Error('Invalid inventory');
      const seen=new Set();
      const plots=data.plots.map(p=>{
        if(!Number.isInteger(p.number)||p.number<1||p.number>114||seen.has(p.number)||!['available','booked','sold','unconfirmed'].includes(p.status))throw Error('Invalid plot');
        seen.add(p.number);return {number:p.number,status:p.status};
      });
      return json({project:'yarvika',total:114,plots});
    }catch{return json({error:'CRM availability unavailable'},503);}
  }
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405,headers});
  // Built map assets are embedded in the Worker, not in the hosting platform's
  // independently served public static directory. Every byte passes the PIN gate.
  if(privateAssets){
    const name=path==='/'?'index.html':decodeURIComponent(path.slice(1));
    if(!Object.hasOwn(privateAssets,name))return new Response('Not found',{status:404,headers});
    const asset=privateAssets[name];
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),{headers:{...headers,'Content-Type':asset.type}});
  }
  // Used only by the local test harness; the production bundle embeds assets.
  if(!env.ASSETS)return new Response('Layout unavailable',{status:503,headers});
  const asset=await env.ASSETS.fetch(request);
  const output=new Response(asset.body,asset);
  output.headers.set('X-Robots-Tag','noindex, nofollow');
  output.headers.set('Cache-Control','private, no-store');
  return output;
}


const COOKIE='__Host-a2s_layout_access';
const SESSION_MS=8*60*60*1000;
const WINDOW_MS=15*60*1000;
const pinValid=pin=>typeof pin==='string'&&/^\d{4}$/.test(pin);
const bytesHex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
async function hash(value){return bytesHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));}
function samePin(supplied,configured){
  if(!pinValid(supplied)||!pinValid(configured))return false;
  let diff=0;for(let i=0;i<4;i++)diff|=supplied.charCodeAt(i)^configured.charCodeAt(i);
  return diff===0;
}
function loginPage(message='',status=200){
  // Only fixed server-generated message strings are passed to this template.
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Yarvika 3D Layout · Access</title><style>
  *{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#2b6348,#0b251a 75%);color:#173d2b;font:16px system-ui,sans-serif;padding:20px}main{width:min(100%,400px);padding:36px 32px;background:#fffdf7;border-radius:22px;box-shadow:0 24px 70px #081b1266;text-align:center}b{display:block;font:bold 46px Georgia,serif;letter-spacing:-3px;color:#a78338}small{display:block;margin:2px 0 24px;font-size:11px;letter-spacing:2px;text-transform:uppercase}h1{font:600 28px Georgia,serif;margin:10px 0 8px}p{color:#5b7164;font-size:14px;line-height:1.5}label{display:block;text-align:left;margin:26px 0 8px;font-weight:650}input{width:100%;padding:14px;border:1px solid #c4d0c6;border-radius:10px;text-align:center;font:600 26px system-ui;letter-spacing:.6em;padding-left:1.2em;outline-color:#366f50}button{margin-top:16px;width:100%;border:0;border-radius:10px;background:#174a33;color:white;padding:14px;font:600 16px system-ui;cursor:pointer}button:focus-visible{outline:3px solid #c8a45c;outline-offset:2px}.error{color:#9a3040;margin:14px 0 0}
  </style></head><body><main><b>A2S</b><small>Acres to Squares</small><h1>Yarvika 3D Layout</h1><p>Sales team access</p><form method="post" action="/unlock"><label for="pin">Enter access PIN</label><input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" pattern="[0-9]{4}" minlength="4" maxlength="4" required autofocus><button type="submit">Open 3D layout</button></form>${message?'<p class="error" role="alert">'+message+'</p>':''}</main></body></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",'Referrer-Policy':'same-origin',...(status===429?{'Retry-After':'900'}:{})}});
}
function cookieValue(request){return (request.headers.get('cookie')||'').match(new RegExp('(?:^|;\\s*)'+COOKIE+'=([a-f0-9]{64})(?:;|$)'))?.[1]||'';}
function redirect(token=''){
 return new Response(null,{status:303,headers:{...headers,Location:'/', 'Set-Cookie':COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(token?SESSION_MS/1000:0)}});
}
async function recordAttempt(db,bucket,now){
 const result=await db.prepare(`INSERT INTO layout_pin_attempts(bucket,expires_at,attempts) VALUES(?,?,1)
  ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,
  expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts`)
 .bind(bucket,now+WINDOW_MS,now,now).first();
 return Number(result?.attempts??Infinity);
}
async function gate(request,env){
 const url=new URL(request.url),path=url.pathname,db=env.DB,pin=env.LAYOUT_ACCESS_PIN,now=Date.now();
 const deny=()=>json({error:'PIN required'},401);
 if(!db||!pinValid(pin))return json({error:'Layout access is temporarily unavailable'},503);
 const token=cookieValue(request);
 // Binding the hash to the configured PIN invalidates old sessions if the PIN changes.
 const tokenHash=token?await hash('yarvika-layout:'+url.hostname+':'+pin+':'+token):'';
 if(path==='/unlock'){
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin)return json({error:'Invalid login request'},403);
  if(!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(request.headers.get('content-length')||0)>128)return json({error:'Invalid login request'},400);
  const body=await request.text();if(body.length>128)return json({error:'Invalid login request'},400);
  await db.batch([db.prepare('DELETE FROM layout_pin_sessions WHERE expires_at<=?').bind(now),db.prepare('DELETE FROM layout_pin_attempts WHERE expires_at<=?').bind(now)]);
  const ip=await hash('yarvika-ip:'+(request.headers.get('cf-connecting-ip')||'unknown'));
  const attempts=await recordAttempt(db,ip,now);
  if(attempts>5)return loginPage('Too many attempts. Try again in 15 minutes.',429);
  // A second, shared ceiling limits distributed attempts against a four-digit PIN.
  const globalAttempts=await recordAttempt(db,'global',now);
  if(globalAttempts>80)return loginPage('Too many attempts. Try again in 15 minutes.',429);
  if(!samePin(new URLSearchParams(body).get('pin'),pin))return loginPage('Incorrect PIN. Please try again.',401);
  const fresh=bytesHex(crypto.getRandomValues(new Uint8Array(32)));
  const sessionHash=await hash('yarvika-layout:'+url.hostname+':'+pin+':'+fresh);
  await db.batch([db.prepare('INSERT INTO layout_pin_sessions(token_hash,expires_at) VALUES(?,?)').bind(sessionHash,now+SESSION_MS),db.prepare('DELETE FROM layout_pin_attempts WHERE bucket=?').bind(ip)]);
  return redirect(fresh);
 }
 if(path==='/logout'){
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin)return json({error:'Invalid logout request'},403);
  if(tokenHash)await db.prepare('DELETE FROM layout_pin_sessions WHERE token_hash=?').bind(tokenHash).run();
  return redirect();
 }
 if(!['GET','HEAD'].includes(request.method))return deny();
 const authorized=tokenHash&&await db.prepare('SELECT 1 AS valid FROM layout_pin_sessions WHERE token_hash=? AND expires_at>?').bind(tokenHash,now).first();
 if(!authorized){
  if(path==='/'||path==='/index.html')return loginPage();
  return deny();
 }
 return serveAuthorized(request,env);
}
export async function serve(request,env){try{return await gate(request,env)}catch{return json({error:'Layout access is temporarily unavailable'},503)}}
export default {fetch:serve};
