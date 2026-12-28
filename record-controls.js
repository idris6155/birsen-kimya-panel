/* Shared record lifecycle. Existing server-side roles and audit protections remain in force. */
(()=>{
 'use strict';
 const kinds=['customers','products','contacts','ports','quotes','orders','labels','opportunities','crm_activities','shortcuts','dashboard_tasks'];
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const admin=()=>!!session?.user?.id&&memberRole==='admin';
 const norm=v=>String(v??'').trim().toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^\p{L}\p{N}]/gu,'');
 const list=(data,k)=>Array.isArray(data[k])?data[k]:[];
 const name=(k,r)=>String(k==='labels'?r.color:k==='ports'?r.port:k==='products'?r.name||r.code:k==='orders'?r.no||r.company:r.company||r.title||r.name||r.id).trim();
 const kindName=k=>({customers:tr('Müşteri','Customer'),products:tr('Ürün','Product'),contacts:'Forwarder',ports:tr('Liman','Port'),quotes:tr('Navlun teklifi','Freight quote'),orders:tr('Lojistik kaydı','Logistics record'),labels:tr('Etiket stoku','Label inventory'),opportunities:tr('Fırsat','Opportunity'),crm_activities:tr('Görüşme','Activity'),shortcuts:tr('Kısayol','Shortcut'),dashboard_tasks:tr('Görev','Task')})[k]||k;
 const same=(a,b)=>!!norm(a)&&norm(a)===norm(b);
 function dependencies(data,k,r){
  const docs=[...list(data,'documents'),...list(data,'deletedDocuments')],orders=list(data,'orders');
  const reasons=[];
  const add=(n,a,b)=>{if(n)reasons.push(n+' '+tr(a,b))};
  if(k==='customers'){
   const match=x=>x.customerId===r.id||(!x.customerId&&same(x.country,r.country)&&[r.company,r.name,r.shortName].some(v=>same(x.company,v)));
   add(docs.filter(match).length,'evrak/sipariş','documents/orders');add(orders.filter(match).length,'lojistik kaydı','logistics records');add(list(data,'opportunities').filter(x=>x.customerId===r.id).length,'fırsat','opportunities');add(list(data,'crm_activities').filter(x=>x.customerId===r.id).length,'görüşme','activities');
  }
  if(k==='products'){
   const match=x=>x.productId===r.id||(!x.productId&&([r.code,r.name].some(v=>same(x.code,v)||same(x.productCode,v)||same(x.name,v))));
   add(docs.filter(d=>(d.items||[]).some(match)||(d.commercialPriceSource?.items||[]).some(match)).length,'geçmiş veya mevcut evrak','historical or current documents');add(list(data,'customers').flatMap(c=>c.sourceDocuments||[]).filter(d=>d.archiveSale?.confirmed&&(d.archiveSale.items||[]).some(match)).length,'doğrulanmış arşiv siparişi','verified archive orders');
  }
  if(k==='ports'){
   const match=x=>same(x.port,r.port)||same(x.loadingPort,r.port)||same(x.packingPort,r.port);
   add([...orders,...docs,...list(data,'quotes'),...list(data,'customers')].filter(match).length,'bağlı kayıt','linked records');
  }
  if(k==='quotes')add(orders.filter(o=>o.quoteId===r.id).length,'bağlı lojistik kaydı','linked logistics records');
  if(k==='orders'){
   add(docs.filter(d=>d.sourceOrderId===r.id||d.id===r.sourceDocumentId||d.id===r.documentId||d.id===r.documentDeletedById).length,'bağlı evrak','linked documents');
  }
  if(k==='labels'){
   const values=['lowerFull','lowerOpen','upperFull','upperOpen'];if(values.some(k=>r[k]===undefined||r[k]===null||r[k]===''||!Number.isFinite(Number(r[k]))))reasons.push(tr('Fiziksel sayım eksik','Physical count is incomplete'));
   else if(values.some(k=>Number(r[k])!==0))reasons.push(tr('Fiziksel stok mevcut','Physical stock remains'));
   if(!data.labelReservationsReady)reasons.push(tr('Rezervasyon kontrolü tamamlanamadı','Reservations could not be checked'));
   else if((data.labelReservations||[]).some(x=>same(x.color,r.color)&&Number(x.quantity)>0))reasons.push(tr('Aktif sipariş rezervasyonu var','Active order reservations exist'));
   if(Number(r.reserved)>0||Number(r.pending)>0)reasons.push(tr('Manuel rezervasyon veya bekleyen paket var','Manual reservation or pending delivery exists'));
  }
  return reasons;
 }

 async function deletionCheck(k,key,revision){
  const related={customers:['documents','orders','opportunities','crm_activities'],products:['documents','customers'],ports:['documents','orders','quotes','customers'],orders:['documents'],quotes:['orders'],labels:[]};
  const kinds=[...new Set([k,...(related[k]||[])])];
  // Read the target record and every dependency kind, not unrelated records of the target kind.
  const safeKey=/^[A-Za-z0-9_-]{1,180}$/.test(key);
  const scope=kinds.length===1?'&kind=eq.'+k+'&record_id=eq.'+encodeURIComponent(key):safeKey?'&or=(and(kind.eq.'+k+',record_id.eq.'+key+'),kind.in.('+related[k].join(',')+'))':'&kind=in.('+kinds.join(',')+')';
  const query='select=kind,record_id,payload,revision'+scope;
  const [records,technical,reservations]=await Promise.all([fetchRecordPages(query),k==='products'?api('panel_product_documents?select=id&product_id=eq.'+encodeURIComponent(key)+'&limit=1'):Promise.resolve([]),k==='labels'?fetchLabelReservations().then(value=>({value,ok:true}),()=>({value:[],ok:false})):Promise.resolve({value:[],ok:true})]);
  const row=records.find(x=>x.kind===k&&x.record_id===key);
  if(!row||row.revision!==revision||row.payload?.deletedAt)throw Error(tr('Kayıt değişti. Yenileyip yeniden açın.','Record changed. Refresh and reopen.'));
  const fresh={deletedDocuments:[],labelReservations:reservations.value,labelReservationsReady:reservations.ok};for(const item of records){const payload=item.payload;if(item.kind==='documents'&&payload?.deletedAt)fresh.deletedDocuments.push(payload);else if(!payload?.deletedAt&&(item.kind!=='orders'||!payload?.documentDeletedAt))(fresh[item.kind]??=[]).push(payload)}
  const reasons=dependencies(fresh,k,row.payload);if(technical?.length)reasons.push(tr('Teknik belge arşivi bağlı','Technical document archive is linked'));
  return {record:row.payload,reasons}
 }

 async function remove(k,key,expectedRevision=null){
  if(!admin()||!kinds.includes(k))return false;if(saveBusy){toast(tr('Diğer kayıt işlemi tamamlanıyor.','Another record operation is finishing.'));return false}
  const owner=session.user.id,initial=list(state,k).find(x=>x.id===key);if(!initial)return false;
  const originalRevision=expectedRevision??revisionMap.get(rk(k,key));if(originalRevision==null){toast(tr('Önce kayıtları yenileyin.','Refresh records first.'));return false}
  const d=drawer;if(d&& (d.type!==k||d.id!==key||d.isNew))return false;
  const authEpoch=panelAuthEpoch,valid=()=>admin()&&session.user.id===owner&&panelAuthEpoch===authEpoch&&drawer===d;
  invalidatePanelRead();saveBusy=true;
  try{
   let record=initial;if(revisionMap.get(rk(k,key))!==originalRevision)throw Error(tr('Kayıt değişti. Yenileyip yeniden açın.','Record changed. Refresh and reopen.'));
   let reasons=dependencies(state,k,record);if(reasons.length){toast(tr('Bağlı kayıtlar kontrol ediliyor…','Checking linked records…'));const fresh=await deletionCheck(k,key,originalRevision);if(!valid())return false;record=fresh.record;reasons=fresh.reasons}
   if(!valid())return false;
   if(reasons.length){
    const base=kindName(k)+' · '+name(k,record)+'\n\n'+reasons.join('\n')+'\n\n'+tr('Bağlantılı geçmişi veya stok bütünlüğünü korumak için silme işlemi yapılmadı.','Deletion is blocked to preserve linked history or inventory integrity.');
    if(k==='customers'&&record.status!=='Pasif'){
     const ok=await panelConfirm(base+'\n'+tr('Müşteriyi pasife almak ister misiniz? Siparişler ve belgeler korunur.','Deactivate the customer instead? Orders and documents are retained.'),{title:tr('Bağlı müşteri kaydı','Linked customer'),accept:tr('Pasife al','Deactivate'),cancel:tr('Vazgeç','Cancel')});
     if(ok&&valid()){const fresh=await deletionCheck(k,key,originalRevision);if(!valid())return false;await saveRecord(k,{...fresh.record,status:'Pasif',nextContact:''},false,originalRevision);if(valid()){if(d)closeDrawer();render();toast(tr('Müşteri pasife alındı.','Customer deactivated.'))}}
    }else{await panelConfirm(base,{title:tr('Silme engellendi','Deletion blocked'),accept:tr('Tamam','OK'),cancel:tr('Kapat','Close')});}
    return false;
   }
   const count=Array.isArray(record.sourceDocuments)?record.sourceDocuments.length:0;
   const message=kindName(k)+' · '+name(k,record)+'\n\n'+tr('Yalnızca bu kayıt silinir. Diğer siparişler ve Drive dosyaları silinmez. Silinen kayıt yönetici işlem geçmişinden geri yüklenebilir; bu bir tam yedek değildir.','Only this record is deleted. Other orders and Drive files stay intact. Admins can restore deleted records from the audit log; this is not a full backup.')+(count?'\n'+count+' '+tr('kaynak belge bağlantısı müşteri kartından kaldırılacaktır.','source document references will be removed from the customer card.'):'')+(d&&d.initialFields!==drawerFieldsSnapshot()?'\n'+tr('Kaydedilmemiş değişiklikler kaybolur.','Unsaved changes will be discarded.'):'');
   if(!await panelConfirm(message,{title:tr('Kaydı sil','Delete record'),accept:tr('Kaydı sil','Delete record'),cancel:tr('Vazgeç','Cancel'),danger:true})||!valid())return false;
   toast(tr('Kayıt siliniyor…','Deleting record…'));
   const fresh=await deletionCheck(k,key,originalRevision);if(!valid()||fresh.reasons.length)throw Error(tr('Kayıt veya bağlı veriler değişti. İşlem durduruldu.','Record or linked data changed. Deletion stopped.')+(fresh.reasons.length?' · '+fresh.reasons.join(', '):''));
   if(!valid())return false;
   const out=await api(recPath(k,key,originalRevision)+'&select=record_id',{method:'DELETE',headers:{Prefer:'return=representation'}});
   if(!out?.length)throw Error(tr('Silme teyit edilemedi. Listeyi yenileyin.','Deletion could not be confirmed. Refresh the list.'));
   if(!valid())return true;
   state[k]=state[k].filter(x=>x.id!==key);revisionMap.delete(rk(k,key));state.recentChanges=(state.recentChanges||[]).filter(x=>x.kind!==k||x.id!==key);window.BKOffline?.drop(k,key);
   if(d)closeDrawer();render();toast(tr('Kayıt silindi. İşlem geçmişinden geri yüklenebilir.','Record deleted. It can be restored from the audit log.'));return true;
  }catch(e){if(admin()&&session?.user?.id===owner)toast(String(e.message||e));return false}finally{saveBusy=false}
 }
 const E=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
 let dialog=null;
 function close(){const x=dialog;dialog=null;if(x?.open)x.close();x?.remove()}
 async function history(){
  if(!admin()||saveBusy||drawer||document.querySelector('dialog[open]'))return;const owner=session.user.id;
  const d=E('dialog',undefined,'bk-ops-dialog bk-record-trash'),head=E('header',undefined,'bk-feedback-head'),body=E('div',undefined,'bk-feedback-body'),x=E('button','×','btn bk-modal-close');x.type='button';x.setAttribute('aria-label',tr('Kapat','Close'));x.onclick=close;head.append(E('h2',tr('Silinen kayıtlar','Deleted records')),x);body.append(E('p',tr('Yükleniyor…','Loading…')));d.append(head,body);dialog=d;document.body.append(d);d.addEventListener('close',()=>{if(dialog===d)close()});d.addEventListener('cancel',e=>{e.preventDefault();close()});d.showModal();
  const alive=()=>admin()&&session.user.id===owner&&dialog===d&&d.open;
  try{
   const rows=await api('panel_audit?select=audit_id,kind,record_id,occurred_at,previous_data&action=eq.DELETE&order=occurred_at.desc&limit=300');if(!alive())return;
   body.replaceChildren(E('p',tr('Son 300 silme işlemi. Evrak silme/geri getirme işlemleri ayrıca Evrak Hazırlama bölümünde bulunur.','Latest 300 deletion events. Document recovery remains under Document Preparation.')));
   const seen=new Set();
   for(const a of rows||[]){
    const key=a.kind+'|'+a.record_id,p=a.previous_data?.payload||a.previous_data;if(!kinds.includes(a.kind)||seen.has(key)||!p||p.id!==a.record_id)continue;seen.add(key);
    if(list(state,a.kind).some(x=>x.id===p.id))continue;
    const card=E('div',undefined,'bk-feedback-detail'),title=E('strong',kindName(a.kind)+' · '+name(a.kind,p)),label=E('p',new Date(a.occurred_at).toLocaleString('tr-TR'),'bk-ops-note'),restore=E('button',tr('Geri yükle','Restore'),'btn');restore.type='button';
    restore.onclick=async()=>{if(!alive()||saveBusy||!confirm(tr('Bu kayıt aynı kimlikle geri yüklensin mi?','Restore this record with the same ID?')))return;saveBusy=true;restore.disabled=true;try{await loadAll();if(!alive())return;if(list(state,a.kind).some(x=>x.id===p.id))throw Error(tr('Kayıt zaten mevcut.','Record already exists.'));if(a.kind==='ports'&&list(state,'ports').some(x=>same(x.port,p.port)))throw Error(tr('Aynı liman zaten mevcut.','The port already exists.'));if(a.kind==='labels'&&list(state,'labels').some(x=>same(x.color,p.color)))throw Error(tr('Aynı renk zaten mevcut.','The color already exists.'));await saveRecord(a.kind,p,true,null);if(alive()){card.remove();render();toast(tr('Kayıt geri yüklendi.','Record restored.'))}}catch(e){if(alive())toast(e.message)}finally{saveBusy=false;restore.disabled=false}};
    card.append(title,label,restore);body.append(card);
   }
   if(body.children.length===1)body.append(E('p',tr('Geri yüklenebilecek kayıt bulunamadı.','No restorable records found.')));
  }catch(e){if(alive())body.replaceChildren(E('p',tr('Silme geçmişi yüklenemedi: ','Could not load deletion history: ')+e.message))}
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-bk-record-delete],[data-bk-record-edit],[data-bk-record-trash]');
  if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  if(b.hasAttribute('data-bk-record-trash')){void history();return}
  const kind=b.dataset.bkRecordKind,key=b.dataset.bkRecordId;if(!kinds.includes(kind)||!session)return;
  if(b.hasAttribute('data-bk-record-delete')){void remove(kind,key);return}
  if(!drawer){const r=list(state,kind).find(x=>x.id===key);if(r)openDrawer(kind,r)}
 },true);
 window.BKRecordControls={remove,history,close,dependencies};
})();
