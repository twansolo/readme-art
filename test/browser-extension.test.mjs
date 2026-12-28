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
    github: { enabled: false, theme: "blueprint" }, gitlab: { enabled: false, theme: "blueprint" }
  });
  assert.deepEqual(plain(art.normalize({
    github: { enabled: true, theme: "deco", css: "body{}" },
    gitlab: { enabled: "true", theme: "__proto__" }
  })), {
    github: { enabled: true, theme: "deco" }, gitlab: { enabled: false, theme: "blueprint" }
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
async function harness(url, saved, marked = true) {
  const root = new Element(); root.root = true;
  const surface = new Element(); root.append(surface);
  let marker = marked ? surface : null;
  let storageListener, mutationListener, interval;
  const timers = [];
  const location = { href: url };
  const sandbox = vm.createContext({
    URL, location,
    document: { documentElement: root, querySelector: () => marker, createElement: () => new Element() },
    chrome: { storage: { local: { get: async () => ({ [art.storageKey]: saved }) },
      onChanged: { addListener: callback => { storageListener = callback; } } } },
    MutationObserver: class { constructor(callback) { mutationListener = callback; } observe() {} },
    addEventListener() {}, setTimeout(callback) { timers.push(callback); return timers.length; },
    setInterval(callback) { interval = callback; }
  });
  vm.runInContext(shared, sandbox);
  vm.runInContext(content, sandbox);
  await new Promise(resolve => setImmediate(resolve));
  const flush = () => { while (timers.length) timers.shift()(); };
  flush();
  return { root, surface, flush, change(prefs) { storageListener({ [art.storageKey]: { newValue: prefs } }, "local"); flush(); },
    navigate(url) { location.href = url; interval(); flush(); },
    mutate(newMarker = marker) { marker = newMarker; mutationListener(); flush(); } };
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
