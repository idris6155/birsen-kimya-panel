
(()=>{'use strict';
const css=document.createElement('style');
css.textContent=`
.bk-modal-close{display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 34px!important;width:34px!important;height:34px!important;min-width:34px!important;min-height:34px!important;max-width:34px!important;padding:0!important;background:#fff0ef!important;border:1px solid #f5c7c2!important;color:#b9362c!important;border-radius:8px!important;font:700 24px/1 system-ui!important;text-align:center!important;cursor:pointer!important}
.bk-modal-close:hover,.bk-modal-close:focus-visible{background:#b9362c!important;color:#fff!important;border-color:#b9362c!important}
.bk-modal-close:disabled{opacity:.45;cursor:not-allowed!important}
#bkPanelUserChip{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:650;white-space:nowrap;color:var(--ink,#243542);border:1px solid var(--line,#e4e9ed);border-radius:8px;padding:6px 9px;max-width:225px;overflow:hidden;text-overflow:ellipsis}
#bkPanelUserChip[hidden]{display:none!important}#bkPanelUserChip svg{width:15px;height:15px;flex:none}
#sessionName strong{display:block;font-size:13px;color:inherit;margin-bottom:2px}#sessionName small{display:block;font-size:11px;color:inherit;opacity:.7}
.bk-price-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;align-items:end;padding:10px;border:1px solid #dfe7ec;border-radius:10px;background:#f6f8fa;margin-bottom:12px}
.bk-price-filters select{max-width:100%;min-width:0;width:100%;padding:8px;font-size:12px}
.bk-price-filters .btn{min-height:34px;justify-content:center}
.bk-price-results,.bk-price-charts,.bk-analytics-results{display:grid;gap:12px;min-width:0}
.bk-price-chart-card{padding:14px 16px!important;min-width:0;max-width:100%;overflow:hidden;border:1px solid var(--line,#dfe7ec)!important;border-radius:12px!important;background:#fff}
.bk-price-chart-card h3{font-size:16px;margin:0 0 7px;color:#273b4b}.bk-price-chart-card h4{font-size:13px;margin:16px 0 8px;color:#40566a}
.bk-price-chart-title,.bk-price-list-title{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:10px}
.bk-price-muted{display:block;color:#6e8192;font-size:11px;line-height:1.45;overflow-wrap:anywhere}
.bk-price-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:10px 0 13px}
.bk-price-metric{border:1px solid #e5ebf0;background:#f8fafc;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:4px;min-width:0}
.bk-price-metric small{font-size:11px;font-weight:600;color:#63768b}
.bk-price-metric strong{font-size:clamp(15px,1.6vw,22px);font-weight:700;line-height:1.25;letter-spacing:-.35px;overflow-wrap:anywhere;color:#263b4d;font-variant-numeric:tabular-nums}
.bk-price-metric.up strong,.bk-price-tip-row .up,.bk-price-table .up{color:#14724e!important}.bk-price-metric.down strong,.bk-price-tip-row .down,.bk-price-table .down,.bk-analytics-bar-row .down{color:#b63a32!important}
.bk-price-scroll{overflow-x:auto;overflow-y:hidden;max-width:100%;min-width:0;overscroll-behavior-x:contain;overscroll-behavior-y:auto}
.bk-price-stage{position:relative;width:max-content;min-width:100%;min-height:235px;overflow:visible}
.bk-price-stage svg{display:block;width:100%;height:auto;max-width:none;min-height:235px;overflow:visible}
.bk-price-stage svg [role=button]:focus-visible{outline:none;stroke:#263b4d;stroke-width:1;stroke-dasharray:4 3}
.bk-price-tooltip{position:absolute;z-index:2;width:min(255px,calc(100vw - 52px));background:#172b3d;color:#f5f8fa;box-shadow:0 7px 28px #172b3d35;border-radius:9px;padding:10px 12px;pointer-events:none;font-size:12px}
.bk-price-tooltip[hidden]{display:none!important}.bk-price-tooltip strong{font-size:14px;display:block;overflow-wrap:anywhere}.bk-price-tooltip small{display:block;color:#d2e0ea;font-size:10.5px;margin:3px 0 6px;overflow-wrap:anywhere}.bk-price-tip-row{display:flex;justify-content:space-between;gap:8px;margin:5px 0;line-height:1.3}.bk-price-tip-row span{color:#c1d1dd}.bk-price-tip-row b{text-align:right;color:#fff}.bk-price-tip-row .up{color:#8ee5b5!important}.bk-price-tip-row .down{color:#ffc0b5!important}
.bk-price-legend{display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:11px;color:#607187;margin:8px 0 6px}.bk-price-legend .sale{color:#d7602c}.bk-price-legend .cost{color:#16897d}.bk-price-legend .profit{color:#315b8c}.bk-price-legend small{font-size:11px}
.bk-price-table{width:100%;border-collapse:collapse;font-size:12px;white-space:normal;table-layout:auto;color:#263b4d}.bk-price-table th{padding:8px;text-align:left;font-size:10.5px;background:#f4f7fa;white-space:nowrap}.bk-price-table td{padding:8px;border-bottom:1px solid #edf1f5;font-variant-numeric:tabular-nums;vertical-align:middle}.bk-price-table td:nth-child(n+3){white-space:nowrap}.bk-price-table tr:hover td{background:#f8fafc}
.bk-price-order-link{font:600 12px system-ui;color:#25445f;border:0;background:none;padding:0;cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:2px}
.bk-price-row-detail{font-size:10.5px;color:#728398;margin-top:4px;max-width:260px}.bk-price-row-detail summary{cursor:pointer}.bk-price-row-detail small,.bk-price-row-detail a{display:block;white-space:normal;overflow-wrap:anywhere;font-size:11px}
.bk-analytics-dialog{width:min(1160px,calc(100vw - 24px))!important;max-width:none!important;max-height:calc(100dvh - 24px)!important}
.bk-analytics-months{display:grid;gap:0}.bk-analytics-month{display:grid;grid-template-columns:95px minmax(0,1fr);gap:12px;align-items:center;padding:9px 0;border-bottom:1px solid #edf1f4}.bk-analytics-month-label{display:grid;gap:4px;font-size:13px}
.bk-analytics-bars{display:grid;gap:4px;min-width:0}.bk-analytics-bar-row{display:grid;grid-template-columns:45px minmax(0,1fr) minmax(80px,auto);gap:8px;align-items:center;font-size:11px}.bk-analytics-bar-row b{text-align:right;font-variant-numeric:tabular-nums}.bk-analytics-track{background:#f0f3f6;border-radius:4px;height:9px;overflow:hidden}.bk-analytics-bar{height:100%;border-radius:4px}.bk-analytics-bar.sale{background:#ef682d}.bk-analytics-bar.cost{background:#16897d}.bk-analytics-bar.profit{background:#456e9b}.bk-analytics-bar.negative{background:#b63a32}
.bk-example-guide{margin:7px 0 10px;padding:0;border:0;border-radius:0;background:transparent;font:13px/1.55 system-ui;color:var(--muted,#405467)}
.bk-example-guide summary{font-weight:650;color:var(--ink,#283f54);cursor:pointer;width:fit-content;padding:3px 0}.bk-example-guide summary:hover{text-decoration:underline;text-underline-offset:3px}.bk-example-guide summary:focus-visible{outline:1px solid var(--action,#f15a24);outline-offset:3px}.bk-example-note{font-size:11px;color:#708090;margin:7px 0}.bk-example-guide ol{padding-left:21px;margin:8px 0 0}.bk-example-guide li{padding:5px 0}.bk-example-guide li strong{color:#30475b}.bk-example-guide li p{margin:3px 0 0;font-size:12px}

.bk-analytics-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px;padding:3px;border-bottom:1px solid #dfe7ec}
.bk-analytics-tabs .btn{font-size:12px;border:1px solid transparent;background:transparent;color:#607187;border-radius:7px}
.bk-analytics-tabs .btn[aria-pressed=true]{background:#fff0e8;color:#b54c1d;border-color:#f6cdb8;font-weight:650}
.bk-price-best{font-size:12px;color:#42576c;padding:9px 11px;background:#f5f8fa;border-radius:7px;margin:10px 0}
.bk-price-sort{display:flex;gap:6px;align-items:center;font-size:11px;color:#607187}.bk-price-sort[hidden]{display:none!important}.bk-price-sort:not([hidden]){margin:0 0 12px;justify-content:flex-end}.bk-price-sort select{font-size:12px;max-width:190px;padding:5px 8px}
.bk-product-rank{display:grid;gap:9px;margin:14px 0}.bk-product-rank-row{display:grid;grid-template-columns:minmax(110px,1.1fr) minmax(70px,2fr) minmax(60px,auto);align-items:center;gap:10px;font-size:12px}.bk-product-rank-row .bk-price-order-link{overflow-wrap:anywhere}.bk-product-rank-row b{text-align:right;font-variant-numeric:tabular-nums}.bk-product-rank-row .bk-analytics-track{height:12px}
@media(max-width:600px){.bk-analytics-tabs .btn{padding:6px 8px;font-size:11px}.bk-price-sort{flex-wrap:wrap}.bk-product-rank-row{grid-template-columns:minmax(80px,1fr) minmax(45px,1fr) minmax(45px,auto);gap:6px}.bk-price-sort select{max-width:145px}}

.bk-modal-close{display:grid!important;place-items:center!important;line-height:1!important;font-size:0!important}.bk-modal-close svg{display:block;width:18px!important;height:18px!important;flex:none;margin:0!important}
.bk-price-dialog[open]{width:calc(100vw - 24px)!important;height:calc(100dvh - 24px)!important;max-width:none!important;max-height:none!important;display:flex!important;flex-direction:column;overflow:hidden;padding:0}
.bk-price-dialog>.bk-feedback-head{padding:9px 14px;flex:none}.bk-price-dialog>.bk-feedback-head h2{font-size:16px}.bk-price-dialog>.bk-feedback-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:10px 14px;gap:8px;overscroll-behavior-y:auto}
.bk-price-dialog .bk-price-filters{padding:8px;gap:6px;margin-bottom:0;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));background:var(--bg);border-color:var(--line)}
.bk-price-dialog .bk-price-filters .bk-feedback-field>span{font-size:11px}
.bk-price-size-controls{display:flex;align-items:flex-end;flex-wrap:wrap;gap:8px;padding:4px 0 6px}.bk-price-size-controls .bk-feedback-field{min-width:125px;flex:0 1 auto}.bk-price-size-controls select{font-size:12px;min-height:30px;max-width:190px}.bk-price-size-controls .btn{min-height:30px;font-size:12px}
.bk-price-dialog .bk-price-chart-card{background:var(--paper);border-color:var(--line)!important;color:var(--ink);padding:10px 12px!important}.bk-price-dialog .bk-price-chart-card h3,.bk-price-dialog .bk-price-metric strong,.bk-price-dialog .bk-price-table,.bk-price-dialog .bk-price-order-link{color:var(--ink)}.bk-price-dialog .bk-price-muted,.bk-price-dialog .bk-price-metric small{color:var(--muted)}
.bk-price-dialog .bk-price-summary{margin:6px 0 8px;gap:6px}.bk-price-dialog .bk-price-metric{background:var(--bg);border-color:var(--line);padding:8px;gap:3px}.bk-price-dialog .bk-price-metric strong{font-size:19px}.bk-price-dialog .bk-price-table th{background:var(--table-bg);color:var(--table-ink)}.bk-price-dialog .bk-price-table td{border-color:var(--line)}.bk-price-dialog .bk-price-table tr:hover td{background:var(--hover)}
.bk-price-dialog .bk-price-stage{min-height:0}.bk-price-dialog .bk-price-stage svg{min-height:0;max-width:none}.bk-price-dialog .bk-price-tooltip{width:min(280px,calc(100vw - 50px));padding:8px 10px;font-size:11px}.bk-price-dialog .bk-price-tip-row{margin:3px 0;line-height:1.2}.bk-price-dialog .bk-price-tip-row b{overflow-wrap:anywhere}
.bk-example-guide{background:transparent;color:var(--ink)}.bk-example-guide summary,.bk-example-guide li strong{color:var(--ink)}.bk-example-note{color:var(--muted)}
@media(max-width:700px){.bk-price-dialog[open]{width:calc(100vw - 10px)!important;height:calc(100dvh - 10px)!important}.bk-price-dialog>.bk-feedback-body{padding:8px}.bk-price-dialog .bk-price-size-controls .bk-feedback-field{min-width:110px;flex:1 1 100px}.bk-price-dialog .bk-price-metric strong{font-size:16px}}
@media(max-width:700px){.bk-price-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.bk-price-chart-card{padding:11px!important}.bk-price-filters{grid-template-columns:repeat(2,minmax(0,1fr))}.bk-price-filters label:has(select){min-width:0}.bk-analytics-month{grid-template-columns:62px minmax(0,1fr);gap:7px}.bk-analytics-bar-row{grid-template-columns:36px minmax(0,1fr) minmax(62px,auto);gap:5px}.bk-analytics-bar-row small{font-size:10px}#bkPanelUserChip{max-width:150px;font-size:11px;padding:5px}#bkPanelUserChip svg{display:none}}
@media print{.bk-modal-close,.bk-example-guide,#bkPanelUserChip{display:none!important}}
`;
document.head.append(css);
const norm=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').toLowerCase().replace(/[^a-z0-9]/g,'');
function displayName(user){
 if(!user)return '';
 const metadata=String(user.user_metadata?.full_name||user.user_metadata?.name||user.user_metadata?.display_name||'').trim(),mail=String(user.email||'').split('@')[0],k=norm(mail),m=norm(metadata);
 if(/^(idrisdanismaz(?:\d+)?|idris)$/.test(k)||m==='idrisdanismaz')return 'İdris Danışmaz';
 if(/^(bekirogul(?:\d+)?|bekir)$/.test(k)||m==='bekirogul')return 'Bekir Oğul';
 return metadata.slice(0,100)||String(user.email||'Kullanıcı');
}
function updateIdentity(){
 const chip=document.getElementById('bkPanelUserChip'),side=document.getElementById('sessionName');
 if(!chip||!side)return;const user=typeof session!=='undefined'&&session?.user?.id&&typeof memberRole!=='undefined'&&memberRole?session.user:null;
 if(!user){chip.hidden=true;chip.replaceChildren();side.replaceChildren();return}
 const name=displayName(user),role=({admin:'Yönetici',editor:'Editör',viewer:'İzleyici'}[memberRole]||'');
 chip.hidden=false;chip.textContent=name;chip.title=name+' · '+role;const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=name;small.textContent=role;side.replaceChildren(strong,small);
}
window.BKPanelIdentity={displayName,update:updateIdentity};
const headerSel='header,.bk-confirm-head,.bk-feedback-head,.bk-feed-head,.bk-dialog-head,.bkh-manual-header,.bk-erp-head,.bk-workbench-head,.bk-dash-dialog-head,.drawer-head,.bk-preview-head,.bk-print-head,.bk-exit-head';
const closeLabel=/^(?:×|✕|✖|x|kapat|merkezi kapat|paneli kapat|pencereyi kapat|close|close center|close centre|close panel|close window|dış ticarete dön|back to foreign trade)$/i;
function explicitClose(b){const txt=b.textContent.trim(),aria=b.getAttribute('aria-label')||'',title=b.getAttribute('title')||'';return closeLabel.test(txt)||closeLabel.test(aria)||closeLabel.test(title)||b.matches('[data-preview-close],[data-print-close]')&&/^[×✕✖x]$/i.test(txt)}
function markClose(b){if(!b||b.dataset.centeredX==='1')return;b.classList.add('bk-modal-close');b.setAttribute('aria-label','Kapat / Close');b.title='Kapat / Close';b.dataset.centeredX='1';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'}
function findClose(d){const header=d.querySelector(headerSel);if(header){const b=[...header.querySelectorAll('button')].find(explicitClose);if(b)return b}return [...d.querySelectorAll('button')].find(b=>b.classList.contains('bk-modal-close')||/^[×✕✖x]$/i.test(b.textContent.trim())&&explicitClose(b))||null}
function polishDialog(d){if(!(d instanceof HTMLDialogElement)||d.id==='bkExitDialog')return;const close=findClose(d);if(close)markClose(close)}
function polishDrawer(){const header=document.querySelector('#drawerRoot .drawer-head');if(!header||header.querySelector('.bk-modal-close'))return;const candidate=[...header.querySelectorAll('button[data-action="close-drawer"]')].find(explicitClose);if(candidate){markClose(candidate);return}const target=header.querySelector('.bk-inline')||header;const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.action='close-drawer';b.textContent='×';markClose(b);target.append(b)}
function outside(d,e){const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom}
let backdrop=null;
document.addEventListener('pointerdown',e=>{backdrop=null;const d=e.target instanceof HTMLDialogElement?e.target:null;if(d?.open&&outside(d,e)&&d.id!=='bkExitDialog'&&findClose(d))backdrop=d},true);
document.addEventListener('pointercancel',()=>{backdrop=null},true);
document.addEventListener('click',e=>{const d=backdrop;backdrop=null;if(!d||!d.open||e.target!==d||!outside(d,e))return;const b=findClose(d);if(!b||b.disabled||typeof saveBusy!=='undefined'&&saveBusy)return;e.preventDefault();e.stopImmediatePropagation();b.click()},true);
const guides=[
 [/fiyat geçmişi|price history/i,'Fiyat geçmişi',[['Ürün ve ülke','Demo premiks → Nijerya. Aynı müşterinin aynı para birimi ve teslim koşulundaki fiyat grubunu seç.'],['Sipariş karşılaştırması','1,20 USD/kg → 1,32 USD/kg = +0,12 USD/kg ve %10 artış. 1 Ocak ile 1 Nisan arasında 90 gün (yaklaşık 3 ay).'],['Dönem görünümü','100 kg × 1,20 ve 300 kg × 1,32 = 1,29 USD/kg miktar ağırlıklı ortalama. Farklı para birimlerini birleştirme.'],['Rapor','Grafikte noktanın üzerine gel veya dokun. Sipariş bağlantısıyla asıl evraka git; Excel raporunu filtreye göre al.']]],
 [/analiz ve raporlar|analytics & reports/i,'Satış analizi',[['Kapsam','Kesin siparişleri ülke, yıl, müşteri ve para birimine göre filtrele. Taslak proformaları gerçekleşmiş satış sanma.'],['Hesap','Örnek satış 30.000 USD, toplam belgelenmiş maliyet 24.000 USD → 6.000 USD sipariş kârı; marj %20.'],['Eksik kayıt','Maliyet girilmemişse kâr bilinmez. Sıfır gösterilmez; kâr hesaplanan sipariş adedini kontrol et.'],['Yönetim raporu','Aylık performans, ülke ve müşteri dağılımı, en çok sipariş edilen kg ve gider kırılımını karşılaştır; filtreli Excel/PDF al.']]],
 [/booking|navlun|freight|lojistik|forwarder/i,'Navlun ve lojistik',[['Rota','Mersin → Apapa; 2 × 40 HC. Varış limanı ile teklif rotası eşleşmeli.'],['Maliyet','2.100 USD/konteyner × 2 = 4.200 USD. Yerel ve ek ücretleri ayrıca kontrol et.'],['Booking','ETD, ETA, cut-off ve booking numarasını teyit et. Tahmini tarihi gerçekleşmiş gibi işaretleme.'],['Kapanış','Yükleme, BL taslağı, evrak ve varış teyidini sipariş referansında birleştir.']]],
 [/görev|task|takvim|calendar/i,'Görev takibi',[['Referans','DEMO-01 siparişinde yükleme 19 Aralık.'],['Hazırlık','Booking teyidi, üretim, çuval/etiket, CI/PL/COA ve BL kontrollerini ayrı görevler oluştur.'],['Sorumlu','Her göreve sorumlu ve bitiş tarihi ata; tamamlanan görevi ancak belge/işlem teyidinden sonra işaretle.']]],
 [/revizyon|revision/i,'Belge revizyonu',[['İki sürüm','DEMO-01 rev.01 ve rev.02 kayıtlarını seç.'],['Farklar','Örnek 26.000 kg → 25.000 kg; toplam ve çuval adedini yeniden kontrol et.'],['Onay','Eski ve yeni değeri belgeyle karşılaştır; taslak ve kesin sipariş ayrımını koru.']]],
 [/rapor|report/i,'Rapor çıktısı',[['Rapor türü','Lojistik için ETD/ETA; CRM için müşteri ve sipariş; ürün için fiyat ve ambalaj; satış için maliyet ve kâr.'],['Kontrol','Tarih aralığını ve veri kapsamını incele. Boş alanları sıfır varsayma.'],['Çıktı','Excel düzenlenebilir; PDF dahili paylaşım içindir. Gerçek şirket verilerini yalnız yetkili kişilerle paylaş.']]],
 [/hesap|calculator|maliyet|cost/i,'Maliyet hesabı',[['Birim fiyat','1.200 USD/ton = 1,20 USD/kg. 26.000 kg ürün bedeli 31.200 USD.'],['Gider','Örnek navlun 2.100 USD, diğer gider 400 USD. Birim fiyat ve toplamı aynı para biriminde tut.'],['Kâr','Satış eksi toplam maliyet, marj ise kâr / satış × 100.']]],
 [/etiket|label|stok|inventory/i,'Stok ve etiket',[['Fiziksel sayım','2 tam × 1.050 + 600 açık = 2.700 adet.'],['Rezervasyon','Örnek 1.040 etiket ayrıldıysa kullanılabilir 1.660 adet. Yoldaki rulolar fiziksel stok değildir.'],['Rapor','Renk, lokasyon ve sipariş durumunu kontrol et.']]],
 [/sipariş|order|evrak|document|proforma/i,'Evrak ve sipariş',[['Referans','DEMO-01, müşteri ve ülke eşleşmeli.'],['Ürün satırı','26.000 kg, 25 kg ambalaj → 1.040 çuval. 1,15 USD/kg → 29.900 USD.'],['Çıktı','Tarih, miktar, parti ve fiyatları teyit et; CI/PL ve diğer evraklarda aynı kaydı kullan.']]],
 [/müşteri|crm|customer/i,'Müşteri yönetimi',[['Kart','Demo Yem Ltd. için önce mevcut firma ve ülke eşleşmesini ara.'],['Fırsat','10.000 USD teklif, %60 olasılık → 6.000 USD ağırlıklı beklenti; kesin satış değil.'],['Takip','Yanıt ve numune teslimi için takip tarihini kaydet.']]],
 [/eğitim|training|academy/i,'Eğitim merkezi',[['Konu','Bir modül seç ve işlem adımlarını oku.'],['Alıştırma','Örnek verileri canlı kayıtlara girmeden kontrol et.'],['Sonuç','Uygulama sorularını tamamla ve hangi belgenin çıktığını öğren.']]],
 [/erp/i,'ERP pilot',[['İşlem','Satın alma talebi → mal kabul → kalite → stok → üretim → sevkiyat.'],['Maliyet','1.000 kg girdiden 980 kg mamul çıkarsa fire 20 kg, verim %98.'],['Veri güvenliği','Pilot verileri gerçek dış ticaret kayıtlarından ayrı tut; gerekirse güvenli yedeği al.']]],
 [/yedek|backup|sistem|system/i,'Sistem yönetimi',[['Kapsam','Hesap yetkisi ve yedek tarihini doğrula.'],['Güvenlik','Parolaları veya şifre kasası içeriklerini örnek olarak bile paylaşma.'],['Geri dönüş','Yedek geri yüklemeden önce mevcut sürümü güvenli biçimde sakla.']]]
];
function addExample(d){if(d.querySelector('.bk-example-guide')||d.matches('.bk-feed-dialog,.bk-exit-dialog,.bk-document-print-dialog,.bk-doc-preview')||d.id==='bkExitDialog'||d.id==='bkReportDialog')return;const header=d.querySelector(headerSel),title=header?.querySelector('h1,h2,h3,strong')?.textContent||'',guide=guides.find(g=>g[0].test(title));if(!guide)return;const target=d.querySelector('.bk-feedback-body,.bk-suite-body,.bk-confirm-body,.bk-workbench-body');if(!target)return;
 const box=document.createElement('details');box.className='bk-example-guide';const summary=document.createElement('summary');summary.textContent='Örnek işlem · '+guide[1];const note=document.createElement('p');note.className='bk-example-note';note.textContent='Temsili örnektir; mevcut kayıtları değiştirmez.';const list=document.createElement('ol');for(const [title,desc] of guide[2]){const li=document.createElement('li'),strong=document.createElement('strong'),p=document.createElement('p');strong.textContent=title;p.textContent=desc;li.append(strong,p);list.append(li)}box.append(summary,note,list);target.prepend(box)
}
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;for(const d of document.querySelectorAll('dialog[open]')){polishDialog(d);addExample(d)}polishDrawer()})}
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});schedule();
})();
