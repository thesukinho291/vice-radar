import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
export const required={Twitch:['TWITCH_CLIENT_ID','TWITCH_CLIENT_SECRET'],YouTube:['YOUTUBE_API_KEY'],Kick:['KICK_CLIENT_ID','KICK_CLIENT_SECRET']};
export async function readConfig(file,environment=process.env){
 let local={};let issue=null;
 try{local=parseEnv(await readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')issue='Não foi possível ler o arquivo .env. Confira permissões e formato.';}
 const env={...local,...Object.fromEntries(Object.entries(environment).filter(([,v])=>v!==''&&v!==undefined))};
 const status=Object.fromEntries(Object.entries(required).map(([name,keys])=>[name,keys.every(k=>!!env[k]?.trim())]));
 return {env,publicConfig:{...status,missing:Object.fromEntries(Object.entries(required).map(([name,keys])=>[name,keys.filter(k=>!env[k]?.trim())])),issue}};
}

