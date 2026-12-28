/* Validated marketplace install descriptor, shared by hosted marketplace and ART Everywhere. */
(function(root){
 "use strict";
 const bridge=root.ARTThemeBridge||(typeof module!=="undefined"&&module.exports?require("./browser-theme-bridge.js"):null);
 const ID=/^community-[a-z0-9](?:[a-z0-9-]{0,52}[a-z0-9])?$/, USER=/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i;
 const plain=(v,n)=>typeof v==="string"&&v===v.trim()&&v.length>0&&v.length<=n&&!/[\x00-\x1f\x7f<>]/.test(v)&&!/(?:https?:\/\/|www\.)/i.test(v);
 function validate(value){
  if(!value||!ID.test(value.id)||typeof value.id!=="string"||!plain(value.title,60)||typeof value.author!=="string"||!USER.test(value.author)||value.license!=="MIT"||!["github","gitlab"].includes(value.provider))return null;
  const theme=bridge.decode(value.theme);if(!theme)return null;
  return {id:value.id,title:value.title,author:value.author,license:"MIT",provider:value.provider,theme:bridge.encode(theme)};
 }
 function descriptor(entry,theme,provider){return validate({id:entry?.id,title:entry?.title,author:entry?.author,license:entry?.license,theme:bridge.encode(theme),provider})}
 function installLink(packet){const value=validate(packet);return value?"https://github.com/twansolo/readme-art#art-marketplace-v1="+encodeURIComponent(JSON.stringify(value)):null}
 function fromURL(input){
  let url;try{url=new URL(input)}catch{return null}
  if(url.origin!=="https://github.com"||url.username||url.password||url.pathname!=="/twansolo/readme-art"||url.search||url.hash.length>1800)return null;
  const match=/^#art-marketplace-v1=(.+)$/.exec(url.hash);if(!match)return null;
  try{return validate(JSON.parse(decodeURIComponent(match[1])))}catch{return null}
 }
 function install(prefs,packet){
  const valid=validate(packet);if(!valid)return null;
  const next={...prefs,[valid.provider]:{...prefs[valid.provider],enabled:true,installedTheme:valid}};
  return next;
 }
 const api=Object.freeze({validate,descriptor,installLink,fromURL,install});
 if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ARTMarketplace=api;
})(typeof globalThis==="undefined"?window:globalThis);
