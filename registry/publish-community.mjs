import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compile} from '../dist/index.js';
import policy from './community-policy.cjs';
const root=path.dirname(fileURLToPath(import.meta.url));
export function buildCommunity(dir=path.join(root,'community')){
 const entries=fs.readdirSync(dir,{withFileTypes:true}).map(file=>{
  if(!file.isFile()||!/^community-[a-z0-9-]+\.json$/.test(file.name))throw Error('Unexpected submission file: '+file.name);
  const filename=path.join(dir,file.name);
  if(fs.statSync(filename).size>16384)throw Error('Submission file exceeds 16 KiB: '+file.name);
  const entry=JSON.parse(fs.readFileSync(filename,'utf8'));
  if(file.name!==entry.id+'.json')throw Error('Filename must match template ID: '+file.name);
  return entry;
 });
 const catalog=policy.catalog(entries,{compile});
 const official=JSON.parse(fs.readFileSync(path.join(root,'v1/index.json'),'utf8'));
 const reserved=new Set(official.templates.map(t=>t.id));
 if(catalog.templates.some(t=>reserved.has(t.id)))throw Error('Community ID conflicts with official registry.');
 return JSON.stringify(catalog,null,2)+'\n';
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const output=buildCommunity();
 if(!process.argv.includes('--check'))fs.writeFileSync(path.join(root,'v1/community.json'),output);
 console.log('Validated '+JSON.parse(output).templates.length+' community templates');
}
