'use strict';
/* Run ONLY on an approved company-managed computer, never in public CI.
 * Secrets arrive from a local credential manager via standard input.
 * No credentials, tokens, unencrypted documents or archives are logged.
 * Node 20+. The encrypted file format is compatible with secure-backup.js.
 */
const fs=require('node:fs/promises');
const path=require('node:path');
const vm=require('node:vm');
const {webcrypto,randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const MAX=60*1024*1024;
const ORIGIN='https://tgwqisteiersoraxkcxj.supabase.co';
const ROOT=path.resolve(__dirname,'..');
async function cryptoApi(){
 const sandbox={window:{},crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,btoa,atob};
 vm.runInNewContext(await fs.readFile(path.join(ROOT,'secure-backup.js'),'utf8'),sandbox,{timeout:5000});
 return sandbox.window.BKBackupCrypto;
}
const validPath=p=>typeof p==='string'&&/^(recipe|coa|technical)\//.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.includes('\\'));
function safeEndpoint(route){const url=new URL(route,ORIGIN+'/');if(url.origin!==ORIGIN)throw Error('Unexpected backup host');return url.href}
async function bounded(response,limit){
 if(!response.ok)throw Error('Authorized API request failed (HTTP '+response.status+')');
 const chunks=[],reader=response.body?.getReader();if(!reader)throw Error('Empty response');
 let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>limit)throw Error('Backup exceeds local size limit');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}
 return Buffer.concat(chunks,total);
}
async function getJSON(response,limit=MAX){const b=await bounded(response,limit);try{return JSON.parse(b.toString('utf8'))}finally{b.fill(0)}}
async function writeVerified(directory,archive,passphrase,api){
 const checked=await api.verify(archive);
 const sealed=await api.encrypt(archive,passphrase);
 const dir=await fs.realpath(directory),root=await fs.realpath(ROOT);
 if(dir===root||dir.startsWith(root+path.sep))throw Error('Backup directory must be outside the Git checkout');
 const stamp=new Date().toISOString().replace(/[:.]/g,'-'),name='BirsenKimya-'+stamp+'-'+randomUUID().slice(0,8)+'.bkenc',dest=path.join(dir,name),temp=dest+'.partial';
 try{
  await fs.writeFile(temp,sealed,{flag:'wx',mode:0o600});
  const reopened=await api.verify(await api.decrypt(await fs.readFile(temp,'utf8'),passphrase));
  if(JSON.stringify(reopened)!==JSON.stringify(checked))throw Error('Written backup did not pass restore verification');
  await fs.rename(temp,dest);
  return {records:checked.records,files:checked.files,bytes:checked.bytes};
 }catch(e){await fs.unlink(temp).catch(()=>{});throw e}
}
async function collect(call,api){
 const source=await getJSON(await call('rest/v1/rpc/panel_backup_export',{method:'POST',body:'{}'}));
 if(source?.format!=='birsen-operational-export-v1'||!Array.isArray(source.objects)||source.objects.length>500)throw Error('Unexpected export format or file count');
 let size=Buffer.byteLength(JSON.stringify(source));if(size>MAX)throw Error('Backup exceeds local size limit');
 const files=[];
 for(const obj of source.objects){
  if(!validPath(obj.path))throw Error('Unsafe archive path');
  const route='storage/v1/object/authenticated/panel-product-private/'+obj.path.split('/').map(encodeURIComponent).join('/');
  const raw=await bounded(await call(route),MAX-size);
  try{
   size+=raw.length;
   if(obj.size!=null&&Number(obj.size)!==raw.length)throw Error('Document size changed during export');
   files.push({path:obj.path,size:raw.length,sha256:await api.digest(raw),data:raw.toString('base64')});
  }finally{raw.fill(0)}
 }
 const archive={format:'birsen-portable-v1',source,files};await api.verify(archive);return archive;
}
async function readSecrets(){
 const chunks=[];let length=0;
 for await(const chunk of process.stdin){length+=chunk.length;if(length>8192)throw Error('Credential input too large');chunks.push(chunk)}
 const raw=Buffer.concat(chunks);try{return JSON.parse(raw.toString('utf8'))}finally{raw.fill(0);for(const c of chunks)c.fill(0)}
}
async function run(){
 if(process.env.GITHUB_ACTIONS==='true'||process.env.CI==='true')throw Error('Live backups are disabled in public CI');
 const directory=process.env.BIRSEN_BACKUP_DIR,publicKey=process.env.BIRSEN_BACKUP_PUBLIC_KEY,email=process.env.BIRSEN_BACKUP_EMAIL;
 if(!directory||!path.isAbsolute(directory)||!publicKey||!email)throw Error('Configure the approved local backup directory, public API key and backup account');
 if(publicKey.startsWith('sb_secret_'))throw Error('Do not use a service or secret key');
 if(publicKey.startsWith('eyJ')){let claims;try{claims=JSON.parse(Buffer.from(publicKey.split('.')[1],'base64url').toString())}catch{throw Error('Invalid public key')}if(claims.role!=='anon')throw Error('Only the public anonymous key may be used')}
 else if(!publicKey.startsWith('sb_publishable_'))throw Error('Only a publishable key may be used');
 const {auth_password:loginPassword,archive_passphrase:passphrase}=await readSecrets();
 if(typeof loginPassword!=='string'||!loginPassword||typeof passphrase!=='string'||passphrase.length<16||loginPassword===passphrase)throw Error('Provide a distinct archive passphrase with at least 16 characters');
 const req=(route,options={},token='')=>fetch(safeEndpoint(route),{...options,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000),headers:{apikey:publicKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}});
 let token='';
 try{
  const auth=await getJSON(await req('auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:loginPassword})}),1024*1024);token=auth.access_token;
  if(!token)throw Error('Authentication failed');
  const api=await cryptoApi(),archive=await collect((route,opt)=>req(route,opt,token),api);
  const counts=await writeVerified(directory,archive,passphrase,api);
  console.log('PASS: encrypted archive written and reopened. Records: '+counts.records+'; files: '+counts.files+'. Verify external storage synchronization separately.');
 }finally{if(token)await req('auth/v1/logout?scope=local',{method:'POST'},token).catch(()=>{})}
}
async function selfTest(){
 const os=require('node:os'),api=await cryptoApi(),dir=await fs.mkdtemp(path.join(os.tmpdir(),'bk-backup-test-')),file=new TextEncoder().encode('SYNTHETIC FILE');
 try{
  const manifest={format:'birsen-operational-export-v1',created_at:'2026-12-13T00:00:00Z',tables:{panel_records:[{kind:'orders',record_id:'synthetic-order',payload:{id:'synthetic-order'}}],panel_product_documents:[{file_path:'technical/test/file.txt'}],panel_knowledge_articles:[],panel_freight_requests:[],panel_feedback:[],panel_feedback_messages:[],panel_label_reservations:[],panel_audit:[]},objects:[{path:'technical/test/file.txt',size:file.length}]};
  const fake=async route=>route.includes('/rpc/')?new Response(JSON.stringify(manifest)):new Response(file);
  const archive=await collect(fake,api),counts=await writeVerified(dir,archive,'synthetic-only-password-2026',api);
  assert.equal(counts.records,1);assert.equal(counts.files,1);
  const names=await fs.readdir(dir);assert.equal(names.length,1);assert(names[0].endsWith('.bkenc'));
  const sealed=await fs.readFile(path.join(dir,names[0]),'utf8');assert(!sealed.includes('synthetic-order'));
  await assert.rejects(()=>api.decrypt(sealed,'incorrect-password'));
  await assert.rejects(()=>collect(async route=>route.includes('/rpc/')?new Response(JSON.stringify(manifest)):new Response(null,{status:404}),api));
  console.log('PASS: external backup runner synthetic export, encrypted atomic write, re-read, wrong password and missing-file rejection; no live network');
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}
(process.argv.includes('--self-test')?selfTest():run()).catch(()=>{console.error('FAIL: backup or verification failed. No successful archive was reported. Check authorized local configuration and connection.');process.exitCode=1});
