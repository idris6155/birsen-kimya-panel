/* BIRBot v1 — local UI assistant, no external service and no record writes. */
(function(){
'use strict';
const t=(tr,en)=>window.BKI18n?.lang()==='en'?en:tr;
const $b=(s,root=document)=>root?.querySelector(s);
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const button=(label,fn,cls='btn')=>{const b=make('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
const bee='<svg class="bk-bot-art" viewBox="0 0 112 104" aria-hidden="true"><g class="bk-bot-wing"><path d="M32 53C5 54 2 28 15 25 27 22 36 39 37 48Z" fill="#d9f0fb" stroke="#8bbbd0" stroke-width="2.5"/><path d="M23 34l10 14" stroke="#a2cbdc" stroke-width="2" stroke-linecap="round"/></g><g class="bk-bot-wing r"><path d="M80 53c27 1 30-25 17-28-12-3-21 14-22 23Z" fill="#d9f0fb" stroke="#8bbbd0" stroke-width="2.5"/><path d="M89 34L79 48" stroke="#a2cbdc" stroke-width="2" stroke-linecap="round"/></g><path d="M42 23 35 9M70 23 77 9" stroke="#384151" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="8" r="5" fill="#f15a24"/><circle cx="78" cy="8" r="5" fill="#f15a24"/><path d="M33 68Q26 88 48 97h16q22-9 15-29Z" fill="#ffbe38" stroke="#b87018" stroke-width="2"/><path d="M31 77q25 9 50 0l-2 11q-23 9-46 0Z" fill="#384151"/><path d="M51 96l5 6 5-6" fill="#384151"/><rect x="19" y="29" width="12" height="24" rx="6" fill="#e78621"/><rect x="81" y="29" width="12" height="24" rx="6" fill="#e78621"/><rect x="26" y="17" width="60" height="55" rx="21" fill="#ffc044" stroke="#ba7419" stroke-width="2"/><path d="M33 33q0-8 9-8h28q9 0 9 8v20q0 8-9 8H42q-9 0-9-8Z" fill="#263747"/><ellipse class="bk-bot-eye" cx="45" cy="40" rx="5" ry="7" fill="#bdf9ff"/><ellipse class="bk-bot-eye" cx="67" cy="40" rx="5" ry="7" fill="#bdf9ff"/><path d="M49 50q7 8 14 0" stroke="#e5fdff" fill="none" stroke-width="3" stroke-linecap="round"/><circle cx="39" cy="51" r="2.6" fill="#fa9b53"/><circle cx="73" cy="51" r="2.6" fill="#fa9b53"/><path d="M43 91q13 5 26 0" fill="none" stroke="#d99324" stroke-width="2.2" stroke-linecap="round"/></svg>';

const art=(body)=>'<svg class="bk-bot-art" viewBox="0 0 112 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+body+'</svg>';
const ellipse=(x,y,rx,ry,fill,stroke='none',sw=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const circle=(x,y,r,fill,stroke='none',sw=2)=>ellipse(x,y,r,r,fill,stroke,sw);
const path=(d,fill,stroke='none',sw=2)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round" stroke-linecap="round"/>';
const rect=(x,y,w,h,r,fill,stroke='none',sw=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const eyes=(x1=43,x2=69,y=46)=>'<g class="bk-bot-eye">'+ellipse(x1,y,4.3,6,'#243746')+ellipse(x2,y,4.3,6,'#243746')+circle(x1-1,y-2,1.4,'#fff')+circle(x2-1,y-2,1.4,'#fff')+'</g>';
const cheeks=(y=57)=>ellipse(36,y,5,2.5,'#ee9a94')+ellipse(76,y,5,2.5,'#ee9a94');
const smile=(y=59)=>path('M49 '+y+' Q56 '+(y+8)+' 63 '+y,'none','#35424a',2.4);
const animal=(coat,ears,muzzle,extras='',bodyColor=coat)=>art(ellipse(56,98,36,4,'#26374620')+path('M34 72 Q25 83 28 95 Q56 103 84 95 Q87 83 78 72Z',bodyColor,'#42515b',1.7)+ears+ellipse(56,46,35,33,coat,'#42515b',1.8)+muzzle+eyes()+cheeks()+smile()+extras);
const person=(skin,hair,uniform,details='',hat='',hairShape='')=>art(ellipse(56,98,36,4,'#26374620')+path('M22 96 Q24 76 45 70 H67 Q88 76 90 96Z',uniform,'#42515b',1.8)+rect(49,62,14,15,5,skin)+circle(25,49,7,skin)+circle(87,49,7,skin)+rect(28,18,56,52,22,skin,'#684f42',1.6)+path(hairShape||'M27 38Q22 10 57 11Q89 12 86 38L77 34L72 23Q50 36 29 33Z',hair)+eyes(45,67,45)+smile(57)+details+hat);
const labCoat=path('M22 96Q24 76 45 70L56 88L67 70Q88 76 90 96Z','#eef6f8','#8199a4',1.7)+path('M45 70L38 82L48 85L45 96M67 70L74 82L64 85L67 96','none','#8199a4',1.7)+rect(67,84,13,8,2,'#b8d9e1');
const glasses=rect(33,38,20,15,5,'none','#32526a',2)+rect(59,38,20,15,5,'none','#32526a',2)+path('M53 43H59','none','#32526a',2);
const suit=path('M24 96Q27 75 44 70L56 88L68 70Q85 75 88 96Z','#344c68','#263b51',1.5)+path('M45 71L56 87L67 71Z','#fff')+path('M53 76H59L62 92L56 96L50 92Z','#d77a39');
const mascots=[
 ['bee','Arı robot','Bee robot',bee],
 ['cow','İnek','Cow',animal('#f5f3ed',ellipse(22,33,15,9,'#5b463e','#42515b')+ellipse(90,33,15,9,'#5b463e','#42515b')+path('M29 21L23 6Q38 5 42 21M70 21Q74 5 89 6L83 21','#e1c09c','#6e594a'),ellipse(56,64,25,12,'#eab8b1','#ad8987')+circle(45,63,3,'#a57275')+circle(67,63,3,'#a57275'),path('M21 35Q25 22 42 17L49 28L36 36L34 49L22 45Z','#554943')+eyes()+smile(70),'#faf6ec')],
 ['chicken','Tavuk','Chicken',art(ellipse(56,98,33,4,'#26374620')+ellipse(56,76,29,22,'#f8e9ca','#ad8b60')+path('M41 22Q32 5 47 12Q56 -1 61 14Q76 6 70 23Z','#dd5145','#a83f37')+ellipse(56,47,32,31,'#fff5dd','#b5a17b')+eyes()+path('M47 55L65 55L56 67Z','#e9a23e','#b57825')+path('M51 68Q50 81 56 82Q64 80 61 68Z','#d95046')+cheeks(53)+path('M43 94V101M69 94V101','none','#a46c26',3))],
 ['rooster','Horoz','Rooster',art(ellipse(56,98,33,4,'#26374620')+path('M31 85Q9 77 11 56Q33 56 40 72Q12 45 30 35Q46 50 49 78Z','#355f60','#28494e')+ellipse(58,76,27,21,'#b46533','#824b2c')+path('M42 21L34 7L48 13L55 1L62 14L77 6L72 23Z','#cc3d3b','#943534')+ellipse(61,46,28,30,'#f4d69a','#a67b42')+eyes(49,71,45)+path('M53 54H78L63 65Z','#e8a43a','#a8772b')+path('M56 66Q48 77 58 82Q68 78 65 64Z','#c73b3a')+path('M51 95V101M72 95V101','none','#a46c26',3))],
 ['sheep','Koyun','Sheep',animal('#f4f0de',ellipse(20,42,15,8,'#b9a38a')+ellipse(92,42,15,8,'#b9a38a'),ellipse(56,51,23,27,'#b8a28f'),[ [31,27],[41,19],[56,16],[71,19],[82,27] ].map(([x,y])=>circle(x,y,13,'#fff9e9','#c9c3b3',1)).join('')+eyes()+smile(),'#f7f0df')],
 ['goat','Keçi','Goat',animal('#d7c8b5',path('M35 24Q18 14 31 3Q38 11 45 22M67 22Q75 11 81 3Q94 14 77 24','#af8b65','#715a48')+ellipse(20,37,15,8,'#b7a695')+ellipse(92,37,15,8,'#b7a695'),ellipse(56,62,19,15,'#eee2d2'),path('M48 70L56 91L64 70Z','#e7dbca','#8e8071')+path('M50 60L56 64L62 60','none','#63534d',2))],
 ['pig','Domuz','Pig',animal('#efb2b9',path('M26 25L20 4Q46 6 43 25M69 25Q66 6 92 4L86 25','#e6a4b2','#a96c79')+path('M26 10L36 22L26 22M86 10L76 22L86 22','#c78492'),ellipse(56,60,20,13,'#d990a3','#ad6679'),ellipse(49,59,3,4,'#905765')+ellipse(63,59,3,4,'#905765'))],
 ['fish','Balık','Fish',art(ellipse(56,98,33,4,'#26374620')+path('M31 43L6 19V84L31 65Z','#e3a855','#9d7140')+path('M49 28L67 7L80 30','#62b5ae','#3e858b')+ellipse(63,54,40,33,'#8ad5c8','#427d86',2)+path('M52 49Q38 70 62 76Q73 66 69 58Z','#60b1ab','#427d86')+path('M43 38Q35 50 43 61M54 33Q47 44 54 53','none','#4b9995',1.8)+eyes(69,87,45)+path('M77 59Q84 66 91 59','none','#344650',2.6)+circle(100,22,5,'#b8e9ea','#6ab4c3')+circle(105,11,3,'#b8e9ea','#6ab4c3'))],
 ['rabbit','Tavşan','Rabbit',animal('#f3e9e2',ellipse(37,15,12,28,'#f3e9e2','#8c7771')+ellipse(75,15,12,28,'#f3e9e2','#8c7771')+ellipse(37,12,5,19,'#e2a5b1')+ellipse(75,12,5,19,'#e2a5b1'),ellipse(56,61,20,13,'#fff9f2'),path('M51 55L61 55L56 61Z','#c98a98')+path('M56 60V66','none','#846871')+rect(51,66,10,8,1,'#fff','#b69b94',1))],
 ['cat','Kedi','Cat',animal('#dca36e',path('M25 29L20 5L45 20M67 20L92 5L87 29','#dca36e','#8d6344')+path('M26 12L31 24L39 21M86 12L73 21L81 24','#e9b3a6'),ellipse(56,59,20,13,'#f8dfbe'),path('M50 56L62 56L56 61Z','#9a6a61')+path('M56 20V31M45 20L48 29M67 20L64 29M24 53L35 55M24 60L35 59M88 53L77 55M88 60L77 59','none','#875f43',2))],
 ['dog','Köpek','Dog',art(ellipse(56,98,34,4,'#26374620')+ellipse(56,81,29,20,'#c69b73','#80664c')+path('M33 24Q5 17 11 64Q20 77 32 53M79 24Q107 17 101 64Q92 77 80 53','#805337','#584332')+ellipse(56,47,32,32,'#d9ad81','#80664c')+ellipse(56,59,22,17,'#f3e0c7')+eyes()+ellipse(56,55,8,5,'#493d35')+path('M56 60V66M49 66Q56 74 63 66','none','#5f4b42',2)+path('M35 80Q56 88 77 80','none','#387c80',5)+circle(56,87,5,'#e8bd54','#9b803b'))],
 ['owl','Baykuş','Owl',art(ellipse(56,98,34,4,'#26374620')+path('M25 38L20 12L40 25Q56 16 72 25L92 12L87 38Q98 70 79 91H33Q14 70 25 38Z','#9a785f','#665144',2)+ellipse(56,70,24,24,'#e4c7a5')+circle(40,45,20,'#fff1db','#85674f')+circle(72,45,20,'#fff1db','#85674f')+'<g class="bk-bot-eye">'+circle(40,45,9,'#394c50')+circle(72,45,9,'#394c50')+circle(37,42,3,'#fff')+circle(69,42,3,'#fff')+'</g>'+path('M48 58H64L56 70Z','#d9a343','#8e6e36')+path('M41 92L35 100H48L49 92M63 92L64 100H77L71 92','#d9a343','#8e6e36'))],
 ['fox','Tilki','Fox',animal('#dc854d',path('M24 31L17 5L45 22M67 22L95 5L88 31','#d7844a','#945937')+path('M23 14L29 25L39 23M89 14L73 23L83 25','#f3c5b8'),path('M24 48Q42 45 56 60Q70 45 88 48Q86 73 56 78Q26 73 24 48Z','#fff1d8'),path('M50 57L62 57L56 63Z','#433c38'))],
 ['panda','Panda','Panda',art(ellipse(56,98,34,4,'#26374620')+circle(56,79,25,'#e9efee','#3a4650')+circle(28,22,13,'#37434b')+circle(84,22,13,'#37434b')+ellipse(56,47,35,33,'#f7f8f5','#52606a')+ellipse(40,46,12,15,'#3d4952')+ellipse(72,46,12,15,'#3d4952')+'<g class="bk-bot-eye">'+circle(41,45,5,'#e3f3f5')+circle(71,45,5,'#e3f3f5')+circle(42,46,2.8,'#243746')+circle(70,46,2.8,'#243746')+'</g>'+ellipse(56,58,7,5,'#39464e')+smile(64)+path('M30 80Q20 85 29 96M82 80Q92 85 83 96','none','#3d4952',12))],
 ['robot','Robot','Robot',art(ellipse(56,98,32,4,'#26374620')+rect(33,72,46,24,10,'#7c9fb0','#405e71')+rect(16,35,12,23,5,'#6e8da2')+rect(84,35,12,23,5,'#6e8da2')+path('M56 19V7','none','#405e71',4)+circle(56,7,5,'#f2a94d')+rect(25,19,62,52,16,'#accbd5','#405e71')+rect(33,27,46,35,10,'#263c50')+'<g class="bk-bot-eye">'+circle(45,43,5,'#a7f5ee')+circle(67,43,5,'#a7f5ee')+'</g>'+path('M49 52Q56 59 63 52','none','#a7f5ee',2.5)+rect(44,79,24,10,4,'#dcebed')+circle(50,84,2,'#edb454')+circle(62,84,2,'#69bfa8'))],
 ['scientist','Laboratuvar uzmanı','Laboratory scientist',person('#d9a57c','#584136','#e6eef2',labCoat+glasses+path('M77 89L85 77L84 70L90 70L89 77L96 90Q96 94 91 95H81Q76 95 77 89Z','#a4d9d3','#437b82',1.5)+path('M79 88H94','none','#437b82'))],
 ['manager','Yönetici','Manager',person('#bf8f70','#44352e','#344c68',suit)],
 ['vet','Veteriner','Veterinarian',person('#e9bfa4','#704632','#91b7ad',path('M25 95Q28 76 45 70L56 85L67 70Q84 76 87 95Z','#75aa9a','#4c8377')+path('M41 73V84Q41 93 49 93Q57 93 57 84V78M70 74V89','none','#385c65',2.5)+circle(70,91,4,'#d5e5e6','#385c65')+rect(76,77,9,13,2,'#e7f3ee')+path('M80 79V87M77 83H84','none','#4c8377',1.7))],
 ['logistics','Lojistik uzmanı','Logistics specialist',person('#cfa17b','#5b4536','#5a728a',path('M23 95Q26 77 45 70L56 84L67 70Q86 77 89 95Z','#e5a337','#a7792a')+path('M38 75V95M74 75V95','none','#f8e7a2',5)+rect(64,82,14,8,1,'#61778a'),path('M22 32Q22 8 56 7Q90 8 90 32Z','#eab341','#986c26',2)+rect(19,29,74,7,3,'#f8cd65','#986c26',1.5))],
 ['agronomist','Ziraat uzmanı','Agricultural specialist',person('#d8ab89','#674c39','#79925e',path('M23 95Q25 76 45 70L56 85L67 70Q87 76 89 95Z','#769364','#4b6b45')+rect(65,82,15,9,2,'#e9e5c8')+path('M72 90V77M72 83Q61 82 65 76Q72 77 72 83M72 85Q83 85 82 77Q74 77 72 85','#5e8f56','#4d7648',1.2),path('M27 31L35 9H77L85 31Z','#d5bd8c','#907b54',2)+ellipse(56,33,45,6,'#c6aa77','#907b54'))]
];
const mascotFor=id=>mascots.find(m=>m[0]===id)||mascots[0];
function mascotPicker(selected){
 return '<section class="bk-mascot-picker"><div class="bk-mascot-heading"><div><strong>'+t('Kişisel maskotunuz','Your personal mascot')+'</strong><small>'+t('Karakterinizi seçin. Seçim sağ alttaki BİRBot’a anında yansır.','Choose your character. It immediately appears in BİRBot.')+'</small></div><span class="bk-mascot-count">'+mascots.length+'</span></div><div class="bk-mascot-grid" role="group" aria-label="'+t('BİRBot maskotları','BİRBot mascots')+'">'+mascots.map(([id,tr,en,svg])=>'<button type="button" class="bk-mascot-card" data-bot-mascot="'+id+'" aria-pressed="'+(id===selected)+'">'+svg+'<span>'+t(tr,en)+'</span><span class="bk-mascot-check" aria-hidden="true">✓</span></button>').join('')+'</div></section>';
}
function applyMascot(id){const m=mascotFor(id);if(root.dataset.mascot!==m[0]){launcher.innerHTML=m[3];avatar.innerHTML=m[3];root.dataset.mascot=m[0]}for(const b of document.querySelectorAll('[data-bot-mascot]'))b.setAttribute('aria-pressed',String(b.dataset.botMascot===m[0]));}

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
const defaults=()=>({enabled:true,motion:true,alerts:true,mascot:'bee'});
function read(){try{const p=JSON.parse(localStorage.getItem(prefsKey())||'{}');return {enabled:p.enabled!==false,motion:p.motion!==false,alerts:p.alerts!==false,mascot:mascotFor(p.mascot)[0]}}catch{return defaults()}}
function write(p){const key=prefsKey();if(!key)return false;try{localStorage.setItem(key,JSON.stringify(p));return true}catch{return false}}
function settingsHTML(){
 const p=read(),row=(k,a,b)=>'<label><input type="checkbox" data-bot-pref="'+k+'" '+(p[k]?'checked':'')+'> <span>'+t(a,b)+'</span></label>';
 return '<div class="bk-bot-settings">'+row('enabled','BİRBot görünsün','Show BİRBot')+row('motion','Maskot animasyonu','Mascot animation')+row('alerts','Otomatik hata ve yardım uyarıları','Automatic error and help alerts')+mascotPicker(p.mascot)+'<button class="btn" type="button" data-bot-reset>'+t('Varsayılan ayarlar','Default settings')+'</button><small>'+t('Tercihler bu cihazda hesabınıza özeldir. Sesli komut desteklenen tarayıcıda mikrofonla çalışır; komut önce metne çevrilir, Sor düğmesiyle onaylanır. BİRBot otomatik kayıt değiştirmez.','Preferences are personal to this device. BİRBot does not change records.')+'</small></div>';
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
 if(!id){if(owner||!root.hidden)reset();return}applyMascot(p.mascot);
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
document.addEventListener('click',e=>{const choice=e.target.closest('[data-bot-mascot]');if(choice){const p=read();p.mascot=mascotFor(choice.dataset.botMascot)[0];if(write(p)){applyMascot(p.mascot);sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'));return}if(e.target.closest('[data-bot-reset]')){if(write(defaults())){render();sync()}else toast(t('Tercih kaydedilemedi.','Preference could not be saved.'))}});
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