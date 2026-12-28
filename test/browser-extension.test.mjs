import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const folder = new URL("../browser-extension/extension/", import.meta.url);
const read = name => readFileSync(new URL(name, folder), "utf8");
const shared = read("shared.js");
const content = read("content.js");
const manifest = JSON.parse(read("manifest.json"));
const context = vm.createContext({ URL });
vm.runInContext(read("browser-theme-bridge.js"), context);
vm.runInContext(read("marketplace-bridge.js"), context);
vm.runInContext(shared, context);
const art = context.ReadmeArtEverywhere;
const plain = value => JSON.parse(JSON.stringify(value));

test("only exact supported HTTPS profile overview candidates", () => {
  assert.deepEqual(plain(art.route("https://github.com/twansolo")), { provider: "github", username: "twansolo" });
  assert.deepEqual(plain(art.route("https://gitlab.com/ethan.jordan/")), { provider: "gitlab", username: "ethan.jordan" });
  for (const url of [
    "https://github.com/twansolo/readme-art", "https://github.com/settings",
    "https://github.com/twansolo?tab=repositories", "https://gitlab.com/groups",
    "https://gitlab.com/twansolo/-/activity", "https://gitlab.com/twansolo?view=activity",
    "https://github.com.evil.example/twansolo", "http://github.com/twansolo",
    "https://github.com:444/twansolo", "https://github.com/%74wansolo", "not a url"
  ]) assert.equal(art.route(url), null, url);
});

test("preferences are opt-in and independently validated", () => {
  assert.deepEqual(plain(art.normalize(null)), {
    github: { enabled: false, theme: "blueprint", ownerThemeMode: "ask", nativeTheme: true, repositoryThemes: false }, gitlab: { enabled: false, theme: "blueprint", nativeTheme: true, ownerThemeMode: "ask", repositoryThemes: false }
  });
  assert.deepEqual(plain(art.normalize({
    github: { enabled: true, theme: "deco", css: "body{}" },
    gitlab: { enabled: "true", theme: "__proto__" }
  })), {
    github: { enabled: true, theme: "deco", ownerThemeMode: "ask", nativeTheme: true, repositoryThemes: false }, gitlab: { enabled: false, theme: "blueprint", nativeTheme: true, ownerThemeMode: "ask", repositoryThemes: false }
  });
});

test("manifest grants only local storage and exact provider content-script origins", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.deepEqual(manifest.content_scripts[0].matches, ["https://github.com/*", "https://gitlab.com/*"]);
  for (const key of ["background", "host_permissions", "optional_permissions", "web_accessible_resources"]) assert.equal(manifest[key], undefined);
  for (const file of [...manifest.content_scripts[0].js, ...manifest.content_scripts[0].css, manifest.action.default_popup]) assert.ok(read(file).length);
  for (const theme of Object.keys(art.themes)) assert.ok(read("profile.css").includes('data-readme-art-everywhere="' + theme + '"'));
});

