<!-- ART:BEGIN -->
# README\.art

Open developer identity compiler

[GitHub repository](https://github.com/twansolo/readme-art)

[![Default\-branch commit artwork for twansolo/readme\-art](https://readme.commit.press/api/repository?repo=twansolo%2Freadme-art&art=blueprint&palette=midnight)](https://github.com/twansolo/readme-art)

Live artwork of the public default\-branch commits in this repository, compiled using the ART format it implements\.

- [Design your README\.art](https://readme.commit.press/)
- [Explore the template registry](https://readme.commit.press/templates)
<!-- ART:END -->

[ART Everywhere repository theme](https://github.com/twansolo/readme-art#art-everywhere-repo-v1=142b42.20364c.e4f2ff.80caff.557a95.mono.8) · Enable published repository themes in the ART Everywhere browser extension (v0.5.0+).

**Markdown is for documentation. ART is for expression.**

Open draft specification, TypeScript reference compiler, and CLI for developer
identity. Write a portable README.art, compile to GitHub- and GitLab-compatible Markdown
and SVG, and retain ownership of your source.

- [Developer docs](https://readme.commit.press/docs)
- [ART v0.1 / v0.2 / v0.3 / v0.4 specification](SPEC.md)
- [JSON Schema](schema.json)
- [Example profile](examples/README.art)
- [This repository's ART source](README.art)
- [Offline reference SVG](art.svg)
- [Readme studio](https://readme.commit.press/)

The showcase above is compiled from our own root `README.art` using the local CLI. It displays this repository's public default-branch commits, counted by committer date in UTC. To regenerate it, run `npm ci`, `npm run build`, then `node scripts/refresh-readme.mjs`. The CI check rejects stale generated output, while leaving the hand-written documentation intact.

## First 100 Developers

We're inviting developers to help shape CommitPress, the independent project behind README.art. Selected participants receive a free personalized print-ready PDF based on their public GitHub contributions. No purchase, review, or public sharing required.

[Apply for the First 100 Developers collection](https://commit.press/first-100?ref=github&utm_source=github&utm_medium=referral&utm_campaign=first_100)

## CLI quick start

Node 22 or newer. The CLI is distributed as the `readme-art` npm package
(CLI 0.7.0 supports ART 0.1 through 0.6).

```sh
npx readme-art@0.7.0 init --github octocat --theme midnight --style blueprint
npx readme-art@0.7.0 validate
npx readme-art@0.7.0 build
npx readme-art@0.7.0 preview
```

Open the URL printed by preview (defaults to http://127.0.0.1:4173);
refresh after editing the source. The preview server binds only to loopback.
Build writes README.md and art.svg into art-dist/ unless you use --out.
Copy both into your GitHub profile repository alongside README.art.
No input or existing output is overwritten unless you request --force.

For the existing hosted CommitPress styles use:
```sh
npx readme-art@0.7.0 build --hosted --out hosted-dist
```
This produces Markdown with a public, live (or fixed year) banner URL and
the share link. The SVG is still the offline reference output. No network
calls are made by the CLI during compilation; GitHub fetches the hosted
image when rendering Markdown. Supply `--calendar calendar.json` to the
offline renderer with an object such as
`{"year":2025,"days":[["2025-01-01",5]]}`. Missing calendar data is marked,
not invented. See `readme-art --help` for commands and flags.

## GitHub Action

Compile ART automatically in GitHub Actions without installing npm packages.
The action bundles the reference compiler (Node 24 runner). It never calls
GitHub or commits files itself. In a workflow after checkout:

```yaml
- uses: twansolo/readme-art@v1.0.0
  id: art
  with:
    source: README.art
    output: art-dist
```

| Input | Default | Purpose |
| --- | --- | --- |
| `source` | `README.art` | Workspace-relative ART file |
| `mode` | `build` | Build or validate without writing generated files |
| `output` | `art-dist` | Directory for README.md and art.svg |
| `calendar` | empty | Optional calendar JSON path |
| `hosted` | `false` | Use hosted artwork URLs in Markdown |
| `overwrite` | `false` | Explicitly allow changed output replacement |

Outputs: `changed` (true/false), `markdown`, `svg`, and `format`.
Use the [validation workflow](examples/workflows/validate-art.yml) for
read-only pull request checks. The [publication workflow](examples/workflows/publish-art.yml)
is a separate, trusted main-branch workflow that explicitly replaces the root
README.md and art.svg, then commits only generated files. Review existing
README content first; branch protections may prevent bot pushes. Never grant
write permissions to untrusted PR workflows. For production, pin actions to
verified full commit SHAs.

The tagged v1.0.0 action supports ART 0.1; newer compiler source supports ART 0.2. See the [action documentation](https://readme.commit.press/docs#actions).

## Build from source

```sh
git clone https://github.com/twansolo/readme-art.git
cd readme-art
npm ci
npm test
node dist/cli.cjs --help
# Make the package available locally without publishing:
npm pack
npm install -g ./readme-art-0.7.0.tgz
```

## TypeScript / JavaScript API

```js
import { compile } from 'readme-art';
import { readFile, writeFile } from 'node:fs/promises';
const source = await readFile('README.art', 'utf8');
const result = compile(source);
await writeFile('README.generated.md', result.markdown);
await writeFile('art.svg', result.svg);
```

For a live banner, supply a trusted contributionAsset adapter. For an offline
chart, supply calendar data. Without either, the reference SVG explicitly
indicates that calendar data was not supplied. The compiler never makes
network requests. GitHub displays the generated README.md, not README.art.

The browser build (dist/browser.js) exposes ReadmeART.compile, parse,
serialize, validate, renderMarkdown, renderSvg, schema and ART constants.
The Node package supports CJS/ESM and TypeScript declarations. The source
distribution is separate from the commercial site.

MIT licensed. Contributions and spec feedback welcome.

## Repository artwork (ART 0.3)

Use CLI 0.7.0 for public GitHub and GitLab.com repository artwork:

```sh
npm ci
npm run build
node dist/cli.cjs init --repo twansolo/readme-art --theme midnight --style blueprint --out project.art
node dist/cli.cjs build project.art --hosted
```

For GitLab.com including nested groups, initialize with `node dist/cli.cjs init --gitlab-repo group/subgroup/project --out project.art`.

The hosted renderer uses public GitHub or GitLab.com default-branch commit history, not user contributions.
It follows reachable history, including merges, grouped by UTC committer date; history can change.
The API rejects unavailable or oversized histories rather than showing partial counts.
Use the [Repository Studio](https://readme.commit.press/repository) or pass a matching
commit calendar with `--calendar` for offline builds. No token or private repository access is required.
Private and self-managed projects are not supported by the hosted renderer; existing GitLab profiles are unchanged.


### Custom repository palettes

In a blank README.art, expand `art-palette` in VS Code 0.6.0 or later.
Tab through the project and six RGB values. The colors run from **paper, ink, sun**
to **far, middle and near**. Use six hex digits per color without a hash.
Choose contrasting paper and ink so labels stay legible.

```yaml
format: readme-art
version: "0.3"
theme: paper
identity:
  repository: twansolo/sitehowl
components:
  - type: contribution-art
    style: summit
    palette: custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37
    year: live
```

Replace the repository with your own or use `gitlabRepository: group/subgroup/project`.
All 15 standard repository designs accept these colors. Profiles and Artist Series
designs use their own palettes. The offline preview shows a reference chart.
To see the mountains, open the [SiteHowl example](https://readme.commit.press/repository?repo=twansolo%2Fsitehowl&art=summit&palette=custom-fef7e7-0a233b-fa6926-e8ab76-b85b39-763e37) or build hosted Markdown with Node 22 or later.

```sh
npx readme-art@0.7.0 validate README.art
npx readme-art@0.7.0 build README.art --hosted --out hosted-dist
```

Copy the image link from hosted-dist/README.md into your existing README.
The hosted URL exposes the public project name and colors. Never include credentials.

## GitLab support (ART 0.2)

Use `identity.gitlab` and version `"0.2"` to target GitLab.com. Existing 0.1 GitHub sources remain valid. See [GitLab profile and CI examples](examples/gitlab/README.md). The GitLab public hosted artwork is current-year only; fixed years require offline calendar JSON.

### Authenticated activity export

Set `GITLAB_TOKEN` locally to a GitLab read_user token (never commit the token). Run `readme-art gitlab-calendar --year 2026 --out calendar.json` and then `readme-art build README.art --calendar calendar.json`. The export counts events, not commits; private activity may be included. Review aggregate counts before publishing; do not commit private calendar files. For a trusted self-managed instance, pass `--instance https://gitlab.example.com`. The token is sent only to that selected HTTPS origin.

The CI/CD component source lives in `templates/art.yml`; publication to the GitLab Catalog requires a GitLab project and release.

## Profile experiences (ART 0.4, CLI 0.5.0)

Use the [Experience Studio](https://readme.commit.press/experiences) or build source with `node dist/cli.cjs init --github octocat --experience deco --layout dashboard`. Five native presets support GitHub and GitLab profiles. The compiler generates an accessible Markdown profile and a self-contained theme SVG. No arbitrary CSS or scripts run on either provider. CLI 0.7.0 supports ART 0.1 through 0.6.

## Creator Studio

[Design reusable ART 0.5 themes](https://readme.commit.press/creator-studio) with custom colors, fonts, corner radius and ordered components. Export portable ART source; compile in the browser, CLI or VS Code. Community submissions are reviewed and licensed under MIT.

## Widgets (ART 0.6)

Build a profile with personal banners, technology stacks, self-described badges, featured GitHub/GitLab repositories, timelines and project status cards. Design them in [Creator Studio](https://readme.commit.press/creator-studio). All widgets compile offline to static SVG and accessible Markdown.
