# README.art
**Markdown is for documentation. ART is for expression.**

Open draft specification and TypeScript reference compiler for developer
identity. Write a portable README.art, compile to GitHub-compatible Markdown
and SVG, and retain ownership of your source.

- [ART v0.1 specification](SPEC.md)
- [JSON Schema](schema.json)
- [Example profile](examples/README.art)
- [Readme studio](https://readme.commit.press/)

## Build and use

Node 22+ recommended. No credentials are needed.

```sh
npm ci
npm test
```

```js
import { compile } from './dist/index.js';
import { readFile, writeFile } from 'node:fs/promises';
const source = await readFile('examples/README.art', 'utf8');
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
distribution is separate from the commercial site. No npm registry
publication is part of v0.1.

MIT licensed. Contributions and spec feedback welcome.
