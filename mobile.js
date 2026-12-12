/* Online-first mobile navigation. No new storage or API credentials. */
(function(){
 'use strict';
 const root=document.documentElement, mq=window.matchMedia('(max-width:780px)'), bar=document.getElementById('bkMobileNav'), sidebar=document.getElementById('bkPanelSidebar'), backdrop=document.getElementById('bkMobileBackdrop'), closeButton=document.getElementById('bkMobileClose'), sync=document.getElementById('bkMobileSync'), source=document.getElementById('saveStatus'), nav=document.getElementById('nav');
 if(!bar||!sidebar||!backdrop||!closeButton||!nav)return;
 let open=false,lastFocus=null;
 const translate=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const isMobile=()=>mq.matches;
 const iconMenu='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke-linecap="round"/></svg>';
 const labels={home:['Özet','Home'],orders:['Lojistik','Logistics'],documents:['Evraklar','Docs'],crm:['CRM','CRM'],quotes:['Navlun','Freight'],labels:['Stok','Stock']};
 function setOpen(next,focus=false){
  open=!!next&&isMobile();
  root.dataset.bkMobileMenu=open?'open':'closed';
  backdrop.hidden=!open;
  sidebar.inert=isMobile()&&!open;
  const more=bar.querySelector('[data-mobile-menu]');
  if(more)more.setAttribute('aria-expanded',String(open));
  if(open&&focus){lastFocus=document.activeElement;closeButton.focus();}
  else if(!open&&focus&&lastFocus?.isConnected){lastFocus.focus();lastFocus=null;}
 }
 function close(focus=false){setOpen(false,focus)}
 function syncStatus(){if(sync&&source)sync.textContent=source.textContent.trim();}
 function render(){
  const available=new Map([...nav.querySelectorAll('button[data-page]')].map(b=>[b.dataset.page,b]));
  const picks=['home','orders','documents','crm','quotes','labels'].filter(k=>available.has(k)).slice(0,4);
  const active=root.dataset.panelPage;
  bar.replaceChildren();
  for(const k of picks){
   const original=available.get(k),b=document.createElement('button'),icon=original.querySelector('svg'),label=document.createElement('span');
   b.type='button';b.dataset.page=k;b.className='bk-mobile-tab'+(active===k?' active':'');b.setAttribute('aria-label',original.textContent.trim());
   if(active===k)b.setAttribute('aria-current','page');
   if(icon)b.append(icon.cloneNode(true));
   label.textContent=translate(...labels[k]);b.append(label);bar.append(b);
  }
  const more=document.createElement('button');
  more.type='button';more.dataset.mobileMenu='true';more.className='bk-mobile-tab'+(!picks.includes(active)?' active':'');
  more.setAttribute('aria-controls','bkPanelSidebar');more.setAttribute('aria-expanded',String(open));more.setAttribute('aria-label',translate('Tüm bölümler','All sections'));
  more.innerHTML=iconMenu;const label=document.createElement('span');label.textContent=translate('Menü','Menu');more.append(label);bar.append(more);
  syncStatus();setOpen(open);
 }
 bar.addEventListener('click',e=>{if(e.target.closest('[data-mobile-menu]'))setOpen(!open,true);else if(e.target.closest('[data-page]'))close(false)});
 nav.addEventListener('click',e=>{if(isMobile()&&e.target.closest('[data-page]'))close(false)});
 closeButton.addEventListener('click',()=>close(true));backdrop.addEventListener('click',()=>close(true));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();close(true)}});
 const resized=()=>{close(false);render()};
 if(mq.addEventListener)mq.addEventListener('change',resized);else if(mq.addListener)mq.addListener(resized);
 if(source)new MutationObserver(syncStatus).observe(source,{childList:true,characterData:true,subtree:true});
 root.dataset.bkMobileReady='true';setOpen(false);
 window.BKMobile={render,reset(){close(false);bar.replaceChildren();if(sync)sync.textContent='';lastFocus=null;}};
})();
