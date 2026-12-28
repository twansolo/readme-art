# ART Everywhere — Phase 10.2

A local-only, unpacked Chromium extension for README.art. Browser work lives in the open-source core repo independently of the hosted developer network.

## Install for development

1. Clone this branch or download its source ZIP from GitHub and extract it.
2. Open `chrome://extensions`, `brave://extensions`, or `edge://extensions`.
3. Enable Developer mode, click **Load unpacked**, and select `browser-extension/extension` (the directory containing manifest.json).
4. Pin ART Everywhere in the browser toolbar. Enable GitHub or GitLab independently and select a theme.
5. Visit a profile overview such as https://github.com/twansolo. The extension adds a styled identity panel and border around the recognized profile surface. On both providers, it can tint native profile surfaces, avatar and real contribution calendar cells and legend, plus provider-specific repository or project cards. To remove it, toggle the provider off; on already-open tabs, reload once after initially installing the extension.

## Owner-published GitHub themes

On a GitHub profile, add a regular Markdown link in the profile README to your own public README.art source on main, with an explicit fragment such as:

```markdown
[View my README.art source](https://github.com/USERNAME/USERNAME/blob/main/README.art#art-everywhere=terminal)
```

Use the same link in your ART source when the README is generated. The extension reads only links in the recognized profile README container, checks the owner/repository against the current profile URL, and accepts only the five packaged theme IDs. It never fetches or follows those links. Wrong-owner links, unknown themes, and conflicting valid themes are ignored. Other tabs and repositories are unaffected.

When customization is enabled, valid published developer themes are discovered automatically but require visitor approval by default (0.9.0 development candidate). Profiles without an approved marker use the selected fallback. The marker is an explicit publication and can be removed at any time. Normal GitHub users still see an ordinary source link. GitLab supports custom owner-published themes starting in 0.4.0.

Five original preview presets: Blueprint, Terminal, Art Deco, Midnight, and Swiss Paper. These are extension-local prototypes, not claims of compatibility with the hosted studio's theme schema.

## Native GitHub profile customization (0.2.1)

Enable **Style native profile and contributions** to theme native GitHub overview surfaces with the active published or personal preset. This includes the profile background, avatar ring, heading typography, README and pinned repository cards, and five contribution-level colors shared by the calendar and legend, plus year navigation, calendar labels and contribution timeline dates. Historical GitHub overview URLs (including `?tab=overview&from=...&to=...`) retain the active theme; other profile tabs remain unstyled. Native light/dark background tokens are blended with theme hues; native foregrounds, buttons, links, images, graph geometry, data-level values, and tooltips are retained. Turning the setting off immediately returns to the original panel-only preview.

The adapter is gated by a confirmed profile DOM marker and overview route. The native style layer is removed on other routes and when disabled. It requires no permission additions, data retrieval, or analytics.

To update your unpacked install, replace the source folder with the new branch's files and reload it from the browser extension manager, then refresh the profile.

## Native GitLab profile customization (0.3.0)

Enable GitLab and **Style native profile and contributions** in the popup. It themes the profile surface, heading, avatar ring, personal project cards and native contribution calendar and legend. The shared packaged palette tokens are the same five presets used on GitHub. Native GitLab background tokens are blended rather than overriding site-wide foreground colors. Forced-colors mode retains native contribution colors. The adapter requires a single-segment GitLab.com URL and the confirmed `body[data-page="users:show"] main#content-body .user-profile` structure. It never applies to group or project pages, settings, or user activity tabs.

The legacy preset link remains GitHub-only; custom Studio themes support both platforms. GitLab preferences are independent and local. No GitLab account/profile edits, API calls or additional permissions are necessary. Try the personal profile https://gitlab.com/ejordan418 and confirm palette parity, real calendar tooltips, card navigation, and cleanup. The previous twansolo GitLab alias redirects to ethan-arreya.

## Privacy and safety

- Manifest V3, no dependencies, no externally loaded code or arbitrary CSS input.
- Content scripts are restricted to github.com and gitlab.com; browsers may describe that access as the ability to read and change site data. Only single-segment profile overview routes with recognized DOM markers are modified.
- Both providers start disabled. Preferences are stored using local extension storage, not transmitted or synchronized.
- No account login, tokens, API requests, telemetry, repository access or page-content transmission. For both providers, the extension reads only published theme link URLs in the rendered profile README; the only identity shown is the username from the current URL.
- Native links, contribution data, form controls and profile content are preserved. Disabling the extension or leaving an eligible profile removes the injected panel, surface outline, and native style gate.
- Page markup can change; the adapter fails closed when its profile marker cannot be found. Enterprise/self-hosted domains are not supported.

