/* Registry policy v1. Shared by the intake form, CI and public registry. */
(function(root){
'use strict';
const ID=/^community-[a-z0-9](?:[a-z0-9-]{0,52}[a-z0-9])?$/;
const USER=/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const CATEGORIES=['Architecture','Landscape','Pattern','Abstract','Minimal','Profile'];
const keys=['id','title','category','description','author','license','document'];
const plain=(v,n)=>typeof v==='string'&&v===v.trim()&&v.length>0&&v.length<=n&&!/[\x00-\x1f\x7f<>]/.test(v)&&!/(?:https?:\/\/|www\.)/i.test(v);
function validate(entry,compiler){
 if(!entry||typeof entry!=='object'||Array.isArray(entry)||Object.keys(entry).some(k=>!keys.includes(k)&&k!=='remixOf')||keys.some(k=>!Object.hasOwn(entry,k)))throw Error('Template requires id, title, category, description, author, license and document; remixOf is optional.');
 if(typeof entry.id!=='string'||!ID.test(entry.id)||entry.id.length>64)throw Error('Use a unique community- slug (lowercase letters, digits and hyphens).');
 if(!plain(entry.title,60)||!plain(entry.description,180))throw Error('Use a plain title (60 chars) and description (180 chars), without URLs.');
 if(!CATEGORIES.includes(entry.category))throw Error('Choose a supported category.');
 if(typeof entry.author!=='string'||!USER.test(entry.author))throw Error('Enter your GitHub username for attribution.');
 if(Object.hasOwn(entry,'remixOf')&&(typeof entry.remixOf!=='string'||!ID.test(entry.remixOf)||entry.remixOf===entry.id))throw Error('Remix parent must be another community template ID.');
 if(entry.license!=='MIT')throw Error('Community templates must be MIT licensed.');
 const source=JSON.stringify(entry.document);
 if(typeof source!=='string'||new TextEncoder().encode(source).length>8192)throw Error('Document exceeds the 8 KiB community limit.');
 const result=compiler.compile(source),doc=result.document;
 if(!['0.1','0.4','0.5','0.6'].includes(doc.version)||doc.identity.github!=='octocat'||Object.keys(doc.identity).length!==1)throw Error('Use only the example identity: github: octocat. Remove personal names and titles.');
 if(doc.version!=='0.1'&&!doc.experience)throw Error('Newer community templates must include a profile experience.');
 if(!doc.components.some(c=>c.type==='identity'))throw Error('Include one identity component.');
 if(doc.components.some(c=>{
  if(c.type==='links'||c.type==='projects')return true;
  if(c.type==='text')return !plain(c.text,240);
  if(c.type==='banner')return !plain(c.heading,36)||!plain(c.subtitle,120);
  if(c.type==='stack'||c.type==='badges')return c.items.some(v=>!plain(v,36));
  if(c.type==='timeline')return c.items.some(v=>!plain(v.title,36)||!plain(v.description,100));
  if(c.type==='status')return c.items.some(v=>!plain(v.label,36));
  return false;
 }))throw Error('Community templates cannot contain links, URLs, HTML or control characters.');
 return result;
}
function catalog(entries,compiler){
 const ids=new Set();
 if(!Array.isArray(entries)||entries.length>500)throw Error('Invalid community catalog size.');
 for(const entry of entries){validate(entry,compiler);if(ids.has(entry.id))throw Error('Duplicate template ID: '+entry.id);ids.add(entry.id);}
 const byId=new Map(entries.map(entry=>[entry.id,entry]));
 for(const entry of entries){const seen=new Set([entry.id]);let parent=entry.remixOf;while(parent){if(seen.has(parent))throw Error('Cyclic remix attribution.');if(!byId.has(parent))throw Error('Unknown remix parent: '+parent);seen.add(parent);parent=byId.get(parent).remixOf;}}
 return {registryVersion:'1.0.0',artVersion:entries.some(t=>t.document.version==='0.6')?'0.6':entries.some(t=>t.document.version!=='0.1')?'0.5':'0.1',license:'MIT',templates:entries.slice().sort((a,b)=>a.id.localeCompare(b.id,'en'))};
}
const api={ID,USER,CATEGORIES,validate,catalog};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ArtCommunity=api;
})(typeof window==='undefined'?globalThis:window);
