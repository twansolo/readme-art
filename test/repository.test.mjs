import test from 'node:test';
import assert from 'node:assert/strict';
import {compile,parse,serialize,hostedAsset} from '../dist/index.js';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const doc={format:'readme-art',version:'0.3',theme:'midnight',identity:{repository:'twansolo/readme-art'},components:[{type:'identity'},{type:'contribution-art',style:'blueprint',palette:'midnight',year:2025}]};
test('repository identity validates, compiles, uses repository metrics and URLs',()=>{
 const result=compile(serialize(doc),{calendar:{year:2025,days:[['2025-01-01',3]]},contributionAsset:hostedAsset});
 assert.match(result.markdown,/api\/repository\?repo=twansolo%2Freadme-art/);
 assert.match(result.markdown,/https:\/\/github.com\/twansolo\/readme-art/);
 assert.match(result.svg,/3 commits/);assert.doesNotMatch(result.svg,/3 contributions/);
 for(const identity of [{repository:'twansolo/..'},{repository:'https://example.com/x'},{repository:'twansolo/readme-art',github:'twansolo'}])assert.throws(()=>serialize({...doc,identity}));
 assert.throws(()=>serialize({...doc,version:'0.2'}));
});
test('CLI init supports repository mode without network access',()=>{
 const dir=mkdtempSync(join(tmpdir(),'art-repo-'));try{
  const cli=new URL('../dist/cli.cjs',import.meta.url).pathname;
  assert.equal(spawnSync(process.execPath,[cli,'init','--repo','twansolo/readme-art'],{cwd:dir}).status,0);
  assert.equal(parse(readFileSync(join(dir,'README.art'),'utf8')).identity.repository,'twansolo/readme-art');
  assert.notEqual(spawnSync(process.execPath,[cli,'init','--repo','twansolo/readme-art','--github','twansolo'],{cwd:dir}).status,0);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
