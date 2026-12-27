const fs=require('node:fs/promises');
const path=require('node:path');
async function exportArt(dir,result){
 const stat=await fs.lstat(dir);
 if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Choose a regular destination directory.');
 const root=await fs.realpath(dir);
 const targets=[['README.md',result.markdown],['art.svg',result.svg]];
 const pending=[];
 for(const [name,content] of targets){
  const target=path.join(root,name);let existing;
  try{existing=await fs.lstat(target);}catch(e){if(e.code!=='ENOENT')throw e;}
  if(existing){
   if(!existing.isFile()||existing.isSymbolicLink())throw Error(name+' is not a regular file.');
   if(existing.size!==Buffer.byteLength(content)||!Buffer.from(content).equals(await fs.readFile(target)))throw Error(name+' already exists with different content. Choose another directory.');
  }else pending.push({target,content});
 }
 const created=[];
 try{for(const item of pending){const handle=await fs.open(item.target,'wx');created.push(item.target);try{await handle.writeFile(item.content,'utf8');}finally{await handle.close();}}}
 catch(e){throw Error('Export stopped: '+e.message+'. New files created: '+created.length+'. Existing files were not replaced.');}
 return {changed:created.length>0,files:targets.map(([name])=>path.join(root,name))};
}
module.exports={exportArt};
