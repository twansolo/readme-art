import test from 'node:test';
import assert from 'node:assert/strict';
import {ARTIST_STYLES,ARTIST_TITLES,ART_STYLES,renderArtistCalendar,compile,serialize,hostedAsset} from '../dist/index.js';
const a={year:2024,days:[['2024-01-01',17],['2024-02-29',9],['2024-12-31',5]]};
const b={year:2024,days:[['2024-01-01',3],['2024-02-29',27],['2024-12-31',1]]};
const empty={year:2024,days:[]};
const geometry=svg=>svg.replaceAll(/<title>.*?<\/title>/g,'').replaceAll(/<text[^>]*>.*?<\/text>/g,'').replaceAll(/data-artist="[^"]+"/g,'');
test('ten distinct data-driven artist compositions, deterministic and safe',()=>{
 assert.equal(ARTIST_STYLES.length,10);assert.equal(ART_STYLES.length,25);
 const distinct=new Set();
 for(const style of ARTIST_STYLES){
  const svg=renderArtistCalendar(style,a,'<script>&');
  assert.match(svg,/31 contributions/);
  assert.equal((svg.match(/data-week=/g)||[]).length,53);
  assert.match(svg,/Week 53: 5 contributions/);
  assert.doesNotMatch(svg,/<script|NaN|Infinity|undefined|href=|<image|<foreignObject/);
  assert.equal(svg,renderArtistCalendar(style,a,'<script>&'));
  assert.notEqual(geometry(svg),geometry(renderArtistCalendar(style,b,'<script>&')));
  assert.notEqual(geometry(svg),geometry(renderArtistCalendar(style,empty,'<script>&')));
  assert.match(renderArtistCalendar(style,empty,'example'),/0 contributions/);
  assert.ok(svg.length<200000);
  distinct.add(geometry(svg));
  assert.throws(()=>renderArtistCalendar(style,{year:2024,days:[['2024-01-01',1],['2024-01-01',2]]},'test'));
  const doc={format:'readme-art',version:'0.5',theme:'paper',experience:{preset:'minimal',layout:'dashboard'},identity:{github:'octocat'},components:[{type:'identity'},{type:'contribution-art',style,palette:'paper',year:'live'}]};
  const live=compile(serialize(doc),{calendar:a,contributionAsset:hostedAsset});
  assert.match(live.svg,new RegExp('data-artist="'+style+'"'));assert.match(live.svg,/31 contributions/);
  assert.notEqual(geometry(live.svg),geometry(compile(serialize(doc),{calendar:b}).svg));
  assert.match(live.markdown,new RegExp('art='+style));assert.match(compile(serialize(doc)).svg,/Calendar not supplied/);
  assert.match(compile(serialize({...doc,identity:{gitlab:'gitlab-example'}}),{calendar:a,contributionAsset:hostedAsset}).markdown,/api\/gitlab/);
  assert.ok(ARTIST_TITLES[style]);
 }
 assert.equal(distinct.size,10);
});
