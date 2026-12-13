/* Admin-only presence and health display; no credentials or raw file contents collected. */
(function(){'use strict';
const E=(tag,txt='',cls='')=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const B=(txt,fn)=>{const b=E('button',txt,'btn');b.type='button';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>toast(e?.message||'İşlem başarısız.')));return b};
const allowed=()=>!!session?.user?.id&&!!memberRole&&!document.querySelector('.shell')?.classList.contains('hidden');
let lastInput=Date.now(),lastSent=0,busy=false,tab=crypto.randomUUID(),dialog=null;
function jwtId(){try{const token=session?.access_token?.split('.')[1]||'',p=JSON.parse(atob(token.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(token.length/4)*4,'=')));return /^[0-9a-f-]{36}$/i.test(p.session_id)?p.session_id:''}catch{return ''}}
function pulse(force=false){
 if(!allowed()||document.hidden||busy||(!force&&Date.now()-lastSent<50000))return;
 const uid=session.user.id;busy=true;lastSent=Date.now();
 (async()=>{await refreshSession();const sid=jwtId();if(!sid||!allowed()||session.user.id!==uid)return;await api('panel_presence?on_conflict=user_id,session_id,tab_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{user_id:uid,session_id:sid,tab_id:tab,device_type:matchMedia('(max-width:780px)').matches?'mobile':'desktop',interacting:Date.now()-lastInput<120000}})})().catch(()=>{}).finally(()=>{busy=false});
}
for(const event of ['pointerdown','keydown','touchstart'])document.addEventListener(event,()=>{lastInput=Date.now();pulse()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastInput=Date.now();pulse(true)}});setInterval(()=>pulse(),60000);
async function leaving(){if(!allowed())return;const uid=session.user.id,sid=jwtId();if(!sid)return;try{await fetch(API_URL+'/rest/v1/panel_presence?user_id=eq.'+encodeURIComponent(uid)+'&session_id=eq.'+encodeURIComponent(sid)+'&tab_id=eq.'+encodeURIComponent(tab),{method:'DELETE',headers:{apikey:API_KEY,Authorization:'Bearer '+session.access_token},keepalive:true,cache:'no-store'})}catch{}}
function reset(){close();lastSent=0;lastInput=Date.now();tab=crypto.randomUUID()}
function close(){if(dialog){dialog.close();dialog.remove();dialog=null}}
const time=x=>x?new Date(x).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'—';
function open(){
 if(!allowed()||memberRole!=='admin')return;close();const d=E('dialog','','bk-ops-dialog bk-suite-dialog'),head=E('header','','bk-feedback-head'),body=E('div','','bk-feedback-body bk-suite-body');d.id='bkSystemHealth';const x=B('×',close);x.setAttribute('aria-label','Kapat');head.append(E('h2','Sistem sağlığı ve oturum takibi'),x);d.append(head,body);document.body.append(d);dialog=d;d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dialog===d)dialog=null;d.remove()});d.showModal();
 let loading=false;const user=session.user.id;
 async function refresh(){
  if(loading||!d.open||memberRole!=='admin'||session?.user?.id!==user)return;loading=true;body.replaceChildren(E('p','Sunucu ve oturumlar kontrol ediliyor…'));const started=performance.now();
  try{const cutoff=new Date(Date.now()-5*60000).toISOString();const [rows,status]=await Promise.all([api('panel_presence?select=user_id,session_id,tab_id,email,device_type,interacting,last_seen&last_seen=gte.'+encodeURIComponent(cutoff)+'&order=last_seen.desc&limit=1000'),api('panel_health_status?id=eq.operations&select=*')]);if(!d.open||session?.user?.id!==user)return;
   const health=status?.[0],online=new Set((rows||[]).map(x=>x.user_id)),active=new Set((rows||[]).filter(x=>x.interacting&&Date.now()-Date.parse(x.last_seen)<150000).map(x=>x.user_id)),sessions=new Set((rows||[]).map(x=>x.session_id));
   body.replaceChildren();const summary=E('div','','bk-suite-grid');for(const [label,value] of [['Veritabanı bağlantısı','Yanıt alındı · '+Math.round(performance.now()-started)+' ms'],['Son 5 dk. görülen kullanıcı',String(online.size)],['Son 2–3 dk. etkileşimli kullanıcı',String(active.size)],['Görülen oturum / sekme',sessions.size+' / '+(rows||[]).length],['Son yedekte yetkili hesap',String(health?.enabled_members??'—')],['Son yedek',time(health?.last_snapshot)],['İç yedek sayısı / kapsanan kayıt',(health?.snapshot_count??'—')+' / '+(health?.record_count??'—')]]){const card=E('div','','bk-suite-metric');card.append(E('small',label),E('b',value));summary.append(card)}body.append(summary);
   const stale=!health?.last_snapshot||Date.now()-Date.parse(health.last_snapshot)>30*3600000;body.append(E('p',stale?'Yedek kontrolü gerekli: son başarılı iç yedek 30 saati aştı veya bulunamadı.':'Günlük iç operasyon yedeği güncel.','bk-suite-state '+(stale?'difference':'match')),E('p','Oturumlar yaklaşık canlı görünümü gösterir. Tarayıcı kapandığında veya bağlantı kesildiğinde son görülme süresi dolana kadar açık görünebilir. Bu liste tüm Supabase Auth tokenlarının kesin listesi değildir.','bk-suite-note'));
   body.append(E('h3','Son görülen oturumlar'));for(const r of rows||[]){const row=E('div','','bk-suite-result-row');row.append(E('span',r.email||'Yetkili hesap'),E('span',r.device_type==='mobile'?'Telefon':'Masaüstü'),E('span',r.interacting&&Date.now()-Date.parse(r.last_seen)<150000?'Etkileşimli':'Beklemede'),E('small',time(r.last_seen)));body.append(row)}if(!rows?.length)body.append(E('p','Son 5 dakikada bu sürümden gelen oturum bildirimi yok.'));
   body.append(E('h3','Yedekleme ve güvenlik'),E('p','Her gün 03.00 Türkiye saati: ana operasyon kayıtlarının 14 gün saklanan, istemci erişimine kapalı iç anlık görüntüsü. Kasa, Auth, dosyaların gerçek içeriği ve tüm sistem kayıtları bu iç kopyaya dahil değildir. Bu kopya aynı veritabanındadır; bağımsız yedek değildir.','bk-suite-note'),E('p','GitHub deposu herkese açık; yalnız kaynak kodu burada tutulmalıdır. Supabase RLS ve özel belge deposu kullanılır. Parola sızıntı kontrolü ve MFA ayarları Supabase üzerinden ayrıca doğrulanmalıdır.','bk-suite-note'));
   const links=E('div','','bk-inline');for(const [txt,url] of [['Kullanıcı ve oturum yönetimi','https://supabase.com/dashboard/project/tgwqisteiersoraxkcxj/auth/users'],['Supabase yedekleri','https://supabase.com/dashboard/project/tgwqisteiersoraxkcxj/database/backups'],['Cron ve çalışma durumu','https://supabase.com/dashboard/project/tgwqisteiersoraxkcxj/integrations/cron/overview'],['Parola güvenliği','https://supabase.com/dashboard/project/tgwqisteiersoraxkcxj/auth/providers']]){const a=E('a',txt,'btn');a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a)}body.append(links,B('Şimdi yeniden kontrol et',refresh));
  }catch(e){if(d.open)body.replaceChildren(E('p','Sistem kontrolü tamamlanamadı: '+e.message,'bk-suite-state difference'),B('Tekrar dene',refresh))}finally{loading=false}
 }
 refresh();const timer=setInterval(()=>{if(d.open)refresh();else clearInterval(timer)},30000);
}
window.BKSystem={pulse,leaving,reset,open};
})();
