/* v3.13.2 - Phone navigation, compact dashboard and original brand mark. */
(function(){
 'use strict';
 const root=document.documentElement,mq=window.matchMedia('(max-width:780px)'),bar=document.getElementById('bkMobileNav'),sidebar=document.getElementById('bkPanelSidebar'),backdrop=document.getElementById('bkMobileBackdrop'),closeButton=document.getElementById('bkMobileClose'),sync=document.getElementById('bkMobileSync'),source=document.getElementById('saveStatus'),nav=document.getElementById('nav'),tools=document.getElementById('bkMobileTools'),header=document.querySelector('.bk-header'),global=header?.querySelector('.bk-global-actions'),actionPanel=document.getElementById('bkMobileActionPanel'),context=document.getElementById('bkContextActions'),homeActions=document.getElementById('bkHomeActions');
 if(!bar||!sidebar||!backdrop||!closeButton||!nav||!tools||!header||!global||!actionPanel||!context||!homeActions)return;
 const homeMarker=document.createComment('home actions desktop position');homeActions.before(homeMarker);
 let open=false,actionsOpen=false,activeSection='',lastPage='',lastFocus=null;
 const translate=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const isMobile=()=>mq.matches;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 const button=(cls,text)=>{const e=make('button',cls,text);e.type='button';return e};
 const svg=path=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
 const menuIcon=svg('<path d="M4 6h16M4 12h16M4 18h16"/>');
 const sectionIcons={tasks:svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="m8 10 2 2 4-4M8 16h8"/>'),calendar:svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2"/>'),alerts:svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>'),shipments:svg('<path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>'),recent:svg('<path d="M3 12a9 9 0 1 1 3 7M3 5v7h7M12 7v5l4 2"/>'),notes:svg('<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/>')};
 const labels={home:['Özet','Home'],orders:['Lojistik','Logistics'],documents:['Evraklar','Docs'],crm:['CRM','CRM'],quotes:['Navlun','Freight'],labels:['Stok','Stock']};
 const sidebarTitle=make('h3','bk-mobile-tools-title');tools.append(sidebarTitle);
 // Move the actual existing controls, never duplicate IDs or event listeners.
 // Keep global controls in the shared toolbar on phones as well.
 const movable=[];
 const actionToggle=button('btn bk-mobile-actions-toggle');actionToggle.dataset.mobileActions='true';actionToggle.setAttribute('aria-controls','bkMobileActionPanel');actionToggle.innerHTML=svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8m-4-4v8"/>');const actionLabel=make('span','bk-mobile-tool-label');actionToggle.append(actionLabel);global.append(actionToggle);
 // A compact mobile-only label and purpose; keep original buttons and their event listeners.
 const commandCopy=(el,label,key,tr,en,trDesc,enDesc)=>{
  const copy=make('span','bk-mobile-command-copy'),desc=make('small','bk-mobile-command-description');desc.id='bkMobileCommandDesc-'+key;
  copy.append(label,desc);el.append(copy);el.classList.add('bk-mobile-command');
  return{el,label,desc,key,tr,en,trDesc,enDesc,originalDescription:el.getAttribute('aria-describedby')||''};
 };
 const commandLabels=[
  ['.bk-global-search','search','Genel arama','Global search','Kayıtlarda ve panelde ara.','Find records and panel content.'],
  ['.bk-global-bell','alerts','Bildirim merkezi','Notification centre','Uyarıları ve bildirimleri gör.','Review alerts and notifications.'],
  ['.bk-calc-button','calculator','Hesap makinesi','Calculator','Hızlı hesaplama yap.','Make a quick calculation.'],
  ['[data-action="refresh"]','refresh','Verileri yenile','Refresh records','Güncel sunucu kayıtlarını getir.','Reload current server records.'],
  ['.bk-page-help','help','Kullanım kılavuzu','Page guide','Bu sayfanın kullanımını öğren.','Learn how this page works.'],
  ['[data-action="logout"]','logout','Oturumu kapat','Sign out','Mevcut oturumu sonlandır.','End the current session.']
 ].map(([sel,key,tr,en,trDesc,enDesc])=>{
  const el=global.querySelector(sel);if(!el)return null;return commandCopy(el,make('span','bk-mobile-tool-label'),key,tr,en,trDesc,enDesc);
 }).filter(Boolean);
 commandLabels.push(commandCopy(actionToggle,actionLabel,'actions','Sayfa işlemleri','Page actions','Bu bölüme ait işlemleri aç.','Open actions for this section.'));
 const compactLabels={search:['Ara','Search'],alerts:['Uyarılar','Alerts'],calculator:['Hesap','Calc'],refresh:['Yenile','Refresh'],help:['Yardım','Help'],logout:['Çıkış','Exit'],actions:['İşlemler','Actions']};
 function refreshLabels(){
  sidebarTitle.textContent=translate('Araçlar','Tools');
  for(const x of commandLabels){
   x.label.textContent=isMobile()&&compactLabels[x.key]?translate(...compactLabels[x.key]):translate(x.tr,x.en);x.desc.textContent=translate(x.trDesc,x.enDesc);
   if(isMobile())x.el.setAttribute('aria-describedby',[x.originalDescription,x.desc.id].filter(Boolean).join(' '));
   else if(x.originalDescription)x.el.setAttribute('aria-describedby',x.originalDescription);
   else x.el.removeAttribute('aria-describedby');
  }
  actionToggle.setAttribute('aria-label',translate('Sayfa işlemleri','Page actions'));
 }
 function placeControls(){
  // Home uses the same collapsible action tray as other pages on phones.
  if(isMobile()){if(homeActions.parentNode!==actionPanel)actionPanel.prepend(homeActions)}else if(homeMarker.nextSibling!==homeActions)homeMarker.after(homeActions);
  for(const {el,marker} of movable){if(isMobile()){if(el.parentNode!==tools)tools.append(el)}else if(marker.nextSibling!==el)marker.parentNode.insertBefore(el,marker.nextSibling)}
 }
 function setActions(next){
  const available=isMobile()&&(context.childElementCount>0||homeActions.childElementCount>0);actionsOpen=!!next&&available;
  root.dataset.bkMobileActions=actionsOpen?'open':'closed';actionToggle.hidden=!available;actionToggle.setAttribute('aria-expanded',String(actionsOpen));
  const visible=[...global.querySelectorAll('.bk-toolbar-control, .bk-mobile-actions-toggle')].filter(b=>!b.hidden&&getComputedStyle(b).display!=='none'&&b.getClientRects().length).length;global.dataset.mobileToolCount=String(Math.max(1,visible));
 }
 function setOpen(next,focus=false){
  open=!!next&&isMobile();root.dataset.bkMobileMenu=open?'open':'closed';backdrop.hidden=!open;sidebar.inert=isMobile()&&!open;
  const main=header.closest('main');if(main)main.inert=open;
  const more=bar.querySelector('[data-mobile-menu]');if(more)more.setAttribute('aria-expanded',String(open));
  if(open){setActions(false);if(focus){lastFocus=document.activeElement;closeButton.focus()}}
  else if(focus&&lastFocus?.isConnected){lastFocus.focus();lastFocus=null}
 }
 function close(focus=false){setOpen(false,focus)}
 function syncStatus(){if(sync&&source){const value=source.textContent.trim();if(sync.textContent!==value)sync.textContent=value;sync.title=value}}
 function render(){
  const active=root.dataset.panelPage;
  if(lastPage!==active){activeSection='';actionsOpen=false;lastPage=active}
  const available=new Map([...nav.querySelectorAll('button[data-page]')].map(b=>[b.dataset.page,b]));
  const picks=['home','orders','documents','crm','quotes','labels'].filter(k=>available.has(k)).slice(0,4);
  bar.hidden=!isMobile();bar.replaceChildren();
  for(const k of picks){
   const original=available.get(k),b=button('bk-mobile-tab'+(active===k?' active':'')),icon=original.querySelector('svg');
   b.dataset.page=k;b.setAttribute('aria-label',original.textContent.trim());if(active===k)b.setAttribute('aria-current','page');if(icon)b.append(icon.cloneNode(true));b.append(make('span','',translate(...labels[k])));bar.append(b);
  }
  const more=button('bk-mobile-tab'+(!picks.includes(active)?' active':''));more.dataset.mobileMenu='true';more.setAttribute('aria-controls','bkPanelSidebar');more.setAttribute('aria-expanded',String(open));more.setAttribute('aria-label',translate('Tüm bölümler','All sections'));more.innerHTML=menuIcon;more.append(make('span','',translate('Menü','Menu')));bar.append(more);
  refreshLabels();placeControls();syncStatus();setOpen(open);
 }
 function summary(card,k){
  if(k==='tasks')return card.querySelector('[data-dash="task-mode"][data-value="open"]')?.textContent.trim()||translate('Görev listesi','Task list');
  if(k==='calendar')return translate('Aylık plan','Monthly plan');
  if(k==='alerts')return (card.querySelector('.bk-dash-count')?.textContent.trim()||'0')+' '+translate('uyarı','alerts');
  if(k==='shipments')return card.querySelectorAll('.bk-dash-shipment').length+' '+translate('kayıt · 14 gün','events · 14 days');
  if(k==='recent')return card.querySelectorAll('.bk-dash-event').length+' '+translate('son kayıt','recent records');
  return translate('Notları aç','Open notes');
 }
 function applyDetail(key='',focus=false){
  const dash=document.getElementById('bkOperationsDashboard'),cards=dash?[...dash.querySelectorAll('[data-dash-section]')]:[];
  activeSection=isMobile()&&cards.some(c=>c.dataset.dashSection===key)?key:'';
  root.dataset.bkMobileDetail=activeSection?'open':'closed';if(!dash)return;
  dash.dataset.mobileDetail=activeSection;
  for(const c of cards)c.classList.toggle('bk-mobile-detail-active',c.dataset.dashSection===activeSection);
  const tiles=dash.querySelector('.bk-mobile-dashboard-tiles'),back=dash.querySelector('.bk-mobile-detail-back');
  if(tiles)tiles.hidden=!!activeSection;if(back)back.hidden=!activeSection;
  if(focus){window.scrollTo(0,0);if(activeSection&&back)back.focus({preventScroll:true});else tiles?.querySelector('button')?.focus({preventScroll:true})}
 }
 function dashboard(){
  const dash=document.getElementById('bkOperationsDashboard');if(!isMobile()||root.dataset.panelPage!=='home'||!dash){activeSection='';root.dataset.bkMobileDetail='closed';return}
  const cards=[...dash.querySelectorAll('[data-dash-section]')];if(!cards.length){activeSection='';root.dataset.bkMobileDetail='closed';return}
  dash.querySelector('.bk-mobile-dashboard-tiles')?.remove();dash.querySelector('.bk-mobile-detail-back')?.remove();
  const tiles=make('div','bk-mobile-dashboard-tiles');
  for(const c of cards){const k=c.dataset.dashSection,title=c.querySelector('h2')?.textContent.trim()||k,b=button('bk-mobile-section-tile');b.dataset.mobileSection=k;b.innerHTML=sectionIcons[k]||sectionIcons.notes;const copy=make('span','bk-mobile-tile-copy');copy.append(make('strong','',title),make('small','',summary(c,k)));b.append(copy);const arrow=make('span','bk-mobile-tile-arrow','›');arrow.setAttribute('aria-hidden','true');b.append(arrow);tiles.append(b)}
  const back=button('bk-mobile-detail-back');back.dataset.mobileBack='true';back.innerHTML=svg('<path d="m14 6-6 6 6 6M8 12h12"/>');back.append(make('span','',translate('Genel Bakış','Overview')));
  dash.prepend(tiles,back);dash.classList.add('bk-mobile-dashboard-ready');applyDetail(activeSection);
 }
 function afterRender(){
  if(isMobile()&&(bar.hidden||!bar.childElementCount))render();
  placeControls();setActions(actionsOpen);dashboard();
  if(isMobile())for(const w of document.querySelectorAll('#content .tablewrap')){if(w.scrollWidth>w.clientWidth+2){w.tabIndex=0;w.setAttribute('role','region');w.setAttribute('aria-label',translate('Tablo — yatay kaydırılabilir','Table — scroll horizontally'))}}
 }
 bar.addEventListener('click',e=>{if(e.target.closest('[data-mobile-menu]'))setOpen(!open,true);else if(e.target.closest('[data-page]')){applyDetail('');setActions(false);close(false)}});
 nav.addEventListener('click',e=>{if(isMobile()&&e.target.closest('[data-page]')){applyDetail('');setActions(false);close(false)}});
 tools.addEventListener('click',e=>{if(e.target.closest('button:not([data-ui-lang])'))close(false)});
 actionToggle.addEventListener('click',()=>setActions(!actionsOpen));
 actionPanel.addEventListener('click',e=>{if(isMobile()&&e.target.closest('button'))setActions(false)});
 document.addEventListener('pointerdown',e=>{if(isMobile()&&actionsOpen&&!header.contains(e.target))setActions(false)});
 closeButton.addEventListener('click',()=>close(true));backdrop.addEventListener('click',()=>close(true));
 document.addEventListener('click',e=>{const tile=e.target.closest?.('[data-mobile-section]');if(tile&&isMobile())applyDetail(tile.dataset.mobileSection,true);else if(e.target.closest?.('[data-mobile-back]'))applyDetail('',true)});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||document.querySelector('dialog[open],#drawerRoot .drawer-overlay'))return;if(open){e.preventDefault();close(true)}else if(actionsOpen){e.preventDefault();setActions(false);actionToggle.focus()}else if(activeSection){e.preventDefault();applyDetail('',true)}});
 const resized=()=>{close(false);setActions(false);if(!isMobile())activeSection='';render();afterRender()};
 if(mq.addEventListener)mq.addEventListener('change',resized);else if(mq.addListener)mq.addListener(resized);
 if(source)new MutationObserver(syncStatus).observe(source,{childList:true,characterData:true,subtree:true});
 root.dataset.bkMobileReady='true';bar.hidden=!isMobile();refreshLabels();setOpen(false);placeControls();setActions(false);
 window.BKMobile={render,afterRender,reset(){close(false);setActions(false);activeSection='';lastPage='';root.dataset.bkMobileDetail='closed';bar.hidden=true;bar.replaceChildren();if(sync)sync.textContent='';lastFocus=null}};
})();
