import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as art from '../dist/index.js';
const source=readFileSync(new URL('../examples/README.art',import.meta.url),'utf8');
const make=()=>art.parse(source);
test('YAML parse, JSON serialization, stable and versioned output',()=>{
 const d=make();assert.equal(d.version,'0.1');assert.deepEqual(art.parse(art.serialize(d)),d);
 assert.deepEqual(art.compile(source),art.compile(source));
 assert.match(art.compile(source).markdown,/\.\/art\.svg/);
 assert.match(art.compile(source).svg,/Calendar data not supplied/);
});
test('schema generated from validator',()=>assert.deepEqual(JSON.parse(readFileSync(new URL('../schema.json',import.meta.url))),art.schema));
test('host contribution resolver',()=>{
 const r=art.compile(source,{contributionAsset:(c,i)=>({image:'https://example.test/banner?user='+i.github+'&art='+c.style,href:'https://example.test/share',alt:'Art!'})});
 assert.match(r.markdown,/https:\/\/example.test\/banner\?user=octocat&art=summit/);
 assert.match(r.markdown,/https:\/\/example.test\/share/);
});
test('calendar data and fixed-year validation',()=>{
 const d=make();d.components[1].year=2024;
 const opts={calendar:{year:2024,days:[['2024-02-29',5],['2024-12-31',3]]}};
 assert.match(art.renderSvg(d,opts),/8 contributions/);
 assert.throws(()=>art.renderSvg(d,{calendar:{year:2023,days:[]}}),art.ArtError);
 for(const days of [[['2024-02-30',1]],[['2024-01-01',-1]],[['2024-01-01',1],['2024-01-01',2]]])assert.throws(()=>art.renderSvg(d,{calendar:{year:2024,days}}),art.ArtError);
});
test('reject invalid documents',()=>{
 for(const input of [source.replace('0.1','9.9'),source.replace('"0.1"','0.1'),source+'\nformat: readme-art',source+'\nunknown: yes',source.replace('theme: midnight','theme: &a midnight'),source.replace('theme: midnight','theme: !!str midnight'),source+'\n---\n{}', 'x'.repeat(32769)])assert.throws(()=>art.parse(input),art.ArtError);
 const d=make();d.components.push(d.components[1]);assert.throws(()=>art.validate(d),art.ArtError);
});
test('escape HTML and Markdown, reject malicious link and provider URLs',()=>{
 const d=make();d.identity.name='<script>alert(1)</script> [x]';
 assert.ok(!art.renderSvg(d).includes('<script>'));
 assert.ok(!art.renderMarkdown(d).includes('<script>'));
 for(const url of ['javascript:alert(1)','https://u:p@example.org','https://example.org/has space','https://example.org/<bad>','https://example.org/\\bad']){
  const n=make();n.components[3].links[0].url=url;assert.throws(()=>art.validate(n),art.ArtError);
 }
 assert.throws(()=>art.renderMarkdown(make(),{contributionAsset:()=>({image:'javascript:alert(1)'})}),art.ArtError);
});
test('CJS and browser parity',()=>{
 const require=createRequire(import.meta.url);
 assert.deepEqual(require('../dist/index.cjs').compile(source),art.compile(source));
 const context=vm.createContext({URL,TextEncoder});
 vm.runInContext(readFileSync(new URL('../dist/browser.js',import.meta.url),'utf8'),context);
 assert.equal(context.ReadmeART.compile(source).markdown,art.compile(source).markdown);
});
