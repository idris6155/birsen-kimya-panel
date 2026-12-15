/* Microsoft Graph delegated sending, no SMTP password, no token persistence. */
(()=>{
 'use strict';
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const scope='https://graph.microsoft.com/User.Read https://graph.microsoft.com/Mail.Send';
 const guid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
 const email=v=>String(v||'').trim().toLowerCase();
 const validEmail=v=>v.length<=254&&/^[^\s@<>,;]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(v);
 const allowed=()=>!!session?.user?.id&&['admin','editor'].includes(memberRole);
 const uid=()=>session?.user?.id||'';
 const confKey=()=> 'bk-outlook-config-v1:'+uid();
 const callback=()=>new URL('outlook-callback.html',location.href).href;
 function config(){if(!allowed())return null;try{const c=JSON.parse(localStorage.getItem(confKey())||'null');return c&&guid(c.clientId)&&guid(c.tenantId)?c:null}catch{return null}}
 let connection=null,authAttempt=null,sending=false,dialog=null;
 const E=(tag,txt,cls)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;return x};
 const B=(txt,fn,cls='btn')=>{const x=E('button',txt,cls);x.type='button';x.onclick=()=>{try{Promise.resolve(fn()).catch(e=>toast(String(e.message||e)))}catch(e){toast(String(e.message||e))}};return x};
 function close(){const x=dialog;dialog=null;if(x?.open)x.close();x?.remove()}
 function disconnect(){connection=null;if(authAttempt){authAttempt.cancel();authAttempt=null}}
 function clear(){disconnect();close()}
 function current(){const c=connection;if(!allowed()||!c||c.owner!==uid()||c.expires<=Date.now()+30000){connection=null;return null}return c}
 function status(){const c=current();return c?{connected:true,email:c.email,expires:c.expires}:{connected:false,configured:!!config()}}
 const endpoint=(tenant,path)=>'https://login.microsoftonline.com/'+tenant+'/oauth2/v2.0/'+path;
 function bytes64(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
 function random(){return bytes64(crypto.getRandomValues(new Uint8Array(32)))}
 async function checkMembership(owner){
  if(!allowed()||uid()!==owner)throw Error(tr('Panel oturumu değişti.','Panel session changed.'));
  const a=await api('panel_members?select=user_id,active,role&user_id=eq.'+encodeURIComponent(owner));
  if(!allowed()||uid()!==owner||!a?.some(m=>m.user_id===owner&&m.active&&['admin','editor'].includes(m.role)))throw Error(tr('E-posta gönderim yetkisi bulunamadı.','Mail sending permission is unavailable.'));
 }
 async function connect(c=config(),onStatus=()=>{}){
  if(!allowed()||!c||!guid(c.clientId)||!guid(c.tenantId))throw Error(tr('Önce Microsoft uygulama ve kiracı kimliklerini girin.','Enter Microsoft application and tenant IDs first.'));
  if(!window.isSecureContext||!crypto.subtle||typeof BroadcastChannel!=='function')throw Error(tr('Güvenli HTTPS ve güncel tarayıcı gerekli.','HTTPS and a current browser are required.'));
  if(sending)throw Error(tr('Gönderim sürüyor.','Sending is in progress.'));
  disconnect();
  const owner=uid(),expected=email(session.user.email),state=random(),verifier=random();
  if(!validEmail(expected))throw Error(tr('Panel hesabının e-posta adresi geçersiz.','Panel account email is invalid.'));
  const popup=window.open('about:blank','_blank','popup,width=540,height=680');
  if(!popup)throw Error(tr('Tarayıcı açılır pencereyi engelledi. Microsoft girişine izin verin.','Allow the Microsoft sign-in popup.'));
  try{popup.opener=null}catch{}
  const channel=new BroadcastChannel('bk-outlook-auth:'+state);
  let resolve,reject,timeout,finished=false;
  const result=new Promise((res,rej)=>{resolve=res;reject=rej});result.catch(()=>{});
  const finish=(err,value)=>{if(finished)return;finished=true;clearTimeout(timeout);channel.close();try{popup.close()}catch{}if(err)reject(err);else resolve(value)};
  const attempt={cancel:()=>finish(Error(tr('Microsoft bağlantısı iptal edildi.','Microsoft connection cancelled.')))};authAttempt=attempt;
  channel.onmessage=ev=>{const v=ev.data;if(v?.state!==state)return;if(v.error||typeof v.code!=='string'||!v.code||v.code.length>8192)finish(Error(tr('Microsoft giriş veya izin işlemi tamamlanmadı.','Microsoft sign-in or consent was not completed.')));else finish(null,v.code)};
  timeout=setTimeout(()=>finish(Error(tr('Microsoft giriş süresi doldu.','Microsoft sign-in timed out.'))),180000);
  onStatus(tr('Microsoft giriş penceresinde hesabınızı seçin.','Choose your account in the Microsoft sign-in window.'));
  try{
   const challenge=bytes64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
   if(authAttempt!==attempt||uid()!==owner)throw Error(tr('Oturum değişti.','Session changed.'));
   const redirect=callback(),params=new URLSearchParams({client_id:c.clientId,response_type:'code',redirect_uri:redirect,response_mode:'query',scope,state,code_challenge:challenge,code_challenge_method:'S256',login_hint:expected,prompt:'select_account'});
   popup.location.replace(endpoint(c.tenantId,'authorize')+'?'+params);
   const code=await result;
   if(authAttempt!==attempt||uid()!==owner)throw Error(tr('Oturum değişti.','Session changed.'));
   onStatus(tr('Microsoft bağlantısı doğrulanıyor…','Verifying Microsoft connection…'));
   const tokenResp=await fetch(endpoint(c.tenantId,'token'),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.clientId,grant_type:'authorization_code',code,redirect_uri:redirect,code_verifier:verifier,scope}),cache:'no-store'});
   const token=await tokenResp.json().catch(()=>({}));if(!tokenResp.ok||typeof token.access_token!=='string'||!Number.isFinite(Number(token.expires_in))||Number(token.expires_in)<=60)throw Error(tr('Microsoft izinleri veya SPA yönlendirme ayarı doğrulanamadı.','Check Microsoft permissions and SPA redirect configuration.'));
   const scopes=String(token.scope||'').toLowerCase().split(/\s+/);if(!scopes.some(s=>s.endsWith('mail.send'))||!scopes.some(s=>s.endsWith('user.read')))throw Error(tr('Mail.Send ve User.Read izinleri gerekli.','Mail.Send and User.Read permissions are required.'));
   const me=await fetch('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName,displayName',{headers:{Authorization:'Bearer '+token.access_token},cache:'no-store'});
   const who=await me.json().catch(()=>({}));
   if(!me.ok||![email(who.mail),email(who.userPrincipalName)].includes(expected))throw Error(tr('Microsoft hesabı paneldeki e-posta adresiyle eşleşmiyor. Doğru hesabı bağlayın.','Microsoft account must match the panel account email.'));
   await checkMembership(owner);if(authAttempt!==attempt||uid()!==owner)throw Error(tr('Oturum değişti.','Session changed.'));
   connection={owner,email:email(who.mail)||email(who.userPrincipalName),token:token.access_token,expires:Date.now()+Math.min(Number(token.expires_in),3600)*1000};
   onStatus(tr('Bağlı: ','Connected: ')+connection.email);return true;
  }catch(e){finish(e);result.catch(()=>{});throw e}
  finally{if(authAttempt===attempt)authAttempt=null}
 }
 function message(to,subject,body){
  const recipient=email(to),sub=String(subject||'').trim(),text=String(body||'').trim();
  if(!validEmail(recipient)||!sub||sub.length>250||/[\r\n]/.test(sub)||!text||text.length>30000)throw Error(tr('Alıcı, konu veya e-posta metni geçersiz.','Invalid recipient, subject or email body.'));
  return {message:{subject:sub,body:{contentType:'Text',content:text},toRecipients:[{emailAddress:{address:recipient}}]},saveToSentItems:true};
 }
 function requireConnection(){const c=current();if(!c)throw Error(tr('Önce Ayarlar → Outlook bağlantısı üzerinden kendi hesabınızı bağlayın.','First connect your account in Settings → Outlook connection.'));return c}
 function fail(text,definite=false){const e=Error(text);e.definite=definite;return e}
 async function graphSend(c,payload){
  if(current()!==c)throw fail(tr('Outlook bağlantısı sona erdi. Yeniden bağlanın.','Outlook connection expired. Reconnect.'),true);
  let res;
  try{res=await fetch('https://graph.microsoft.com/v1.0/me/sendMail',{method:'POST',headers:{Authorization:'Bearer '+c.token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'})}catch{throw fail(tr('Gönderim sonucu belirsiz. Outlook Gönderilen Öğeler’i kontrol edin; hemen tekrar göndermeyin.','Send result unknown. Check Outlook Sent Items; do not resend immediately.'))}
  if(res.status!==202){if(res.status===401)connection=null;throw fail(tr('Microsoft gönderimi kabul etmedi (HTTP ','Microsoft did not accept the send (HTTP ')+res.status+').',res.status>=400&&res.status<500&&res.status!==408)}
  return {accepted:true,mailbox:c.email,acceptedAt:new Date().toISOString()};
 }
 async function send(to,subject,body){
  if(sending)throw Error(tr('Başka bir gönderim sürüyor.','Another send is in progress.'));
  const c=requireConnection(),payload=message(to,subject,body),owner=uid();sending=true;
  try{await checkMembership(owner);return await graphSend(c,payload)}finally{sending=false}
 }
 const requestPath='panel_freight_requests';
 const attemptInfo=r=>r?.payload?.bkGraphSendAttempt;
 async function sendRequest(id,expected){
  if(!guid(id)||sending)throw Error(tr('Geçersiz talep veya gönderim sürüyor.','Invalid request or send in progress.'));
  const c=requireConnection(),owner=uid();sending=true;let claimed=null,accepted=false;
  try{
   await checkMembership(owner);if(current()!==c)throw Error(tr('Outlook bağlantısı değişti.','Outlook connection changed.'));
   const rows=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&select=*'),r=rows?.[0];
   if(!r||r.status!=='prepared'||attemptInfo(r)||!r.updated_at)throw Error(tr('Talep artık gönderime hazır değil veya önceki gönderim teyit bekliyor. Geçmişi yenileyin.','Request is no longer ready or a previous attempt needs review. Refresh history.'));
   const p=r.payload;if(p.recipient!==expected.recipient||p.subject!==expected.subject||p.body!==expected.body)throw Error(tr('Talep değişti. Yeniden açın.','Request changed. Reopen it.'));
   const payload=message(p.recipient,p.subject,p.body),attempt={id:crypto.randomUUID(),at:new Date().toISOString(),owner};
   const path=requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=*';
   const locked=await api(path,{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload:{...p,bkGraphSendAttempt:attempt}}});
   claimed=locked?.[0];if(!claimed||attemptInfo(claimed)?.id!==attempt.id)throw Error(tr('Talep başka bir kullanıcı tarafından değiştirildi.','Request was changed by another user.'));
   const result=await graphSend(c,payload);accepted=true;
   if(!allowed()||uid()!==owner)throw Error(tr('Microsoft gönderimi kabul etti; panel oturumu değişti. Gönderilenleri kontrol edin.','Microsoft accepted the email but panel session changed. Check Sent Items.'));
   const out=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(claimed.updated_at)+'&select=*',{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:'sent',payload:{...claimed.payload,bkGraphSendAttempt:null,bkGraphAcceptedAt:result.acceptedAt,bkGraphSender:result.mailbox}}});
   if(!out?.length)throw Error(tr('Microsoft gönderimi kabul etti ancak talep durumu kaydedilemedi. Tekrar göndermeyin.','Microsoft accepted the email but request status could not be saved. Do not resend.'));
   return result;
  }catch(e){
   if(accepted)throw Error(tr('Microsoft gönderimi kabul etti; panel durumu teyit edilemedi. Tekrar göndermeyin, Outlook Gönderilen Öğeler bölümünü kontrol edin.','Microsoft accepted the email; panel status could not be verified. Do not resend; check Outlook Sent Items.'));
   if(claimed&&e.definite&&!accepted&&allowed()&&uid()===owner){try{await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(claimed.updated_at),{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload:{...claimed.payload,bkGraphSendAttempt:null}}})}catch{}}
   throw e
  }finally{sending=false}
 }
 async function clearRequestAttempt(id){
  if(!allowed()||sending||!guid(id))return false;
  const owner=uid(),rows=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&select=*'),r=rows?.[0];if(!r||r.status!=='prepared'||!attemptInfo(r))return false;
  if(Date.now()-Date.parse(attemptInfo(r).at)<180000)throw Error(tr('Gönderim hâlâ sürüyor olabilir. Önce üç dakika geçmesini bekleyin.','A send may still be in progress. Wait at least three minutes.'));
  if(!await panelConfirm(tr('Outlook Gönderilen Öğeler’i kontrol ettiniz ve bu e-postanın gönderilmediğinden emin misiniz? İşaret kaldırılırsa yeniden gönderebilirsiniz.','Have you checked Outlook Sent Items and confirmed this message was not sent? Clearing the marker permits another send.'),{title:tr('Gönderim teyidi','Send verification'),accept:tr('Gönderilmedi, işareti kaldır','Not sent, clear marker'),danger:true})||!allowed()||uid()!==owner)return false;
  const out=await api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=id',{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload:{...r.payload,bkGraphSendAttempt:null}}});return !!out?.length
 }
 function shell(title){
  if(!allowed()||dialog||document.querySelector('dialog[open]'))return null;
  const d=E('dialog',undefined,'bk-ops-dialog bk-outlook-dialog'),head=E('header',undefined,'bk-feedback-head'),body=E('div',undefined,'bk-feedback-body'),x=B('×',close,'btn bk-modal-close');x.setAttribute('aria-label',tr('Kapat','Close'));head.append(E('h2',title),x);d.append(head,body);document.body.append(d);dialog=d;d.addEventListener('close',()=>{if(dialog===d)close()});d.addEventListener('cancel',e=>{e.preventDefault();close()});d.showModal();return body
 }
 function field(label,input){const l=E('label',undefined,'bk-feedback-field');l.append(E('span',label),input);return l}
 function input(value='',type='text'){const x=E('input');x.type=type;x.value=value;x.autocomplete='off';return x}
 function settings(){
  const body=shell(tr('Outlook bağlantısı','Outlook connection'));if(!body)return;
  const c=config(),client=input(c?.clientId||''),tenant=input(c?.tenantId||''),redirect=input(callback()),msg=E('p',undefined,'bk-ops-note');redirect.readOnly=true;
  const paint=()=>{const s=status();msg.textContent=s.connected?tr('Bağlı: ','Connected: ')+s.email:tr('Bağlı değil. Şifre gerekmez; Microsoft oturum açma ve izin ekranı kullanılır.','Not connected. Microsoft sign-in and consent are used; no password is stored.')};paint();
  const button=B(tr('Kaydet ve Outlook hesabını bağla','Save and connect Outlook'),async()=>{const conf={clientId:client.value.trim(),tenantId:tenant.value.trim()};if(!guid(conf.clientId)||!guid(conf.tenantId))throw Error(tr('İki kimlik de GUID biçiminde olmalıdır.','Both IDs must be GUIDs.'));localStorage.setItem(confKey(),JSON.stringify(conf));button.disabled=true;try{await connect(conf,x=>{msg.textContent=x})}catch(e){msg.textContent=e.message}finally{button.disabled=false;render()}},'btn primary');
  const guide=E('ol');for(const text of [tr('Microsoft Entra yönetim merkezinde şirket için tek kiracılı bir uygulama kaydedin.','Register a single-tenant app in Microsoft Entra.'),tr('Authentication bölümünde Single-page application seçin; aşağıdaki yönlendirme adresini ekleyin.','Add the redirect URI below as a Single-page application.'),tr('Microsoft Graph → Delegated permissions: Mail.Send ve User.Read ekleyin; şirket politikasına göre izin onayı verin.','Add delegated Mail.Send and User.Read; grant consent per company policy.'),tr('Application (client) ID ve Directory (tenant) ID değerlerini buraya girin. Client secret oluşturmayın.','Enter application and directory IDs here. Do not create a client secret.')])guide.append(E('li',text));
  body.append(msg,guide,field('Application (client) ID',client),field('Directory (tenant) ID',tenant),field('Redirect URI · SPA',redirect),B(tr('Adres kopyala','Copy URI'),()=>navigator.clipboard.writeText(redirect.value)),button,B(tr('Bağlantıyı kes','Disconnect'),()=>{disconnect();paint();render()}),E('p',tr('İzinler yalnızca bağlı hesabın göndermesine ve kimliğini doğrulamaya yöneliktir. Oturum anahtarı sekme belleğinde kalır; yenilemede yeniden bağlanmak gerekir. Outlook başka bir sağlayıcının IMAP hesabıysa Microsoft Graph çalışmayabilir.','Permissions cover sending and identity verification only. Tokens stay in tab memory and require reconnect after reload. Graph may not work for third-party IMAP mailboxes.'),'bk-ops-note'))
 }
 function compose(to=''){
  const body=shell(tr('E-posta gönder','Send email'));if(!body)return;
  const recipient=input(to,'email'),subject=input(),text=E('textarea'),msg=E('p',undefined,'bk-ops-note');subject.maxLength=250;text.rows=9;text.maxLength=30000;
  const c=status();msg.textContent=c.connected?tr('Gönderen: ','From: ')+c.email:tr('Outlook hesabı bağlı değil. Önce bağlantıyı kurun.','Outlook is not connected. Connect the account first.');
  const go=B(tr('Gönder','Send'),async()=>{go.disabled=true;try{await send(recipient.value,subject.value,text.value);close();toast(tr('Microsoft gönderimi kabul etti. Teslim durumu Outlook üzerinden izlenir.','Microsoft accepted the send. Check Outlook for delivery.'))}catch(e){msg.textContent=e.message;if(e.definite===false||/belirsiz|unknown/i.test(e.message))return;go.disabled=false}},'btn primary');go.disabled=!c.connected;
  body.append(field(tr('Alıcı','To'),recipient),field(tr('Konu','Subject'),subject),field(tr('Metin','Message'),text),msg,go,B(tr('Outlook bağlantısı','Outlook connection'),()=>{close();settings()}))
 }
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bk-outlook-settings],[data-bk-mail-recipient]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(!allowed())return;if(b.hasAttribute('data-bk-outlook-settings'))settings();else compose(b.dataset.bkMailRecipient)},true);
 window.BKOutlook={status,settings,compose,connect,send,sendRequest,clearRequestAttempt,attemptInfo,clear,message};
})();
