import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url));
await build({entryPoints:[join(root,'src/extension.cjs'),join(root,'src/core.cjs'),join(root,'src/export.cjs')],bundle:true,platform:'node',format:'cjs',target:'node20',external:['vscode'],outdir:join(root,'dist'),outExtension:{'.js':'.cjs'},minify:true,legalComments:'eof'});
