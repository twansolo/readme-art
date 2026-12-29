const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {compile,diagnostics,completions,previewHtml}=require('../dist/core.cjs');
const {exportArt}=require('../dist/export.cjs');
const manifest=require('../package.json');
const source='format: readme-art\nversion: "0.1"\ntheme: midnight\nidentity:\n  github: octocat\ncomponents:\n  - type: identity\n  - type: text\n    text: "<script>alert(1)</script>"\n';
test('manifest and grammar recognize ART and are consistent',()=>{
 assert.ok(manifest.contributes.languages[0].extensions.includes('.art'));
 assert.equal(manifest.contributes.grammars[0].scopeName,'source.art');
 const grammar=require('../syntaxes/art.tmLanguage.json');
 for(const p of grammar.patterns)for(const k of ['match','begin','end'])if(p[k])assert.doesNotThrow(()=>new RegExp(p[k]));
 assert.equal(manifest.contributes.commands.length,4);
});
test('compiler diagnostics locate YAML and JSON schema and parse errors',()=>{
 assert.deepEqual(diagnostics(source),[]);
 const json=JSON.stringify(compile(source).document,null,2);
 assert.deepEqual(diagnostics(json),[]);
 const bad=source.replace('midnight','invalid');
 const d=diagnostics(bad).find(d=>d.message.includes('$.theme'));
 assert.equal(bad.slice(d.start,d.end),'invalid');
 assert.ok(diagnostics('theme: [').length>0);
 assert.ok(diagnostics('x'.repeat(32769)).length>0);
});
test('schema completions include scoped YAML keys and JSON values',()=>{
 assert.ok(completions('theme: mi',0,9).some(x=>x.label==='midnight'&&x.replaceFrom===7));
 assert.ok(completions('identity:\n  gi',1,4).some(x=>x.label==='github'&&x.insert==='github: '));
 assert.ok(completions('components:\n  - type: contribution-art\n    pa',2,6).some(x=>x.label==='palette'));
 assert.ok(completions('version: "',0,10).some(x=>x.insert==='"0.1"'));
 assert.ok(completions('{\n  "theme": "mi',1,14).some(x=>x.insert==='"midnight"'));
 assert.deepEqual(completions('# no',0,4),[]);
});
test('preview escapes source and only loads embedded offline art',()=>{
 const html=previewHtml(source);
 assert.ok(html.includes("default-src 'none'"));
 assert.ok(html.includes('data:image/svg+xml;base64,'));
 assert.ok(!html.includes('<script>'));
 assert.ok(!html.includes('src="https:'));
 assert.ok(previewHtml('bad: <img>').includes('Fix your ART document'));
});
test('export writes both outputs, is idempotent and never replaces existing files',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'art-vscode-'));try{
 const result=compile(source);assert.equal((await exportArt(dir,result)).changed,true);
 assert.equal(await fs.readFile(path.join(dir,'README.md'),'utf8'),result.markdown);
 assert.equal(await fs.readFile(path.join(dir,'art.svg'),'utf8'),result.svg);
 assert.equal((await exportArt(dir,result)).changed,false);
 await fs.writeFile(path.join(dir,'README.md'),'keep me');
 await assert.rejects(exportArt(dir,result),/already exists/);
 assert.equal(await fs.readFile(path.join(dir,'README.md'),'utf8'),'keep me');
 await fs.unlink(path.join(dir,'README.md'));await fs.symlink(path.join(dir,'art.svg'),path.join(dir,'README.md'));
 await assert.rejects(exportArt(dir,result),/not a regular file/);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});

test('GitLab identity supports completion, snippet, diagnostics and preview',()=>{
 const gl=source.replace('0.1','0.2').replace('github: octocat','gitlab: dev.name');
 assert.deepEqual(diagnostics(gl),[]);
 assert.match(compile(gl).markdown,/https:\/\/gitlab.com\/dev.name/);
 assert.ok(completions('identity:\n  git',1,5).some(x=>x.label==='gitlab'));
 assert.ok(completions('version: "',0,10).some(x=>x.insert==='"0.2"'));
 assert.ok(require('../snippets/art.json')['ART GitLab profile'].body.includes('version: "0.2"'));
 assert.ok(previewHtml(gl).includes('gitlab.com/dev.name'));
});

test('repository snippets validate both platforms and nested GitLab namespaces',()=>{
 const fs=require('node:fs'),path=require('node:path')
 const snippets=JSON.parse(fs.readFileSync(path.join(__dirname,'../snippets/art.json'),'utf8'))
 for(const name of ['ART GitHub repository','ART GitLab repository']){
  const body=snippets[name].body.join('\n').replace(/\$\{\d+:([^}]+)\}/g,'$1')
  assert.deepEqual(require('../dist/core.cjs').diagnostics(body),[])
 }
 assert.ok(require('../dist/core.cjs').diagnostics('format: readme-art\nversion: "0.2"\ntheme: midnight\nidentity:\n  gitlabRepository: group/project\ncomponents:\n  - type: identity').length)
});
test('Creator theme snippet validates, previews and completes nested keys',()=>{
 const snippet=require('../snippets/art.json')['ART Creator theme'].body.join('\n').replace(/\$\{\d+:([^}]+)\}/g,'$1');
 assert.deepEqual(diagnostics(snippet),[]);assert.match(compile(snippet).svg,/#8bff9f/);
 assert.ok(completions('experience:\n  custom:\n    ba',2,6).some(x=>x.label==='background'));
 assert.ok(completions('    font: mo',0,12).some(x=>x.label==='mono'));
});
test('widget snippet validates and previews and widget types complete',()=>{
 const snippet=require('../snippets/art.json')['ART widgets profile'].body.join('\n').replace(/\$\{\d+:([^}]+)\}/g,'$1');
 assert.deepEqual(diagnostics(snippet),[]);assert.match(compile(snippet).svg,/TECH STACK/);
 assert.ok(completions('  - type: sta',0,13).some(x=>x.label==='stack'));
});

test('custom repository snippet, completions, color key and invalid input',()=>{
 const source=require('../snippets/art.json')['ART repository palette'].body.join('\n').replace(/\$\{\d+:([^}]+)\}/g,'$1');
 assert.deepEqual(diagnostics(source),[]);
 const html=previewHtml(source);
 for(const hex of ['fef7e7','0a233b','fa6926','e8ab76','b85b39','763e37'])assert.ok(html.includes('#'+hex));
 const prefix=source.split('palette:')[0]+'palette: ';
 const options=s=>completions(s,s.split('\n').length-1,100).map(o=>o.insert);
 assert.ok(options(prefix).includes('oxide'));
 assert.ok(options(prefix).some(v=>v.startsWith('custom-')));
 assert.ok(!options(prefix.replace('repository: twansolo/sitehowl','github: twansolo')).some(v=>v.startsWith('custom-')));
 assert.ok(diagnostics(source.replace('fa6926','bad')).length);
});
