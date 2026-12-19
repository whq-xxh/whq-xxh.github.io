const origin='https://whq-xxh.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store','Vary':'Origin'};
function source(host){
  if(!host)return 'Direct / unknown';
  if(host==='whq-xxh.github.io')return 'This site';
  if(/^scholar\.google\./.test(host))return 'Google Scholar';
  if(/^(www\.)?google\./.test(host))return 'Google';
  if(host==='github.com')return 'GitHub';
  return 'Other sites';
}
export default {
 async fetch(req,{DB,BACKUP_KEY}){
  const path=new URL(req.url).pathname;
  if(path==='/' && req.method==='GET'){
    await DB.prepare('SELECT hits FROM totals LIMIT 1').all();
    return new Response('Visitor service ready. Your Worker URL is '+new URL(req.url).origin+'\n',{headers:{'Content-Type':'text/plain; charset=UTF-8','Cache-Control':'no-store'}});
  }
  if(path==='/export' && req.method==='GET' && BACKUP_KEY && req.headers.get('Authorization')==='Bearer '+BACKUP_KEY){
    const {results}=await DB.prepare('SELECT kind,bucket,hits FROM totals ORDER BY kind,bucket').all();
    return Response.json({version:1,rows:results},{headers:{'Cache-Control':'no-store'}});
  }
  const write=path==='/view'&&req.method==='POST';
  if(!write&&!(path==='/stats'&&req.method==='GET'))return new Response(null,{status:404});
  if(req.headers.get('Origin')!==origin)return new Response(null,{status:403});
  const now=Date.now(),iso=new Date(now).toISOString(),days=Array.from({length:30},(_,i)=>new Date(now-(29-i)*86400000).toISOString().slice(0,10));
  const queries=[];
  function inc(kind,key){
    queries.push(DB.prepare('INSERT INTO totals(kind,bucket,hits) VALUES(?,?,1) ON CONFLICT(kind,bucket) DO UPDATE SET hits=hits+1').bind(kind,key));
  }
  if(write && !/bot|crawler|spider|headless|preview|lighthouse/i.test(req.headers.get('User-Agent')||'')){
    if(Number(req.headers.get('Content-Length')||0)>256)return new Response(null,{status:413,headers});
    const cf=req.cf||{};
    inc('day',iso.slice(0,10));
    inc('country',/^[A-Z]{2}$/.test(cf.country||'')?cf.country:'XX');
    inc('source',source((await req.text()).slice(0,255)));
    const lat=parseFloat(cf.latitude),lon=parseFloat(cf.longitude);
    if(Math.abs(lat)<=90&&Math.abs(lon)<=180)inc('area',[lat,lon].map(n=>Math.round(n/2)*2).join(','));
  }
  queries.push(...['country','source','area'].map(kind=>DB.prepare('SELECT bucket,hits FROM totals WHERE kind=? ORDER BY hits DESC LIMIT 800').bind(kind)),
               DB.prepare("SELECT bucket,hits FROM totals WHERE kind='day' AND bucket>=?").bind(days[0]));
  const [countries,sources,areas,history]=(await DB.batch(queries)).slice(-4).map(q=>q.results.map(r=>[r.bucket,r.hits]));
  const perDay=new Map(history);
  return Response.json({asOf:iso,total:countries.reduce((s,x)=>s+x[1],0),countries,sources,
    points:areas.map(([key,n])=>[...key.split(',').map(Number),n]),
    days:days.map(day=>[day,perDay.get(day)||0])},{headers});
 }
};
