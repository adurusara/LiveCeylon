import fs from 'node:fs';
import path from 'node:path';
const source=fs.readFileSync('assets/js/data.js','utf8');
const initial=JSON.parse(fs.readFileSync('data/initial-published.json','utf8'));
fs.writeFileSync('lib/seed.mjs','export const source='+JSON.stringify(source)+';\nexport const initial='+JSON.stringify(initial)+';\n');
fs.writeFileSync('lib/event-page.mjs','export default '+JSON.stringify(fs.readFileSync('pages/event-detail.html','utf8'))+';\n');
const scope=process.env.CONTEXT==='production'?'production':'preview-'+String(process.env.DEPLOY_ID||'local').replace(/[^a-zA-Z0-9_-]/g,'');
fs.writeFileSync('lib/deploy-scope.mjs','export default '+JSON.stringify(scope)+';\n');
const dist='dist';fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist);
for(const name of ['index.html','event.html','memory.html','assets','pages','admin'])fs.cpSync(name,path.join(dist,name),{recursive:true});
// Dynamic data must always be served by the function, not a stale static copy.
fs.rmSync(path.join(dist,'assets/js/data.js'));
console.log('Built public-only Netlify directory.');
