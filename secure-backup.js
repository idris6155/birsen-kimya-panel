/* Portable operational backup: authenticated administrator export; local authenticated encryption.
   No password, plaintext or key is written to browser storage or uploaded. */
(function(){'use strict';
const MAGIC='BIRSEN-BACKUP-AES-GCM-V1', ITER=600000, MAX=100*1024*1024, MAX_RAW=60*1024*1024;
const te=new TextEncoder(),td=new TextDecoder('utf-8',{fatal:true});
const b64=u=>{let out='';for(let i=0;i<u.length;i+=24576)out+=btoa(String.fromCharCode(...u.subarray(i,i+24576)));return out};
const un64=s=>{if(typeof s!=='string'||s.length>MAX*1.5||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Yedek kodlaması geçersiz.');const x=atob(s),a=new Uint8Array(x.length);for(let i=0;i<x.length;i++)a[i]=x.charCodeAt(i);return a};
const digest=async data=>b64(new Uint8Array(await crypto.subtle.digest('SHA-256',data)));
async function key(pass,salt){const raw=te.encode(pass);try{const material=await crypto.subtle.importKey('raw',raw,'PBKDF2',false,['deriveKey']);return await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITER,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}finally{raw.fill(0)}}
async function encrypt(value,pass){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),plain=te.encode(JSON.stringify(value));
 if(plain.length>MAX_RAW*1.4)throw Error('Yedek boyutu bu cihaz için belirlenen sınırı aşıyor.');
 try{const k=await key(pass,salt),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(MAGIC),tagLength:128},k,plain);return JSON.stringify({format:MAGIC,kdf:'PBKDF2-SHA256',iterations:ITER,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(cipher))})}finally{plain.fill(0)}
}
async function decrypt(value,pass){
 if(typeof value!=='string'||value.length>MAX*1.5)throw Error('Yedek boyutu sınırı aşıyor.');
 const envelope=JSON.parse(value);if(envelope.format!==MAGIC||envelope.kdf!=='PBKDF2-SHA256'||envelope.iterations!==ITER)throw Error('Yedek biçimi desteklenmiyor.');
 const salt=un64(envelope.salt),iv=un64(envelope.iv),cipher=un64(envelope.ciphertext);if(salt.length!==16||iv.length!==12||cipher.length<16||cipher.length>MAX)throw Error('Yedek başlığı geçersiz.');
 const k=await key(pass,salt);let plain;try{plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:te.encode(MAGIC),tagLength:128},k,cipher));return JSON.parse(td.decode(plain))}catch{throw Error('Parola yanlış veya yedek dosyası değiştirilmiş/bozulmuş.')}finally{plain?.fill(0);cipher.fill(0)}
}
const tables=['panel_records','panel_product_documents','panel_knowledge_articles','panel_freight_requests','panel_feedback','panel_feedback_messages','panel_label_reservations','panel_audit'];
function goodPath(p){return typeof p==='string'&&/^(recipe|coa|technical)\//.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!x.includes('\\'))}
async function verify(value){
 if(value?.format!=='birsen-portable-v1'||value.source?.format!=='birsen-operational-export-v1'||!Array.isArray(value.files)||!Array.isArray(value.source.objects))throw Error('Arşiv yapısı geçersiz.');
 const ts=value.source.tables;if(!ts||tables.some(t=>!Array.isArray(ts[t])))throw Error('Tablo listesi eksik.');
 const count=Object.fromEntries(tables.map(t=>[t,ts[t].length]));
 const ids=new Set();for(const r of ts.panel_records){if(typeof r.kind!=='string'||typeof r.record_id!=='string'||!r.payload)throw Error('Geçersiz operasyon kaydı.');const id=JSON.stringify([r.kind,r.record_id]);if(ids.has(id))throw Error('Tekrarlanan kayıt kimliği.');ids.add(id)}
 const expected=new Set(value.source.objects.map(o=>o.path)),actual=new Set();if(expected.size!==value.source.objects.length)throw Error('Tekrarlanan dosya yolu.');
 let bytes=0;for(const file of value.files){if(!goodPath(file.path)||actual.has(file.path)||!expected.has(file.path))throw Error('Geçersiz dosya eşleşmesi.');const data=un64(file.data);try{bytes+=data.length;if(bytes>MAX_RAW||data.length!==file.size||await digest(data)!==file.sha256)throw Error('Dosya bütünlük kontrolü başarısız.');actual.add(file.path)}finally{data.fill(0)}}
 if(expected.size!==actual.size||ts.panel_product_documents.some(r=>r.file_path&&!actual.has(r.file_path)))throw Error('Arşivde eksik dosya var.');
 return {records:count.panel_records,files:actual.size,tables:count,bytes,created:value.source.created_at}
}
window.BKBackupCrypto={encrypt,decrypt,verify,digest};
const E=(tag,txt='',cls='')=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const can=()=>!!session?.user?.id&&memberRole==='admin'&&page!=='vault';
let dialog=null;
function close(){if(dialog){const old=dialog;dialog=null;old.close();old.remove()}}
function open(){
 if(!can())return;close();const owner=session.user.id,d=E('dialog','','bk-ops-dialog bk-suite-dialog'),head=E('header','','bk-feedback-head'),body=E('div','','bk-feedback-body bk-suite-body');d.id='bkSecureBackup';const status=E('p','','bk-suite-note');let busy=false;
 const alive=()=>d.open&&can()&&session?.user?.id===owner;
 const button=(label,fn)=>{const b=E('button',label,'btn');b.type='button';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>{if(alive())status.textContent=e?.message||'Yedek işlemi tamamlanamadı.'}));return b};
 const field=(label,n)=>{const l=E('label','','bk-suite-field');l.append(E('span',label),n);return l};
 const pass=E('input'),again=E('input'),verifyPass=E('input'),file=E('input');for(const x of [pass,again,verifyPass]){x.type='password';x.autocomplete='new-password';x.maxLength=512}file.type='file';file.accept='.bkenc,application/octet-stream';
 head.append(E('h2','Şifreli bağımsız yedek'),button('Kapat',close));body.append(E('p','Yöneticiye özel: operasyon tabloları, özel teknik arşiv meta verileri ve gerçek dosyaları tek şifreli dosyada indirir. Auth kullanıcı hesapları, parola kasası, SQL şeması ve sunucu ayarları kapsam dışıdır.','bk-suite-note'),E('p','Parolayı ayrı güvenli bir yerde saklayın. En az 16 karakter; tercihen rastgele 5 veya daha fazla kelimelik parola kullanın. Dosyayı şirketin onaylı, Supabase’den bağımsız depolama alanına kopyalayın.','bk-suite-note'),field('Yedek parolası',pass),field('Parolayı tekrar yaz',again));
 const exportButton=button('Şifreli yedeği indir',async()=>{
  if(!alive()||busy)return;const password=pass.value;if(password.length<16||password!==again.value)throw Error('En az 16 karakterli, eşleşen bir parola girin.');
  pass.value='';again.value='';if(!confirm('Şirket verileri şifrelenmiş dosya olarak bu cihaza indirilecek. Devam edilsin mi?'))return;busy=true;exportButton.disabled=true;testButton.disabled=true;
  try{status.textContent='Yetkili operasyon verileri alınıyor…';const source=await api('rpc/panel_backup_export',{method:'POST',body:{}});if(!alive())return;
   if(source?.format!=='birsen-operational-export-v1'||!Array.isArray(source.objects)||source.objects.length>500)throw Error('Dosya sayısı veya yedek kaynağı uygun değil.');
   let size=te.encode(JSON.stringify(source)).length;const files=[];for(const o of source.objects){if(!alive())return;if(!goodPath(o.path))throw Error('Desteklenmeyen dosya yolu.');if(Number(o.size)>MAX_RAW||size+Number(o.size||0)>MAX_RAW)throw Error('Yedek boyut sınırı aşılıyor.');status.textContent='Özel arşiv dosyaları: '+(files.length+1)+'/'+source.objects.length;const token=await refreshSession();if(!alive())return;
    const res=await fetch(API_URL+'/storage/v1/object/authenticated/panel-product-private/'+o.path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:API_KEY,Authorization:'Bearer '+token},cache:'no-store'});if(!res.ok)throw Error('Bir özel dosya okunamadı; eksik yedek oluşturulmadı.');const len=Number(res.headers.get('content-length'));if(len>MAX_RAW-size)throw Error('Yedek boyut sınırı aşılıyor.');const data=new Uint8Array(await res.arrayBuffer());try{size+=data.length;if(size>MAX_RAW)throw Error('Yedek boyut sınırı aşılıyor.');if(o.size!=null&&Number(o.size)!==data.length)throw Error('Bir dosyanın boyutu değişti; tekrar deneyin.');files.push({path:o.path,size:data.length,sha256:await digest(data),data:b64(data)})}finally{data.fill(0)}
   }
   if(!alive())return;status.textContent='Arşiv bütünlüğü doğrulanıyor ve şifreleniyor…';const value={format:'birsen-portable-v1',source,files};const result=await verify(value),encrypted=await encrypt(value,password);if(!alive())return;const restored=await verify(await decrypt(encrypted,password));if(restored.records!==result.records||restored.files!==result.files)throw Error('Şifreli yedek geri okuma testi başarısız.');if(!alive())return;
   const url=URL.createObjectURL(new Blob([encrypted],{type:'application/octet-stream'})),a=E('a');a.href=url;a.download='BirsenKimya-'+new Date().toISOString().slice(0,10)+'-'+new Date().toISOString().slice(11,19).replaceAll(':','')+'.bkenc';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Şifreli arşiv hazır: '+result.records+' operasyon kaydı, '+result.files+' dosya. Şifreleme ve geri okuma kontrolü başarılı. Dosyanın bağımsız depolamaya kopyalandığını siz doğrulayın.';
  }finally{busy=false;exportButton.disabled=false;testButton.disabled=false}
 });
 body.append(exportButton,E('h3','Yedek doğrulama (canlı sistemi değiştirmez)'),field('Şifreli yedek dosyası',file),field('Yedek parolası',verifyPass));
 const testButton=button('Şifreyi aç ve bütünlüğü doğrula',async()=>{
  if(!alive()||busy)return;const f=file.files[0],password=verifyPass.value;verifyPass.value='';if(!f||!password)throw Error('Dosyayı ve parolasını seçin.');if(f.size>MAX*1.5)throw Error('Yedek boyut sınırı aşılıyor.');busy=true;exportButton.disabled=true;testButton.disabled=true;
  try{status.textContent='Şifre ve dosya bütünlüğü kontrol ediliyor…';const result=await verify(await decrypt(await f.text(),password));if(alive())status.textContent='Geri okuma başarılı: '+result.records+' operasyon kaydı, '+result.files+' dosya, '+Object.keys(result.tables).length+' tablo. Canlı veritabanına hiçbir veri yazılmadı.'}finally{busy=false;exportButton.disabled=false;testButton.disabled=false}
 });body.append(testButton,status);d.append(head,body);document.body.append(d);dialog=d;d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dialog===d)dialog=null;d.remove()});d.showModal()
}
window.BKSecureBackup={open,close};
})();