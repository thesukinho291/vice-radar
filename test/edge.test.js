import test from 'node:test';
import assert from 'node:assert/strict';
let handler;
globalThis.Deno={env:{get:k=>({SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'server-secret',YOUTUBE_API_KEY:'youtube-secret'})[k]},serve:fn=>handler=fn};
await import('../supabase/functions/radar/index.ts');
test('configuração hospedada não revela valores',async()=>{const r=await handler(new Request('https://example.invalid/radar/api/config'));const body=await r.text();assert.ok(body.includes('"YouTube":true'));assert.ok(!body.includes('youtube-secret'));assert.ok(!body.includes('server-secret'));});
test('endpoint público não aceita operações administrativas',async()=>{const r=await handler(new Request('https://example.invalid/radar/api/connections/test',{method:'POST'}));assert.equal(r.status,405);});
test('demo hospedada é explicitamente fictícia e não consulta fontes',async()=>{const data=await (await handler(new Request('https://example.invalid/radar/api/radar?mode=demo'))).json();assert.equal(data.demo,true);assert.equal(data.streams.length,6);assert.ok(data.streams.every(s=>s.demo));});
test('cache válido evita coleta externa',async()=>{const original=globalThis.fetch;let calls=0;globalThis.fetch=async url=>{calls++;assert.match(url,/rest\/v1\/radar_runtime/);return Response.json([{payload:{regionPolicyVersion:1,demo:false,streams:[],sources:[],collectedAt:new Date().toISOString()},updated_at:new Date().toISOString()}]);};try{const data=await (await handler(new Request('https://example.invalid/radar/api/radar?mode=live'))).json();assert.equal(data.cached,true);assert.equal(calls,1);}finally{globalThis.fetch=original;}});
test('falha do armazenamento não retorna dados simulados nem segredos',async()=>{const original=globalThis.fetch;globalThis.fetch=async()=>new Response('secret-database-error',{status:500});try{const r=await handler(new Request('https://example.invalid/radar/api/radar?mode=live'));assert.equal(r.status,503);const body=await r.text();assert.ok(!body.includes('secret-database-error'));assert.ok(!body.includes('demoStreams'));}finally{globalThis.fetch=original;}});


