import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import sharp from 'sharp';
import {publicIPv4,checkedURL,normalizeImageURL,downloadImage,importRemoteImage} from '../lib/image-import.mjs';
const response=(statusCode,headers,body=Buffer.alloc(0))=>Object.assign(Readable.from([body]),{statusCode,headers});
test('normalizes Drive links and rejects nonpublic protocols and literal addresses',()=>{
 assert.equal(normalizeImageURL('https://drive.google.com/file/d/abcdefghijk/view?usp=sharing').href,'https://drive.google.com/uc?export=download&id=abcdefghijk');
 for(const url of ['http://example.com/a.jpg','https://127.0.0.1/a','https://[::1]/','https://u:p@some.com/a','https://foo.internal/a','https://some.com:8443/a'])assert.throws(()=>checkedURL(url));
 for(const ip of ['127.0.0.1','10.1.2.3','169.254.169.254','192.168.1.2','100.64.0.1','198.18.1.1','203.0.113.2','224.1.1.1','::1'])assert.equal(publicIPv4(ip),false);
 assert.equal(publicIPv4('8.8.8.8'),true);
});
test('pins validated IP and checks redirect destination',async()=>{
 let calls=0;await assert.rejects(downloadImage('https://images.example.com/a',{resolve:async host=>[{family:4,address:host==='images.example.com'?'8.8.8.8':'10.0.0.1'}],transport:async(u,ip)=>{calls++;assert.equal(ip,'8.8.8.8');return response(302,{location:'https://other.example.com/a'})}}),/not publicly/);assert.equal(calls,1);
});
test('detects actual PNG and converts to JPEG',async()=>{
 const png=await sharp({create:{width:40,height:30,channels:3,background:'#123456'}}).png().toBuffer();
 const img=await importRemoteImage('https://images.example.com/no-extension',{resolve:async()=>[{family:4,address:'8.8.8.8'}],transport:async()=>response(200,{'content-type':'application/octet-stream'},png)});
 assert.equal(img.sourceFormat,'png');assert.equal(img.width,40);assert.equal(img.height,30);assert.equal(img.bytes[0],255);assert.equal(img.bytes[1],216);assert.equal(img.sourceURL,'https://images.example.com/no-extension');
});
test('rejects HTML and oversized declared payloads',async()=>{
 const opts={resolve:async()=>[{family:4,address:'8.8.8.8'}]};
 await assert.rejects(importRemoteImage('https://images.example.com/a',{...opts,transport:async()=>response(200,{'content-type':'text/html'},Buffer.from('<html>no</html>'))}),/supported image/);
 await assert.rejects(downloadImage('https://images.example.com/a',{...opts,transport:async()=>response(200,{'content-length':String(51*1024*1024)})}),/50 MB/);
});
