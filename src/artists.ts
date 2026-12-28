import {weekVariation,type ArtistSeed} from "./dna.js";
// Original, deterministic, calendar-driven visual studies; no source artwork or external assets.
export const ARTIST_STYLES = ["artist-van-gogh","artist-monet","artist-mondrian","artist-kandinsky","artist-klimt","artist-hokusai","artist-okeeffe","artist-rodin","artist-brancusi","artist-michelangelo"] as const;
export type ArtistStyle=typeof ARTIST_STYLES[number];
export const ARTIST_TITLES:Record<ArtistStyle,string>={
 "artist-van-gogh":"Vincent van Gogh","artist-monet":"Claude Monet","artist-mondrian":"Piet Mondrian","artist-kandinsky":"Wassily Kandinsky","artist-klimt":"Gustav Klimt","artist-hokusai":"Katsushika Hokusai","artist-okeeffe":"Georgia O’Keeffe","artist-rodin":"Auguste Rodin","artist-brancusi":"Constantin Brâncuși","artist-michelangelo":"Michelangelo"
};
export const isArtistStyle=(value:unknown):value is ArtistStyle=>typeof value==="string"&&(ARTIST_STYLES as readonly string[]).includes(value);
const W=900,H=220;
const f=(n:number)=>Math.round(n*100)/100;
const palettes:Record<ArtistStyle,readonly string[]>={
 "artist-van-gogh":["#14274d","#254c85","#477cbd","#e8be50","#f8df8a","#698eb8"],
 "artist-monet":["#d9e2d5","#a2b9ae","#809daf","#9b9ab5","#d3a5b3","#eae7cb"],
 "artist-mondrian":["#faf7e9","#e1b72c","#b72826","#204c97","#161819","#e7e4d8"],
 "artist-kandinsky":["#f4dfb7","#d85836","#204b88","#c39b24","#3a284d","#529991"],
 "artist-klimt":["#3b2e1e","#835b23","#bf8e32","#f6d578","#e8b349","#eee3bb"],
 "artist-hokusai":["#ecdfbd","#839da7","#537b99","#234e76","#162d48","#f6f1d9"],
 "artist-okeeffe":["#f0c9b5","#c48577","#9a5263","#783947","#efdfbf","#e9a17d"],
 "artist-rodin":["#263632","#435b4c","#697966","#a58b60","#c6ad80","#192a2b"],
 "artist-brancusi":["#eae1cb","#8b6835","#b78d45","#e1bd70","#fae6a9","#62583d"],
 "artist-michelangelo":["#ddd9d0","#b8b2a6","#eeebe4","#9a9388","#f8f6ed","#726c65"]
};
const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
// Always chronological. Only 53 normalized weekly aggregates are accepted; no random or network input.
export function artistComposition(style:ArtistStyle,weeks:readonly number[]|null,seed?:ArtistSeed):string{
 if(!isArtistStyle(style))throw Error("Unknown artist style");
 if(weeks!==null&&(weeks.length!==53||weeks.some(n=>!Number.isSafeInteger(n)||n<0||n>366000000)))throw Error("Invalid weekly activity");
 const p=palettes[style],out:string[]=[];
 const rect=(x:number,y:number,w:number,h:number,c:string,rx=0,o=1)=>out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(rx)}" fill="${c}" opacity="${o}"/>`);
 const ellipse=(x:number,y:number,rx:number,ry:number,c:string,o=1,angle=0)=>out.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" opacity="${o}" transform="rotate(${f(angle)} ${f(x)} ${f(y)})"/>`);
 const path=(d:string,c:string,stroke="none",sw=1,o=1)=>out.push(`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`);
 const polygon=(pts:number[][],c:string,o=1)=>out.push(`<polygon points="${pts.map(a=>a.map(f).join(",")).join(" ")}" fill="${c}" opacity="${o}"/>`);
 const line=(x:number,y:number,x2:number,y2:number,c:string,sw=1,o=1)=>path(`M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}`,"none",c,sw,o);
 rect(0,0,W,H,p[0]);
 if(weeks===null)return out.join("")+`<text x="450" y="116" text-anchor="middle" font-family="sans-serif" font-size="21" fill="${["artist-van-gogh","artist-klimt","artist-rodin"].includes(style)?p[4]: "#302d29"}">Calendar not supplied</text>`;
 if(seed)out.push(`<g data-art-dna="${seed.manifest.artworkDNA}" data-calendar-dna="${seed.manifest.calendarDNA}" data-dna-version="${seed.manifest.version}" data-renderer="${seed.manifest.renderer}">`);
 const variation=Array.from({length:53},(_,i)=>weekVariation(seed,i)),jitter=(i:number)=>(variation[i]-.5),frequency=(i:number)=>seed?.activeDays[i]??0;
 const max=Math.max(1,...weeks),v=weeks.map(n=>Math.sqrt(n/max)),step=W/53;
 const each=(fn:(i:number,s:number,n:number)=>void)=>v.forEach((s,i)=>{out.push(`<g data-week="${i+1}"><title>Week ${i+1}: ${weeks[i]} ${seed?.manifest.metric??"contributions"}${seed?" · "+frequency(i)+" active days":""}</title>`);fn(i,s,weeks[i]);out.push("</g>")});
 const x=(i:number)=>(i+.5)*step;
 const wave=(i:number)=>Math.sin(i*.54)*21+Math.cos(i*.19)*11+jitter(i)*18;
 switch(style){
 case "artist-van-gogh":
  // A sky of short, curved impasto marks. Weekly activity controls stroke count and orbit size.
  each((i,s,n)=>{const cx=x(i),cy=109+wave(i),count=n?3+Math.round(s*10)+Math.min(3,frequency(i)):1;
   for(let j=0;j<count;j++){const a=i*.37+j*1.73+jitter(i)*1.4,r=9+j*4+s*13,xx=cx+Math.cos(a)*r,yy=cy+Math.sin(a)*r;const len=6+15*s;
    path(`M${f(xx)} ${f(yy)}q${f(-Math.sin(a)*len)} ${f(Math.cos(a)*len)} ${f(-Math.sin(a+.4)*len*1.6)} ${f(Math.cos(a+.4)*len*1.6)}`,"none",n?p[1+(i+j)%5]:p[1],n?2+s*3:1,.94);}
   if(n)ellipse(cx,cy,2+s*6,2+s*5,p[3],.97);
  });break;
 case "artist-monet":
  // Layered stippled water and reflected color. More activity lays down broader, denser dabs.
  each((i,s,n)=>{const cx=x(i),cy=108+wave(i)*.75;
   for(let j=0;j<2+Math.floor(s*8)+Math.min(3,frequency(i));j++){const yy=22+((i*47+j*31)%176),xx=cx+Math.sin(i*2+j)*10;ellipse(xx,yy,5+s*14,2+s*5,p[1+(i+j)%5],.72,Math.sin(j+i)*14+jitter(i)*22);}
   if(n){ellipse(cx,cy,6+17*s,4+8*s,p[4],.85,-12);ellipse(cx+2,cy-3,4+8*s,2+3*s,p[5],.9,16);}
  });break;
 case "artist-mondrian":
  // Orthogonal modular cells with activity-proportional partitions and a primary-color focal block.
  // Recursive unequal splits make a balanced composition: week area is weighted by its activity.
  {const cells:{x:number;y:number;w:number;h:number}[]=[],weights=v.map(s=>1+s*3);
   const partition=(a:number,b:number,xx:number,yy:number,w:number,h:number)=>{if(b-a===1){cells[a]={x:xx,y:yy,w,h};return;}
    const m=a+Math.floor((b-a)/2),fraction=weights.slice(a,m).reduce((x,y)=>x+y,0)/weights.slice(a,b).reduce((x,y)=>x+y,0);
    if(w>h*1.4){partition(a,m,xx,yy,w*fraction,h);partition(m,b,xx+w*fraction,yy,w*(1-fraction),h);}
    else{partition(a,m,xx,yy,w,h*fraction);partition(m,b,xx,yy+h*fraction,w,h*(1-fraction));}};
   partition(0,53,0,0,W,H);rect(0,0,W,H,p[4]);
   each((i,s,n)=>{const {x:xx,y:yy,w,h}=cells[i];rect(xx+2,yy+2,Math.max(0,w-4),Math.max(0,h-4),n&&((i%4===0)||s>.87)?p[1+(i+Math.floor(variation[i]*3))%3]:seed&&variation[i]>.8?p[5]:p[0]);});}break;
 case "artist-kandinsky":
  // Abstract musical geometry: circles, triangles, points and oblique lines respond to intensity.
  each((i,s,n)=>{const cx=x(i),cy=110+wave(i)*2,r=3+s*25,c=p[1+(i+Math.floor(variation[i]*5))%5];
   line(cx-9,cy+26,cx+12,cy-28,p[4],.7+s*2,.8);
   if(i%3===0){ellipse(cx,cy,r,r,c,.92);if(n)ellipse(cx,cy,r*.38,r*.38,p[0]);}
   else if(i%3===1)polygon([[cx,cy-r],[cx+r,cy+r],[cx-r,cy+r]],c,.88);
   else {polygon([[cx-r,cy],[cx,cy-r],[cx+r,cy],[cx,cy+r]],c,.92);if(n)line(cx-r,cy,cx+r,cy,p[0],2);}
   if(n)ellipse(cx+7,cy-33,1+s*3,1+s*3,p[3]);
  });break;
 case "artist-klimt":
  // Ornament made from mosaic tesserae. Each week occupies a vertical tile, with gold tessera size tied to work.
  each((i,s,n)=>{const cx=x(i),h=10+s*200,top=(H-h)/2;rect(cx-step/2+1,top,step-2,h,n?p[1+i%4]:p[1],2);
   for(let j=0;j<1+Math.floor(s*12);j++){const yy=top+4+j*(h-8)/Math.max(1,Math.floor(s*12));const rr=2+s*4;
    if((j+Math.floor(variation[i]*2))%2)ellipse(cx,yy,rr,rr,p[(i+j)%2?3:5]);else rect(cx-rr,yy-rr,rr*2,rr*2,p[(i+j)%2?4:2],1);}
   if(n)path(`M${f(cx-5)} ${f(top+8)}q10 -8 10 3q-8 8 -8 0`,"none",p[5],1);
  });break;
 case "artist-hokusai": {
  // Woodblock-inspired ocean swells. Each week's contribution level alters layered wave crests.
  for(let layer=0;layer<4;layer++){const ys=v.map((s,i)=>106+layer*28+Math.sin(i*.36+layer*.4)*26+jitter(i)*13-s*(61-layer*11));
   let d=`M0 ${H}L0 ${f(ys[0])}`;for(let i=0;i<52;i++)d+=` Q${f(x(i))} ${f(ys[i])} ${f((x(i)+x(i+1))/2)} ${f((ys[i]+ys[i+1])/2)}`;d+=` L900 ${f(ys[52])}L900 ${H}Z`;path(d,p[2+Math.min(layer,2)]); }
  each((i,s,n)=>{const cx=x(i),yy=106+Math.sin(i*.36)*17-s*61+jitter(i)*13;if(n){path(`M${f(cx-8)} ${f(yy+7)}q10 -${f(8+s*14)} 17 -3`,"none",p[5],1+s*3);ellipse(cx+5,yy-5,1+s*2,1+s,p[5]);}else line(cx-3,yy,cx+3,yy,p[1],1);});break;
 }
 case "artist-okeeffe":
  // Organic petals over a desert ground; overlapping forms grow from the contribution sequence.
  each((i,s,n)=>{const cx=x(i),cy=110+wave(i)*.8,rx=4+s*23,ry=7+s*55,a=Math.sin(i*.4)*38+jitter(i)*32;
   ellipse(cx,cy,rx,ry,p[1+i%4],.85,a);
   if(n){ellipse(cx,cy,rx*.67,ry*.74,p[4+i%2],.82,a+10);ellipse(cx,cy,rx*.27,ry*.48,p[3],.8,a-5);}
  });break;
 case "artist-rodin":
  // Faceted, patinated bronze relief. Taller activity masses reveal lit faces and fine chisel grooves.
  each((i,s,n)=>{const cx=x(i),cy=111+wave(i)*.9,h=5+s*79,w=4+s*18;
   // Asymmetric cast relief fragments with bevelled facets and chisel marks.
   polygon([[cx-w,cy+h*.6],[cx-w*.8,cy-h*.48],[cx-2,cy-h],[cx+w*.8,cy-h*.7],[cx+w,cy+h*.1],[cx+w*.4,cy+h]],n?p[2]:p[1]);
   polygon([[cx-2,cy-h],[cx+w*.8,cy-h*.7],[cx+w,cy+h*.1],[cx+w*.4,cy+h],[cx,cy+h*.45]],p[5]);
   polygon([[cx-w*.8,cy-h*.48],[cx-2,cy-h],[cx+2,cy-h*.45],[cx-w*.45,cy-h*.18]],p[4]);
   for(let j=0;j<1+Math.floor(s*8);j++){const yy=cy-h*.1+j*h/9;line(cx-w*.56,yy,cx-w*.08,yy-h*.08,p[3],1,.65);}
  });break;
 case "artist-brancusi":
  // Polished, pared-down sculptural volumes. Weekly heights vary; facets suggest reflected brass.
  each((i,s,n)=>{const cx=x(i),ry=5+s*74,cy=110+Math.sin(i*.28)*17+jitter(i)*18,rx=step*.44;
   ellipse(cx,cy,rx,ry,n?p[1]:p[5],.96);ellipse(cx-1.5,cy,rx*.78,ry*.95,p[2]);ellipse(cx-2.5,cy-ry*.06,rx*.35,ry*.8,p[3]);ellipse(cx-3,cy-ry*.13,rx*.12,ry*.55,p[4]);
  });break;
 case "artist-michelangelo":
  // Carrara-inspired relief: classical fluted pilasters with inset, carved heights and subtle veins.
  each((i,s,n)=>{const cx=x(i),h=8+s*166,top=193-h,w=step-2;
   rect(cx-w/2,top,w,h,p[1]);rect(cx-w/2+2,top+2,w-5,h-2,p[2]);rect(cx-w/2+3,top+3,2,h-3,p[4]);rect(cx+w/2-4,top+3,2,h-3,p[3]);rect(cx-w/2-1,top,w+2,4,p[4]);rect(cx-w/2-1,193,w+2,5,p[3]);
   if(n||seed&&variation[i]>.7)path(`M${f(cx-5+jitter(i)*4)} ${f(top+6)}l6 ${f(h*.4)} -4 ${f(h*.5)}`,"none",p[5],.8,.44);
  });break;
 }
 return out.join("")+(seed?"</g>":"");
}
// Scalable independent artboard used by both the offline compiler and the hosted endpoint.
export function artistSvg(style:ArtistStyle,weeks:readonly number[]|null,label:string,year:number|string,metric="contributions",seed?:ArtistSeed):string{
 const total=weeks===null?"Calendar not supplied":weeks.reduce((a,b)=>a+b,0).toLocaleString("en-US")+" "+metric;
 const caption=ARTIST_TITLES[style]+" · "+xml(String(year))+" · "+xml(total);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="320" viewBox="0 0 960 320" role="img" data-artist="${style}"><title>${xml(label)} — ${caption}</title><rect width="960" height="320" fill="#f8f4eb"/><text x="30" y="29" font-family="Georgia,serif" font-size="20" fill="#242320">${xml(ARTIST_TITLES[style])}</text><text x="930" y="29" text-anchor="end" font-family="sans-serif" font-size="14" fill="#242320">${xml(String(year))} / ${xml(total)}</text><svg x="30" y="45" width="900" height="220" viewBox="0 0 900 220" overflow="hidden">${artistComposition(style,weeks,seed)}</svg><text x="30" y="293" font-family="sans-serif" font-size="14" fill="#242320">${xml(label.slice(0,100))}</text><text x="930" y="293" text-anchor="end" font-family="sans-serif" font-size="12" fill="#504b43">${seed?"ART DNA "+seed.manifest.artworkDNA.slice(0,12).toUpperCase():"README.art / ARTIST SERIES"}</text></svg>\n`;
}
