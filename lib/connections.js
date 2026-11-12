import {jsonFetch} from './adapters.js';
import {required} from './config.js';
export async function testConnection(name,env,request=jsonFetch){
 const keys=required[name];if(!keys)throw new Error('Plataforma inválida');
 const missing=keys.filter(k=>!env[k]?.trim());
 const checkedAt=new Date().toISOString();
 if(missing.length)return {name,status:'missing',checkedAt,detail:'Preencha no arquivo .env: '+missing.join(', ')+'. Nenhuma chamada externa foi feita.'};
 try{
 if(name==='YouTube'){
 // Uma consulta pública mínima, sem gastar uma busca de lives.
 const data=await request('https://www.googleapis.com/youtube/v3/videoCategories?'+new URLSearchParams({part:'snippet',regionCode:'BR',key:env.YOUTUBE_API_KEY}));
 if(!Array.isArray(data.items))throw new Error('schema');
 }else{
 const twitch=name==='Twitch';
 const token=await request(twitch?'https://id.twitch.tv/oauth2/token':'https://id.kick.com/oauth/token',{method:'POST',body:new URLSearchParams({grant_type:'client_credentials',client_id:env[twitch?'TWITCH_CLIENT_ID':'KICK_CLIENT_ID'],client_secret:env[twitch?'TWITCH_CLIENT_SECRET':'KICK_CLIENT_SECRET']})});
 if(!token.access_token)throw new Error('schema');
 const headers={Authorization:`Bearer ${token.access_token}`,...(twitch?{'Client-Id':env.TWITCH_CLIENT_ID}:{})};
 const data=await request(twitch?'https://api.twitch.tv/helix/games?name=Grand%20Theft%20Auto%20VI':'https://api.kick.com/public/v2/categories?name=Grand%20Theft%20Auto%20VI&limit=1',{headers});
 if(!Array.isArray(data.data))throw new Error('schema');
 }
 return {name,status:'ok',checkedAt,detail:'A fonte aceitou as credenciais e respondeu à consulta pública de teste. Atualize o radar real para descobrir lives; este teste não confirma existência de lives nem cobertura integral.'};
 }catch(e){
 const code=e.message.match(/HTTP (\d{3})/)?.[1];
 const advice=code==='401'?'Credenciais rejeitadas. Confira ID, segredo e validade no painel oficial.':code==='403'?'Acesso negado. Confira API habilitada, restrições da chave, permissões e cota no painel oficial.':code==='429'?'Limite de chamadas atingido. Aguarde e confira a cota na plataforma.':'Não foi possível validar a resposta da fonte. Confira conexão e configuração e tente novamente.';
 return {name,status:'error',checkedAt,detail:advice+(code?` (HTTP ${code})`:'')};
 }
}
export function createConnectionTester(request=jsonFetch,now=Date.now){
 const cache=new Map();const running=new Map();
 return async(name,env)=>{
 const key=JSON.stringify([name,...(required[name]||[]).map(k=>env[k]||'')]);
 const old=cache.get(name);if(old?.key===key&&now()-old.at<60000)return {...old.result,cached:true};
 if(running.has(key))return running.get(key);
 const promise=testConnection(name,env,request).then(result=>{cache.set(name,{key,at:now(),result});return {...result,cached:false};}).finally(()=>running.delete(key));
 running.set(key,promise);return promise;
 };
}

