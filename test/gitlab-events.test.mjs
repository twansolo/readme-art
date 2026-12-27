import test from 'node:test';
import assert from 'node:assert/strict';
import {gitlabEvents} from '../src/gitlab.ts';
test('authenticated GitLab event export counts unique UTC days and blocks redirects',async()=>{
 const calls=[];
 const result=await gitlabEvents('https://gitlab.example.com','test-token',2026,async(url,options)=>{
  calls.push(String(url));assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer test-token');
  if(url.pathname.endsWith('/user'))return Response.json({username:'dev'});
  return Response.json([{id:1,created_at:'2026-01-01T11:00:00Z'},{id:1,created_at:'2026-01-01T11:00:00Z'},{id:2,created_at:'2026-01-01T15:00:00Z'},{id:3,created_at:'2025-12-31T23:00:00Z'}]);
 });
 assert.equal(result.username,'dev');assert.deepEqual(result.calendar,{year:2026,days:[['2026-01-01',2]]});assert.equal(calls.length,2);
 await assert.rejects(gitlabEvents('http://gitlab.example.com','token',2026),/HTTPS origin/);
 await assert.rejects(gitlabEvents('https://gitlab.com','',2026),/GITLAB_TOKEN/);
 await assert.rejects(gitlabEvents('https://gitlab.com','token',2026,async()=>new Response('',{status:403})),/403/);
});
test('pagination is bounded and errors do not return misleading partial data',async()=>{
 let pages=0;const result=await gitlabEvents('https://gitlab.com','token',2026,async(url)=>{
 if(url.pathname.endsWith('/user'))return Response.json({username:'dev'});
 pages++;return Response.json([{id:pages,created_at:'2026-04-01T00:00:00Z'}],{headers:{'x-next-page':pages===1?'2':''}});
 });
 assert.equal(pages,2);assert.deepEqual(result.calendar.days,[['2026-04-01',2]]);
 await assert.rejects(gitlabEvents('https://gitlab.com','token',2026,async(url)=>url.pathname.endsWith('/user')?Response.json({username:'dev'}):Response.json([],{headers:{'x-next-page':'99'}})),/pagination/);
});
