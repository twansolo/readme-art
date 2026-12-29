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
test('GitLab repository supports nested namespaces, fixed years, exclusive identity and CLI',()=>{
 const d={...doc,identity:{gitlabRepository:'group/subgroup/project'}};
 const r=compile(serialize(d),{contributionAsset:hostedAsset,calendar:{year:2025,days:[['2025-01-01',2]]}});
 assert.match(r.markdown,/repo=group%2Fsubgroup%2Fproject&art=blueprint&palette=midnight&provider=gitlab&year=2025/);
 assert.match(r.markdown,/https:\/\/gitlab.com\/group\/subgroup\/project/);
 assert.match(r.markdown,/GitLab repository/);assert.match(r.svg,/2 commits/);
 for(const path of ['group/../project','https://gitlab.com/a/b','group//project','group/%2e%2e/project'])assert.throws(()=>serialize({...d,identity:{gitlabRepository:path}}));
 assert.throws(()=>serialize({...d,version:'0.2'}));
 assert.throws(()=>serialize({...d,identity:{gitlabRepository:'a/b',repository:'a/b'}}));
 const dir=mkdtempSync(join(tmpdir(),'art-gitlab-repo-'));try{
  const cli=new URL('../dist/cli.cjs',import.meta.url).pathname;
  assert.equal(spawnSync(process.execPath,[cli,'init','--gitlab-repo','group/subgroup/project'],{cwd:dir}).status,0);
  assert.equal(parse(readFileSync(join(dir,'README.art'),'utf8')).identity.gitlabRepository,'group/subgroup/project');
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('custom repository colors round-trip through hosted and offline output',()=>{
 const palette='custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37';
 const source=(p,identity=doc.identity,style='summit')=>serialize({...doc,identity,components:[{...doc.components[1],palette:p,style}]});
 for(const identity of [doc.identity,{gitlabRepository:'example/sub/project'}]){
  const result=compile(source(palette,identity),{contributionAsset:hostedAsset});
  assert.ok(result.markdown.includes('palette='+palette));
  for(const hex of palette.split('-').slice(1,4))assert.ok(result.svg.includes('#'+hex));
 }
 for(const bad of [palette+'0',palette.slice(0,-1),palette+'\n',palette.replace('fef7e7','url(x)'),[palette]])assert.throws(()=>source(bad));
 assert.throws(()=>source(palette,{github:'example'}));
 assert.throws(()=>source(palette,doc.identity,'artist-monet'));
});
