# ART template registry

This is the official, curated, MIT-licensed ART template registry. The versioned registry is [v1/index.json](v1/index.json). Each entry contains a complete declarative ART v0.1 document, a stable lower-case slug, title, category and description. It contains no executable code, remote imports or credentials.

The registry is independent of the compiler package and does not introduce new ART syntax. The website mirrors this JSON byte-for-byte and validates each document with the reference compiler.

## Use a template

1. Browse https://readme.commit.press/templates or read the JSON catalog.
2. Download a personalized README.art, or copy a template document locally and set identity.github to your GitHub handle. JSON is valid ART v0.1.
3. Run `npx readme-art@0.2.0 validate README.art` then `npx readme-art@0.2.0 build README.art --hosted`.
4. Review and publish README.md and art.svg in your profile repository. GitHub displays Markdown, not ART natively.

The two official GitHub starter repositories include a pinned compiler Action. No GitHub token or repository access is requested by the template browser.

## Contribute

Open a pull request to propose a template. Add a unique slug, useful title and description, and a valid public ART document with the example identity `octocat`. Do not include private information, scripts or tracking links. Registry changes are reviewed by the maintainers; automated tests validate all entries.

## Community submissions and publication

1. Visit https://readme.commit.press/community to compose or upload an ART v0.1 document, validate it, and export a submission JSON file.
2. Use GitHub to propose a new file at `registry/community/<id>.json` on a fork and open a pull request. GitHub authentication and confirmation happen on GitHub. If the editor is not prefilled, paste the JSON or upload the downloaded file.
3. The compiler CI validates every community file (including filename/ID matching, unique community-prefixed slugs, MIT license, attribution, supported ART syntax, reusable example identity and no links). Only a maintainer may approve and merge. Verify the author matches the proposing GitHub account or has consent, the license is correct, and the design is useful and non-abusive. Do not accept executable code or unrelated changes in a submission PR.
4. After merge to main, the **Publish community registry** workflow rebuilds and commits `registry/v1/community.json`. The website reads the published manifest with a short cache; submissions, rejected PRs and forks are not indexed. Reviewers can remove a published entry with a PR deleting its source JSON, then merge to regenerate the manifest.

The example document must use only `identity.github: octocat`, include an identity component, and fit the 8 KiB document limit. Keep text generic and omit links, URLs, HTML, personal information and tracking. Contributors grant distribution under MIT and receive a linked GitHub credit. No arbitrary SVG, JavaScript, or remote imports are accepted. Community entries use existing ART styles and palettes, not custom renderer code. IDs are permanent and should not be reused for different designs.

Maintainer commands:

```sh
npm ci
npm test
node registry/publish-community.mjs --check
node registry/publish-community.mjs
```

Never manually edit the generated manifest. If publication fails, inspect the workflow and rerun on main after fixing the problem. All approved entries are validated as a set before the manifest changes.

Registry v1 examples remain portable ART 0.1, using octocat. The website can personalize all approved templates into ART 0.2 GitLab identity documents without changing template IDs, authors or adoption statistics. GitHub remains the community submission and review host.
