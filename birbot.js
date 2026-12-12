/* BIRBot v1 — local UI assistant, no external service and no record writes. */
(function(){
'use strict';
const t=(tr,en)=>window.BKI18n?.lang()==='en'?en:tr;
const $b=(s,root=document)=>root?.querySelector(s);
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const button=(label,fn,cls='btn')=>{const b=make('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
const bee='<svg class="bk-bot-art" viewBox="0 0 112 104" aria-hidden="true"><g class="bk-bot-wing"><path d="M32 53C5 54 2 28 15 25 27 22 36 39 37 48Z" fill="#d9f0fb" stroke="#8bbbd0" stroke-width="2.5"/><path d="M23 34l10 14" stroke="#a2cbdc" stroke-width="2" stroke-linecap="round"/></g><g class="bk-bot-wing r"><path d="M80 53c27 1 30-25 17-28-12-3-21 14-22 23Z" fill="#d9f0fb" stroke="#8bbbd0" stroke-width="2.5"/><path d="M89 34L79 48" stroke="#a2cbdc" stroke-width="2" stroke-linecap="round"/></g><path d="M42 23 35 9M70 23 77 9" stroke="#384151" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="8" r="5" fill="#f15a24"/><circle cx="78" cy="8" r="5" fill="#f15a24"/><path d="M33 68Q26 88 48 97h16q22-9 15-29Z" fill="#ffbe38" stroke="#b87018" stroke-width="2"/><path d="M31 77q25 9 50 0l-2 11q-23 9-46 0Z" fill="#384151"/><path d="M51 96l5 6 5-6" fill="#384151"/><rect x="19" y="29" width="12" height="24" rx="6" fill="#e78621"/><rect x="81" y="29" width="12" height="24" rx="6" fill="#e78621"/><rect x="26" y="17" width="60" height="55" rx="21" fill="#ffc044" stroke="#ba7419" stroke-width="2"/><path d="M33 33q0-8 9-8h28q9 0 9 8v20q0 8-9 8H42q-9 0-9-8Z" fill="#263747"/><ellipse class="bk-bot-eye" cx="45" cy="40" rx="5" ry="7" fill="#bdf9ff"/><ellipse class="bk-bot-eye" cx="67" cy="40" rx="5" ry="7" fill="#bdf9ff"/><path d="M49 50q7 8 14 0" stroke="#e5fdff" fill="none" stroke-width="3" stroke-linecap="round"/><circle cx="39" cy="51" r="2.6" fill="#fa9b53"/><circle cx="73" cy="51" r="2.6" fill="#fa9b53"/><rect x="49" y="75" width="14" height="14" rx="5" fill="#ffecae" stroke="#ba7419"/><text x="56" y="85.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="bold" fill="#684212">B</text></svg>';
const root=make('div','');root.id='bkBirBot';root.hidden=true;
const panel=make('section','bk-bot-panel');panel.id='bkBirBotPanel';panel.hidden=true;panel.setAttribute('aria-label','BİRBot');
const head=make('div','bk-bot-head'),avatar=make('span');avatar.innerHTML=bee;
const headCopy=make('div');headCopy.append(make('b','','BİRBot'),make('small','',''));
const closeButton=button('×',()=>setOpen(false),'bk-bot-close');closeButton.setAttribute('aria-label','Kapat / Close');
head.append(avatar,headCopy,closeButton);const body=make('div','bk-bot-body');panel.append(head,body);
const speech=button('',()=>setOpen(true),'bk-bot-speech');speech.hidden=true;speech.setAttribute('aria-live','polite');
const launcher=button('',()=>setOpen(!opened),'bk-bot-launch');launcher.innerHTML=bee+'<span>BİRBot</span>';launcher.setAttribute('aria-controls',panel.id);launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','BİRBot — yardım / help');
root.append(panel,speech,launcher);document.body.append(root);
let opened=false,view='home',stepIndex=0,contextKey='',owner='',greeted=false,noticeTimer=0,highlightTimer=0,highlight=null,lastNotice=null,scheduled=false,scanTimer=0;
const activeUser=()=>{try{return session?.user?.id&&memberRole&&!$b('.shell')?.classList.contains('hidden')?session.user.id:''}catch{return ''}};
const context=()=>window.BK?.helpContext?.()||{page:document.documentElement.dataset.panelPage||'home'};
const prefsKey=()=>{const id=activeUser();return id?'bk-birbot-v1:'+id:null};
const defaults=()=>({enabled:true,motion:true,alerts:true});
function read(){try{const p=JSON.parse(localStorage.getItem(prefsKey())||'{}');return {enabled:p.enabled!==false,motion:p.motion!==false,alerts:p.alerts!==false}}catch{return defaults()}}
function write(p){const key=prefsKey();if(!key)return false;try{localStorage.setItem(key,JSON.stringify(p));return true}catch{return false}}
function settingsHTML(){
 const p=read(),row=(k,a,b)=>'<label><input type="checkbox" data-bot-pref="'+k+'" '+(p[k]?'checked':'')+'> <span>'+t(a,b)+'</span></label>';
 return '<div class="bk-bot-settings">'+row('enabled','BİRBot görünsün','Show BİRBot')+row('motion','Hareket ve kanat animasyonu','Movement and wing animation')+row('alerts','Otomatik hata ve yardım uyarıları','Automatic error and help alerts')+'<button class="btn" type="button" data-bot-reset>'+t('Varsayılan ayarlar','Default settings')+'</button><small>'+t('Tercihler bu cihazda hesabınıza özeldir. BİRBot kayıtları değiştirmez.','Preferences are personal to this device. BİRBot does not change records.')+'</small></div>';
}
function setOpen(next){
 if(next&&root.hidden)return;
 opened=!!next;panel.hidden=!opened;root.dataset.open=String(opened);launcher.setAttribute('aria-expanded',String(opened));
 if(opened){hideSpeech();draw()}else{speech.hidden=true;root.dataset.notice='false'}
}
function hideSpeech(){clearTimeout(noticeTimer);speech.hidden=true;root.dataset.notice='false'}
function say(message,kind='info',duration=8500){
 if(root.hidden)return;clearTimeout(noticeTimer);
 if(opened){if(kind==='error')launcher.dataset.alert='true';return}
 speech.textContent=message;speech.hidden=false;root.dataset.notice='true';
 if(kind==='error')launcher.dataset.alert='true';
 noticeTimer=setTimeout(hideSpeech,duration);
}
function clearHighlight(){clearTimeout(highlightTimer);if(highlight)highlight.classList.remove('bk-bot-target');highlight=null}
function reset(){setOpen(false);hideSpeech();clearHighlight();lastNotice=null;launcher.dataset.alert='false';view='home';stepIndex=0;contextKey='';owner='';greeted=false;root.hidden=true;if(root.parentElement!==document.body)document.body.append(root)}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync()})}
function sync(){
 const id=activeUser(),c=context(),p=read();
 if(!id){if(owner||!root.hidden)reset();return}
 if(id!==owner){owner=id;contextKey='';greeted=false;lastNotice=null;launcher.dataset.alert='false';view='home';stepIndex=0}
 const dock=$b('#drawerRoot .drawer'),dh=dock?.querySelector('.drawer-head');
 const hidden=!p.enabled||c.page==='vault'||c.drawerType==='vault'||document.documentElement.dataset.bkMobileMenu==='open'||!!$b('dialog[open],#bkGuide')||!$b('#panelBoot')?.classList.contains('hidden');
 if(hidden){setOpen(false);hideSpeech();root.hidden=true;return}
 if(dh){if(root.parentElement!==dock||dh.nextElementSibling!==root)dh.after(root);root.classList.add('bk-bot-drawer')}
 else{if(root.parentElement!==document.body)document.body.append(root);root.classList.remove('bk-bot-drawer')}
 root.hidden=false;root.dataset.motion=p.motion?'on':'off';headCopy.lastElementChild.textContent=t('Dış Ticaret Asistanı','Foreign Trade Assistant');
 const k=[c.page,c.drawerType,c.hasDraft,c.purpose,c.docTab,c.crmTab,c.quotesTab].join('|');
 if(k!==contextKey){contextKey=k;view='home';stepIndex=0;lastNotice=null;launcher.dataset.alert='false';clearHighlight();if(opened)draw()}
 if(!greeted){greeted=true;if(p.alerts&&c.page==='home')say(t('Merhaba! Yardım gerekirse buradayım.','Hello! I am here if you need help.'),'info',6500)}
}
const allowedControl=el=>!!el&&!el.disabled&&!el.readOnly&&!['hidden','password','file','button','submit','reset','image'].includes(el.type);
function fieldLabel(el){
 const label=el.getAttribute('aria-label')||el.labels?.[0]?.textContent||el.closest('.field')?.querySelector('label')?.textContent||el.closest('label')?.textContent||el.name||t('Alan','Field');
 return String(label).replace(/\s+/g,' ').trim().slice(0,100);
}
function nativeMessage(el){
 const v=el.validity,name=fieldLabel(el);
 if(v?.valueMissing||(el.required&&typeof el.value==='string'&&!el.value.trim()))return name+': '+t('bu alanı doldurun.','complete this field.');
 if(v?.typeMismatch)return name+': '+t('giriş biçimini kontrol edin.','check the input format.');
 if(v?.rangeUnderflow||v?.rangeOverflow||v?.stepMismatch||v?.badInput)return name+': '+t('izin verilen sayı aralığını veya birimi kontrol edin.','check the allowed number range or unit.');
 return name+': '+t('geçerli bir değer girin.','enter a valid value.');
}
function scan(){
 const c=context(),scope=$b('#drawerRoot #editForm')||(c.page==='documents'&&c.hasDraft?$b('#content'):null);
 if(!scope||c.page==='vault'||c.drawerType==='vault'||memberRole==='viewer')return {issues:[],scope:false,review:false};
 const doc=c.page==='documents'&&c.hasDraft&&!c.drawerType?window.BK?.assistantIssues?.():null;
 const issues=[],seen=new Set();
 for(const issue of doc?.issues||[]){const el=$b(issue.selector,scope);issues.push({selector:issue.selector,el,message:issue.message});if(el)seen.add(el)}
 for(const el of scope.querySelectorAll('input,select,textarea')){if(!allowedControl(el)||seen.has(el)||!el.willValidate)continue;if(!el.validity.valid||(el.required&&typeof el.value==='string'&&!el.value.trim())){seen.add(el);issues.push({el,message:nativeMessage(el)})}}
 if(c.drawerType==='contacts'){const el=$b('[name="email"]',scope);if(allowedControl(el)&&!seen.has(el)&&el.value.trim()&&typeof contactEmails==='function'&&!contactEmails(el.value).length)issues.push({el,message:t('En az bir geçerli e-posta adresi girin.','Enter at least one valid email address.')})}
 return {issues,scope:true,review:!!doc?.review};
}
function targetOf(selector){if(!selector)return null;try{return $b(selector,$b('#drawerRoot .drawer'))||$b(selector,$b('#content'))||$b(selector)}catch{return null}}
function reveal(el,message,focus=true){
 if(!el||!el.isConnected||el.closest('#authGate')||el.type==='password'||el.closest('#bkBirBot'))return false;
 setOpen(false);hideSpeech();clearHighlight();
 for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 if(!el.getClientRects().length&&el.closest('#bkMobileActionPanel')){$b('[data-mobile-actions]')?.click()}
 if(!el.getClientRects().length)return false;
 el.scrollIntoView({block:'center',inline:'nearest',behavior:read().motion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
 highlight=el;el.classList.add('bk-bot-target');highlightTimer=setTimeout(clearHighlight,9000);
 if(focus&&!el.disabled&&!el.readOnly&&el.matches('input,select,textarea,button,a[href]')){try{el.focus({preventScroll:true})}catch{el.focus()}}
 if(message)say(message,'info',6500);
 return true;
}
function openIssue(issue){
 const el=issue.el?.isConnected?issue.el:targetOf(issue.selector);
 if(!reveal(el,t('Bu alanı kontrol edin.','Check this field.'))){view='problem';lastNotice={message:t('Bu alan şu anda görünmüyor. İlgili belge veya kayıt bölümünü açın.','This field is not currently visible. Open the related document or record section.'),kind:'info'};setOpen(true)}
}
function guideFor(){
 const c=context(),h=window.BKHelp;
 if(c.drawerType&&h?.drawerGuides?.[c.drawerType]){const g=h.drawerGuides[c.drawerType];return window.BKI18n?.englishGuide?.(c,g,'all')||g}
 if(c.page==='documents'&&c.hasDraft&&c.purpose==='proforma')return {title:t('Proforma hazırlama','Prepare a quotation'),intro:t('Müşteri, ürün ve fiyat bilgilerini tamamlayın.','Complete the customer, product and price information.'),steps:[{title:t('Müşteri ve belge bilgisi','Customer and document details'),body:t('Firma, ülke, referans ve proforma tarihini kontrol edin.','Check company, country, reference and quotation date.'),target:'[data-df="company"]'},{title:t('Ürün ve fiyat','Product and price'),body:t('Ürün, HS kodu, net kg ve satış fiyatını girin.','Enter product, HS code, net weight and sales price.'),target:'.bk-products'},{title:t('Çıktı ve kayıt','Export and save'),body:t('Bilgileri doğrulayın ve mevcut kaydetme veya Excel/PDF düğmelerini kullanın.','Verify the information and use the existing save or export buttons.'),target:'.bk-v35-quick-output'}]};
 if(c.page==='documents'&&c.hasDraft&&h?.docGuides?.[c.docTab]){const g=h.docGuides[c.docTab];return window.BKI18n?.englishGuide?.(c,g,c.docTab)||g}
 if(c.page==='settings')return {title:t('Ayarlar','Settings'),intro:t('Görünüm, bildirimler, şirket ve BİRBot tercihlerini yönetin.','Manage display, alerts, company and BİRBot preferences.'),steps:[{title:t('Görünüm','Appearance'),body:t('Temayı ve dili seçin.','Choose theme and language.'),target:'#bkSettingsTheme'},{title:t('Bildirimler','Notifications'),body:t('Bildirim türlerini ve hatırlatma sürelerini seçin.','Choose alerts and lead times.'),target:'[data-enhancement="notification-settings"]'},{title:'BİRBot',body:t('Asistanın hareketini veya uyarılarını kapatabilirsiniz.','You can turn off the assistant animation or alerts.'),target:'.bk-bot-settings'}]};
 const g=h?.pageGuides?.[c.page]||h?.pageGuides?.home;
 return g&&(window.BKI18n?.englishGuide?.(c,g,'all')||g);
}
function showStep(s){
 const c=context();
 if(!s)return;
 if(c.page==='quotes'&&s.section&&['quotes','contacts'].includes(s.section)&&c.quotesTab!==s.section)$b('[data-action="tab-'+s.section+'"]')?.click();
 if(c.page==='crm'&&s.section&&['customers','opportunities','activities','followups','follow'].includes(s.section)&&c.crmTab!==s.section)$b('[data-bk="crm-tab"][data-bkid="'+s.section+'"]')?.click();
 requestAnimationFrame(()=>{let el=targetOf(s.target);const after=context();if(!el&&after.page==='documents'&&!after.hasDraft)el=targetOf('[data-bk="doc-new"]');if(!reveal(el,t('İlgili işlem burada.','The related action is here.'),false)){view='guide';setOpen(true);body.append(make('p','bk-bot-note',t('Bu alan için önce ilgili kaydı veya mobil detay kartını açın.','Open the related record or mobile detail card first.')))}});
}
function menuRow(label,fn){const b=button('',fn,'');b.append(make('span','',label),make('span','','›'));return b}
function sectionTitle(label){body.append(make('h3','',label))}
function back(){view='home';draw()}
function draw(){
 if(!opened)return;body.replaceChildren();const c=context(),g=guideFor();
 if(view==='home'){
  body.append(make('p','',''+(g?.intro||t('Hangi işlemde yardımcı olayım?','How can I help?'))));
  const menu=make('div','bk-bot-list');
  menu.append(menuRow(t('Bu sayfada beni yönlendir','Guide me on this page'),()=>{view='guide';stepIndex=0;draw()}),menuRow(t('Eksik alanları kontrol et','Check missing fields'),()=>{view='issues';draw()}),menuRow(t('Bir sorun yaşıyorum','I have a problem'),()=>{view='problem';draw()}),menuRow(t('Kullanım kılavuzu','User guide'),()=>{setOpen(false);window.BKHelp?.openManual()}));
  body.append(menu);
  if(!c.drawerType){sectionTitle(t('Bir bölüme git','Go to a section'));const nav=make('div','bk-bot-nav');for(const [id,tr,en] of [['orders','Lojistik','Logistics'],['quotes','Navlun teklifleri','Freight quotes'],['documents','Evrak hazırlama','Documents'],['labels','Etiket stoku','Label stock'],['crm','CRM & Satış','CRM & Sales'],['products','Ürün kataloğu','Products'],['settings','Ayarlar','Settings']]){if(typeof panelPageAllowed==='function'&&!panelPageAllowed(id))continue;nav.append(button(t(tr,en),()=>{setOpen(false);navigate(id)},''))}body.append(nav)}
 }else if(view==='guide'){
  const steps=g?.steps||[];if(!steps.length){body.append(make('p','',t('Bu ekran için ayrı bir rehber yok.','There is no separate guide for this screen.')))}
  else{stepIndex=Math.max(0,Math.min(stepIndex,steps.length-1));const s=steps[stepIndex];body.append(make('p','bk-bot-note',t('Adım ','Step ')+(stepIndex+1)+' / '+steps.length));const card=make('div','bk-bot-step');card.append(make('b','',s.title),make('p','',s.body));if(s.example)card.append(make('small','',s.example));body.append(card);if(s.target)body.append(button(t('Ekranda göster','Show on screen'),()=>showStep(s),'btn primary'));const bar=make('div','bk-bot-toolbar');const prev=button(t('Önceki','Previous'),()=>{stepIndex--;draw()});prev.disabled=stepIndex===0;bar.append(prev,button(stepIndex===steps.length-1?t('Bitir','Finish'):t('Sonraki','Next'),()=>{if(stepIndex===steps.length-1)back();else{stepIndex++;draw()}}));body.append(bar)}
  body.append(button(t('Yardım menüsüne dön','Back to help menu'),back));
 }else if(view==='issues'){
  const result=scan();sectionTitle(t('Alan kontrolü','Field review'));
  if(result.review)body.append(make('p','bk-bot-note',t('Proforma hazırlık kontrolü: bazı alanlar taslak kaydetmek için zorunlu olmayabilir.','Quotation readiness review: some fields may not be mandatory for saving a draft.')));
  if(!result.scope)body.append(make('p','',t('Önce düzenlenebilir bir kayıt veya evrak açın.','First open an editable record or document.')));
  else if(!result.issues.length){launcher.dataset.alert='false';body.append(make('p','',t('Bu kontrolde eksik veya geçersiz alan bulunmadı. Son kayıt ve çıktı kontrolleri ayrıca yapılır.','No missing or invalid fields found in this check. Final save and export checks still apply.')))}
  else{body.append(make('p','',result.issues.length+' '+t('kontrol edilmesi gereken alan bulundu.','fields need review.')));const list=make('div','bk-bot-list');for(const issue of result.issues)list.append(menuRow(issue.message,()=>openIssue(issue)));body.append(list)}
  body.append(button(t('Tekrar kontrol et','Check again'),draw),button(t('Yardım menüsüne dön','Back to help menu'),back));
 }else if(view==='problem'){
  sectionTitle(t('Sorun giderme','Troubleshooting'));if(lastNotice)body.append(make('p','',lastNotice.message));
  const list=make('div','bk-bot-list');
  list.append(menuRow(t('Kaydetme veya eksik alan sorunu','Saving or missing field issue'),()=>{view='issues';draw()}),menuRow(t('Bağlantı ve güncel kayıtlar','Connection and current records'),()=>{body.append(make('p','bk-bot-note',t('İnternet bağlantısını kontrol edin. Açık değişiklikleri kaydedip kapattıktan sonra Verileri yenile düğmesini kullanın. Kaydedilmemiş bilgileri silmeyin.','Check your connection. Save and close edits before using Refresh data. Do not discard unsaved changes.')));const el=targetOf('[data-action="refresh"]');if(el)body.append(button(t('Yenile düğmesini göster','Show refresh button'),()=>reveal(el,'',false)))}),menuRow(t('Bu ekranı nasıl kullanırım?','How do I use this page?'),()=>{view='guide';stepIndex=0;draw()}),menuRow(t('Bildirimleri ve uyarıları aç','Open notifications'),()=>{setOpen(false);window.BKEnhance?.openAlerts()}));
  body.append(list,button(t('Yardım menüsüne dön','Back to help menu'),back));
 }
 body.append(make('p','bk-bot-note',t('BİRBot panel kurallarıyla çalışır. Verileri kendiliğinden doldurmaz veya kaydetmez.','BİRBot follows panel rules. It never fills or saves records by itself.')));
}
function validation(issues){
 if(!read().alerts||root.hidden||!issues?.length)return;
 lastNotice={kind:'error',message:t('Bazı alanlar eksik veya geçersiz. Kontrol ederek düzeltebilirsiniz.','Some fields are missing or invalid. Review and correct them.')};
 view='issues';launcher.dataset.alert='true';if(opened)draw();else say(issues.length+' '+t('alanı kontrol etmelisiniz. Bana tıklayın.','fields need review. Click me.'),'error',11000);
}
function toastNotice(message){
 if(root.hidden||!read().alerts)return;const s=String(message||'');let text='';
 if(/başka bir kullanıcı|another user|kayıt sürümü|record version|kayıt değişti|record changed/i.test(s))text=t('Kayıt değişmiş olabilir. Değişikliklerinizi kaybetmeden güncel kaydı kontrol edin.','The record may have changed. Review the latest record without losing your changes.');
 else if(/bağlantı hatası|bağlantı kurulamadı|failed to fetch|network error|network request|load failed/i.test(s))text=t('Bağlantıyı kontrol edin; sonra Verileri yenile ile kayıtları yeniden yükleyin.','Check the connection, then reload records using Refresh data.');
 else if(/yetkiniz yok|yetkiniz kaldırıldı|izin verilmiyor|permission denied|not authorized|access denied/i.test(s))text=t('Bu işlem için erişim yetkinizi yöneticinizle kontrol edin.','Check your access permission with your administrator.');
 else if(/geçerli e-posta|valid email|önce bir liman|add a port|zorunlu alan|mandatory field|firma ve referans|company and reference|miktarını kontrol|container quantity|girilmel[iı]|must be positive|alanları tamamla|complete.*fields/i.test(s))text=t('İşlemi tamamlamak için gerekli bilgileri kontrol edin.','Review the required information to complete the action.');
 if(!text)return;lastNotice={kind:'error',message:text};view='problem';launcher.dataset.alert='true';if(opened)draw();else say(text,'error',10000);
}
document.addEventListener('invalid',e=>{const el=e.target;if(!allowedControl(el)||!el.closest('#drawerRoot #editForm,#content')||context().page==='vault'||!read().alerts||root.hidden)return;const r=scan();validation(r.issues.length?r.issues:[{el,message:nativeMessage(el)}])},true);
document.addEventListener('input',e=>{if(opened&&view==='issues'&&e.target.closest('#content,#drawerRoot')){clearTimeout(scanTimer);scanTimer=setTimeout(draw,250)}});
document.addEventListener('change',e=>{
 const k=e.target.dataset.botPref;if(!['enabled','motion','alerts'].includes(k))return;const p=read();p[k]=e.target.checked;if(!write(p)){e.target.checked=!e.target.checked;toast(t('Tercih kaydedilemedi.','Preference could not be saved.'));return}if(k==='alerts'&&!p.alerts){hideSpeech();lastNotice=null;launcher.dataset.alert='false'}sync();
});
document.addEventListener('click',e=>{if(e.target.closest('[data-bot-reset]')){if(write(defaults())){render();sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&!$b('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();setOpen(false);launcher.focus()}},true);
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-panel-page','data-bk-mobile-menu']});
const drawerRoot=$b('#drawerRoot');if(drawerRoot)new MutationObserver(schedule).observe(drawerRoot,{childList:true});
const shell=$b('.shell');if(shell)new MutationObserver(schedule).observe(shell,{attributes:true,attributeFilter:['class']});
const boot=$b('#panelBoot');if(boot)new MutationObserver(schedule).observe(boot,{attributes:true,attributeFilter:['class']});
new MutationObserver(schedule).observe(document.body,{childList:true});
document.addEventListener('focusin',schedule);window.addEventListener('resize',schedule);
window.BKBirBot={sync:schedule,reset,settingsHTML,validation,toastNotice};schedule();
})();