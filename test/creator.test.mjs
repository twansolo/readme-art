import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,serialize,hostedAsset} from '../dist/index.js';
import policy from '../registry/community-policy.cjs';
const custom={background:'#081410',panel:'#10251c',text:'#d5f8dc',accent:'#8bff9f',border:'#2e7c60',font:'mono',radius:12};
const doc={format:'readme-art',version:'0.5',theme:'terminal',experience:{preset:'terminal',layout:'dashboard',custom},identity:{github:'octocat'},components:[{type:'text',text:'Building in public'},{type:'identity'},{type:'links',links:[{label:'Docs',url:'https://example.com'}]},{type:'contribution-art',style:'matrix',palette:'terminal',year:'live'}]};
test('custom colors, safe typography, order, layout and accessible Markdown',()=>{
 const r=compile(serialize(doc),{contributionAsset:hostedAsset});
 assert.match(r.svg,/#8bff9f/);assert.match(r.svg,/rx="12"/);assert.ok(r.svg.indexOf('Building in public')<r.svg.indexOf('@octocat'));
 assert.ok(r.markdown.indexOf('Building in public')<r.markdown.indexOf('./art.svg'));assert.match(r.markdown,/https:\/\/example.com/);
 assert.notEqual(r.svg,compile(serialize({...doc,experience:{...doc.experience,layout:'stacked'}})).svg);
 for(const patch of [{background:'url(javascript:alert(1))'},{font:'url(evil)'},{radius:25},{text:'red'},{accent:'#123'}])assert.throws(()=>serialize({...doc,experience:{...doc.experience,custom:{...custom,...patch}}}));
 assert.throws(()=>serialize({...doc,version:'0.4'}));
});
test('community accepts reusable custom themes, rejects links and personal details',()=>{
 const entry={id:'community-test-theme',title:'Theme',description:'A custom experience',author:'octocat',category:'Profile',license:'MIT',document:{...doc,components:doc.components.filter(c=>c.type!=='links')}};
 assert.match(policy.validate(entry,{compile}).svg,/#8bff9f/);
 assert.equal(policy.catalog([entry],{compile}).artVersion,'0.5');
 assert.throws(()=>policy.validate({...entry,document:doc},{compile}));
 assert.throws(()=>policy.validate({...entry,document:{...entry.document,identity:{github:'octocat',name:'Private Name'}}},{compile}));
});
