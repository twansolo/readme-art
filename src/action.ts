import {lstat,readFile,realpath,mkdir,writeFile,appendFile,rename,unlink} from 'node:fs/promises';
import {resolve,join,relative,isAbsolute,sep,win32} from 'node:path';
import {randomUUID} from 'node:crypto';
import {compile,parse,VERSION,ArtError} from './index.js';
import type {Calendar,CompileOptions} from './types.js';

const input=(key:string,def='')=>process.env['INPUT_'+key.toUpperCase()]??def;
function flag(key:string){const v=input(key,'false');if(v!=='true'&&v!=='false')throw Error(key+' must be true or false');return v==='true';}
const info=(value:string)=>value.replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');
const exists=async(path:string)=>{try{return await lstat(path)}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}};
async function workspacePath(root:string,path:string,allowRoot=false){
 if(!path||/[\x00-\x1f\x7f\\:]/.test(path)||isAbsolute(path)||win32.isAbsolute(path))throw Error('Expected a workspace-relative path');
 const segments=path.split('/').filter(s=>s!==''&&s!=='.');
 if(segments.some(s=>s==='..'||s.toLowerCase()==='.git'))throw Error('Path traversal and .git paths are forbidden');
 if(!segments.length&&!allowRoot)throw Error('Expected a file path');
 let target=root;
 for(let i=0;i<segments.length;i++){
  target=join(target,segments[i]);
  const stat=await exists(target);
  if(stat?.isSymbolicLink())throw Error('Symlinks are not supported: '+segments[i]);
  if(stat&&i<segments.length-1&&!stat.isDirectory())throw Error('Expected a directory: '+segments[i]);
 }
 const rel=relative(root,target);
 if(rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('Path escapes workspace');
 return target;
}
async function text(path:string,max:number){
 const stat=await lstat(path);if(!stat.isFile()||stat.size>max)throw Error('Expected a regular file <= '+max+' bytes');
 const buffer=await readFile(path);if(buffer.length>max)throw Error('Input too large');
 return new TextDecoder('utf-8',{fatal:true}).decode(buffer);
}
async function cal(path:string):Promise<Calendar>{
 const data:unknown=JSON.parse(await text(path,65536));
 if(!data||typeof data!=='object'||!('year' in data)||!('days' in data)||!Number.isInteger(data.year)||!Array.isArray(data.days)||data.days.length>366||!data.days.every(r=>Array.isArray(r)&&r.length===2&&typeof r[0]==='string'&&Number.isSafeInteger(r[1])))throw Error('Invalid calendar JSON: expected {year, days: [[date, count], ...]}');
 return data as Calendar;
}
async function emit(values:Record<string,string>){
 if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,Object.entries(values).map(([k,v])=>k+'='+v+'\n').join(''));
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,'## ART compiler\n\n- Format: '+VERSION+'\n- '+(values.markdown?'Build complete; generated files '+(values.changed==='true'?'changed.':'unchanged.'):'Validation passed; no generated files written.')+'\n');
}
const hostedAsset:NonNullable<CompileOptions['contributionAsset']>=(component,identity)=>{
 const params=new URLSearchParams({user:identity.github,art:component.style,palette:component.palette});
 if(component.year!=='live')params.set('year',String(component.year));
 const base='https://readme.commit.press';
 return {image:base+'/api/readme?'+params,href:base+'/share?'+params+'&ref=readme',alt:'Contribution artwork for @'+identity.github};
};
async function run(){
 if(!process.env.GITHUB_WORKSPACE)throw Error('GITHUB_WORKSPACE is required; check out a repository first');
 const root=await realpath(process.env.GITHUB_WORKSPACE);
 const mode=input('mode','build');if(mode!=='build'&&mode!=='validate')throw Error('mode must be build or validate');
 const hosted=flag('hosted'), overwrite=flag('overwrite');
 const sourcePath=await workspacePath(root,input('source','README.art'));
 const source=await text(sourcePath,32768);
 const calendarInput=input('calendar');
 const calendarPath=calendarInput?await workspacePath(root,calendarInput):undefined;
 const options:CompileOptions={calendar:calendarPath?await cal(calendarPath):undefined};
 if(hosted)options.contributionAsset=hostedAsset;
 if(mode==='validate'){
  if(calendarPath)compile(source,options);else parse(source);
  await emit({changed:'false',markdown:'',svg:'',format:VERSION});console.log('ART validation passed');return;
 }
 const result=compile(source,options);
 const out=input('output','art-dist');
 const dir=await workspacePath(root,out,true);
 const dirStat=await exists(dir);if(dirStat&&!dirStat.isDirectory())throw Error('Output must be a directory');
 const paths=[{name:'README.md',data:result.markdown},{name:'art.svg',data:result.svg}];
 const normalized=relative(root,dir).split(sep).join('/');
 const outputs=await Promise.all(paths.map(async f=>{
  const path=await workspacePath(root,(normalized?normalized+'/':'')+f.name);
  if(path===sourcePath||path===calendarPath)throw Error('Refusing to overwrite an input file');
  const stat=await exists(path);
  if(stat&&!stat.isFile())throw Error('Output target must be a regular file');
  const before=stat&&stat.size<=Buffer.byteLength(f.data)?await readFile(path):null;
  const changed=!before||!before.equals(Buffer.from(f.data));
  if(stat&&changed&&!overwrite)throw Error('Output already exists: '+f.name+'; set overwrite: "true" to regenerate');
  return {...f,path,changed,existing:!!stat};
 }));
 // All targets are checked before any output is written.
 await mkdir(dir,{recursive:true});
 for(const f of outputs){
  if(!f.changed)continue;
  if(!f.existing){await writeFile(f.path,f.data,{flag:'wx'});continue;}
  // Replace through a temporary file rather than modifying existing hard links.
  const tmp=join(dir,'.art-'+randomUUID()+'.tmp');
  await writeFile(tmp,f.data,{flag:'wx'});
  try{await rename(tmp,f.path);}finally{await unlink(tmp).catch(()=>{});}
 }
 const changed=outputs.some(f=>f.changed);
 await emit({changed:String(changed),markdown:relative(root,outputs[0].path).split(sep).join('/'),svg:relative(root,outputs[1].path).split(sep).join('/'),format:VERSION});
 console.log(changed?'ART build complete':'ART build unchanged');
}
run().catch(e=>{
 const message=e instanceof ArtError?e.diagnostics.map(d=>d.path+': '+d.message).join('\n'):e instanceof Error?e.message:String(e);
 console.error('::error::'+info(message));process.exitCode=1;
});
