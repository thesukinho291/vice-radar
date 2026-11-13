import http from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {demoStreams,demoClips} from './lib/demo.js';
import {twitch,youtube,kick} from './lib/adapters.js';
import {readConfig} from './lib/config.js';
import {createConnectionTester} from './lib/connections.js';
import {scopeBrazil} from './lib/region.js';
const testConnection=createConnectionTester();
const root=path.dirname(fileURLToPath(import.meta.url));
const dataFile=path.join(root,'data','observations.json');
let observations={};try{observations=JSON.parse(await readFile(dataFile,'utf8'));}catch{}
let cache=null,last=0,inflight,configSignature='';
async function collect(){
 const {env}=await readConfig(path.join(root,'.env'));
 const signature=JSON.stringify(['TWITCH_CLIENT_ID','TWITCH_CLIENT_SECRET','YOUTUBE_API_KEY','KICK_CLIENT_ID','KICK_CLIENT_SECRET'].map(k=>env[k]||''));
 if(signature!==configSignature){cache=null;configSignature=signature;}
 if(cache&&Date.now()-last<60000)return cache;
 if(inflight)return inflight;
 inflight=(async()=>{const sources=await Promise.all([['Twitch',twitch],['YouTube',youtube],['Kick',kick]].map(async([name,adapter])=>{try{return {name,...await adapter(env)};}catch(e){return {name,status:'error',streams:[],detail:/^A fonte respondeu HTTP/.test(e.message)?e.message:'Falha ao consultar a fonte. Confira conexão, credenciais e o contrato da API.'};}}));
 const now=new Date().toISOString();const streams=sources.flatMap(s=>s.streams).map(s=>{let o=observations[s.id];if(!o)o=observations[s.id]={baseline:s.viewers,firstObservedAt:now,history:[]};if(o.baseline===null&&s.viewers!==null){o.baseline=s.viewers;o.firstObservedAt=now;}if(s.viewers!==null)o.history=[...o.history,s.viewers].slice(-24);return {...s,...o,observedAt:now};});
 await mkdir(path.dirname(dataFile),{recursive:true});await writeFile(dataFile,JSON.stringify(observations));
 cache={demo:false,streams,clips:[],sources:sources.map(({streams,...s})=>s),collectedAt:now};last=Date.now();return cache;})();
 try{return await inflight;}finally{inflight=null;}
}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/connections/test'){
 if(req.method!=='POST')return send(res,405,{error:'Use POST para testar a conexão.'});
 const origin=req.headers.origin;
 if(!origin||origin!==`http://127.0.0.1:${port}`)return send(res,403,{error:'Teste permitido apenas pelo painel local.'});
 const name=url.searchParams.get('source');
 if(!['Twitch','YouTube','Kick'].includes(name))return send(res,400,{error:'Plataforma inválida.'});
 const {env}=await readConfig(path.join(root,'.env'));
 return send(res,200,await testConnection(name,env));
 }
 if(req.method!=='GET')return send(res,405,{error:'Método não permitido'});
 if(url.pathname==='/api/radar'){
 if(url.searchParams.get('mode')!=='live')return send(res,200,{demo:true,streams:demoStreams,clips:demoClips,collectedAt:'2026-11-12T15:00:00Z',sources:['Twitch','YouTube','Kick'].map(name=>({name,status:'demo',detail:'Cenário fictício. Nenhuma chamada à fonte.'}))});
 return send(res,200,scopeBrazil(await collect()));}
 if(url.pathname==='/api/config')return send(res,200,(await readConfig(path.join(root,'.env'))).publicConfig);
 const relative=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\//,'');
 const file=path.resolve(root,'public',relative);if(!file.startsWith(path.join(root,'public')+path.sep))return send(res,403,{error:'Acesso negado'});
 const bytes=await readFile(file);res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"});res.end(bytes);
 }catch(e){if(e.code==='ENOENT')send(res,404,{error:'Página não encontrada'});else send(res,500,{error:'Não foi possível carregar os dados. Tente novamente.'});}});
const initialConfig=await readConfig(path.join(root,'.env'));
const port=Number(initialConfig.env.PORT)||4173;
server.listen(port,'127.0.0.1',()=>console.log('Vice Radar disponível em http://127.0.0.1:'+port));