// A deliberately small DOM/storage harness exercises real content-script lifecycle;
// it is not a claim of compatibility with live provider markup.
class Element {
  attrs = new Map();
  events = {};
  addEventListener(name, fn) { this.events[name] = fn; }
  styles = new Map();
  style = {setProperty: (k,v)=>this.styles.set(k,v), removeProperty: k=>this.styles.delete(k), getPropertyValue:k=>this.styles.get(k)||"", getPropertyPriority:()=>""};
  children = [];
  parent = null;
  textContent = "";
  get isConnected() { return this.parent === null ? this.root === true : this.parent.isConnected; }
  setAttribute(key, value) { this.attrs.set(key, value); }
  removeAttribute(key) { this.attrs.delete(key); }
  getAttribute(key) { return this.attrs.get(key); }
  prepend(element) { element.parent = this; this.children.unshift(element); }
  append(...elements) { for (const element of elements) { element.parent = this; this.children.push(element); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(x => x !== this); this.parent = null; }
}
async function harness(url, saved, marked = true, hrefs = [], apiNamespace = "chrome") {
  const root = new Element(); root.root = true;
  const surface = new Element(); root.append(surface);
  let marker = marked ? surface : null;
  let storageListener, mutationListener, interval;
  let savedChoices = {};
  const writes = [];
  const timers = [];
  const location = { href: url };
  const sandbox = vm.createContext({
    URL, location,
    document: { documentElement: root, querySelector: () => marker, querySelectorAll: () => hrefs.map(href => ({ getAttribute: () => href })), createElement: () => new Element() },
    [apiNamespace]: { storage: { local: { get: async () => ({ [art.storageKey]: saved, [art.profileChoicesKey]: savedChoices }), set: async data => { writes.push(data); savedChoices = data[art.profileChoicesKey]; storageListener({[art.profileChoicesKey]:{newValue:savedChoices}}, "local"); } },
      onChanged: { addListener: callback => { storageListener = callback; } } } },
    MutationObserver: class { constructor(callback) { mutationListener = callback; } observe() {} },
    addEventListener() {}, setTimeout(callback) { timers.push(callback); return timers.length; },
    setInterval(callback) { interval = callback; }
  });
  vm.runInContext(read("browser-theme-bridge.js"), sandbox);
  vm.runInContext(read("marketplace-bridge.js"), sandbox);
  vm.runInContext(shared, sandbox);
  vm.runInContext(content, sandbox);
  await new Promise(resolve => setImmediate(resolve));
  const flush = () => { while (timers.length) timers.shift()(); };
  flush();
  return { root, surface, flush, writes, async choose(value, trusted=true) { const controls=surface.children[0].children[3]; controls.children[1].value=value; await controls.children[2].events.click({isTrusted:trusted}); flush(); }, change(prefs) { saved=prefs; storageListener({ [art.storageKey]: { newValue: prefs } }, "local"); flush(); },
    navigate(url) { location.href = url; interval(); flush(); },
    mutate(newMarker = marker) { marker = newMarker; mutationListener(); flush(); }, publish(links) { hrefs = links; mutationListener(); flush(); } };
}
test("disabled by default, theme applies only after opt-in and clears on navigation", async () => {
  const h = await harness("https://github.com/twansolo", null);
  assert.equal(h.surface.children.length, 0);
  h.change({ github: { enabled: true, theme: "deco" } });
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "deco");
  assert.equal(h.surface.children.length, 1);
  assert.equal(h.surface.children[0].children[1].textContent, "@twansolo");
  h.mutate();
  assert.equal(h.surface.children.length, 1);
  h.navigate("https://github.com/twansolo/readme-art");
  assert.equal(h.surface.children.length, 0);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), undefined);
  h.navigate("https://github.com/twansolo");
  assert.equal(h.surface.children.length, 1);
  h.change({ github: { enabled: false, theme: "deco" } });
  assert.equal(h.surface.children.length, 0);
});
test("GitLab independent setting, requires actual profile marker and restores after DOM replacement", async () => {
  const h = await harness("https://gitlab.com/twansolo", { gitlab: { enabled: true, theme: "terminal" } }, false);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), undefined);
  h.mutate(h.surface);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  const newSurface = new Element(); h.root.append(newSurface);
  h.mutate(newSurface);
  assert.equal(h.surface.children.length, 0);
  assert.equal(newSurface.children.length, 1);
  h.change({ github: { enabled: true, theme: "paper" }, gitlab: { enabled: true, theme: "midnight" } });
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "midnight");
  assert.equal(newSurface.children.length, 1);
  h.mutate(null);
  assert.equal(newSurface.children.length, 0);
});

