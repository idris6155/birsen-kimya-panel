/* Operations workbench — local document reading and comparison.
   Uploaded documents remain in browser memory. No remote API or automatic edits. */
(function(){'use strict';
const E=(tag,txt='',cls='')=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const B=(txt,fn,primary=false)=>{const e=E('button',txt,'btn'+(primary?' primary':''));e.type='button';e.addEventListener('click',()=>{Promise.resolve().then(fn).catch(x=>toast(x?.message||'İşlem tamamlanamadı.'))});return e};
const field=(label,x)=>{const e=E('label','','bk-suite-field');e.append(E('span',label),x);return e};
const input=(value='',type='text')=>{const x=E('input');x.type=type;x.value=value??'';return x};
const select=(options,value='')=>{const x=E('select');for(const [v,t] of options){const o=E('option',t);o.value=v;x.append(o)}x.value=value;return x};
const str=x=>String(x??'').trim(),norm=x=>str(x).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
const textNote=x=>E('p',x,'bk-suite-note');
const number=x=>{const v=str(x);if(!v)return null;if(!/^[+-]?\d[\d.,\s]*$/.test(v))return null;let z=v.replace(/\s/g,'');if(z.includes(',')&&z.includes('.')){const dec=z.lastIndexOf(',')>z.lastIndexOf('.')?',':'.',grp=dec===','?'.':',';z=z.split(grp).join('').replace(dec,'.')}else if(z.includes(',')||z.includes('.')){const sep=z.includes(',')?',':'.',parts=z.split(sep);if(parts.length>2){if(parts.slice(1).some(x=>x.length!==3))return null;z=parts.join('')}else if(parts[1].length===3&&parts[0]!=='0'){return null}else z=z.replace(sep,'.')}const n=Number(z);return Number.isFinite(n)?n:null};
const compactRef=x=>str(x).toUpperCase().replace(/-(?:CI|PI|PL|C|P)$/i,'').replace(/[^A-Z0-9]/g,'');
const canWork=()=>!!session?.user?.id&&['admin','editor'].includes(memberRole)&&page!=='vault'&&drawer?.type!=='vault';
const types=[['pi','Proforma Invoice'],['ci','Commercial Invoice'],['pl','Packing List'],['order','Sipariş formu'],['bl','Bill of Lading / Konşimento'],['declaration','Gümrük beyannamesi'],['health','Sağlık sertifikası'],['coa','Analiz sertifikası (COA)'],['origin','Menşe / Certificate of Origin'],['other','Diğer belge']];
const specs={
 reference:{label:'Sipariş / fatura referansı',kind:'ref',types:['pi','ci','pl','order']},
 company:{label:'Alıcı / müşteri',kind:'text',types:['pi','ci','pl','order','bl','declaration','health','origin']},
 country:{label:'Varış ülkesi',kind:'text',types:['pi','ci','pl','order','declaration','health','origin']},
 loadingPort:{label:'Yükleme limanı',kind:'text',types:['pi','ci','pl','bl']},
 port:{label:'Varış limanı',kind:'text',types:['pi','ci','pl','bl']},
 currency:{label:'Para birimi',kind:'text',types:['pi','ci','order','declaration']},
 total:{label:'Ticari toplam',kind:'number',types:['pi','ci','order','declaration']},
 net:{label:'Toplam net ağırlık (kg)',kind:'number',types:['pi','ci','pl','order','bl','declaration','health','origin']},
 gross:{label:'Toplam brüt ağırlık (kg)',kind:'number',types:['pl','order','bl','declaration','health']},
 bags:{label:'Paket / çuval adedi',kind:'number',types:['pl','order','bl','declaration','health']},
 batch:{label:'Parti / lot',kind:'text',types:['order','health','coa']},
 production:{label:'Üretim tarihi',kind:'date',types:['order','health','coa']},
 expiry:{label:'Son tüketim tarihi',kind:'date',types:['order','health','coa']}
};
const aliases={
 reference:['invoice no','invoice number','proforma no','proforma invoice no','proforma invoice number','order no','order number','order reference','reference','siparis no','siparis numarasi','fatura no','fatura numarasi','belge referansi'],
 company:['consignee','buyer','customer','importer','alici','musteri','ithalatci','alici firma','firma adi'],
 country:['country of destination','destination country','destination','varis ulkesi','ithalat ulkesi','ulke'],
 loadingPort:['port of loading','loading port','yukleme limani'],
 port:['port of discharge','discharge port','port of destination','destination port','varis limani','bosaltma limani'],
 currency:['currency','para birimi','doviz cinsi'],
 total:['grand total','invoice total','total amount','total invoice value','toplam tutar','genel toplam','fatura tutari','total value'],
 net:['total net weight','total net kg','net weight','net kg','toplam net agirlik','net agirlik','net miktar','net weight kg'],
 gross:['total gross weight','gross weight','gross kg','toplam brut agirlik','brut agirlik','gross weight kg'],
 bags:['total packages','number of packages','no of packages','total bags','total sacks','packages','toplam cuval','cuval adedi','paket adedi','ambalaj adedi'],
 batch:['batch no','batch number','batch','lot no','lot number','lot','parti no','parti numarasi'],
 production:['production date','manufacturing date','manufacture date','uretim tarihi','mfg date'],
 expiry:['expiry date','expiration date','best before','son tuketim tarihi','skt','exp date']
};
function labelValue(line,alias){
 const m=String(line).match(/^([^:\t=]{1,110})\s*[:\t=]\s*(.*)$/);if(m&&norm(m[1]).replace(/ kg$/,'')===alias.replace(/ kg$/,''))return str(m[2]);
 // A label and value separated by a run of spaces, as seen in PDF text.
 const p=String(line).split(/\s{2,}/);if(p.length>1&&norm(p[0])===alias)return str(p.slice(1).join(' '));
 return '';
}
function canonicalDate(x){const t=str(x);if(/^\d{4}-\d{2}-\d{2}$/.test(t))return t;const m=t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return ''}
function detectedValue(k,v){v=str(v);if(!v)return '';if(k==='currency'){const m=v.toUpperCase().match(/\b(USD|EUR|TRY|GBP|AED|CAD|CNY|SAR)\b/);return m?.[1]||v}
 if(specs[k].kind==='number'){const m=v.match(/^([+-]?\d[\d.,\s]*)(?:\s*(KG|KGS|MT|TONNES|TONS|TON|USD|EUR|TRY|BAGS|PACKAGES|SACKS|ADET|PCS))?\s*$/i);if(!m)return '';const n=number(m[1]);if(n===null)return str(m[1]);return String(n*(['MT','TONNES','TONS','TON'].includes((m[2]||'').toUpperCase())&&['net','gross'].includes(k)?1000:1))}
 if(specs[k].kind==='date')return canonicalDate(v)||v;
 return v.slice(0,240);
}
function extract(text){
 const lines=String(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,12000),out={},ambiguous=[];
 for(const [k,list] of Object.entries(aliases)){
  const hits=[];for(let i=0;i<lines.length;i++){for(const a of list){let v=labelValue(lines[i],a);if(!v&&norm(lines[i])===a&&i+1<lines.length)v=lines[i+1];if(v){const x=detectedValue(k,v);if(x)hits.push(x);break}}}
  const unique=[...new Set(hits)];if(unique.length===1)out[k]=unique[0];else if(unique.length>1)ambiguous.push(k);
 }
 return {fields:out,ambiguous};
}
function guessType(txt,name){const s=norm(name+' '+String(txt).slice(0,3000));for(const [k,patterns] of [['pi',['proforma invoice','proforma']],['ci',['commercial invoice','commercialinvoice']],['pl',['packing list','packinglist']],['bl',['bill of lading','konşimento','konsimento']],['declaration',['beyanname','customs declaration']],['health',['health certificate','saglik sertifikasi']],['coa',['certificate of analysis','analiz sertifikasi']],['origin',['certificate of origin','mense']],['order',['siparis formu','order form']]])if(patterns.some(p=>s.includes(norm(p))))return k;return 'other'}
const decoder=new TextDecoder(),latin=new TextDecoder('iso-8859-1');
const MAX_FILE=12*1024*1024, MAX_TEXT=250000, MAX_UNPACK=36*1024*1024;
async function inflate(bytes,format,limit){if(!window.DecompressionStream)throw Error('Bu tarayıcı sıkıştırılmış belgeyi okuyamıyor.');const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader(),chunks=[];let size=0;try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Belgenin açılmış boyutu sınırı aşıyor.');chunks.push(value)}}finally{try{await reader.cancel()}catch{}}const out=new Uint8Array(size);let p=0;for(const c of chunks){out.set(c,p);p+=c.length}return out}
async function safeZip(buf,kind){
 const b=new Uint8Array(buf),d=new DataView(buf);let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(d.getUint32(i,true)===0x06054b50){end=i;break}if(end<0)throw Error('Geçerli Office dosyası değil.');const count=d.getUint16(end+10,true);if(count>1500)throw Error('Dosya çok fazla parça içeriyor.');let pos=d.getUint32(end+16,true),total=0;const out={};for(let i=0;i<count;i++){if(pos<0||pos+46>b.length||d.getUint32(pos,true)!==0x02014b50)throw Error('ZIP dizini geçersiz.');const method=d.getUint16(pos+10,true),flag=d.getUint16(pos+8,true),size=d.getUint32(pos+20,true),raw=d.getUint32(pos+24,true),nl=d.getUint16(pos+28,true),xl=d.getUint16(pos+30,true),cl=d.getUint16(pos+32,true),off=d.getUint32(pos+42,true),name=decoder.decode(b.slice(pos+46,pos+46+nl));pos+=46+nl+xl+cl;const needed=kind==='docx'?name==='word/document.xml':/^xl\/(?:worksheets\/sheet\d+\.xml|sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels)$/.test(name);if(!needed)continue;if(flag&1||raw>MAX_UNPACK||total+raw>MAX_UNPACK||off+30>b.length||d.getUint32(off,true)!==0x04034b50)throw Error('Şifreli veya aşırı büyük Office dosyası desteklenmiyor.');const start=off+30+d.getUint16(off+26,true)+d.getUint16(off+28,true);if(start+size>b.length)throw Error('Dosya bozuk.');let bytes=b.slice(start,start+size);if(method===8)bytes=await inflate(bytes,'deflate-raw',Math.min(MAX_UNPACK-total,raw||MAX_UNPACK));else if(method!==0)throw Error('Sıkıştırma türü desteklenmiyor.');total+=bytes.length;if(total>MAX_UNPACK)throw Error('Açılmış belge boyutu çok büyük.');out[name]=decoder.decode(bytes)}return out;
}
function xml(s){if(!s||/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('XML güvenli biçimde okunamadı.');const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('XML okunamadı.');return d}
function xlRows(zip){const strings=zip['xl/sharedStrings.xml']?[...xml(zip['xl/sharedStrings.xml']).getElementsByTagName('si')].map(x=>[...x.getElementsByTagName('t')].map(t=>t.textContent).join('')):[],rows=[];for(const [name,content] of Object.entries(zip).filter(([n])=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n))){rows.push(['[Sayfa '+name.split('/').pop()+']']);for(const row of xml(content).getElementsByTagName('row')){const cols=[];for(const c of row.getElementsByTagName('c')){const type=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent||'';const value=type==='s'?strings[Number(v)]||'':type==='inlineStr'?[...c.getElementsByTagName('t')].map(x=>x.textContent).join(''):v;cols.push(value)}if(cols.some(Boolean))rows.push(cols);if(rows.length>15000)throw Error('Çalışma sayfası çok büyük.')}}return rows}
function docxText(zip){const d=xml(zip['word/document.xml']);return [...d.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n')}
function pdfLiteral(s){return s.replace(/\\([0-7]{1,3}|[nrtbf()\\]|[\r\n])/g,(_,x)=>/^[0-7]+$/.test(x)?String.fromCharCode(parseInt(x,8)):({n:'\n',r:'\r',t:'\t',b:'',f:'', '\n':'','\r':''}[x]??x))}
function pdfTextCommands(content){const out=[];for(const m of content.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)){const tokens=m[1].match(/\((?:\\[\s\S]|[^\\()])*\)\s*Tj|\[(?:[^\]]|\][^T])*?\]\s*TJ|<[\da-fA-F\s]+>\s*Tj/g)||[];for(const t of tokens){const parts=[];for(const a of t.matchAll(/\((?:\\[\s\S]|[^\\()])*\)|<[\da-fA-F\s]+>/g)){if(a[0][0]==='('){const z=pdfLiteral(a[0].slice(1,-1));if(/^[\x20-\x7e\u00a0-\u024f\r\n\t]*$/.test(z))parts.push(z)}else{let h=a[0].slice(1,-1).replace(/\s/g,'');if(h.length%2)continue;const b=Uint8Array.from(h.match(/../g)||[],v=>parseInt(v,16));if(b[0]===254&&b[1]===255)parts.push(new TextDecoder('utf-16be').decode(b.slice(2)));else if(b.every(v=>v>=32&&v<127))parts.push(latin.decode(b))}}if(parts.length)out.push(parts.join(''))}}return out}
async function pdfText(buf){const bytes=new Uint8Array(buf),raw=latin.decode(bytes);if(!raw.startsWith('%PDF-'))throw Error('PDF başlığı okunamadı.');if(/\/Encrypt\b/.test(raw))throw Error('Şifreli PDF desteklenmiyor.');let out=[],total=0,n=0;
 for(const m of raw.matchAll(/stream\r?\n/g)){if(++n>1200)break;const start=m.index+m[0].length,end=raw.indexOf('endstream',start);if(end<0||end-start>MAX_UNPACK)continue;const dict=raw.slice(Math.max(0,m.index-1200),m.index);let part=bytes.slice(start,end);try{if(/\/Filter\s*\/FlateDecode\s*(?:\/|>>)/.test(dict)||/\/Filter\s*\[\s*\/FlateDecode\s*\]/.test(dict)){part=await inflate(part,'deflate',Math.min(MAX_UNPACK-total,8*1024*1024))}else if(/\/Filter\s*(?:\/|\[)/.test(dict))continue;total+=part.length;if(total>MAX_UNPACK)break;out.push(...pdfTextCommands(latin.decode(part)));if(out.join('\n').length>MAX_TEXT)break}catch{continue}}
 const txt=out.join('\n').slice(0,MAX_TEXT);if(txt.trim().length<8)throw Error('PDF metni güvenilir şekilde okunamadı. Tarama, özel font veya şifreli belge olabilir. Metni kopyalayıp yapıştırın ya da Excel/Word yükleyin.');return txt
}
async function readFile(f){if(!f||f.size>MAX_FILE)throw Error('Dosya en fazla 12 MB olabilir.');const ext=f.name.split('.').pop().toLowerCase();let content='',warning='',rows=[];
 if(['txt','csv','tsv'].includes(ext)){content=await f.text()}
 else if(['xlsx','xlsm','docx'].includes(ext)){const z=await safeZip(await f.arrayBuffer(),ext);if(ext==='docx')content=docxText(z);else{rows=xlRows(z);content=rows.map(r=>r.join('\t')).join('\n');warning='Excel formülleri hesaplanmaz; varsa kayıtlı son değerler okunur.'}}
 else if(ext==='pdf'){content=await pdfText(await f.arrayBuffer());warning='PDF okuma sınırlı metin çıkarımıdır; satır ve font dönüşümleri eksik olabilir. OCR ve imza doğrulaması yapılmaz.'}
 else throw Error('PDF, XLSX, XLSM, DOCX, CSV veya TXT seçin.');
 return {text:content.slice(0,MAX_TEXT),warning:warning+(content.length>MAX_TEXT?' Metin uzunluk sınırında kesildi.':''),rows}
}
const equal=(a,b,kind)=>kind==='number'?number(a)!==null&&number(b)!==null?Math.abs(number(a)-number(b))<0.011:null:kind==='ref'?compactRef(a)===compactRef(b):kind==='date'?canonicalDate(a)&&canonicalDate(b)?canonicalDate(a)===canonicalDate(b):null:norm(a)===norm(b);
function fromRecord(d){if(!d)return {};const c=window.BK.calcDoc(d);return {reference:d.reference,company:d.company,country:d.country,loadingPort:d.loadingPort,port:d.port,currency:d.currency,total:c.total,net:c.rows.length&&c.rows.every(r=>r.qty!==null)?c.net:null,gross:c.rows.length?c.gross:null,bags:c.rows.length?c.bags:null,batch:d.batch,production:d.productionDate,expiry:d.expiryDate}}
function compare(docs,base={}){
 const results=[];for(const [key,meta] of Object.entries(specs)){const entries=docs.filter(d=>meta.types.includes(d.type)||d.fields[key]).filter(d=>!(d.scope==='part'&&['net','gross','bags','total','batch'].includes(key)));const b=str(base[key]);const available=entries.filter(d=>str(d.fields[key])!=='');const anchor=b||str(available[0]?.fields[key]);const detail=[];for(const d of entries){const v=str(d.fields[key]);if(!v){detail.push({name:d.name,value:'—',status:'missing'});continue}const status=!anchor||(!b&&available.length===1)?'single':equal(anchor,v,meta.kind);detail.push({name:d.name,value:v,status:status==='single'?'single':status===null?'uncertain':status?'match':'difference'})}if(detail.length)results.push({key,label:meta.label,anchor,fromPanel:!!b,detail})}return results
}
let current=null;
function close(){if(current){current.close();current.remove();current=null}}
function dialog(title){close();const d=E('dialog','','bk-ops-dialog bk-suite-dialog');d.id='bkOperationsSuite';const head=E('header','','bk-feedback-head'),x=B('×',close);x.setAttribute('aria-label','Kapat');head.append(E('h2',title),x);const body=E('div','','bk-feedback-body bk-suite-body');d.append(head,body);document.body.append(d);current=d;d.addEventListener('close',()=>{if(current===d)current=null;d.remove()});d.addEventListener('cancel',e=>{e.preventDefault();close()});d.showModal();return {d,body}}
function documentCheck(seed={}){
 if(!canWork())return;const {d,body}=dialog('Akıllı evrak karşılaştırma'),owner=session.user.id;const docs=[],recordList=(state.documents||[]).filter(x=>!x.deletedAt&&!x.__example),choice=select([['','Panel kaydı olmadan karşılaştır'],...recordList.map(x=>[x.id,[x.reference,x.company,x.purpose==='proforma'?'PI':'Sipariş'].filter(Boolean).join(' · ')])],seed.id||'');
 const files=input('','file');files.multiple=true;files.accept='.pdf,.xlsx,.xlsm,.docx,.txt,.csv,.tsv';const raw=E('textarea');raw.rows=4;raw.placeholder='Belge metnini buraya yapıştırabilirsiniz (ör. Invoice No: ABC-001).';
 const name=input(''),kind=select(types,'other'),list=E('div','','bk-suite-docs'),result=E('div','','bk-suite-results'),msg=textNote('');let busy=false,reportRows=[];
 const alive=()=>d.open&&session?.user?.id===owner&&canWork();
 body.append(textNote('Dosyalar bu cihazda okunur, GitHub’a, Supabase’e veya harici yapay zekâ servisine gönderilmez. Tespit edilen alanları kontrol edin; eksik, okunamayan veya kapsamı farklı veriler uygun kabul edilmez.'),field('Karşılaştırma için onaylı panel siparişi (isteğe bağlı)',choice),field('Belgeleri seç (en fazla 10 dosya, 12 MB/dosya)',files),msg);
 const paste=E('details','','bk-suite-paste');paste.append(E('summary','Metin yapıştır / manuel belge ekle'),field('Belge adı',name),field('Belge türü',kind),raw,B('Belgeyi ekle',()=>{if(!alive()||docs.length>=10||!raw.value.trim())return;add({name:name.value.trim()||'Yapıştırılan belge '+(docs.length+1),type:kind.value,text:raw.value.slice(0,MAX_TEXT),warning:'Metin elle eklendi; belge kaynağını teyit edin.'});raw.value='';name.value=''}));body.append(paste,list,result);
 function add(x){const parsed=extract(x.text);docs.push({...x,fields:parsed.fields,ambiguous:parsed.ambiguous,scope:'full',confirmed:false});draw()}
 function run(){if(!alive())return;result.replaceChildren();const base=fromRecord(recordList.find(x=>x.id===choice.value)),rows=compare(docs,base);reportRows=rows;let diff=0,missing=0,match=0,uncertain=0;for(const r of rows)for(const x of r.detail){if(x.status==='difference')diff++;else if(x.status==='missing')missing++;else if(x.status==='match')match++;else uncertain++}
 result.append(E('h3','Karşılaştırma sonucu'),textNote('Fark: '+diff+' · Eksik: '+missing+' · Eşleşen: '+match+' · Tek kaynak/belirsiz: '+uncertain+'. Bu bir alan karşılaştırmasıdır; resmi evrak onayı değildir.'));
 if(docs.some(x=>!x.confirmed))result.append(textNote('Belge alanları henüz kullanıcı tarafından teyit edilmedi. Sonuçlar ön kontroldür.'));
 if(docs.length<2&&!choice.value)result.append(textNote('Karşılaştırma için ikinci belge veya panel kaydı seçin.'));
 for(const r of rows){const group=E('section','','bk-suite-result');group.append(E('strong',r.label),textNote((r.fromPanel?'Panel değeri: ':'İlk bulunan değer: ')+(r.anchor||'—')));for(const x of r.detail){const row=E('div','','bk-suite-result-row');row.append(E('span',x.name),E('b',x.value),E('span',({match:'Eşleşiyor',difference:'Fark var',missing:'Eksik',single:'Tek kaynak',uncertain:'Belirsiz sayı/tarih'})[x.status],'bk-suite-state '+x.status));group.append(row)}result.append(group)}
 result.append(textNote('Ürün satırları, HS kodları, konteyner/mühür, belge imzası ve resmi ülke gereksinimleri ayrıca kontrol edilmelidir. Bölünmüş packing list ve parti belgelerinde “Kısmi yük / parti” kapsamı seçin.'));
 }
 function draw(){list.replaceChildren();for(const doc of docs){const card=E('details','','bk-suite-doc');card.open=docs.length===1;const summary=E('summary',doc.name),del=B('Kaldır',()=>{docs.splice(docs.indexOf(doc),1);draw()});const row=E('div','','bk-suite-grid');const type=select(types,doc.type),scope=select([['full','Tam sipariş / sevkiyat'],['part','Kısmi yük / parti']],doc.scope);type.onchange=()=>{doc.type=type.value;doc.confirmed=false;draw()};scope.onchange=()=>{doc.scope=scope.value;doc.confirmed=false;run()};row.append(field('Belge türü',type),field('Belge kapsamı',scope));card.append(summary,row,textNote(doc.warning||'Metin yerel olarak okundu.'));if(doc.ambiguous.length)card.append(textNote('Birden fazla olası değer: '+doc.ambiguous.map(k=>specs[k].label).join(', ')+'. Doğru değerleri elle girin.'));
 const grid=E('div','','bk-suite-grid');for(const [key,m] of Object.entries(specs)){if(!m.types.includes(doc.type)&&!doc.fields[key]&&doc.type!=='other')continue;const val=input(doc.fields[key]||'');val.placeholder=m.kind==='number'?'Örn. 26000.50':'';val.oninput=()=>{doc.fields[key]=val.value;doc.confirmed=false;cb.checked=false;run()};grid.append(field(m.label,val))}card.append(grid);
 const cb=input('','checkbox');cb.checked=doc.confirmed;cb.onchange=()=>{doc.confirmed=cb.checked;run()};const label=E('label','','bk-suite-check');label.append(cb,E('span','Çıkarılan ve elle girilen değerleri kaynak belgeyle kontrol ettim.'));card.append(label,del);
 const extracted=E('details');extracted.append(E('summary','Okunan metni göster'),E('pre',doc.text.slice(0,MAX_TEXT),'bk-suite-raw'));card.append(extracted);list.append(card)}run()}
 files.onchange=async()=>{if(busy||!alive())return;const chosen=[...files.files].slice(0,Math.max(0,10-docs.length));busy=true;files.disabled=true;msg.textContent='Belgeler okunuyor…';let failures=[];for(const f of chosen){if(!alive())break;try{const x=await readFile(f);if(!alive())break;add({name:f.name,type:guessType(x.text,f.name),...x})}catch(e){failures.push(f.name+': '+e.message)}}if(alive()){msg.textContent=failures.length?failures.join(' · '):'Belgeler okundu; alanları inceleyin.';files.value='';files.disabled=false}busy=false};
 choice.onchange=run;body.append(B('Karşılaştırmayı yenile',run,true),B('Kontrol raporunu indir',()=>{const lines=['BİRSEN KİMYA — ÖN EVRAK KONTROL RAPORU','Tarih: '+localDate(),'Resmi evrak onayı değildir.','',...reportRows.flatMap(r=>[r.label+' | '+r.anchor,...r.detail.map(x=>x.name+' | '+x.value+' | '+x.status)])];download(lines.join('\r\n'),'Evrak_Kontrol_'+localDate()+'.txt','text/plain;charset=utf-8')}));run();
}
window.BKOpsSuite={documentCheck,close,extract,compare,number,fromRecord};
})();
