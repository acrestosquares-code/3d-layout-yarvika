import {timingSafeEqual} from 'node:crypto';
const send=(res,status,body)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');return res.status(status).json(body)};
const key='yarvika:inventory:sold-plots';
function authorize(code){const secret=process.env.PLOT_ADMIN_CODE;if(typeof code!=='string'||!secret||secret.length<16)return false;const a=Buffer.from(code),b=Buffer.from(secret);return a.length===b.length&&timingSafeEqual(a,b);}
async function redis(...command){
 const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;
 if(!url||!token)throw Error('Database not configured');
 const response=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store'});
 const body=await response.json();if(!response.ok||body.error)throw Error('Database request failed');return body.result;
}
async function state(){const members=await redis('SMEMBERS',key);return {soldPlots:members.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=114).sort((a,b)=>a-b),canEdit:false,supportsCode:typeof process.env.PLOT_ADMIN_CODE==='string'&&process.env.PLOT_ADMIN_CODE.length>=16};}
export default async function handler(req,res){
 try{
  if(req.method==='GET')return send(res,200,await state());
  if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Method not allowed.'});}
  const site=req.headers['sec-fetch-site'];if(site&&site!=='same-origin'&&site!=='none')return send(res,403,{error:'Cross-site changes are not allowed.'});
  if(!req.headers['content-type']?.startsWith('application/json'))return send(res,415,{error:'JSON required.'});
  let body=req.body;if(typeof body==='string'){if(body.length>4096)return send(res,413,{error:'Request too large.'});try{body=JSON.parse(body)}catch{return send(res,400,{error:'Invalid request.'});}}
  const {plot,sold,code}=body||{};if(!authorize(code))return send(res,403,{error:'Administrator code incorrect or not configured.'});
  if(!Number.isInteger(plot)||plot<1||plot>114||typeof sold!=='boolean')return send(res,400,{error:'Choose a valid plot and status.'});
  await redis(sold?'SADD':'SREM',key,String(plot));return send(res,200,await state());
 }catch{return send(res,503,{error:'Inventory is temporarily unavailable. Please try again.'});}
}
