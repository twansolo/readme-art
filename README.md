# README.art
**Markdown is for documentation. ART is for expression.**

Open draft specification, TypeScript reference compiler, and CLI for developer
identity. Write a portable README.art, compile to GitHub-compatible Markdown
and SVG, and retain ownership of your source.

- [Developer docs](https://readme.commit.press/docs)
- [GitHub Marketplace](https://github.com/marketplace/actions/art-readme-compiler-by-commitpress)
- [ART v0.1 specification](SPEC.md)
- [JSON Schema](schema.json)
- [Example profile](examples/README.art)
- [Readme studio](https://readme.commit.press/)

## VS Code extension

Edit `.art` files with syntax highlighting, reference-compiler diagnostics, completions, a side-by-side offline preview, and protected Markdown/SVG export. See the [editor documentation](https://readme.commit.press/docs#editor) and [extension source](extensions/vscode/README.md). Install [README.art by CommitPress from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=commitpress.readme-art), or run `code --install-extension commitpress.readme-art`. For manual or offline installation, download the VSIX from the [extension release](https://github.com/twansolo/readme-art/releases/tag/vscode-v0.1.1) and run `code --install-extension readme-art-0.1.1.vsix`. Requires desktop VS Code 1.95+; the preview does not fetch contribution data.

## CLI quick start

Node 22 or newer. The CLI is distributed as the `readme-art` npm package
(0.2.0 CLI release; ART document format remains 0.1).

```sh
npx readme-art@0.2.0 init --github octocat --theme midnight --style blueprint
npx readme-art@0.2.0 validate
npx readme-art@0.2.0 build
npx readme-art@0.2.0 preview
```

Open the URL printed by preview (defaults to http://127.0.0.1:4173);
refresh after editing the source. The preview server binds only to loopback.
Build writes README.md and art.svg into art-dist/ unless you use --out.
Copy both into your GitHub profile repository alongside README.art.
No input or existing output is overwritten unless you request --force.

For the existing hosted CommitPress styles use:
```sh
npx readme-art@0.2.0 build --hosted --out hosted-dist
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

The action release version is independent of the ART format (0.1) and CLI
(0.2.0). See the [action documentation](https://readme.commit.press/docs#actions).

## Template registry

Explore 16 curated templates at [readme.commit.press/templates](https://readme.commit.press/templates), or use the [versioned registry](registry/v1/index.json) directly. Every template is a complete ART v0.1 document. Install a personalized source locally, open it in the playground, or create a repository from the [profile starter](https://github.com/twansolo/readme-art-starter) or [minimal starter](https://github.com/twansolo/readme-art-minimal-starter). See the [registry contribution guide](registry/README.md).

## Build from source

```sh
git clone https://github.com/twansolo/readme-art.git
cd readme-art
npm ci
npm test
node dist/cli.cjs --help
# Make the package available locally without publishing:
npm pack
npm install -g ./readme-art-0.2.0.tgz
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
