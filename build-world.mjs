import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await build({
  entryPoints:['studio/scene.js'], bundle:true, format:'esm', target:'es2020',
  minify:true, outfile:'studio/world.js', legalComments:'inline'
});
await copyFile('node_modules/three/LICENSE', 'studio/three-license.txt');
await build({
  entryPoints:['studio/showroom.js'], bundle:true, format:'esm', target:'es2020',
  minify:true, outfile:'studio/viewer.js', legalComments:'inline'
});
