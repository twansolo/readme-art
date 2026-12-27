import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../dist/index.js';
const registry=JSON.parse(readFileSync(new URL('../registry/v1/index.json',import.meta.url),'utf8'));
test('official registry is versioned, unique and compiles all templates',()=>{
 assert.equal(registry.registryVersion,'1.0.0');
 assert.equal(registry.artVersion,'0.1');
 assert.equal(registry.license,'MIT');
 assert.ok(registry.templates.length>=16);
 const ids=new Set();
 for(const t of registry.templates){
   assert.match(t.id,/^[a-z][a-z0-9-]*$/);assert.ok(!ids.has(t.id));ids.add(t.id);
   assert.ok(t.title&&t.category&&t.description);
   assert.equal(t.document.identity.github,'octocat');
   const r=compile(JSON.stringify(t.document));
   assert.match(r.markdown,/GitHub/);
   assert.match(r.svg,/<svg/);
 }
 assert.equal(registry.starters.length,2);
 assert.ok(registry.starters.every(s=>/^https:\/\/github\.com\/twansolo\/readme-art-/.test(s.repository)));
});
