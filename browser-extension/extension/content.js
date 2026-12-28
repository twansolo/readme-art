(() => {
  "use strict";
  const art = globalThis.ReadmeArtEverywhere;
  const root = document.documentElement;
  const attr = "data-readme-art-everywhere";
  const selectors = {
    github: "main .js-profile-editable-area, main .vcard, .application-main .js-profile-editable-area",
    gitlab: "main .user-profile, main.user-profile, .user-profile, [data-page='users:show'] .user-profile, body[data-page='users:show'] main"
  };
  let prefs = art.normalize(null);
  let panel = null;
  let target = null;
  let applied = "";
  let timer = null;
  function clear() {
    root.removeAttribute(attr);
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
    const key = [page.provider, page.username, pref.theme].join(":");
    if (applied === key && target === surface && panel?.isConnected) return;
    clear();
    target = surface;
    applied = key;
    root.setAttribute(attr, pref.theme);
    surface.setAttribute("data-readme-art-surface", "");
    panel = document.createElement("section");
    panel.className = "readme-art-everywhere-panel";
    panel.setAttribute("aria-label", "Local README.art theme preview");
    const eyebrow = document.createElement("span");
    eyebrow.className = "readme-art-everywhere-eyebrow";
    eyebrow.textContent = "README.art / LOCAL PREVIEW";
    const name = document.createElement("strong");
    name.className = "readme-art-everywhere-name";
    name.textContent = "@" + page.username;
    const detail = document.createElement("span");
    detail.className = "readme-art-everywhere-detail";
    detail.textContent = art.themes[pref.theme].label;
    panel.append(eyebrow, name, detail);
    surface.prepend(panel);
  }
  function schedule() {
    if (timer !== null) return;
    timer = setTimeout(() => { timer = null; reconcile(); }, 80);
  }
  let revision = 0;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !Object.hasOwn(changes, art.storageKey)) return;
    revision++;
    prefs = art.normalize(changes[art.storageKey].newValue);
    schedule();
  });
  const initialRevision = revision;
  chrome.storage.local.get(art.storageKey).then(value => {
    if (revision === initialRevision) prefs = art.normalize(value[art.storageKey]);
    schedule();
  }).catch(() => { /* Fail closed: leave native page unmodified. */ });
  new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
  addEventListener("popstate", schedule);
  addEventListener("pageshow", schedule);
  let previousUrl = location.href;
  setInterval(() => {
    if (previousUrl !== location.href) { previousUrl = location.href; schedule(); }
  }, 750);
})();
