/* BİRBot: read-only search of authorized panel records and articles. */
(function(){'use strict';
const norm=x=>String(x??'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
const arr=x=>Array.isArray(x)?x:[],str=x=>typeof x==='string'||typeof x==='number'?String(x):'',words=x=>norm(x).split(' ').filter(Boolean);
const num=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isFinite(Number(x))?Number(x):null;
const fmt=x=>x===null||!Number.isFinite(x)?'Bilinmiyor':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3}).format(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))?x:'';
const dateOf=d=>date(d.invoiceDate)||date(d.orderDate);
const groups='Nijerya|Nigeria;Gana|Ghana;Gine|Guinea;Sierra Leone;Senegal;Gambiya|Gambia;Kenya;Uganda;Tanzanya|Tanzania;Etiyopya|Ethiopia;Zambiya|Zambia;Zimbabve|Zimbabwe;Madagaskar|Madagascar;Mali;Irak|Iraq;Suriye|Syria;Lübnan|Lebanon;Ürdün|Jordan;Yemen;Mısır|Egypt;Bangladeş|Bangladesh;Pakistan;Afganistan|Afghanistan;Nepal;Sri Lanka;Hindistan|India;Endonezya|Indonesia;Malezya|Malaysia;Tayland|Thailand;Vietnam;Filipinler|Philippines;Laos;Kamboçya|Cambodia;Myanmar;Hollanda|Netherlands;Bulgaristan|Bulgaria;Türkiye|Turkey;Suudi Arabistan|Saudi Arabia;BAE|United Arab Emirates|UAE;Fas|Morocco;Tunus|Tunisia;Cezayir|Algeria;Somali|Somalia;Sudan;Benin;Togo;Kamerun|Cameroon;Kongo|Congo'.split(';').map(x=>x.split('|'));
const key=c=>norm(groups.find(g=>g.some(n=>norm(n)===norm(c)))?.[0]||c);
function countryHits(data,q){const map=new Map(groups.map(g=>[key(g[0]),g]));for(const r of [...arr(data.documents),...arr(data.orders),...arr(data.customers),...arr(data.ports),...arr(data.quotes)])if(str(r.country)&&!map.has(key(r.country)))map.set(key(r.country),[r.country]);return [...map].flatMap(([k,g])=>g.some(n=>new RegExp('(?:^| )'+norm(n)+'(?:ya|ye|da|de|dan|den|nin|nun|in|un|a|e)?(?: |$)').test(norm(q)))?[{key:k,label:g[0],aliases:g}]:[])}
const stop=new Set('bir bu su o ve ile icin hangi nedir ne nasil nerede nereden bul bulabilirim bulmak istiyorum bulur musun bana ver goster lutfen var mi urun urunu urununde urunde urunlerde kullanilmis kullanilir kullanilmistir kullaniliyor bulunan icerir iceriyor iceren iceriginde icerik aktif madde bilesen site sitesi web adresi link firma sirket firmalar adi en son sonuncu toplam kac ton kg sattik satmisiz satmis satildi satis siparis kayit kaydi kayitli musteriler musteri musterinin olan yapilir hazirlanir olusturulur evraklari evrak yapabilirim email eposta iletisim telefon adres listesi distributor ithalatci tedarikci arastirma bulabiliriz ya ye da de nin nun dan den'.split(' '));
const terms=(q,c)=>words(q).filter(w=>w.length>1&&!stop.has(w)&&!/^\d{4}$/.test(w)&&!c?.aliases.some(n=>words(n).includes(w)||['ya','ye','da','de','nin','nun','dan','den'].some(s=>norm(n)+s===w)));
const has=(q,re)=>re.test(norm(q)),all=(s,ts)=>ts.length>0&&ts.every(t=>norm(s).includes(t));
function safeUrl(v){let s=str(v).trim();if(!s)return '';if(!/^https?:\/\//i.test(s))s='https://'+s;return /^https?:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\:\d{1,5})?(?:[/?#][^\s\\<>]*)?$/i.test(s)?s:''}
const rec=(kind,r,title,detail,link='')=>({kind,id:str(r.id),title:str(title),detail:str(detail),link:safeUrl(link)});
const res=(title,paragraphs,records=[],links=[],articleIds=[])=>({title,paragraphs,records,links,articleIds});
const articles=()=>[...(window.BKBirArticles?.articles||[]),...(window.BKCompanyKnowledge?.articles()||[])];
function lookup(q){const n=' '+norm(q)+' ',ts=terms(q);return articles().map(a=>({id:a.id,score:Math.max(0,...a.keys.map(k=>n.includes(' '+norm(k)+' ')?(words(k).length>1?14:6)+Math.min(k.length,24)/8:0))+ts.filter(x=>norm(a.title+' '+a.keys.join(' ')).includes(x)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,5).map(x=>x.id)}
function sales(data,q,c,global){
 if(!data.sales)return res('Satış kayıtlarına erişim yok',['Yönetici veya editör yetkisi gerekir.']);
 if(!c&&!global)return res('Hangi ülkenin satışını arıyorsunuz?',['Ülke ve varsa yılı yazın. Örnek: “Nijerya son sipariş kaç ton” veya “Tüm ülkeler toplam satış 2026”.'],[],[],['sales']);
 if(has(q,/\b(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik|gecen ay|bu ay|gecen hafta|bu hafta|gecen yil|bu yil)\b/))return res('Dönemi belirtin',['Şu anda tek takvim yılı veya tüm kayıtlı dönem sorgulanabilir. Ay/hafta filtreleri desteklenmiyor.'],[],[],['sales']);
 const years=[...new Set(words(q).filter(x=>/^20\d{2}$/.test(x)))];if(years.length>1)return res('Yılı netleştirin',['Tek yıl veya tüm kayıtlı dönem sorgulanabilir.']);
 const year=years[0]||'',latest=has(q,/\b(en son|son siparis|son sipariste|son satis|sonuncu|latest|last order)\b/)&&!has(q,/\btoplam\b/);
 const ds=arr(data.documents).filter(d=>!d.deletedAt&&!d.__example&&(d.purpose==='order'||d.archivedAt&&d.purpose!=='proforma')&&(!c||key(d.country)===c.key)&&(!year||dateOf(d).startsWith(year))).sort((a,b)=>dateOf(b).localeCompare(dateOf(a))||str(b.reference).localeCompare(str(a.reference),'tr'));
 if(!ds.length)return res('Eşleşen kesin sipariş bulunamadı',[(c?.label||'Tüm ülkeler')+' için '+(year||'kayıtlı dönemde')+' kesin sipariş bulunamadı.','Proforma ve lojistik kaydı satış/tonaj olarak sayılmaz.'],[],[],['sales']);
 const qnorm=' '+norm(q)+' ',names=arr(data.products).flatMap(p=>[p.name,...arr(p.aliases)]).filter(n=>norm(n).length>=3&&qnorm.includes(' '+norm(n)+' ')),productKeys=[...new Set(names.map(norm))],filter=productKeys.length>0;
 const companies=[...new Set([...arr(data.customers).flatMap(p=>[p.company,p.shortName]),...ds.map(d=>d.company)].filter(n=>norm(n).length>=3&&qnorm.includes(' '+norm(n)+' ')))];
 const allowed=new Set([...names,...companies].flatMap(words));
 const residual=terms(q,c).filter(x=>!allowed.has(x)&&!['tum','ulkeler','genel','butun','all','countries','satmistik','satmistiklarimiz','sattigimiz','verdik','gonderdik','gondermistik','sevkiyat','satislar','sipariste','siparisler','siparisimiz','siparisimizin','sattigimiz','satisimiz','satisi','sonuncu','miktar','miktari','tutar','tutari','bedel','bedeli','ciro','usd','eur','dolar','para','birimi','tutarini','yilinda','yili','yil','tarih','tarihi','gecmisi','latest','order','last','sales','kadar','ne','satislarimiz','yapmistik','yaptik','satisin','satisinda','gecen','toplamda','urunler','verdigimiz','urunleri','urunlerden','kacincisi','adet','net','olmus','oldu','hangi','satmisiz'].includes(x));
 if(residual.length)return res('Sorgu kapsamını netleştirin',['Şu ifadeleri bir ürün veya müşteri ile güvenle eşleştiremedim: '+residual.join(', ')+'. Ülke, yıl ve varsa katalogdaki tam ürün/firma adını yazın. Toplamı yanlış yorumlamamak için hesap yapmadım.'],[],[],['sales']);
 const get=d=>{try{return data.calc(d)}catch{return null}};
 const companyFiltered=companies.length?ds.filter(d=>companies.some(n=>norm(d.company).includes(norm(n)))):ds;
 const available=filter?companyFiltered.filter(d=>arr(get(d)?.rows).some(x=>productKeys.includes(norm(x.name)))):companyFiltered;
 if(!available.length)return res('Ürün eşleşmesi bulunamadı',['Kayıtlı kesin siparişlerde seçilen ürün bulunamadı.'],[],[],['sales']);
 const chosen=latest?available.filter(d=>dateOf(d)===dateOf(available[0])):available;
 const rows=[],currencies=new Map();let net=0,unknown=0,known=0;
 for(const d of chosen){const calc=get(d),full=arr(calc?.rows),lines=filter?full.filter(x=>productKeys.includes(norm(x.name))):full;
  const w=lines.length&&lines.every(x=>num(x.qty)>0)?lines.reduce((s,x)=>s+num(x.qty),0):null;if(w===null)unknown++;else{known++;net+=w}
  const amount=lines.length&&lines.every(x=>num(x.qty)>0&&num(x.price)!==null&&num(x.price)>=0)?(filter?lines.reduce((s,x)=>s+num(x.qty)*num(x.price),0):Number.isFinite(calc?.total)?calc.total:null):null;
  const cur=str(d.currency)||'Belirtilmemiş';if(amount!==null){const g=currencies.get(cur)||{total:0,count:0};g.total+=amount;g.count++;currencies.set(cur,g)}
  const details=[dateOf(d)||'Tarih eksik',w===null?'Net kg eksik':fmt(w/1000)+' ton',amount===null?'Tutar eksik':fmt(amount)+' '+cur,d.archivedAt?'Arşiv':'Kesin sipariş'];if(latest||filter)details.push(...lines.slice(0,15).map(x=>str(x.name)+': '+(num(x.qty)>0?fmt(num(x.qty)/1000)+' ton':'miktar eksik')));
  rows.push(rec('documents',d,[d.reference,d.company].filter(Boolean).join(' · '),details.join(' | ')))
 }
 const ps=[(c?.label||'Tüm ülkeler')+' · '+(year||'Tüm kayıtlı dönem')+' · '+(latest?'En güncel belge tarihindeki kayıtlar':chosen.length+' kesin sipariş'),known?'Hesaplanabilen net miktar: '+fmt(net/1000)+' ton ('+fmt(net)+' kg).':'Net miktar hesaplanamıyor.',unknown?unknown+' kayıtta miktar eksik; kapsam tam değil.':'Seçili kayıtların ürün miktarları hesaplandı.'];
 if(companies.length)ps.push('Müşteri filtresi: '+companies.join(', ')+'.');
 if(filter)ps.push('Ürün filtresi: '+names.join(', ')+'. Ürün bedeli navlun ve diğer ek bedeller hariçtir.');
 for(const [cur,g] of currencies)ps.push('Kayıtlı satış bedeli: '+fmt(g.total)+' '+cur+' ('+g.count+'/'+chosen.length+' hesaplanabilir kayıt).');
 if(!currencies.size)ps.push('Hesaplanabilir satış tutarı yok.');
 ps.push('Kaynak: Evrak Hazırlama / kesin siparişler ve arşiv. Proformalar, silinmiş kayıtlar, örnekler ve lojistik kayıtları hariçtir. Belge tarihi gerçek teslim veya ödeme teyidi değildir.');
 if(latest&&chosen.length>1)ps.push('Aynı en güncel tarihte birden fazla kayıt var; hepsi gösterildi.');
 if(latest&&available.some(d=>!dateOf(d)))ps.push('Tarihi eksik kayıtlar var; son siparişin kesinliği sınırlıdır.');
 if(rows.length>30)ps.push('İlk 30 kayıt gösteriliyor; toplam tüm eşleşmeleri kapsar.');
 return res(latest?'Son kesin sipariş':'Kayıtlı satış özeti',ps,rows.slice(0,30),[],['sales'])
}
function product(data,q,c){
 if(!data.sales)return res('Ürün kayıtlarına erişim yok',['Yönetici veya editör yetkisi gerekir.']);
 const ts=terms(norm(q).replace(/\b(?:basilus|basillus|bacilus)\b/g,'bacillus').replace(/\bsubtilus\b/g,'subtilis'),c);
 if(!ts.length)return res('Ürün veya bileşen adını yazın',['Örnek: “Bacillus subtilis hangi üründe var?” veya “Birtox”.'],[],[],['ingredients']);
 const rows=[];for(const p of arr(data.products))if(all([p.name,p.code,p.category,p.description,...arr(p.aliases)].map(str).join(' '),ts))rows.push(rec('products',p,p.name||p.code,[p.category,p.hs?'HS '+p.hs:'',p.pack?str(p.pack)+' kg':'',p.description].filter(Boolean).join(' · ').slice(0,500)));
 for(const w of arr(data.warranties)){const hit=arr(w.rows).filter(r=>Array.isArray(r)&&all(r.map(str).join(' '),ts));if(!hit.length&&!all([w.product,...arr(w.aliases)].map(str).join(' '),ts))continue;const p=arr(data.products).find(p=>[p.name,...arr(p.aliases)].some(n=>norm(n)===norm(w.product)));rows.push(rec(p?'products':'documents',p||{},w.product||'Garanti şablonu','Garanti şablonu: '+(hit.length?hit:arr(w.rows).slice(0,6)).map(r=>arr(r).map(str).filter(Boolean).join(' — ')).join(' | ').slice(0,700)+' · Güncel reçete teyidi gerekli.'))}
 return res(rows.length?'Ürün / bileşen eşleşmeleri':'Ürün veya içerik eşleşmesi bulunamadı',rows.length?['Kaynak: ürün kataloğu ve kayıtlı garanti şablonları. Şablon güncel reçete kanıtı değildir.']:['Kayıtlı açıklama veya garanti şablonunda eşleşme yok. Yazımı kontrol edin; bulunamaması bileşenin olmadığı anlamına gelmez.'],rows.slice(0,30),[],['ingredients','coa'])
}
function directory(data,q,c,website){
 const ts=terms(q,c).filter(x=>!['forwarder','firmalar','sirala'].includes(x)),rows=[],match=r=>!ts.length||all([r.company,r.name,r.shortName,r.category,r.notes,r.description].map(str).join(' '),ts);
 if(data.sales)for(const r of arr(data.customers))if((!c||key(r.country)===c.key)&&match(r)){const u=safeUrl(r.website);if(!website||u)rows.push(rec('customers',r,r.company||r.name,[r.country,r.city,r.status,r.person,r.email,r.phone].filter(Boolean).join(' · '),u))}
 for(const r of arr(data.shortcuts))if(!c&&ts.length&&match(r)&&safeUrl(r.url))rows.push(rec('shortcuts',r,r.name,[r.category,r.notes].filter(Boolean).join(' · '),r.url));
 if(!website&&!c)for(const r of arr(data.contacts))if(ts.length&&match(r))rows.push(rec('contacts',r,r.company,[r.name,r.email].filter(Boolean).join(' · ')));
 return res(rows.length?'Kayıtlı firma ve bağlantılar':'Kayıtlı firma / site eşleşmesi bulunamadı',[rows.length?'Kaynak: yetkili olduğunuz CRM ve kayıtlı firma bağlantıları. Site kayıtlı bilgidir; güncelliğini doğrulayın.':'Kayıtlı firma veya site bulunamadı; bilinmeyen adres üretmiyorum.',data.sales?'İnternet araması yapılmadı. Yeni firma araştırması için rehber ve resmi kaynakları kullanın.':'CRM kayıtları yönetici/editör yetkisi gerektirir.'],rows.slice(0,30),[],[...new Set(['research',...lookup(q),'sources'])].slice(0,5))
}
function recordSearch(data,q,c){
 const ts=terms(q,c).filter(x=>!['referans','numarasi','numara','no','dosya','dosyasi','gecmis','gecmisi','eski','kayitlari','kayitlarini','kaydini','ac','ara','bul','siparisi','belge','belgesi','nasil','nerede','proforma','fatura','lojistik'].includes(x));
 if(!ts.length&&!c)return null;const rows=[],match=(r,text)=> (!c||key(r.country)===c.key)&&(!ts.length||all(text,ts));
 if(data.sales)for(const d of arr(data.documents).filter(x=>!x.deletedAt&&!x.__example).sort((a,b)=>dateOf(b).localeCompare(dateOf(a))))if(match(d,[d.reference,d.company,d.country,d.archiveOrderNo,...arr(d.items).map(i=>i.name)].filter(Boolean).join(' ')))rows.push(rec('documents',d,[d.reference,d.company].filter(Boolean).join(' · '),[d.country,dateOf(d),d.purpose==='proforma'?'Proforma / taslak':d.archivedAt?'Arşiv':'Kesin sipariş'].filter(Boolean).join(' | ')));
 for(const o of [...arr(data.orders)].sort((a,b)=>str(b.loading||b.eta).localeCompare(str(a.loading||a.eta))))if(match(o,[o.company,o.no,o.booking,o.country,o.port,o.line,o.forwarder].filter(Boolean).join(' ')))rows.push(rec('orders',o,[o.company,o.no].filter(Boolean).join(' · '),[o.country,o.port,o.loading?'Yükleme '+o.loading:'',o.eta?'ETA '+o.eta:'',o.booking?'Booking '+o.booking:'',o.forwarder].filter(Boolean).join(' | ')));
 return rows.length?res('Eşleşen sipariş ve evrak kayıtları',['Kaynak: kayıtlı evrak dosyaları ve lojistik listesi. Proformalar ayrı etiketlenir; aynı siparişin lojistik ve evrak kaydı ayrı sonuç olabilir.'],rows.slice(0,30),[],['sales','order-form']):null
}
function operationsAnswer(q,data,c,cs){
 const text=norm(q),today=date(data.today),explicitPort=arr(data.ports).filter(p=>norm(p.port).length>1&&(' '+text+' ').includes(' '+norm(p.port)+' '));
 if(/\b(?:en ucuz|en dusuk|en uygun|navlun fiyatlari|navlun fiyat|navlun teklifi|navlun teklifleri)\b/.test(text)&&/\b(navlun|forwarder|teklif)\b/.test(text)&&!/\b(nedir|nasil)\b/.test(text)){
  if(cs.length>1)return res('Tek rota seçin',['Bir ülke ve liman belirtin.']);
  const matchingPorts=explicitPort.filter(p=>!c||key(p.country)===c.key),routes=new Map(matchingPorts.map(p=>[key(p.country)+'|'+norm(p.port),p]));
  if(routes.size!==1){const ports=arr(data.ports).filter(p=>!c||key(p.country)===c.key).map(p=>str(p.port));return res('Varış limanını belirtin',[ports.length?'Kayıtlı limanlar: '+[...new Set(ports)].slice(0,12).join(', '):'Bir ülke ve varış limanı belirtin. Örnek: Nijerya Apapa en düşük navlun.'])}
  const port=[...routes.values()][0],rows=arr(data.quotes).filter(x=>key(x.country)===key(port.country)&&norm(x.port)===norm(port.port)&&num(x.price)>0),equipment=text.match(/\b(20|40|45)\s*(hc|hq|dc|rf)\b/),count=text.match(/\b(\d+)\s*(?:adet|konteyner|container)\b/);
  const candidates=rows.filter(x=>{const a=data.quoteParts?.(x);return a?.type&&a?.count&&(!equipment||norm(a.type).replace(/\s/g,'')===equipment[1]+equipment[2])&&(!count||a.count===Number(count[1]))});
  const groups=new Map();for(const x of candidates){const a=data.quoteParts(x),k=data.quoteGroup?.(x)||a.type+'|'+a.count;const g=groups.get(k)||[];g.push(x);groups.set(k,g)}
  const known=[...groups.values()].filter(g=>g[0].priceBasis==='total'&&str(g[0].origin));
  const selected=known.flatMap(g=>{const valid=g.filter(x=>!today||!date(x.validUntil)||x.validUntil>=today).sort((a,b)=>num(a.price)-num(b.price));return valid.length?[valid[0]]:[]});
  if(!selected.length)return res(port.port+' · navlun kayıtları',['Aynı yükleme limanı, ekipman, adet ve toplam fiyat kapsamı doğrulanmış güncel karşılaştırma grubu yok. Eski fiyatları teyit edin.'],candidates.slice(0,12).map(x=>rec('quotes',x,x.company,[data.quoteParts(x).type,data.quoteParts(x).count+' adet',fmt(num(x.price))+' USD',x.date].filter(Boolean).join(' · '))),[],['freight']);
  return res(port.port+' · kayıtlı en düşük karşılaştırılabilir teklifler',['Her grup aynı teslim şekli, çıkış noktası, konteyner tipi/adedi ve yük koşulları üzerinden karşılaştırıldı. Süresi geçtiği kayıtlı teklifler hariç; geçerliliği belirtilmeyenler ayrıca teyit edilmeli.'],selected.slice(0,15).map(x=>rec('quotes',x,x.company,[x.incoterm||'Teslim şekli teyidi gerekli',x.origin,data.quoteParts(x).type,data.quoteParts(x).count+' adet',fmt(num(x.price))+' USD toplam',x.date,x.demurrage?'Demurrage '+x.demurrage:'',x.detention?'Detention '+x.detention:'',x.etd?'ETD '+x.etd:'',x.eta?'ETA '+x.eta:'',x.validUntil?'Geçerlilik '+x.validUntil:'Geçerlilik teyidi gerekli'].filter(Boolean).join(' · '))),[],['freight'])
 }
 if(/\b(?:booking|rezervasyon)\b/.test(text)&&/\b(?:bekleyen|eksik|yok|alinmadi|hangi siparis)\b/.test(text)){
  const rows=arr(data.orders).filter(x=>!str(x.booking)&&(!c||key(x.country)===c.key)&&!['Yükleme yapıldı','Yükleniyor'].includes(x.loadingStatus)&&(!today||!date(x.eta)||x.eta>=today));
  return res('Booking bilgisi eksik lojistik kayıtları',[rows.length+' kayıt. Booking alanı boş; rezervasyonun gerçekten yapılmadığı anlamına gelmez.'],rows.slice(0,30).map(x=>rec('orders',x,[x.company,x.no].filter(Boolean).join(' · '),[x.country,x.port,x.loading?'Yükleme '+x.loading:''].filter(Boolean).join(' · '))))
 }
 if(/\b(?:etiket stok|etiket stogu|etiket kaldi|stokta etiket|etiket sayisi)\b/.test(text)&&!/\bnedir\b/.test(text)){
  const rows=arr(data.labels);if(!data.stock)return null;
  return res('Kayıtlı etiket stokları',['Fiziki stok ve ayrılan sipariş miktarları mevcut panel kaydına dayanır.'],rows.slice(0,30).map(x=>{const v=data.stock(x);return rec('labels',x,str(x.color),['Toplam '+fmt(v.total),'Boşta '+fmt(v.free),'Sipariş sonrası '+fmt(v.after),v.status].join(' · '))}),[],['stock'])
 }
 if(data.sales&&/\b(?:bugun|bekleyen|acik|tamamlanmamis)\b/.test(text)&&/\b(?:gorev|gorevler|gorevlerim|islerim)\b/.test(text)){
  const rows=arr(data.tasks).filter(x=>!x.archivedAt&&!x.done&&(!/\bbugun\b/.test(text)||!date(x.due)||x.due<=today));
  return res('Açık çalışma görevleri',[rows.length+' görev · Ekip kayıtları. Tarihsiz açık görevler de dahildir.',...rows.slice(0,15).map(x=>[x.title,x.assignee,x.due?'Son tarih '+x.due:'Tarih yok'].filter(Boolean).join(' · '))])
 }
 return null;
}
function search(q,data){
 q=str(q).trim().slice(0,300);if(!q)return res('Ne öğrenmek istiyorsunuz?',['Dış ticaret terimi, ürün içeriği, ülke veya geçmiş sipariş sorabilirsiniz.'],[],[],['nigeria','order-form','bl','health','sales']);
 const cs=countryHits(data,q),c=cs[0],global=has(q,/\b(tum ulkeler|genel toplam|butun ulkeler|all countries)\b/),ids=lookup(q);
 const ops=operationsAnswer(q,data,c,cs);if(ops)return ops;
 if(cs.length>1&&has(q,/\b(kac|ton|satis|siparis|sattik|musteri)\b/))return res('Tek bir ülke seçin',['Tek ülke veya tüm ülkeler sorgulanabilir: '+cs.map(x=>x.label).join(', ')]);
 if(has(q,/\b(satis|satislar|sattik|satmisiz|satildi|ciro|ton|kg|son siparis|siparis gecmisi|verdik|gonderdik|latest order|sales)\b/)&&!has(q,/\b(nedir|nasil hazirlanir|nasil hazirla|nasil olusturulur|nasil olustur|hesaplanir|ambalaj|packing|etiket|siparis formu)\b/)&&!has(q,/\b(urununde|urunlerde|bilesen|icerik|kullanilmistir)\b/))return sales(data,q,c,global);
 if(has(q,/\b(hangi urun|hangi urunde|hangi urunlerde|kullanilmis|kullanilmistir|kullaniliyor|iceriyor|iceren|bilesen|bacillus|basilus|basillus|bacilus|subtilis)\b/)&&!has(q,/\bnedir\b/))return product(data,q,c);
 if(has(q,/\b(site|sitesi|web|link|internet adresi)\b/)){const ts=terms(q,c),ls=(articles().find(a=>a.id==='sources')?.links||[]).filter(([name,url])=>all(name+' '+url,ts));if(ls.length)return res('Resmi kaynaklar',['Kurumun güncel resmi sayfasını açabilirsiniz.'],[],ls,['sources']);return directory(data,q,c,true)}
 if(has(q,/\b(musteri|musteriler|firma bul|firmalar|tedarikci|distributor|ithalatci|nasil bul|nasil bulabilirim|email|eposta|telefon|iletisim)\b/)&&!has(q,/\b(nedir|evrak|evraklari|belge|sertifika|siparis formu)\b/))return directory(data,q,c,false);
 if(c&&has(q,/\b(evrak|evraklari|belge|belgeleri|ihracat|sertifika|sertifikasi)\b/)){if(c.key==='nijerya')return res('Nijerya ihracat rehberi',['Aşağıdaki ülke rehberi ve ilgili belgeleri açın.'],[],[],['nigeria',...ids.filter(x=>x!=='nigeria')].slice(0,5));return res(c.label+' · ihracat hazırlığı',['Ülkeye özel doğrulanmış rehber henüz eklenmedi. Genel akışı kullanın; ithalat şartlarını resmi kurum ve alıcı ile teyit edin.'],[],[],['order-form','health','packing','research'])}
 const direct=recordSearch(data,q,c);if(direct&&has(q,/\b(referans|dosya|siparisi|kaydi|kaydini|kayit|nerede|bul|ara|ac)\b/))return direct;
 if(ids.length)return res('Bilgi kütüphanesi',['Sorunuzla eşleşen rehberler.'],[],[],ids);
 if(direct)return direct;const p=product(data,q,c);if(p.records.length)return p;const d=directory(data,q,c,false);if(d.records.length&&terms(q,c).length)return d;
 return res('Doğrulanmış cevap bulunamadı',['Mevcut rehber ve kayıtlarla eşleşmedi. Daha açık ürün, firma, ülke veya belge adı yazın. BİRBot serbest metin üreten bir yapay zekâ değildir; bilgi uydurmaz.'],[],[],['research','sources'])
}
window.BKBirKnowledge={search,lookup,norm,safeUrl};
})();