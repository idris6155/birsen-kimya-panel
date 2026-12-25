/* Authenticated SMTP client. Passwords remain exclusively in server secrets. */
(()=>{
 'use strict';
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const guid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
 const email=v=>String(v||'').trim().toLowerCase();
 const validEmail=v=>v.length<=254&&/^[A-Za-z0-9.!#$%&'*+/=?^_{}|~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(v)&&!v.includes('..');
 const allowed=()=>!!session?.user?.id&&['admin','editor'].includes(memberRole);
 const uid=()=>session?.user?.id||'';
 let connection=null,sending=false,dialog=null;
 const E=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x};
 const B=(txt,fn,cls='btn')=>{const x=E('button',txt,cls);x.type='button';x.onclick=()=>{try{Promise.resolve(fn()).catch(e=>toast(String(e.message||e)))}catch(e){toast(String(e.message||e))}};return x};
 function close(){const x=dialog;dialog=null;if(x?.open)x.close();x?.remove()}
 function disconnect(){connection=null}
 function clear(){disconnect();close()}
 function current(){const c=connection;if(!allowed()||!c||c.owner!==uid()){connection=null;return null}return c}
 function status(){const c=current();return {connected:!!c?.configured,configured:!!c?.configured,tested:!!c?.tested,email:c?.email||email(session?.user?.email),checked:!!c}}
 const errors={
  NOT_CONFIGURED:['Posta parolası sunucu tarafında henüz tanımlanmadı. Ayarlar → E-posta bağlantısı bölümüne bakın.','SMTP password is not configured on the server. See Settings → Email connection.'],
  SMTP_AUTH:['SMTP kimlik doğrulaması başarısız. Yetkili kişi sunucudaki gizli ayarı kontrol etmeli.','SMTP authentication failed. Check the server-side secret.'],
  SMTP_AUTH_METHOD:['Sunucu desteklenen güvenli SMTP kimlik doğrulama yöntemini sunmadı.','The server did not offer a supported SMTP authentication method.'],
  SMTP_TLS:['Posta sunucusuna TLS bağlantısı kurulamadı. Sertifika veya ağ erişimi kontrol edilmeli.','TLS connection failed. Check the certificate and network access.'],
  SMTP_TIMEOUT:['Posta sunucusu zamanında yanıt vermedi.','The mail server did not respond in time.'],
  INVALID_BCC:['Gizli alıcıları kontrol edin.','Check blind copy recipients.'],
  SMTP_BCC:['Gizli alıcı reddedildi. İleti gönderilmedi.','Blind recipient rejected. Message not sent.'],
  INVALID_CC:['CC adreslerini kontrol edin. En fazla 20 ek adres girilebilir.','Check the CC addresses. Up to 20 additional addresses are allowed.'],
  SMTP_CC:['Posta sunucusu CC adreslerinden birini kabul etmedi. E-posta gönderilmedi.','The mail server rejected one of the CC addresses. The email was not sent.'],
  SMTP_RECIPIENT:['Posta sunucusu alıcıyı kabul etmedi.','The mail server rejected the recipient.'],
  SMTP_SENDER:['Posta sunucusu göndereni kabul etmedi.','The mail server rejected the sender.'],
  SMTP_REJECTED:['Posta sunucusu e-postayı reddetti.','The mail server rejected the message.'],
  RATE_LIMIT:['Gönderim sınırına ulaşıldı. Daha sonra tekrar deneyin.','Mail rate limit reached. Try again later.'],
  BUSY:['Bu hesapla başka bir gönderim sürüyor.','Another send is in progress for this account.'],
  UNAUTHORIZED:['Panel oturumu sona erdi.','Panel session expired.'],
  FORBIDDEN:['E-posta gönderim yetkisi yok.','Mail sending is not authorized.'],
  SIGNATURE_NOT_CONFIGURED:['E-posta imzası hazır değil. Yetkili kişiye bildirin.','Email signature is not configured. Contact the administrator.'],
  SIGNATURE_UNAVAILABLE:['İmza sunucusu güncel değil.','The signature server is out of date.'],
  INVALID_MESSAGE:['Alıcı, konu veya e-posta metni geçersiz.','Invalid recipient, subject or message.']
 };
 function fail(text,definite=false){const e=Error(text);e.definite=definite;return e}
 const unknown=()=>tr('Gönderim sonucu belirsiz. Posta sunucusu kayıtlarını kontrol edin; tekrar göndermeyin.','Send result unknown. Check mail-server logs; do not resend.');
 async function call(action,fields={}){
  if(!allowed())throw fail(tr('Yetki yok.','Access denied.'),true);
  const owner=uid();let token;try{token=await refreshSession()}catch{throw fail(tr('Oturumu yenileyin.','Refresh your session.'),true)}
  if(!allowed()||uid()!==owner)throw fail(tr('Oturum değişti.','Session changed.'),true);
  let response;
  try{response=await fetch(API_URL+'/functions/v1/birsen-smtp',{method:'POST',headers:{apikey:API_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,...fields}),cache:'no-store',signal:AbortSignal.timeout(45000)})}catch{throw fail(action==='send'?unknown():tr('SMTP bağlantı servisine ulaşılamadı.','Could not reach SMTP service.'),action!=='send')}
  const v=await response.json().catch(()=>null);
  if(!allowed()||uid()!==owner)throw fail(action==='send'?unknown():tr('Oturum değişti.','Session changed.'),action!=='send');
  if(!response.ok||!v?.ok){const known=errors[v?.code],definite=action!=='send'||v?.definite===true;throw fail(!definite?unknown():known?tr(...known):tr('SMTP işlemi başarısız (','SMTP operation failed (')+(v?.code||response.status)+').',definite)}
  return v
 }
 let checking=null;
 function check(){
  const owner=uid();
  if(checking?.owner===owner)return checking.pending;
  const pending=loadConnection().finally(()=>{if(checking?.pending===pending)checking=null});
  checking={owner,pending};return pending
 }
 async function loadConnection(){
  const owner=uid(),previous=current(),v=await call('status');if(!allowed()||uid()!==owner)throw fail(tr('Oturum değişti.','Session changed.'),true);
  if(email(v.email)!==email(session.user.email))throw fail(tr('Gönderen hesabı eşleşmedi.','Sender account mismatch.'),true);
  connection={owner,checkedAt:Date.now(),email:v.email,configured:v.configured===true,signatureVersion:v.signatureVersion===1,rfqSignatureEnabled:v.rfqSignatureEnabled===true,secretName:v.secretName,tested:!!previous?.tested&&v.configured===true};return connection
 }
 async function ensureReady(){const c=await requireConnection();return c.configured}
 async function checkMembership(owner){
  if(!allowed()||uid()!==owner)throw fail(tr('Panel oturumu değişti.','Panel session changed.'),true);
  const a=await api('panel_members?select=user_id,active,role&user_id=eq.'+encodeURIComponent(owner));
  if(!allowed()||uid()!==owner||!a?.some(m=>m.user_id===owner&&m.active&&['admin','editor'].includes(m.role)))throw fail(tr('E-posta gönderim yetkisi bulunamadı.','Mail sending permission is unavailable.'),true);
 }
 async function connect(){const c=await check();if(!c.configured)throw fail(tr(...errors.NOT_CONFIGURED),true);await call('test');if(current()===c)c.tested=true;return true}
 function message(to,subject,body){
  const recipient=email(to),sub=String(subject||'').trim(),text=String(body||'').trim();
  if(!validEmail(recipient)||!sub||sub.length>250||/[\r\n]/.test(sub)||!text||text.length>30000)throw Error(tr('Alıcı, konu veya e-posta metni geçersiz.','Invalid recipient, subject or email body.'));
  return {message:{subject:sub,body:{contentType:'Text',content:text},toRecipients:[{emailAddress:{address:recipient}}]},saveToSentItems:true};
 }
 async function requireConnection(requireSignature=false){const cached=current();const c=cached?.configured&&Date.now()-cached.checkedAt<300000&&(!requireSignature||cached.signatureVersion)?cached:await check();if(!c.configured)throw fail(tr(...errors.NOT_CONFIGURED),true);if(requireSignature&&!c.signatureVersion)throw fail(tr(...errors.SIGNATURE_UNAVAILABLE),true);return c}
 async function smtpSend(c,payload,ccOptions=false,signatureMode=''){if(current()!==c)throw fail(tr('Bağlantı değişti.','Mail connection changed.'),true);
  const m=payload.message,v=await call('send',{recipient:m.toRecipients[0].emailAddress.address,subject:m.subject,body:m.body.content,...(signatureMode==='rfq'?{signature:'rfq'}:{}),copyBekir:ccOptions===true||ccOptions?.copyBekir===true,cc:ccOptions?.addresses||[],bcc:ccOptions?.bcc||[]});
  if(v.accepted!==true||email(v.mailbox)!==email(c.email)||(signatureMode==='rfq'&&v.signatureApplied!==c.rfqSignatureEnabled))throw fail(unknown(),false);c.tested=true;return v
 }
 async function send(to,subject,body,options=false,signatureMode=''){
  if(sending)throw fail(tr('Başka bir gönderim sürüyor.','Another send is in progress.'),true);
  const payload=message(to,subject,body);sending=true;try{const c=await requireConnection(signatureMode==='rfq');return await smtpSend(c,payload,options,signatureMode)}finally{sending=false}
 }
 const requestPath='panel_freight_requests';
 const attemptInfo=r=>r?.payload?.bkGraphSendAttempt;
 async function sendRequest(id,expected,ccOptions=false){
  if(!guid(id)||sending)throw Error(tr('Geçersiz talep veya gönderim sürüyor.','Invalid request or send in progress.'));
  const owner=uid();sending=true;let claimed=null,accepted=false;
  try{const c=await requireConnection(expected.signatureMode==='rfq');
   await checkMembership(owner);if(current()!==c)throw Error(tr('Outlook bağlantısı değişti.','Outlook connection changed.'));
   const rows=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&select=*'),r=rows?.[0];
   if(!r||r.payload?.bkTrashedAt||r.status!=='prepared'||attemptInfo(r)||!r.updated_at)throw Error(tr('Talep artık gönderime hazır değil veya önceki gönderim teyit bekliyor. Geçmişi yenileyin.','Request is no longer ready or a previous attempt needs review. Refresh history.'));
   const p=r.payload;if(p.recipient!==expected.recipient||p.subject!==expected.subject||p.body!==expected.body||p.signatureMode!==expected.signatureMode)throw Error(tr('Talep değişti. Yeniden açın.','Request changed. Reopen it.'));
   const payload=message(p.recipient,p.subject,p.body),attempt={id:crypto.randomUUID(),at:new Date().toISOString(),owner};
   const path=requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=*';
   const locked=await api(path,{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload:{...p,bkGraphSendAttempt:attempt}}});
   claimed=locked?.[0];if(!claimed||attemptInfo(claimed)?.id!==attempt.id)throw Error(tr('Talep başka bir kullanıcı tarafından değiştirildi.','Request was changed by another user.'));
   const result=await smtpSend(c,payload,ccOptions,p.signatureMode);accepted=true;
   if(!allowed()||uid()!==owner)throw Error(tr('SMTP sunucusu gönderimi kabul etti; panel oturumu değişti. Posta sunucusu kayıtlarını kontrol edin.','SMTP server accepted the email but panel session changed. Check mail-server logs.'));
   const out=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(claimed.updated_at)+'&select=*',{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:'sent',payload:{...claimed.payload,bkGraphSendAttempt:null,bkGraphAcceptedAt:result.acceptedAt,bkGraphSender:result.mailbox,bkSmtpCc:result.cc||[],bkSmtpBccCount:result.bccCount||0,bkSmtpMessageId:result.messageId,bkMailTransport:'smtp'}}});
   if(!out?.length)throw Error(tr('SMTP sunucusu gönderimi kabul etti ancak talep durumu kaydedilemedi. Tekrar göndermeyin.','SMTP server accepted the email but request status could not be saved. Do not resend.'));
   return result;
  }catch(e){
   if(accepted)throw Error(tr('SMTP sunucusu gönderimi kabul etti; panel durumu teyit edilemedi. Tekrar göndermeyin, posta sunucusu kayıtlarını kontrol edin.','SMTP server accepted the email; panel status could not be verified. Do not resend; check mail-server logs.'));
   if(claimed&&e.definite&&!accepted&&allowed()&&uid()===owner){try{await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(claimed.updated_at),{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload:{...claimed.payload,bkGraphSendAttempt:null}}})}catch{}}
   throw e
  }finally{sending=false}
 }
 async function clearRequestAttempt(id){
  if(!allowed()||sending||!guid(id))return false;
  const owner=uid(),rows=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&select=*'),r=rows?.[0];if(!r||r.status!=='prepared'||!attemptInfo(r))return false;
  if(Date.now()-Date.parse(attemptInfo(r).at)<180000)throw Error(tr('Gönderim hâlâ sürüyor olabilir. Önce üç dakika geçmesini bekleyin.','A send may still be in progress. Wait at least three minutes.'));
  if(!await panelConfirm(tr('Posta sunucusu kayıtlarını kontrol ettiniz ve bu e-postanın gönderilmediğinden emin misiniz? İşaret kaldırılırsa yeniden gönderebilirsiniz.','Have you checked the mail-server logs and confirmed this message was not sent? Clearing the marker permits another send.'),{title:tr('Gönderim teyidi','Send verification'),accept:tr('Gönderilmedi, işareti kaldır','Not sent, clear marker'),danger:true})||!allowed()||uid()!==owner)return false;
  const out=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=id',{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload:{...r.payload,bkGraphSendAttempt:null}}});return !!out?.length
 }
 function shell(title){
  if(!allowed()||dialog||document.querySelector('dialog[open]'))return null;
  const d=E('dialog',undefined,'bk-ops-dialog bk-outlook-dialog'),head=E('header',undefined,'bk-feedback-head'),body=E('div',undefined,'bk-feedback-body'),x=B('×',close,'btn bk-modal-close');x.setAttribute('aria-label',tr('Kapat','Close'));head.append(E('h2',title),x);d.append(head,body);document.body.append(d);dialog=d;d.addEventListener('close',()=>{if(dialog===d)close()});d.addEventListener('cancel',e=>{e.preventDefault();close()});d.showModal();return body
 }
 function field(label,input){const l=E('label',undefined,'bk-feedback-field');l.append(E('span',label),input);return l}
 function input(value='',type='text'){const x=E('input');x.type=type;x.value=value;x.autocomplete='off';return x}
 function settings(){
  const body=shell(tr('E-posta bağlantısı · SMTP','Email connection · SMTP'));if(!body)return;
  const msg=E('p',tr('Bağlantı bilgileri alınıyor…','Checking connection settings…'),'bk-ops-note'),secret=E('code','—'),sender=input(email(session?.user?.email));sender.readOnly=true;
  const guide=E('ol');for(const text of [tr('Supabase Edge Functions → Secrets bölümünü açın.','Open Supabase Edge Functions → Secrets.'),tr('Aşağıdaki gizli ayar adıyla yeni bir kayıt oluşturun. Değer kısmına yalnızca kendi posta hesabınızın mevcut parolasını yazın.','Create a secret using the name below. Enter only your own mailbox password as its value.'),tr('Kaydettikten sonra bu ekranda SMTP girişini test edin. Parola panele veya GitHub’a yazılmaz.','Save, then test SMTP sign-in here. The password is never entered into the panel or GitHub.')])guide.append(E('li',text));
  const dashboard=E('a',tr('Güvenli parola ayarını aç','Open secure secret settings'),'btn');dashboard.href='https://supabase.com/dashboard/project/spiqmkezfromczckzgjj/functions/secrets';dashboard.target='_blank';dashboard.rel='noopener noreferrer';
  const paint=()=>{const c=current();if(c){secret.textContent=c.secretName||'—';msg.textContent=c.tested?tr('SMTP kimlik doğrulaması başarılı.','SMTP authentication successful.'):c.configured?tr('Sunucuda parola tanımlı. SMTP girişini test edebilirsiniz.','Server secret configured. You can test SMTP login.'):tr('Sunucuda parola henüz tanımlı değil.','Server secret is not configured yet.')}else msg.textContent=tr('Bağlantı henüz kontrol edilmedi.','Connection has not been checked yet.')};
  const refresh=B(tr('Durumu yenile','Refresh status'),async()=>{refresh.disabled=true;try{await check();paint()}catch(e){msg.textContent=e.message}finally{refresh.disabled=false}});
  const probe=B(tr('Sunucu bağlantısını test et','Test server connection'),async()=>{probe.disabled=true;try{await call('probe');msg.textContent=tr('465/TLS bağlantısı ve SMTP selamlaşması başarılı.','465/TLS connection and SMTP greeting successful.')}catch(e){msg.textContent=e.message}finally{probe.disabled=false}});
  const test=B(tr('SMTP girişini test et','Test SMTP login'),async()=>{test.disabled=true;try{await connect();paint();render()}catch(e){msg.textContent=e.message}finally{test.disabled=false}},'btn primary');
  const self=B(tr('Kendime test e-postası gönder','Send test email to myself'),async()=>{if(!await panelConfirm(tr('Sadece kendi posta adresinize bir bağlantı testi gönderilecek.','A single connection test will be sent only to your own mailbox.'),{title:tr('Test e-postası','Test email'),accept:tr('Gönder','Send'),cancel:tr('Vazgeç','Cancel')}))return;self.disabled=true;try{await send(sender.value,'Birsen Kimya Paneli - SMTP Test','Bu mesaj Birsen Kimya Dış Ticaret Paneli SMTP bağlantı testidir.');msg.textContent=tr('SMTP sunucusu test mesajını kabul etti. Gelen kutunuzu kontrol edin.','SMTP server accepted the test message. Check your inbox.')}catch(e){msg.textContent=e.message;if(e.definite===false)return}self.disabled=false});
  const copy=B(tr('Gizli ayar adını kopyala','Copy secret name'),()=>{if(secret.textContent==='—')return;navigator.clipboard.writeText(secret.textContent)});
  body.append(msg,field(tr('Gönderen hesabı','Sender account'),sender),E('p','mail.birsenkimya.com · 465 · SSL/TLS · SMTP AUTH','bk-ops-note'),guide,secret,copy,dashboard,refresh,probe,test,self,E('p',tr('SMTP yalnız gönderim içindir. Outlook POP hesabınız, gelen kutunuz ve klasörleriniz değişmez. Panelden gönderilen e-postalar klasik Outlook Gönderilen Öğeler klasörüne otomatik eklenmeyebilir; teslim ve belirsiz gönderimler için posta sunucusu kayıtlarını kontrol edin.','SMTP handles sending only. Your Outlook POP mailbox and folders are unchanged. Messages sent from the panel may not appear in classic Outlook Sent Items; check server logs for delivery or uncertain sends.'),'bk-ops-note'));
  void check().then(paint).catch(e=>{msg.textContent=e.message})
 }

 function parseCopies(value){
  return [...new Set(value.toLowerCase().split(/[;,\s]+/).filter(Boolean))];
 }
 const COPY_BOOK_ADMIN=()=>allowed()&&memberRole==='admin';
 const COPY_BOOK_ID='mail-copy-addressbook-v1';
 const COPY_BOOK_KIND='doc_settings';
 const COPY_FIXED='bekir.ogul@birsenkimya.com';
 const COPY_LIMIT=250;
 const copyBookState=()=>state.doc_settings?.find(r=>r?.id===COPY_BOOK_ID)||null;
 function copyBookRows(record){
  if(!record)return [];
  if(record.id!==COPY_BOOK_ID||record.version!==1||!Array.isArray(record.entries)||record.entries.length>COPY_LIMIT)throw Error(tr('Kopya rehberinin biçimi doğrulanamadı.','The copy directory format could not be verified.'));
  const ids=new Set(),addresses=new Set(),sources=new Set();
  return record.entries.map(r=>{
   if(!r||!guid(r.id)||ids.has(r.id)||typeof r.name!=='string'||r.name.length>120||typeof r.email!=='string'||r.email!==email(r.email)||!validEmail(r.email)||r.email===COPY_FIXED||addresses.has(r.email)||typeof r.sourceAddress!=='string'||(r.sourceAddress&&(!validEmail(r.sourceAddress)||r.sourceAddress!==email(r.sourceAddress)||r.sourceAddress===COPY_FIXED||sources.has(r.sourceAddress))))throw Error(tr('Kopya rehberinin bir kaydı doğrulanamadı.','A copy directory record could not be verified.'));
   ids.add(r.id);addresses.add(r.email);if(r.sourceAddress)sources.add(r.sourceAddress);return {...r};
  });
 }
 function copyBookChoices(entries=[]){
  const names=new Map([[COPY_FIXED,{addr:COPY_FIXED,name:'Bekir Oğul',kind:'fixed'}]]);
  for(const r of [...(state.contacts||[]),...(state.customers||[])]){
   if(r.deletedAt)continue;
   for(const addr of contactEmails(r.email)){
    const a=email(addr);if(validEmail(a)&&!names.has(a))names.set(a,{addr:a,name:[r.company,r.name].filter(Boolean).join(' · '),kind:'source'});
   }
  }
  const base=new Map(names);
  for(const r of entries)if(r.sourceAddress)names.delete(r.sourceAddress);
  // If a master entry later acquires an address already in the copy directory, prefer the saved label,
  // still keep one selectable address and never write to or reroute the master record.
  for(const r of entries)if(r.email!==COPY_FIXED)names.set(r.email,{addr:r.email,name:r.name,kind:'saved',entry:r});
  return {choices:[...names.values()],base};
 }
 function copyBookEdit(entries,choice,name,address){
  const n=String(name||'').trim(),a=email(address);
  if(n.length>120||!validEmail(a)||a===COPY_FIXED)throw Error(tr('Geçerli bir e-posta girin; Bekir Oğul adresi korumalıdır.','Enter a valid email; the fixed Bekir Oğul entry is protected.'));
  if(choice?.kind==='fixed')throw Error(tr('Bu sabit adres düzenlenemez.','This fixed address cannot be edited.'));
  const prior=choice?.kind==='saved'?entries.find(r=>r.id===choice.entry.id):null;
  if(choice?.kind==='saved'&&!prior)throw Error(tr('Kayıt değişti. Yeniden açın.','The record changed. Reopen it.'));
  const source=prior?.sourceAddress||(choice?.kind==='source'?choice.addr:'');
  const next={id:prior?.id||crypto.randomUUID(),name:n,email:a,sourceAddress:source};
  if(entries.some(r=>r.id!==next.id&&(r.email===a||(source&&r.sourceAddress===source)||r.sourceAddress===a)))throw Error(tr('Bu adres kopya rehberinde zaten kayıtlı.','This address already exists in the copy directory.'));
  const {base}=copyBookChoices([]);
  if(base.has(a)&&a!==source&&a!==prior?.email)throw Error(tr('Bu adres mevcut rehberde zaten var. Listeden seçin.','This address already exists in the directory. Select it instead.'));
  const result=prior?entries.map(r=>r.id===prior.id?next:r):[...entries,next];
  if(result.length>COPY_LIMIT)throw Error(tr('Kopya rehberi sınırına ulaşıldı.','The copy directory limit was reached.'));
  copyBookRows({id:COPY_BOOK_ID,version:1,entries:result});return {result,next};
 }
 async function refreshCopyBook(owner){
  if(!COPY_BOOK_ADMIN()||uid()!==owner||saveBusy)throw Error(tr('Başka bir kayıt işlemi sürüyor veya yetki yok.','Another record operation is in progress or access is denied.'));
  const r=await api('panel_records?select=kind,record_id,payload,revision&kind=eq.'+COPY_BOOK_KIND+'&record_id=eq.'+COPY_BOOK_ID);
  if(!COPY_BOOK_ADMIN()||uid()!==owner||saveBusy)throw Error(tr('Oturum değişti veya başka bir kayıt işlemi başladı.','Session changed or another record operation started.'));
  if(!Array.isArray(r)||r.length>1||(r[0]&&(r[0].record_id!==COPY_BOOK_ID||r[0].kind!==COPY_BOOK_KIND||!r[0].payload||r[0].revision==null)))throw Error(tr('Rehber kaydı teyit edilemedi.','The directory record could not be verified.'));
  const row=r[0],entries=copyBookRows(row?.payload);
  // Targeted in-memory refresh only; never redraw the mail draft or mutate any other setting.
  invalidatePanelRead();state.doc_settings=state.doc_settings.filter(x=>x.id!==COPY_BOOK_ID);
  if(row){state.doc_settings.push(row.payload);revisionMap.set(rk(COPY_BOOK_KIND,COPY_BOOK_ID),row.revision)}
  else revisionMap.delete(rk(COPY_BOOK_KIND,COPY_BOOK_ID));
  return {entries,revision:row?.revision??null,record:row?.payload||null};
 }
 function attachCopyManagement(box,picker,repaint,selected,readDraft){
  const bar=E('div',undefined,'bk-ops-buttons'),editor=E('div',undefined,'bk-copy-directory-editor'),status=E('p',undefined,'bk-ops-note'),menu=E('div',undefined,'bk-copy-directory-menu'),note=E('small',tr('Yöneticiler tarafından kaydedilen kopya adresleri sonraki taleplerde kullanılabilir. Müşteri ve forwarder asıl kayıtları değişmez.','Saved copy addresses can be reused in later requests. Customer and forwarder master records are unchanged.'));
  editor.hidden=true;menu.hidden=true;status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  editor.style.cssText='border:1px solid var(--line,#d3dbe2);padding:10px;display:grid;gap:8px;border-radius:7px';menu.style.cssText='border:1px solid var(--line,#d3dbe2);padding:6px;display:flex;gap:6px;flex-wrap:wrap;border-radius:6px';editor.style.display='none';menu.style.display='none';menu.setAttribute('role','menu');menu.setAttribute('aria-label',tr('Kopya adresi işlemleri','Copy address actions'));
  let menuOpen=false,writing=false,generation=0;
  const closeMenu=()=>{menuOpen=false;menu.hidden=true;menu.style.display='none'};
  const cancelEdit=()=>{generation++;editor.replaceChildren();editor.hidden=true;editor.style.display='none';editing=false;updateState();picker.focus()};
  let editing=false;
  const newButton=B(tr('+ Yeni adres','+ New address'),()=>openEdit(false));
  const editButton=B(tr('Seçili adresi düzenle','Edit selected address'),()=>openEdit(true));
  const menuNew=B(tr('Yeni adres','New address'),()=>openEdit(false));
  const menuEdit=B(tr('Düzenle / güncelle','Edit / update'),()=>openEdit(true));
  for(const b of [menuNew,menuEdit])b.setAttribute('role','menuitem');
  menu.append(menuNew,menuEdit);bar.append(newButton,editButton);
  function updateState(){
   const can=COPY_BOOK_ADMIN(),canEdit=can&&!!selected()&&selected().kind!=='fixed';
   newButton.disabled=!can||writing||editing;editButton.disabled=!canEdit||writing||editing;
   menuNew.disabled=newButton.disabled;menuEdit.disabled=editButton.disabled;
   if(!can||editing)closeMenu();
  }
  function showMenu(e){
   if(!COPY_BOOK_ADMIN()||writing||editing)return;
   e.preventDefault();e.stopPropagation();updateState();menuOpen=true;menu.hidden=false;menu.style.display='flex';(menuNew.disabled?menuEdit:menuNew).focus();
  }
  picker.addEventListener('contextmenu',showMenu);
  picker.addEventListener('keydown',e=>{if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))showMenu(e)});
  menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu();picker.focus()}else if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const list=[menuNew,menuEdit].filter(b=>!b.disabled);list[(list.indexOf(document.activeElement)+1)%list.length]?.focus()}});
  menu.addEventListener('focusout',e=>{if(menuOpen&&!menu.contains(e.relatedTarget))closeMenu()});
  picker.addEventListener('change',updateState);
  async function openEdit(edit){
   if(!COPY_BOOK_ADMIN()||writing||editing)return;
   const owner=uid(),wanted=edit?selected():null;if(edit&&(!wanted||wanted.kind==='fixed'))return;
   closeMenu();editing=true;updateState();const token=++generation;
   editor.hidden=false;editor.style.display='grid';editor.replaceChildren(E('p',tr('Kopya rehberi yükleniyor…','Loading copy directory…'),'bk-ops-note'),B(tr('Vazgeç','Cancel'),cancelEdit));
   const live=()=>box.isConnected&&uid()===owner&&COPY_BOOK_ADMIN()&&token===generation;
   let snapshot;
   try{snapshot=await refreshCopyBook(owner);if(!live())return;repaint(picker.value)}catch(e){if(live())editor.replaceChildren(E('p',String(e.message||e),'bk-ops-note'),B(tr('Vazgeç','Cancel'),cancelEdit));return}
   const options=copyBookChoices(snapshot.entries).choices;
   const choice=wanted?(wanted.kind==='saved'?options.find(x=>x.kind==='saved'&&x.entry.id===wanted.entry.id):options.find(x=>x.addr===wanted.addr&&x.kind==='source')):null;
   if(wanted&&!choice){editor.replaceChildren(E('p',tr('Seçilen adres değişti. Yeniden seçin.','The selected address changed. Select it again.'),'bk-ops-note'),B(tr('Vazgeç','Cancel'),cancelEdit));return}
   const n=input(choice?.name||''),a=input(choice?.addr||'','email'),msg=E('p',undefined,'bk-ops-note');n.maxLength=120;a.maxLength=254;a.required=true;msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');
   const cancel=B(tr('Vazgeç','Cancel'),cancelEdit);
   const save=B(tr('Adres kaydet','Save address'),async()=>{
    if(writing||!live())return;
    if(!a.reportValidity())return;
    let next;
    try{next=copyBookEdit(snapshot.entries,choice,n.value,a.value)}catch(e){msg.textContent=e.message;return}
    if(saveBusy){msg.textContent=tr('Başka bir işlem sürüyor.','Another record operation is in progress.');return}
    if((revisionMap.get(rk(COPY_BOOK_KIND,COPY_BOOK_ID))??null)!==snapshot.revision){msg.textContent=tr('Rehber değişti. Vazgeçip yeniden açın.','The directory changed. Cancel and reopen.');return}
    writing=true;saveBusy=true;save.disabled=true;cancel.disabled=true;n.disabled=true;a.disabled=true;updateState();
    try{
     await saveRecord(COPY_BOOK_KIND,{...(snapshot.record||{}),id:COPY_BOOK_ID,version:1,entries:next.result},snapshot.revision===null,snapshot.revision);
     if(!live())return;
     const changed=choice&&choice.addr!==next.next.email&&readDraft().includes(choice.addr);
     status.textContent=tr('Adres kopya rehberine kaydedildi. + CC veya + BCC ile ekleyebilirsiniz.','Address saved in the copy directory. Use + CC or + BCC to add it.')+(changed?' '+tr('Taslakta bulunan eski adres otomatik değiştirilmedi; isterseniz elle güncelleyin.','An old address in this draft was not automatically changed; update it manually if wanted.'):'');
     repaint(next.next.email);cancelEdit();
    }catch(e){if(live())msg.textContent=String(e.message||e)}
    finally{writing=false;saveBusy=false;if(live()){save.disabled=false;cancel.disabled=false;n.disabled=false;a.disabled=false}updateState()}
   },'btn primary');
   editor.replaceChildren(E('strong',edit?tr('Kopya rehberindeki adresi düzenle','Edit the copy directory address'):tr('Yeni kopya adresi','New copy address')),field(tr('Ad / şirket (isteğe bağlı)','Name / company (optional)'),n),field(tr('E-posta adresi','Email address'),a),E('small',choice?.kind==='source'?tr('Bu değişiklik yalnızca CC/BCC rehberinde geçerli olur; kaynak müşteri/forwarder kaydı ve bu taslak değişmez.','This change applies only to the CC/BCC directory; the master contact and this draft remain unchanged.'):tr('Adres kaydedilir, hiçbir ileti gönderilmez ve taslağa otomatik eklenmez.','The address is saved. No message is sent and it is not automatically added to the draft.')),msg,save,cancel);
   a.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save.click()}});
   n.focus();
  }
  box.append(bar,menu,editor,status,note);updateState();return updateState;
 }
 function copyOptions(container,batch=false){
  const box=E('fieldset',undefined,'bk-rfq-cc');
  box.style.cssText='width:100%;min-width:0;display:grid;gap:9px;grid-column:1/-1;flex-basis:100%';
  box.append(E('legend',tr('Bilgi ve gizli alıcılar','Copy recipients')));
  const picker=E('select'),tools=E('div',undefined,'bk-ops-buttons');
  picker.setAttribute('aria-label',tr('E-posta rehberi','Email directory'));
  picker.style.cssText='min-width:0;max-width:100%;width:100%';
  let currentChoices=[],onChoices=()=>{};
  function repaint(preferred=''){
   let entries=[];try{entries=copyBookRows(copyBookState())}catch{entries=[]}
   currentChoices=copyBookChoices(entries).choices;
   picker.replaceChildren();
   for(const q of currentChoices)picker.append(new Option((q.name?q.name+' · ':'')+q.addr+(q.kind==='saved'?' · '+tr('Kopya rehberi','Copy directory'):''),q.addr));
   if(currentChoices.some(q=>q.addr===preferred))picker.value=preferred;
   onChoices();
  }
  repaint();
  const cc=input(),bcc=input(),preview=E('div',undefined,'bk-rfq-cc-preview');
  preview.setAttribute('aria-live','polite');
  function paint(){
   preview.replaceChildren();
   for(const x of [cc,bcc]){
    const list=parseCopies(x.value);
    x.setCustomValidity(list.length>20?tr('Her alana en fazla 20 adres ekleyin.','Maximum 20 addresses per field.'):list.some(a=>!validEmail(a))?tr('E-posta adresini kontrol edin.','Check the email address.'):'');
    for(const addr of list){
     const chip=B((x===cc?'CC · ':'BCC · ')+addr+' ×',()=>{x.value=list.filter(a=>a!==addr).join(', ');paint()},'btn bk-rfq-cc-chip');
     chip.style.cssText='white-space:normal;overflow-wrap:anywhere;max-width:100%';
     chip.title=tr('Alıcıyı çıkar','Remove recipient');
     if(!validEmail(addr))chip.classList.add('is-invalid');
     preview.append(chip);
    }
   }
   if(parseCopies(cc.value).some(a=>parseCopies(bcc.value).includes(a)))bcc.setCustomValidity(tr('Bir adres hem CC hem BCC olamaz.','A recipient cannot be both CC and BCC.'));
  }
  for(const x of [cc,bcc]){
   x.inputMode='email';x.maxLength=5120;x.placeholder='ornek@firma.com, diger@firma.com';
   x.addEventListener('input',paint);
   tools.append(B(x===cc?'+ CC':'+ BCC',()=>{
    const other=x===cc?bcc:cc;
    other.value=parseCopies(other.value).filter(a=>a!==picker.value).join(', ');
    x.value=[...new Set([...parseCopies(x.value),picker.value])].join(', ');paint()
   }));
  }
  box.append(picker);
  onChoices=attachCopyManagement(box,picker,repaint,()=>currentChoices.find(q=>q.addr===picker.value),()=>[...parseCopies(cc.value),...parseCopies(bcc.value)]);
  box.append(tools,field('CC',cc),field(tr('BCC · Gizli alıcı','BCC · Blind copy'),bcc),preview,
   E('small',tr('Adresleri virgülle ayırın. Kaydedilen adresi seçip + CC veya + BCC ile ekleyin.','Separate addresses with commas. Select a saved address and use + CC or + BCC to add it.')));
  if(batch)box.append(E('small',tr('Bu alıcılar her firmanın ayrı e-postasına eklenir.','Copies apply to each separate email.')));
  container.append(box);
  const read=(to=[])=>{
   paint();
   const primary=[to].flat().map(email),addresses=parseCopies(cc.value),blind=parseCopies(bcc.value);
   for(const x of [cc,bcc]){
    if(parseCopies(x.value).some(a=>primary.includes(a)))x.setCustomValidity(tr('Ana alıcıyı kopya listesinden çıkarın.','Remove primary recipients from the copy list.'));
    if(!x.reportValidity()){x.focus();return null}
   }
   return {addresses,bcc:blind};
  };
  read.fill=opts=>{cc.value=(opts?.addresses||[]).join(', ');bcc.value=(opts?.bcc||[]).join(', ');paint()};
  return read;
 }
 function draftUrl(url,opts){
  if(!opts)return '';
  for(const [k,a] of [['cc',opts.addresses],['bcc',opts.bcc]])if(a?.length)url+='&'+k+'='+encodeURIComponent(a.join(url.startsWith('mailto:')?',':';'));
  if(url.length>7000){toast(tr('Taslak bağlantısı çok uzun.','Draft link too long.'));return ''}
  return url;
 }
 function alternatives(...items){
  const fold=E('details',undefined,'bk-send-more'),row=E('div',undefined,'bk-ops-buttons');
  fold.append(E('summary',tr('Diğer seçenekler','Other options')),row);
  for(const x of items){x.classList.remove('primary');row.append(x)}
  return row;
 }
 function bindDraft(link,read,to){
  if(!read)return;
  const base=link.href;
  link.addEventListener('click',e=>{
   const href=draftUrl(base,read(to));
   if(!href)e.preventDefault();else link.href=href;
   setTimeout(()=>{link.href=base},0);
  });
 }
 function compose(to=''){
  const body=shell(tr('E-posta gönder','Send email'));if(!body)return;
  const recipient=input(to,'email'),subject=input(),text=E('textarea'),msg=E('p',undefined,'bk-ops-note');subject.maxLength=250;text.rows=9;text.maxLength=30000;
  const c=status();msg.textContent=tr('Gönderen: ','From: ')+c.email;
  const holder=E('div'),read=copyOptions(holder);
  const go=B(tr('Panelden gönder','Send from panel'),async()=>{const opts=read(recipient.value);if(!opts)return;go.disabled=true;try{await send(recipient.value,subject.value,text.value,opts);close();toast(tr('SMTP sunucusu gönderimi kabul etti. Teslimat ayrıca teyit edilmelidir.','SMTP server accepted the send. Delivery must be verified separately.'))}catch(e){msg.textContent=e.message;if(e.definite===false||/belirsiz|unknown/i.test(e.message))return;go.disabled=false}},'btn primary bk-rfq-send');go.disabled=false;
  body.append(field(tr('Alıcı','To'),recipient),holder,field(tr('Konu','Subject'),subject),field(tr('Metin','Message'),text),msg,go,B(tr('E-posta bağlantısı','Email connection'),()=>{close();settings()}))
 }
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bk-outlook-settings],[data-bk-mail-recipient]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(!allowed())return;if(b.hasAttribute('data-bk-outlook-settings'))settings();else compose(b.dataset.bkMailRecipient)},true);
 async function signaturePreview(){const v=await call('signature-preview');return v.enabled===true?{lines:v.lines,logoBase64:v.logoBase64,fragmentHtml:v.fragmentHtml}:null}
 window.BKOutlook={signaturePreview,alternatives,copyOptions,draftUrl,bindDraft,status,settings,compose,connect,ensureReady,send,sendRequest,clearRequestAttempt,attemptInfo,clear,message};
})();

