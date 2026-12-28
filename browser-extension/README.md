# ART Everywhere — Phase 10.0

A local-only, unpacked Chromium extension for README.art. The Phase 10 foundation lives in the open-source core repo independently of the hosted Phase 9 developer network.

## Install for development

1. Clone this branch or download its source ZIP from GitHub and extract it.
2. Open `chrome://extensions`, `brave://extensions`, or `edge://extensions`.
3. Enable Developer mode, click **Load unpacked**, and select `browser-extension/extension` (the directory containing manifest.json).
4. Pin ART Everywhere in the browser toolbar. Enable GitHub or GitLab independently and select a theme.
5. Visit a profile overview such as https://github.com/twansolo. The extension adds a styled identity panel and border around the recognized profile surface. To remove it, toggle the provider off; on already-open tabs, reload once after initially installing the extension.

Five original preview presets: Blueprint, Terminal, Art Deco, Midnight, and Swiss Paper. These are extension-local prototypes, not claims of compatibility with the hosted studio's theme schema.

## Privacy and safety

- Manifest V3, no dependencies, no externally loaded code or arbitrary CSS input.
- Content scripts are restricted to github.com and gitlab.com; browsers may describe that access as the ability to read and change site data. Only single-segment profile overview routes with recognized DOM markers are modified.
- Both providers start disabled. Preferences are stored using local extension storage, not transmitted or synchronized.
- No account login, tokens, API requests, telemetry, repository access or page-content transmission. The only identity shown is the username from the current URL.
- Native links, contribution data, form controls and profile content are preserved. Disabling the extension or leaving an eligible profile removes the injected panel and surface outline.
- Page markup can change; the adapter fails closed when its profile marker cannot be found. Enterprise/self-hosted domains are not supported.

## Verification

From the repository root: `node --test test/browser-extension.test.mjs`. The root npm test command also includes this test.

Tests exercise manifest scope, theme allowlisting, candidate URL detection, default opt-in, storage changes, idempotent rendering, profile marker checks, and SPA navigation/DOM replacement via a simulated DOM. Manual Chromium smoke test: toggle each provider on/off, switch themes, navigate profile → repo → profile, confirm no duplicate panel and confirm unaffected GitHub/GitLab settings and groups routes. Verify both light and dark native surfaces and keyboard navigation before store submission.

## Roadmap

- 10.0: local theme preview and foundation (this branch).
- 10.1: production GitHub profile adapters, native theme customization and reusable ART compiler integration.
- 10.2: production GitLab adapters and parity.
- 10.3: Creator Studio integration with explicitly published, versioned, validated declarative theme settings.
- 10.4: repository-level customization.
- 10.5: community theme discovery and consent-controlled cross-user rendering.
- 10.6: opt-in developer network overlay.
- 10.7: Firefox compatibility and marketplace packaging/review.

Do not send private profile/repository data to the hosted service. Cross-user themes must be explicitly published by the profile owner and rendered as bounded declarative values; never execute remote JavaScript, HTML, or arbitrary CSS. Treat published themes as untrusted data. Keep Phase 9 API changes out of this initial extension PR.
