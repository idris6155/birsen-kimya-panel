/* Internal feedback center. Uses existing authenticated REST API; no external storage. */
(function(){'use strict';
const t=(tr,en)=>window.BKI18n?.lang()==='en'?en:tr;
const el=(tag,cls='',txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
const btn=(label,fn,cls='btn')=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
const options=(items,value)=>{const s=el('select');for(const [v,l] of items){const o=el('option','',l);o.value=v;s.append(o)}s.value=value;return s};
const categories=()=>[['bug',t('Sorun / hata','Bug / issue')],['suggestion',t('İyileştirme önerisi','Suggestion')],['question',t('Yardım talebi','Help request')],['other',t('Diğer','Other')]];
const priorities=()=>[['low',t('Düşük','Low')],['normal',t('Normal','Normal')],['high',t('Yüksek','High')]];
const statuses=()=>[['open',t('Yeni','New')],['review',t('İnceleniyor','In review')],['working',t('Çözüm hazırlanıyor','In progress')],['resolved',t('Çözüldü','Resolved')],['closed',t('Kapatıldı','Closed')]];
const label=(list,key)=>list.find(([k])=>k===key)?.[1]||key;
const pageNames=()=>({home:t('Genel Bakış','Overview'),orders:t('Lojistik Kontrol','Logistics'),quotes:t('Navlun Teklifleri','Freight quotes'),labels:t('Etiket Stok','Label stock'),crm:'CRM',documents:t('Evrak Hazırlama','Documents'),products:t('Ürün Kataloğu','Products'),settings:t('Ayarlar','Settings'),audit:t('İşlem Geçmişi','Activity log'),help:t('Yardım','Help'),other:t('Diğer','Other')});
const user=()=>session?.user?.id||'';
const allowed=()=>!!user()&&['admin','editor','viewer'].includes(memberRole)&&page!=='vault'&&drawer?.type!=='vault';
const admin=()=>memberRole==='admin';
const uuid=()=>crypto.randomUUID();
const time=v=>{try{return new Date(v).toLocaleString(window.BKI18n?.locale?.()||'tr-TR')}catch{return '—'}};
const META='id,reporter_email,category,priority,subject,description,page_key,page_detail,app_version,device,has_image,status,created_at,updated_at';
const listPath='panel_feedback?select='+META+'&order=created_at.desc,id.desc';
let dialog=null,body=null,owner='',epoch=0,busy=false,draft=null,filter='all',offset=0,selected='',returnFocus=null;
function currentContext(){
 const c=window.BK?.helpContext?.()||{};
 const p=pageNames()[page]?page:'other';
 const parts=[];const drawerLabels={orders:'Sipariş kaydı',quotes:'Navlun teklifi',contacts:'Forwarder',labels:'Etiket kaydı',customers:'Müşteri',products:'Ürün',opportunities:'Satış fırsatı',crm_activities:'Görüşme',ports:'Liman'};
 if(c.drawerType&&drawerLabels[c.drawerType])parts.push(drawerLabels[c.drawerType]);
 if(p==='documents'&&c.hasDraft){parts.push(c.purpose==='proforma'?'Proforma':'Kesin sipariş');if(['main','items','packing','shipping','health','outputs','finance','documents','customer','products'].includes(c.docTab))parts.push(c.docTab)}
 if(p==='quotes'&&['quotes','contacts'].includes(c.quotesTab))parts.push(c.quotesTab==='contacts'?'Forwarder rehberi':'Teklifler');
 if(p==='crm'&&['customers','opportunities','activities','followups'].includes(c.crmTab))parts.push(c.crmTab);
 const v=document.getElementById('bkPanelVersion')?.textContent?.match(/\d+\.\d+\.\d+/)?.[0]||'';
 return {page_key:p,page_detail:parts.join(' / ').slice(0,160),app_version:v,device:(matchMedia('(max-width:780px)').matches?'Mobil':'Masaüstü')+' · '+Math.round(innerWidth)+'×'+Math.round(innerHeight)};
}
function clear(){epoch++;busy=false;draft=null;selected='';owner='';if(dialog){const d=dialog;dialog=null;body=null;if(d.open)d.close();d.remove()}returnFocus=null}
function valid(token){return !!dialog&&dialog.open&&token===epoch&&owner===user()&&allowed()}
function setBody(...nodes){if(body){body.replaceChildren(...nodes);body.scrollTop=0}}
function message(text,cls='bk-feedback-note'){return el('p',cls,text)}
function error(text){return message(text,'bk-feedback-error')}
function field(labelText,input){const wrap=el('label','bk-feedback-field');wrap.append(el('span','',labelText),input);return wrap}
function fieldValue(labelText,value){const d=el('div','bk-feedback-meta');d.append(el('small','',labelText),el('b','',value||'—'));return d}
function textInput(placeholder,max,value=''){const i=el('input');i.type='text';i.placeholder=placeholder;i.maxLength=max;i.value=value;return i}
function textarea(placeholder,max,value=''){const i=el('textarea');i.placeholder=placeholder;i.maxLength=max;i.rows=5;i.value=value;return i}
function checkClose(){
 if(busy)return;
 if(draft&&(draft.subject.trim()||draft.description.trim()||draft.screenshot)&&!confirm(t('Gönderilmemiş bildirim silinsin mi?','Discard this unsent report?')))return;
 const focus=returnFocus;clear();if(focus?.isConnected)try{focus.focus({preventScroll:true})}catch{}
}
function newDraft(context){return {id:uuid(),category:'bug',priority:'normal',subject:'',description:'',screenshot:null,...context}}
function open(mode='new',context=null,prefill=null){
 if(!allowed()){toast(t('Bu bölümde geri bildirim açılamaz.','Feedback is unavailable on this screen.'));return}
 if(dialog?.open){dialog.focus();return}
 owner=user();returnFocus=document.activeElement;
 const d=el('dialog','bk-feedback-dialog');d.id='bkFeedbackDialog';d.setAttribute('aria-labelledby','bkFeedbackTitle');
 const header=el('header','bk-feedback-head'),copy=el('div');const title=el('h2','',''+t('Geri Bildirim Merkezi','Feedback center'));title.id='bkFeedbackTitle';copy.append(title,el('small','',t('BİRBot · sorunlar ve iyileştirmeler','BİRBot · issues and improvements')));const closeButton=btn('×',checkClose,'bk-feedback-close');closeButton.setAttribute('aria-label',t('Kapat','Close'));header.append(copy,closeButton);
 body=el('div','bk-feedback-body');d.append(header,body);d.addEventListener('cancel',e=>{e.preventDefault();checkClose()});d.addEventListener('close',()=>{if(dialog===d)clear()});
 dialog=d;document.body.append(d);d.showModal();
 filter='all';offset=0;selected='';if(mode==='list')void showList();else{draft=newDraft(context||currentContext());if(prefill){draft.category=['bug','suggestion','question','other'].includes(prefill.category)?prefill.category:'bug';draft.subject=String(prefill.subject||'').trim().slice(0,160);draft.description=String(prefill.description||'').trim().slice(0,5000)}showForm()}
}
function topBar(title,back){const r=el('div','bk-feedback-bar');r.append(el('h3','',title));if(back)r.append(btn(t('Geri','Back'),back));return r}
function busyState(on){busy=on;dialog?.querySelectorAll('button[type="submit"],[data-fb-busy],.bk-feedback-form input,.bk-feedback-form select,.bk-feedback-form textarea').forEach(x=>x.disabled=on)}
function setDraft(p){if(draft)Object.assign(draft,p)}
async function imageData(file){
 if(!file||file.size>12*1024*1024||!/^image\/(png|jpeg|webp|heic|heif|gif)$/i.test(file.type))throw Error(t('PNG, JPG veya telefonunuzun desteklediği bir görsel seçin (en fazla 12 MB).','Choose a supported image up to 12 MB.'));
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error(t('Görsel okunamadı. JPG veya PNG olarak deneyin.','Cannot read image. Try JPG or PNG.')));img.src=url});
  if(!img.naturalWidth||!img.naturalHeight)throw Error(t('Görsel geçersiz.','Invalid image.'));
  const canvas=document.createElement('canvas');let scale=Math.min(1,1500/Math.max(img.naturalWidth,img.naturalHeight));let out='';
  for(let attempt=0;attempt<7;attempt++){
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   out=canvas.toDataURL('image/jpeg',Math.max(.48,.84-attempt*.06));
   if(out.startsWith('data:image/jpeg;base64,')&&out.length<=350000)return out;scale*=.8;
  }
  throw Error(t('Görsel küçültülemedi. Daha küçük bir ekran görüntüsü seçin.','Choose a smaller screenshot.'));
 }finally{URL.revokeObjectURL(url)}
}
function showForm(){
 if(!draft||!dialog)return;const token=++epoch;
 const bar=topBar(t('Yeni bildirim','New report'),null);
 bar.append(btn(admin()?t('Tüm bildirimler','All reports'):t('Bildirimlerim','My reports'),()=>{if(busy)return;if((draft.subject.trim()||draft.description.trim()||draft.screenshot)&&!confirm(t('Gönderilmemiş bildirim silinsin mi?','Discard this unsent report?')))return;draft=null;offset=0;void showList()}));
 const form=el('form','bk-feedback-form');const type=options(categories(),draft.category),priority=options(priorities(),draft.priority);
 const subject=textInput(t('Örn. Lojistikte firma seçimi çalışmıyor','E.g. company picker not working'),160,draft.subject);subject.required=true;subject.minLength=3;
 const description=textarea(t('Ne yapmak istediniz? Ne oldu? Beklediğiniz sonuç neydi?','What did you try? What happened? What did you expect?'),5000,draft.description);description.required=true;description.minLength=5;
 for(const [key,input] of [['category',type],['priority',priority],['subject',subject],['description',description]])input.addEventListener('input',()=>setDraft({[key]:input.value}));
 const grid=el('div','bk-feedback-grid');grid.append(field(t('Bildirim türü','Type'),type),field(t('Öncelik','Priority'),priority));
 const contextBox=el('div','bk-feedback-context');contextBox.append(el('strong','',t('Otomatik ekran bilgisi','Automatic screen context')),message([pageNames()[draft.page_key],draft.page_detail,draft.device,draft.app_version?'v'+draft.app_version:''].filter(Boolean).join(' · ')));
 const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp,image/heic,image/heif,image/gif';file.setAttribute('aria-label',t('Ekran görüntüsü','Screenshot'));
 const preview=el('div','bk-feedback-preview'),notice=el('div');notice.setAttribute('role','status');
 let imageBusy=false;
 const paintImage=()=>{preview.replaceChildren();if(draft?.screenshot){const im=el('img');im.src=draft.screenshot;im.alt=t('Yüklenecek ekran görüntüsü','Screenshot preview');preview.append(im,btn(t('Görseli kaldır','Remove image'),()=>{if(busy||imageBusy)return;draft.screenshot=null;file.value='';paintImage()}))}};
 file.addEventListener('change',async()=>{if(!valid(token)||busy||imageBusy||!file.files?.[0])return;imageBusy=true;submit.disabled=true;notice.replaceChildren(message(t('Görsel hazırlanıyor…','Preparing image…')));try{const data=await imageData(file.files[0]);if(!valid(token))return;draft.screenshot=data;paintImage();notice.replaceChildren(message(t('Görsel eklendi.','Image attached.')))}catch(e){if(valid(token))notice.replaceChildren(error(e.message));file.value=''}finally{imageBusy=false;if(valid(token))submit.disabled=busy}});
 const submit=el('button','btn primary',t('Bildirimi gönder','Submit report'));submit.type='submit';
 form.append(grid,field(t('Konu','Subject'),subject),field(t('Açıklama','Description'),description),contextBox,field(t('Ekran görüntüsü (isteğe bağlı)','Screenshot (optional)'),file),message(t('Şifre, banka bilgisi veya başka hassas bilgileri görselden çıkarın. Görsel yalnızca siz ve yöneticiler tarafından görülebilir.','Remove passwords, banking details and other sensitive information. Only you and administrators can view the image.')),preview,notice,submit);
 paintImage();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!valid(token)||busy||imageBusy)return;
  draft.subject=subject.value.trim();draft.description=description.value.trim();draft.category=type.value;draft.priority=priority.value;
  if(draft.subject.length<3||draft.description.length<5){notice.replaceChildren(error(t('Konu en az 3, açıklama en az 5 karakter olmalı.','Subject must be at least 3 and description at least 5 characters.')));return}
  const payload={...draft};busyState(true);notice.replaceChildren(message(t('Kaydediliyor…','Saving…')));
  try{
   let rows;try{rows=await api('panel_feedback?select='+META,{method:'POST',headers:{Prefer:'return=representation'},body:payload})}catch(err){
    if(!valid(token))return;
    // A retry after uncertain network failure must not create duplicate reports.
    const found=await api('panel_feedback?id=eq.'+encodeURIComponent(payload.id)+'&select='+META);
    if(!found?.length)throw err;rows=found;
   }
   if(!valid(token))return;if(!rows?.[0]?.id)throw Error(t('Kayıt teyit edilemedi.','Record could not be verified.'));
   draft=null;toast(t('Bildiriminiz kaydedildi.','Your report was saved.'));busyState(false);void showDetail(rows[0].id);
  }catch(e){if(valid(token))notice.replaceChildren(error(t('Gönderilemedi. Açıklamanız ve görseliniz korunuyor; tekrar deneyin.','Could not submit. Your description and image are retained; try again.')+' '+String(e.message||'').slice(0,180)))}
  finally{if(valid(token))busyState(false)}
 });
 setBody(bar,form);
}
function statusPill(v){const x=el('span','bk-feedback-status',label(statuses(),v));x.dataset.status=v;return x}
async function showList(){
 if(!dialog||!allowed())return;const token=++epoch;draft=null;selected='';busy=false;
 const title=admin()?t('Tüm geri bildirimler','All feedback'):t('Bildirimlerim','My feedback');
 const bar=topBar(title,null);bar.append(btn(t('Yeni bildirim','New report'),()=>{draft=newDraft(currentContext());showForm()},'btn primary'));
 const select=options([['all',t('Tüm durumlar','All statuses')],...statuses()],filter);select.setAttribute('aria-label',t('Durum filtresi','Status filter'));select.addEventListener('change',()=>{filter=select.value;offset=0;void showList()});
 const controls=el('div','bk-feedback-controls');controls.append(select,btn(t('Yenile','Refresh'),()=>void showList()));
 setBody(bar,controls,message(t('Bildirimler yükleniyor…','Loading reports…')));
 try{
  const rows=await api(listPath+(filter==='all'?'':'&status=eq.'+filter)+'&limit=26&offset='+offset);
  if(!valid(token))return;const list=el('div','bk-feedback-list');const data=Array.isArray(rows)?rows:[];
  if(!data.length)list.append(message(t('Bu durumda kayıtlı bildirim bulunmuyor.','No reports in this status.')));
  for(const r of data.slice(0,25)){
   const card=btn('',()=>void showDetail(r.id),'bk-feedback-item');const top=el('div','bk-feedback-item-top');top.append(el('strong','',r.subject),statusPill(r.status));
   card.append(top,el('small','',[pageNames()[r.page_key]||r.page_key,label(categories(),r.category),label(priorities(),r.priority),r.has_image?t('Görsel var','Image attached'):''].filter(Boolean).join(' · ')),el('small','',time(r.created_at)+(admin()&&r.reporter_email?' · '+r.reporter_email:'')));list.append(card)
  }
  const foot=el('div','bk-feedback-bar');if(offset>0)foot.append(btn(t('Önceki','Previous'),()=>{offset=Math.max(0,offset-25);void showList()}));if(data.length>25)foot.append(btn(t('Sonraki','Next'),()=>{offset+=25;void showList()}));
  setBody(bar,controls,list,foot);
 }catch(e){if(valid(token))setBody(bar,controls,error(t('Bildirimler yüklenemedi. Tekrar deneyin.','Unable to load reports. Try again.')),btn(t('Tekrar dene','Retry'),()=>void showList()))}
}
async function showDetail(id){
 if(!dialog||!allowed()||!(/^[0-9a-f-]{36}$/i.test(id)))return;
 const token=++epoch;selected=id;busy=false;
 const bar=topBar(t('Bildirim ayrıntısı','Report details'),()=>{if(!busy)void showList()});
 setBody(bar,message(t('Kayıt yükleniyor…','Loading report…')));
 try{
  const [rows,msgs]=await Promise.all([api('panel_feedback?id=eq.'+encodeURIComponent(id)+'&select='+META),api('panel_feedback_messages?feedback_id=eq.'+encodeURIComponent(id)+'&select=id,author_email,author_role,message,created_at&order=created_at.desc,id.desc&limit=101')]);
  if(!valid(token))return;const r=rows?.[0];if(!r){setBody(bar,error(t('Kayıt bulunamadı veya erişim yetkiniz yok.','Report not found or access denied.')));return}
  const title=el('div','bk-feedback-item-top');title.append(el('h3','',r.subject),statusPill(r.status));
  const meta=el('div','bk-feedback-grid');meta.append(fieldValue(t('Bildirim no','Report ID'),r.id),fieldValue(t('Gönderen','Reporter'),r.reporter_email),fieldValue(t('Sayfa','Page'),[pageNames()[r.page_key]||r.page_key,r.page_detail].filter(Boolean).join(' · ')),fieldValue(t('Tarih','Date'),time(r.created_at)),fieldValue(t('Sürüm / cihaz','Version / device'),[r.app_version,r.device].filter(Boolean).join(' · ')),fieldValue(t('Tür / öncelik','Type / priority'),label(categories(),r.category)+' · '+label(priorities(),r.priority)));
  const info=el('article','bk-feedback-detail');info.append(title,meta,el('h4','',t('Açıklama','Description')),message(r.description,'bk-feedback-content'));
  if(r.has_image){
   const imBox=el('div','bk-feedback-preview'),load=btn(t('Ekli görseli göster','Show screenshot'),async()=>{
    load.disabled=true;try{const a=await api('panel_feedback?id=eq.'+encodeURIComponent(id)+'&select=screenshot');if(!valid(token))return;const data=a?.[0]?.screenshot;if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data||''))throw Error('Invalid image');const im=el('img');im.src=data;im.alt=t('Bildirim ekran görüntüsü','Report screenshot');const save=el('a','btn',t('Görseli indir','Download image'));save.href=data;save.download='BIRBot-'+id+'.jpg';imBox.replaceChildren(im,save)}catch(e){if(valid(token)){load.disabled=false;imBox.append(error(t('Görsel yüklenemedi.','Unable to load screenshot.')))}}
   });imBox.append(load);info.append(imBox)
  }
  const thread=el('section','bk-feedback-thread');thread.append(el('h3','',t('Yanıtlar ve takip','Replies and follow-up')));
  const entries=Array.isArray(msgs)?msgs:[];
  if(entries.length>100)thread.append(message(t('Son 100 mesaj gösteriliyor. Eski mesajlar veritabanında korunuyor.','Showing the latest 100 messages. Older messages remain saved.')));
  for(const m of entries.slice(0,100).reverse()){const box=el('article','bk-feedback-message');if(m.author_role==='admin')box.classList.add('is-admin');box.append(el('b','',m.author_role==='admin'?t('Yönetici','Administrator')+(m.author_email?' · '+m.author_email:''):(m.author_email||t('Kullanıcı','User'))),message(m.message,'bk-feedback-content'),el('small','',time(m.created_at)));thread.append(box)}
  if(!entries.length)thread.append(message(t('Henüz yanıt yok.','No replies yet.')));
  const form=el('form','bk-feedback-form'),reply=textarea(t('Yanıt veya ek açıklama yazın…','Write a reply or additional details…'),5000);reply.rows=3;
  let status,priority;
  if(admin()){
   const g=el('div','bk-feedback-grid');status=options(statuses(),r.status);priority=options(priorities(),r.priority);g.append(field(t('Durum','Status'),status),field(t('Öncelik','Priority'),priority));form.append(g)
  }else reply.required=true;
  const notice=el('div');notice.setAttribute('role','status');const submit=el('button','btn primary',admin()?t('Güncellemeyi kaydet','Save update'):t('Yanıt gönder','Send reply'));submit.type='submit';
  let pendingMessage=null;
  form.append(field(t('Yanıt / ek açıklama','Reply / additional details'),reply),notice,submit);
  if(admin()){
   const del=el('button','btn bk-quiet-delete',t('Bildirimi sil','Delete report'));del.type='button';del.dataset.fbBusy='';
   del.onclick=async()=>{
    if(!valid(token)||!admin()||busy)return;
    if(!await panelConfirm(r.subject+'\n'+t('Bildirim, tüm yanıtlar ve ekran görüntüsü kalıcı olarak silinir.','Permanently delete the report, all replies and its screenshot.'),{danger:true})||!valid(token)||busy||!admin())return;
    busyState(true);
    try{
     const out=await api('panel_feedback?id=eq.'+id+'&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=id',{method:'DELETE',headers:{Prefer:'return=representation'}});
     if(out?.[0]?.id!==id)throw Error(t('Kayıt değişti. Listeyi yenileyin.','Record changed. Refresh the list.'));
     if(valid(token)){busyState(false);void showList()}
    }catch(e){if(valid(token))notice.replaceChildren(error(e.message))}finally{if(valid(token))busyState(false)}
   };form.append(del);
  }
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(!valid(token)||busy)return;const msg=reply.value.trim(),changes=admin()&&(status.value!==r.status||priority.value!==r.priority);const requested=changes?{status:status.value,priority:priority.value}:null;
   if(!msg&&!changes){notice.replaceChildren(message(t('Değişiklik veya yanıt girin.','Enter a change or reply.')));return}
   busyState(true);notice.replaceChildren(message(t('Kaydediliyor…','Saving…')));
   try{
    if(msg){
     if(!pendingMessage||pendingMessage.message!==msg)pendingMessage={id:uuid(),feedback_id:id,author_role:memberRole,message:msg};
     try{const saved=await api('panel_feedback_messages?select=id',{method:'POST',headers:{Prefer:'return=representation'},body:pendingMessage});if(!saved?.length)throw Error('Reply not verified')}catch(err){if(!valid(token))return;const exists=await api('panel_feedback_messages?id=eq.'+encodeURIComponent(pendingMessage.id)+'&select=id');if(!exists?.length)throw err}
     if(!valid(token))return;reply.value='';pendingMessage=null;
    }
    if(changes){const saved=await api('panel_feedback?id=eq.'+encodeURIComponent(id)+'&select=id,status,priority',{method:'PATCH',headers:{Prefer:'return=representation'},body:requested});if(!saved?.length)throw Error(t('Durum güncellemesi teyit edilemedi.','Status update was not verified.'))}
    if(valid(token)){busyState(false);void showDetail(id)}
   }catch(e){if(valid(token))notice.replaceChildren(error(t('Güncelleme tamamlanamadı. Gönderilen yanıt varsa kaydedilmiş olabilir; yeniden açarak kontrol edin.','Update could not be completed. A sent reply may already be saved; reopen to check.')))}
   finally{if(valid(token))busyState(false)}
  });
  setBody(bar,info,thread,form);
 }catch(e){if(valid(token))setBody(bar,error(t('Bildirim yüklenemedi.','Could not load report.')),btn(t('Tekrar dene','Retry'),()=>void showDetail(id)))}
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-feedback-open]');if(!b)return;e.preventDefault();open(b.dataset.feedbackOpen==='list'?'list':'new')});
window.BKFeedback={open,clear,currentContext};
})();