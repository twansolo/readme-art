(() => {
  "use strict";
  const storage = globalThis.browser?.storage || globalThis.chrome.storage;
  const art=globalThis.ReadmeArtEverywhere, bridge=globalThis.ARTThemeBridge;
  const root=document.documentElement;
  const scope="data-readme-art-repository", readmeAttr="data-readme-art-repository-readme";
  let prefs=art.normalize(null), current=null, timer=null, revision=0;
  function route(input){
    let url;try{url=new URL(input)}catch{return null}
    if(url.protocol!=="https:"||url.port||url.username||url.password||url.search)return null;
    const provider=url.hostname==="github.com"?"github":url.hostname==="gitlab.com"?"gitlab":null;
    const path=url.pathname.replace(/^\//,"").replace(/\/$/,"");
    return provider&&bridge.project(provider,path)?{provider,path}:null;
  }
  function confirm(page){
    if(page.provider==="github"){
      const meta=document.querySelector('meta[name="octolytics-dimension-repository_nwo"]');
      if(meta?.getAttribute("content")?.toLowerCase()!==page.path.toLowerCase())return null;
      const main=document.querySelector("main#ui-service-main-content");
      const readme=main?.querySelector('[class*="OverviewRepoFiles-module"] article.markdown-body.entry-content');
      return readme?{main,readme}:null;
    }
    const main=document.querySelector('body[data-page="projects:show"] main#content-body');
    const readme=main?.querySelector('article.readme-holder .js-markup-content.md');
    return readme?{main,readme}:null;
  }
  function clear(){
    if(!current)return;
    current.main.removeAttribute(scope);
    current.readme.removeAttribute(readmeAttr);
    for(const [key,[value,priority]] of current.previous){
      if(value)current.main.style.setProperty(key,value,priority);else current.main.style.removeProperty(key);
    }
    current=null;
  }
  function reconcile(){
    const page=route(location.href);
    if(!page||!prefs[page.provider].repositoryThemes){clear();return}
    const view=confirm(page);
    if(!view){clear();return}
    const theme=bridge.resolveProject(page,Array.from(view.readme.querySelectorAll("a[href]"),a=>a.getAttribute("href")));
    if(!theme){clear();return}
    const key=page.provider+":"+page.path+":"+bridge.encode(theme);
    if(current?.key===key&&current.main===view.main&&current.readme===view.readme)return;
    clear();
    const previous=new Map();
    for(const [name,value] of Object.entries(bridge.tokens(theme))){
      const token=name.replace("--rae-","--rarepo-");
      previous.set(token,[view.main.style.getPropertyValue(token),view.main.style.getPropertyPriority(token)]);
      view.main.style.setProperty(token,value);
    }
    view.main.setAttribute(scope,page.provider);
    view.readme.setAttribute(readmeAttr,"");
    current={...view,key,previous};
  }
  function schedule(){if(timer!==null)return;timer=setTimeout(()=>{timer=null;reconcile()},80)}
  storage.onChanged.addListener((changes,area)=>{
    if(area!=="local"||!Object.hasOwn(changes,art.storageKey))return;
    revision++;prefs=art.normalize(changes[art.storageKey].newValue);schedule();
  });
  const initial=revision;
  storage.local.get(art.storageKey).then(value=>{
    if(initial===revision)prefs=art.normalize(value[art.storageKey]);schedule();
  }).catch(()=>{});
  new MutationObserver(schedule).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["href","data-page","content"]});
  addEventListener("popstate",schedule);addEventListener("pageshow",schedule);
  let previousUrl=location.href;
  setInterval(()=>{if(previousUrl!==location.href){previousUrl=location.href;schedule()}},750);
})();
