# ART Everywhere — marketplace listing draft

Version: 0.7.0

## Name
README.art — ART Everywhere

## Summary
Customize GitHub and GitLab developer profiles and repositories with local ART themes.

## Store description
Make developer profiles your canvas. ART Everywhere brings the visual identity you design in README.art to supported GitHub and GitLab profile and repository overview pages.

- Choose from five packaged profile themes.
- Follow the profile owner's explicitly published theme, or prefer your own fallback.
- Customize native profile surfaces and contribution-calendar colors while retaining the original contribution data and controls.
- Follow project-specific repository themes independently.
- Discover reviewed community themes in the README.art marketplace and install a local profile fallback with an explicit confirmation.
- Disable styling at any time; your provider account and repository files remain unchanged.

The extension uses a local-only theme engine and bounded color, typography and radius settings. It requires no account, token, remote scripts, subscriptions or payment. Publishing your own theme is a separate, optional README.art workflow.

## Publisher settings
- Category: Personalization (choose the nearest available store category).
- Language: English.
- Homepage: https://readme.commit.press/extension
- Support: https://github.com/twansolo/readme-art/issues
- Privacy: https://github.com/twansolo/readme-art/blob/main/browser-extension/PRIVACY.md
- License: MIT.
- Single purpose: locally personalize supported GitHub and GitLab developer and project overview pages.

## Permission justification and data declarations
- storage: persist preferences and installed theme descriptors on the device.
- GitHub/GitLab content-script access: read the current route, recognized view markup and explicit README theme links; apply and remove local styles.
- No remote code or external extension network requests.
- No extension analytics, data transmission, sale or transfer; local processing of the specified page and theme data is required. Answer store questionnaires using their current definitions, not a claim that the extension never reads page content.
- The hosting website and its optional network features are separate from the extension.

## Reviewer instructions
1. Load the supplied ZIP (Chromium unpacked or Firefox temporary install).
2. Open the popup. Both providers start disabled.
3. Enable GitHub and choose Art Deco; open a public profile such as https://github.com/twansolo.
4. Confirm the overview style, contribution labels/year links, and reversible navigation to a repository or issues page.
5. Enable GitLab separately and open a public user overview, e.g. https://gitlab.com/ejordan418.
6. Enable published repository themes and open https://github.com/twansolo/readme-art.
7. Visit the marketplace only if the hosted release is available, select a reviewed theme, and confirm installation in the extension. No account is necessary.
8. Toggle styling off or remove the local installed theme and verify native page restoration.

## Required live screenshots — not yet captured
Capture the current v0.7.0 build in a real browser, using a public test profile without private tabs or account information. Chrome accepts 1280×800 or 640×400 screenshots. Compose the screenshots accurately, using only actual product UI; do not pass the abstract promotional graphics off as screenshots.

Suggested sequence:
1. GitHub profile with contribution palette and native dates.
2. GitLab profile showing theme parity.
3. README.art repository theme.
4. Extension popup or marketplace confirmation with visible creator credit.
5. Original native overview after opt-out (optional).

The generated icon and promo tiles are original graphic assets, not product screenshots. No listing or external account has been submitted.

## Official references
- Chrome listing: https://developer.chrome.com/docs/webstore/cws-dashboard-listing
- Chrome registration: https://developer.chrome.com/docs/webstore/register
- Firefox submission: https://extensionworkshop.com/documentation/publish/submitting-an-add-on/
- Firefox manifest and data consent: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/browser_specific_settings
