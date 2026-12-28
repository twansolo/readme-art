import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../dist/index.js';
const registry=JSON.parse(readFileSync(new URL('../registry/v1/index.json',import.meta.url),'utf8'));
test('official registry is versioned, unique and compiles all templates',()=>{
 assert.equal(registry.registryVersion,'1.0.0');
 assert.equal(registry.artVersion,'0.5');
 assert.equal(registry.license,'MIT');
 assert.equal(registry.templates.length,26);
 assert.equal(registry.templates.filter(t=>t.category==='Artist Series').length,10);
 const ids=new Set();
 for(const t of registry.templates){
   assert.match(t.id,/^[a-z][a-z0-9-]*$/);assert.ok(!ids.has(t.id));ids.add(t.id);
   assert.ok(t.title&&t.category&&t.description);
   assert.equal(t.document.identity.github,'octocat');
   const r=compile(JSON.stringify(t.document));
   assert.match(r.markdown,/GitHub/);
   assert.match(r.svg,/<svg/);
   if(t.category==='Artist Series'){
     assert.equal(t.document.version,'0.5');
     assert.ok(r.svg.includes(t.document.experience.custom.background));
     const gitlab={...t.document,identity:{gitlab:'gitlab-example'}};
     assert.match(compile(JSON.stringify(gitlab)).markdown,/gitlab.com\/gitlab-example/);
   }
 }
 assert.equal(registry.starters.length,2);
 assert.ok(registry.starters.every(s=>/^https:\/\/github\.com\/twansolo\/readme-art-/.test(s.repository)));
});