const terminalMarker = "https://github.com/twansolo/twansolo/blob/main/README.art#art-everywhere=terminal";
test("published themes must be owner-bound and allowlisted", () => {
  const page = art.route("https://github.com/twansolo");
  assert.equal(art.publishedTheme(page, [terminalMarker]), "terminal");
  assert.equal(art.publishedTheme(page, ["/twansolo/twansolo/blob/main/README.art#art-everywhere=terminal"]), "terminal");
  for (const link of [
    terminalMarker.replace("/twansolo/twansolo/", "/other/other/"),
    terminalMarker.replace("/twansolo/twansolo/", "/twansolo/other/"),
    terminalMarker.replace("github.com", "github.com.evil.test"),
    terminalMarker.replace("github.com", "user@github.com"),
    terminalMarker.replace("terminal", "__proto__"),
    terminalMarker.replace("terminal", "unknown"),
    terminalMarker.replace("README.art", "README.md"),
    terminalMarker.replace("README.art", "README.art?x=y")
  ]) assert.equal(art.publishedTheme(page, [link]), null, link);
  assert.equal(art.publishedTheme(page, [terminalMarker, terminalMarker.replace("terminal", "deco")]), null);
  assert.equal(art.publishedTheme(page, [terminalMarker, terminalMarker]), "terminal");
  assert.equal(art.publishedTheme(art.route("https://gitlab.com/twansolo"), [terminalMarker]), null);
});
test("published Terminal applies for opted-in visitor and restores their personal theme", async () => {
  const h = await harness("https://github.com/twansolo", null, true, [terminalMarker]);
  assert.equal(h.surface.children.length, 0);
  h.change({ github: { enabled: true, theme: "blueprint", ownerThemeMode: "always" } });
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  assert.equal(h.surface.children[0].children[0].textContent, "README.art / PROFILE THEME");
  h.change({ github: { enabled: true, theme: "blueprint", followProfile: false } });
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "blueprint");
  assert.equal(h.surface.children[0].children[0].textContent, "README.art / LOCAL PREVIEW");
  h.change({ github: { enabled: true, theme: "blueprint", ownerThemeMode: "always" } });
  h.publish([]);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "blueprint");
  h.publish([terminalMarker]);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  h.navigate("https://github.com/other");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "blueprint");
  assert.equal(h.surface.children.length, 1);
});

