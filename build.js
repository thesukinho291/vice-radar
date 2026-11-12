import {cp,mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
for(const file of ['server.js','lib/adapters.js','lib/config.js','lib/connections.js','lib/demo.js','public/app.js'])execFileSync(process.execPath,['--check',file],{stdio:'inherit'});
await mkdir('dist',{recursive:true});
await cp('public','dist/public',{recursive:true});await cp('lib','dist/lib',{recursive:true});await cp('server.js','dist/server.js');await cp('package.json','dist/package.json');
console.log('Build validado e copiado para dist/. Execute node dist/server.js.');

