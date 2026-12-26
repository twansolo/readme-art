# README.art
**Markdown is for documentation. ART is for expression.**

Open draft specification, TypeScript reference compiler, and CLI for developer
identity. Write a portable README.art, compile to GitHub-compatible Markdown
and SVG, and retain ownership of your source.

- [Developer docs](https://readme.commit.press/docs)
- [ART v0.1 specification](SPEC.md)
- [JSON Schema](schema.json)
- [Example profile](examples/README.art)
- [Readme studio](https://readme.commit.press/)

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

## Build from source (also works before registry publication)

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
