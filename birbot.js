/* BIRBot v1 — local UI assistant, no external service and no record writes. */
(function(){
'use strict';
const t=(tr,en)=>window.BKI18n?.lang()==='en'?en:tr;
const $b=(s,root=document)=>root?.querySelector(s);
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const button=(label,fn,cls='btn')=>{const b=make('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
const bee='<svg class="bk-bot-art" viewBox="0 0 112 104" aria-hidden="true"><g class="bk-bot-wing"><path d="M32 53C5 54 2 28 15 25 27 22 36 39 37 48Z" fill="#d9f0fb" stroke="#8bbbd0" stroke-width="2.5"/><path d="M23 34l10 14" stroke="#a2cbdc" stroke-width="2" stroke-linecap="round"/></g><g class="bk-bot-wing r"><path d="M80 53c27 1 30-25 17-28-12-3-21 14-22 23Z" fill="#d9f0fb" stroke="#8bbbd0" stroke-width="2.5"/><path d="M89 34L79 48" stroke="#a2cbdc" stroke-width="2" stroke-linecap="round"/></g><path d="M42 23 35 9M70 23 77 9" stroke="#384151" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="8" r="5" fill="#f15a24"/><circle cx="78" cy="8" r="5" fill="#f15a24"/><path d="M33 68Q26 88 48 97h16q22-9 15-29Z" fill="#ffbe38" stroke="#b87018" stroke-width="2"/><path d="M31 77q25 9 50 0l-2 11q-23 9-46 0Z" fill="#384151"/><path d="M51 96l5 6 5-6" fill="#384151"/><rect x="19" y="29" width="12" height="24" rx="6" fill="#e78621"/><rect x="81" y="29" width="12" height="24" rx="6" fill="#e78621"/><rect x="26" y="17" width="60" height="55" rx="21" fill="#ffc044" stroke="#ba7419" stroke-width="2"/><path d="M33 33q0-8 9-8h28q9 0 9 8v20q0 8-9 8H42q-9 0-9-8Z" fill="#263747"/><ellipse class="bk-bot-eye" cx="45" cy="40" rx="5" ry="7" fill="#bdf9ff"/><ellipse class="bk-bot-eye" cx="67" cy="40" rx="5" ry="7" fill="#bdf9ff"/><path d="M49 50q7 8 14 0" stroke="#e5fdff" fill="none" stroke-width="3" stroke-linecap="round"/><circle cx="39" cy="51" r="2.6" fill="#fa9b53"/><circle cx="73" cy="51" r="2.6" fill="#fa9b53"/><path d="M43 91q13 5 26 0" fill="none" stroke="#d99324" stroke-width="2.2" stroke-linecap="round"/></svg>';
const root=make('div','');root.id='bkBirBot';root.hidden=true;
const panel=make('section','bk-bot-panel');panel.id='bkBirBotPanel';panel.hidden=true;panel.setAttribute('aria-label','BİRBot');
const head=make('div','bk-bot-head'),avatar=make('span');avatar.innerHTML=bee;
const headCopy=make('div');headCopy.append(make('b','','BİRBot'),make('small','',''));
const closeButton=button('×',()=>setOpen(false),'bk-bot-close');closeButton.setAttribute('aria-label','Kapat / Close');
head.append(avatar,headCopy,closeButton);const body=make('div','bk-bot-body');panel.append(head,body);
const speech=make('span','bk-bot-sr');speech.setAttribute('role','status');speech.setAttribute('aria-live','polite');
const greeting=button('',()=>setOpen(true),'bk-bot-greeting');greeting.hidden=true;
const launcher=button('',()=>setOpen(!opened),'bk-bot-launch');launcher.innerHTML=bee;launcher.setAttribute('aria-controls',panel.id);launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','BİRBot — yardım / help');
root.append(panel,speech,greeting,launcher);document.body.append(root);
let opened=false,view='home',stepIndex=0,contextKey='',owner='',greeted=false,noticeTimer=0,highlightTimer=0,highlight=null,lastNotice=null,scheduled=false,scanTimer=0,question='',articleId='',articleBack='library',lastGreeting=0,roleKey='';
const activeUser=()=>{try{return session?.user?.id&&memberRole&&!$b('.shell')?.classList.contains('hidden')?session.user.id:''}catch{return ''}};
const context=()=>window.BK?.helpContext?.()||{page:document.documentElement.dataset.panelPage||'home'};
const prefsKey=()=>{const id=activeUser();return id?'bk-birbot-v1:'+id:null};
const defaults=()=>({enabled:true,motion:true,alerts:true});
function read(){try{const p=JSON.parse(localStorage.getItem(prefsKey())||'{}');return {enabled:p.enabled!==false,motion:p.motion!==false,alerts:p.alerts!==false}}catch{return defaults()}}
function write(p){const key=prefsKey();if(!key)return false;try{localStorage.setItem(key,JSON.stringify(p));return true}catch{return false}}
function settingsHTML(){
 const p=read(),row=(k,a,b)=>'<label><input type="checkbox" data-bot-pref="'+k+'" '+(p[k]?'checked':'')+'> <span>'+t(a,b)+'</span></label>';
 return '<div class="bk-bot-settings">'+row('enabled','BİRBot görünsün','Show BİRBot')+row('motion','Hareket ve kanat animasyonu','Movement and wing animation')+row('alerts','Otomatik hata ve yardım uyarıları','Automatic error and help alerts')+'<button class="btn" type="button" data-bot-reset>'+t('Varsayılan ayarlar','Default settings')+'</button><small>'+t('Tercihler bu cihazda hesabınıza özeldir. Sesli komut desteklenen tarayıcıda mikrofonla çalışır; komut önce metne çevrilir, Sor düğmesiyle onaylanır. BİRBot dahili panel kayıtları ve bilgi merkeziyle çalışır. Harici yapay zekâ API’si bağlı değildir; otomatik kayıt değiştirmez.','Preferences are personal to this device. BİRBot uses internal panel records and the knowledge center. No external AI API is connected; it does not change records automatically.')+'</small></div>';
}
function setOpen(next){
 if(!next)stopVoice();if(next&&root.hidden)return;
 opened=!!next;panel.hidden=!opened;root.dataset.open=String(opened);launcher.setAttribute('aria-expanded',String(opened));
 hideSpeech();if(opened){draw();window.BKCompanyKnowledge?.refresh().then(()=>{if(opened&&['answer','library','article'].includes(view))draw()}).catch(()=>{})}
}
function hideSpeech(){clearTimeout(noticeTimer);if(speech.textContent)speech.textContent='';greeting.hidden=true;root.dataset.notice='false'}
function say(message,kind='info',duration=8500){
 if(root.hidden)return;clearTimeout(noticeTimer);
 if(kind==='error')setAlert(true);
 if(!opened){speech.textContent=message;greeting.textContent=message;greeting.hidden=false;root.dataset.notice='true'}
 noticeTimer=setTimeout(hideSpeech,duration);
}
function setAlert(active){
 launcher.dataset.alert=String(active);
 launcher.setAttribute('aria-label',active?t('BİRBot — kontrol edilmesi gereken alanlar var','BİRBot — items need attention'):t('BİRBot — yardım aç','BİRBot — open help'));
}
function clearHighlight(){clearTimeout(highlightTimer);if(highlight)highlight.classList.remove('bk-bot-target');highlight=null}
function reset(){setOpen(false);hideSpeech();clearHighlight();lastNotice=null;setAlert(false);view='home';stepIndex=0;contextKey='';owner='';greeted=false;lastGreeting=0;question='';articleId='';roleKey='';root.hidden=true;if(root.parentElement!==document.body)document.body.append(root)}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;sync()})}
function sync(){
 const id=activeUser(),c=context(),p=read();
 if(!id){if(owner||!root.hidden)reset();return}
 if(id!==owner||roleKey!==memberRole){owner=id;roleKey=memberRole;contextKey='';greeted=false;lastGreeting=0;lastNotice=null;question='';articleId='';setAlert(false);view='home';stepIndex=0}
 const dock=$b('#drawerRoot .drawer'),dh=dock?.querySelector('.drawer-head');
 const hidden=!p.enabled||c.page==='vault'||c.drawerType==='vault'||document.documentElement.dataset.bkMobileMenu==='open'||!!$b('dialog[open],#bkGuide')||!$b('#panelBoot')?.classList.contains('hidden');
 if(hidden){setOpen(false);hideSpeech();root.hidden=true;return}
 if(dh){if(root.parentElement!==dock||dh.nextElementSibling!==root)dh.after(root);root.classList.add('bk-bot-drawer');root.style.setProperty('--bk-bot-drawer-bottom',Math.max(54,(dock.querySelector('.drawer-foot')?.offsetHeight||54)+8)+'px')}
 else{if(root.parentElement!==document.body)document.body.append(root);root.classList.remove('bk-bot-drawer')}
 root.hidden=false;root.dataset.motion=p.motion?'on':'off';headCopy.lastElementChild.textContent=t('Dış Ticaret Asistanı','Foreign Trade Assistant');
 const k=[c.page,c.drawerType,c.hasDraft,c.purpose,c.docTab,c.crmTab,c.quotesTab].join('|');
 if(k!==contextKey){contextKey=k;view='home';stepIndex=0;lastNotice=null;setAlert(false);clearHighlight();if(opened)draw()}
 if(!greeted){greeted=true;lastGreeting=Date.now();if(p.alerts&&!opened&&c.page==='home')say(t('Hoş geldin! Bir konuda yardıma ihtiyacın var mı?','Welcome! Need help with anything?'),'info',5500)}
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
function knowledgeData(){
 const permitted=!!activeUser(),sales=permitted&&['admin','editor'].includes(memberRole);
 if(!permitted)return {sales:false};
 const only=a=>Array.isArray(a)?a:[];
 return {sales,documents:sales?only(state.documents):[],products:sales?only(state.products):[],customers:sales?only(state.customers):[],warranties:sales?only(state.doc_settings).filter(x=>typeof x.id==='string'&&x.id.startsWith('warranty-')&&Array.isArray(x.rows)):[],orders:only(state.orders),quotes:only(state.quotes),ports:only(state.ports),contacts:only(state.contacts),shortcuts:only(state.shortcuts),labels:only(state.labels),tasks:sales?only(state.dashboard_tasks):[],stock:x=>stock(x),quoteParts:x=>quoteParts(x),quoteGroup:x=>quoteGroup(x),today:localDate(),calc:d=>window.BK.calcDoc(d)};
}
function feedbackIntent(value){
 const q=String(value||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 if(/\b(?:oneri(?:m|yi|si)? (?:var|gonder|bildir)|iyilestirme onerisi|geri bildirim (?:gonder|ver)|ozellik istegi|suggestion|feature request)\b/.test(q))return 'suggestion';
 if(/\b(?:sorun bildir|hata bildir|bug report|report (?:a )?(?:bug|issue|problem)|(?:burada|surada|bu sayfada|bu ekranda|burasi) (?:bir )?(?:hata|sorun|problem|sikinti)(?: var| oluyor| olustu)?|(?:hata|sorun|problem|sikinti) var|calismiyor|kaydetmiyor|acilmiyor|yuklenmiyor|gozukmuyor|gorunmuyor|hata aliyorum|hata veriyor)\b/.test(q))return 'bug';
 return '';
}
function openFeedback(mode='new',text='',category='bug'){
 const feedback=window.BKFeedback;if(!feedback)return;
 const context=feedback.currentContext();setOpen(false);
 const subject=text.trim().slice(0,160);
 feedback.open(mode,context,text?{category,subject,description:text}:null);
}
function openOperations(kind){if(!window.BKOperations||window.BKFeatureCenter?.available(kind,true)===false)return;setOpen(false);window.BKOperations.open(kind)}
function ask(value){question=String(value||'').trim().slice(0,300);if(!question)return;const opq=question.toLocaleLowerCase('tr');if(window.BKFlow&&['admin','editor'].includes(memberRole)){const q=opq.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');let action='',seed={};if(/fiyat gecmisi|fiyat artisi|onceki fiyat|eski fiyat|fiyat.*ne kadar.*art/.test(q)){action='prices';const matches=(state.products||[]).filter(p=>[p.name,p.code].some(n=>String(n||'').length>3&&q.includes(String(n).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'))));if(matches.length===1)seed.id=matches[0].id}else if(/revizyon|evrak.*karsilastir/.test(q))action='revision';else if(/siparis.*gorev|kontrol listesi|siparis.*kontrol adim/.test(q))action='tasks';else if(/forwarder.*performans|forwarder.*istatistik/.test(q))action='performance';else if(/booking.*talep|rezervasyon.*talep/.test(q)&&drawer?.type==='orders'&&!drawer.isNew){action='booking';seed.id=drawer.id}if(action){if(window.BKFeatureCenter?.available(action,true)===false)return;setOpen(false);window.BKFlow.show(action,seed);return}}if(/günlük (?:iş|çalışma) özeti|bugün ne yapmalıyım|günlük özet/.test(opq)){openOperations('daily');return}if(/navlun (?:tekliflerini |fiyatlarını )?karşılaştır|navlun karşılaştırması/.test(opq)){openOperations('compare');return}if(/satış analizi|satış analisti|satış raporu/.test(opq)&&['admin','editor'].includes(memberRole)){openOperations('sales');return}if(/personel eğitimi|eğitim merkezi/.test(opq)){openOperations('training');return}if(/(?:e-posta|email|outlook|mail) (?:hazırla|oluştur)|(?:fiyat|navlun) (?:talebi|iste)/.test(opq)&&['admin','editor'].includes(memberRole)){setOpen(false);window.BKOperations?.open('mail',{kind:/ürün|tedarikçi|hammadde/.test(opq)?'product':'freight'});return}if(/evrak denetimi|evrak kontrolü|evrakları kontrol et|belgeleri kontrol et/i.test(question)){view='audit';draw();return}const category=feedbackIntent(question);if(category&&window.BKFeedback){openFeedback('new',question,category);question='';return}view='answer';draw()}
let speechRecognition=null;
function stopVoice(){try{speechRecognition?.abort()}catch{}speechRecognition=null}
function questionBox(){
 const f=make('form','bk-bot-question'),label=make('label','',''+t('BİRBot’a sor','Ask BİRBot'));label.htmlFor='bkBotQuestion';
 const input=make('input');input.id='bkBotQuestion';input.type='search';input.maxLength=300;input.autocomplete='off';input.placeholder=t('Örn. Konşimento nedir?','E.g. What is a bill of lading?');input.value=question;
 const submit=make('button','btn primary',t('Sor','Ask'));submit.type='submit';
 const row=make('div','bk-bot-question-row');row.append(input);const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(Recognition&&window.BKFeatureCenter?.enabled('voice')!==false){const voice=make('button','btn bk-bot-voice','🎙');voice.type='button';voice.title=t('Sesli komut','Voice input');voice.setAttribute('aria-label',voice.title);voice.addEventListener('click',()=>{if(speechRecognition){stopVoice();voice.textContent='🎙';return}if(!confirm(t('Tarayıcının ses tanıma hizmeti kullanılacak; ses tarayıcı sağlayıcısı tarafından işlenebilir. Devam edilsin mi?','Use browser speech recognition? Audio may be processed by the browser provider. Continue?')))return;try{const who=activeUser(),rec=new Recognition();speechRecognition=rec;rec.lang=window.BKI18n?.lang()==='en'?'en-US':'tr-TR';rec.continuous=false;rec.interimResults=false;rec.onresult=e=>{if(speechRecognition!==rec||!opened||who!==activeUser())return;input.value=String(e.results[0][0].transcript||'').slice(0,300);input.focus()};rec.onerror=()=>{if(speechRecognition===rec){speechRecognition=null;voice.textContent='🎙';toast(t('Ses algılanamadı veya mikrofon izni yok.','Speech unavailable or microphone permission denied.'))}};rec.onend=()=>{if(speechRecognition===rec)speechRecognition=null;voice.textContent='🎙'};rec.start();voice.textContent='■'}catch(e){stopVoice();voice.textContent='🎙';toast(t('Sesli komut bu tarayıcıda çalışmadı.','Voice input did not work in this browser.'))}});row.append(voice)}row.append(submit);f.append(label,row);
 f.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();ask(input.value)});body.append(f)
}
function visit(p){if(!activeUser()||!panelPageAllowed(p))return;setOpen(false);navigate(p)}
function linkButton(label,url){const href=window.BKBirKnowledge?.safeUrl(url);if(!href)return null;const a=make('a','bk-bot-link',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function appendLinks(host,links){if(!links?.length)return;const wrap=make('div','bk-bot-source-links');for(const [label,url] of links){const a=linkButton(label,url);if(a)wrap.append(a)}host.append(wrap)}
function allArticles(){return [...(window.BKBirArticles?.articles||[]),...(window.BKCompanyKnowledge?.articles()||[])]}
function findArticle(id){return allArticles().find(a=>a.id===id)}
function openArticle(id,from){if(!findArticle(id))return;articleId=id;articleBack=from;view='article';draw()}
function articleRows(ids,from){const list=make('div','bk-bot-list');for(const id of ids){const a=findArticle(id);if(a)list.append(menuRow(a.title,()=>openArticle(id,from)))}body.append(list)}
async function openRecord(r){
 const user=activeUser(),kind=r.kind;const p={documents:'documents',products:'products',customers:'crm',orders:'orders',contacts:'quotes',quotes:'quotes',labels:'labels'}[kind];
 if(!user||!p||!panelPageAllowed(p))return;
 if($b('#drawerRoot .drawer')&&!await requestDrawerClose())return;
 if(user!==activeUser()||!panelPageAllowed(p))return;
 const row=Array.isArray(state[kind])?state[kind].find(x=>String(x.id)===r.id):null;
 if(!row||row.deletedAt){toast(t('Kayıt artık bulunamıyor. Tekrar sorgulayın.','The record is no longer available. Search again.'));return}
 setOpen(false);if(kind==='documents'){window.BK?.openDoc(row);return}
 openDrawer(kind,row);
}
function answerView(){
 questionBox();const k=window.BKBirKnowledge;if(!k){body.append(make('p','',t('Bilgi kütüphanesi yüklenemedi.','The knowledge library did not load.')));return}
 let result;try{result=k.search(question,knowledgeData())}catch{body.append(make('p','',t('Sorgu tamamlanamadı. Kayıtları yenileyip tekrar deneyin.','Query failed. Refresh records and try again.')));return}
 const box=make('article','bk-bot-answer');box.append(make('h3','',result.title));for(const p of result.paragraphs||[])box.append(make('p','',p));
 appendLinks(box,result.links);body.append(box);
 if(result.records?.length){sectionTitle(t('Kaynak kayıtlar','Source records'));for(const r of result.records){const card=make('div','bk-bot-record');const p={documents:'documents',products:'products',customers:'crm',orders:'orders',contacts:'quotes',quotes:'quotes',labels:'labels'}[r.kind],canOpen=!!(r.id&&p&&panelPageAllowed(p));const summary=canOpen?button('',()=>void openRecord(r),'bk-record-content-click'):make('div','bk-record-content');summary.append(make('b','',r.title||t('Kayıt','Record')),make('span','bk-record-detail',r.detail));card.append(summary);const tools=make('div','bk-bot-toolbar');const a=linkButton(t('Kayıtlı web sitesi','Saved website'),r.link);if(a)tools.append(a);if(tools.childElementCount)card.append(tools);body.append(card)}}
 if(result.articleIds?.length){sectionTitle(t('Ayrıntılı rehberler','Detailed guides'));articleRows(result.articleIds,'answer')}
 body.append(button(t('Bilgi kütüphanesini aç','Open knowledge library'),()=>{view='library';draw()}),button(t('Yardım menüsüne dön','Back to help menu'),back));
}
function libraryView(){
 questionBox();const a=allArticles();sectionTitle(t('Dış ticaret bilgi kütüphanesi','Foreign trade knowledge library'));body.append(make('p','bk-bot-note',a.length+' '+t('konu rehberi. Bilgiler genel çalışma kılavuzu niteliğindedir; resmi şartlar güncel kaynaklardan teyit edilir.','guides. Verify current official requirements with the cited sources.')));articleRows(a.map(x=>x.id),'library');body.append(button(t('Yardım menüsüne dön','Back to help menu'),back));
}
function articleView(){
 const a=findArticle(articleId);if(!a){view='library';libraryView();return}
 const article=make('article','bk-bot-article');article.append(make('h2','',a.title),make('p','bk-bot-article-intro',a.summary));
 for(const [title,content] of a.sections){article.append(make('h3','',title),make('p','',content))}
 if(a.links.length){article.append(make('h3','',t('Kaynaklar / güncel teyit','Sources / current verification')));appendLinks(article,a.links)}
 body.append(article);
 const bar=make('div','bk-bot-toolbar');
 if(a.page&&panelPageAllowed(a.page))bar.append(button(t('İlgili sayfaya git','Open related page'),()=>visit(a.page)));
 bar.append(button(t('Rehberi metin olarak indir','Export guide as text'),()=>{const text=[a.title,a.summary,...a.sections.map(([h,p])=>h+'\n'+p),...a.links.map(([n,u])=>n+': '+u)].join('\n\n');download('\ufeff'+text,'BIRBot-'+a.id+'.txt','text/plain;charset=utf-8')}));
 body.append(bar,button(t('Geri dön','Back'),()=>{view=articleBack;draw()}));
}
function auditView(){
 sectionTitle(t('Evrak denetçisi','Document auditor'));
 let a;try{a=window.BK?.assistantAudit()}catch(e){body.append(make('p','bk-bot-note',t('Denetim tamamlanamadı. Evrak kaydını kontrol edin.','Audit could not finish. Check document record.')));a=null}
 if(!a){body.append(make('p','',t('Önce Evrak Hazırlama bölümünde bir sipariş veya proforma açın.','First open an order or quotation in Documents.')));if(panelPageAllowed('documents'))body.append(button(t('Evrak Hazırlama','Documents'),()=>visit('documents')))}
 else{
 const total=a.results.reduce((n,r)=>n+r.errors.length,0);
 body.append(make('h3','',[a.reference,a.company].filter(Boolean).join(' · ')),make('p','',total?t(total+' belge bazlı kontrol uyarısı',total+' document-level warnings'):t('Otomatik denetimde uyarı bulunmadı.','No automatic audit warnings.')));
 const box=make('div','bk-bot-answer');for(const [name,v] of [['Net kg',a.net],['Brüt kg',a.gross],['Paket',a.bags],['Toplam '+a.currency,a.total]])box.append(make('p','',name+': '+(v==null?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3}).format(v))));body.append(box);
 for(const r of a.results){const d=make('details','bk-bot-record');d.open=!!r.errors.length;d.append(make('summary','',r.title+' · '+(r.errors.length||t('Uygun','Passed'))));for(const e of r.errors)d.append(make('p','',e));body.append(d)}
 if(a.fields.length){sectionTitle(t('Doldurulacak alanlar','Fields to complete'));for(const f of a.fields)body.append(button(f.message,()=>{const e=targetOf(f.selector);if(e){for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;reveal(e,f.message)}else toast(t('Bu alan ilgili evrak bölümünde açılmalıdır.','Open the related document section.'))}))}
 body.append(make('p','bk-bot-note',t('Denetim mevcut kayıt ve oluşturulan belge modellerini kapsar. Harici PDF, imzalı evrak ve resmi onay doğrulanmaz. Aynı uyarı farklı belgelerde tekrarlanabilir.','Checks cover current data and generated models, not external PDFs or official approval. Warnings may repeat across documents.')));body.append(button(t('Tekrar denetle','Check again'),draw))
 }
 body.append(button(t('Yardım menüsüne dön','Back'),back))
}
function draw(){
 if(!opened)return;stopVoice();body.replaceChildren();const c=context(),g=guideFor();
 if(view==='home'){
  body.append(make('p','',''+(g?.intro||t('Hangi işlemde yardımcı olayım?','How can I help?'))));
  if(window.BKFeedback){const feedback=make('div','bk-bot-feedback-actions');feedback.append(button(t('Sorun bildir / Öneri gönder','Report an issue / Suggestion'),()=>openFeedback('new'),'btn primary'),button(t('Bildirimlerim','My reports'),()=>openFeedback('list'),'btn'));body.append(feedback)}
  body.append(button(t('Evrak denetçisi','Document auditor'),()=>{view='audit';draw()}));
  body.append(make('p','bk-bot-note',t('Dahili sistem · Kayıtlar ve bilgi merkezi','Internal system · Records and knowledge center')));
  questionBox();
  if(window.BKOperations){
   sectionTitle(t('İş araçları','Work tools'));const tools=make('div','bk-bot-list');
   if(['admin','editor'].includes(memberRole)){for(const [key,label,fn] of [['mail',t('Outlook · E-posta hazırla','Outlook · Compose email'),()=>openOperations('mail')],['sales',t('Satış analizi','Sales analysis'),()=>openOperations('sales')],['prices',t('Ürün fiyat geçmişi','Product price history'),()=>{setOpen(false);window.BKFlow?.show('prices')}],['tasks',t('Sipariş görevleri','Order checklists'),()=>{setOpen(false);window.BKFlow?.show('tasks')}],['revision',t('Evrak revizyonu','Document revision'),()=>{setOpen(false);window.BKFlow?.show('revision')}]] )if(window.BKFeatureCenter?.enabled(key)!==false)tools.append(menuRow(label,fn))}
   for(const [key,label,fn] of [['daily',t('Günlük çalışma özeti','Daily work summary'),()=>openOperations('daily')],['compare',t('Navlun karşılaştırması','Freight comparison'),()=>openOperations('compare')],['search',t('Gelişmiş kayıt arama','Advanced record search'),()=>{setOpen(false);window.BKEnhance?.openSearch()}],['training',t('Personel eğitim merkezi','Staff training'),()=>openOperations('training')]])if(window.BKFeatureCenter?.enabled(key)!==false)tools.append(menuRow(label,fn));
   body.append(tools)
  }
  const quick=make('div','bk-bot-suggestions');for(const example of ['Konşimento nedir?','Nijerya evrakları nasıl hazırlanır?','Nijerya’ya en son kaç ton sattık?','Bacillus subtilis hangi üründe var?'])quick.append(button(example,()=>ask(example),'bk-bot-chip'));body.append(quick);
  body.append(button(t('Bilgi kütüphanesi · tüm rehberler','Knowledge library · all guides'),()=>{view='library';draw()}));
  const menu=make('div','bk-bot-list');
  menu.append(menuRow(t('Bu sayfada beni yönlendir','Guide me on this page'),()=>{view='guide';stepIndex=0;draw()}),menuRow(t('Eksik alanları kontrol et','Check missing fields'),()=>{view='issues';draw()}),menuRow(t('Bir sorun yaşıyorum','I have a problem'),()=>{view='problem';draw()}),menuRow(t('Kullanım kılavuzu','User guide'),()=>{setOpen(false);window.BKHelp?.openManual()}));
  body.append(menu);
  if(!c.drawerType){sectionTitle(t('Bir bölüme git','Go to a section'));const nav=make('div','bk-bot-nav');for(const [id,tr,en] of [['orders','Lojistik','Logistics'],['quotes','Navlun teklifleri','Freight quotes'],['documents','Evrak hazırlama','Documents'],['labels','Etiket stoku','Label stock'],['crm','CRM & Satış','CRM & Sales'],['products','Ürün kataloğu','Products'],['settings','Ayarlar','Settings']]){if(typeof panelPageAllowed==='function'&&!panelPageAllowed(id))continue;nav.append(button(t(tr,en),()=>{setOpen(false);navigate(id)},''))}body.append(nav)}
 }else if(view==='audit'){auditView();
 }else if(view==='answer'){answerView();
 }else if(view==='library'){libraryView();
 }else if(view==='article'){articleView();
 }else if(view==='guide'){
  const steps=g?.steps||[];if(!steps.length){body.append(make('p','',t('Bu ekran için ayrı bir rehber yok.','There is no separate guide for this screen.')))}
  else{stepIndex=Math.max(0,Math.min(stepIndex,steps.length-1));const s=steps[stepIndex];body.append(make('p','bk-bot-note',t('Adım ','Step ')+(stepIndex+1)+' / '+steps.length));const card=make('div','bk-bot-step');card.append(make('b','',s.title),make('p','',s.body));if(s.example)card.append(make('small','',s.example));body.append(card);if(s.target)body.append(button(t('Ekranda göster','Show on screen'),()=>showStep(s),'btn primary'));const bar=make('div','bk-bot-toolbar');const prev=button(t('Önceki','Previous'),()=>{stepIndex--;draw()});prev.disabled=stepIndex===0;bar.append(prev,button(stepIndex===steps.length-1?t('Bitir','Finish'):t('Sonraki','Next'),()=>{if(stepIndex===steps.length-1)back();else{stepIndex++;draw()}}));body.append(bar)}
  body.append(button(t('Yardım menüsüne dön','Back to help menu'),back));
 }else if(view==='issues'){
  const result=scan();sectionTitle(t('Alan kontrolü','Field review'));
  if(result.review)body.append(make('p','bk-bot-note',t('Proforma hazırlık kontrolü: bazı alanlar taslak kaydetmek için zorunlu olmayabilir.','Quotation readiness review: some fields may not be mandatory for saving a draft.')));
  if(!result.scope)body.append(make('p','',t('Önce düzenlenebilir bir kayıt veya evrak açın.','First open an editable record or document.')));
  else if(!result.issues.length){setAlert(false);body.append(make('p','',t('Bu kontrolde eksik veya geçersiz alan bulunmadı. Son kayıt ve çıktı kontrolleri ayrıca yapılır.','No missing or invalid fields found in this check. Final save and export checks still apply.')))}
  else{body.append(make('p','',result.issues.length+' '+t('kontrol edilmesi gereken alan bulundu.','fields need review.')));const list=make('div','bk-bot-list');for(const issue of result.issues)list.append(menuRow(issue.message,()=>openIssue(issue)));body.append(list);if(window.BKFeedback)body.append(button(t('Bu sorunları bildir','Report these issues'),()=>openFeedback('new',result.issues.map(x=>x.message).join('\n').slice(0,5000),'bug')))}
  body.append(button(t('Tekrar kontrol et','Check again'),draw),button(t('Yardım menüsüne dön','Back to help menu'),back));
 }else if(view==='problem'){
  sectionTitle(t('Sorun giderme','Troubleshooting'));if(lastNotice)body.append(make('p','',lastNotice.message));if(window.BKFeedback)body.append(button(t('Bu sorunu bildir','Report this issue'),()=>openFeedback('new',lastNotice?.message||'','bug'),'btn primary'),button(t('Bildirimlerim','My reports'),()=>openFeedback('list')));
  const list=make('div','bk-bot-list');
  list.append(menuRow(t('Kaydetme veya eksik alan sorunu','Saving or missing field issue'),()=>{view='issues';draw()}),menuRow(t('Bağlantı ve güncel kayıtlar','Connection and current records'),()=>{body.append(make('p','bk-bot-note',t('İnternet bağlantısını kontrol edin. Açık değişiklikleri kaydedip kapattıktan sonra Verileri yenile düğmesini kullanın. Kaydedilmemiş bilgileri silmeyin.','Check your connection. Save and close edits before using Refresh data. Do not discard unsaved changes.')));const el=targetOf('[data-action="refresh"]');if(el)body.append(button(t('Yenile düğmesini göster','Show refresh button'),()=>reveal(el,'',false)))}),menuRow(t('Bu ekranı nasıl kullanırım?','How do I use this page?'),()=>{view='guide';stepIndex=0;draw()}),menuRow(t('Bildirimleri ve uyarıları aç','Open notifications'),()=>{setOpen(false);window.BKEnhance?.openAlerts()}));
  body.append(list,button(t('Yardım menüsüne dön','Back to help menu'),back));
 }
 body.append(make('p','bk-bot-note',t('BİRBot panel kurallarıyla çalışır. Verileri kendiliğinden doldurmaz veya kaydetmez.','BİRBot follows panel rules. It never fills or saves records by itself.')));
}
function validation(issues){
 if(!read().alerts||root.hidden||!issues?.length)return;
 lastNotice={kind:'error',message:t('Bazı alanlar eksik veya geçersiz. Kontrol ederek düzeltebilirsiniz.','Some fields are missing or invalid. Review and correct them.')};
 view='issues';setAlert(true);if(opened)draw();else say(issues.length+' '+t('alanı kontrol etmelisiniz. Bana tıklayın.','fields need review. Click me.'),'error',11000);
}
function toastNotice(message){
 if(root.hidden||!read().alerts)return;const s=String(message||'');let text='';
 if(/başka bir kullanıcı|another user|kayıt sürümü|record version|kayıt değişti|record changed/i.test(s))text=t('Kayıt değişmiş olabilir. Değişikliklerinizi kaybetmeden güncel kaydı kontrol edin.','The record may have changed. Review the latest record without losing your changes.');
 else if(/bağlantı hatası|bağlantı kurulamadı|failed to fetch|network error|network request|load failed/i.test(s))text=t('Bağlantıyı kontrol edin; sonra Verileri yenile ile kayıtları yeniden yükleyin.','Check the connection, then reload records using Refresh data.');
 else if(/yetkiniz yok|yetkiniz kaldırıldı|izin verilmiyor|permission denied|not authorized|access denied/i.test(s))text=t('Bu işlem için erişim yetkinizi yöneticinizle kontrol edin.','Check your access permission with your administrator.');
 else if(/geçerli e-posta|valid email|önce bir liman|add a port|zorunlu alan|mandatory field|firma ve referans|company and reference|miktarını kontrol|container quantity|girilmel[iı]|must be positive|alanları tamamla|complete.*fields/i.test(s))text=t('İşlemi tamamlamak için gerekli bilgileri kontrol edin.','Review the required information to complete the action.');
 if(!text)return;lastNotice={kind:'error',message:text};view='problem';setAlert(true);if(opened)draw();else say(text,'error',10000);
}
document.addEventListener('invalid',e=>{const el=e.target;if(!allowedControl(el)||!el.closest('#drawerRoot #editForm,#content')||context().page==='vault'||!read().alerts||root.hidden)return;const r=scan();validation(r.issues.length?r.issues:[{el,message:nativeMessage(el)}])},true);
document.addEventListener('input',e=>{
 if(view!=='issues'||!e.target.closest('#content,#drawerRoot'))return;
 clearTimeout(scanTimer);scanTimer=setTimeout(()=>{const result=scan();if(result.scope&&!result.issues.length)setAlert(false);if(opened)draw()},250);
});
document.addEventListener('change',e=>{
 const k=e.target.dataset.botPref;if(!['enabled','motion','alerts'].includes(k))return;const p=read();p[k]=e.target.checked;if(!write(p)){e.target.checked=!e.target.checked;toast(t('Tercih kaydedilemedi.','Preference could not be saved.'));return}if(k==='alerts'&&!p.alerts){hideSpeech();lastNotice=null;setAlert(false)}sync();
});
document.addEventListener('click',e=>{if(e.target.closest('[data-bot-reset]')){if(write(defaults())){render();sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&!$b('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();setOpen(false);launcher.focus()}},true);
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-panel-page','data-bk-mobile-menu']});
const drawerRoot=$b('#drawerRoot');if(drawerRoot)new MutationObserver(schedule).observe(drawerRoot,{childList:true});
const shell=$b('.shell');if(shell)new MutationObserver(schedule).observe(shell,{attributes:true,attributeFilter:['class']});
const boot=$b('#panelBoot');if(boot)new MutationObserver(schedule).observe(boot,{attributes:true,attributeFilter:['class']});
new MutationObserver(schedule).observe(document.body,{childList:true});
document.addEventListener('focusin',schedule);window.addEventListener('resize',schedule);
// Short, infrequent messages only when the user is not typing or editing a modal.
setInterval(()=>{
 if(document.hidden||root.hidden||opened||!activeUser()||!read().alerts||launcher.dataset.alert==='true'||Date.now()-lastGreeting<180000||$b('#drawerRoot .drawer,dialog[open],#bkGuide')||document.activeElement?.matches('input,select,textarea,[contenteditable="true"]'))return;
 const options=[t('Bir sorunuz varsa buradayım.','I am here if you have a question.'),t('Geçmiş siparişleri birlikte bulabiliriz.','We can find past orders.'),t('Bir dış ticaret terimini merak mı ettiniz?','Curious about a trade term?'),t('Evrak hazırlarken yardım edebilirim.','I can help with document preparation.')];
 lastGreeting=Date.now();say(options[Math.floor(lastGreeting/180000)%options.length],'info',5200);
},30000);
window.BKBirBot={sync:schedule,reset,settingsHTML,validation,toastNotice};schedule();
})();