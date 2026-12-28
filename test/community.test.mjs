import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import policy from '../registry/community-policy.cjs';
import {compile} from '../dist/index.js';
import {buildCommunity} from '../registry/publish-community.mjs';
const sample=JSON.parse(readFileSync(new URL('../registry/community/community-night-shift.json',import.meta.url)));
const compiler={compile};
test('community catalog compiles, preserves attribution, and sorts stable IDs',()=>{
 const next={...sample,id:'community-alpha'};
 const result=policy.catalog([sample,next],compiler);
 assert.deepEqual(result.templates.map(t=>t.id),['community-alpha','community-night-shift']);
 assert.equal(result.templates[1].author,'twansolo');
 assert.equal(JSON.parse(buildCommunity()).templates.length>=1,true);
});
test('community policy rejects reserved IDs, collisions, non-MIT, links, personal identity and unknown fields',()=>{
 const alter=fn=>{const entry=structuredClone(sample);fn(entry);return entry;};
 for(const bad of [
  alter(t=>t.id='matrix'),alter(t=>t.id='community-../../oops'),alter(t=>t.license='proprietary'),
  alter(t=>t.author='bad user'),alter(t=>t.document.identity.github='twansolo'),
  alter(t=>t.document.identity.name='Ethan'),alter(t=>t.title='<script>'),
  alter(t=>t.document.components.push({type:'links',links:[{label:'Visit',url:'https://example.com'}]})),
  alter(t=>t.document.components.push({type:'text',text:'https://example.com'})),
  alter(t=>t.extra='unsafe'),alter(t=>t.document.components[0].type='script')
 ]) assert.throws(()=>policy.validate(bad,compiler));
 assert.throws(()=>policy.catalog([sample,sample],compiler),/Duplicate/);
});
test('publication rejects mismatching filenames and non-JSON files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'art-community-'));
 try{writeFileSync(join(dir,'community-wrong.json'),JSON.stringify(sample));assert.throws(()=>buildCommunity(dir),/Filename/);
 writeFileSync(join(dir,'bad.txt'),'bad');assert.throws(()=>buildCommunity(dir),/Unexpected/);}
 finally{rmSync(dir,{recursive:true,force:true});}
});

test('remix catalog preserves direct source credit and rejects unknown parents or cycles',()=>{
 const parent={...sample,id:'community-parent'};
 const child={...sample,id:'community-child',remixOf:parent.id};
 assert.equal(policy.catalog([parent,child],compiler).templates.find(t=>t.id===child.id).remixOf,parent.id);
 assert.throws(()=>policy.catalog([child],compiler),/Unknown remix parent/);
 assert.throws(()=>policy.catalog([{...parent,remixOf:child.id},child],compiler),/Cyclic/);
 assert.throws(()=>policy.validate({...child,remixOf:child.id},compiler),/Remix parent/);
});
