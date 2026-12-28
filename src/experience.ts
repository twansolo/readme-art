import type {ArtistSeed} from "./dna.js";
import {artistComposition,isArtistStyle} from "./artists.js";
import {identityHandle,type Document} from "./types.js";
const xml=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
const presets={
 retro:{bg:"#eee3ff",panel:"#f8f2ff",ink:"#321747",accent:"#a728a8",secondary:"#ee79b8",font:"monospace",label:"INTERNET / PERSONAL PAGE"},
 terminal:{bg:"#081410",panel:"#10251c",ink:"#d5f8dc",accent:"#8bff9f",secondary:"#2e7c60",font:"monospace",label:"USER / ONLINE"},
 deco:{bg:"#121b23",panel:"#1f2c34",ink:"#f4e9d0",accent:"#d1ad69",secondary:"#836d42",font:"Georgia,serif",label:"THE DEVELOPER COLLECTION"},
 cyberpunk:{bg:"#100c22",panel:"#1b1634",ink:"#f0eaff",accent:"#f25bd4",secondary:"#3bdde8",font:"monospace",label:"NETWORK / IDENTITY"},
 minimal:{bg:"#f2f0eb",panel:"#ffffff",ink:"#202827",accent:"#24574b",secondary:"#97aaa1",font:"Arial,sans-serif",label:"DEVELOPER PROFILE"}
};
export function renderExperienceSvg(doc:Document,weeks:number[]|null,seed?:ArtistSeed):string{
 if(doc.version==="0.5"||doc.version==="0.6")return renderCreatorSvg(doc,weeks,seed);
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
 const artist=doc.components.find(c=>c.type==="contribution-art");
 if(artist&&isArtistStyle(artist.style)){parts.push(`<svg x="${px+18}" y="${py+42}" width="${pw-36}" height="102" viewBox="0 0 900 220" data-artist="${artist.style}" overflow="hidden">${artistComposition(artist.style,weeks,seed)}</svg>`);if(weeks)text(px+18,py+164,weeks.reduce((a,b)=>a+b,0)+" contributions",14);}
 else if(weeks){const max=Math.max(1,...weeks),w=(pw-36)/53;weeks.forEach((n,i)=>{const h=Math.max(2,Math.sqrt(n/max)*65);rect(px+18+i*w,py+118-h,Math.max(2,w-1),h,n?p.accent:p.secondary);});text(px+18,py+145,weeks.reduce((a,b)=>a+b,0)+" contributions",14);}
 else{for(let i=0;i<9;i++)line(px+18,py+52+i*8,px+pw-18,py+52+i*8,p.secondary);text(px+18,py+145,activity?"Calendar not supplied":"Activity artwork hidden",14);}
 const footerY=height-28;text(39,footerY,"README.art  /  "+experience.preset.toUpperCase(),12,p.accent);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img"><title>${xml(name)} — ${experience.preset} ART profile</title>${parts.join("")}</svg>\n`;
}

