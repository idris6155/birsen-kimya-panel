// Parent owns the API session. Only explicit user actions send data across the sandbox.
window.mountErpPilot=function(dialog,frame,allowed,api,uid,docs,calculate){
 const panel=document.createElement('div');
 panel.id='erpTools';
 panel.innerHTML='<style>#erpTools{background:#f5f7fc;border-bottom:1px solid #dce4ee;color:#1c3156;padding:7px 12px;font:13px/1.45 system-ui}#erpTools div{display:flex;align-items:center;gap:7px;flex-wrap:wrap}#erpTools details{padding:6px 0}#erpTools input,#erpTools select{font:inherit;padding:7px;border-radius:6px;border:1px solid #c2cede;max-width:100%;min-width:0}#erpTools button{padding:7px 10px;cursor:pointer;font-size:13px}#erpTools small{display:block;margin:5px 0}#erpTools [hidden]{display:none!important}#erpTools output{font-weight:600;overflow-wrap:anywhere}#erpTools summary{cursor:pointer;font-weight:600}#erpTools select{max-width:min(85vw,410px)}@media(max-width:680px){#erpTools{max-height:34dvh;overflow:auto}}</style>'+
 '<div><button class="btn" data-x="cloud">Şifreli kayıtlar</button><button class="btn" data-x="source">Kesin sipariş al</button><output aria-live="polite">Oturum açık • Kaydetme elle yapılır.</output></div>'+
 '<section hidden id="cloud"><small>Yalnız hesabınız görebilir. Parolayı unutursanız bu kayıt kurtarılamaz. Her kayıtta yeni sürüm oluşur. Yerel JSON yedeği şifresizdir.</small><div><input type="password" autocomplete="off" id="pass" placeholder="En az 12 karakter" aria-label="Kayıt parolası"><input type="password" autocomplete="off" id="again" placeholder="Yeni dosya için tekrarla" aria-label="Parola tekrarı"><button class="btn" data-x="save">Sürüm kaydet</button><button class="btn" data-x="copy">Yeni dosya olarak kaydet</button></div><div style="margin-top:6px"><button class="btn" data-x="list">Kayıtları listele</button><select id="history" aria-label="Kayıt geçmişi"><option value="">Dosya ve sürüm seçin</option></select><button class="btn" data-x="load">Seçili sürümü aç</button><button class="btn" data-x="deleteVersion">Seçili sürümü sil</button></div></section>'+
 '<section hidden id="source"><small>Yalnız temsili pilot siparişi seçin. Ürün, miktar, paket, satıcı kodu, referans, ülke ve teslim şekli incelemeye alınır. Asıl belge değişmez.</small><div><select id="sources" aria-label="Aktif siparişler"></select><button class="btn" data-x="transfer">Satırları incele</button></div></section>';
 dialog.insertBefore(panel,frame);
 const $=k=>panel.querySelector('#'+k),say=t=>panel.querySelector('output').textContent=t;
 const active=()=>dialog.isConnected&&allowed()&&!!uid;
 let file=null,busy=false,rows=[],channel=null,pending=null,generation=0;
 const wipe=()=>{$('pass').value=$('again').value=''};
 dialog.addEventListener('close',wipe);
 function detach(){file=null;generation++;say('Yeni oturum • İlk kayıtta parolayı iki kez girin.')}
 const check=ok=>{if(!ok)throw Error('İşlem durdu. Oturumu ve seçimi kontrol edin.')};
 frame.addEventListener('load',()=>{
  if(!active()||!frame.srcdoc)return;
  channel?.close();detach();
  const stream=new MessageChannel();channel=stream.port1;
  channel.onmessage=e=>{
   if(!active())return;
   if(e.data?.op==='detach'){detach();return}
   if(pending&&e.data?.token===pending.token)pending.resolve(e.data)
  };
  frame.contentWindow.postMessage({op:'pilot-init'},'*',[stream.port2])
 });
 async function call(op,value){
  check(channel&&active()&&!frame.hidden);
  const token=crypto.randomUUID();
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending=null;reject(Error('ERP yanıt vermedi. Pencereyi kontrol edin.'))},12000);
   pending={token,resolve:r=>{clearTimeout(timer);pending=null;r.fail?reject(Error('Dosya biçimi veya işlem uygun değil. Açık değişiklikleri kaydedin.')):resolve(r.value)}};
   channel.postMessage({op,value,token})
  })
 }
 const enc=new TextEncoder(), bin=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
 function b64(bytes){let str='';for(let i=0;i<bytes.length;i+=12000)str+=String.fromCharCode(...bytes.subarray(i,i+12000));return btoa(str)}
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 async function key(pass,salt){
  const raw=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 const params=(iv,id,n)=>({name:'AES-GCM',iv,additionalData:enc.encode(['erp-v1',uid,id,n].join('|'))});
 const path='panel_erp_snapshots',base=path+'?owner_id=eq.'+encodeURIComponent(uid);
 async function request(route,opts){check(active());let res;try{res=await api(route,opts,false)}catch{throw Error('Sunucu işlemi doğrulanamadı. Oturumu ve son sürümü kontrol edin.')}check(active());return res}
 const get=async(id,n,pass)=>{
   const [r]=await request(base+'&workspace_id=eq.'+encodeURIComponent(id)+'&revision=eq.'+n+'&select=salt,iv,ciphertext');
   check(r);try{return new TextDecoder().decode(await crypto.subtle.decrypt(params(bin(r.iv),id,n),await key(pass,bin(r.salt)),bin(r.ciphertext)))}catch{throw Error('Parola yanlış veya kayıt doğrulanamadı.')}
 };
 const sourceDocs=()=>docs().filter(d=>d?.purpose==='order'&&!d.deletedAt&&!d.archivedAt&&!d.__example&&d.id&&d.reference&&d.sellerKey);
 function options(el,items,empty){el.replaceChildren(new Option(empty,''));items.forEach(([k,t])=>el.add(new Option(t,k)))}
 function choose(k){
  const node=$(k);node.hidden=!node.hidden;$(k==='cloud'?'source':'cloud').hidden=true;wipe();
  if(k==='source')options($('sources'),sourceDocs().map(d=>[d.id,[d.sellerKey,d.reference,d.country].join(' · ')]),'Aktif kesin sipariş seçin')
 }
 async function run(k){
  if(k==='cloud'||k==='source')return choose(k);
  const gen=generation;
  if(k==='transfer'){
    const d=sourceDocs().find(x=>x.id===$('sources').value);check(d);
    const lines=calculate(d).rows.map((r,i)=>{
     if(!r.productId||!r.name||!(r.qty>0)||!Number.isSafeInteger(Math.round(r.bags))||!(r.bags>=1)||Math.abs(r.bags-Math.round(r.bags))>1e-7||!(r.gross>=r.qty))throw Error('Ürün, brüt katsayısı veya tam paket adedi eksik. Dökme yükleri elle planlayın.');
     return {seller:String(d.sellerKey),source:String(d.id),product:String(r.productId),name:String(r.name),ref:d.reference+' / '+(i+1),land:String(d.country||''),term:[d.incoterm,d.port].filter(Boolean).join(' '),qty:r.qty,bag:r.qty/Math.round(r.bags),tare:(r.gross-r.qty)/Math.round(r.bags)}
    });check(lines.length&&lines.length<=250&&d.country&&d.incoterm);
    await call('import',lines);$('source').hidden=true;say(lines.length+' satır incelemede • Henüz plana eklenmedi.');return
  }
  if(k==='list'){
   let all=[];
   for(let offset=0;offset<5000;){let part=await request(base+'&select=workspace_id,revision,created_at&order=created_at.desc,workspace_id.asc,revision.desc&limit=200&offset='+offset);if(!part.length)break;all.push(...part);offset+=part.length}
   rows=all;
   options($('history'),rows.map((r,i)=>[i,r.workspace_id.slice(0,8)+' · v'+r.revision+' · '+new Date(r.created_at).toLocaleString('tr-TR')]),'Dosya ve sürüm seçin');say(rows.length+' sürüm listelendi.');return
  }
  const pass=$('pass').value;
  if(pass.length<12)throw Error('En az 12 karakterlik ayrı bir parola girin.');
  if(k==='deleteVersion'){
   const r=rows[$('history').value];if(!r)throw Error('Önce listeden bir sürüm seçin.');
   if(rows.some(x=>x.workspace_id===r.workspace_id&&x.revision>r.revision))throw Error('Bağlı sürümler var. Önce bu dosyanın en son sürümünü silin.');
   await get(r.workspace_id,r.revision,pass);
   check(gen===generation&&dialog.open);
   if(!confirm(r.workspace_id.slice(0,8)+' · v'+r.revision+' kalıcı olarak silinsin mi? Bu işlem geri alınamaz.'))return;
   check(gen===generation&&dialog.open);
   const result=await request(base+'&workspace_id=eq.'+encodeURIComponent(r.workspace_id)+'&revision=eq.'+r.revision+'&created_at=eq.'+encodeURIComponent(r.created_at)+'&select=workspace_id,revision',{method:'DELETE',headers:{Prefer:'return=representation'}});
   check(result?.[0]?.workspace_id===r.workspace_id&&result[0].revision===r.revision);
   if(file?.id===r.workspace_id&&file.n===r.revision)detach();
   wipe();await run('list');say('Seçili sürüm silindi.');return
  }
  if(k==='load'){
   const r=rows[$('history').value];check(r);
   if(!confirm('Açık oturum seçilen sürümle değişecek. Kaydedilmemiş işlemler kaybolur. Devam edilsin mi?'))return;
   const data=await get(r.workspace_id,r.revision,pass);check(gen===generation&&dialog.open);
   await call('restore',data);file={id:r.workspace_id,n:r.revision};
  }else{
   const old=k==='copy'?null:file;
   if(!old&&pass!==$('again').value)throw Error('Yeni dosya için aynı parolayı iki kez girin.');
   const id=old?.id||crypto.randomUUID(),n=(old?.n||0)+1;
   if(old)await get(id,old.n,pass);
   check(gen===generation&&dialog.open);
   const json=await call('dump');check(typeof json==='string');
   const salt=random(16),iv=random(12),data=enc.encode(json);
   if(data.length>2200000)throw Error('Kayıt 2,2 MB sınırını aşıyor.');
   const ciphertext=b64(new Uint8Array(await crypto.subtle.encrypt(params(iv,id,n),await key(pass,salt),data)));
   check(gen===generation&&dialog.open);
   const result=await request(path+'?select=workspace_id,revision',{method:'POST',headers:{Prefer:'return=representation'},body:{workspace_id:id,revision:n,salt:b64(salt),iv:b64(iv),ciphertext}});
   check(gen===generation&&result?.[0]?.revision===n&&result[0].workspace_id===id);file={id,n};
  }
  wipe();$('cloud').hidden=true;say(file.id.slice(0,8)+' · v'+file.n+(k==='load'?' açıldı.':' kaydedildi.'))
 }
 panel.addEventListener('click',async e=>{
  const k=e.target.closest('[data-x]')?.dataset.x;if(!k||busy||!active())return;
  busy=true;frame.inert=true;
  try{await run(k)}catch(err){say(err.message||'İşlem başarısız.')}finally{busy=false;frame.inert=false}
 })
};
