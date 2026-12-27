import type {Calendar} from './types.js';

// Local CLI only. The caller must intentionally select the GitLab origin.
// Never forward credentials across redirects. Events are not commit counts.
export async function gitlabEvents(origin:string,token:string,year:number,fetcher:typeof fetch=fetch):Promise<{username:string;calendar:Calendar}>{
 const url=new URL(origin);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('GitLab instance must be an HTTPS origin');
 if(!token||/[\r\n]/.test(token))throw Error('Set GITLAB_TOKEN to a read_user or api token');
 if(!Number.isInteger(year)||year<2007||year>9999)throw Error('Invalid year');
 const headers={Authorization:'Bearer '+token,Accept:'application/json'};
 async function get(path:string){
  const r=await fetcher(new URL('/api/v4/'+path,url),{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('GitLab API request failed ('+r.status+')');
  const body=await r.text();if(body.length>2_000_000)throw Error('GitLab API response too large');
  return {value:JSON.parse(body),next:r.headers.get('x-next-page')};
 }
 const user=await get('user');const username=user.value?.username;
 if(typeof username!=='string'||!username||username.length>255)throw Error('Invalid GitLab account response');
 const counts=new Map<string,number>();const seen=new Set<number>();
 const previous=String(year-1)+'-12-31',following=String(year+1)+'-01-01';
 for(let page=1;page<=100;page++){
  const params=new URLSearchParams({after:previous,before:following,per_page:'100',page:String(page),sort:'asc'});
  const {value,next}=await get('events?'+params);
  if(!Array.isArray(value)||value.length>100)throw Error('Invalid GitLab events response');
  for(const e of value){
   if(!Number.isSafeInteger(e?.id)||typeof e.created_at!=='string'||!Number.isFinite(Date.parse(e.created_at)))throw Error('Invalid GitLab event');
   if(seen.has(e.id))continue;seen.add(e.id);
   const day=new Date(e.created_at).toISOString().slice(0,10);if(day.startsWith(year+'-'))counts.set(day,(counts.get(day)??0)+1);
  }
  if(next===String(page+1))continue;
  if(next&&next!==String(page+1))throw Error('Unexpected GitLab pagination');
  if(value.length===100&&next===null)throw Error('GitLab pagination unavailable; refusing incomplete calendar');
  return {username,calendar:{year,days:[...counts].sort(([a],[b])=>a.localeCompare(b))}};
 }
 throw Error('GitLab event limit exceeded; refusing incomplete calendar');
}
