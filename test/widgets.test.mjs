import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,serialize} from '../dist/index.js';
import policy from '../registry/community-policy.cjs';
const doc={format:'readme-art',version:'0.6',theme:'terminal',experience:{preset:'terminal',layout:'dashboard'},identity:{github:'octocat'},components:[
 {type:'identity'},{type:'banner',heading:'Build in public',subtitle:'Make useful things'},
 {type:'stack',items:['Go','TypeScript']},{type:'badges',items:['Open source']},
 {type:'projects',items:[{name:'Compiler',provider:'github',repo:'octocat/compiler',description:'Open source CLI'},{name:'Tools',provider:'gitlab',repo:'example/group/tools',description:'Utilities'}]},
 {type:'timeline',items:[{date:'2026-12',title:'First release',description:'Published project'}]},
 {type:'status',items:[{label:'Compiler',state:'active'}]}]};
test('all widget types compile in both layouts with full Markdown',()=>{
 for(const layout of ['dashboard','stacked']){
  const {svg,markdown}=compile(serialize({...doc,experience:{...doc.experience,layout}}));
  for(const word of ['Build in public','TypeScript','Open source','FEATURED PROJECTS','First release','ACTIVE'])assert.ok(svg.includes(word),word);
  assert.match(markdown,/https:\/\/github.com\/octocat\/compiler/);assert.match(markdown,/https:\/\/gitlab.com\/example\/group\/tools/);assert.match(markdown,/self-described/);assert.match(markdown,/self-reported/);
 }
});
test('widgets reject legacy formats, repository traversal, invalid state, invalid date and unknown fields',()=>{
 assert.throws(()=>serialize({...doc,version:'0.5'}),/widgets require/);
 const {experience,...noExperience}=doc;assert.throws(()=>serialize(noExperience),/widgets require/);
 const replace=(type,value)=>({...doc,components:doc.components.map(c=>c.type===type?value:c)});
 for(const v of ['octocat/../tools','https://evil.test/a','a/b/c'])assert.throws(()=>serialize(replace('projects',{type:'projects',items:[{name:'Bad',provider:'github',repo:v,description:'bad'}]})));
 assert.throws(()=>serialize(replace('status',{type:'status',items:[{label:'Project',state:'verified'}]})));
 assert.throws(()=>serialize(replace('timeline',{type:'timeline',items:[{date:'2026-13',title:'Invalid',description:'Invalid'}]})));
 assert.throws(()=>serialize(replace('banner',{type:'banner',heading:'Test',subtitle:'Safe',css:'evil'})));
 const escaped=compile(serialize(replace('banner',{type:'banner',heading:'<script>hi</script>',subtitle:'Safe'})));
 assert.doesNotMatch(escaped.svg,/<script>/);assert.match(escaped.svg,/&lt;script&gt;/);
});
test('community widget templates require reusable link-free content',()=>{
 const entry={id:'community-widgets-test',title:'Widget design',description:'Example design',author:'octocat',category:'Profile',license:'MIT',document:{...doc,components:doc.components.filter(c=>c.type!=='projects')}};
 assert.equal(policy.catalog([entry],{compile}).artVersion,'0.6');assert.throws(()=>policy.validate({...entry,document:doc},{compile}));
 assert.throws(()=>policy.validate({...entry,document:{...entry.document,components:[{type:'identity'},{type:'stack',items:['https://evil.test']}]}},{compile}));
});
