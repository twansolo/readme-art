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
  let choices = {};
  let ready = false;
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
  function discover(page, pref) {
    if (pref.ownerThemeMode === "personal") return null;
    const selector = page.provider === "github" ? "#user-profile-frame article.markdown-body.entry-content a[href]" :
      "body[data-page='users:show'] main#content-body .user-profile .profile-readme-wrapper .profile-readme article.readme-holder .js-markup-content.md a[href]";
    return art.discover(page, Array.from(document.querySelectorAll(selector), link => link.getAttribute("href")));
  }
  function reconcile() {
    const page = art.route(location.href);
    const id = art.profileKey(page);
    const pref = page && prefs[page.provider];
    const surface = ready && id && pref.enabled && document.querySelector(selectors[page.provider]);
    if (!surface) { clear(); return; }
    const marker = discover(page, pref);
    const choice = choices[id];
    const decision = art.resolveProfile(pref, choice, marker);
    const published = decision === "owner";
    const installed = decision === "personal" && pref.installedTheme;
    const custom = published ? marker.custom : installed ? bridge.decode(installed.theme) : null;
    const theme = published ? marker.theme : decision.startsWith("preset:") ? decision.slice(7) : custom ? "custom" : pref.theme;
    const native = pref.nativeTheme;
    const key = JSON.stringify([id, theme, custom ? bridge.encode(custom) : "", installed ? installed.id + ":" + installed.author + ":" + installed.title : "", native, decision, choice, marker?.fingerprint, pref.ownerThemeMode]);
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
    if (decision !== "native") {
      root.setAttribute(attr, theme);
      if (native) root.setAttribute(nativeAttr, page.provider);
      surface.setAttribute("data-readme-art-surface", "");
    }
    panel = document.createElement("section");
    panel.className = "readme-art-everywhere-panel" + (decision === "native" ? " readme-art-everywhere-neutral" : "");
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
    if (decision === "native") detail.textContent = "Original platform appearance";
    panel.append(eyebrow, name, detail);
    const controls = document.createElement("div");
    controls.className = "readme-art-everywhere-controls";
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    status.textContent = marker && !published ? "Published theme available. Choose it to apply." : published ? "Using the developer’s published theme." : "Your appearance choice is local.";
    controls.append(status);
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Appearance for @" + page.username);
    const options = [["", "Use extension defaults"], ["personal", "Use my personal theme"], ["native", "Original platform look"]];
    if (marker) options.push(["owner:" + marker.fingerprint, "Use published developer theme"]);
    for (const [preset, data] of Object.entries(art.themes)) options.push(["preset:" + preset, data.label]);
    for (const [value, label] of options) {
      const option = document.createElement("option");
      option.value = value; option.textContent = label; select.append(option);
    }
    select.value = options.some(([value]) => value === choice) ? choice : "";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Save profile choice";
    const currentPanel = panel;
    button.addEventListener("click", async event => {
      if (!event.isTrusted || !currentPanel.isConnected) return;
      const selected = select.value;
      if (!options.some(([value]) => value === selected)) return;
      const stillCurrent = () => {
        const now = art.route(location.href);
        return currentPanel.isConnected && art.profileKey(now) === id && prefs[page.provider].enabled &&
          document.querySelector(selectors[page.provider]) === surface &&
          (!selected.startsWith("owner:") || "owner:" + discover(now, prefs[page.provider])?.fingerprint === selected);
      };
      if (!stillCurrent()) return;
      button.disabled = true;
      try {
        const latest = await storage.local.get(art.profileChoicesKey);
        if (!stillCurrent()) return;
        const next = art.normalizeChoices(latest[art.profileChoicesKey]);
        delete next[id];
        if (selected) next[id] = selected;
        await storage.local.set({[art.profileChoicesKey]: art.normalizeChoices(next)});
        status.textContent = "Saved on this device.";
      } catch {
        status.textContent = "Could not save your choice. Try again.";
      } finally { button.disabled = false; }
    });
    controls.append(select, button);
    panel.append(controls);
    surface.prepend(panel);
  }
  function schedule() {
    if (timer !== null) return;
    timer = setTimeout(() => { timer = null; reconcile(); }, 80);
  }
  let prefRevision = 0, choiceRevision = 0;
  storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (Object.hasOwn(changes, art.storageKey)) {
      prefRevision++;
      prefs = art.normalize(changes[art.storageKey].newValue);
    }
    if (Object.hasOwn(changes, art.profileChoicesKey)) {
      choiceRevision++;
      choices = art.normalizeChoices(changes[art.profileChoicesKey].newValue);
    }
    schedule();
  });
  Promise.all([storage.local.get(art.storageKey), storage.local.get(art.profileChoicesKey)]).then(([stored, overrides]) => {
    if (!prefRevision) prefs = art.normalize(stored[art.storageKey]);
    if (!choiceRevision) choices = art.normalizeChoices(overrides[art.profileChoicesKey]);
    ready = true;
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
