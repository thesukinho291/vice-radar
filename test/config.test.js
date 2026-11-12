import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {readConfig} from '../lib/config.js';
test('configuração relê arquivo e expõe apenas presença e nomes ausentes',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'vice-config-'));const file=path.join(dir,'.env');
 try{assert.equal((await readConfig(file,{})).publicConfig.Kick,false);
 await writeFile(file,'KICK_CLIENT_ID=example-id\nKICK_CLIENT_SECRET="example-secret"\n');
 let config=await readConfig(file,{});assert.equal(config.publicConfig.Kick,true);assert.ok(!JSON.stringify(config.publicConfig).includes('example-secret'));
 await writeFile(file,'KICK_CLIENT_ID=example-id\n');config=await readConfig(file,{});assert.equal(config.publicConfig.Kick,false);assert.deepEqual(config.publicConfig.missing.Kick,['KICK_CLIENT_SECRET']);
 }finally{await rm(dir,{recursive:true});}
});