## Verification

From the repository root: `node --test test/browser-extension.test.mjs`. The root npm test command also includes this test.

Tests exercise manifest scope, theme allowlisting, owner-bound publication validation, candidate URL detection, default opt-in, storage changes, idempotent rendering, profile marker checks, and SPA navigation/DOM replacement via a simulated DOM. v0.1.1 was verified live in Brave on twansolo: local Midnight and published Terminal themes, single panel, repository navigation cleanup and profile return. Native 0.2.0 was used in Brave; year navigation exposed a route exclusion and unthemed date rail. The 0.2.1 follow-up addresses both; verify the updated build separately. Manual Chromium smoke test: toggle each provider on/off, switch themes, navigate profile → repo → profile, confirm no duplicate panel and confirm unaffected GitHub/GitLab settings and groups routes. Verify five contribution colors match the native legend; verify both light and dark native surfaces and keyboard navigation before store submission.

## Roadmap

- 10.0: local theme preview and foundation (this branch).
- 10.1: native GitHub surface customization (this branch); compiler integration and custom declarative designer bridge remain subsequent work.
- 10.2: native GitLab overview styling and shared palette tokens (this branch); owner-published GitLab themes are introduced in 10.3.
- 10.3: Creator Studio integration with explicitly published, versioned, validated declarative theme settings.
- 10.4: repository-level customization.
- 10.5: community theme discovery and consent-controlled cross-user rendering.
- 10.6: opt-in developer network overlay.
- 10.7: Firefox compatibility and marketplace packaging/review.

Do not send private profile/repository data to the hosted service. Cross-user themes must be explicitly published by the profile owner and rendered as bounded declarative values; never execute remote JavaScript, HTML, or arbitrary CSS. Treat published themes as untrusted data. Keep Phase 9 API changes out of this initial extension PR.

## Creator Studio bridge (0.4.0)

Design a custom palette, font and corner radius in https://readme.commit.press/creator-studio. Export README.art and add it to the main branch of your public personal username/username repository on GitHub or GitLab. Copy the generated ART Everywhere Markdown link into the profile README.md (replace any old theme markers), or download the themed README.md and SVG for a new profile. Review and commit through the provider. This is a credential-free publishing workflow; Studio does not push to your repository.

Visitors with ART Everywhere enabled and owner themes turned on see the custom theme. The extension reads the rendered profile README only, validates the exact owner-bound source link, accepts five six-digit hex colors, an allowlisted font, and radius 0–24, and derives five contribution colors. Text and accent require 4.5:1 contrast against background and panel. Conflicting valid custom markers fall back to the legacy preset or personal theme. The v1 marker is a plain fragment, not code; it is never fetched. No permissions were added. GitHub legacy preset markers continue working.

Manual acceptance: publish on twansolo and ejordan418, reload v0.4.0 in Brave, enable each provider and owner themes, confirm native profile and calendar styling, switch historical GitHub years, then disable owner themes and verify the local fallback. Unmodified provider pages and visitors without the extension retain the regular README.

## Repository themes (0.5.0)

Repository Studio at https://readme.commit.press/repository now includes project theme colors, font and corner radius, with a live palette preview. Copy the generated repository-specific link into the default-branch README.md (outside managed generated blocks), review and commit. Its distinct `#art-everywhere-repo-v1=` fragment is bound to the exact canonical project URL, so it works independently of the default branch name and cannot activate a profile theme or another project. Nested GitLab projects are supported. The extension never fetches the link. Existing profile options remain independent.

Enable **Follow published repository themes** for GitHub or GitLab in the popup (off by default). Only confirmed repository root pages with a matching rendered README marker are styled. Repository themes tint the native overview and README surfaces, preserving native links, text, code, buttons and controls; they do not style issues, PR/MR pages, settings, file views, branch views, or contribution charts outside the overview. Unmarked or conflicting markers leave the site unchanged. The README.art repository publishes a Blueprint dogfood marker outside its generated ART block. No new permissions, network requests, or automatic writes.

