(() => {
  "use strict";
  const storage = globalThis.browser?.storage || globalThis.chrome.storage;
  const art = globalThis.ReadmeArtEverywhere;
  const bridge = globalThis.ARTThemeBridge;
  const root = document.documentElement;
  const attr = "data-readme-art-everywhere";
  const nativeAttr = "data-readme-art-native";
  const selectors = {
    github: "main .js-profile-editable-area, main .vcard, .application-main .js-profile-editable-area",
    gitlab: "body[data-page='users:show'] main#content-body .user-profile"
  };
  let prefs = art.normalize(null);
  let panel = null;
  let target = null;
  let applied = "";
  let timer = null;
  const previousStyles = new Map();
  function clear() {
    for (const [name, [value, priority]] of previousStyles) {
      if (value) root.style.setProperty(name, value, priority); else root.style.removeProperty(name);
    }
    previousStyles.clear();
    root.removeAttribute(attr);
    root.removeAttribute(nativeAttr);
    target?.removeAttribute("data-readme-art-surface");
    panel?.remove();
    target = panel = null;
    applied = "";
  }
  function reconcile() {
    const page = art.route(location.href);
    const pref = page && prefs[page.provider];
    const surface = page && pref.enabled && document.querySelector(selectors[page.provider]);
    if (!surface) { clear(); return; }
    let published = null;
    let custom = null;
    if (pref.followProfile) {
      const selector = page.provider === "github" ? "#user-profile-frame article.markdown-body.entry-content a[href]" :
        "body[data-page='users:show'] main#content-body .user-profile .profile-readme-wrapper .profile-readme article.readme-holder .js-markup-content.md a[href]";
      const hrefs = Array.from(document.querySelectorAll(selector), link => link.getAttribute("href"));
      custom = bridge.resolve(page, hrefs);
      published = custom ? "custom" : art.publishedTheme(page, hrefs);
    }
    const installed = !published && pref.installedTheme;
    if (installed) custom = bridge.decode(installed.theme);
    const theme = published || (custom ? "custom" : pref.theme);
    const native = pref.nativeTheme;
    const key = [page.provider, page.username, theme, custom ? bridge.encode(custom) : "", published ? "published" : installed ? installed.id + ":" + installed.author + ":" + installed.title : "local", native ? "native" : "panel"].join(":");
    if (applied === key && target === surface && panel?.isConnected) return;
    clear();
    target = surface;
    applied = key;
    if (custom) {
      for (const [name, value] of Object.entries(bridge.tokens(custom))) {
        previousStyles.set(name, [root.style.getPropertyValue(name), root.style.getPropertyPriority(name)]);
        root.style.setProperty(name, value);
      }
    }
    root.setAttribute(attr, theme);
    if (native) root.setAttribute(nativeAttr, page.provider);
    surface.setAttribute("data-readme-art-surface", "");
    panel = document.createElement("section");
    panel.className = "readme-art-everywhere-panel";
    panel.setAttribute("aria-label", published ? "Published README.art profile theme" : "Local README.art theme preview");
    const eyebrow = document.createElement("span");
    eyebrow.className = "readme-art-everywhere-eyebrow";
    eyebrow.textContent = published ? "README.art / PROFILE THEME" : "README.art / LOCAL PREVIEW";
    const name = document.createElement("strong");
    name.className = "readme-art-everywhere-name";
    name.textContent = "@" + page.username;
    const detail = document.createElement("span");
    detail.className = "readme-art-everywhere-detail";
    detail.textContent = installed ? installed.title + " · @" + installed.author : custom ? "Creator Studio theme" : art.themes[theme].label;
    panel.append(eyebrow, name, detail);
    surface.prepend(panel);
  }
  function schedule() {
    if (timer !== null) return;
    timer = setTimeout(() => { timer = null; reconcile(); }, 80);
  }
  let revision = 0;
  storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !Object.hasOwn(changes, art.storageKey)) return;
    revision++;
    prefs = art.normalize(changes[art.storageKey].newValue);
    schedule();
  });
  const initialRevision = revision;
  storage.local.get(art.storageKey).then(value => {
    if (revision === initialRevision) prefs = art.normalize(value[art.storageKey]);
    schedule();
  }).catch(() => { /* Fail closed: leave native page unmodified. */ });
  new MutationObserver(schedule).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["href", "data-page"] });
  addEventListener("popstate", schedule);
  addEventListener("pageshow", schedule);
  let previousUrl = location.href;
  setInterval(() => {
    if (previousUrl !== location.href) { previousUrl = location.href; schedule(); }
  }, 750);
})();
