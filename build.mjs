import {build} from 'esbuild';
const shared={entryPoints:['src/index.ts'],bundle:true,target:'es2022',legalComments:'eof'};
await Promise.all([
 build({...shared,platform:'neutral',mainFields:['module','main'],format:'esm',outfile:'dist/index.js'}),
 build({...shared,platform:'node',format:'cjs',outfile:'dist/index.cjs'}),
 build({...shared,platform:'browser',format:'iife',globalName:'ReadmeART',minify:true,outfile:'dist/browser.js'})
]);
import {writeFile,readFile,chmod} from 'node:fs/promises';
const {schema} = await import('./dist/index.js');
await writeFile('schema.json',JSON.stringify(schema,null,2)+'\n');
const pkg = JSON.parse(await readFile('package.json','utf8'));
await build({entryPoints:['src/cli.ts'],bundle:true,platform:'node',format:'cjs',target:'node22',outfile:'dist/cli.cjs',banner:{js:'#!/usr/bin/env node'},define:{ART_CLI_VERSION:JSON.stringify(pkg.version)},legalComments:'eof'});
await chmod('dist/cli.cjs',0o755);
// Committed action bundle: independent of npm publication and runtime installs.
await build({entryPoints:['src/action.ts'],bundle:true,platform:'node',format:'cjs',target:'node24',minify:true,outfile:'action/index.cjs',legalComments:'eof'});
