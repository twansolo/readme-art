import {artistSvg,artistComposition,isArtistStyle,type ArtistStyle} from "./artists.js";
import {renderExperienceSvg} from "./experience.js";
import {safeHttps,validate} from "./parser.js";
import {identityHandle,repositoryHandle,identityProvider,profileUrl,ArtError,type Calendar,type CompileOptions,type Document} from "./types.js";
const xml=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
const md=(v:string)=>v.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]!)).replace(/[\\`*_{}\[\]()#+.!|~>-]/g,"\\$&");
const url=(v:string)=>{if(v==="./art.svg")return v;if(!safeHttps(v))throw new ArtError([{path:"asset",message:"unsafe URL"}]);return new URL(v).href.replace(/[()]/g,c=>c==="("?"%28":"%29");};
const colors={paper:["#fff6e7","#1a2126","#ed390e"],midnight:["#11152b","#f7e8ca","#eb805b"],terminal:["#101b19","#ccecc1","#81e796"]};
export function renderMarkdown(input:Document,options:CompileOptions={}):string {
 const doc=validate(input), identity=doc.identity;
 const handle=repositoryHandle(identity)??"@"+identityHandle(identity);
 const sections=doc.components.map(c=>{
  switch(c.type){
   case "identity":return (["0.5","0.6"].includes(doc.version)&&doc.experience?"![Profile experience for "+md(identity.name??handle)+"](./art.svg)\n\n":"")+"# "+md(identity.name??handle)+(identity.title?"\n\n"+md(identity.title):"")+"\n\n["+(repositoryHandle(identity)?(identityProvider(identity)==="gitlab"?"GitLab repository":"GitHub repository"):identityProvider(identity)==="gitlab"?"GitLab":"GitHub")+"]("+profileUrl(identity)+")";
   case "text":return md(c.text);
   case "links":return c.links.map(l=>"- ["+md(l.label)+"]("+url(l.url)+")").join("\n");
   case "banner":return "## "+md(c.heading)+"\n\n"+md(c.subtitle);
   case "stack":return "## Technology stack\n\n"+c.items.map(v=>md(v)).join(" · ");
   case "badges":return "## Personal badges (self-described)\n\n"+c.items.map(v=>"- "+md(v)).join("\n");
   case "projects":return "## Featured projects\n\n"+c.items.map(p=>"- ["+md(p.name)+"]("+url("https://"+(p.provider==="github"?"github.com":"gitlab.com")+"/"+p.repo)+") — "+md(p.description)).join("\n");
   case "timeline":return "## Career & project timeline\n\n"+c.items.map(p=>"- **"+md(p.date)+" · "+md(p.title)+"** — "+md(p.description)).join("\n");
   case "status":return "## Project status (self-reported)\n\n"+c.items.map(p=>"- "+md(p.label)+": "+md(p.state)).join("\n");
   case "contribution-art":{
    if(doc.experience&&!options.contributionAsset)return "";
    const asset=options.contributionAsset?.(c,identity)??{image:"./art.svg",alt:(repositoryHandle(identity)?"Default-branch commit artwork for ":"Contribution artwork for ")+handle};
    const image="!["+md(asset.alt??(repositoryHandle(identity)?"Default-branch commit artwork for ":"Contribution artwork for ")+handle)+"]("+url(asset.image)+")";
    return asset.href?"["+image+"]("+url(asset.href)+")":image;
   }
  }
 });
 return (doc.experience&&!["0.5","0.6"].includes(doc.version)?"![Profile experience for "+md(identity.name??handle)+"](./art.svg)\n\n":"")+sections.filter(Boolean).join("\n\n")+"\n";
}
function counts(calendar:Calendar|undefined,year:number|"live"):number[]|null{
 if(!calendar)return null;
 if(!Number.isInteger(calendar.year)||calendar.year<2007||calendar.year>9999||(year!=="live"&&year!==calendar.year)||calendar.days.length>366)throw new ArtError([{path:"calendar",message:"invalid or mismatched calendar year"}]);
 const weeks=Array<number>(53).fill(0);const seen=new Set<string>();
 for(const [date,n] of calendar.days){
  const stamp=Date.parse(date+"T00:00:00Z");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==date||!date.startsWith(String(calendar.year)+"-")||!Number.isSafeInteger(n)||n<0||n>1000000||seen.has(date))throw new ArtError([{path:"calendar.days",message:"invalid, duplicate, or out-of-year day"}]);
  seen.add(date);weeks[Math.floor((stamp-Date.UTC(calendar.year,0,1))/86400000/7)]+=n;
 }
 return weeks;
}
export function renderArtistCalendar(style:ArtistStyle,calendar:Calendar,label:string,repository=false):string{
 if(!isArtistStyle(style)||typeof label!=="string")throw Error("Invalid artist artwork");
 return artistSvg(style,counts(calendar,"live"),label,calendar.year,repository?"default-branch commits":"contributions");
}
export function renderSvg(input:Document,options:CompileOptions={}):string{
 const doc=validate(input),[bg,ink,accent]=colors[doc.theme];
 if(doc.experience){const component=doc.components.find(c=>c.type==="contribution-art");return renderExperienceSvg(doc,component?counts(options.calendar,component.year):null);}
 const handle=repositoryHandle(doc.identity)??"@"+identityHandle(doc.identity);
 let y=44;const parts:string[]=[];
 const text=(x:number,v:string,size=20,color=ink)=>parts.push(`<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" fill="${color}">${xml(v)}</text>`);
 const lines=(v:string,size=18)=>{const width=Math.floor(860/(size*.65));const chars=Array.from(v);for(let i=0;i<chars.length;i+=width){text(32,chars.slice(i,i+width).join(""),size);y+=size+8;}};
 for(const c of doc.components){
  if(c.type==="identity"){
   lines(doc.identity.name??handle,30);
   if(doc.identity.title)lines(doc.identity.title,18);
   lines(handle,16);
  }else if(c.type==="text"){lines(c.text);}
  else if(c.type==="links"){for(const l of c.links){lines(l.label+" · "+l.url,15);}}
  else if(c.type==="contribution-art"){
   const data=counts(options.calendar,c.year);
   text(32,(repositoryHandle(doc.identity)?"DEFAULT-BRANCH COMMITS · ":"CONTRIBUTIONS · ")+(c.year==="live"?(options.calendar?.year??"LIVE"):c.year),18,accent);y+=28;
   if(isArtistStyle(c.style)){
    parts.push(`<svg x="32" y="${y}" width="896" height="219" viewBox="0 0 900 220" data-artist="${c.style}" overflow="hidden">${artistComposition(c.style,data)}</svg>`);y+=240;
    if(data){text(32,data.reduce((a,b)=>a+b,0)+(repositoryHandle(doc.identity)?" commits":" contributions"),16);y+=26;}
   }else if(data){
    const high=Math.max(1,...data);
    data.forEach((n,i)=>{const h=Math.max(2,Math.round(Math.sqrt(n/high)*104));parts.push(`<rect x="${32+i*17}" y="${y+104-h}" width="13" height="${h}" rx="2" fill="${accent}" opacity="${n?1:0.18}"/>`);});y+=128;
    text(32,data.reduce((a,b)=>a+b,0)+(repositoryHandle(doc.identity)?" commits":" contributions"),16);y+=26;
   }else{lines("Calendar data not supplied",16);}
   text(32,isArtistStyle(c.style)?"Artist Series · weekly activity":"Reference chart · requested "+c.style+" / "+c.palette,14);y+=26;
  }
  y+=16;
 }
 const height=y+16;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img"><title>${xml(doc.identity.name??handle)} — ART ${repositoryHandle(doc.identity)?"repository":"profile"}</title><rect width="960" height="${height}" fill="${bg}"/>${parts.join("")}</svg>\n`;
}
