import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compile,parse,hostedAsset,serialize} from '../dist/index.js';
const source=readFileSync(new URL('../examples/gitlab/README.art',import.meta.url),'utf8');
test('GitLab identity is explicit and only supported by ART 0.2',()=>{
 const doc=parse(source);assert.equal(doc.version,'0.2');assert.equal(doc.identity.gitlab,'gitlab-example');
 assert.match(compile(source).markdown,/\[GitLab\]\(https:\/\/gitlab.com\/gitlab-example\)/);
 assert.match(compile(source,{contributionAsset:hostedAsset}).markdown,/api\/gitlab\?user=gitlab-example&art=matrix&palette=terminal&mode=svg/);
 assert.throws(()=>parse(source.replace('"0.2"','"0.1"')));
 assert.throws(()=>parse(source.replace('gitlab: gitlab-example','gitlab: gitlab-example\n  github: octocat')));
 assert.throws(()=>parse(source.replace('gitlab-example','../evil')));
 doc.identity.gitlab='engineer.dev_1';assert.match(compile(serialize(doc)).markdown,/gitlab.com\/engineer.dev_1/);
 doc.components[1].year=2025;assert.throws(()=>compile(serialize(doc),{contributionAsset:hostedAsset}),/current-year/);
 assert.match(compile(serialize(doc),{calendar:{year:2025,days:[['2025-01-01',5]]}}).svg,/5 contributions/);
});
test('CLI initializes and builds GitLab profiles without network access',()=>{
 const dir=mkdtempSync(join(tmpdir(),'gitlab-art-'));
 try{
  const cli=fileURLToPath(new URL('../dist/cli.cjs',import.meta.url));const call=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd:dir,encoding:'utf8'});
  assert.equal(call('init','--gitlab','dev.name').status,0);assert.equal(call('build','--hosted').status,0);
  assert.match(readFileSync(join(dir,'art-dist/README.md'),'utf8'),/gitlab.com\/dev.name/);
  assert.notEqual(call('init','--gitlab','dev.name','--github','octocat','--force').status,0);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
