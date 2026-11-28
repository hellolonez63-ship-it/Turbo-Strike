import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import assert from 'node:assert/strict';
const root='folder_fixture_12345', model='model_fixture_12345';
let calls=[];
const bytes=new Uint8Array([0x67,0x6c,0x54,0x46,0,255,10]);
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'game',modules:true,scriptPath:'.cache/cloudflare/index.js',compatibilityDate:'2026-11-28',outboundService:async req=>{
 calls.push(req.url);const url=new URL(req.url);assert.ok(['drive.google.com','drive.usercontent.google.com'].includes(url.hostname));
 if(url.pathname.includes('folder'))return new Response(`<div class="flip-entry" id="entry-${model}"><a href="https://drive.google.com/file/d/${model}"><div class="flip-entry-title">Fixture.glb</div></a></div>`);
 return new Response(bytes,{headers:{'Content-Type':'model/gltf-binary','Content-Length':String(bytes.length)}});
}}]}));
try{
 const folder=await mf.dispatchFetch(`https://game.example/api/public-drive/folder?id=${root}`);assert.equal(folder.status,200);assert.equal((await folder.json()).files[0].id,model);
 const file=await mf.dispatchFetch(`https://game.example/api/public-drive/file?id=${model}`);assert.equal(file.status,200);assert.deepEqual(new Uint8Array(await file.arrayBuffer()),bytes);
 const unknown=await mf.dispatchFetch('https://game.example/api/unknown');assert.equal(unknown.status,404);assert.equal((await unknown.json()).code,'API_NOT_FOUND');
 assert.equal(calls.length,2);console.log('PASS: compiled Pages worker routes, folder parsing, binary streaming, unknown API; actual workerd, mocked Google, no Node compatibility flags.');
}finally{await mf.dispose();}
