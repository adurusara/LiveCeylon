import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd();
const files=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(['.git','node_modules','storage','dist','.netlify'].includes(e.name))continue;const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else files.push(p)}}
walk(root);
let refs=0;
for(const f of files){if(/\.(?:m?js)$/.test(f))execFileSync(process.execPath,['--check',f]);if(f.endsWith('.json'))JSON.parse(fs.readFileSync(f,'utf8'));if(!f.endsWith('.html'))continue;
 for(const m of fs.readFileSync(f,'utf8').matchAll(/\b(?:href|src|poster)=["']([^"']+)["']/gi)){
  const v=m[1];if(/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(v))continue;
  const local=v.split(/[?#]/)[0];if(!local)continue;const p=local.startsWith('/')?path.join(root,local.slice(1)):path.resolve(path.dirname(f),local);
  assert.ok(fs.existsSync(p),`Missing reference ${v} in ${path.relative(root,f)}`);refs++;
 }
}
for(const name of ['liveceylon-logo.webp','liveceylon-logo-dark-surface.webp']){
 const bytes=fs.readFileSync(path.join(root,'assets/images',name));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.equal(bytes.toString('ascii',12,16),'VP8L');
 assert.ok(bytes[24]&0x10,`${name} must contain alpha transparency`);
}
// Both historical built-in logo paths must resolve to the same clean alpha artwork.
assert.deepEqual(fs.readFileSync(path.join(root,'assets/images/liveceylon-logo.webp')),
 fs.readFileSync(path.join(root,'assets/images/liveceylon-logo-dark-surface.webp')),
 'The old coloured extraction must not be served by the legacy logo URL');
const groups=['events','news','orgs','sponsors','talent','aspire','competitions'];
const launch=JSON.parse(fs.readFileSync('data/initial-published.json','utf8')).content;
const source=fs.readFileSync('assets/js/data.js','utf8');
const fallback=JSON.parse(source.slice('window.SHRI='.length,source.indexOf(';\n\n/* Generated artwork')));
for(const group of groups){assert.deepEqual(launch[group],[],group);assert.deepEqual(fallback[group],[],group)}
assert.deepEqual(JSON.parse(fs.readFileSync('data/events.json','utf8')),[]);
assert.deepEqual(JSON.parse(fs.readFileSync('data/content.json','utf8')).news,[]);
assert.deepEqual(JSON.parse(fs.readFileSync('data/content.json','utf8')).organizations,[]);
console.log(`Syntax, JSON and ${refs} local HTML references passed.`);
