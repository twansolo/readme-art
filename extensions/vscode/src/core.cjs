const {parseDocument}=require('yaml');
const {compile,parse,schema,ArtError}=require('../../../src/index.ts');
const MAX_SOURCE=32768;
function pathParts(path){
 if(!/^\$(?:\.[a-zA-Z0-9_-]+|\[\d+\])*$/.test(path))return [];
 return Array.from(path.matchAll(/\.([a-zA-Z0-9_-]+)|\[(\d+)\]/g),m=>m[1]??Number(m[2]));
}
function diagnostics(source){
 try{parse(source);return [];}catch(e){
  const errors=e instanceof ArtError?e.diagnostics:[{path:'$',message:e.message}];
  if(Buffer.byteLength(source)>MAX_SOURCE)return [{start:0,end:1,message:errors[0].message}];
  let ast;try{ast=parseDocument(source,{version:'1.2',strict:true,uniqueKeys:true});}catch{}
  const offsets=[0];for(let i=0;i<source.length;i++)if(source[i]==='\n')offsets.push(i+1);
  return errors.map(d=>{
   let start=0,end=1;const m=/^line (\d+), column (\d+)$/.exec(d.path);
   if(m){start=(offsets[Number(m[1])-1]??0)+Number(m[2])-1;end=start+1;}
   else if(ast){const p=pathParts(d.path);let node;while(p.length){node=ast.getIn(p,true);if(node?.range)break;p.pop();}if(node?.range){start=node.range[0];end=node.range[1];}}
   return {start:Math.min(start,source.length),end:Math.min(Math.max(start+1,end),source.length),message:d.path+': '+d.message};
  });
 }
}
const root=schema.properties;
const variants=root.components.items.oneOf;
const componentProps=Object.assign({},...variants.map(v=>v.properties));
const widgetFields=Object.assign({},...variants.map(v=>v.properties.items?.items?.properties??{}));
const allProps={...root,...root.identity.properties,...root.experience.properties,...root.experience.properties.custom.properties,...componentProps,...componentProps.links.items.properties,...widgetFields};
const values={};
for(const [k,v] of Object.entries(allProps)){
 if(v.enum)values[k]=v.enum;
 else if(Object.hasOwn(v,'const'))values[k]=[v.const];
}
values.palette=componentProps.palette.oneOf[0].enum;
values.type=variants.map(v=>v.properties.type.const);
values.year=['live',new Date().getFullYear()];
function completions(source,line,column){
 if(Buffer.byteLength(source)>MAX_SOURCE)return [];
 const lines=source.split(/\r?\n/);const before=(lines[line]??'').slice(0,column);
 if(/^\s*#/.test(before))return [];
 const json=source.trimStart().startsWith('{');
 const value=/^\s*(?:-\s*)?"?([\w-]+)"?\s*:\s*["']?([\w.-]*)$/.exec(before);
 if(value&&values[value[1]]){
  const choices=value[1]==='palette'&&/^[ \t]*"?(?:repository|gitlabRepository)"?\s*:/m.test(source)&&!/"?style"?\s*:\s*["']?artist-/.test(source)
   ? [...values.palette,'custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37'] : values[value[1]];
  return choices.map(v=>({label:String(v),insert:json?JSON.stringify(v):value[1]==='version'?JSON.stringify(v):String(v),value:true,replaceFrom:before.length-value[2].length-(before.slice(0,before.length-value[2].length).endsWith('"')||before.slice(0,before.length-value[2].length).endsWith("'")?1:0)}));
 }
 const match=/^(\s*)(?:-\s*)?"?([\w-]*)$/.exec(before);if(!match)return [];
 let props=root;
 if(json)props=allProps;
 else if(match[1].length){
  const prior=lines.slice(0,line);
  const top=prior.findLast(l=>/^[\w-]+:/.test(l))||'';
  if(top.startsWith('experience:'))props=match[1].length>=4?root.experience.properties.custom.properties:root.experience.properties;
  else if(top.startsWith('identity:'))props=root.identity.properties;
  else if(top.startsWith('components:')){
   const item=prior.findLast(l=>/^\s*-\s*type:/.test(l))||'';
   const type=/type:\s*["']?([\w-]+)/.exec(item)?.[1];
   props=variants.find(v=>v.properties.type.const===type)?.properties||componentProps;
   if(match[1].length>=6&&type==='links')props=componentProps.links.items.properties;
   else if(match[1].length>=6&&props.items?.items?.properties)props=props.items.items.properties;
   if(/^\s*-\s*/.test(before)&&match[1].length<=2)props={type:componentProps.type};
  }
 }
 return Object.keys(props).map(k=>({label:k,insert:json?JSON.stringify(k)+': ':k+': ',value:false,replaceFrom:before.length-match[2].length-(before.slice(0,before.length-match[2].length).endsWith('"')?1:0)}));
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function colorKey(doc){
 const palette=doc.components.find(c=>c.type==='contribution-art')?.palette;
 if(!palette?.startsWith('custom-'))return '';
 const labels=['Paper','Ink','Sun','Far','Middle','Near'];
 return '<ul>'+palette.split('-').slice(1).map((hex,i)=>
  '<li><span style="display:inline-block;width:1em;height:1em;border:1px solid currentColor;background:#'+hex+'"></span> '+labels[i]+' #'+hex+'</li>'
 ).join('')+'</ul>';
}
function previewHtml(source){
 const header='<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{padding:24px;font:14px var(--vscode-font-family);color:var(--vscode-editor-foreground);background:var(--vscode-editor-background)}img{max-width:100%;height:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;background:var(--vscode-textBlockQuote-background)}small{opacity:.8}</style></head><body>';
 try{const result=compile(source);const img=Buffer.from(result.svg).toString('base64');return header+'<h2>Artwork preview</h2><small>Offline reference artwork. Contribution data is not fetched. Updates as you edit.</small>'+colorKey(result.document)+'<p><img alt="ART preview" src="data:image/svg+xml;base64,'+img+'"></p><h2>Generated Markdown</h2><pre>'+escape(result.markdown)+'</pre></body></html>';}
 catch(e){return header+'<h2>Fix your ART document</h2><pre>'+escape(e.message)+'</pre></body></html>';}
}
module.exports={compile,diagnostics,completions,previewHtml};
