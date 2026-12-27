import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,serialize,EXPERIENCE_THEMES,hostedAsset} from '../dist/index.js';
const base={format:'readme-art',version:'0.4',theme:'midnight',identity:{github:'octocat',name:'<script> & Developer',title:'A developer'},components:[{type:'identity'},{type:'contribution-art',style:'matrix',palette:'terminal',year:'live'},{type:'text',text:'Accessible bio'}]};
test('five themes render distinctive safe SVGs and accessible Markdown',()=>{
 const outputs=new Set()
 for(const preset of EXPERIENCE_THEMES)for(const layout of ['dashboard','stacked']){
  const doc={...base,experience:{preset,layout}};
  const r=compile(serialize(doc),{contributionAsset:hostedAsset,calendar:{year:2026,days:[['2026-01-01',2]]}});
  assert.match(r.markdown,/\.\/art\.svg/);assert.match(r.markdown,/api\/readme/);assert.match(r.markdown,/Accessible bio/);assert.match(r.svg,/2 contributions/);assert.doesNotMatch(r.svg,/<script>/);outputs.add(r.svg);
 }
 assert.equal(outputs.size,10);
 assert.throws(()=>serialize({...base,version:'0.3',experience:{preset:'deco',layout:'dashboard'}}));
 assert.throws(()=>serialize({...base,identity:{repository:'a/b'},experience:{preset:'deco',layout:'dashboard'}}));
 assert.throws(()=>serialize({...base,experience:{preset:'<script>',layout:'dashboard'}}));
 const gl=compile(serialize({...base,identity:{gitlab:'example-dev'},experience:{preset:'deco',layout:'dashboard'}}));
 assert.match(gl.markdown,/gitlab.com\/example-dev/);assert.match(gl.svg,/Calendar not supplied/);
});
