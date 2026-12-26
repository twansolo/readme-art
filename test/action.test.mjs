import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm,symlink,link} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parse as parseYaml} from 'yaml';
const action=fileURLToPath(new URL('../action/index.cjs',import.meta.url));
const sample=await readFile(new URL('../examples/README.art',import.meta.url),'utf8');
async function setup(t){
 const root=await mkdtemp(join(tmpdir(),'art-action-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 await writeFile(join(root,'README.art'),sample);
 const output=join(root,'outputs.txt'), summary=join(root,'summary.md');
 const run=(inputs={})=>spawnSync(process.execPath,[action],{cwd:root,encoding:'utf8',env:{PATH:process.env.PATH,GITHUB_WORKSPACE:root,GITHUB_OUTPUT:output,GITHUB_STEP_SUMMARY:summary,...Object.fromEntries(Object.entries(inputs).map(([k,v])=>['INPUT_'+k.toUpperCase(),v]))}});
 const outputs=async()=>Object.fromEntries((await readFile(output,'utf8')).trimEnd().split('\n').map(s=>[s.slice(0,s.indexOf('=')),s.slice(s.indexOf('=')+1)]));
 return {root,run,outputs};
}
test('metadata points at the self-contained Node action and declares outputs',async ()=>{
 const m=parseYaml(await readFile(new URL('../action.yml',import.meta.url),'utf8'));
 assert.equal(m.runs.using,'node24');assert.equal(m.runs.main,'action/index.cjs');assert.ok(m.inputs.overwrite);assert.ok(m.outputs.changed);
});
test('validate only, default build and idempotence',async t=>{
 const {root,run,outputs}=await setup(t);
 assert.equal(run({mode:'validate'}).status,0);
 assert.equal((await outputs()).changed,'false');
 await assert.rejects(readFile(join(root,'art-dist/README.md')));
 assert.equal(run().status,0);
 const out=await outputs();assert.equal(out.changed,'true');assert.equal(out.markdown,'art-dist/README.md');assert.equal(out.svg,'art-dist/art.svg');
 assert.match(await readFile(join(root,out.markdown),'utf8'),/\.\/art.svg/);
 assert.match(await readFile(join(root,out.svg),'utf8'),/<svg/);
 assert.equal(run().status,0);assert.equal((await outputs()).changed,'false');
});
test('root build, explicit overwrite and hosted mode',async t=>{
 const {root,run,outputs}=await setup(t);
 await writeFile(join(root,'README.md'),'Existing README');
 assert.notEqual(run({output:'.'}).status,0);
 assert.equal(await readFile(join(root,'README.md'),'utf8'),'Existing README');
 await assert.rejects(readFile(join(root,'art.svg')));
 assert.equal(run({output:'.',overwrite:'true',hosted:'true'}).status,0);
 const o=await outputs();assert.equal(o.markdown,'README.md');assert.match(await readFile(join(root,'README.md'),'utf8'),/https:\/\/readme.commit.press\/api\/readme/);
});
test('calendar input and validation diagnostics',async t=>{
 const {root,run}=await setup(t);
 await writeFile(join(root,'calendar.json'),JSON.stringify({year:2025,days:[['2025-01-01',3]]}));
 assert.equal(run({calendar:'calendar.json'}).status,0);
 assert.match(await readFile(join(root,'art-dist/art.svg'),'utf8'),/3 contributions/);
 await writeFile(join(root,'README.art'),'format: nope');
 const bad=run({mode:'validate'});assert.notEqual(bad.status,0);assert.match(bad.stderr,/::error::/);
});
test('path traversal, symlinks and invalid flags are rejected',async t=>{
 const {root,run}=await setup(t);
 for(const opts of [{source:'../README.art'},{output:'../bad'},{output:root},{output:'.git'},{output:'C:\\test'},{output:'bad\npath'},{hosted:'yes'},{mode:'execute'}])assert.notEqual(run(opts).status,0);
 await mkdir(join(root,'real'));
 await symlink(join(root,'real'),join(root,'redirect'));
 assert.notEqual(run({output:'redirect'}).status,0);
 await symlink(join(root,'README.art'),join(root,'link.art'));
 assert.notEqual(run({source:'link.art'}).status,0);
});
test('input protection and hard link replacement',async t=>{
 const {root,run}=await setup(t);
 await writeFile(join(root,'README.md'),sample);
 assert.notEqual(run({source:'README.md',output:'.',overwrite:'true'}).status,0);
 assert.equal(await readFile(join(root,'README.md'),'utf8'),sample);
 await mkdir(join(root,'art-dist'));
 await link(join(root,'README.art'),join(root,'art-dist/README.md'));
 assert.equal(run({overwrite:'true'}).status,0);
 assert.equal(await readFile(join(root,'README.art'),'utf8'),sample);
});
