import {build} from 'esbuild';
const shared={entryPoints:['src/index.ts'],bundle:true,target:'es2022',legalComments:'eof'};
await Promise.all([
 build({...shared,platform:'neutral',mainFields:['module','main'],format:'esm',outfile:'dist/index.js'}),
 build({...shared,platform:'node',format:'cjs',outfile:'dist/index.cjs'}),
 build({...shared,platform:'browser',format:'iife',globalName:'ReadmeART',minify:true,outfile:'dist/browser.js'})
]);
import {writeFile} from 'node:fs/promises';
const {schema} = await import('./dist/index.js');
await writeFile('schema.json',JSON.stringify(schema,null,2)+'\n');
