import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseStorage} from '../lib/supabase-storage.mjs';

const config={url:'https://testproject.supabase.co',secret:'sb_secret_test_only',scope:'production',eventPage:'<html></html>'};
test('loads state, writes with atomic revision filter, and detects conflicts',async()=>{
 let row={payload:{state:{revision:1}},version:1};
 const adapter=createSupabaseStorage({...config,fetcher:async(url,opts)=>{
  assert.equal(opts.headers.apikey,config.secret);
  assert.equal(opts.headers.Authorization,undefined);
  assert.equal(opts.redirect,'error');
  const parsed=new URL(url);
  assert.equal(parsed.searchParams.get('scope'),'eq.production');
  if(opts.method==='PATCH'){
   if(parsed.searchParams.get('version')!=='eq.'+row.version) return Response.json([]);
   row={...JSON.parse(opts.body)};
   return Response.json([{version:row.version}]);
  }
  return Response.json([row]);
 }});
 const initial=await adapter.load();
 assert.equal(initial.etag,'1');
 assert.equal(await adapter.save({state:{revision:2}},initial.etag),true);
 assert.equal(await adapter.save(initial.value,initial.etag),false);
 assert.equal((await adapter.load()).value.state.revision,2);
});
test('missing state and upstream failure do not silently seed',async()=>{
 for(const response of [Response.json([]),new Response('',{status:503})]){
  const adapter=createSupabaseStorage({...config,fetcher:async()=>response});
  await assert.rejects(adapter.load());
 }
});
test('private media operations are scoped and validated',async()=>{
 const name='abcdef01.jpg', bytes=Uint8Array.from([1,2,3]);
 const adapter=createSupabaseStorage({...config,fetcher:async(url,opts)=>{
  if(opts.method==='POST'){
   assert.match(url,/\/object\/liveceylon-media\/production\/abcdef01\.jpg$/);
   assert.equal(opts.headers['x-upsert'],'false');
   assert.deepEqual(opts.body,bytes);
   return Response.json({});
  }
  assert.match(url,/\/object\/authenticated\/liveceylon-media\/production\/abcdef01\.jpg$/);
  return new Response(bytes);
 }});
 await adapter.putMedia(name,bytes);
 assert.deepEqual(new Uint8Array(await adapter.getMedia(name)),bytes);
 await assert.rejects(adapter.getMedia('../private.jpg'));
});
test('rejects non-Supabase URLs and non-secret keys',()=>{
 assert.throws(()=>createSupabaseStorage({...config,url:'https://evil.example'}));
 assert.throws(()=>createSupabaseStorage({...config,secret:'sb_publishable_test'}));
});