test("native styles are independently reversible and provider gates remain separate", async () => {
  const h = await harness("https://github.com/twansolo", { github: { enabled: true, theme: "terminal" } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), "github");
  h.change({ github: { enabled: true, theme: "terminal", nativeTheme: false } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  h.change({ github: { enabled: true, theme: "deco", nativeTheme: true } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), "github");
  assert.equal(h.surface.children.length, 1);
  h.navigate("https://github.com/twansolo?tab=repositories");
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  h.navigate("https://github.com/twansolo");
  assert.equal(h.root.getAttribute("data-readme-art-native"), "github");
  h.change({ github: { enabled: false, theme: "terminal", nativeTheme: true } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  assert.equal(h.surface.children.length, 0);
  const gl = await harness("https://gitlab.com/twansolo", { gitlab: { enabled: true, theme: "terminal", nativeTheme: true } });
  assert.equal(gl.root.getAttribute("data-readme-art-everywhere"), "terminal");
  assert.equal(gl.root.getAttribute("data-readme-art-native"), "gitlab");
});
test("native stylesheet covers all five presets and all five contribution levels, scoped to GitHub", () => {
  const css = read("native-github.css");
  assert.ok(manifest.content_scripts[0].css.includes("native-github.css"));
  const palettes = read("native-palettes.css");
  for (const theme of Object.keys(art.themes)) {
    const block = palettes.match(new RegExp('data-readme-art-everywhere="' + theme + '"\\] \\{([^}]+)\\}'))?.[1];
    assert.ok(block, theme);
    for (let level=0; level<5; level++) assert.ok(block.includes("--rae-day-" + level + ":"), theme + " level " + level);
  }
  for (let level=0; level<5; level++) assert.ok(css.includes('.ContributionCalendar-day[data-level="' + level + '"]'));
  // All native selectors require both marker attributes; no general GitHub selectors.
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = withoutComments.match(/[^{}]+(?=\{)/g).map(x=>x.trim()).filter(x=>!x.startsWith("@media"));
  for (const selector of selectors) for (const part of selector.split(",")) {
    assert.ok(part.includes('data-readme-art-native="github"') && part.includes("data-readme-art-everywhere"), part);
  }
});

test("explicit GitHub overview and historical contribution links preserve the theme", async () => {
  const dates = "https://github.com/twansolo?tab=overview&from=2023-12-01&to=2023-12-31";
  assert.deepEqual(plain(art.route(dates)), { provider: "github", username: "twansolo" });
  assert.deepEqual(plain(art.route("https://github.com/twansolo?tab=overview")), { provider: "github", username: "twansolo" });
  for (const tab of ["repositories", "stars", "projects", "packages", "contributions", "", "Overview", "overview&tab=repositories", "overview&tab=overview", "overview&view=activity"]) {
    assert.equal(art.route("https://github.com/twansolo?tab=" + tab), null, tab);
  }
  assert.equal(art.route("https://gitlab.com/twansolo?tab=overview"), null);
  const h = await harness("https://github.com/twansolo", { github: { enabled: true, theme: "paper", ownerThemeMode: "always" } }, true, [terminalMarker]);
  const panel = h.surface.children[0];
  h.navigate(dates);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  assert.equal(h.root.getAttribute("data-readme-art-native"), "github");
  assert.equal(h.surface.children.length, 1);
  assert.equal(h.surface.children[0], panel);
  h.navigate("https://github.com/twansolo?tab=overview&from=2025-12-01&to=2025-12-31");
  assert.equal(h.root.getAttribute("data-readme-art-native"), "github");
  assert.equal(h.surface.children.length, 1);
  h.navigate("https://github.com/twansolo?tab=repositories");
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  assert.equal(h.surface.children.length, 0);
  h.navigate(dates);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  assert.equal(h.surface.children.length, 1);
});
test("native year controls bind to the active preset without changing navigation", () => {
  const css = read("native-github.css");
  assert.ok(css.includes("#year-list-container .js-profile-timeline-year-list"));
  assert.ok(css.includes(".js-profile-timeline-year-list .js-year-link.selected"));
  const selected = css.match(/\.js-year-link\.selected\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.ok(selected.includes("background-color:var(--rae-accent)"));
  assert.ok(selected.includes("color:var(--rae-bg)"));
  assert.ok(css.includes(".js-year-link:focus-visible"));
  assert.ok(css.includes(".ContributionCalendar-label"));
  assert.ok(css.includes("#js-contribution-activity h3.h6 > span.color-bg-default"));
});


test("GitLab native theme is reversible and limited to confirmed user overviews", async () => {
  assert.ok(content.includes("body[data-page='users:show'] main#content-body .user-profile"));
  const h = await harness("https://gitlab.com/ejordan418", null);
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  h.change({ gitlab: { enabled: true, theme: "terminal" } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), "gitlab");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "terminal");
  assert.equal(h.surface.children[0].children[1].textContent, "@ejordan418");
  h.change({ gitlab: { enabled: true, theme: "paper", nativeTheme: false }, github: { enabled: true, theme: "deco" } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"), "paper");
  assert.equal(h.surface.children.length, 1);
  h.change({ gitlab: { enabled: true, theme: "midnight", nativeTheme: true } });
  assert.equal(h.root.getAttribute("data-readme-art-native"), "gitlab");
  for (const path of ["/ejordan418/README.art", "/users/ejordan418/activity", "/groups/commitpress-group", "/-/profile"]) {
    h.navigate("https://gitlab.com" + path);
    assert.equal(h.root.getAttribute("data-readme-art-native"), undefined, path);
    assert.equal(h.surface.children.length, 0, path);
    h.navigate("https://gitlab.com/ejordan418");
    assert.equal(h.root.getAttribute("data-readme-art-native"), "gitlab");
  }
  h.navigate("https://gitlab.com/commitpress-group");
  h.mutate(null);
  assert.equal(h.root.getAttribute("data-readme-art-native"), undefined);
  assert.equal(h.surface.children.length, 0);
});

test("GitLab native CSS is scoped to confirmed overview and reuses all five palette levels", () => {
  const css = read("native-gitlab.css");
  const palettes = read("native-palettes.css");
  assert.ok(manifest.content_scripts[0].css.includes("native-palettes.css"));
  assert.ok(manifest.content_scripts[0].css.includes("native-gitlab.css"));
  for (const theme of Object.keys(art.themes)) {
    assert.ok(palettes.includes('data-readme-art-native="github"][data-readme-art-everywhere="' + theme + '"]'));
    assert.ok(palettes.includes('data-readme-art-native="gitlab"][data-readme-art-everywhere="' + theme + '"]'));
  }
  for (let i=0;i<5;i++) {
    assert.ok(css.includes(".contrib-calendar-root .user-contribution-graph-cell-" + i));
    assert.ok(css.includes("var(--rae-day-" + i + ")"));
  }
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+(?=\{)/g).map(s=>s.trim()).filter(s=>!s.startsWith("@media"));
  for (const selector of selectors) for (const part of selector.split(",")) {
    assert.ok(part.includes('data-readme-art-native="gitlab"') && part.includes('data-readme-art-everywhere') && part.includes('body[data-page="users:show"] main#content-body .user-profile'), part);
  }
  assert.ok(read("popup.html").includes('id="gitlab-native"'));
});

test("custom Studio theme round trips, rejects injection and cross-owner links", () => {
  const bridge=context.ARTThemeBridge;
  const theme={background:"#081410",panel:"#10251c",text:"#d5f8dc",accent:"#8bff9f",border:"#2e7c60",font:"mono",radius:8};
  for(const provider of ["github","gitlab"]){
    const page={provider,username:"twansolo"}, link=bridge.link(provider,"twansolo",theme);
    assert.deepEqual(plain(bridge.parseLink(page,link)),theme);
    assert.equal(bridge.parseLink({...page,username:"other"},link),null);
    assert.equal(bridge.parseLink(page,link.replace("https://","https://evil.")),null);
    assert.equal(bridge.parseLink(page,link.replace(".mono.",".url(evil).")),null);
    assert.equal(bridge.parseLink(page,link.replace(".8",".99")),null);
    assert.equal(bridge.resolve(page,[link,bridge.link(provider,"twansolo",{...theme,radius:4})]),null);
    assert.deepEqual(plain(bridge.resolve(page,[link,link])),theme);
  }
  assert.equal(bridge.encode({...theme,accent:theme.background}),null);
  assert.equal(bridge.encode({...theme,background:"url(https://evil)"}),null);
  assert.equal(bridge.encode({...theme,font:"__proto__"}),null);
});
test("published custom theme applies on both providers and fully clears on opt-out/navigation",async()=>{
  const bridge=context.ARTThemeBridge;
  const theme={background:"#081410",panel:"#10251c",text:"#d5f8dc",accent:"#8bff9f",border:"#2e7c60",font:"mono",radius:8};
  for(const provider of ["github","gitlab"]){
    const link=bridge.link(provider,"twansolo",theme),url="https://"+provider+".com/twansolo";
    const h=await harness(url,{[provider]:{enabled:true,ownerThemeMode:"always"}},true,[link]);
    assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"custom");
    assert.equal(h.root.styles.get("--rae-accent"),theme.accent);
    assert.equal(h.root.styles.get("--rae-day-4"),theme.accent);
    h.publish([bridge.link(provider,"twansolo",{...theme,radius:4})]);
    assert.equal(h.root.styles.get("--rae-radius"),"4px");
    h.change({[provider]:{enabled:true,followProfile:false}});
    assert.equal(h.root.styles.size,0);
    assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"blueprint");
    h.change({[provider]:{enabled:true,ownerThemeMode:"always"}});
    if(provider==="github"){h.navigate(url+"?tab=overview&from=2023-12-01&to=2023-12-31");assert.equal(h.root.styles.get("--rae-radius"),"4px")}
    h.navigate(url+"/repo");assert.equal(h.root.styles.size,0);
  }
});

test("repository markers are separate, exact project-bound, branch independent and reject injection",()=>{
 const b=context.ARTThemeBridge;
 const t={background:"#142b42",panel:"#20364c",text:"#e4f2ff",accent:"#80caff",border:"#557a95",font:"mono",radius:8};
 for(const [provider,path] of [["github","twansolo/readme-art"],["gitlab","group/subgroup/project"]]){
  const page={provider,path},link=b.projectLink(provider,path,t);
  assert.deepEqual(plain(b.parseProjectLink(page,link)),t);
  assert.equal(b.parseProjectLink({...page,path:path+"/different"},link),null);
  assert.equal(b.parseProjectLink(page,link.replace("#art-everywhere-repo-v1","#art-everywhere-v1")),null);
  assert.equal(b.parseProjectLink(page,link.replace(".mono.",".url(evil).")),null);
  assert.equal(b.resolveProject(page,[link,b.projectLink(provider,path,{...t,radius:12})]),null);
  assert.equal(b.parseProjectLink(page,link.replace("https://","https://attacker@")),null);
  assert.equal(b.parseLink({provider,username:"twansolo"},link),null);
 }
 assert.equal(b.project("gitlab","group/-/issues"),null);
 assert.equal(b.project("github","owner/repo/issues"),null);
 assert.equal(b.project("gitlab","group/../project"),null);
});
async function repositoryHarness(provider,path,initial,links){
 const main=new Element(),readme=new Element(),root=new Element();root.root=true;root.append(main);main.append(readme);
 const meta=new Element();meta.setAttribute("content",path);
 let visible=true,storageListener,mutationListener,interval;
 let hrefs=links;const location={href:"https://"+provider+".com/"+path},timers=[];
 main.querySelector=()=>visible?readme:null;
 readme.querySelectorAll=()=>hrefs.map(href=>({getAttribute:()=>href}));
 const sandbox=vm.createContext({URL,location,document:{documentElement:root,querySelector:s=>s.startsWith("meta")?meta:visible?main:null},
  chrome:{storage:{local:{get:async()=>({[art.storageKey]:initial})},onChanged:{addListener:fn=>storageListener=fn}}},
  MutationObserver:class{constructor(fn){mutationListener=fn}observe(){}},addEventListener(){},
  setTimeout(fn){timers.push(fn);return timers.length},setInterval(fn){interval=fn}});
 for(const f of ["browser-theme-bridge.js","marketplace-bridge.js","shared.js","repository-content.js"])vm.runInContext(read(f),sandbox);
 await new Promise(r=>setImmediate(r));
 const flush=()=>{while(timers.length)timers.shift()()};flush();
 return {main,readme,change(prefs){storageListener({[art.storageKey]:{newValue:prefs}},"local");flush()},navigate(url){location.href=url;interval();flush()},publish(links){hrefs=links;mutationListener();flush()},marker(v){visible=v;mutationListener();flush()},meta(v){meta.setAttribute("content",v);mutationListener();flush()}};
}
test("repository themes are independent opt-in, reversible, and scoped to confirmed root README",async()=>{
 const b=context.ARTThemeBridge,t={background:"#142b42",panel:"#20364c",text:"#e4f2ff",accent:"#80caff",border:"#557a95",font:"mono",radius:8};
 for(const [provider,path] of [["github","twansolo/readme-art"],["gitlab","group/subgroup/project"]]){
  const url="https://"+provider+".com/"+path,link=b.projectLink(provider,path,t);
  const h=await repositoryHarness(provider,path,{[provider]:{enabled:true,followProfile:true}},[link]);
  assert.equal(h.main.getAttribute("data-readme-art-repository"),undefined);
  h.change({[provider]:{repositoryThemes:true,enabled:false}});
  assert.equal(h.main.getAttribute("data-readme-art-repository"),provider);
  assert.equal(h.main.styles.get("--rarepo-accent"),t.accent);
  assert.equal(h.readme.getAttribute("data-readme-art-repository-readme"),"");
  h.publish([b.projectLink(provider,path,{...t,radius:14})]);assert.equal(h.main.styles.get("--rarepo-radius"),"14px");
  h.navigate(url+(provider==="github"?"/issues":"/-/issues"));assert.equal(h.main.styles.size,0);
  h.navigate(url);assert.equal(h.main.styles.get("--rarepo-radius"),"14px");
  h.navigate(url+"?tab=issues");assert.equal(h.main.styles.size,0);
  h.navigate(url);h.marker(false);assert.equal(h.main.styles.size,0);h.marker(true);
  if(provider==="github"){h.meta("other/repo");assert.equal(h.main.styles.size,0);h.meta(path)}
  h.publish([]);assert.equal(h.main.styles.size,0);h.publish([link]);
  h.change({[provider]:{repositoryThemes:false}});assert.equal(h.main.styles.size,0);
  assert.equal(h.readme.getAttribute("data-readme-art-repository-readme"),undefined);
 }
});

test("marketplace installs validate exact bridge URL and credit, preserve owner precedence and other provider settings",async()=>{
 const m=context.ARTMarketplace,b=context.ARTThemeBridge;
 const theme={background:"#081410",panel:"#10251c",text:"#d5f8dc",accent:"#8bff9f",border:"#2e7c60",font:"mono",radius:8};
 const packet=m.descriptor({id:"community-night-shift",title:"Night Shift",author:"twansolo",license:"MIT"},theme,"github");
 const link=m.installLink(packet);
 assert.deepEqual(plain(m.fromURL(link)),plain(packet));
 for(const bad of [link.replace("github.com","evil.example"),link.replace("readme-art","other"),link.replace("#art-","?x=1#art-"),link.replace("github.com","evil@github.com")])assert.equal(m.fromURL(bad),null);
 for(const altered of [{...packet,author:"<script>"},{...packet,license:"other"},{...packet,provider:"evil"},{...packet,theme:"url(evil)"}])assert.equal(m.validate(altered),null);
 const install=art.normalize(m.install(art.normalize({gitlab:{enabled:true,theme:"deco"}}),packet));
 assert.equal(install.github.enabled,true);assert.equal(install.gitlab.theme,"deco");assert.equal(install.github.installedTheme.author,"twansolo");
 const h=await harness("https://github.com/twansolo",plain(install),true,[]);
 assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"custom");
 assert.equal(h.surface.children[0].children[2].textContent,"Night Shift · @twansolo");
 h.change({...plain(install),github:{...plain(install.github),ownerThemeMode:"always"}});h.publish([terminalMarker]);assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"terminal");
 h.change({...plain(install),github:{...plain(install.github),ownerThemeMode:"personal"}});assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"custom");
 h.change({github:{enabled:true,followProfile:false}});assert.equal(h.root.styles.size,0);
 assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"blueprint");
 assert.ok(read("marketplace-install.js").includes("event.isTrusted"));
});

test("marketplace confirmation never writes on page load or synthetic click",async()=>{
 const m=context.ARTMarketplace,theme={background:"#081410",panel:"#10251c",text:"#d5f8dc",accent:"#8bff9f",border:"#2e7c60",font:"mono",radius:8};
 const packet=m.descriptor({id:"community-night-shift",title:"Night Shift",author:"twansolo",license:"MIT"},theme,"gitlab");
 class InstallElement extends Element {
  addEventListener(_event,fn){this.click=fn}
 }
 const root=new InstallElement(),main=new InstallElement(),meta=new InstallElement();root.root=true;root.append(main);meta.setAttribute("content","twansolo/readme-art");
 const timers=[];let writes=0,stored;
 const sandbox=vm.createContext({URL,location:{href:m.installLink(packet)},document:{documentElement:root,querySelector:s=>s.startsWith("meta")?meta:main,createElement:()=>new InstallElement()},
  chrome:{storage:{local:{get:async()=>({}),set:async data=>{stored=data;writes++}}}},MutationObserver:class{observe(){}},addEventListener(){},setInterval(){},setTimeout(fn){timers.push(fn);return timers.length}});
 for(const f of ["browser-theme-bridge.js","marketplace-bridge.js","shared.js","marketplace-install.js"])vm.runInContext(read(f),sandbox);
 timers.shift()();
 const button=main.children[0].children[3];
 assert.equal(writes,0);await button.click({isTrusted:false});assert.equal(writes,0);
 await button.click({isTrusted:true});assert.equal(writes,1);
 assert.equal(stored[art.storageKey].gitlab.installedTheme.author,"twansolo");
 assert.equal(stored[art.storageKey].github.enabled,false);
});

test("Firefox promise-style browser storage namespace supports independent profile lifecycle",async()=>{
 const h=await harness("https://gitlab.com/ejordan418",{gitlab:{enabled:true,theme:"deco"}},true,[],"browser");
 assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"deco");
 h.change({gitlab:{enabled:false}});
 assert.equal(h.root.getAttribute("data-readme-art-everywhere"),undefined);
});

