import {declaredCountry,profileBrazilDeclaration} from './region.js';
export async function jsonFetch(url, options={}) {
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(12000)});
 if(!response.ok) throw new Error(`A fonte respondeu HTTP ${response.status}. Confira credenciais e cota.`);
 return response.json();
}
export function growth(s){return s.baseline>0 && Number.isFinite(s.viewers) ? (s.viewers-s.baseline)/s.baseline*100 : null;}
export async function twitch(env, request=jsonFetch){
 if(!env.TWITCH_CLIENT_ID||!env.TWITCH_CLIENT_SECRET) return {status:'missing',streams:[],detail:'Configure Client ID e Client Secret no .env do servidor.'};
 const token=await request('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:env.TWITCH_CLIENT_ID,client_secret:env.TWITCH_CLIENT_SECRET,grant_type:'client_credentials'})});
 const headers={'Client-Id':env.TWITCH_CLIENT_ID,Authorization:`Bearer ${token.access_token}`};
 const game=await request('https://api.twitch.tv/helix/games?name=Grand%20Theft%20Auto%20VI',{headers});
 if(!game.data?.length)return {status:'empty',streams:[],detail:'A categoria exata Grand Theft Auto VI não foi encontrada.'};
 let cursor='', streams=[],pages=0;
 do {const data=await request(`https://api.twitch.tv/helix/streams?game_id=${encodeURIComponent(game.data[0].id)}&first=100${cursor?`&after=${encodeURIComponent(cursor)}`:''}`,{headers});pages++;
 streams.push(...data.data.map(s=>({id:`twitch:${s.id}`,channelId:s.user_id,name:s.user_name,source:'Twitch',title:s.title,viewers:s.viewer_count,language:s.language,startedAt:s.started_at,url:`https://www.twitch.tv/${encodeURIComponent(s.user_login)}`,color:'violet',demo:false})));
 cursor=data.pagination?.cursor;
 }while(cursor&&pages<3);
 const users=[...new Set(streams.map(s=>s.channelId).filter(Boolean))];
 const profiles=new Map();
 for(let i=0;i<users.length;i+=100){try{const query=new URLSearchParams();users.slice(i,i+100).forEach(id=>query.append('id',id));const result=await request('https://api.twitch.tv/helix/users?'+query,{headers});for(const p of result.data||[])profiles.set(p.id,p.description);}catch{/* Missing profile evidence fails closed. */}}
 streams=streams.map(s=>({...s,countryEvidence:profileBrazilDeclaration(profiles.get(s.channelId),s.url)}));
 return {status:'ok',streams:[...new Map(streams.map(s=>[s.id,s])).values()],detail:`${pages} página(s), categoria GTA VI. ${cursor?'Limite de 300 resultados atingido; cobertura parcial.':'Resultados retornados pela API; cobertura não garantida.'}`};
}
export async function youtube(env,request=jsonFetch){
 if(!env.YOUTUBE_API_KEY)return {status:'missing',streams:[],detail:'Configure YOUTUBE_API_KEY no .env do servidor.'};
 const query=new URLSearchParams({part:'snippet',type:'video',eventType:'live',q:'"GTA 6"|"GTA VI"|"Grand Theft Auto VI"',regionCode:'BR',relevanceLanguage:'pt',order:'viewCount',maxResults:'50',key:env.YOUTUBE_API_KEY});
 const search=await request(`https://www.googleapis.com/youtube/v3/search?${query}`);
 const ids=search.items?.map(x=>x.id.videoId).filter(Boolean)||[];
 if(!ids.length)return {status:'empty',streams:[],detail:'Nenhum resultado ao vivo para as buscas GTA 6 / GTA VI.'};
 const videos=await request(`https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({part:'snippet,liveStreamingDetails',id:ids.join(','),key:env.YOUTUBE_API_KEY})}`);
 const channelIds=[...new Set(videos.items.map(v=>v.snippet.channelId).filter(Boolean))];
 let countries=new Map(),countryLookup='ok';
 if(channelIds.length){try{const channels=await request('https://www.googleapis.com/youtube/v3/channels?'+new URLSearchParams({part:'snippet',id:channelIds.join(','),key:env.YOUTUBE_API_KEY}));if(!Array.isArray(channels.items))throw Error('Schema');countries=new Map(channels.items.map(c=>[c.id,declaredCountry(c.snippet?.country,`https://www.youtube.com/channel/${encodeURIComponent(c.id)}`)]));}catch{countryLookup='error';}}
 const streams=videos.items.filter(v=>v.snippet.liveBroadcastContent==='live'&&!/\b(?:gta\s*(?:5|v|4|iv)|grand theft auto\s+(?:v|iv))\b/i.test(v.snippet.title)).map(v=>({id:`youtube:${v.id}`,name:v.snippet.channelTitle,title:v.snippet.title,source:'YouTube',language:v.snippet.defaultAudioLanguage?.split('-')[0]||'unknown',viewers:v.liveStreamingDetails?.concurrentViewers===undefined?null:Number(v.liveStreamingDetails.concurrentViewers),startedAt:v.liveStreamingDetails?.actualStartTime,url:`https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`,countryEvidence:countries.get(v.snippet.channelId)||null,color:'orange',demo:false}));
 return {status:streams.length?'ok':'empty',streams,countryLookup,detail:`Até 50 resultados por palavras-chave, com região de disponibilidade BR e relevância em português; isso não comprova país. Títulos que indicam GTA V/IV são excluídos. ${countryLookup==='error'?'A consulta de país falhou; nenhum canal sem país será classificado como Brasil.':''} ${search.nextPageToken?'Há mais resultados não coletados.':''} Busca manual com cache de 60 s para preservar cota.`};
}
export async function kick(env={},request=jsonFetch){
 if(!env.KICK_CLIENT_ID||!env.KICK_CLIENT_SECRET)return {status:'missing',streams:[],detail:'Configure KICK_CLIENT_ID e KICK_CLIENT_SECRET no .env do servidor.'};
 const token=await request('https://id.kick.com/oauth/token',{method:'POST',body:new URLSearchParams({grant_type:'client_credentials',client_id:env.KICK_CLIENT_ID,client_secret:env.KICK_CLIENT_SECRET})});
 if(!token.access_token)throw new Error('Kick não retornou um token de aplicativo válido.');
 const headers={Authorization:`Bearer ${token.access_token}`};
 const categories=await request('https://api.kick.com/public/v2/categories?'+new URLSearchParams({name:'Grand Theft Auto VI,GTA VI,GTA 6',limit:'100'}),{headers});
 if(!Array.isArray(categories.data))throw new Error('Kick retornou categorias em formato inesperado.');
 const matches=categories.data.filter(c=>/^(grand theft auto vi|gta vi|gta 6)$/i.test(c.name?.trim()));
 if(!matches.length)return {status:'empty',streams:[],detail:'Nenhuma categoria exata GTA VI / GTA 6 encontrada no Kick. Não houve busca em categorias de outros jogos.'};
 let cursor='',pages=0,streams=[];
 do{
 const query=new URLSearchParams({limit:'100'});for(const c of matches.slice(0,25))query.append('category_id',c.id);if(cursor)query.set('cursor',cursor);
 const result=await request('https://api.kick.com/public/v2/livestreams?'+query,{headers});
 if(!Array.isArray(result.data))throw new Error('Kick retornou lives em formato inesperado.');
 streams.push(...result.data.filter(s=>s.id&&matches.some(c=>c.id===s.category?.id)).map(s=>({id:`kick:${s.id}`,name:s.broadcaster_user?.username||s.channel?.slug||'Criador Kick',source:'Kick',language:s.language_code?.split('-')[0].toLowerCase()||'unknown',title:s.title,viewers:Number.isFinite(s.viewer_count)?s.viewer_count:null,startedAt:s.started_at,url:s.channel?.slug?`https://kick.com/${encodeURIComponent(s.channel.slug)}`:null,color:'green',demo:false})));
 pages++;const next=result.pagination?.next_cursor; if(next===cursor)break;cursor=next||'';
 }while(cursor&&pages<5);
 return {status:streams.length?'ok':'empty',streams:[...new Map(streams.map(s=>[s.id,s])).values()],detail:`Kick API v2 · ${pages} página(s), até 500 lives por coleta. A API ordena por antiguidade; o radar ordena por audiência apenas os resultados observados. ${cursor?'Ainda há páginas não coletadas; ranking parcial.':'Sem cursor adicional retornado; cobertura não garantida.'}`};
}

