/* Tab-scoped draft recovery. Never cache the vault, credentials, bank details, or full records. */
(function(){'use strict';
const tr=(a,b)=>panelTr(a,b),uid=()=>session?.user?.id||'',allowed=()=>!!uid()&&['admin','editor'].includes(memberRole),prefix='bk-recover-v1:',maxBytes=700000;
const prefKey=()=>prefix+'enabled:'+uid(),storageKey=()=>prefix+'draft:'+uid();
let pendingTimer=null,problem=false,lastKey='',lastValue='',errorText='';
function enabled(){try{return allowed()&&localStorage.getItem(prefKey())!=='off'}catch{return allowed()}}
function read(){if(!enabled())return null;try{const d=JSON.parse(sessionStorage.getItem(storageKey())||'null');if(!d||d.owner!==uid()||!Number.isFinite(d.at)||Date.now()-d.at>12*3600000||!['documents','orders','quotes'].includes(d.kind)){if(d)sessionStorage.removeItem(storageKey());return null}return d}catch{return null}}
const formNames={orders:['company','no','country','port','forwarder','line','quoteId','price','loadingPort','loading','eta','etd','cutoff','booking','tracking','trackingLabel','ss','bl','origin','dhl','coa','production','loadingStatus','containerType','containerCount','transitDays'],quotes:['country','port','company','size','containerCount','line','price','tt','ft','cutoff','freeUntil','date','validUntil','chargeNotes']};
function drawerSnapshot(){
 if(!drawer||!formNames[drawer.type]||memberRole==='viewer')return null;
 const form=document.getElementById('editForm');if(!form||drawer.initialFields===drawerFieldsSnapshot())return null;
 const keys=formNames[drawer.type],fields={};for(const [k,v] of new FormData(form)){if(typeof v==='string'&&(keys.includes(k)||k.endsWith('_custom')&&keys.includes(k.slice(0,-7))))fields[k]=v.slice(0,4000)}
 const seed={};for(const k of ['sourceDocumentId','freightBasis','currency','requestId','priceBasis','quotedPrice','quotedBasis','origin']){const v=drawer.original?.[k];if(typeof v==='string'||typeof v==='number')seed[k]=v}
 return {kind:drawer.type,id:drawer.id,revision:drawer.revision??null,isNew:drawer.isNew,fields,seed};
}
function status(){
 if(!session)return;let el=document.getElementById('bkOfflineBanner');
 if(!el){el=document.createElement('div');el.id='bkOfflineBanner';el.setAttribute('role','status');el.className='bk-offline-banner';document.body.append(el)}
 const offline=navigator.onLine===false,record=read();
 el.hidden=!offline&&!problem&&!errorText;
 el.textContent=offline?tr('Bağlantı yok. Açık ekran korunuyor. ','Offline. Your open screen is preserved. '):problem?tr('Sunucuya ulaşılamadı. ','Server unavailable. '):'';
 if(!el.hidden)el.append(document.createTextNode(errorText|| (record?tr('Geçici taslak bu sekmede saklandı; henüz sunucu kaydı değil.','Temporary draft saved in this tab; not a server save.'):tr('Bağlantı gelince kaydedin.','Save when connected.'))));
}
function capture(){
 clearTimeout(pendingTimer);pendingTimer=null;
 if(!enabled())return;
 try{const draft=drawerSnapshot()||window.BK?.localDraftSnapshot?.();if(!draft)return;const raw=JSON.stringify({...draft,owner:uid(),at:Date.now()});if(raw.length>maxBytes)throw Error(tr('Taslak çok büyük; ekranı kapatmayın.','Draft too large; keep this screen open.'));const fingerprint=JSON.stringify(draft);if(fingerprint===lastValue&&lastKey===storageKey())return;
 sessionStorage.setItem(storageKey(),raw);lastValue=fingerprint;lastKey=storageKey();errorText='';status()
 }catch(e){errorText=tr('Geçici kopya saklanamadı. Ekranı kapatmayın.','Temporary copy could not be saved. Keep this screen open.');status()}
}
function schedule(){if(!enabled())return;clearTimeout(pendingTimer);pendingTimer=setTimeout(capture,250)}
function drop(kind,id){
 try{const old=read();if(old&&old.kind===kind&&old.id===id){sessionStorage.removeItem(storageKey());lastValue='';lastKey=''}}catch{}
 status()
}
function clear(){clearTimeout(pendingTimer);pendingTimer=null;try{if(uid())sessionStorage.removeItem(storageKey())}catch{}lastValue='';lastKey='';problem=false;errorText='';document.getElementById('bkOfflineBanner')?.remove()}
function reportProblem(){problem=true;capture();status()}
function reportConnected(){problem=false;status()}
function restore(){
 const snap=read();if(!snap){toast(tr('Bu sekmede kurtarılabilir taslak yok.','No recoverable draft in this tab.'));return}
 if(!allowed()||saveBusy||drawer||window.BK?.localDraftSnapshot?.()){toast(tr('Önce açık düzenlemeyi tamamlayın.','Finish the current edit first.'));return}
 if(navigator.onLine===false||problem){toast(tr('Sunucu kayıt sürümünü doğrulamak için önce bağlantı kurun.','Reconnect first to verify the record revision.'));return}
 const current=state[snap.kind]?.find(x=>x.id===snap.id),rev=revisionMap.get(rk(snap.kind,snap.id));
 if(snap.isNew?!!current:!current||String(rev)!==String(snap.revision)){toast(tr('Sunucudaki kayıt değişmiş. Taslak güvenlik nedeniyle otomatik yüklenmedi.','Server record changed. Draft was not restored automatically.'));return}
 if(!confirm(tr('Bu sekmedeki geçici taslak açılsın mı? Sunucuya otomatik yazılmaz.','Restore the temporary draft in this tab? It will not be saved automatically.')))return;
 try{if(snap.kind==='documents'){window.BK.restoreLocalDraft(snap,current||null)}else{navigate(snap.kind==='quotes'?'quotes':'orders');if(snap.kind==='quotes'&&snap.fields.port)selectedPort=snap.fields.port;window.BK.restoreDrawerDraft(snap,current||null)}toast(tr('Taslak geri getirildi. Bilgileri kontrol edip Kaydet’e basın.','Draft restored. Review and save.'))}catch(e){toast(String(e.message||e))}
}
function settingsHTML(){return '<div class="bk-inline"><label><input type="checkbox" data-offline-pref '+(enabled()?'checked':'')+'> '+esc(tr('Bu sekmede geçici taslak koruması','Protect temporary drafts in this tab'))+'</label></div><button type="button" class="btn" data-offline-restore>'+esc(tr('Geçici taslağı geri getir','Recover temporary draft'))+'</button><button type="button" class="btn" data-offline-drop>'+esc(tr('Geçici taslağı sil','Delete temporary draft'))+'</button><small>'+esc(tr('Yalnızca aktif evrak, lojistik ve navlun formu. Şifre/kasa/banka alanları hariç; son taslak bu sekmede en fazla 12 saat saklanır. Çıkışta silinir. Çevrimdışı yeni giriş veya otomatik sunucu yazımı yoktur.','Active document, logistics and quote forms only. No passwords, vault or bank fields. Latest draft stays in this tab for up to 12 hours. Cleared on sign-out. No offline login or automatic server writes.'))+'</small>'}
document.addEventListener('input',schedule);document.addEventListener('change',e=>{if(e.target.matches?.('[data-offline-pref]')){try{localStorage.setItem(prefKey(),e.target.checked?'on':'off');if(!e.target.checked){sessionStorage.removeItem(storageKey());lastValue='';lastKey=''}else capture()}catch{toast(tr('Tercih saklanamadı.','Preference could not be saved.'))}status()}else schedule()});
document.addEventListener('click',e=>{if(e.target.closest?.('[data-offline-restore]')){e.preventDefault();restore()}if(e.target.closest?.('[data-offline-drop]')){e.preventDefault();if(confirm(tr('Bu sekmedeki geçici taslak silinsin mi?','Delete the temporary draft in this tab?'))){try{sessionStorage.removeItem(storageKey())}catch{}lastValue='';lastKey='';status();toast(tr('Geçici kopya silindi.','Temporary copy deleted.'))}}});
window.addEventListener('offline',()=>{capture();status()});window.addEventListener('online',()=>{problem=false;status();if(session&&!drawer&&!window.BK?.localDraftSnapshot?.())void refreshData(true)});window.addEventListener('pagehide',capture);document.addEventListener('visibilitychange',()=>{if(document.hidden)capture()});
window.BKOffline={capture,schedule,drop,clear,status,reportProblem,reportConnected,settingsHTML};
})();