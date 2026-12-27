import {identityHandle,type Document} from "./types.js";
const xml=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
const presets={
 retro:{bg:"#eee3ff",panel:"#f8f2ff",ink:"#321747",accent:"#a728a8",secondary:"#ee79b8",font:"monospace",label:"INTERNET / PERSONAL PAGE"},
 terminal:{bg:"#081410",panel:"#10251c",ink:"#d5f8dc",accent:"#8bff9f",secondary:"#2e7c60",font:"monospace",label:"USER / ONLINE"},
 deco:{bg:"#121b23",panel:"#1f2c34",ink:"#f4e9d0",accent:"#d1ad69",secondary:"#836d42",font:"Georgia,serif",label:"THE DEVELOPER COLLECTION"},
 cyberpunk:{bg:"#100c22",panel:"#1b1634",ink:"#f0eaff",accent:"#f25bd4",secondary:"#3bdde8",font:"monospace",label:"NETWORK / IDENTITY"},
 minimal:{bg:"#f2f0eb",panel:"#ffffff",ink:"#202827",accent:"#24574b",secondary:"#97aaa1",font:"Arial,sans-serif",label:"DEVELOPER PROFILE"}
};
export function renderExperienceSvg(doc:Document,weeks:number[]|null):string{
 const experience=doc.experience!,p=presets[experience.preset],handle="@"+identityHandle(doc.identity),name=doc.identity.name??handle;
 const activity=doc.components.some(c=>c.type==="contribution-art");
 const stacked=experience.layout==="stacked",height=stacked?560:410,parts:string[]=[];
 const rect=(x:number,y:number,w:number,h:number,fill:string,stroke="none",rx=0)=>parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`);
 const line=(x:number,y:number,x2:number,y2:number,stroke=p.secondary)=>parts.push(`<path d="M${x} ${y}L${x2} ${y2}" stroke="${stroke}" fill="none"/>`);
 const text=(x:number,y:number,value:string,size:number,color=p.ink,weight="400")=>parts.push(`<text x="${x}" y="${y}" fill="${color}" font-family="${p.font}" font-size="${size}" font-weight="${weight}">${xml(value)}</text>`);
 const wrap=(value:string,max:number)=>{const chars=Array.from(value);const result:string[]=[];while(chars.length){let n=Math.min(max,chars.length);if(n<chars.length){const space=chars.slice(0,n).lastIndexOf(" ");if(space>max/2)n=space;}result.push(chars.splice(0,n).join("").trim());while(chars[0]===" ")chars.shift();}return result;};
 rect(0,0,960,height,p.bg);rect(18,18,924,height-36,"none",p.secondary,experience.preset==="minimal"?15:0);
 if(experience.preset==="retro"){rect(28,28,904,30,p.accent);text(42,49,"★  "+p.label,13,"#ffffff","700");for(let i=0;i<12;i++)rect(746+i*13,39,7,7,i%2?p.secondary:"#fff");}
 else if(experience.preset==="deco"){for(let i=0;i<5;i++){line(30+i*8,35,132,35+i*8,p.accent);line(930-i*8,35,828,35+i*8,p.accent);}text(148,54,p.label,15,p.accent);}
 else{line(31,65,929,65,p.secondary);text(40,49,p.label,14,p.accent,"700");if(experience.preset==="terminal")text(820,49,"● READY",13,p.accent);if(experience.preset==="cyberpunk")for(let i=0;i<9;i++)line(795+i*14,38,810+i*14,53,p.accent);}
 const panelY=88,panelH=stacked?226:280,mainW=stacked?884:550;
 rect(38,panelY,mainW,panelH,p.panel,p.secondary,experience.preset==="minimal"?12:0);
 const clipped=(v:string,max:number,limit:number)=>{const items=wrap(v,max);return items.length>limit?[...items.slice(0,limit-1),items[limit-1].slice(0,max-1)+"…"]:items;};
 const nameLines=clipped(name,stacked?35:28,2);let y=panelY+52;const nameSize=stacked?34:27;
 for(const l of nameLines){text(55,y,l,nameSize,p.ink,"700");y+=nameSize+5;}
 text(55,y+4,clipped(handle,stacked?85:60,1)[0]??"",14,p.accent);y+=28;
 for(const l of clipped(doc.identity.title??"",stacked?73:44,3)){text(55,y,l,15,p.ink);y+=21;}
 const px=stacked?38:608,py=stacked?336:88,pw=stacked?884:314,ph=stacked?180:280;
 rect(px,py,pw,ph,p.panel,p.secondary,experience.preset==="minimal"?12:0);
 text(px+18,py+32,"ACTIVITY / "+(!activity?"HIDDEN":weeks?"CALENDAR":"PUBLIC ACTIVITY"),13,p.accent,"700");
 if(weeks){const max=Math.max(1,...weeks),w=(pw-36)/53;weeks.forEach((n,i)=>{const h=Math.max(2,Math.sqrt(n/max)*65);rect(px+18+i*w,py+118-h,Math.max(2,w-1),h,n?p.accent:p.secondary);});text(px+18,py+145,weeks.reduce((a,b)=>a+b,0)+" contributions",14);}
 else{for(let i=0;i<9;i++)line(px+18,py+52+i*8,px+pw-18,py+52+i*8,p.secondary);text(px+18,py+145,activity?"Calendar not supplied":"Activity artwork hidden",14);}
 const footerY=height-28;text(39,footerY,"README.art  /  "+experience.preset.toUpperCase(),12,p.accent);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img"><title>${xml(name)} — ${experience.preset} ART profile</title>${parts.join("")}</svg>\n`;
}
