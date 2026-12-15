/* Same-origin software release check. Never reload an open edit or send business data. */
(function(){
 'use strict';
 const marker=document.getElementById('bkPanelVersion'),notice=document.getElementById('bkReleaseNotice'),message=document.getElementById('bkReleaseText'),apply=document.getElementById('bkReleaseApply'),later=document.getElementById('bkReleaseLater');
 if(!marker||!notice||!message||!apply||!later)return;
 const parse=text=>String(text||'').match(/\b(\d{1,6}\.\d{1,6}\.\d{1,6})\b/)?.[1]||'';
 const current=parse(marker.textContent);if(!current)return;
 const newer=(a,b)=>{if(!a||!b)return false;const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]}return false};
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 let candidate='',dismissed='',pending=false,last=Date.now();
 const show=()=>{notice.hidden=!newer(candidate,current)||candidate===dismissed;if(!notice.hidden){message.textContent=tr('Yeni sürüm hazır: ','New version available: ')+candidate;apply.textContent=tr('Güncelle','Update')}};
 async function check(force=false){
  if(document.hidden||pending||!navigator.onLine||(!force&&Date.now()-last<15000))return;
  pending=true;last=Date.now();
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000);
  try{
   const url=new URL('index.html',document.baseURI);if(url.origin!==location.origin)return;
   // A stable URL permits HTTP validator-based revalidation instead of cache-busting every check.
   const res=await fetch(url.href,{cache:'no-cache',credentials:'same-origin',signal:abort.signal,redirect:'error'});if(!res.ok)return;
   const source=await res.text(),found=source.match(/<div\b[^>]*\bid=["']bkPanelVersion["'][^>]*>([^<]+)<\/div>/i),version=parse(found?.[1]);
   if(newer(version,current)&&(!candidate||newer(version,candidate)))candidate=version;
   show();
  }catch(e){/* No connectivity: keep the currently loaded release. */}finally{clearTimeout(timeout);pending=false}
 }
 function canApply(){
  try{return typeof refreshBlocked==='function'&&!refreshBlocked()&&!loadingTask&&!document.hidden&&!document.querySelector('dialog[open],#drawerRoot .drawer-overlay,[contenteditable="true"]')}catch{return false}
 }
 apply.addEventListener('click',()=>{
  if(!newer(candidate,current))return;
  if(!canApply()){message.textContent=tr('Önce açık kaydı kaydedip kapatın. Yeni sürüm: ','Save and close the open record first. New version: ')+candidate;return}
  try{rememberPanelView();const url=new URL(location.href);url.searchParams.set('v',candidate);url.searchParams.set('_bk_reload',String(Date.now()));location.replace(url.href)}catch(e){message.textContent=tr('Yenileme başarısız. Tekrar deneyin.','Could not reload. Try again.')}
 });
 later.addEventListener('click',()=>{dismissed=candidate;notice.hidden=true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check()});
 window.addEventListener('pageshow',()=>void check());
 window.addEventListener('online',()=>void check());
 setInterval(()=>void check(),180000);
 // Do not compete with authentication and initial panel data loading.
 setTimeout(()=>void check(),30000);
})();
