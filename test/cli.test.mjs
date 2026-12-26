import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {parse} from '../dist/index.js';
const cli=fileURLToPath(new URL('../dist/cli.cjs',import.meta.url));
const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
function invoke(cwd,...args){return spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8'});}
async function fixture(t){const dir=await mkdtemp(join(tmpdir(),'readme-art-'));t.after(()=>rm(dir,{recursive:true,force:true}));return dir;}
test('help, version, unknown command and flag',async t=>{
 const dir=await fixture(t);
 assert.match(invoke(dir,'--help').stdout,/init/);
 assert.equal(invoke(dir,'--version').stdout.trim(),pkg.version);
 assert.notEqual(invoke(dir,'wat').status,0);
 assert.notEqual(invoke(dir,'init','--unknown').status,0);
});
test('init, validate, build, overwrite safety and options',async t=>{
 const dir=await fixture(t);
 assert.equal(invoke(dir,'init','--github','twansolo','--theme','midnight','--style','blueprint','--year','2025').status,0);
 const source=await readFile(join(dir,'README.art'),'utf8');
 const doc=parse(source);assert.equal(doc.identity.github,'twansolo');assert.equal(doc.theme,'midnight');assert.equal(doc.components[1].style,'blueprint');assert.equal(doc.components[1].year,2025);
 assert.notEqual(invoke(dir,'init','--github','other').status,0);
 assert.equal(await readFile(join(dir,'README.art'),'utf8'),source);
 assert.equal(invoke(dir,'validate').status,0);
 assert.equal(invoke(dir,'build').status,0);
 assert.match(await readFile(join(dir,'art-dist','README.md'),'utf8'),/\.\/art.svg/);
 assert.match(await readFile(join(dir,'art-dist','art.svg'),'utf8'),/Calendar data not supplied/);
 assert.notEqual(invoke(dir,'build').status,0);
 assert.equal(invoke(dir,'build','--force').status,0);
 assert.notEqual(invoke(dir,'init','--theme','not-a-theme','--out','new.art').status,0);
 assert.notEqual(invoke(dir,'init','--year','999','--out','new.art').status,0);
 assert.equal(invoke(dir,'init','--force','--github','octocat').status,0);
 assert.equal(parse(await readFile(join(dir,'README.art'),'utf8')).identity.github,'octocat');
});
test('calendar data and hosted adapter',async t=>{
 const dir=await fixture(t);
 assert.equal(invoke(dir,'init','--year','2025','--style','orbit','--palette','oxide').status,0);
 await writeFile(join(dir,'calendar.json'),JSON.stringify({year:2025,days:[['2025-01-01',5],['2025-12-31',2]]}));
 assert.equal(invoke(dir,'build','--calendar','calendar.json','--hosted','--out','release').status,0);
 const md=await readFile(join(dir,'release','README.md'),'utf8');
 assert.match(md,/https:\/\/readme.commit.press\/api\/readme\?user=octocat&art=orbit&palette=oxide&year=2025/);
 assert.match(await readFile(join(dir,'release','art.svg'),'utf8'),/7 contributions/);
 await writeFile(join(dir,'calendar.json'),JSON.stringify({year:2024,days:[]}));
 assert.notEqual(invoke(dir,'build','--calendar','calendar.json','--out','wrong').status,0);
});
test('malformed input, non-regular output and source overwrite rejected',async t=>{
 const dir=await fixture(t);
 await writeFile(join(dir,'bad.art'),'format: nope');
 assert.notEqual(invoke(dir,'validate','bad.art').status,0);
 assert.equal(invoke(dir,'init','--out','README.md').status,0);
 assert.notEqual(invoke(dir,'build','README.md','--out','.','--force').status,0);
 await symlink(join(dir,'README.md'),join(dir,'README.art'));
 assert.notEqual(invoke(dir,'init','--force').status,0);
});
test('loopback preview serves escaped HTML, SVG and recompiles on refresh',async t=>{
 const dir=await fixture(t);
 assert.equal(invoke(dir,'init','--name','<script>test</script>').status,0);
 const p=spawn(process.execPath,[cli,'preview','--port','0'],{cwd:dir,stdio:['ignore','pipe','pipe']});
 t.after(()=>{p.kill();});
 const [chunk]=await once(p.stdout,'data');
 const match=String(chunk).match(/http:\/\/127\.0\.0\.1:\d+/);
 assert.ok(match);const base=match[0];
 const page=await fetch(base);assert.equal(page.status,200);
 assert.match(page.headers.get('content-security-policy'),/default-src 'none'/);
 const html=await page.text();assert.ok(!html.includes('<script>test</script>'));
 const svg=await fetch(base+'/art.svg');assert.equal(svg.status,200);assert.match(await svg.text(),/&lt;script&gt;/);
 assert.equal((await fetch(base+'/secret')).status,404);
 await writeFile(join(dir,'README.art'),'bad: true');
 assert.equal((await fetch(base)).status,422);
});
