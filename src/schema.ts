import {ART_STYLES,PALETTES,THEMES,VERSION,REPOSITORY_VERSION,GITLAB_VERSION,LEGACY_VERSION,EXPERIENCE_THEMES,EXPERIENCE_LAYOUTS,EXPERIENCE_VERSION,EXPERIENCE_FONTS,CREATOR_VERSION,PROJECT_STATES} from "./types.js";
type Schema = {type?:string; const?:unknown; enum?:readonly unknown[]; properties?:Record<string,Schema>; required?:string[]; additionalProperties?:boolean; items?:Schema; minItems?:number; maxItems?:number; minLength?:number; maxLength?:number; pattern?:string; minimum?:number; maximum?:number; oneOf?:Schema[]};
const str=(maxLength:number,pattern?:string):Schema=>({type:"string",minLength:1,maxLength,...(pattern?{pattern}:{})});
const obj=(properties:Record<string,Schema>, required:string[]):Schema=>({type:"object",properties,required,additionalProperties:false});
const plain=str(240,"^[^\\u0000-\\u001f\\u007f]+$");
const identityFields={gitlabRepository:str(400,"^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}(?:/[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99})+$"),repository:str(140,"^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?/[a-zA-Z0-9_.-]{1,100}$"),github:str(39,"^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$"),gitlab:str(255,"^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,253}[a-zA-Z0-9_-]$"),name:str(80,"^[^\\u0000-\\u001f\\u007f]+$"),title:str(120,"^[^\\u0000-\\u001f\\u007f]+$")};
const label=str(36,"^[^\\u0000-\\u001f\\u007f]+$");
const list=(items:Schema,maxItems:number):Schema=>({type:"array",minItems:1,maxItems,items});
const item=(type:string,props:Record<string,Schema>={},required:string[]=[])=>obj({type:{const:type},...props},["type",...required]);
export const schema = {
 $schema:"https://json-schema.org/draft/2020-12/schema",
 title:"README.art document v0.1, v0.2, v0.3, v0.4, v0.5 or v0.6",
 ...obj({
  format:{const:"readme-art"},version:{enum:[LEGACY_VERSION,GITLAB_VERSION,REPOSITORY_VERSION,EXPERIENCE_VERSION,CREATOR_VERSION,VERSION]},theme:{enum:THEMES},experience:obj({preset:{enum:EXPERIENCE_THEMES},layout:{enum:EXPERIENCE_LAYOUTS},custom:obj({background:str(7,"^#[0-9a-fA-F]{6}$"),panel:str(7,"^#[0-9a-fA-F]{6}$"),text:str(7,"^#[0-9a-fA-F]{6}$"),accent:str(7,"^#[0-9a-fA-F]{6}$"),border:str(7,"^#[0-9a-fA-F]{6}$"),font:{enum:EXPERIENCE_FONTS},radius:{type:"integer",minimum:0,maximum:24}},["background","panel","text","accent","border","font","radius"])},["preset","layout"]),
  identity:{...obj(identityFields,[]),oneOf:[obj({github:identityFields.github,name:identityFields.name,title:identityFields.title},["github"]),obj({gitlab:identityFields.gitlab,name:identityFields.name,title:identityFields.title},["gitlab"]),obj({repository:identityFields.repository,name:identityFields.name,title:identityFields.title},["repository"]),obj({gitlabRepository:identityFields.gitlabRepository,name:identityFields.name,title:identityFields.title},["gitlabRepository"])]},
  components:{type:"array",minItems:1,maxItems:12,items:{oneOf:[
   item("identity"),item("text",{text:plain},["text"]),
   item("links",{links:{type:"array",minItems:1,maxItems:6,items:obj({label:str(60,"^[^\\u0000-\\u001f\\u007f]+$"),url:str(512,"^https://[^\\s]+$")},["label","url"])}},["links"]),
   item("contribution-art",{style:{enum:ART_STYLES},palette:{oneOf:[{enum:PALETTES},str(48,"^custom-[0-9a-fA-F]{6}(-[0-9a-fA-F]{6}){5}$")]},year:{oneOf:[{const:"live"},{type:"integer",minimum:2007,maximum:9999}]}},["style","palette","year"]),
   item("banner",{heading:label,subtitle:str(120,"^[^\\u0000-\\u001f\\u007f]+$")},["heading","subtitle"]),
   item("stack",{items:list(label,8)},["items"]),
   item("badges",{items:list(label,6)},["items"]),
   item("projects",{items:list(obj({name:label,provider:{enum:["github","gitlab"]},repo:identityFields.gitlabRepository,description:str(100,"^[^\\u0000-\\u001f\\u007f]+$")},["name","provider","repo","description"]),3)},["items"]),
   item("timeline",{items:list(obj({date:str(7,"^[0-9]{4}-(0[1-9]|1[0-2])$"),title:label,description:str(100,"^[^\\u0000-\\u001f\\u007f]+$")},["date","title","description"]),3)},["items"]),
   item("status",{items:list(obj({label,state:{enum:PROJECT_STATES}},["label","state"]),5)},["items"])
  ]}}
 },["format","version","theme","identity","components"])
} satisfies Schema & {$schema:string;title:string};
export type {Schema};
