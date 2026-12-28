/* ART Everywhere v1 portable theme contract. Identical in Creator Studio and extension. */
(function(root){
  "use strict";
  const keys = ["background","panel","text","accent","border"];
  const fonts = Object.freeze({mono:"ui-monospace, monospace",serif:"Georgia, serif",sans:"system-ui, sans-serif"});
  const hex = /^#[0-9a-f]{6}$/i;
  function luminance(color) {
    const rgb = color.slice(1).match(/../g).map(v=>{const n=parseInt(v,16)/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  }
  function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
  function validate(value){
    if(!value || keys.some(k=>typeof value[k]!=="string"||!hex.test(value[k])) ||
       typeof value.font!=="string"||!Object.hasOwn(fonts,value.font) ||
       !Number.isInteger(value.radius)||value.radius<0||value.radius>24) return null;
    const out=Object.fromEntries(keys.map(k=>[k,value[k].toLowerCase()]));
    for(const surface of [out.background,out.panel]) for(const ink of [out.text,out.accent])
      if(contrast(surface,ink)<4.5)return null;
    return {...out,font:value.font,radius:value.radius};
  }
  function encode(value){const t=validate(value);return t?[...keys.map(k=>t[k].slice(1)),t.font,t.radius].join("."):null}
  function decode(value){
    if(typeof value!=="string"||!/^([0-9a-f]{6}\.){5}(mono|serif|sans)\.(0|[1-9]|1[0-9]|2[0-4])$/.test(value))return null;
    const parts=value.split(".");
    return validate({...Object.fromEntries(keys.map((k,i)=>[k,"#"+parts[i]])),font:parts[5],radius:Number(parts[6])});
  }
  function repository(provider,owner){
    if(typeof owner!=="string")return null;
    if(provider==="github"&&/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(owner))return "https://github.com/"+owner+"/"+owner;
    if(provider==="gitlab"&&/^[a-z0-9][a-z0-9_.-]{0,254}$/i.test(owner)&&!owner.endsWith("."))return "https://gitlab.com/"+owner+"/"+owner;
    return null;
  }
  function source(provider,owner){const repo=repository(provider,owner);return repo?repo+(provider==="gitlab"?"/-/blob/main/README.art":"/blob/main/README.art"):null}
  function link(provider,owner,theme){const path=source(provider,owner),payload=encode(theme);return path&&payload?path+"#art-everywhere-v1="+payload:null}
  function parseLink(page,href){
    if(typeof href!=="string"||href.length>1024||!page)return null;
    const expected=source(page.provider,page.username);if(!expected)return null;
    let url;try{url=new URL(href,"https://"+page.provider+".com")}catch{return null}
    const target=new URL(expected);
    if(url.origin!==target.origin||url.username||url.password||url.search)return null;
    const suffix=page.provider==="github"?"/blob/main/README.art":"/-/blob/main/README.art";
    if(!url.pathname.endsWith(suffix))return null;
    const prefix=url.pathname.slice(0,-suffix.length),want=target.pathname.slice(0,-suffix.length);
    if(page.provider==="github"?prefix.toLowerCase()!==want.toLowerCase():prefix!==want)return null;
    const match=/^#art-everywhere-v1=(.+)$/.exec(url.hash);return match?decode(match[1]):null;
  }
  function resolve(page,hrefs){
    const found=new Map();
    for(const href of hrefs){const theme=parseLink(page,href);if(theme)found.set(encode(theme),theme)}
    return found.size===1?[...found.values()][0]:null;
  }
  // Repository marker is a distinct protocol on the canonical project URL.
  function project(provider,path){
    if(typeof path!=="string"||path.length>400)return null;
    const parts=path.split("/");
    if(parts.some(p=>p==="."||p===".."||p==="-"||p.endsWith(".")))return null;
    if(provider==="github"&&parts.length===2&&/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(parts[0])&&/^[a-z0-9_.-]{1,100}$/i.test(parts[1]))return "https://github.com/"+path;
    if(provider==="gitlab"&&parts.length>=2&&parts.every(p=>/^[a-z0-9_][a-z0-9_.-]{0,99}$/i.test(p)))return "https://gitlab.com/"+path;
    return null;
  }
  function projectLink(provider,path,theme){
    const url=project(provider,path),payload=encode(theme);
    return url&&payload?url+"#art-everywhere-repo-v1="+payload:null;
  }
  function parseProjectLink(page,href){
    if(!page||typeof href!=="string"||href.length>1024)return null;
    const expected=project(page.provider,page.path);if(!expected)return null;
    let url;try{url=new URL(href,expected)}catch{return null}
    const target=new URL(expected);
    if(url.origin!==target.origin||url.username||url.password||url.search)return null;
    if(page.provider==="github"?url.pathname.toLowerCase()!==target.pathname.toLowerCase():url.pathname!==target.pathname)return null;
    const match=/^#art-everywhere-repo-v1=(.+)$/.exec(url.hash);
    return match?decode(match[1]):null;
  }
  function resolveProject(page,hrefs){
    const found=new Map();
    for(const href of hrefs){const theme=parseProjectLink(page,href);if(theme)found.set(encode(theme),theme)}
    return found.size===1?[...found.values()][0]:null;
  }
  function mix(a,b,ratio){
    return "#"+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-ratio)+parseInt(b.slice(1+i*2,3+i*2),16)*ratio).toString(16).padStart(2,"0")).join("");
  }
  function tokens(value){
    const t=validate(value);if(!t)return null;
    return {"--rae-bg":t.background,"--rae-panel":t.panel,"--rae-fg":t.text,"--rae-accent":t.accent,"--rae-border":t.border,"--rae-heading-font":fonts[t.font],"--rae-radius":t.radius+"px","--rae-pattern":"none","--rae-size":"auto","--rae-day-0":mix(t.background,t.border,.25),...Object.fromEntries([.35,.55,.75,1].map((r,i)=>["--rae-day-"+(i+1),mix(t.background,t.accent,r)]))};
  }
  const api=Object.freeze({validate,encode,decode,repository,link,parseLink,resolve,project,projectLink,parseProjectLink,resolveProject,tokens});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.ARTThemeBridge=api;
})(typeof globalThis==="undefined"?window:globalThis);
