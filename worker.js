// The Site access boundary protects this entire private app. CRM credentials
// never leave the server. No browser or public endpoint can write inventory.
const CRM_URL='https://crm.acrestosquares.com/api/public/yarvika/availability';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
function json(data,status=200){return Response.json(data,{status,headers});}
export async function serve(request,env){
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
  if(!env.ASSETS)return new Response('Layout unavailable',{status:503,headers});
  const asset=await env.ASSETS.fetch(request);
  const output=new Response(asset.body,asset);
  output.headers.set('X-Robots-Tag','noindex, nofollow');
  output.headers.set('Cache-Control','private, no-store');
  return output;
}
export default {fetch:serve};
