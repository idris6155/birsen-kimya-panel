(()=>{'use strict';
const root=document.documentElement, q=(s,p=document)=>p.querySelector(s), E=(tag,txt)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;return e}, tr=(a,b)=>window.BKI18n?.lang()==='en'?b:a;
const pref=(k,v)=>{try{return JSON.parse(localStorage.getItem('bk-wb-'+k))??v}catch{return v}}, put=(k,v)=>{try{localStorage.setItem('bk-wb-'+k,JSON.stringify(v))}catch{}};
const writable=()=>!!session&&['admin','editor'].includes(memberRole), kinds=['orders','quotes','labels','customers','products','contacts'], account=()=>session?.user?.id||'none', privatePref=(k,v)=>pref(account()+'-'+k,v), privatePut=(k,v)=>put(account()+'-'+k,v);
root.dataset.bkRecordDensity=pref('density','compact');root.style.setProperty('--bk-record-width',Math.min(1200,Math.max(440,Number(pref('width',650))||650))+'px');
document.addEventListener('change',e=>{if(e.target.id==='bkRecordDensity'){root.dataset.bkRecordDensity=e.target.value;put('density',e.target.value)}});
function button(text,fn){const b=E('button',text);b.type='button';b.className='btn';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();Promise.resolve().then(fn).catch(err=>toast(err.message))});return b}
function field(label,input){const l=E('label');l.append(E('span',label+' '),input);return l}
function select(options){const s=E('select');for(const [v,t] of options){const o=E('option',t);o.value=v;s.append(o)}return s}
function dialog(title){const d=E('dialog');d.className='bk-workbench';const top=E('div');top.className='bk-inline';const h=E('h2',title);h.style.flex='1';top.append(h,button(tr('Kapat','Close'),()=>d.close()));d.append(top);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d}
function currentKind(){return page==='crm'?'customers':page==='quotes'&&quotesTab==='contacts'?'contacts':page}
function guard(){if(!writable()||saveBusy||drawer)throw Error(tr('Önce açık işlemi tamamlayın.','Complete the current operation first.'))}
function recordName(k,o){return String(o.company||o.name||o.color||o.no||o.id)}
function validate(k,o,keys){const fields=(schemas[k]||[]).flatMap(x=>x[1]);for(const [key,label,type,req] of fields){const v=o[key];if(req&&(v===null||v===undefined||String(v).trim()===''))throw Error(label+' gerekli');if(!keys.includes(key))continue;if(['integer','positive','number','price'].includes(type)&&v!==''){const n=Number(v);if(!Number.isFinite(n)||n<0||(type==='positive'&&n<=0)||(['integer','positive'].includes(type)&&!Number.isInteger(n)))throw Error(label+' geçersiz');o[key]=n}if(Array.isArray(type)&&v&&!type.includes(v))throw Error(label+' geçersiz');if(type==='date'&&v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))throw Error(label+' YYYY-MM-DD olmalı')}
if(k==='orders'&&o.eta&&o.etd&&o.eta<o.etd)throw Error('ETA, ETD tarihinden önce olamaz.');
if(k==='labels'&&Number(o.pack)>0&&[o.lowerOpen,o.upperOpen].some(x=>Number(x)>Number(o.pack)))throw Error('Açık adet paket adedini geçemez.');
if(k==='quotes'&&!state.ports.some(p=>p.port===o.port&&p.country===o.country))throw Error('Tanımlı ülke ve limanı seçin.');
if(['orders','quotes'].includes(k)&&o.price!==undefined&&o.price!==''&&(!Number.isFinite(Number(o.price))||Number(o.price)<0))throw Error('Navlun fiyatı sayısal ve pozitif olmalı.');
return o}
document.addEventListener('submit',e=>{if(e.target.id!=='editForm'||!drawer||!['labels','orders','quotes'].includes(drawer.type))return;try{const o={...drawer.original,...Object.fromEntries(new FormData(e.target))};if(Object.values(o).includes('__custom__'))return;validate(drawer.type,o,[...new FormData(e.target).keys()])}catch(err){e.preventDefault();e.stopImmediatePropagation();toast(err.message)}},true);
function resize(d){if(q('.bk-resize-grip',d))return;const grip=E('div');grip.className='bk-resize-grip';grip.title='Panel genişliği';d.prepend(grip);grip.addEventListener('pointerdown',e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const x=e.clientX,w=d.getBoundingClientRect().width;const move=ev=>root.style.setProperty('--bk-record-width',Math.round(Math.min(innerWidth*.85,Math.max(440,w+x-ev.clientX)))+'px');const end=()=>{put('width',parseInt(root.style.getPropertyValue('--bk-record-width'))||650);grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',end)};grip.addEventListener('pointermove',move);grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end)})}
function cloneRecord(){if(!writable()||!drawer||drawer.isNew||!['orders','quotes'].includes(drawer.type))return;const k=drawer.type,o=JSON.parse(JSON.stringify(drawer.original));if(k==='quotes'&&(!String(o.country||'').trim()||!String(o.port||'').trim()||!state.ports.some(p=>low(p.country)===low(o.country)&&low(p.port)===low(o.port)))){toast('Kaynak teklifin ülke ve limanını doğrulayın.');return}if(!confirm('Mevcut kayıt yeni taslak olarak kopyalansın mı?'))return;void requestDrawerClose().then(ok=>{if(!ok)return;if(k==='quotes'){selectedPort=o.port;if(typeof window.BK?.openSeeded!=='function'){toast('Teklif taslağı oluşturulamadı. Sayfayı yenileyin.');return}const hasOrigin=Object.prototype.hasOwnProperty.call(o,'origin');window.BK.openSeeded(k,{country:o.country,port:o.port,origin:hasOrigin?o.origin:''});if(!drawer||drawer.type!==k||!drawer.isNew)return;const form=q('#editForm'),country=form?.elements.namedItem('country'),port=form?.elements.namedItem('port'),origin=form?.elements.namedItem('origin');if(drawer.original.country!==o.country||drawer.original.port!==o.port||!country||!port||country.value!==String(o.country)||port.value!==String(o.port)||!origin){closeDrawer();toast('Kaynak teklifin ülke ve limanı taslağa güvenle aktarılamadı. Kayıt eklenmedi.');return}if(hasOrigin)drawer.original.origin=o.origin;else delete drawer.original.origin;origin.value=String(o.origin??'')}else openDrawer(k);if(!drawer)return;const skip=new Set(['id','no','booking','tracking','trackingLabel','date','loading','eta','etd','cutoff','freeUntil','validUntil','loadingStatus','production','ss','bl','origin','dhl','coa','price','quotedPrice','quotedBasis','priceBasis','requestId','quoteId','sourceDocumentId','documentId']);for(const [key,v] of Object.entries(o)){if(skip.has(key)||k==='quotes'&&['country','port'].includes(key))continue;const input=q('#editForm')?.elements.namedItem(key);if(input&&typeof v!=='object'){if(input.tagName==='SELECT'&&![...input.options].some(x=>x.value===String(v)))continue;input.value=String(v??'')}}toast('Yeni taslak oluşturuldu. Referans, tarih ve fiyatı kontrol edin.')})}
function restoreAudit(){if(memberRole!=='admin')return;if(window.BKRecordControls?.history)return window.BKRecordControls.history();const d=dialog('Silinen kayıtlar · son 150 işlem');for(const a of auditRows.filter(x=>x.action==='DELETE'&&kinds.includes(x.kind))){const row=E('div');row.className='bk-product-docs-row';row.append(E('strong',a.kind+' · '+a.record_id+' · '+new Date(a.occurred_at).toLocaleDateString('tr-TR')),button('Geri yükle',async()=>{guard();if(memberRole!=='admin')return;const p=a.previous_data?.payload||a.previous_data;if(!p||p.id!==a.record_id)throw Error('Arşiv verisi doğrulanamadı.');if(state[a.kind].some(x=>x.id===p.id))throw Error('Kayıt zaten mevcut.');if(!confirm('Kayıt aynı kimlikle geri yüklensin mi?'))return;await saveRecord(a.kind,p,true,null);d.close();render();toast('Kayıt geri yüklendi.')}));d.append(row)}}
async function storage(path,opt={}){if(!writable())throw Error('Yetki yok.');const token=await refreshSession();const response=await fetch(API_URL+'/storage/v1/'+path,{...opt,headers:{apikey:API_KEY,Authorization:'Bearer '+token,...opt.headers},cache:'no-store'});if(!response.ok)throw Error('Dosya işlemi başarısız ('+response.status+')');return response}
const bucket='panel-product-private',pathEncode=x=>x.split('/').map(encodeURIComponent).join('/');
const docCategoryName=k=>({recipe:tr('Ürün reçeteleri','Product formulations'),coa:tr('Analiz sertifikaları','Certificates of analysis'),technical:tr('Etiketler ve teknik belgeler','Labels and technical documents')})[k];
const canReadDocs=k=>writable()&&(k!=='recipe'||memberRole==='admin');
const validDriveId=v=>/^[A-Za-z0-9_-]{10,200}$/.test(String(v||''));
const docMeta=r=>[r.revision_label,r.source_order_ref?tr('Kaynak sipariş','Source order')+': '+r.source_order_ref:'',r.source_document_ref?tr('Belge no','Document no')+': '+r.source_document_ref:'',r.batch?tr('Parti','Batch')+': '+r.batch:'',r.document_date?tr('Belge tarihi','Document date')+': '+r.document_date:''].filter(Boolean).join(' · ');
function driveIdFromUrl(value){
 const raw=String(value||'').trim();if(!raw)return null;
 const m=raw.match(/^https:\/\/(?:drive\.google\.com\/file|docs\.google\.com\/(?:document|spreadsheets|presentation))\/d\/([A-Za-z0-9_-]{10,200})(?:\/(?:view|edit|preview))?\/?(?:[?#][^\r\n]*)?$/);
 if(!m||!validDriveId(m[1]))throw Error(tr('Geçerli bir Google Drive dosya bağlantısı girin. Klasör bağlantısı kabul edilmez.','Enter a valid Google Drive file link, not a folder.'));
 return m[1]
}
const sourceTemplate=r=>({title:'CERTIFICATE OF ANALYSIS',fromArchiveTemplate:true,batch:'',document_date:'',revision_label:'',parameters:(Array.isArray(r.parameters)?r.parameters:[]).map(p=>({parameter:String(p.parameter??''),unit:String(p.unit??''),specification:String(p.specification??''),result:'',method:String(p.method??'')}))});
function closeWorkbenches(){for(const d of document.querySelectorAll('dialog.bk-workbench')){if(d.open)d.close();d.remove()}}
window.BKWorkbench={close:closeWorkbenches};
function openSourceTemplate(productId,r,owner){
 if(account()!==owner||!canReadDocs('coa')||!window.BKOpsSuite)return;
 closeWorkbenches();window.BKOpsSuite.coa(productId,sourceTemplate(r))
}
const sourceMismatch=r=>r.category==='coa'&&r.source_drive_id&&(!r.source_document_ref||!r.document_date||r.source_document_ref!==r.source_order_ref);
function documentFileControl(r){
 if(r.file_path)return button(tr('Belgeyi önizle','Preview document'),async()=>{if(!canReadDocs(r.category))throw Error(tr('Yetki yok.','Access denied.'));const owner=account(),res=await storage('object/authenticated/'+bucket+'/'+pathEncode(r.file_path)),blob=await res.blob();if(account()!==owner||!canReadDocs(r.category))return;window.BKSourcePreview?.openBlob(blob,r.file_name||r.title||'Belge')});
 if(validDriveId(r.source_drive_id))return button(tr('Belgeyi önizle','Preview document'),()=>{if(!canReadDocs(r.category))return;window.BKSourcePreview?.open(r.source_drive_id,r.title||tr('Kaynak belge','Source document'),[[tr('Belge','Document'),r.title||''],[tr('Tarih','Date'),r.document_date||''],[tr('Revizyon','Revision'),r.revision_label||'']])});
 return null
}
function productArchiveRow(r,productId,owner=account()){
 const line=E('div');line.className='bk-product-docs-row';
 const info=E('div');info.className='bk-product-doc-info';info.append(E('strong',r.title||tr('Belge','Document')));
 const meta=docMeta(r);if(meta)info.append(E('small',meta));
 if(sourceMismatch(r)) {const warning=E('small',tr('Arşiv belgesi: parti/tarih ve sipariş eşleşmesini doğrulayın.','Archived document: verify batch, date and order match.'));warning.className='bk-product-doc-warning';info.append(warning)}
 if(r.category==='coa'&&r.parameters?.length&&r.parameters.some(p=>!String(p.result??'').trim()))info.append(E('small',tr('Kaynakta ayrı test sonucu bulunmayan parametreler var.','Some parameters have no separate test result in the source.')));
 if(r.source_drive_id&&!validDriveId(r.source_drive_id))info.append(E('small',tr('Kaynak bağlantısı doğrulanamadı.','Invalid source link.')));
 line.append(info);const open=documentFileControl(r);if(open)line.append(open);if(r.category==='coa'&&r.parameters?.length&&productId)line.append(button(tr('Analiz tablosu','Analysis table'),()=>openProductAnalysis(productId,r,owner)));
 if(memberRole==='admin'&&r.id&&productId){
  const del=button(tr('Belge kaydını sil','Remove document record'),async()=>{
   const valid=()=>line.isConnected&&account()===owner&&memberRole==='admin'&&canReadDocs(r.category);
   if(!valid()||del.disabled)return;
   if(!await panelConfirm(r.title+'\n'+tr('Paneldeki belge kaydı ve varsa analiz değerleri kalıcı olarak silinir. Kaynak dosya korunur.','Permanently remove this document entry and analysis values. The source file is kept.'),{danger:true})||!valid())return;
   del.disabled=true;
   try{
    const out=await api('panel_product_documents?id=eq.'+encodeURIComponent(r.id)+'&product_id=eq.'+encodeURIComponent(productId)+'&select=id',{method:'DELETE',headers:{Prefer:'return=representation'}});
    if(out?.[0]?.id!==r.id)throw Error(tr('Kaydı yenileyin.','Refresh the record.'));
    if(valid()){document.querySelectorAll('[data-archive-record]').forEach(x=>{if(x.dataset.archiveRecord===String(r.id))x.remove()});toast(tr('Belge kaydı silindi.','Document entry removed.'))}
   }catch(e){if(valid()){line.append(E('small',e.message));del.disabled=false}}
  });line.dataset.archiveRecord=r.id;line.append(del);
 }
 return line
}
function openProductAnalysis(productId,r,owner){
 if(account()!==owner||!canReadDocs('coa'))return;
 const x=dialog(tr('Analiz','Analysis')+' · '+r.title);
 const meta=docMeta(r);if(meta)x.append(E('p',meta));
 x.append(E('p',tr('Kaynak belgedeki değerler değiştirilmeden gösterilir. Belirtilmeyen sonuç, birim veya yöntem boş bırakılmıştır. Arşiv kaydı yeni parti onayı değildir.','Source values are shown as recorded. Missing results, units or methods remain blank. An archived record is not approval for a new batch.')));
 const wrap=E('div');wrap.className='bk-product-analysis-table';const t=E('table'),head=E('thead'),hr=E('tr'),body=E('tbody');
 for(const label of [tr('Parametre','Parameter'),tr('Birim','Unit'),tr('Spesifikasyon','Specification'),tr('Sonuç','Result'),tr('Yöntem','Method')])hr.append(E('th',label));head.append(hr);
 for(const p of r.parameters||[]){const line=E('tr');for(const key of ['parameter','unit','specification','result','method'])line.append(E('td',String(p[key]??'')||'—'));body.append(line)}t.append(head,body);wrap.append(t);x.append(wrap);
 if(window.BKOpsSuite){x.append(button(tr('Yeni COA oluştur','Create new COA'),()=>openSourceTemplate(productId,r,owner)));x.append(E('p',tr('Yeni belgeye parametre ve spesifikasyonlar aktarılır. Parti, analiz tarihi ve ölçüm sonuçları yeniden girilmelidir.','Parameters and specifications are copied. Enter the new batch, analysis date and measurement results.')))}
}
async function productDocs(productId,category){
 if(!canReadDocs(category))throw Error(tr('Bu belge türüne erişim yetkiniz yok.','You do not have access to this document category.'));
 const owner=account();const product=(state.products||[]).find(p=>p.id===productId);
 const d=dialog(docCategoryName(category)+(product?.name?' · '+product.name:''));
 let rows;try{rows=await api('panel_product_documents?product_id=eq.'+encodeURIComponent(productId)+'&category=eq.'+category+'&order=source_order_ref.desc.nullslast,document_date.desc.nullslast,created_at.desc');if(account()!==owner||!canReadDocs(category)||!d.isConnected){if(d.open)d.close();return}}catch(e){if(d.open)d.close();throw e}
 if(!rows.length)d.append(E('p',tr('Bu ürün için henüz belge eklenmedi.','No documents have been added for this product.')));
 if(rows.some(r=>r.source_drive_id))d.append(E('p',tr('Drive bağlantıları orijinal belgeleri açar; mevcut Google erişim izinleri geçerlidir. Kaynak klasörü, belgenin onaylanmış son revizyonu anlamına gelmez.','Drive links open original documents under existing Google permissions. The source folder is not an approved latest revision.')));
 for(const r of rows){
  const line=productArchiveRow(r,productId,owner);
  if(category==='coa'&&r.parameters?.length&&!r.source_drive_id&&window.BKOpsSuite)line.append(button('COA çıktısı',()=>{if(account()!==owner||!canReadDocs(category))return;d.close();window.BKOpsSuite.coa(productId,r)}));
  d.append(line)
 }
if(category==='coa'&&window.BKOpsSuite)d.append(button(tr('Yeni COA şablonu','New COA template'),()=>{d.close();window.BKOpsSuite.coa(productId)}));
const title=E('input'),revision=E('input'),batch=E('input'),date=E('input'),file=E('input'),params=E('textarea'),drive=E('input'),orderRef=E('input'),docRef=E('input');drive.type='url';drive.placeholder='https://drive.google.com/file/d/.../view';drive.maxLength=2048;orderRef.maxLength=100;docRef.maxLength=100;date.type='date';file.type='file';file.accept=category==='recipe'?'image/png,image/jpeg,image/webp':'application/pdf,image/png,image/jpeg,image/webp,.xlsx,.docx';title.maxLength=200;revision.maxLength=100;batch.maxLength=100;params.rows=5;params.placeholder='Parametre [TAB] Birim [TAB] Spesifikasyon [TAB] Sonuç [TAB] Yöntem';d.append(E('h3','Yeni belge / revizyon'),field('Belge adı',title),field('Revizyon',revision),field('Tarih',date));if(category==='coa')d.append(field('Parti',batch),field('Analiz satırları (Excel’den 5 sütun yapıştırın)',params));d.append(field('Kaynak sipariş no (varsa)',orderRef));if(category==='coa')d.append(field('Belge no (varsa)',docRef));d.append(field('Drive dosya bağlantısı (isteğe bağlı)',drive),E('small','Mevcut Google erişim izinleri korunur. Bağlantı veya yerel dosya seçin.'),field('Dosya (en fazla 15 MB)',file));let busy=false;d.append(button('Kaydet',async()=>{if(busy||account()!==owner||!canReadDocs(category)||!d.open)return;const driveId=driveIdFromUrl(drive.value),f=file.files[0],p=category==='coa'?params.value.split(/\r?\n/).filter(x=>x.trim()).map(x=>{const a=x.split('\t');if(a.length!==5)throw Error('Her analiz satırı 5 sütun olmalı.');return Object.fromEntries(['parameter','unit','specification','result','method'].map((k,i)=>[k,a[i].trim()]))}):[];if(!title.value.trim()||(!f&&!driveId&&!p.length)||p.length>100||p.some(x=>!x.parameter))throw Error('Belge adı ve geçerli dosya, Drive bağlantısı veya analiz verisi gerekli.');if(f&&driveId)throw Error('Drive bağlantısı veya yerel dosyadan yalnız birini seçin.');if(category==='coa'&&!driveId&&!f&&(!batch.value.trim()||!date.value||p.some(x=>!x.specification||!x.result)))throw Error('Yeni analizde parti, tarih, spesifikasyon ve gerçek sonuçlar gerekli.');if(f&&f.size>15728640)throw Error('Dosya 15 MB sınırını aşıyor.');if(category==='recipe'&&f&&!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Reçete için PNG, JPEG veya WEBP seçin.');busy=true;let path=null;try{if(f){const ext=String(f.name.split('.').pop()).toLowerCase();if(!['pdf','jpg','jpeg','png','webp','xlsx','docx'].includes(ext))throw Error('Dosya türü desteklenmiyor.');path=category+'/'+productId+'/'+crypto.randomUUID()+'.'+ext;await storage('object/'+bucket+'/'+pathEncode(path),{method:'POST',headers:{'Content-Type':f.type||'application/octet-stream','x-upsert':'false'},body:f})}if(account()!==owner||!canReadDocs(category)||!d.open)throw Error('Oturum veya pencere değişti.');await api('panel_product_documents',{method:'POST',body:{product_id:productId,category,title:title.value.trim(),revision_label:revision.value,batch:batch.value,document_date:date.value||null,parameters:p,file_path:path,file_name:f?.name||null,source_drive_id:driveId,source_order_ref:orderRef.value.trim()||null,source_document_ref:category==='coa'?docRef.value.trim()||null:null}});if(account()!==owner||!canReadDocs(category)||!d.open)return;d.close();toast('Yeni revizyon kaydedildi.');if(page==='products')render();await productDocs(productId,category)}catch(e){if(path)toast('Belge kaydı başarısızsa yüklenen dosyayı yönetici kontrol etmeli.');throw e}finally{busy=false}}))}
const importKinds=['customers','products','labels','orders','contacts'];
const importNorm=v=>String(v??'').trim().toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/\s+/g,' ');
function importKey(k,o){
 const n=importNorm;
 if(k==='customers')return n(o.company)+'|'+n(o.country);
 if(k==='products')return n(o.code||o.name);
 if(k==='labels')return n(o.color);
 if(k==='orders')return n(o.company)+'|'+n(o.country)+'|'+n(o.no);
 if(k==='contacts')return n(o.company)+'|'+n(o.name)+'|'+contactEmails(o.email).map(n).sort().join(';');
 return n(recordName(k,o));
}
function importDate(v,date1904=false){
 const raw=String(v??'').trim();if(!raw)return '';
 let out=raw;
 if(/^\d+(?:\.0+)?$/.test(raw)){const days=Number(raw);if(!Number.isInteger(days)||days<1||days>80000||(!date1904&&days===60))throw Error('Excel tarih değeri geçersiz.');out=new Date(Date.UTC(date1904?1904:1899,date1904?0:11,date1904?1:30)+(date1904||days>=61?days:days+1)*86400000).toISOString().slice(0,10)}
 else if(/^\d{2}[./]\d{2}[./]\d{4}$/.test(raw)){const [d,m,y]=raw.split(/[./]/);out=y+'-'+m+'-'+d}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(out)||!Number.isFinite(Date.parse(out+'T00:00:00Z'))||new Date(out+'T00:00:00Z').toISOString().slice(0,10)!==out)throw Error('Tarih YYYY-MM-DD biçiminde ve geçerli olmalı.');
 return out
}
function buildImportJobs(k,fields,map,existing,makeId,date1904=false){
 if(!importKinds.includes(k))throw Error('Bu bölüm toplu kayıt aktarımını desteklemiyor.');
 const allowed=fields.map(x=>x[0]),cols=allowed.map((key,i)=>{let c='',n=i+1;while(n){n--;c=String.fromCharCode(65+n%26)+c;n=Math.floor(n/26)}if(String(map[c+'1']??'')!==key)throw Error('Aktarim sayfasındaki şablon başlıkları değiştirilmemeli.');return c});
 const nums=[...new Set(Object.keys(map).map(x=>Number(x.match(/\d+$/)?.[0]||0)).filter(n=>n>2))].sort((a,b)=>a-b).filter(n=>cols.some(c=>String(map[c+n]??'').trim()!==''));
 if(!nums.length||nums.length>100)throw Error(nums.length?'En fazla 100 yeni kayıt aktarılabilir.':'Dolu veri satırı bulunamadı.');
 const known=new Set(existing.map(x=>importKey(k,x))),jobs=[];
 for(const n of nums){try{
  const o={id:makeId()};fields.forEach(([key,label,type],i)=>{let v=String(map[cols[i]+n]??'').trim();if(v==='__custom__')throw Error(label+' için gerçek değer gerekli.');if(type==='date')v=importDate(v,date1904);if(['integer','positive','number','price'].includes(type)&&/^\d+,\d+$/.test(v))v=v.replace(',','.');o[key]=v});
  if(k==='products'){o.code=o.code||o.name;o.label=o.label||o.name;o.currency=o.currency||'USD'}
  if(k==='customers')o.status=o.status||'Yeni aday';
  if(k==='contacts'){const emails=contactEmails(o.email);if(!emails.length)throw Error('Geçerli e-posta adresi gerekli.');o.email=emails.join('; ')}
  validate(k,o,allowed);const key=importKey(k,o);if(known.has(key))throw Error('Tekrarlanan kayıt: '+recordName(k,o));known.add(key);jobs.push(o)
 }catch(e){throw Error('Excel satır '+n+': '+e.message)}}
 return jobs
}
function importExcel(k){
 guard();if(!importKinds.includes(k))return;if(k==='customers')window.BK?.syncCrmCustomerSchema?.();
 const owner=account(),d=dialog(tr('Excel’den kayıt ekle','Add records from Excel')),fields=(schemas[k]||[]).flatMap(x=>x[1]).filter(x=>x[2]!=='readonly'&&x[0]!=='id'),file=E('input'),preview=E('div'),msg=E('p');file.type='file';file.accept='.xlsx,.xlsm';msg.setAttribute('role','status');let jobs=[],generation=0,working=false;const allowed=fields.map(x=>x[0]);
 d.append(E('p','1. Şablonu indir. 2. İlk iki başlık satırına dokunmadan üçüncü satırdan itibaren yeni kayıtları ekle. 3. Dosyayı seç, tüm önizlemeyi kontrol et. 4. Onayla ve ekle. Mevcut kayıtlar üzerine yazılmaz. Her aktarım en fazla 100 satır / 5 MB. Bu araç Drive belge arşivini veya rastgele Excel tablolarını otomatik içeri aktarmıyor.'),button('Excel şablonu indir',()=>download(makeXlsx({'Aktarim':[allowed,fields.map(x=>x[1])]}),'AKTARIM-'+k+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')),field('Excel dosyası',file),msg,preview);
 const save=button('Onayla ve ekle',async()=>{
  guard();if(working||!jobs.length||account()!==owner||!d.open)throw Error('Önce geçerli dosya seçin.');
  if(!await panelConfirm(jobs.length+' yeni kayıt eklenecek. Mevcut kayıtlar değişmez.',{title:'Excel aktarım onayı',accept:'Kayıtları ekle',cancel:'Vazgeç'}))return;
  if(account()!==owner||!d.open||!writable())return;
  working=true;saveBusy=true;save.disabled=true;file.disabled=true;let n=0;const all=jobs.length;
  try{
   await loadAll();if(account()!==owner||!d.open||!writable())return;const known=new Set((state[k]||[]).map(o=>importKey(k,o)));
   if(jobs.some(o=>known.has(importKey(k,o))))throw Error('Aktarım öncesi aynı kayıt bulundu. Şablonu yeniden kontrol edin.');
   for(const o of jobs){if(account()!==owner||!d.open||!writable())throw Error('Oturum veya ekran değişti.');await saveRecord(k,o,true,null);n++;msg.textContent=n+'/'+all+' kayıt eklendi.'}
   if(account()===owner&&d.open){d.close();render();toast(n+'/'+all+' kayıt eklendi.')}
  }catch(e){if(account()===owner&&d.open){msg.textContent=n+'/'+all+' kayıt teyit edildi. '+e.message+' Mevcut listeyi yenileyip kalan satırları kontrol edin. Otomatik yeniden deneme yapılmaz.';jobs=[];preview.replaceChildren();render()}}
  finally{saveBusy=false;working=false;file.disabled=false;save.disabled=true}
 });
 save.disabled=true;d.append(save);
 file.onchange=async()=>{if(working)return;const token=++generation;jobs=[];save.disabled=true;preview.replaceChildren();msg.textContent='Dosya okunuyor…';try{
  const f=file.files[0];if(!f||!/\.(xlsx|xlsm)$/i.test(f.name)||!f.size||f.size>5*1024*1024)throw Error('En fazla 5 MB geçerli XLSX veya XLSM dosyası seçin.');
  const zip=await readZip(await f.arrayBuffer()),map=window.BK.xlsxMap(zip,'Aktarim');if(token!==generation||account()!==owner||!d.open)return;
  jobs=buildImportJobs(k,fields,map,state[k]||[],()=>crypto.randomUUID(),/date1904=["'](?:1|true)["']/i.test(zip['xl/workbook.xml']||''));
  const wrap=E('div');wrap.className='tablewrap bk-excel-preview';const t=E('table'),hr=E('tr'),thead=E('thead'),tbody=E('tbody');for(const [key,label] of fields)hr.append(E('th',label));thead.append(hr);for(const o of jobs){const row=E('tr');for(const [key] of fields)row.append(E('td',String(o[key]??'')));tbody.append(row)}t.append(thead,tbody);wrap.append(t);preview.append(wrap);msg.textContent=jobs.length+' geçerli yeni kayıt. Önizlemedeki tüm değerleri kontrol edin.';save.disabled=false;
 }catch(e){if(token===generation&&account()===owner&&d.open){jobs=[];msg.textContent=e.message;save.disabled=true}}}
}
function scan(){if(!session||!memberRole)return;const d=q('#drawerRoot .bk-record-page>.drawer');if(d){resize(d);const head=q('.drawer-head .bk-inline',d);if(head&&!q('[data-wb-clone]',head)&&drawer&&!drawer.isNew&&writable()&&['orders','quotes'].includes(drawer.type)){const b=button(tr('Çoğalt','Duplicate'),cloneRecord);b.dataset.wbClone='1';head.prepend(b)}}
const content=q('#content');if(!content)return;const k=currentKind(),t=q('.tablewrap table',content);
const listPage=t&&t.tHead?.rows.length&&!q('.bk-product-profile,.bk-crm-profile',content);
const supported=['customers','products','labels','orders','contacts'].includes(k);
const crmList=page!=='crm'||['customers','prospects'].includes(window.BK?.helpContext?.().crmTab);
const host=page==='crm'?q('.bk-crm-navrow .bk-crm-actions',content):q('#bkContextActions');
for(const b of document.querySelectorAll('[data-wb-import]'))if(b.parentElement!==host||b.dataset.wbImport!==k||!listPage||!crmList||!writable())b.remove();
if(listPage&&supported&&crmList&&host&&writable()&&!q('[data-wb-import]',host)){const b=button(tr("Excel'den kayıt ekle",'Add records from Excel'),()=>importExcel(k));b.title=tr('Excel şablonuyla en fazla 100 yeni kayıt ekleyin. Mevcut kayıtlar değişmez.','Add up to 100 new records using the Excel template. Existing records stay unchanged.');b.dataset.wbImport=k;const download=[...host.children].find(x=>/excel|export/i.test(x.dataset.bk||x.dataset.action||''));if(download)download.after(b);else host.append(b)}
if(page==='audit'&&memberRole==='admin'&&!q('[data-wb-restore]',content)){const b=button('Silinen kayıtları geri yükle',restoreAudit);b.dataset.wbRestore='1';content.prepend(b)}
if(page==='products'&&writable()){
 const profile=q('.bk-product-profile',content);
 if(profile&&!profile.dataset.wbDocsInitialized){
  const pid=q('[data-bk="product-edit"]',profile)?.dataset.bkid;
  if(pid){
   profile.dataset.wbDocsInitialized='1';const owner=account(),cards=[...profile.querySelectorAll('[data-product-archive]')].filter(card=>canReadDocs(card.dataset.productArchive));
   for(const card of cards){const category=card.dataset.productArchive;const b=button(tr('Belge arşivi / yeni kayıt','Document archive / new record'),()=>productDocs(pid,category));b.dataset.wbDoc='1';card.append(b)}
   if(cards.length)void api('panel_product_documents?select=id,category,title,revision_label,source_drive_id,source_order_ref,source_document_ref,batch,document_date,file_path,file_name,parameters&product_id=eq.'+encodeURIComponent(pid)+'&order=source_order_ref.desc.nullslast,document_date.desc.nullslast,created_at.desc').then(rows=>{
    if(!profile.isConnected||page!=='products'||account()!==owner||!writable())return;
    for(const card of cards){const category=card.dataset.productArchive;if(!canReadDocs(category))continue;const list=q('.bk-product-archive-list',card);if(!list)continue;const docs=rows.filter(r=>r.category===category);list.replaceChildren();const count=E('p',docs.length+' '+tr('belge','documents'));count.className='bk-product-doc-count';list.append(count);if(!docs.length)list.append(E('small',tr('Bu ürün için henüz belge yok.','No documents for this product yet.')));for(const r of docs.slice(0,5))list.append(productArchiveRow(r,pid,owner));if(docs.length>5)list.append(E('small',tr('Diğer kayıtlar belge arşivinde.','More records in the document archive.')));if(category==='coa'&&docs.length)list.append(button(tr('Analiz tablolarını aç','Open analysis tables'),()=>productDocs(pid,category)))}
   }).catch(()=>{if(!profile.isConnected||account()!==owner)return;for(const card of cards){const list=q('.bk-product-archive-list',card);if(list)list.textContent=tr('Liste alınamadı. Belge arşivinden tekrar deneyin.','Could not load the list. Retry from the document archive.')}})
  }
 }
}}

let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;try{scan()}catch(e){console.warn('workbench',e.message)}})}
window.BKWorkbench={cloneRecord};
const mo=new MutationObserver(m=>{if(m.some(x=>x.type==='childList'&&x.addedNodes.length))schedule()});for(const id of ['content','drawerRoot']){const el=document.getElementById(id);if(el)mo.observe(el,{childList:true,subtree:true})}schedule();
})();