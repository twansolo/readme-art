import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=name=>readFileSync(new URL('../browser-extension/extension/'+name,import.meta.url),'utf8');
async function popup(saved) {
 const elements=new Map(),writes=[];
 function element(id){if(!elements.has(id))elements.set(id,{hidden:false,disabled:true,value:'',checked:false,textContent:'',append(){},style:{setProperty(){}},events:{},addEventListener(k,fn){this.events[k]=fn}});return elements.get(id)}
 const buttons=['github','gitlab'].map(provider=>Object.assign(element('start-'+provider),{dataset:{startProvider:provider}}));
 const context=vm.createContext({URL,structuredClone,document:{getElementById:element,createElement:()=>({}),querySelectorAll:()=>buttons},chrome:{storage:{local:{get:async key=>saved===undefined?{}:{[key]:saved},set:async data=>writes.push(data)}}}});
 vm.runInContext(source('shared.js'),context);
 vm.runInContext(source('popup.js'),context);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));await tick();
 return {element,writes,click:async id=>{element(id).events.click();await tick()},key:context.ReadmeArtEverywhere.storageKey};
}
test('fresh install is disabled, no automatic preference writes, and starts one provider only',async()=>{
 const p=await popup();
 assert.equal(p.element('first-run').hidden,false);assert.equal(p.writes.length,0);
 assert.equal(p.element('github-enabled').checked,false);assert.equal(p.element('gitlab-enabled').checked,false);
 await p.click('start-gitlab');
 assert.equal(p.element('first-run').hidden,true);assert.equal(p.writes.length,1);
 assert.equal(p.writes[0][p.key].gitlab.enabled,true);assert.equal(p.writes[0][p.key].github.enabled,false);
});
test('maybe later persists disabled choices and prevents nagging on reopen',async()=>{
 const p=await popup();await p.click('skip-welcome');
 const saved=p.writes[0][p.key];assert.equal(saved.github.enabled,false);assert.equal(saved.gitlab.enabled,false);
 const next=await popup(saved);assert.equal(next.element('first-run').hidden,true);assert.equal(next.writes.length,0);
});
test('returning users retain their existing provider and preset choices',async()=>{
 const p=await popup({github:{enabled:true,theme:'paper',repositoryThemes:true},gitlab:{enabled:false,theme:'deco'}});
 assert.equal(p.element('first-run').hidden,true);assert.equal(p.element('github-enabled').checked,true);
 assert.equal(p.element('github-theme').value,'paper');assert.equal(p.element('github-repositories').checked,true);assert.equal(p.element('gitlab-theme').value,'deco');assert.equal(p.writes.length,0);
});

test('popup asks by default, preserves never permission and clears choices separately',async()=>{
 const p=await popup({github:{enabled:true,followProfile:true},gitlab:{enabled:true,followProfile:false}});
 assert.equal(p.element('github-follow').value,'ask');
 assert.equal(p.element('gitlab-follow').value,'personal');
 await p.click('clear-profile-choices');
 assert.deepEqual(JSON.parse(JSON.stringify(p.writes[0])),{'artEverywhere.profileChoices.v1':{}});
});
