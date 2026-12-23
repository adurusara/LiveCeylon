// Run manually on a trusted workstation; never inside a public website function.
import {getStore} from '@netlify/blobs';
import {createSupabaseStorage} from '../lib/supabase-storage.mjs';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const SITE='55005665-2e00-485b-87ac-09f667686c6f';
const PROJECT='https://zaczhcicrodjtykdxqne.supabase.co';
const sha=b=>createHash('sha256').update(b).digest('hex');
const jpegName=n=>/^[a-f0-9-]+\.jpg$/.test(n);
const command=process.argv[2],directory=process.argv[3];
async function main(){
 if(!['backup','copy'].includes(command)||!directory)throw Error('Usage: node scripts/migrate-supabase.mjs backup|copy <private backup directory outside the repository>');
 const dir=path.resolve(directory),repo=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
 if(dir===repo||dir.startsWith(repo+path.sep)||dir===process.cwd()||dir.startsWith(process.cwd()+path.sep))throw Error('Backup directory must be outside the repository and working directory');
 if(!process.env.NETLIFY_AUTH_TOKEN)throw Error('NETLIFY_AUTH_TOKEN is missing');
 const source=getStore({name:'liveceylon-production',siteID:SITE,token:process.env.NETLIFY_AUTH_TOKEN,consistency:'strong'});
 async function listing(){
  const result=await source.list({prefix:'media/'});
  const keys=result.blobs.map(x=>x.key).sort();
  if(keys.some(key=>!key.startsWith('media/')||!jpegName(key.slice(6))))throw Error('Unexpected source media key; manual review required');
  return keys;
 }
 async function state(){
  const row=await source.getWithMetadata('site-state',{type:'json'});
  if(!row?.data?.state?.content||!row.data.memory||!row.etag)throw Error('No compatible source state found. Verify whether this production site has ever been edited before initializing.');
  return row;
 }
 const sourceState=await state(),keys=await listing();
 if(command==='backup'){
  await mkdir(dir,{mode:0o700});
  await mkdir(path.join(dir,'media'),{mode:0o700});
  const payload=Buffer.from(JSON.stringify(sourceState.data));
  await writeFile(path.join(dir,'state.json'),payload,{mode:0o600,flag:'wx'});
  const manifest={site:SITE,scope:'production',etag:sourceState.etag,stateHash:sha(payload),media:[]};
  for(const key of keys){
   const raw=await source.get(key,{type:'arrayBuffer'});
   if(!raw)throw Error('A source image disappeared during backup');
   const bytes=Buffer.from(raw),name=key.slice(6);
   await writeFile(path.join(dir,'media',name),bytes,{mode:0o600,flag:'wx'});
   manifest.media.push({name,bytes:bytes.length,sha256:sha(bytes)});
  }
  assert.equal((await state()).etag,manifest.etag,'Source state changed during backup');
  assert.deepEqual(await listing(),keys,'Source media list changed during backup');
  await writeFile(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2),{mode:0o600,flag:'wx'});
  console.log('Backup created and checked: '+manifest.media.length+' images. Keep the directory private. No destination writes.');return;
 }
 if(process.env.LIVECEYLON_MIGRATION_CONFIRM!=='COPY_WHILE_SOURCE_WRITES_FROZEN')throw Error('Confirm a maintenance window and freeze ALL old source writes before copying.');
 if(process.env.SUPABASE_URL!==PROJECT||!process.env.SUPABASE_SECRET_KEY?.startsWith('sb_secret_'))throw Error('Destination must be the confirmed LiveCeylon Supabase project with a valid server secret.');
 const manifest=JSON.parse(await readFile(path.join(dir,'manifest.json'),'utf8')),raw=await readFile(path.join(dir,'state.json'));
 assert.equal(manifest.site,SITE);assert.equal(manifest.scope,'production');assert.equal(manifest.stateHash,sha(raw));assert.equal(manifest.etag,sourceState.etag);
 assert.deepEqual(manifest.media.map(m=>'media/'+m.name).sort(),keys);
 const payload=JSON.parse(raw);
 assert.deepEqual(payload,sourceState.data);
 const target=createSupabaseStorage({url:PROJECT,secret:process.env.SUPABASE_SECRET_KEY,scope:'production'});
 const headers={apikey:process.env.SUPABASE_SECRET_KEY,'Content-Type':'application/json'};
 const request=(suffix,opts={})=>fetch(PROJECT+suffix,{...opts,redirect:'error',headers:{...headers,...opts.headers},signal:AbortSignal.timeout(20000)});
 const exists=await request('/rest/v1/liveceylon_state?scope=eq.production&select=scope');
 if(!exists.ok)throw Error('Unable to check destination state');
 assert.deepEqual(await exists.json(),[],'Destination state already exists; refusing to overwrite');
 // Add metadata for older JPEGs without changing any existing image URL or ID.
 const assets=new Map((payload.mediaAssets||[]).map(m=>[m.id,m]));
 for(const m of manifest.media){
  if(!jpegName(m.name))throw Error('Unexpected backup filename');
  const file=path.join(dir,'media',m.name);
  const info=await stat(file);if(!info.isFile()||info.size!==m.bytes)throw Error('Backup media size mismatch');
  const bytes=await readFile(file);assert.equal(sha(bytes),m.sha256);
  const current=await source.get('media/'+m.name,{type:'arrayBuffer'});
  if(!current||sha(Buffer.from(current))!==m.sha256)throw Error('Source media changed; create a fresh backup');
  // Never overwrite. A retry may find identical bytes from an earlier incomplete copy.
  try{await target.putMedia(m.name,bytes)}catch(e){
   const present=await target.getMedia(m.name);if(!present||sha(Buffer.from(present))!==m.sha256)throw e;
  }
  const copied=await target.getMedia(m.name);assert.ok(copied);assert.equal(sha(Buffer.from(copied)),m.sha256);
  if(!assets.has(m.name))assets.set(m.name,{id:m.name,url:'/media/'+m.name,sourceFormat:'jpeg',bytes:m.bytes,sha256:m.sha256});
 }
 // Ensure each stored media reference has a copied file.
 const expected=new Set(manifest.media.map(m=>m.name));
 function checkRefs(value){
  if(typeof value==='string'&&/^\/media\//.test(value)&&!expected.has(value.slice(7)))throw Error('Referenced media missing from source backup');
  if(value&&typeof value==='object')for(const v of Object.values(value))checkRefs(v);
 }
 checkRefs(payload.state);checkRefs(payload.memory);
 payload.mediaAssets=[...assets.values()];payload.sessions=[]; // require fresh administrator login after cutover
 assert.equal((await state()).etag,manifest.etag,'Source changed before destination insert');
 assert.deepEqual(await listing(),keys,'Source media changed before destination insert');
 const inserted=await request('/rest/v1/liveceylon_state',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({scope:'production',payload,version:1})});
 if(!inserted.ok)throw Error('Destination insert failed ('+inserted.status+'). No source data was changed.');
 const actual=await target.load();assert.deepEqual(actual.value,payload);assert.equal(actual.etag,'1');
 console.log('Copy verified: '+manifest.media.length+' media files and complete state. Source unchanged. Keep writes frozen until reviewed cutover; do not enable the backend automatically.');
}
main().catch(e=>{console.error('Migration stopped:',e.name);process.exitCode=1});
