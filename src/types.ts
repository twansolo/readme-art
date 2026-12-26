export const VERSION = "0.1" as const;
export const THEMES = ["paper","midnight","terminal"] as const;
export const ART_STYLES = ["summit","architect","record","current","rhythm","circuit","constellation","orbit","loom","signal","terrain","horizon","matrix","blueprint","prism"] as const;
export const PALETTES = ["paper","midnight","alpine","atlantic","graphite","orchid","oxide","terminal"] as const;
export type Theme = typeof THEMES[number];
export type Style = typeof ART_STYLES[number];
export type Palette = typeof PALETTES[number];
export type Identity = {github:string; name?:string; title?:string};
export type Link = {label:string; url:string};
export type Contribution = {type:"contribution-art"; style:Style; palette:Palette; year:"live"|number};
export type Component = {type:"identity"} | {type:"text"; text:string} | {type:"links"; links:Link[]} | Contribution;
export type Document = {format:"readme-art"; version:typeof VERSION; theme:Theme; identity:Identity; components:Component[]};
export type Calendar = {year:number; days:readonly (readonly [string,number])[]};
export type ContributionAsset = {image:string; href?:string; alt?:string};
export type CompileOptions = {calendar?:Calendar; contributionAsset?:(component:Contribution,identity:Identity)=>ContributionAsset};
export type Diagnostic = {path:string;message:string};
export class ArtError extends Error {
 constructor(public readonly diagnostics:Diagnostic[]) {super(diagnostics.map(d=>d.path+": "+d.message).join("\n"));this.name="ArtError";}
}
