/* Local, dependency-free chart renderer. Inspired by ECharts line/area and bar examples. */
(function(){
'use strict';
let seq=0;
const colors=['#5470c6','#16a085','#e68b46','#8b70c9','#cf5b65'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const valid=v=>typeof v==='number'&&Number.isFinite(v);
const locale=()=>window.BKI18n?.locale?.()||'tr-TR';
const number=v=>valid(v)?new Intl.NumberFormat(locale(),{maximumFractionDigits:2}).format(v):'—';
const compact=v=>new Intl.NumberFormat(locale(),{notation:'compact',maximumFractionDigits:1}).format(v);
const label=(tr,en)=>typeof panelTr==='function'?panelTr(tr,en):tr;
function months(from,to,observed){
 const a=String(from||observed[0]||'').slice(0,7),b=String(to||observed.at(-1)||'').slice(0,7);
 if(!/^\d{4}-\d{2}$/.test(a)||!/^\d{4}-\d{2}$/.test(b)||a>b)return observed;
 const d=new Date(a+'-01T00:00:00Z'),end=new Date(b+'-01T00:00:00Z'),out=[];
 if(!Number.isFinite(+d)||!Number.isFinite(+end))return observed;
 for(let i=0;i<1200&&d<=end;i++){out.push(d.toISOString().slice(0,7));d.setUTCMonth(d.getUTCMonth()+1)}
 return out.length&&out.at(-1)===b?out:observed;
}
function monthLabel(v){
 if(!/^\d{4}-\d{2}$/.test(v))return v;
 const d=new Date(v+'-01T00:00:00Z');return Number.isFinite(+d)?new Intl.DateTimeFormat(locale(),{month:'short',year:'2-digit',timeZone:'UTC'}).format(d):v
}
function geometry(values){
 const finite=values.filter(valid);
 if(!finite.length)return {min:0,max:1,step:.25};
 const low=Math.min(0,...finite),high=Math.max(0,...finite),span=high-low||1,raw=span/4,pow=10**Math.floor(Math.log10(raw)),unit=raw/pow,step=pow*([1,2,2.5,5,10].find(x=>x>=unit)||10);
 const min=Math.floor(low/step)*step,max=Math.ceil(high/step)*step||step;
 return {min,max:max>min?max:min+step,step}
}
function path(points,smooth=true){
 if(!points.length)return '';
 let p='M '+points[0][0]+' '+points[0][1];
 for(let i=1;i<points.length;i++){const [x,y]=points[i],prev=points[i-1],mid=(prev[0]+x)/2;p+=smooth?' C '+mid+' '+prev[1]+' '+mid+' '+y+' '+x+' '+y:' L '+x+' '+y}
 return p
}
function segments(values,x,y){const out=[];let seg=[];for(let i=0;i<values.length;i++){if(valid(values[i]))seg.push([x(i),y(values[i]),i]);else if(seg.length){out.push(seg);seg=[]}}if(seg.length)out.push(seg);return out}
function render(cfg){
 const labels=Array.isArray(cfg.labels)?cfg.labels.map(String):[],series=(cfg.series||[]).map((s,i)=>({name:String(s.name||''),color:/^#[0-9a-f]{6}$/i.test(s.color||'')?s.color:colors[i%colors.length],values:labels.map((_,j)=>valid(s.values?.[j])?s.values[j]:null),partial:s.partial||[]}));
 const available=series.some(s=>s.values.some(valid));
 if(!labels.length||!available)return '<div class="bk-chart-empty">'+esc(label('Grafik için kayıt yok.','No chart data.'))+'</div>';
 const id='bkChart'+(++seq),W=Math.max(680,Math.min(2800,labels.length*49+104)),H=cfg.compact?230:302,L=70,R=24,T=25,B=40,plotW=W-L-R,plotH=H-T-B,slot=plotW/labels.length;
 const {min,max,step}=geometry(series.flatMap(s=>s.values)),x=i=>L+(i+.5)*slot,y=v=>T+plotH*(max-v)/(max-min),base=y(0),stride=Math.max(1,Math.ceil(61/slot)),unit=String(cfg.unit||'');
 const tip=i=>[cfg.months?monthLabel(labels[i]):labels[i],...series.map(s=>s.name+': '+number(s.values[i])+(valid(s.values[i])&&unit?' '+unit:'')+(s.partial[i]?' *':'')),cfg.pointDetails?.[i]].filter(Boolean).join(' · ');
 const svg=(mode)=>{
  let out='<svg class="bk-chart-svg" viewBox="0 0 '+W+' '+H+'" style="min-width:'+Math.min(W,Math.max(480,labels.length*42+92))+'px" role="group" aria-label="'+esc(cfg.title||label('Grafik','Chart'))+'"><defs>';
  series.forEach((s,j)=>{out+='<linearGradient id="'+id+'-'+mode+'-'+j+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+s.color+'" stop-opacity=".16"/><stop offset="100%" stop-color="'+s.color+'" stop-opacity=".018"/></linearGradient>'});out+='</defs>';
  const ticks=Math.min(12,Math.round((max-min)/step));for(let j=0;j<=ticks;j++){const val=min+j*step,yy=y(val);out+='<line class="bk-chart-grid" x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'"/><text class="bk-chart-axis" x="'+(L-10)+'" y="'+(yy+4)+'" text-anchor="end">'+esc(compact(Math.abs(val)<1e-10?0:val))+'</text>'}
  out+='<line class="bk-chart-zero" x1="'+L+'" y1="'+base+'" x2="'+(W-R)+'" y2="'+base+'"/>';
  if(mode==='line'){
   series.forEach((s,j)=>{for(const seg of segments(s.values,x,y)){const d=path(seg,cfg.smooth!==false),first=seg[0],last=seg.at(-1);if(seg.length>1){if(j===0)out+='<path d="'+d+' L '+last[0]+' '+base+' L '+first[0]+' '+base+' Z" fill="url(#'+id+'-'+mode+'-'+j+')" stroke="none"/>';out+='<path d="'+d+'" fill="none" stroke="'+s.color+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'}for(const [xx,yy,i] of seg)out+='<circle cx="'+xx+'" cy="'+yy+'" r="3.7" fill="var(--paper,#fff)" stroke="'+s.color+'" stroke-width="2"'+(s.partial[i]?' stroke-dasharray="2 2"':'')+'/>'}});
  }else{
   const width=Math.max(2,Math.min(28,slot*.72/Math.max(1,series.length)));
   series.forEach((s,j)=>s.values.forEach((v,i)=>{if(!valid(v))return;const xx=x(i)+(j-(series.length-1)/2)*width*1.12-width/2,yy=y(v);out+='<rect x="'+xx+'" y="'+Math.min(yy,base)+'" width="'+width+'" height="'+Math.max(1,Math.abs(base-yy))+'" rx="3" fill="'+s.color+'" opacity="'+(s.partial[i]?'.55':'.88')+'"/>'}));
  }
  labels.forEach((v,i)=>{if(i%stride===0||i===labels.length-1)out+='<text class="bk-chart-axis" x="'+x(i)+'" y="'+(H-18)+'" text-anchor="middle">'+esc(cfg.months?monthLabel(v):v.length>16?v.slice(0,15)+'…':v)+'</text>';out+='<rect class="bk-chart-hit" x="'+(L+i*slot)+'" y="'+T+'" width="'+slot+'" height="'+plotH+'" fill="transparent" tabindex="0" role="img" aria-label="'+esc(tip(i))+'" data-bk-chart-point="'+esc(tip(i))+'"><title>'+esc(tip(i))+'</title></rect>'});
  if(cfg.static&&series.length===1&&labels.length<=14){const ss=series[0];ss.values.forEach((v,i)=>{if(valid(v))out+='<text class="bk-chart-static-label" x="'+x(i)+'" y="'+Math.max(12,y(v)-9)+'" text-anchor="middle">'+esc(compact(v))+'</text>'})}
  return out+'</svg>'
 };
 if(cfg.static)return '<div class="bk-chart-static">'+svg(cfg.mode==='bar'?'bar':'line')+'</div>';
 const latest=labels.map((_,i)=>i).filter(i=>series.some(s=>valid(s.values[i]))).at(-1);
 return '<div class="bk-modern-chart" data-bk-chart-mode="'+(cfg.mode==='bar'?'bar':'line')+'"><div class="bk-chart-toolbar"><div class="bk-chart-legend">'+series.map(s=>'<span><i style="background:'+s.color+'"></i>'+esc(s.name)+'</span>').join('')+(unit?'<span class="bk-chart-unit">'+esc(unit)+'</span>':'')+'</div><div class="bk-chart-switch" role="group" aria-label="'+esc(label('Grafik tipi','Chart type'))+'"><button type="button" data-bk-chart-switch="line" aria-pressed="'+(cfg.mode!=='bar')+'">'+esc(label('Çizgi','Line'))+'</button><button type="button" data-bk-chart-switch="bar" aria-pressed="'+(cfg.mode==='bar')+'">'+esc(label('Sütun','Bar'))+'</button></div></div><div class="bk-chart-scroll"><div data-bk-chart-plot="line">'+svg('line')+'</div><div data-bk-chart-plot="bar">'+svg('bar')+'</div></div><div class="bk-chart-readout" role="status" aria-live="polite">'+esc(latest===undefined?label('Grafik için kayıt yok.','No chart data.'):tip(latest))+'</div></div>'
}
function interact(e){
 const target=e.target.closest?.('[data-bk-chart-point]');if(!target)return;const chart=target.closest('.bk-modern-chart'),readout=chart?.querySelector('.bk-chart-readout');if(readout)readout.textContent=target.dataset.bkChartPoint
}
document.addEventListener('pointerover',interact);document.addEventListener('focusin',interact);document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bk-chart-switch]');if(!b){interact(e);return}const chart=b.closest('.bk-modern-chart');if(!chart)return;e.preventDefault();e.stopPropagation();chart.dataset.bkChartMode=b.dataset.bkChartSwitch;chart.querySelectorAll('[data-bk-chart-switch]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))},true);
window.BKCharts={render,months,monthLabel,geometry,path,segments};
})();
