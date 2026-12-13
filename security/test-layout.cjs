'use strict';
// Load actual release CSS into isolated browser frames. Only synthetic form values.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const source=fs.readFileSync('index.html','utf8').split('</head>')[0];
const styles=[];
for(const m of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>|<link\b[^>]*>/gi)){
 if(m[1]!==undefined){styles.push(m[1]);continue}
 if(!/rel=["']stylesheet["']/i.test(m[0]))continue;
 const href=m[0].match(/href=["']([^"']+)["']/i)?.[1]?.split('?')[0];
 if(href&&/^[\w./-]+\.css$/.test(href)&&fs.existsSync(href))styles.push(fs.readFileSync(href,'utf8'));
}
const field=(name,control)=>'<div class="field"><label>'+name+'</label>'+control+'</div>';
const date=(name)=>field(name,'<input type="date" value="2026-12-13">');
const fixture='<!doctype html><html data-bk-mobile-ready="true" data-bk-record-density="compact"><head><meta charset="UTF-8"><style>'+styles.join('\n')+'</style></head><body><div id="drawerRoot"><div class="drawer-overlay bk-record-page"><div class="drawer"><div class="drawer-head"><div class="bk-record-head-start"><button class="bk-record-back">Geri</button><div><small>KAYIT AYRINTISI</small><h2>Sipariş</h2></div></div><div class="bk-inline"><button class="btn">Çoğalt</button><button class="btn">Kılavuz</button></div></div><div class="bk-flow-drawer-tools"><button class="btn">Booking</button><button class="btn">Görevler</button><button class="btn">Evraka aktar</button></div><form class="drawer-body"><div class="form-section"><h3>Genel bilgiler</h3><div class="form-grid">'+field('Sipariş numarası','<input value="123">')+field('Ülke','<select><option>Örnek ülke</option></select>')+field('Navlun fiyatı (USD)','<div style="display:flex"><input value="3500"><span>USD</span></div>')+field('Liman','<select><option>Örnek liman uzun açıklama</option></select>')+'</div></div><div class="form-section"><h3>Nakliye</h3><div class="form-grid">'+date('Yükleme tarihi')+date('ETA')+date('ETD')+date('Cut-off')+field('Transit süre (gün)','<input type="number" value="10">')+field('Mevcut navlun teklifinden doldur','<select><option>Manuel giriş / çok uzun örnek metin</option></select>')+field('Tracking açıklaması','<textarea>Örnek açıklama</textarea>')+'</div></div></form><div class="drawer-foot"><button class="btn danger">Kaydı sil</button><span class="grow"></span><button class="btn">Vazgeç</button><button class="btn primary">Kaydet</button></div></div></div></div></body></html>';
const cases=[320,375,414,600,768];
const browser=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].find(bin=>spawnSync(bin,['--version'],{encoding:'utf8'}).status===0);
if(!browser)throw Error('Chrome or Chromium not available');
const script='const fixture='+JSON.stringify(fixture).replace(/</g,'\\u003c')+';const cases='+JSON.stringify(cases)+';'+String.raw`
const results=[];
const test=(iframe,w)=>{
 const d=iframe.contentDocument,win=iframe.contentWindow,errors=[],rect=e=>e.getBoundingClientRect(),body=d.querySelector('.drawer-body'),head=d.querySelector('.drawer-head'),foot=d.querySelector('.drawer-foot'),drawer=d.querySelector('.drawer');
 const controls=Array.from(d.querySelectorAll('.field input,.field select,.field textarea'));
 for(const c of controls){const r=rect(c),f=rect(c.closest('.field'));if(r.width<10||r.left<f.left-1||r.right>f.right+1)errors.push('control outside field: '+c.closest('.field').querySelector('label').textContent);}
 for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){const a=rect(controls[i]),b=rect(controls[j]);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)errors.push('overlapping controls')}
 if(body.scrollWidth>body.clientWidth+2)errors.push('horizontal body overflow '+body.scrollWidth+'/'+body.clientWidth);
 if(drawer.scrollWidth>drawer.clientWidth+2)errors.push('horizontal drawer overflow');
 if(rect(body).top<rect(head).bottom-1||rect(body).bottom>rect(foot).top+1)errors.push('header/footer overlaps form');
 if(w<=520&&win.getComputedStyle(d.querySelector('.form-grid')).gridTemplateColumns.trim().split(/\s+/).length!==1)errors.push('expected one column');
 results.push({width:w,errors});
};
for(const w of cases){const i=document.createElement('iframe');i.style.cssText='display:block;border:0;width:'+w+'px;height:840px;';i.onload=()=>{test(i,w);if(results.length===cases.length){document.body.dataset.testStatus=results.every(r=>!r.errors.length)?'pass':'fail';document.querySelector('pre').textContent=JSON.stringify(results)}};i.srcdoc=fixture;document.body.append(i)}
`;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bk-layout-test-')),file=path.join(tmp,'index.html');
try{
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><body data-test-status="pending"><pre></pre><script>'+script+'</script></body>');
 const proc=spawnSync(browser,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--no-first-run','--dump-dom','--virtual-time-budget=6000','--window-size=1280,900',pathToFileURL(file).href],{encoding:'utf8',timeout:30000,maxBuffer:12*1024*1024});
 const html=proc.stdout||'',result=html.match(/<pre>(.*?)<\/pre>/s)?.[1]||'No completed result';
 console.log('Layout tests: '+result.slice(0,4000));
 if(proc.status!==0||!html.includes('data-test-status="pass"'))throw Error('Responsive layout fixture failed');
 console.log('PASS: production CSS, synthetic record form, 320/375/414/600/768px');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
