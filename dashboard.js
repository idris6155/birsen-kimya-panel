/* Birsen Kimya operations dashboard v3.12.4 */
(function dashboardInit(){
  'use strict';
  const tr=(a,b)=>panelTr(a,b), str=v=>String(v??'').trim(), arr=k=>Array.isArray(state[k])?state[k]:[], writable=()=>['admin','editor'].includes(memberRole), user=()=>session?.user?.id, locale=()=>window.BKI18n?.locale?.()||'tr-TR';
  const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(str(v))&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const plus=(v,n)=>new Date(Date.parse(v+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const format=(v,d=0)=>new Intl.NumberFormat(locale(),{maximumFractionDigits:d}).format(v);
  const money=(v,c)=>format(v,2)+' '+str(c);
  const today=()=>localDate(), dateLabel=v=>validDate(v)?dateFmt(v):'—', empty=(a,b)=>`<div class="bk-dash-empty">${esc(tr(a,b))}</div>`;
  const sections=['tasks','calendar','alerts','shipments','recent','notes','sales'], defaultHidden=['sales'];
  let month='', selectedDay='', taskMode='open', taskScope='all', calendarFilter='all', financialYear='', noteDraft='';
  const names=()=>({tasks:tr('Görevler','Tasks'),calendar:tr('Takvim','Calendar'),alerts:tr('Uyarılar','Alerts'),shipments:tr('Sevkiyat · 14 gün','Shipments · 14 days'),sales:tr('Satış ve tahsilat','Sales and collections'),notes:tr('Notlar','Notes'),recent:tr('Son işlemler','Recent activity')});
  const enabled=k=>writable()||!['tasks','sales'].includes(k);
  const preferenceKey=()=>user()?'bk-dashboard-v2:'+user():null;
  function prefs(){
    let p={};try{p=JSON.parse(localStorage.getItem(preferenceKey())||'{}')||{}}catch{}
    const order=[...new Set([...(Array.isArray(p.order)?p.order:[]).filter(k=>sections.includes(k)),...sections])];
    return {order,hidden:Array.isArray(p.hidden)?p.hidden.filter(k=>sections.includes(k)):[...defaultHidden],note:typeof p.note==='string'?p.note.slice(0,5000):''};
  }
  function savePrefs(p){try{localStorage.setItem(preferenceKey(),JSON.stringify(p));return true}catch{toast(tr('Tarayıcı tercihleri kaydedilemedi.','Could not save browser preferences.'));return false}}
  const refresh=()=>{if(session&&page==='home')render()};
  const taskList=()=>writable()?arr('dashboard_tasks').filter(t=>!t.archivedAt):[];
  const activeDocs=()=>writable()?arr('documents').filter(d=>!d.__example&&!d.deletedAt&&d.purpose==='order'):[];
  function financialRows(){
    return activeDocs().map(d=>{try{return {d,c:window.BK.calcDoc(d)}}catch{return {d,c:null}}}).filter(x=>x.c);
  }
  const recordName=(o,k)=>str(k==='orders'?[o.company,o.no].filter(Boolean).join(' · '):k==='documents'?[o.company,o.reference].filter(Boolean).join(' · '):k==='labels'?o.color:k==='customers'?o.company:k==='opportunities'?(o.title||o.reference):o.title)||'—';
  const taskAssignee=t=>str(t.assignee)||tr('Atanmamış','Unassigned');
  const isMine=t=>str(t.assignee).toLowerCase()===str(session?.user?.email).toLowerCase()&&!!str(t.assignee);
  const priorityText=p=>p==='high'?tr('Yüksek','High'):p==='low'?tr('Düşük','Low'):tr('Normal','Normal');
  const eventNames=()=>({loading:tr('Yükleme','Loading'),cutoff:'Cut-off',etd:'ETD',eta:'ETA',follow:tr('Müşteri takibi','Follow-up'),payment:tr('Ödeme vadesi','Payment due'),label:tr('Etiket teslimi','Label delivery'),task:tr('Görev','Task')});
  function collectEvents(){
    const result=[],add=(date,type,kind,o,detail='')=>{if(validDate(date)&&o?.id)result.push({date,type,kind,id:String(o.id),name:recordName(o,kind),detail:str(detail)})};
    for(const o of arr('orders')){
      add(o.loading,'loading','orders',o,o.loadingStatus);add(o.cutoff,'cutoff','orders',o);add(o.etd,'etd','orders',o);add(o.eta,'eta','orders',o,o.port);
    }
    for(const o of arr('labels'))if(Number(o.pending)>0)add(o.expectedDate,'label','labels',o,format(Number(o.pending))+' '+tr('paket','packs'));
    if(writable()){
      for(const o of arr('customers'))if(o.status!=='Pasif')add(o.nextContact,'follow','customers',o);
      for(const o of arr('opportunities'))if(!['Kazanıldı','Kaybedildi'].includes(o.stage))add(o.nextContact,'follow','opportunities',o);
      for(const {d,c} of financialRows())if(!d.archivedAt&&c.outstanding!==null&&c.outstanding>0.005&&str(d.currency))add(d.paymentDue,'payment','documents',d,money(c.outstanding,d.currency));
      for(const t of taskList())if(!t.done)add(t.due,'task','dashboard_tasks',t,taskAssignee(t));
    }
    return result.sort((a,b)=>a.date.localeCompare(b.date)||a.type.localeCompare(b.type)||a.name.localeCompare(b.name,locale()));
  }
  function action(actionName,label,extra='',cls='btn tiny'){return `<button type="button" class="${cls}" data-dash="${esc(actionName)}" ${extra}>${esc(label)}</button>`}
  const openAttrs=(kind,id)=>`data-kind="${esc(kind)}" data-id="${esc(id)}"`;
  function card(k,body,actions=''){
    const hints={tasks:tr('Ekip görevleri ortak veritabanında saklanır.','Team tasks are saved in the shared database.'),calendar:tr('ETD ve ETA tahmini tarihlerdir.','ETD and ETA are estimated dates.'),alerts:tr('Kayıtlı tarihler ve durumlardan hesaplanır.','Calculated from saved dates and statuses.'),shipments:tr('Bugün ve sonraki 14 gün. ETD/ETA tahminidir.','Today and next 14 days. ETD/ETA are estimates.'),notes:tr('Notlar yalnız bu tarayıcı ve hesabınızda saklanır.','Notes are stored only in this browser for your account.'),sales:tr('Kesin sipariş/arşiv kayıtları; fiili ihracat veya muhasebe geliri değildir. Dövizler ayrı gösterilir.','Confirmed/archived orders; not actual exports or accounting revenue. Currencies are shown separately.')};
    return `<section class="card bk-dash-card bk-dash-${k==='calendar'?'calendar-card':k}" data-dash-section="${k}"><div class="bk-dash-card-head"><h2 title="${esc(hints[k]||names()[k])}">${esc(names()[k])}</h2>${actions?`<div class="bk-dash-controls">${actions}</div>`:''}</div><div class="bk-dash-card-body">${body}</div></section>`;
  }
  function tasksCard(){
    const all=taskList(), open=all.filter(t=>!t.done), done=all.filter(t=>t.done);
    const visible=all.filter(t=>(taskMode==='done'?t.done:!t.done)&&(taskScope!=='mine'||isMine(t))).sort((a,b)=>Number(b.priority==='high')-Number(a.priority==='high')||str(a.due||'9999').localeCompare(str(b.due||'9999'))||str(b.createdAt).localeCompare(str(a.createdAt)));
    const rows=visible.map(t=>`<div class="bk-dash-task${t.done?' is-done':''}"><button type="button" role="checkbox" aria-checked="${!!t.done}" aria-label="${esc(t.done?tr('Görevi yeniden aç','Reopen task'):tr('Görevi tamamla','Complete task'))}" class="bk-dash-check" data-dash="toggle-task" data-id="${esc(t.id)}">${t.done?'✓':''}</button><button class="bk-dash-task-name" type="button" data-dash="edit-task" data-id="${esc(t.id)}"><b>${esc(t.title)}</b><small>${esc(taskAssignee(t))}${validDate(t.due)?' · '+esc(dateLabel(t.due)):''}</small></button>${!t.done&&validDate(t.due)&&t.due<today()?`<span class="bk-dash-chip danger">${esc(tr('Gecikti','Overdue'))}</span>`:t.priority==='high'?`<span class="bk-dash-chip warning">${esc(priorityText(t.priority))}</span>`:''}${action('edit-task',tr('Düzenle','Edit'),`data-id="${esc(t.id)}"`,'btn tiny bk-dash-edit')}</div>`).join('');
    return card('tasks',`<div class="bk-dash-task-tools"><div class="bk-dash-tabs">${action('task-mode',tr('Açık','Open')+' '+open.length,'data-value="open"',`btn tiny${taskMode==='open'?' primary':''}`)}${action('task-mode',tr('Tamamlanan','Done')+' '+done.length,'data-value="done"',`btn tiny${taskMode==='done'?' primary':''}`)}</div><select class="bk-dash-select" data-dash-change="task-scope" aria-label="${esc(tr('Görev filtresi','Task filter'))}"><option value="all"${taskScope==='all'?' selected':''}>${esc(tr('Tüm ekip','All team'))}</option><option value="mine"${taskScope==='mine'?' selected':''}>${esc(tr('Bana atanan','Assigned to me'))}</option></select></div><div class="bk-dash-scroll">${rows||empty(taskMode==='done'?'Tamamlanmış görev yok.':'Açık görev yok.',taskMode==='done'?'No completed tasks.':'No open tasks.')}</div>`,action('new-task',tr('+ Görev','+ Task'),'','btn primary tiny'));
  }
  function calendarCard(events){
    const now=today();if(!month)month=now.slice(0,7);if(!selectedDay)selectedDay=now;
    const [y,m]=month.split('-').map(Number),first=month+'-01',start=(new Date(first+'T00:00:00Z').getUTCDay()+6)%7,days=new Date(Date.UTC(y,m,0)).getUTCDate();
    const eventsFor=events.filter(e=>calendarFilter==='all'||e.type===calendarFilter),dayMap=new Map();
    for(const e of eventsFor){if(!dayMap.has(e.date))dayMap.set(e.date,[]);dayMap.get(e.date).push(e)}
    const weekdays=locale().startsWith('tr')?['Pzt','Sal','Çar','Per','Cum','Cmt','Paz']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const title=new Intl.DateTimeFormat(locale(),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(first+'T00:00:00Z'));
    let cells=weekdays.map(x=>`<span class="bk-dash-weekday">${esc(x)}</span>`).join('');
    const count=Math.ceil((start+days)/7)*7;
    for(let i=0;i<count;i++){
      let n=i-start+1;if(n<1||n>days){cells+='<span class="bk-dash-calendar-blank"></span>';continue}
      const d=month+'-'+String(n).padStart(2,'0'),es=dayMap.get(d)||[],types=[...new Set(es.map(e=>e.type))].slice(0,4);
      cells+=`<button type="button" data-dash="calendar-day" data-value="${d}" aria-pressed="${d===selectedDay}" aria-label="${esc(dateLabel(d)+': '+es.length+' '+tr('kayıt','events'))}" class="bk-dash-day${d===selectedDay?' selected':''}${d===now?' today':''}"><span>${n}</span><span class="bk-dash-dots">${types.map(t=>`<i class="bk-event-${t}"></i>`).join('')}</span>${es.length>1?`<small>${es.length}</small>`:''}</button>`;
    }
    const selected=dayMap.get(selectedDay)||[];
    const typeOpts=Object.entries(eventNames()).filter(([k])=>writable()||!['follow','payment','task'].includes(k)).map(([k,v])=>`<option value="${k}"${calendarFilter===k?' selected':''}>${esc(v)}</option>`).join('');

    const filter=`<select class="bk-dash-select" data-dash-change="calendar-filter" aria-label="${esc(tr('Takvim türü','Calendar event type'))}"><option value="all">${esc(tr('Tüm kayıtlar','All events'))}</option>${typeOpts}</select>`;
    return card('calendar',`<div class="bk-dash-cal-toolbar">${action('calendar-prev','‹','aria-label="'+esc(tr('Önceki ay','Previous month'))+'"')}<b>${esc(title)}</b>${action('calendar-next','›','aria-label="'+esc(tr('Sonraki ay','Next month'))+'"')}${action('calendar-today',tr('Bugün','Today'))}</div><div class="bk-dash-calendar" style="--bk-calendar-weeks:${count/7}">${cells}</div><div class="bk-dash-day-summary"><span><b>${esc(dateLabel(selectedDay))}</b> · ${selected.length} ${esc(tr('kayıt','events'))}</span>${selected.length?action('calendar-detail',tr('Göster','View')):''}</div>`,filter);
  }
  function showDayDetails(){
    const events=collectEvents().filter(e=>e.date===selectedDay&&(calendarFilter==='all'||e.type===calendarFilter));
    const rows=events.map(e=>`<button class="bk-dash-event" type="button" data-dash="open-record" ${openAttrs(e.kind,e.id)}><i class="bk-event-${e.type}"></i><span><b>${esc(eventNames()[e.type])} · ${esc(e.name)}</b>${e.detail?`<small>${esc(e.detail)}</small>`:''}</span><span>›</span></button>`).join('');
    modal(dateLabel(selectedDay),`<div class="bk-dash-modal-events">${rows||empty('Kayıt yok.','No events.')}</div>`);
  }
  function extraAlerts(fin=financialRows()){
    const now=today(), result=[];
    for(const {d,c} of fin)if(!d.archivedAt&&validDate(d.paymentDue)&&d.paymentDue<=now&&c.outstanding!==null&&c.outstanding>0.005&&str(d.currency))result.push({kind:'documents',id:d.id,title:tr('Ödeme takibi','Payment follow-up')+' · '+recordName(d,'documents'),detail:dateLabel(d.paymentDue)+' · '+money(c.outstanding,d.currency),level:d.paymentDue<now?'danger':'warning'});
    for(const t of taskList())if(!t.done&&validDate(t.due)&&t.due<=now)result.push({kind:'dashboard_tasks',id:t.id,title:tr('Görev','Task')+' · '+t.title,detail:dateLabel(t.due)+' · '+taskAssignee(t),level:t.due<now?'danger':'warning'});
    return result;
  }
  function alertsCard(){
    const list=[...(window.BKEnhance?.alerts()||[]),...extraAlerts()].sort((a,b)=>({danger:0,warning:1,info:2}[a.level]??3)-({danger:0,warning:1,info:2}[b.level]??3));
    const rows=list.map(a=>`<button type="button" class="bk-dash-alert" data-dash="open-record" ${openAttrs(a.kind,a.id)}><span class="bk-dash-chip ${esc(a.level||'info')}">${esc(a.level==='danger'?tr('Acil','Urgent'):a.level==='warning'?tr('Kontrol','Review'):tr('Plan','Plan'))}</span><span><b>${esc(a.title)}</b><small>${esc(a.detail)}</small></span><span>›</span></button>`).join('');
    return card('alerts',`<div class="bk-dash-scroll">${rows||empty('Uyarı yok.','No alerts.')}</div>`,`<span class="bk-dash-count">${list.length}</span>`);
  }
  function shipmentsCard(events){
    const now=today(), end=plus(now,14), list=events.filter(e=>e.kind==='orders'&&['loading','cutoff','etd','eta'].includes(e.type)&&e.date>=now&&e.date<=end);
    const rows=list.map(e=>`<button class="bk-dash-shipment" type="button" data-dash="open-record" ${openAttrs(e.kind,e.id)}><span class="bk-dash-date">${esc(dateLabel(e.date))}</span><span><b>${esc(e.name)}</b><small>${esc(e.detail||'')}</small></span><span class="bk-dash-chip info">${esc(eventNames()[e.type])}</span></button>`).join('');
    return card('shipments',`<div class="bk-dash-scroll">${rows||empty('Planlanan sevkiyat yok.','No scheduled shipments.')}</div>`);
  }
  function salesCard(){
    const now=today(),year=financialYear||now.slice(0,4), rows=financialRows();
    const years=[...new Set([now.slice(0,4),...rows.map(({d})=>str(d.invoiceDate||d.orderDate).slice(0,4)).filter(v=>/^\d{4}$/.test(v))])].sort().reverse();
    if(!years.includes(year))years.push(year);
    const yearRows=rows.filter(({d})=>validDate(d.invoiceDate||d.orderDate)&&str(d.invoiceDate||d.orderDate).startsWith(year+'-'));
    const monthRows=yearRows.filter(({d})=>str(d.invoiceDate||d.orderDate).slice(5,7)===now.slice(5,7));
    const sumByCurrency=(list,field,positive=false)=>{
      const result=new Map();
      for(const {d,c} of list){const v=c[field],cur=str(d.currency);if(!cur||v===null||v===undefined||!Number.isFinite(v)||(positive&&v<=0))continue;result.set(cur,(result.get(cur)||0)+v)}return [...result].sort((a,b)=>a[0].localeCompare(b[0]));
    };
    const values=items=>items.length?items.map(([cur,v])=>`<b>${esc(money(v,cur))}</b>`).join(''):'<b>—</b>';
    const totalKg=yearRows.reduce((s,{c})=>s+(Number.isFinite(c.net)?c.net:0),0), monthKg=monthRows.reduce((s,{c})=>s+(Number.isFinite(c.net)?c.net:0),0);
    const open=rows.filter(({d})=>!d.archivedAt),country=new Map();
    for(const {d,c} of yearRows){const name=str(d.country)||tr('Belirtilmemiş','Unspecified');country.set(name,(country.get(name)||0)+(Number.isFinite(c.net)?c.net:0))}
    const countries=[...country].sort((a,b)=>b[1]-a[1]);const max=Math.max(1,...countries.map(x=>x[1]));
    const graph=countries.slice(0,8).map(([n,v])=>`<div class="bk-dash-bar-row"><span>${esc(n)}</span><div><i style="width:${Math.max(0,Math.min(100,v/max*100)).toFixed(1)}%"></i></div><b>${esc(format(v/1000,2))} MT</b></div>`).join('');
    const metric=(title,body,caption='')=>`<div class="bk-dash-fin-metric"><small>${esc(title)}</small>${body}${caption?`<span>${esc(caption)}</span>`:''}</div>`;
    const selectedMonth=new Intl.DateTimeFormat(locale(),{month:'long',timeZone:'UTC'}).format(new Date(year+'-'+now.slice(5,7)+'-01T00:00:00Z'));
    return card('sales',`<div class="bk-dash-fin-grid">${metric(tr('Yıllık kayıtlı satış','Annual recorded sales'),values(sumByCurrency(yearRows,'total')),year)}${metric(tr('Aylık kayıtlı satış','Monthly recorded sales'),values(sumByCurrency(monthRows,'total')),selectedMonth+' '+year)}${metric(tr('Net miktar','Net volume'),yearRows.length?`<b>${esc(format(totalKg/1000,2))} MT</b><span>${esc(selectedMonth)}: ${esc(format(monthKg/1000,2))} MT</span>`:'<b>—</b>')}${metric(tr('Aktif sipariş alacağı','Active order balance'),values(sumByCurrency(open,'outstanding',true)),tr('Tüm dönemler','All periods'))}${metric(tr('Hesaplanabilen kâr','Calculated profit'),values(sumByCurrency(yearRows,'profit')),tr('Yalnız maliyeti tam kayıtlar','Complete cost records only'))}</div><div class="bk-dash-country"><b>${esc(tr('Ülkelere göre kayıtlı net tonaj','Recorded net volume by country'))}</b>${graph||empty('Bu yıl için kesin sipariş kaydı yok.','No confirmed order records this year.')}</div>`,`<select class="bk-dash-select" data-dash-change="sales-year" aria-label="${esc(tr('Satış yılı','Sales year'))}">${years.map(v=>`<option${v===year?' selected':''}>${esc(v)}</option>`).join('')}</select>`);
  }
  function notesCard(){
    const note=prefs().note;
    return card('notes',`<div class="bk-dash-note">${note?esc(note):esc(tr('Not yok.','No notes.'))}</div>`,action('edit-note',tr('Düzenle','Edit')));
  }
  function recentCard(){
    const type={orders:tr('Lojistik','Logistics'),quotes:tr('Navlun','Freight'),labels:tr('Etiket','Labels'),documents:tr('Evrak','Documents'),customers:tr('Müşteri','Customer'),products:tr('Ürün','Product'),opportunities:tr('Fırsat','Opportunity'),dashboard_tasks:tr('Görev','Task')};
    const rows=arr('recentChanges').filter(r=>type[r.kind]&&(writable()||['orders','quotes','labels'].includes(r.kind))).map(r=>{const o=arr(r.kind).find(x=>x.id===r.id);if(!o||o.archivedAt&&r.kind==='dashboard_tasks')return '';const name=r.kind==='quotes'?[o.company,o.port].filter(Boolean).join(' · '):r.kind==='products'?o.name:recordName(o,r.kind);return `<button class="bk-dash-event" type="button" data-dash="open-record" ${openAttrs(r.kind,r.id)}><span class="bk-dash-chip info">${esc(type[r.kind])}</span><span><b>${esc(name||'—')}</b><small>${esc(new Date(r.updatedAt).toLocaleString(locale(),{dateStyle:'short',timeStyle:'short'}))}</small></span><span>›</span></button>`}).filter(Boolean).slice(0,6).join('');
    return card('recent',`<div class="bk-dash-scroll">${rows||empty('Henüz güncellenen kayıt yok.','No recently updated records.')}</div>`);
  }
  function html(){
    if(!session)return '';
    const p=prefs(),events=collectEvents(),views={tasks:tasksCard,calendar:()=>calendarCard(events),alerts:alertsCard,shipments:()=>shipmentsCard(events),sales:salesCard,notes:notesCard,recent:recentCard};
    const visible=p.order.filter(k=>enabled(k)&&!p.hidden.includes(k)),calendarIndex=visible.indexOf('calendar'),firstRow=visible.length===7?4:visible.length===4?2:3,calendarRow=calendarIndex<0?'none':calendarIndex<firstRow?'top':'bottom';
    return `<section id="bkOperationsDashboard" aria-label="${esc(tr('Genel bakış','Overview'))}"><div class="bk-dash-grid" data-count="${visible.length}" data-calendar-row="${calendarRow}">${visible.map(k=>views[k]()).join('')||empty('Tüm alanlar gizli.','All sections hidden.')}</div></section>`;
  }
  function close(){const d=document.getElementById('bkDashboardDialog');if(d?.open)d.close();d?.remove()}
  function clear(){close();month='';selectedDay='';taskMode='open';taskScope='all';calendarFilter='all';financialYear='';noteDraft=''}
  function modal(title,body){
    if(!session||document.querySelector('dialog[open]'))return null;
    const d=document.createElement('dialog');d.id='bkDashboardDialog';d.className='bk-confirm-dialog bk-dash-dialog';d.setAttribute('aria-labelledby','bkDashDialogTitle');
    d.innerHTML=`<div class="bk-confirm-head"><h2 id="bkDashDialogTitle">${esc(title)}</h2>${action('close','×','aria-label="'+esc(tr('Kapat','Close'))+'"')}</div><div class="bk-confirm-body">${body}</div>`;
    d.addEventListener('cancel',e=>{e.preventDefault();if(!saveBusy)close()});d.addEventListener('close',()=>d.remove(),{once:true});document.body.appendChild(d);d.showModal();return d;
  }
  async function saveTask(task,isNew){
    if(!writable()||!session||saveBusy)return false;
    const owner=user(),rev=revisionMap.get(rk('dashboard_tasks',task.id));
    try{saveBusy=true;await saveRecord('dashboard_tasks',task,isNew,rev);if(user()!==owner)return false;close();refresh();toast(tr('Görev kaydedildi.','Task saved.'));return true}
    catch(err){toast(err.message);return false}finally{saveBusy=false}
  }
  function taskEditor(t){
    if(!writable())return;
    const old=t||null,v=t||{title:'',assignee:str(session?.user?.email),due:today(),priority:'normal',notes:''};
    const input=(k,title,type='text',max=180)=>`<div class="field"><label for="bkDash-${k}">${esc(title)}</label><input id="bkDash-${k}" name="${k}" type="${type}" value="${esc(v[k]||'')}" ${type==='text'?`maxlength="${max}"`:''} ${k==='title'?'required':''}></div>`;
    const d=modal(old?tr('Görevi düzenle','Edit task'):tr('Yeni görev','New task'),`<form id="bkDashboardTaskForm">${input('title',tr('Görev','Task'),'text',180)}${input('assignee',tr('Sorumlu kişi (e-posta veya isim)','Assignee (email or name)'),'text',180)}<div class="bk-dash-form-grid">${input('due',tr('Son tarih','Due date'),'date')}<div class="field"><label for="bkDashPriority">${esc(tr('Öncelik','Priority'))}</label><select id="bkDashPriority" name="priority">${['normal','high','low'].map(x=>`<option value="${x}"${x===v.priority?' selected':''}>${esc(priorityText(x))}</option>`).join('')}</select></div></div><div class="field"><label for="bkDashTaskNote">${esc(tr('Açıklama','Description'))}</label><textarea id="bkDashTaskNote" name="notes" maxlength="2000" rows="3">${esc(v.notes||'')}</textarea></div><div class="bk-dash-foot">${esc(tr('Kendi e-posta adresinizle atanan görevler Bana atanan filtresinde görünür. Görevler ekip tarafından görüntülenir.','Tasks assigned to your email appear in Assigned to me. Tasks are visible to the team.'))}</div><div class="bk-dash-form-actions">${old?action('archive-task',tr('Görevi kaldır','Remove task'),`data-id="${esc(old.id)}"`,'btn danger tiny'):''}<button class="btn primary" type="submit">${esc(tr('Kaydet','Save'))}</button></div></form>`);
    if(!d)return;
    d.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();if(saveBusy)return;const f=new FormData(e.currentTarget),title=str(f.get('title')),due=str(f.get('due'));if(!title||due&&!validDate(due)){toast(tr('Görev adı veya tarih geçersiz.','Invalid task name or date.'));return}const current=old?taskList().find(x=>x.id===old.id):null;if(old&&!current){toast(tr('Görev artık bulunamadı.','Task no longer exists.'));close();refresh();return}const task={...(current||{id:id(),done:false,createdAt:new Date().toISOString(),createdBy:str(session?.user?.email)}),title:title.slice(0,180),assignee:str(f.get('assignee')).slice(0,180),due,priority:['high','normal','low'].includes(f.get('priority'))?f.get('priority'):'normal',notes:str(f.get('notes')).slice(0,2000),updatedAt:new Date().toISOString()};await saveTask(task,!old)});
  }
  function noteEditor(){
    const d=modal(tr('Kişisel notlar','Personal notes'),`<form><div class="field"><label for="bkDashboardNote">${esc(tr('Not','Note'))}</label><textarea rows="8" maxlength="5000" id="bkDashboardNote">${esc(prefs().note)}</textarea></div><div class="bk-dash-form-actions"><button class="btn primary" type="submit">${esc(tr('Kaydet','Save'))}</button></div></form>`);if(!d)return;
    d.querySelector('form').onsubmit=e=>{e.preventDefault();const p=prefs();p.note=d.querySelector('textarea').value.slice(0,5000);if(savePrefs(p)){close();refresh()}};
  }
  function preferencesEditor(){
    const p=prefs(),d=modal(tr('Ana sayfayı düzenle','Customize dashboard'),`<div id="bkDashPrefRows"></div><div class="bk-dash-form-actions">${action('reset-pref',tr('Varsayılana dön','Reset'))}${action('save-pref',tr('Kaydet','Save'),'','btn primary')}</div><p class="bk-dash-foot">${esc(tr('Alanları gizleyebilir, yukarı veya aşağı taşıyabilirsiniz. Bu ayarlar bu cihazda hesabınıza özeldir.','Hide sections or move them up and down. Settings are personal to this device.'))}</p>`);if(!d)return;
    const draw=()=>{d.querySelector('#bkDashPrefRows').innerHTML=p.order.filter(enabled).map(k=>`<div class="bk-dash-pref-row"><label><input type="checkbox" data-pref="${k}" ${p.hidden.includes(k)?'':'checked'}> ${esc(names()[k])}</label><button type="button" class="btn tiny" data-move="${k}" data-dir="-1" aria-label="${esc(tr('Yukarı taşı','Move up'))}">↑</button><button type="button" class="btn tiny" data-move="${k}" data-dir="1" aria-label="${esc(tr('Aşağı taşı','Move down'))}">↓</button></div>`).join('')};
    draw();d.addEventListener('change',e=>{let k=e.target.dataset.pref;if(k)p.hidden=e.target.checked?p.hidden.filter(x=>x!==k):[...new Set([...p.hidden,k])]});
    d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.move){const k=b.dataset.move,i=p.order.indexOf(k),j=i+Number(b.dataset.dir);if(j>=0&&j<p.order.length){[p.order[i],p.order[j]]=[p.order[j],p.order[i]];draw()}}else if(b.dataset.dash==='reset-pref'){p.order=[...sections];p.hidden=[...defaultHidden];draw()}else if(b.dataset.dash==='save-pref'){if(savePrefs(p)){close();refresh()}}});
  }
  function changeMonth(n){const [y,m]=(month||today().slice(0,7)).split('-').map(Number),v=new Date(Date.UTC(y,m-1+n,1));month=v.toISOString().slice(0,7);selectedDay=month+'-01';refresh()}
  document.addEventListener('click',async e=>{
    const b=e.target.closest?.('[data-dash]');if(!b||!user())return;const a=b.dataset.dash,idValue=b.dataset.id,t=taskList().find(x=>x.id===idValue);
    if(['save-pref','reset-pref'].includes(a))return;
    if(a==='close'){if(!saveBusy)close();return}
    if(page!=='home')return;
    try{
      if(a==='new-task')taskEditor(null);
      else if(a==='edit-task'&&t)taskEditor(t);
      else if(a==='toggle-task'&&t&&!saveBusy)await saveTask({...t,done:!t.done,completedAt:t.done?'':new Date().toISOString(),updatedAt:new Date().toISOString()},false);
      else if(a==='archive-task'&&t&&!saveBusy){close();if(await panelConfirm(tr('Bu görev listeden kaldırılsın mı?','Remove this task from the list?'),{title:tr('Görevi kaldır','Remove task'),accept:tr('Kaldır','Remove'),danger:true}))await saveTask({...t,archivedAt:new Date().toISOString()},false)}
      else if(a==='task-mode'){taskMode=b.dataset.value==='done'?'done':'open';refresh()}
      else if(a==='calendar-prev')changeMonth(-1);
      else if(a==='calendar-next')changeMonth(1);
      else if(a==='calendar-today'){selectedDay=today();month=selectedDay.slice(0,7);refresh()}
      else if(a==='calendar-day'&&validDate(b.dataset.value)){selectedDay=b.dataset.value;refresh()}
      else if(a==='calendar-detail')showDayDetails();
      else if(a==='edit-note')noteEditor();
      else if(a==='preferences')preferencesEditor();
      else if(a==='open-record'){const kind=b.dataset.kind;if(document.getElementById('bkDashboardDialog'))close();if(kind==='dashboard_tasks'&&t)taskEditor(t);else if(kind!=='dashboard_tasks')window.BKEnhance?.goRecord(kind,idValue)}
    }catch(err){toast(err.message)}
  });
  document.addEventListener('change',e=>{if(page!=='home'||!user())return;const el=e.target,k=el.dataset.dashChange;if(k==='task-scope'){taskScope=el.value;refresh()}else if(k==='calendar-filter'){calendarFilter=el.value;refresh()}else if(k==='sales-year'){financialYear=el.value;refresh()}});
  window.BKDashboard={html,clear,collectEvents,extraAlerts,preferencesButton:()=>action('preferences',tr('Kartlar','Cards'),'title="'+esc(tr('Kartları düzenle','Arrange cards'))+'"')};
})();
