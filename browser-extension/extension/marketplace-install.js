(() => {
 "use strict";
  const storage = globalThis.browser?.storage || globalThis.chrome.storage;
 const market=globalThis.ARTMarketplace,art=globalThis.ReadmeArtEverywhere,bridge=globalThis.ARTThemeBridge;
 let notice=null,key="",timer=null;
 function clear(){notice?.remove();notice=null;key=""}
 function reconcile(){
  const packet=market.fromURL(location.href);
  if(!packet){clear();return}
  const meta=document.querySelector('meta[name="octolytics-dimension-repository_nwo"]');
  const main=document.querySelector("main#ui-service-main-content");
  if(meta?.getAttribute("content")?.toLowerCase()!=="twansolo/readme-art"||!main){clear();return}
  if(key===location.href&&notice?.isConnected)return;
  clear();key=location.href;
  const theme=bridge.decode(packet.theme);
  notice=document.createElement("section");notice.className="readme-art-marketplace-install";notice.setAttribute("aria-label","ART Everywhere theme installation");
  const title=document.createElement("strong");title.textContent=packet.title+" · @"+packet.author;
  const detail=document.createElement("p");detail.textContent="Install this MIT theme as your local "+(packet.provider==="github"?"GitHub":"GitLab")+" profile fallback. Published profile themes may override this fallback only with visitor consent. Credit is supplied by the link; review it before installing.";
  const preview=document.createElement("div");preview.className="readme-art-marketplace-swatches";for(const color of [theme.background,theme.panel,theme.text,theme.accent,theme.border]){const swatch=document.createElement("span");swatch.style.backgroundColor=color;swatch.title=color;preview.append(swatch)}
  const button=document.createElement("button");button.type="button";button.textContent="Install theme";
  const status=document.createElement("p");status.setAttribute("role","status");
  button.addEventListener("click",async event=>{
   if(!event.isTrusted||key!==location.href||market.fromURL(location.href)?.theme!==packet.theme)return;
   button.disabled=true;status.textContent="Installing…";
   try{
    const saved=await storage.local.get(art.storageKey);
    const updated=market.install(art.normalize(saved[art.storageKey]),packet);
    if(!updated)throw Error("Invalid theme");
    await storage.local.set({[art.storageKey]:art.normalize(updated)});
    status.textContent="Installed on this device. Open a "+(packet.provider==="github"?"GitHub":"GitLab")+" profile to see it.";button.textContent="Installed";
   }catch{status.textContent="Installation failed. Try again.";button.disabled=false}
  });
  notice.append(title,detail,preview,button,status);main.prepend(notice);
 }
 function schedule(){if(timer!==null)return;timer=setTimeout(()=>{timer=null;reconcile()},80)}
 new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["content"]});
 addEventListener("hashchange",schedule);addEventListener("popstate",schedule);addEventListener("pageshow",schedule);
 let previous=location.href;setInterval(()=>{if(previous!==location.href){previous=location.href;schedule()}},750);schedule();
})();
