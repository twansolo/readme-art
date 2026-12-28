import {isArtistStyle} from "./artists.js";
import {identityHandle,repositoryHandle,identityProvider,profileUrl,type CompileOptions} from "./types.js";
export const hostedAsset:NonNullable<CompileOptions["contributionAsset"]>=(component,identity)=>{
 const params=new URLSearchParams({user:identityHandle(identity),art:component.style,palette:component.palette});
 const base="https://readme.commit.press";
 const repository=repositoryHandle(identity);
 if(repository){
  const query=new URLSearchParams({repo:repository,art:component.style,palette:component.palette});
  if(identity.gitlabRepository)query.set("provider","gitlab");
  if(component.year!=="live")query.set("year",String(component.year));
  return {image:base+"/api/repository?"+query,href:profileUrl(identity),alt:"Default-branch commit artwork for "+repository};
 }
 if(identityProvider(identity)==="gitlab"){
  if(component.year!=="live")throw Error("GitLab hosted artwork supports live current-year data only; use offline calendar JSON for fixed years");
  params.set("mode","svg");
  return {image:base+"/api/gitlab?"+params,href:profileUrl(identity),alt:"GitLab contribution artwork for @"+identityHandle(identity)};
 }
 if(component.year!=="live")params.set("year",String(component.year));
 return {image:base+"/api/readme?"+params,href:isArtistStyle(component.style)?profileUrl(identity):base+"/share?"+params+"&ref=readme",alt:"Contribution artwork for @"+identityHandle(identity)};
};