test("ask-first migration, explicit approval and updated publication require fresh consent", async () => {
  assert.equal(art.normalize({github:{followProfile:true}}).github.ownerThemeMode,"ask");
  assert.equal(art.normalize({github:{followProfile:false}}).github.ownerThemeMode,"personal");
  const h = await harness("https://github.com/twansolo",{github:{enabled:true,theme:"paper",followProfile:true}},true,[terminalMarker]);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"paper");
  assert.equal(h.writes.length,0);
  await h.choose("owner:preset:terminal",false);
  assert.equal(h.writes.length,0);
  await h.choose("owner:preset:terminal");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"terminal");
  h.navigate("https://github.com/TwanSolo?tab=overview&from=2023-12-01&to=2023-12-31");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"terminal");
  h.publish([terminalMarker.replace("terminal","deco")]);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"paper");
  h.change({github:{enabled:true,theme:"paper",ownerThemeMode:"always"}});
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"paper");
  await h.choose("owner:preset:deco");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"deco");
  await h.choose("native");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),undefined);
  assert.equal(h.root.getAttribute("data-readme-art-native"),undefined);
  await h.choose("preset:midnight");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"midnight");
  await h.choose("personal");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"paper");
  await h.choose("");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"deco");
  assert.deepEqual(plain(h.writes.at(-1)[art.profileChoicesKey]),{});
});
test("GitLab custom discovery is local, owner-bound, provider-specific and revocable",async()=>{
  const bridge=context.ARTThemeBridge, theme={background:"#081410",panel:"#10251c",text:"#d5f8dc",accent:"#8bff9f",border:"#2e7c60",font:"mono",radius:8};
  const link=bridge.link("gitlab","twansolo",theme);
  const h=await harness("https://gitlab.com/twansolo",{gitlab:{enabled:true},github:{enabled:true}},true,[link]);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"blueprint");
  await h.choose("owner:custom:"+bridge.encode(theme));
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"custom");
  h.navigate("https://github.com/twansolo");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"blueprint");
  h.navigate("https://gitlab.com/twansolo");
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"custom");
  h.publish([link,bridge.link("gitlab","twansolo",{...theme,radius:4})]);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"blueprint");
  h.publish([link]);
  h.change({gitlab:{enabled:true,ownerThemeMode:"personal"}});
  assert.equal(h.root.styles.size,0);
  assert.equal(h.root.getAttribute("data-readme-art-everywhere"),"blueprint");
});
test("choice storage filters invalid entries and caps explicit set",()=>{
  const entries=Object.fromEntries(Array.from({length:110},(_,i)=>["github:user"+i,"native"]));
  const choices=art.normalizeChoices({...entries,"github:bad":"owner:custom:evil","gitlab:good":"preset:__proto__","other:bad":"native","github:Upper":"native"});
  assert.equal(Object.keys(choices).length,100);
  assert.equal(choices["github:user0"],undefined);
  assert.equal(choices["github:user109"],"native");
});