// ART 0.5: ordered visual cards. Free-form CSS, HTML, fonts and URLs are never interpreted.
export function renderCreatorSvg(doc:Document,weeks:number[]|null,seed?:ArtistSeed):string {
 const experience=doc.experience!,base=presets[experience.preset],c=experience.custom;
 const p={bg:c?.background??base.bg,panel:c?.panel??base.panel,ink:c?.text??base.ink,accent:c?.accent??base.accent,border:c?.border??base.secondary,font:c?({mono:"monospace",serif:"Georgia,serif",sans:"Arial,sans-serif"}[c.font]):base.font};
 const radius=c?.radius??(experience.preset==="minimal"?15:0),cols=experience.layout==="stacked"?1:2;
 const gap=16,width=(884-(cols-1)*gap)/cols,cardH=224,rows=Math.ceil(doc.components.length/cols),height=92+rows*(cardH+gap)+34;
 const parts:string[]=[];
 const rect=(x:number,y:number,w:number,h:number,fill:string,stroke="none",rx=0)=>parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`);
 const line=(x:number,y:number,x2:number,y2:number)=>parts.push(`<path d="M${x} ${y}L${x2} ${y2}" stroke="${p.border}" fill="none"/>`);
 const text=(x:number,y:number,value:string,size=16,color=p.ink,weight="400")=>parts.push(`<text x="${x}" y="${y}" fill="${color}" font-family="${p.font}" font-size="${size}" font-weight="${weight}">${xml(value)}</text>`);
 const wrap=(v:string,limit:number,max:number)=>{const chars=Array.from(v),lines:string[]=[];while(chars.length&&lines.length<max){let n=Math.min(limit,chars.length);const space=chars.slice(0,n).lastIndexOf(" ");if(n<chars.length&&space>limit/2)n=space;const line=chars.splice(0,n).join("").trim();while(chars[0]===" ")chars.shift();lines.push(line);}if(chars.length)lines[lines.length-1]=Array.from(lines[lines.length-1]).slice(0,limit-1).join("")+"…";return lines;};
 rect(0,0,960,height,p.bg);rect(18,18,924,height-36,"none",p.border,radius);
 rect(38,34,884,40,p.panel,p.border,radius);text(54,60,base.label,15,p.accent,"700");
 for(let i=0;i<5;i++)rect(814+i*18,48,9,9,i%2?p.border:p.accent);
 doc.components.forEach((component,i)=>{
  const x=38+(i%cols)*(width+gap),y=92+Math.floor(i/cols)*(cardH+gap),limit=Math.floor((width-36)/12);
  rect(x,y,width,cardH,p.panel,p.border,radius);rect(x+14,y+16,6,16,p.accent,"none",2);
  text(x+30,y+30,({identity:"PROFILE","contribution-art":"PUBLIC ACTIVITY",text:"ABOUT",links:"LINKS",banner:"BANNER",stack:"TECH STACK",badges:"PERSONAL BADGES",projects:"FEATURED PROJECTS",timeline:"TIMELINE",status:"PROJECT STATUS"})[component.type],13,p.accent,"700");
  line(x+16,y+44,x+width-16,y+44);
  if(component.type==="identity"){
   const name=doc.identity.name??"@"+identityHandle(doc.identity);let pos=y+80;
   for(const l of wrap(name,Math.floor((width-36)/18),2)){text(x+18,pos,l,27,p.ink,"700");pos+=31}
   text(x+18,pos,wrap("@"+identityHandle(doc.identity),limit,1)[0]??"",14,p.accent);pos+=25;
   for(const l of wrap(doc.identity.title??"",limit,3)){if(pos<=y+208)text(x+18,pos,l,14);pos+=17;}
  }else if(component.type==="text"){
   wrap(component.text,limit,7).forEach((l,j)=>text(x+18,y+72+j*20,l,16));
  }else if(component.type==="links"){
   component.links.forEach((l,j)=>text(x+18,y+72+j*25,"↗ "+wrap(l.label,limit-2,1)[0],16));
  }else if(component.type==="banner"){
   rect(x+18,y+60,width-36,142,p.bg,p.border,radius);
   wrap(component.heading,Math.max(12,Math.floor((width-64)/16)),2).forEach((l,j)=>text(x+30,y+93+j*28,l,24,p.accent,"700"));
   wrap(component.subtitle,Math.max(15,Math.floor((width-64)/11)),3).forEach((l,j)=>text(x+30,y+157+j*17,l,14));
  }else if(component.type==="stack"||component.type==="badges"){
   const n=component.type==="stack"?2:1,chipW=(width-48-(n-1)*8)/n;
   component.items.forEach((v,j)=>{const xx=x+18+(j%n)*(chipW+8),yy=y+58+Math.floor(j/n)*24;rect(xx,yy,chipW,21,p.bg,p.border,Math.min(radius,10));text(xx+8,yy+15,wrap(v,Math.max(7,Math.floor((chipW-16)/9)),1)[0]??"",12,p.ink);});
  }else if(component.type==="projects"||component.type==="timeline"){
   component.items.forEach((v,j)=>{const yy=y+65+j*49;
    if("repo" in v){text(x+18,yy,"↗ "+(wrap(v.name,limit-2,1)[0]??""),15,p.accent,"700");text(x+18,yy+18,wrap(v.provider.toUpperCase()+" · "+v.description,limit,1)[0]??"",12);}
    else{text(x+18,yy,wrap(v.date+" "+v.title,limit,1)[0]??"",14,p.accent,"700");text(x+18,yy+18,wrap(v.description,limit,1)[0]??"",12);}
   });
  }else if(component.type==="status"){
   component.items.forEach((v,j)=>{const yy=y+72+j*28;rect(x+18,yy-12,8,8,p.accent,"none",4);text(x+35,yy,wrap(v.label,Math.max(10,limit-12),1)[0]??"",14);text(x+width-102,yy,v.state.toUpperCase(),12,p.accent,"700");});
  }else if(component.type==="contribution-art"&&isArtistStyle(component.style)){
   parts.push(`<svg x="${x+18}" y="${y+52}" width="${width-36}" height="130" viewBox="0 0 900 220" data-artist="${component.style}" overflow="hidden">${artistComposition(component.style,weeks,seed)}</svg>`);
   if(weeks)text(x+18,y+204,weeks.reduce((a,b)=>a+b,0)+" contributions"+(seed?" · DNA "+seed.manifest.artworkDNA.slice(0,12).toUpperCase():""),14);
  }else if(weeks){
   const high=Math.max(1,...weeks),bar=(width-36)/53;
   weeks.forEach((n,j)=>{const h=Math.max(2,Math.sqrt(n/high)*100);rect(x+18+j*bar,y+165-h,Math.max(2,bar-1),h,n?p.accent:p.border);});
   text(x+18,y+194,weeks.reduce((a,b)=>a+b,0)+" contributions",14);
  }else{
   for(let j=0;j<6;j++)line(x+18,y+62+j*16,x+width-18,y+62+j*16);
   text(x+18,y+194,"Calendar not supplied",14);
  }
 });
 text(39,height-28,"README.art / "+experience.preset.toUpperCase(),12,p.accent);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img"><title>${xml(doc.identity.name??identityHandle(doc.identity))} — ART Creator profile</title>${parts.join("")}</svg>\n`;
}
