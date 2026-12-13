import {getStore} from '@netlify/blobs';
import {handleCloud} from '../../lib/cloud-core.mjs';
import eventPage from '../../lib/event-page.mjs';
import scope from '../../lib/deploy-scope.mjs';
export const config={path:['/api/*','/assets/js/data.js','/layout.json','/media/*','/health','/pages/event-detail.html']};
export default async (request,context)=>{
 try{
  const store=getStore({name:'liveceylon-'+scope,consistency:'strong'});
  return await handleCloud(request,{
   async load(){const entry=await store.getWithMetadata('site-state',{type:'json'});return entry?{value:entry.data,etag:entry.etag}:null},
   async save(value,etag){const result=await store.setJSON('site-state',value,etag?{onlyIfMatch:etag}:{onlyIfNew:true});return result.modified===true},
   async putMedia(name,bytes){await store.set('media/'+name,new Uint8Array(bytes).buffer)},
   async getMedia(name){return store.get('media/'+name,{type:'arrayBuffer'})},
   async eventPage(){return eventPage}
  },{password:process.env.ADMIN_PASSWORD,ip:context.ip||'unknown'});
 }catch(error){console.error('LiveCeylon storage request failed:',error?.name);return Response.json({error:'Site storage is temporarily unavailable.'},{status:503,headers:{'Cache-Control':'no-store'}})}
};