Manual verification in Brave: reload v0.5.0, enable GitHub repository themes, open https://github.com/twansolo/readme-art, verify the Blueprint-tinted README and overview, navigate to Issues and back, disable repository themes, and confirm restoration. For GitLab, publish a marker in an owned project's default README and test its root and issues/MR routes.

## Community marketplace (0.6.0)

Browse https://readme.commit.press/marketplace for reviewed community themes with creator credit and remix links. Choose GitHub or GitLab and open **Install theme**; the extension displays an explicit confirmation on the README.art repository. One click on the confirmed Install theme button saves a local profile fallback and enables the chosen provider. The other provider and existing owner-theme preference remain unchanged. Published owner themes require visitor consent; explicit profile choices take priority. Remove the installed theme in the popup or choose a different preset. No new host permissions, API requests, remote CSS or script execution are needed.

The marketplace install descriptor contains a bounded theme, community ID, plain title, author, MIT license and target provider. It is accepted only on the exact README.art repository URL; merely opening a crafted link does not install anything. Creator credit in arbitrary links is not authenticated by the extension; install from the reviewed marketplace. Community review retains an optional direct remix parent reference, rejects missing parents or cycles, and preserves the source creator's credit in Studio exports.

## Browser store release preparation (0.7.0)

Run `node browser-extension/scripts/package.mjs` on Node.js 24 to build reproducible Chromium (Chrome/Brave/Edge) and Firefox ZIPs with a root-level manifest, generated toolbar/store icons, MIT license and SHA-256 checksums. The browser-specific Firefox manifest uses a stable add-on ID, Firefox 140 minimum, and data-collection declaration of none. The Chromium package targets Chrome 120+. Both use the same code and unchanged permissions.

CI builds and checks the archives automatically, including pull requests; it does not publish or sign them. See [release checklist](store/RELEASE.md), [listing draft](store/LISTING.md), and [extension privacy policy](PRIVACY.md). `python browser-extension/scripts/store-assets.py` optionally generates original promo art with Pillow. Actual current-version browser screenshots, manual browser acceptance, store registration, signing and review remain required before public distribution.

## Phase 10.8 — launch candidate v0.8.0

First-run quick start is local and opt-in. A new install can enable GitHub or GitLab independently, or choose Maybe later; returning users keep their existing preferences. The toolbar icon and popup use the README.art Midnight brand. No additional permissions, background service worker, remote code or telemetry. The submitted v0.7.0 store package stays unchanged; publish this candidate only after the current review and live testing.

## Phase 10.9 — consent-first profile discovery (0.9.0 candidate)

On a confirmed GitHub or GitLab profile overview, the extension automatically recognizes the versioned, owner-bound theme link generated by Creator Studio in the rendered profile README. GitHub legacy preset markers still work. Conflicting valid markers are ignored. No directory lookup, crawling, remote fetch or global account discovery occurs.

- Each provider defaults to **Ask before applying**. Existing implicit/legacy true preferences migrate to Ask; legacy false remains Never. Choose Always explicitly to follow new publications, or Never to suppress owner themes for that provider.
- In the profile panel, choose the published developer theme, personal fallback, a packaged preset, or original platform look, then Save profile choice. Use extension defaults to reset the profile. An approved owner theme is tied to its exact validated payload; changes require renewed approval for that explicit choice, even in Always mode.
- A native override removes ART profile styles but keeps a small local control panel so the choice is reversible. Disable the provider to remove the panel too.
- Choices are stored locally under `artEverywhere.profileChoices.v1`, capped at 100 explicitly selected provider/profile entries. Visiting a page does not write history. Clear all saved profile choices in the popup; uninstalling removes local extension storage. No identity or preference is transmitted. Repository consent remains independent.

### Public launch hold

This candidate is not the 0.7.0 package submitted to Chrome Web Store. Keep the existing submitted package, listing, public availability gate and launch campaign unchanged. Follow the [hosted launch playbook](https://github.com/twansolo/commit-press/blob/main/apps/readme/EXTENSION-LAUNCH.md). Before submitting 0.9.0 as a separate update: verify current store review status, update the public privacy disclosure to cover local per-profile choices, test actual clean Chromium and Firefox installs, confirm both provider READMEs and community marketplace publication/installation, capture real screenshots, and verify original appearance, revocation, changed markers, date navigation, and keyboard accessibility. Never claim public availability until the exact listing is approved and installable. Do not enable telemetry or promote the candidate before acceptance.
