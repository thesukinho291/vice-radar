import test from 'node:test';
import assert from 'node:assert/strict';
import {growth,twitch,youtube,kick} from '../lib/adapters.js';
test('Kick v2 descobre categoria e pagina por cursor sem IDs de criadores',async()=>{
 const calls=[];let page=0;
 const result=await kick({KICK_CLIENT_ID:'id',KICK_CLIENT_SECRET:'secret'},async(url,options)=>{
 calls.push(url);if(url.includes('/oauth/token')){assert.equal(options.body.get('grant_type'),'client_credentials');return {access_token:'app-token'};}
 assert.equal(options.headers.Authorization,'Bearer app-token');
 if(url.includes('/categories?'))return {data:[{id:42,name:'Grand Theft Auto VI'},{id:1,name:'Grand Theft Auto V'}]};
 const query=new URL(url).searchParams;assert.deepEqual(query.getAll('category_id'),['42']);assert.equal(query.has('broadcaster_user_id'),false);
 page++;if(page===2)assert.equal(query.get('cursor'),'cursor-2');
 return {data:[{id:'live-'+page,category:{id:42},broadcaster_user:{username:'creator'},channel:{slug:'creator'},language_code:'pt-BR',viewer_count:120,title:'GTA VI'}],pagination:{next_cursor:page===1?'cursor-2':''}};
 });assert.equal(result.streams.length,2);assert.equal(result.streams[0].language,'pt');assert.equal(result.streams[0].name,'creator');assert.equal(result.streams[0].url,'https://kick.com/creator');assert.ok(calls.every(u=>!u.includes('/public/v1/')));
});
test('Kick não confunde GTA V com GTA VI',async()=>{let calls=0;const result=await kick({KICK_CLIENT_ID:'id',KICK_CLIENT_SECRET:'s'},async()=>++calls===1?{access_token:'a'}:{data:[{id:1,name:'Grand Theft Auto V'}]});assert.equal(result.status,'empty');assert.equal(calls,2);});
test('Kick limita coleta e sinaliza ranking parcial',async()=>{let calls=0;const result=await kick({KICK_CLIENT_ID:'id',KICK_CLIENT_SECRET:'s'},async(url)=>{if(url.includes('/oauth/'))return {access_token:'a'};if(url.includes('/categories?'))return {data:[{id:42,name:'GTA VI'}]};calls++;return {data:[{id:'same',category:{id:42},viewer_count:null}],pagination:{next_cursor:'c'+calls}};});assert.equal(calls,5);assert.equal(result.streams.length,1);assert.equal(result.streams[0].viewers,null);assert.match(result.detail,/ranking parcial/);});
test('crescimento exige base positiva e contagem disponível',()=>{assert.equal(growth({baseline:100,viewers:125}),25);assert.equal(growth({baseline:0,viewers:25}),null);assert.equal(growth({baseline:100,viewers:null}),null);});
test('fontes sem credenciais não fazem chamadas',async()=>{const no=()=>{throw Error('Não deveria consultar');};assert.equal((await twitch({},no)).status,'missing');assert.equal((await youtube({},no)).status,'missing');assert.equal((await kick({},no)).status,'missing');});
test('Twitch descobre por jogo e percorre paginação sem allowlist',async()=>{let calls=[];const result=await twitch({TWITCH_CLIENT_ID:'id',TWITCH_CLIENT_SECRET:'secret'},async(url)=>{calls.push(url);if(url.includes('oauth2'))return {access_token:'token'};if(url.includes('/games'))return {data:[{id:'42'}]};return {data:[{id:calls.length,user_name:'Creator',user_login:'creator',viewer_count:100}],pagination:calls.length===3?{cursor:'next'}:{}};});assert.equal(result.streams.length,2);assert.ok(calls[2].includes('game_id=42'));assert.ok(calls[3].includes('after=next'));assert.equal(result.status,'ok');});
test('YouTube confirma live e preserva audiência ausente como null',async()=>{let calls=[];const result=await youtube({YOUTUBE_API_KEY:'key'},async(url)=>{calls.push(url);if(url.includes('/search?'))return {items:[{id:{videoId:'v1'}}]};return {items:[{id:'v1',snippet:{liveBroadcastContent:'live',channelTitle:'Canal',title:'GTA VI'},liveStreamingDetails:{actualStartTime:'2026-11-12T10:00:00Z'}}]};});assert.equal(result.streams[0].viewers,null);assert.equal(result.streams[0].language,'unknown');assert.ok(calls[0].includes('eventType=live'));assert.ok(!calls[0].includes('channelId'));});

