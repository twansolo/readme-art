// Dependency-free, deterministic ZIP and PNG generation for store uploads.
import {readFileSync,writeFileSync,mkdirSync,lstatSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crc32,deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),source=join(root,'extension');
const allowed=['browser-theme-bridge.js','content.js','marketplace-bridge.js','marketplace-install.css','marketplace-install.js','native-github.css','native-gitlab.css','native-palettes.css','popup.css','popup.html','popup.js','profile.css','repository-content.js','repository.css','shared.js'];
const sizes=[16,32,48,96,128];
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b};
const chunk=(type,data)=>{const t=Buffer.from(type);return Buffer.concat([u32(data.length),t,data,u32(crc32(Buffer.concat([t,data])))]);};
// Original geometric A. brand mark, supersampled for legibility at toolbar size.
export function icon(size){
 const raw=Buffer.alloc((size*4+1)*size);
 const inside=(x,y)=>{
  // rounded mint tile with transparent outside
  const dx=Math.max(0,Math.abs(x-.5)-.36),dy=Math.max(0,Math.abs(y-.5)-.36);
  if(dx*dx+dy*dy>.14*.14)return [0,0,0,0];
  const left=.24+(1-y)*.26,right=.62-(1-y)*.26;
  const ink=y>=.23&&y<=.76&&(Math.abs(x-left)<.065||Math.abs(x-right)<.065||(y>=.51&&y<=.61&&x>=left&&x<=right));
  const dot=(x-.77)**2+(y-.71)**2<.055**2;
  return ink||dot?[16,37,26,255]:[178,245,209,255];
 };
 // two diagonal strokes forming A, distinct from letterforms using area geometry.
 const shade=(x,y)=>{
  const base=inside(x,y);if(!base[3])return base;
  const line=(ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-ax-t*dx,y-ay-t*dy)};
  const mark=line(.24,.75,.44,.24)<.054||line(.44,.24,.64,.75)<.054||line(.31,.57,.57,.57)<.045||Math.hypot(x-.77,y-.71)<.055;
  return mark?[16,37,26,255]:[178,245,209,255];
 };
 for(let y=0;y<size;y++){const row=y*(size*4+1);for(let x=0;x<size;x++){const sums=[0,0,0,0];for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){const p=shade((x+(sx+.5)/4)/size,(y+(sy+.5)/4)/size);p.forEach((v,i)=>sums[i]+=v)}sums.forEach((v,i)=>raw[row+1+x*4+i]=Math.round(v/16));}}
 const ihdr=Buffer.concat([u32(size),u32(size),Buffer.from([8,6,0,0,0])]);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
export function zip(files){
 const locals=[],central=[];let offset=0;
 for(const [name,data] of [...files.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const n=Buffer.from(name),crc=crc32(data),local=Buffer.alloc(30),record=Buffer.alloc(46);
  local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x21,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(n.length,26);
  record.writeUInt32LE(0x02014b50,0);record.writeUInt16LE(20,4);record.writeUInt16LE(20,6);record.writeUInt16LE(0x21,14);record.writeUInt32LE(crc,16);record.writeUInt32LE(data.length,20);record.writeUInt32LE(data.length,24);record.writeUInt16LE(n.length,28);record.writeUInt32LE(offset,42);
  locals.push(local,n,data);central.push(record,n);offset+=local.length+n.length+data.length;
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.size,8);end.writeUInt16LE(files.size,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,directory,end]);
}
export function packageFiles(target){
 if(!['chromium','firefox'].includes(target))throw Error('Unknown browser target.');
 const manifest=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'));
 if(manifest.manifest_version!==3||!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(manifest.version)||JSON.stringify(manifest.permissions)!=='["storage"]'||JSON.stringify(manifest.content_scripts[0].matches)!=='["https://github.com/*","https://gitlab.com/*"]'||manifest.content_scripts.length!==1)throw Error('Review manifest permission changes before packaging.');
 for(const key of ['host_permissions','optional_host_permissions','optional_permissions','background','externally_connectable','web_accessible_resources','update_url'])if(Object.hasOwn(manifest,key))throw Error('Review unsupported manifest field: '+key);
 const files=new Map();
 files.set('LICENSE',readFileSync(join(root,'..','LICENSE')));
 for(const name of allowed){const path=join(source,name);if(!lstatSync(path).isFile()||lstatSync(path).isSymbolicLink())throw Error('Invalid package file '+name);files.set(name,readFileSync(path))}
 for(const name of [...manifest.content_scripts[0].js,...manifest.content_scripts[0].css,manifest.action.default_popup])if(!files.has(name))throw Error('Missing manifest entry '+name);
 for(const match of files.get('popup.html').toString().matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g))if(!files.has(match[1]))throw Error('Missing popup asset '+match[1]);
 manifest.icons=Object.fromEntries(sizes.map(s=>[s,'icons/icon-'+s+'.png']));
 manifest.action.default_icon={16:manifest.icons[16],32:manifest.icons[32],48:manifest.icons[48]};
 for(const size of sizes)files.set(manifest.icons[size],icon(size));
 if(target==='chromium')manifest.minimum_chrome_version='120';
 else manifest.browser_specific_settings={gecko:{id:'art-everywhere@readme.art',strict_min_version:'140.0',data_collection_permissions:{required:['none']}}};
 files.set('manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));return {files,version:manifest.version};
}
export function release(output=join(root,'dist')){
 mkdirSync(output,{recursive:true});const checksums=[];
 for(const target of ['chromium','firefox']){
  const {files,version}=packageFiles(target),bytes=zip(files),name='art-everywhere-'+version+'-'+target+'.zip';
  writeFileSync(join(output,name),bytes);checksums.push(createHash('sha256').update(bytes).digest('hex')+'  '+name);
 }
 writeFileSync(join(output,'SHA256SUMS.txt'),checksums.join('\n')+'\n');
 return checksums;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(release(process.argv[2]&&resolve(process.argv[2])).join('\n'));
