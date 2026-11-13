import {twitch,youtube,kick} from './adapters.js';
import {demoStreams,demoClips} from './demo.js';
import {scopeBrazil} from './region.js';
const base=Deno.env.get('SUPABASE_URL');
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const env=Object.fromEntries(['TWITCH_CLIENT_ID','TWITCH_CLIENT_SECRET','YOUTUBE_API_KEY','KICK_CLIENT_ID','KICK_CLIENT_SECRET'].map(k=>[k,Deno.env.get(k)||'']));
const requirements={Twitch:['TWITCH_CLIENT_ID','TWITCH_CLIENT_SECRET'],YouTube:['YOUTUBE_API_KEY'],Kick:['KICK_CLIENT_ID','KICK_CLIENT_SECRET']};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
async function db(route,method='GET',body){
 const r=await fetch(base+'/rest/v1/'+route,{method,headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok)throw Error('Backend storage unavailable');return r.status===204?null:r.json();
}
async function collect(){
 const [stored]=await db('radar_runtime?id=eq.public&select=payload,updated_at');
 if(stored?.payload?.regionPolicyVersion===1 && Date.now()-Date.parse(stored.updated_at)<30*60*1000)return {...stored.payload,cached:true};
 const claimed=await db('rpc/radar_acquire_collection','POST',{});
 if(!claimed){if(stored?.payload)return {...stored.payload,cached:true};return {demo:false,streams:[],clips:[],sources:[],collectedAt:null,notice:'Coleta inicial em andamento ou aguardando janela de cota. Tente mais tarde.'};}
 const sources=await Promise.all([['Twitch',twitch],['YouTube',youtube],['Kick',kick]].map(async([name,fn])=>{try{return {name,...await fn(env)};}catch{return {name,status:'error',streams:[],detail:'A fonte não respondeu à coleta. Credenciais e cota devem ser verificadas pelo administrador.'};}}));
 const now=new Date().toISOString();
 const old=new Map((stored?.payload?.streams||[]).map(s=>[s.id,s]));
 const streams=sources.flatMap(s=>s.streams).map(s=>{const previous=old.get(s.id);const baseline=previous?.baseline??s.viewers;return {...s,baseline,firstObservedAt:previous?.firstObservedAt||now,observedAt:now,history:[...(previous?.history||[]),...(s.viewers===null?[]:[s.viewers])].slice(-24)};});
 const payload={demo:false,streams,clips:[],regionPolicyVersion:1,sources:sources.map(({streams,...source})=>({...source,detail:source.status==='missing'?'Aguardando credenciais configuradas pelo administrador no backend.':source.detail.replace('Busca manual com cache de 60 s para preservar cota.','Cache compartilhado de 30 minutos para preservar cota.')})),collectedAt:now,collectionIntervalMinutes:30};
 await db('radar_runtime?id=eq.public','PATCH',{payload,updated_at:now});return payload;
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='GET')return reply({error:'Esta instalação hospedada oferece apenas consultas públicas. Configuração é exclusiva do administrador.'},405);
 const url=new URL(req.url);const path=url.pathname;
 try{
 if(path.endsWith('/api/config'))return reply({...Object.fromEntries(Object.entries(requirements).map(([n,keys])=>[n,keys.every(k=>!!env[k])])),hosted:true,missing:{},issue:null});
 if(path.endsWith('/api/radar')){
 if(url.searchParams.get('mode')==='demo')return reply({demo:true,streams:demoStreams,clips:demoClips,collectedAt:'2026-11-12T15:00:00Z',sources:['Twitch','YouTube','Kick'].map(name=>({name,status:'demo',detail:'Cenário fictício, sem coleta real.'}))});
 return reply(scopeBrazil(await collect()));}
 return reply({error:'Endpoint não encontrado'},404);
 }catch{return reply({error:'O backend está temporariamente indisponível. Nenhum dado demonstrativo foi usado como substituto.'},503);}
});

