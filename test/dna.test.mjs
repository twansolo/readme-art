import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {artistDNA,normalizeCalendar,ARTIST_STYLES,renderArtistCalendar,compile,serialize} from '../dist/index.js';
const a={year:2024,days:[['2024-01-01',8],['2024-02-29',4],['2024-12-31',3]]};
const b={year:2024,days:[['2024-01-02',4],['2024-01-03',4],['2024-02-29',4],['2024-12-31',3]]};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const geometry=svg=>svg.replace(/<title>.*?<\/title>/g,'').replace(/<text[^>]*>.*?<\/text>/g,'').replace(/ data-[\w-]+="[^"]*"/g,'');
test('ART DNA canonical hashes match Node crypto, independent of ordering or explicit zeros',()=>{
 const style=ARTIST_STYLES[0],dna=artistDNA(a,style),normalized=normalizeCalendar(a);
 assert.equal(normalized.daily.length,366);assert.equal(normalized.daily[59],4);assert.equal(normalized.daily[365],3);
 assert.equal(dna.calendarDNA,hash(['art-dna-v1','calendar',2024,'contributions',normalized.daily]));
 assert.equal(dna.artworkDNA,hash(['art-dna-v1','artwork',dna.calendarDNA,style,'artist-renderer-v2']));
 assert.deepEqual(dna,artistDNA({year:2024,days:[...a.days].reverse().concat([['2024-01-04',0]])},style));
 assert.equal(artistDNA(a,ARTIST_STYLES[1]).calendarDNA,dna.calendarDNA);
 assert.notEqual(artistDNA(a,ARTIST_STYLES[1]).artworkDNA,dna.artworkDNA);
 assert.notEqual(artistDNA(a,style,'default-branch commits').calendarDNA,dna.calendarDNA);
 assert.notEqual(artistDNA(b,style).calendarDNA,dna.calendarDNA);
 assert.equal(dna.total,15);assert.equal(dna.activeDays,3);
 assert.throws(()=>artistDNA({year:2024,days:[['2024-01-01',1],['2024-01-01',2]]},style));
 assert.throws(()=>artistDNA({year:2023,days:[['2023-02-29',1]]},style));
 assert.equal(normalizeCalendar({year:2023,days:[]}).daily.length,365);
});
test('every artist renders distinct geometry for same weekly sums, with browser and server parity',()=>{
 const context=vm.createContext({URL,URLSearchParams,TextEncoder,TextDecoder});
 vm.runInContext(readFileSync(new URL('../dist/browser.js',import.meta.url),'utf8'),context);
 assert.deepEqual(normalizeCalendar(a).weeks,normalizeCalendar(b).weeks);
 for(const style of ARTIST_STYLES){
  const dna=artistDNA(a,style),svg=renderArtistCalendar(style,a,'A');
  assert.notEqual(geometry(svg),geometry(renderArtistCalendar(style,b,'A')),style);
  assert.equal(geometry(svg),geometry(renderArtistCalendar(style,a,'B')),style);
  assert.equal(svg,context.ReadmeART.renderArtistCalendar(style,a,'A'));
  assert.equal(dna.artworkDNA,context.ReadmeART.artistDNA(a,style).artworkDNA);
  assert.ok(svg.includes(dna.artworkDNA));assert.ok(svg.includes(dna.calendarDNA));
  const doc=serialize({format:'readme-art',version:'0.5',theme:'paper',experience:{preset:'minimal',layout:'dashboard'},identity:{github:'octocat'},components:[{type:'identity'},{type:'contribution-art',style,palette:'paper',year:'live'}]});
  assert.ok(compile(doc,{calendar:a}).svg.includes(dna.artworkDNA));
  assert.doesNotMatch(compile(doc).svg,/data-art-dna/);
 }
});
