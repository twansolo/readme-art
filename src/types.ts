import {ARTIST_STYLES} from "./artists.js";
export const VERSION = "0.6" as const;
export const CREATOR_VERSION = "0.5" as const;
export const WIDGET_TYPES = ["banner","stack","badges","projects","timeline","status"] as const;
export const PROJECT_STATES = ["active","maintained","planned","paused","archived"] as const;
export const EXPERIENCE_VERSION = "0.4" as const;
export const REPOSITORY_VERSION = "0.3" as const;
export const EXPERIENCE_THEMES = ["retro","terminal","deco","cyberpunk","minimal"] as const;
export const EXPERIENCE_LAYOUTS = ["dashboard","stacked"] as const;
export const EXPERIENCE_FONTS = ["mono","serif","sans"] as const;
export type CustomTheme = {background:string;panel:string;text:string;accent:string;border:string;font:typeof EXPERIENCE_FONTS[number];radius:number};
export type Experience = {preset:typeof EXPERIENCE_THEMES[number];layout:typeof EXPERIENCE_LAYOUTS[number];custom?:CustomTheme};
export const GITLAB_VERSION = "0.2" as const;
export const LEGACY_VERSION = "0.1" as const;
export const THEMES = ["paper","midnight","terminal"] as const;
export const ART_STYLES = ["summit","architect","record","current","rhythm","circuit","constellation","orbit","loom","signal","terrain","horizon","matrix","blueprint","prism",...ARTIST_STYLES] as const;
export const PALETTES = ["paper","midnight","alpine","atlantic","graphite","orchid","oxide","terminal"] as const;
export type Theme = typeof THEMES[number];
export type Style = typeof ART_STYLES[number];
export type Palette = typeof PALETTES[number] | `custom-${string}`;
export type Identity = ({github:string;gitlab?:never;repository?:never;gitlabRepository?:never}|{gitlab:string;github?:never;repository?:never;gitlabRepository?:never}|{repository:string;github?:never;gitlab?:never;gitlabRepository?:never}|{gitlabRepository:string;github?:never;gitlab?:never;repository?:never}) & {name?:string;title?:string};
export const repositoryHandle=(identity:Identity)=>identity.repository??identity.gitlabRepository;
export const identityHandle=(identity:Identity)=>repositoryHandle(identity)??identity.gitlab??identity.github!;
export const identityProvider=(identity:Identity)=>identity.gitlab!==undefined||identity.gitlabRepository!==undefined?"gitlab":"github";
export const profileUrl=(identity:Identity)=>"https://"+(identityProvider(identity)==="gitlab"?"gitlab.com":"github.com")+"/"+identityHandle(identity);
export type Link = {label:string; url:string};
export type Contribution = {type:"contribution-art"; style:Style; palette:Palette; year:"live"|number};
export type Widget = {type:"banner";heading:string;subtitle:string} | {type:"stack";items:string[]} | {type:"badges";items:string[]} | {type:"projects";items:{name:string;provider:"github"|"gitlab";repo:string;description:string}[]} | {type:"timeline";items:{date:string;title:string;description:string}[]} | {type:"status";items:{label:string;state:typeof PROJECT_STATES[number]}[]};
export type Component = {type:"identity"} | {type:"text"; text:string} | {type:"links"; links:Link[]} | Contribution | Widget;
export type Document = {format:"readme-art"; version:typeof VERSION|typeof CREATOR_VERSION|typeof EXPERIENCE_VERSION|typeof REPOSITORY_VERSION|typeof GITLAB_VERSION|typeof LEGACY_VERSION; theme:Theme; experience?:Experience; identity:Identity; components:Component[]};
export type Calendar = {year:number; days:readonly (readonly [string,number])[]};
export type ContributionAsset = {image:string; href?:string; alt?:string};
export type CompileOptions = {calendar?:Calendar; contributionAsset?:(component:Contribution,identity:Identity)=>ContributionAsset};
export type Diagnostic = {path:string;message:string};
export class ArtError extends Error {
 constructor(public readonly diagnostics:Diagnostic[]) {super(diagnostics.map(d=>d.path+": "+d.message).join("\n"));this.name="ArtError";}
}
