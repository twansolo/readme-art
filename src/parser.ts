import {parseDocument,visit,isAlias} from "yaml";
import {schema,type Schema} from "./schema.js";
import {WIDGET_TYPES,ArtError,type Diagnostic,type Document} from "./types.js";
const own=(value:object,key:string)=>Object.prototype.hasOwnProperty.call(value,key);
export function safeHttps(value:string):boolean {
 try {const url=new URL(value);return value.startsWith("https://") && url.protocol==="https:" && !!url.hostname && !url.username && !url.password && !/[\s\\<>]/.test(value);}catch{return false;}
}
function check(s:Schema,v:unknown,path:string,errors:Diagnostic[]):void {
 const fail=(message:string)=>errors.push({path,message});
 if(s.oneOf){const options=s.oneOf.map(x=>{const e:Diagnostic[]=[];check(x,v,path,e);return e;});if(options.filter(e=>!e.length).length!==1){const typed=typeof v==="object"&&v!==null&&"type" in v?s.oneOf.findIndex(x=>x.properties?.type?.const===v.type):-1;if(typed>=0)errors.push(...options[typed]);else fail("does not match a supported variant");}return;}
 if(own(s,"const")&&v!==s.const){fail("expected "+JSON.stringify(s.const));return;}
 if(s.enum&&!s.enum.includes(v)){fail("expected one of "+s.enum.join(", "));return;}
 if(s.type==="object"){
  if(!v||typeof v!=="object"||Array.isArray(v)){fail("expected mapping");return;}
  const rec=v as Record<string,unknown>;
  for(const k of s.required??[])if(!own(rec,k))errors.push({path:path+"."+k,message:"required"});
  for(const k of Object.keys(rec)){if(!s.properties||!own(s.properties,k))errors.push({path:path+"."+k,message:"unknown property"});else check(s.properties[k],rec[k],path+"."+k,errors);}
 }else if(s.type==="array"){
  if(!Array.isArray(v)){fail("expected list");return;}
  if(v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity)){fail("invalid list length");return;}
  v.forEach((x,i)=>check(s.items!,x,path+"["+i+"]",errors));
 }else if(s.type==="string"){
  if(typeof v!=="string"){fail("expected string");return;}
  if(v.length<(s.minLength??0)||v.length>(s.maxLength??Infinity)||!v.trim())fail("invalid string length");
  if(s.pattern&&!new RegExp(s.pattern).test(v))fail("invalid string format");
 }else if(s.type==="integer"){
  if(typeof v!=="number"||!Number.isInteger(v)||v<(s.minimum??-Infinity)||v>(s.maximum??Infinity))fail("expected bounded integer");
 }
}
export function validate(value:unknown):Document {
 const errors:Diagnostic[]=[];check(schema,value,"$",errors);
 if(errors.length)throw new ArtError(errors);
 const doc=value as Document;
 if(doc.version==="0.1"&&doc.identity.gitlab!==undefined)errors.push({path:"$.version",message:"GitLab identity requires ART 0.2"});
 if(doc.identity.repository!==undefined&&(!["0.3","0.4","0.5","0.6"].includes(doc.version)||[".",".."].includes(doc.identity.repository.split("/")[1])))errors.push({path:"$.identity.repository",message:"repository requires ART 0.3 and a valid owner/name"});
 if(doc.identity.gitlabRepository!==undefined&&!["0.3","0.4","0.5","0.6"].includes(doc.version))errors.push({path:"$.identity.gitlabRepository",message:"GitLab repository requires ART 0.3"});
 if(doc.experience&&(!["0.4","0.5","0.6"].includes(doc.version)||doc.identity.repository||doc.identity.gitlabRepository||!doc.components.some(c=>c.type==="identity")))errors.push({path:"$.experience",message:"profile experience requires ART 0.4 through 0.6 and a user identity"});
 if(doc.experience?.custom&&!["0.5","0.6"].includes(doc.version))errors.push({path:"$.experience.custom",message:"custom theme requires ART 0.5"});
 if(doc.components.filter(c=>c.type==="identity").length>1||doc.components.filter(c=>c.type==="contribution-art").length>1)errors.push({path:"$.components",message:"at most one identity and one contribution-art component"});
 doc.components.forEach((c,i)=>{if(c.type==="links")c.links.forEach((l,j)=>{if(!safeHttps(l.url))errors.push({path:`$.components[${i}].links[${j}].url`,message:"expected absolute HTTPS URL without credentials"});});});
 doc.components.forEach((c,i)=>{
  if(c.type==="contribution-art"&&c.palette.startsWith("custom-")&&(!(doc.identity.repository||doc.identity.gitlabRepository)||c.style.startsWith("artist-")))errors.push({path:`$.components[${i}].palette`,message:"custom palettes require a repository and a standard artwork style"});
  if((WIDGET_TYPES as readonly string[]).includes(c.type)&&(!doc.experience||doc.version!=="0.6"))errors.push({path:`$.components[${i}]`,message:"widgets require an ART 0.6 personal profile experience"});
  if(c.type==="projects")c.items.forEach((p,j)=>{
   const segments=p.repo.split("/");
   if(segments.some(x=>x==="."||x==="..")||(p.provider==="github"&&(segments.length!==2||!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(segments[0]))))errors.push({path:`$.components[${i}].items[${j}].repo`,message:"invalid GitHub or GitLab repository path"});
  });
 });
 if(errors.length)throw new ArtError(errors);
 return doc;
}
export function parse(source:string):Document {
 if(typeof source!=="string"||new TextEncoder().encode(source).length>32768)throw new ArtError([{path:"$",message:"source must be at most 32 KiB"}]);
 try {
  const doc=parseDocument(source,{version:"1.2",strict:true,uniqueKeys:true,merge:false});
  if(doc.errors.length||doc.warnings.length)throw new ArtError([...doc.errors,...doc.warnings].map(e=>({path:e.linePos?.[0]?"line "+e.linePos[0].line+", column "+e.linePos[0].col:"$",message:e.message})));
  visit(doc,(_key,node)=>{if(isAlias(node)||(node&&typeof node==="object"&&(("anchor" in node&&node.anchor)||("tag" in node&&node.tag))))throw new ArtError([{path:"$",message:"YAML anchors, aliases and explicit tags are not allowed"}]);});
  return validate(doc.toJS({maxAliasCount:0}));
 }catch(e){if(e instanceof ArtError)throw e;throw new ArtError([{path:"$",message:e instanceof Error?e.message:"invalid document"}]);}
}
export function serialize(value:Document):string {
 // JSON is a portable YAML 1.2 subset and avoids implicit scalar typing.
 return JSON.stringify(validate(value),null,2)+"\n";
}
