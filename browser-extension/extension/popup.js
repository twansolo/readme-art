(() => {
  "use strict";
  const storage = globalThis.browser?.storage || globalThis.chrome.storage;
  const art = globalThis.ReadmeArtEverywhere;
  const status = document.getElementById("status");
  const welcome = document.getElementById("first-run");
  let prefs = art.normalize(null);
  let queue = Promise.resolve();
  for (const provider of art.providers) {
    const select = document.getElementById(provider + "-theme");
    for (const [id, theme] of Object.entries(art.themes)) {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = theme.label;
      select.append(option);
    }
  }
  function render() {
    for (const provider of art.providers) {
      const pref = prefs[provider];
      document.getElementById(provider + "-repositories").checked = pref.repositoryThemes;
      document.getElementById(provider + "-follow").value = pref.ownerThemeMode;
      document.getElementById(provider + "-native").checked = pref.nativeTheme;
      document.getElementById(provider + "-enabled").checked = pref.enabled;
      document.getElementById(provider + "-theme").value = pref.theme;
      const style = document.getElementById(provider + "-preview").style;
      const installed = pref.installedTheme;
      const custom = installed && globalThis.ARTThemeBridge.decode(installed.theme);
      const theme = custom ? {bg:custom.background,fg:custom.text,accent:custom.accent} : art.themes[pref.theme];
      document.getElementById(provider + "-installed").hidden = !installed;
      document.getElementById(provider + "-credit").textContent = installed ? installed.title + " · @" + installed.author : "";
      for (const key of ["bg", "fg", "accent"]) style.setProperty("--" + key, theme[key]);
    }
  }
  function save(provider, key, value) {
    if (key === "theme" || key === "removeInstalled") delete prefs[provider].installedTheme;
    if (key !== "removeInstalled") prefs[provider][key] = value;
    persist();
  }
  function persist() {
    prefs = art.normalize(prefs);
    welcome.hidden = true;
    render();
    const snapshot = structuredClone(prefs);
    status.textContent = "Saving…";
    queue = queue.catch(() => {}).then(() => storage.local.set({ [art.storageKey]: snapshot }));
    const current = queue;
    current.then(() => { if (queue === current) status.textContent = "Saved on this device."; },
      () => { if (queue === current) status.textContent = "Could not save. Reopen to retry."; });
  }
  storage.local.get(art.storageKey).then(value => {
    const saved = value[art.storageKey];
    prefs = art.normalize(saved);
    render();
    // Only a fresh installation gets this prompt. Dismissal persists disabled defaults.
    welcome.hidden = saved !== undefined && saved !== null;
    for (const button of document.querySelectorAll("[data-start-provider]")) {
      button.addEventListener("click", () => {
        const provider = button.dataset.startProvider;
        if (!art.providers.includes(provider)) return;
        save(provider, "enabled", true);
      });
    }
    document.getElementById("skip-welcome").addEventListener("click", persist);
    for (const provider of art.providers) {
      const enabled = document.getElementById(provider + "-enabled");
      const theme = document.getElementById(provider + "-theme");
      const native = document.getElementById(provider + "-native");
      document.getElementById(provider + "-remove").addEventListener("click", () => save(provider, "removeInstalled", true));
      const repositories = document.getElementById(provider + "-repositories");
      repositories.addEventListener("change", () => save(provider, "repositoryThemes", repositories.checked));
      repositories.disabled = false;
      native.addEventListener("change", () => save(provider, "nativeTheme", native.checked));
      native.disabled = false;
      enabled.addEventListener("change", () => save(provider, "enabled", enabled.checked));
      theme.addEventListener("change", () => save(provider, "theme", theme.value));
      enabled.disabled = theme.disabled = false;
    }
    for (const provider of art.providers) {
      const follow = document.getElementById(provider + "-follow");
      follow.addEventListener("change", () => save(provider, "ownerThemeMode", follow.value));
      follow.disabled = false;
    }
    document.getElementById("clear-profile-choices").addEventListener("click", async () => {
      try {
        await storage.local.set({[art.profileChoicesKey]: {}});
        status.textContent = "All saved profile choices cleared.";
      } catch { status.textContent = "Could not clear choices. Try again."; }
    });
    status.textContent = "Changes apply to open profile and repository pages.";
  }).catch(() => { status.textContent = "Preferences unavailable. Reopen to retry."; });
})();
