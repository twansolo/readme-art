# ART Everywhere privacy policy

Effective: December 2026

ART Everywhere is an open-source browser extension by Ethan Jordan / README.art (CommitPress). Its purpose is to apply optional visual themes to supported GitHub.com and GitLab.com profile and repository overview pages.

## What the extension handles

The extension examines the current supported page's URL, recognized profile or repository markup, and theme publication links in the displayed README. It uses that information locally to determine which theme to render. It also handles the theme and creator-credit fields in an explicitly opened marketplace installation link.

The extension stores your provider enable switches, selected fallback themes, owner-theme choices, repository-theme choices, and installed local theme descriptors in the browser's local extension storage. It does not synchronize them with a website, account, or other device.

## What it does not collect or transmit

The extension does not send browsing activity, page contents, profile identities, repository contents, installed theme preferences, or analytics to README.art or any third party. It does not collect credentials, tokens, payment information, or cookies. The extension does not perform background network requests, load remote scripts, or execute user-supplied CSS or JavaScript. It does not write to GitHub or GitLab accounts.

## Permissions

- Storage: save the local preferences listed above.
- Access to GitHub.com and GitLab.com: recognize supported pages, read explicit theme markers, and locally modify their appearance. The browser may describe this as permission to read and change site data. Other websites are not included.

Both providers and repository theme following are disabled by default. Marketplace installation requires a deliberate confirmation. Published themes are validated and may be ignored or disabled by the visitor.

## External links

The extension contains ordinary links that open README.art's Creator Studio, marketplace, and installation information. If you choose to visit those sites, the normal browser navigation and the relevant website privacy practices apply. Those sites may offer separate optional accounts and analytics; that activity is not extension telemetry.

## Control and removal

Use the extension popup to disable a provider or remove an installed theme. Uninstalling the extension removes its local extension storage according to the browser's behavior. Your provider content and account settings are not changed by the extension.

## Contact and changes

Report privacy or security concerns through the project's [GitHub issue tracker](https://github.com/twansolo/readme-art/issues). Do not include credentials or private profile or repository content in a public issue. Material privacy changes will be documented in the public repository and in release notes.
