import {readFile, writeFile, mkdir, lstat, realpath} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, dirname, join} from 'node:path';
import {parseArgs} from 'node:util';
import {compile, parse, serialize, validate, VERSION, THEMES, ART_STYLES, PALETTES, ArtError, LEGACY_VERSION, GITLAB_VERSION, REPOSITORY_VERSION, EXPERIENCE_THEMES, EXPERIENCE_LAYOUTS, hostedAsset} from './index.js';
import {gitlabEvents} from './gitlab.js';
import type {Calendar, CompileOptions, Document, Theme, Style, Palette} from './types.js';

declare const ART_CLI_VERSION: string;
const help = `readme-art ${ART_CLI_VERSION} | ART format ${VERSION}

Usage: readme-art <command> [options]

  init [--github <handle> | --gitlab <handle> | --repo <owner/name> | --gitlab-repo <group/project>] [--theme <theme>] [--style <style>]
       [--palette <palette>] [--year <live|year>] [--name <name>]
       [--title <title>] [--experience <preset>] [--layout <dashboard|stacked>] [--out <file>] [--force]
  gitlab-calendar [--instance <https-origin>] [--year <year>] [--out <file>] [--force]
       Uses GITLAB_TOKEN (read_user or api). Exports your authorized events, not commit counts.
  validate [file]
  build [file] [--out <directory>] [--calendar <json>] [--hosted] [--force]
  preview [file] [--calendar <json>] [--port <number>]

Defaults: README.art, art-dist/, paper theme, summit style, live year,
preview at http://127.0.0.1:4173. --hosted generates live CommitPress
Markdown links; the SVG remains the offline reference. No network calls
are made during compilation. Existing files are not overwritten unless
--force is explicit. Errors exit nonzero.

Themes: ${THEMES.join(', ')}
Styles: ${ART_STYLES.join(', ')}
Palettes: ${PALETTES.join(', ')}
Repository colors: custom-RRGGBB-RRGGBB-RRGGBB-RRGGBB-RRGGBB-RRGGBB
Order: paper, ink, sun, far, middle, near. Excludes Artist Series.

Docs: https://readme.commit.press/docs
`;
type Flag = {type:'string'|'boolean';short?:string};
const str:Flag={type:'string'}, bool:Flag={type:'boolean'};
const options = {
 init:{github:str,gitlab:str,repo:str,"gitlab-repo":str,theme:str,style:str,palette:str,year:str,name:str,title:str,experience:str,layout:str,out:str,force:bool,help:bool},
 'gitlab-calendar':{instance:str,year:str,out:str,force:bool,help:bool},
 validate:{help:bool},
 build:{out:str,calendar:str,hosted:bool,force:bool,help:bool},
 preview:{calendar:str,port:str,help:bool}
};
const fail=(message:string):never=>{throw new Error(message);};
function select<T extends string>(value:string, choices:readonly T[], label:string):T {
 if(!choices.includes(value as T))fail(label+' must be one of '+choices.join(', '));
 return value as T;
}
function parseYear(value:string):'live'|number {
 if(value==='live')return value;
 if(!/^\d{4}$/.test(value)||Number(value)<2007)fail('year must be live or a year from 2007–9999');
 return Number(value);
}
async function fileExists(path:string){try{return await lstat(path)}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}}
async function readSmall(path:string,limit:number){
 const stat=await lstat(path);
 if(!stat.isFile()||stat.size>limit)fail(path+' must be a regular file no larger than '+limit+' bytes');
 const bytes=await readFile(path);
 if(bytes.length>limit)fail(path+' exceeds '+limit+' bytes');
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
async function safeTarget(path:string,force:boolean,input?:string){
 const existing=await fileExists(path);
 if(input&&(resolve(path)===resolve(input)||(existing&&await realpath(path)===await realpath(input))))fail('refusing to overwrite input '+input);
 if(existing&&!existing.isFile())fail('refusing to replace non-regular file '+path);
 if(existing&&!force)fail(path+' already exists; use --force to replace it');
}
async function calendarFrom(path:string|undefined):Promise<Calendar|undefined>{
 if(!path)return;
 const data:unknown=JSON.parse(await readSmall(path,65536));
 if(!data||typeof data!=='object'||!('year' in data)||!('days' in data)||!Number.isInteger(data.year)||!Array.isArray(data.days)||data.days.length>366||!data.days.every(d=>Array.isArray(d)&&d.length===2&&typeof d[0]==='string'&&Number.isSafeInteger(d[1])))fail('calendar must contain {year, days: [[date, count], ...]}');
 return data as Calendar;
}
const htmlEscape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
async function run(argv:string[]){
 const [cmd,...args]=argv;
 if(!cmd||cmd==='--help'||cmd==='-h'||cmd==='help'){console.log(help);return;}
 if(cmd==='--version'||cmd==='-v'){console.log(ART_CLI_VERSION);return;}
 if(!Object.hasOwn(options,cmd))fail('unknown command '+cmd+'; see --help');
 const {values,positionals}=parseArgs({args,options:options[cmd as keyof typeof options],strict:true,allowPositionals:true});
 const flags=values as Record<string,string|boolean|undefined>;
 const value=(name:string,otherwise?:string)=>typeof flags[name]==='string'?flags[name] as string:otherwise;
 if(flags.help){console.log(help);return;}
 if(positionals.length>(cmd==='init'?0:1))fail('unexpected positional argument');
 const input=resolve(positionals[0]??'README.art');
 if(cmd==='gitlab-calendar'){
  if(positionals.length)fail('unexpected positional argument');
  const year=parseYear(value('year',String(new Date().getUTCFullYear()))!);if(year==='live')fail('choose a numeric year');
  const target=resolve(value('out','calendar.json')!);await safeTarget(target,!!flags.force);
  const {username,calendar}=await gitlabEvents(value('instance','https://gitlab.com')!,process.env.GITLAB_TOKEN??'',year as number);
  await mkdir(dirname(target),{recursive:true});await writeFile(target,JSON.stringify(calendar,null,2)+'\n',{mode:0o600,flag:flags.force?'w':'wx'});
  console.log('Exported GitLab event calendar for '+username+' to '+target+'; review private activity before publishing.');return;
 }
 if(cmd==='init'){
  const target=resolve(value('out','README.art')!);
  const theme=select(value('theme','paper')!,THEMES,'theme') as Theme;
  if(['github','gitlab','repo','gitlab-repo'].filter(k=>value(k)!==undefined).length>1)fail('choose only one of --github, --gitlab, --repo or --gitlab-repo');
  const identity:Document['identity']=value('gitlab-repo')!==undefined?{gitlabRepository:value('gitlab-repo')!}:value('repo')!==undefined?{repository:value('repo')!}:value('gitlab')!==undefined?{gitlab:value('gitlab')!}:{github:value('github','octocat')!};
  if(value('name')!==undefined)identity.name=value('name');
  if(value('title')!==undefined)identity.title=value('title');
  if(value('layout')&&!value('experience'))fail('--layout requires --experience');
  const experience=value('experience')?{preset:select(value('experience')!,EXPERIENCE_THEMES,'experience'),layout:select(value('layout','dashboard')!,EXPERIENCE_LAYOUTS,'layout')}:undefined;
  const doc:Document={format:'readme-art',version:experience?VERSION:identity.repository!==undefined||identity.gitlabRepository!==undefined?REPOSITORY_VERSION:identity.gitlab!==undefined?GITLAB_VERSION:LEGACY_VERSION,theme,...(experience?{experience}:{}),identity,components:[
   {type:'identity'},{type:'contribution-art',style:select(value('style','summit')!,ART_STYLES,'style') as Style,palette:value('palette',theme)! as Palette,year:parseYear(value('year','live')!)}
  ]};
  const source=serialize(doc);
  await safeTarget(target,!!flags.force);
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,source,{flag:flags.force?'w':'wx'});
  console.log('Created '+target);return;
 }
 const source=await readSmall(input,32768);
 if(cmd==='validate'){const doc=parse(source);console.log('Valid ART '+doc.version+': '+input);return;}
 const compileOptions:CompileOptions={calendar:await calendarFrom(value('calendar'))};
 if(flags.hosted)compileOptions.contributionAsset=hostedAsset;
 if(cmd==='build'){
  const result=compile(source,compileOptions);
  const dir=resolve(value('out','art-dist')!);
  const files=[{name:'README.md',contents:result.markdown},{name:'art.svg',contents:result.svg}];
  for(const f of files)await safeTarget(join(dir,f.name),!!flags.force,input);
  await mkdir(dir,{recursive:true});
  for(const f of files)await writeFile(join(dir,f.name),f.contents,{flag:flags.force?'w':'wx'});
  console.log('Built '+join(dir,'README.md')+' and '+join(dir,'art.svg'));return;
 }
 if(cmd==='preview'){
  compile(source,compileOptions);
  const portText=value('port','4173')!;
  if(!/^\d+$/.test(portText)||Number(portText)>65535||Number(portText)<0)fail('port must be an integer from 0 to 65535');
  const server=createServer(async(req,res)=>{
   res.setHeader('Content-Security-Policy',"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
   res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
   if(req.method!=='GET'||!['/','/art.svg'].includes(req.url??'')){res.writeHead(404);res.end('Not found');return;}
   try{
    const result=compile(await readSmall(input,32768),{calendar:await calendarFrom(value('calendar'))});
    if(req.url==='/art.svg'){res.writeHead(200,{'Content-Type':'image/svg+xml; charset=utf-8'});res.end(result.svg);return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ART preview</title><style>body{margin:32px auto;padding:0 20px;max-width:960px;background:#f4f0e7;color:#1a2126;font:16px system-ui}img{display:block;width:100%;height:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid #aaa;padding:16px}h1{font-size:36px}</style><h1>ART preview</h1><p>Offline reference renderer · refresh after editing your source.</p><img src="/art.svg" alt="Compiled ART profile"><h2>README.md</h2><pre>'+htmlEscape(result.markdown)+'</pre></html>');
   }catch(e){res.writeHead(422,{'Content-Type':'text/plain; charset=utf-8'});res.end(e instanceof Error?e.message:'Compilation failed');}
  });
  server.on('error',e=>{console.error('readme-art: '+e.message);process.exitCode=1;});
  server.listen(Number(portText),'127.0.0.1',()=>{const address=server.address();if(address&&typeof address!=='string')console.log('Preview: http://127.0.0.1:'+address.port);});
 }
}
run(process.argv.slice(2)).catch(e=>{
 if(e instanceof ArtError)for(const d of e.diagnostics)console.error(d.path+': '+d.message);
 else console.error('readme-art: '+(e instanceof Error?e.message:String(e)));
 process.exitCode=1;
});
