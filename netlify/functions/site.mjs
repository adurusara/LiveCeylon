import {getStore} from '@netlify/blobs';
import {handleCloud} from '../../lib/cloud-core.mjs';
import {importRemoteImage} from '../../lib/image-import.mjs';
import {createSupabaseStorage} from '../../lib/supabase-storage.mjs';
import eventPage from '../../lib/event-page.mjs';
import scope from '../../lib/deploy-scope.mjs';
export const config={path:['/api/*','/assets/js/data.js','/layout.json','/media/*','/health','/pages/event-detail.html']};
export default async (request,context)=>{
 try{
  const options={password:process.env.ADMIN_PASSWORD,ip:context.ip||'unknown',importImage:importRemoteImage};
  // Opt-in only; adding credentials alone does not migrate or switch the site.
  // Previews always retain their isolated Netlify Blobs namespace.
  if(scope==='production'&&process.env.LIVECEYLON_STORAGE_BACKEND==='supabase'){
   const adapter=createSupabaseStorage({
    url:process.env.SUPABASE_URL,secret:process.env.SUPABASE_SECRET_KEY,scope,eventPage
   });
   return await handleCloud(request,adapter,options);
  }
  const store=getStore({name:'liveceylon-'+scope,consistency:'strong'});
  return await handleCloud(request,{
   async load(){const entry=await store.getWithMetadata('site-state',{type:'json'});return entry?{value:entry.data,etag:entry.etag}:null},
   async save(value,etag){const result=await store.setJSON('site-state',value,etag?{onlyIfMatch:etag}:{onlyIfNew:true});return result.modified===true},
   async putMedia(name,bytes){await store.set('media/'+name,new Uint8Array(bytes).buffer)},
   async getMedia(name){return store.get('media/'+name,{type:'arrayBuffer'})},
   async eventPage(){return eventPage}
  },options);
 }catch(error){console.error('LiveCeylon storage request failed:',error?.name);return Response.json({error:'Site storage is temporarily unavailable.'},{status:503,headers:{'Cache-Control':'no-store'}})}
};
