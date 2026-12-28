export {ART_DNA_VERSION,ARTIST_RENDERER_VERSION,artistDNA,normalizeCalendar,type ArtistDNA,type ActivityMetric} from "./dna.js";
export * from "./types.js";
export {hostedAsset} from "./hosted.js";
export {schema} from "./schema.js";
export {parse,validate,serialize} from "./parser.js";
export {ARTIST_STYLES,ARTIST_TITLES,isArtistStyle} from "./artists.js";
export {renderMarkdown,renderSvg,renderArtistCalendar} from "./render.js";
import {parse} from "./parser.js";
import {renderMarkdown,renderSvg} from "./render.js";
import type {CompileOptions} from "./types.js";
export function compile(source:string,options:CompileOptions={}){
 const document=parse(source);
 return {document,markdown:renderMarkdown(document,options),svg:renderSvg(document,options)};
}
