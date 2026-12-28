# ART Everywhere 0.7.0 release checklist

## Build and validate
From the repository root, on Node.js 24:

```sh
node --test test/browser-extension*.test.mjs
node browser-extension/scripts/package.mjs
cd browser-extension/dist
sha256sum -c SHA256SUMS.txt
unzip -t art-everywhere-0.7.0-chromium.zip
unzip -t art-everywhere-0.7.0-firefox.zip
```

CI produces the same archives and checksums on PRs, main changes and extension release tags. It only uploads workflow artifacts; it does not publish to a store, sign packages, or require store credentials.

## Manual acceptance (required before public submission)
- Chromium/Brave: unzip the Chromium package, reload the installed development extension or load the unpacked directory, and pin it. Confirm profile presets, published themes, date/year navigation, repository opt-in, marketplace install and opt-out.
- Firefox 140+: open about:debugging#/runtime/this-firefox, load the Firefox ZIP as a temporary add-on. Verify the same functionality, including storage after reopening the popup, provider route cleanup, and no remote requests. An unsigned ZIP is not a permanent public Firefox installation.
- Capture actual current-build screenshots listed in LISTING.md. Verify keyboard focus, native tooltips, light/dark and forced-colors behavior.
- Verify the public homepage and marketplace work after the hosted PRs are deployed.

## Submission (manual account-owner action)
1. One-time Chrome Web Store developer registration (fee and agreement; account owner must authorize). Open https://chrome.google.com/webstore/devconsole and create an item with the Chromium ZIP.
2. Fill listing and privacy declarations, upload the icon and actual screenshots, optionally upload promo tiles. Confirm publisher identity and contact information. Submit for review only after acceptance testing.
3. In https://addons.mozilla.org/developers/ create a new add-on, using the Firefox-specific ZIP and stable ID. Complete the current submission questions. Firefox signing and review are required for public distribution.
4. Do not embed API keys or store secrets in the repository. Keep any signing credentials in the approved secret manager if automation is later requested.
5. After store review and publication, replace the installation page's pending state with verified store URLs. Do not invent store item IDs.

Actual store registration, payment, signing, review and publication have not occurred.
