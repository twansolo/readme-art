// Shared by extension pages and isolated content scripts. No remote code.
(() => {
  "use strict";
  const themes = Object.freeze({
    blueprint: { label: "Blueprint", bg: "#142b42", fg: "#e4f2ff", accent: "#80caff", motif: "grid" },
    terminal: { label: "Terminal", bg: "#10231b", fg: "#e2ffe7", accent: "#77e4a4", motif: "scan" },
    deco: { label: "Art Deco", bg: "#211e23", fg: "#fff3d6", accent: "#e3b870", motif: "rays" },
    midnight: { label: "Midnight", bg: "#211d3d", fg: "#f2edff", accent: "#b9a5ff", motif: "dots" },
    paper: { label: "Swiss Paper", bg: "#f4f0e7", fg: "#202325", accent: "#a32c22", motif: "grid" }
  });
  const providers = ["github", "gitlab"];
  const reserved = new Set([
    "about", "account", "admin", "api", "apps", "blog", "collections",
    "dashboard", "explore", "features", "groups", "help", "issues", "login",
    "logout", "marketplace", "new", "notifications", "orgs", "pricing",
    "projects", "pulls", "search", "settings", "signup", "snippets", "topics",
    "trending", "users", "security", "sponsors"
  ]);
  function route(input) {
    let url;
    try { url = new URL(input); } catch { return null; }
    if (url.protocol !== "https:" || url.port) return null;
    const provider = url.hostname === "github.com" ? "github" :
      url.hostname === "gitlab.com" ? "gitlab" : null;
    if (!provider) return null;
    const match = /^\/([a-z0-9][a-z0-9_.-]{0,254})\/?$/i.exec(url.pathname);
    if (!match || reserved.has(match[1].toLowerCase())) return null;
    // GitHub uses an explicit Overview tab when selecting a contribution year.
    // Never activate on repository lists, settings, other tabs or duplicate tab values.
    const tabs = url.searchParams.getAll("tab");
    if (url.searchParams.has("view") ||
        (tabs.length && (provider !== "github" || tabs.length !== 1 || tabs[0] !== "overview"))) return null;
    return { provider, username: match[1] };
  }
  // A profile owner publishes an allowlisted preset in their own profile README
  // via a link to their README.art source. Never navigate to or fetch the link.
  function publishedTheme(page, hrefs) {
    if (page?.provider !== "github") return null;
    const owner = page.username.toLowerCase();
    const expectedPrefix = "/" + owner + "/" + owner + "/";
    const valid = new Set();
    for (const href of hrefs) {
      let link;
      try { link = new URL(href, "https://github.com"); } catch { continue; }
      if (link.origin !== "https://github.com" || link.username || link.password || link.search) continue;
      if (link.pathname.slice(0, expectedPrefix.length).toLowerCase() !== expectedPrefix ||
          link.pathname.slice(expectedPrefix.length) !== "blob/main/README.art") continue;
      const match = /^#art-everywhere=([a-z]+)$/.exec(link.hash);
      if (match && Object.hasOwn(themes, match[1])) valid.add(match[1]);
    }
    return valid.size === 1 ? [...valid][0] : null;
  }
  function normalize(value) {
    const result = {};
    for (const provider of providers) {
      const saved = value?.[provider];
      result[provider] = {
        enabled: saved?.enabled === true,
        theme: typeof saved?.theme === "string" && Object.hasOwn(themes, saved.theme) ?
          saved.theme : "blueprint",
        nativeTheme: saved?.nativeTheme !== false,
        repositoryThemes: saved?.repositoryThemes === true
      };
      const mode = saved?.ownerThemeMode;
      result[provider].ownerThemeMode = ["ask", "always", "personal"].includes(mode) ? mode :
        saved?.followProfile === false ? "personal" : "ask";
      const installed = globalThis.ARTMarketplace?.validate(saved?.installedTheme);
      if (installed?.provider === provider) result[provider].installedTheme = installed;
    }
    return result;
  }
  function profileKey(page) {
    if (!page || !providers.includes(page.provider) || !globalThis.ARTThemeBridge.repository(page.provider, page.username)) return null;
    return page.provider + ":" + (page.provider === "github" ? page.username.toLowerCase() : page.username);
  }
  function normalizeChoices(value) {
    const entries = [];
    for (const [key, choice] of Object.entries(value && typeof value === "object" ? value : {})) {
      const match = /^(github|gitlab):([a-z0-9_.-]{1,255})$/i.exec(key);
      if (!match || profileKey({provider:match[1],username:match[2]}) !== key || typeof choice !== "string") continue;
      if (choice === "personal" || choice === "native" ||
          (choice.startsWith("preset:") && Object.hasOwn(themes, choice.slice(7))) ||
          (choice.startsWith("owner:preset:") && Object.hasOwn(themes, choice.slice(13))) ||
          (choice.startsWith("owner:custom:") && globalThis.ARTThemeBridge.decode(choice.slice(13)))) entries.push([key, choice]);
    }
    return Object.fromEntries(entries.slice(-100));
  }
  function discover(page, hrefs) {
    const variants = new Map();
    for (const href of hrefs) {
      const theme = globalThis.ARTThemeBridge.parseLink(page, href);
      if (theme) variants.set("custom:" + globalThis.ARTThemeBridge.encode(theme), theme);
      const preset = publishedTheme(page, [href]);
      if (preset) variants.set("preset:" + preset, null);
    }
    if (variants.size !== 1) return null;
    const [fingerprint, custom] = [...variants][0];
    return { fingerprint, custom, theme: custom ? "custom" : fingerprint.slice(7) };
  }
  function resolveProfile(pref, choice, published) {
    if (choice === "native") return "native";
    if (choice?.startsWith("preset:")) return choice;
    if (pref.ownerThemeMode === "personal" || choice === "personal") return "personal";
    if (published && (choice === "owner:" + published.fingerprint ||
      (!choice && pref.ownerThemeMode === "always"))) return "owner";
    return "personal";
  }
  globalThis.ReadmeArtEverywhere = Object.freeze({ themes, providers, route, publishedTheme, normalize, profileKey, normalizeChoices, discover, resolveProfile, profileChoicesKey: "artEverywhere.profileChoices.v1", storageKey: "artEverywhere.preferences.v1" });
})();
