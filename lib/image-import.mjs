import {lookup} from 'node:dns/promises';
import {request as httpsRequest} from 'node:https';
import {isIP} from 'node:net';
import sharp from 'sharp';
const MAX_BYTES=50*1024*1024, MAX_OUTPUT=2500000;
const fail=message=>Object.assign(new Error(message),{status:422});
export function publicIPv4(ip){
 if(isIP(ip)!==4)return false;
 const [a,b,c]=ip.split('.').map(Number);
 return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||(b===0&&(c===0||c===2))||(b===88&&c===99)))||(a===198&&(b===18||b===19||(b===51&&c===100)))||(a===203&&b===0&&c===113));
}
export function checkedURL(value){
 if(typeof value!=='string'||value.length>2048)throw fail('Enter a valid public HTTPS image link.');
 let u;try{u=new URL(value)}catch{throw fail('Enter a valid public HTTPS image link.')}
 if(u.protocol!=='https:'||u.port||u.username||u.password||isIP(u.hostname.replace(/^\[|\]$/g,''))||!u.hostname.includes('.')||/\.(local|localhost|internal|test|invalid|example|onion|home|lan)$/i.test(u.hostname))throw fail('Only public HTTPS image links are supported.');
 u.hash='';return u;
}
export function normalizeImageURL(value){
 const u=checkedURL(value);
 if(u.hostname==='drive.google.com'){
  const id=/^\/file\/d\/([A-Za-z0-9_-]+)(?:\/|$)/.exec(u.pathname)?.[1]||(['/open','/uc'].includes(u.pathname)?u.searchParams.get('id'):null);
  if(!id||!/^[A-Za-z0-9_-]{10,150}$/.test(id))throw fail('Use a Google Drive file sharing link, not a folder link.');
  const target=new URL('https://drive.google.com/uc');target.searchParams.set('export','download');target.searchParams.set('id',id);
  const resourcekey=u.searchParams.get('resourcekey');if(resourcekey&&/^[A-Za-z0-9_-]{1,150}$/.test(resourcekey))target.searchParams.set('resourcekey',resourcekey);
  return target;
 }return u;
}
function transfer(u,ip,signal){
 return new Promise((resolve,reject)=>{
  const req=httpsRequest(u,{method:'GET',agent:false,family:4,autoSelectFamily:false,signal,
   lookup:(_host,opts,cb)=>opts.all?cb(null,[{address:ip,family:4}]):cb(null,ip,4),
   headers:{Accept:'image/jpeg,image/png,image/webp,image/gif,image/avif,application/octet-stream','User-Agent':'LiveCeylonImageImporter/1.0','Accept-Encoding':'identity'}},resolve);
  req.on('error',reject);req.end();
 });
}
export async function downloadImage(value,{resolve=lookup,transport=transfer}={}){
 let u=normalizeImageURL(value);const signal=AbortSignal.timeout(12000);
 for(let hop=0;hop<=4;hop++){
  signal.throwIfAborted();
  const addresses=await resolve(u.hostname,{all:true});
  if(!addresses.length||addresses.some(a=>a.family===4&&!publicIPv4(a.address)))throw fail('This image host is not publicly accessible.');
  const ip=addresses.find(a=>a.family===4&&publicIPv4(a.address))?.address;
  if(!ip)throw fail('This image host does not have a supported public IPv4 address.');
  const response=await transport(u,ip,signal);
  try{
   if([301,302,303,307,308].includes(response.statusCode)){
    if(!response.headers.location||hop===4)throw fail('Too many image redirects.');
    u=checkedURL(new URL(response.headers.location,u).href);continue;
   }
   if(response.statusCode!==200)throw fail('Image link is unavailable. Check public sharing permissions.');
   const type=String(response.headers['content-type']||'').split(';')[0].toLowerCase();
   if(type&&!['image/jpeg','image/jpg','image/png','image/webp','image/gif','image/avif','application/octet-stream','binary/octet-stream'].includes(type))throw fail('The link did not return a supported image. Use a direct image URL or publicly shared Drive file.');
   if(response.headers['content-encoding']&&response.headers['content-encoding']!=='identity')throw fail('Unsupported image transfer encoding.');
   if(Number(response.headers['content-length'])>MAX_BYTES)throw fail('Original image exceeds 50 MB.');
   const chunks=[];let length=0;for await(const chunk of response){length+=chunk.length;if(length>MAX_BYTES)throw fail('Original image exceeds 50 MB.');chunks.push(chunk);}
   return {bytes:Buffer.concat(chunks),sourceURL:checkedURL(value).href};
  }finally{response.destroy();}
 }throw fail('Too many image redirects.');
}
export function rasterType(b){
 if(b.length<12)return null;
 if(b[0]===255&&b[1]===216&&b[2]===255)return 'jpeg';
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp';
 if(['GIF87a','GIF89a'].includes(b.toString('ascii',0,6)))return 'gif';
 if(b.toString('ascii',4,8)==='ftyp'&&['avif','avis'].includes(b.toString('ascii',8,12)))return 'avif';
 return null;
}
export async function importRemoteImage(value,dependencies){
 let result;try{result=await downloadImage(value,dependencies)}catch(e){if(e.status)throw e;throw fail('Unable to download the public image. Check the URL and try again.')}
 const kind=rasterType(result.bytes);if(!kind)throw fail('Unsupported or invalid image file. SVG and HTML are not accepted.');
 try{
  const input=()=>sharp(result.bytes,{limitInputPixels:25000000,failOn:'error',pages:1});
  const meta=await input().metadata();
  if(!meta.width||!meta.height||meta.width*meta.height>25000000||!['jpeg','png','webp','gif','heif'].includes(meta.format))throw fail('Unsupported image dimensions or format.');
  for(const size of [2400,1800,1200]){
   const out=await input().rotate().resize({width:size,height:size,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality:85}).toBuffer({resolveWithObject:true});
   if(out.data.length<=MAX_OUTPUT)return {bytes:out.data,sourceURL:result.sourceURL,sourceFormat:kind,originalBytes:result.bytes.length,width:out.info.width,height:out.info.height};
  }throw fail('Image could not be optimized to the delivery limit.');
 }catch(e){if(e.status)throw e;throw fail('The image cannot be decoded safely. Try another image.')}
}
