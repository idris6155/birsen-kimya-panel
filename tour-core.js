/* Visual-only walkthrough. Never dispatch events to business controls. */
function birsenTutor({getLesson,after,context,canAdvance=()=>true}){
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const css=`
 :host{font-family:system-ui,sans-serif;color:#17294f;font-size:14px}
 *{box-sizing:border-box}button{font:inherit;cursor:pointer;color:#1a376e;background:#edf2fb;border:1px solid #dae2f0;border-radius:8px;font-size:13px;font-weight:650;padding:8px 12px;line-height:1.35}
 button:hover{background:#dce7f9}button:focus-visible{outline:3px solid #f47731}button:disabled{opacity:.5;cursor:default}
 .main{background:#233e78;color:white;border-color:#233e78}.main:hover{background:#152f69}
 .shade{position:fixed;inset:0;background:#0a173c52;pointer-events:none}
 .shade.spot{background:transparent}
 .focus{position:fixed;pointer-events:none;border-radius:9px;box-shadow:0 0 0 3px #fb7338,0 0 0 6px #fff9,0 0 0 300vmax #08163570;opacity:0;z-index:3}
 .focus.on{opacity:1}
 .coach,.rehearsal,.info{position:fixed;background:#fff;box-shadow:0 15px 48px #0e1c4433;border-radius:15px;overflow:auto}
 .coach{z-index:6;bottom:14px;right:14px;padding:15px 18px;width:min(456px,calc(100vw - 28px));border-top:4px solid #f36a30;max-height:47dvh}
 .coach.above{bottom:auto;top:14px}
 .row{display:flex;gap:7px;flex-wrap:wrap;align-items:center}.between{justify-content:space-between;flex-wrap:nowrap}
 small{font-size:11px;font-weight:700;color:#43608a;letter-spacing:.04em}
 h2,h3,p{margin:0}h2{font-size:18px;line-height:1.3;letter-spacing:-.25px;margin:8px 0}h3{font-size:15px}
 p{line-height:1.46;font-size:14px;margin:4px 0 10px;color:#384a67;overflow-wrap:anywhere}
 .x{border:0;background:#f3f5fa;border-radius:50%;font-size:19px;width:29px;height:29px;padding:0}
 .steps{display:flex;gap:4px;margin:8px 0}.steps button{background:#e2e8f4;border:none;flex:1;height:6px;padding:0}.steps button.on{background:#f36a30}
 .coach .value{color:#24467e;font-weight:650;white-space:pre-line;overflow-wrap:anywhere;font-size:13px;margin-bottom:5px}
 .coach .foot{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}.foot button{padding:7px 10px}
 .rehearsal{display:none;z-index:1;width:min(525px,calc(100vw - 32px));top:8vh;left:6vw;max-height:80dvh;padding:18px}
 .rehearsal.open{display:block}
 .rehearsal small{color:#ad4612}.mock{margin-top:14px}.mock label{display:block;font-size:12px;font-weight:650;margin-bottom:5px}
 .mock b{display:block;min-height:40px;line-height:1.4;border:1px solid #c7d4e5;border-radius:8px;background:#f9fbfe;padding:9px 11px;font-weight:500;overflow-wrap:anywhere;white-space:pre-line}
 .mock b.click{background:#24467f;color:white;text-align:center;font-weight:650}
 .ink{position:fixed;z-index:4;display:flex;align-items:center;overflow:hidden;background:#fff9ee;border-radius:6px;padding:0 9px;color:#172e5c;font-size:14px;font-weight:620;white-space:pre;pointer-events:none}
 .ink.active:after{content:"";border-right:2px solid #ef6529;height:1.1em;margin-left:2px}
 .pointer{position:fixed;color:#12295b;filter:drop-shadow(0 3px 3px #07173550);top:0;left:0;z-index:5;pointer-events:none;will-change:transform}
 .pointer.pop:before{content:"";position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:3px solid #ff722c;animation:pulse .5s ease-out forwards}
 @keyframes pulse{to{opacity:0;transform:scale(2)}}
 .info{width:min(425px,calc(100vw - 24px));padding:20px;top:50%;left:50%;transform:translate(-50%,-50%);max-height:87dvh;border-top:4px solid #f36a30}
 .info .example{background:#f0f4fb;border-radius:8px;padding:12px}
 @media(max-width:960px){.rehearsal{top:12px;left:14px;width:calc(100% - 28px);max-height:46dvh}.coach{max-height:47dvh}}
 @media(max-width:550px),(max-height:620px){.coach{padding:9px 12px;right:6px;bottom:6px;width:calc(100vw - 12px)}.coach.above{top:6px}.foot button{padding:6px 8px}h2{font-size:16px;margin:4px 0}p{font-size:13px}.coach small{font-size:10px}.value{max-height:45px;overflow:auto}}
 @media(prefers-reduced-motion:reduce){.pointer.pop:before{animation:none}}
 `;
 let ui,frame=0,previous,record,steps,index,paused,elapsed,last,origin,target,anchor,seen,speed=1,complete,contextId;
 const $=s=>ui.querySelector(s);
 const place=(el,r,p=0)=>Object.assign(el.style,{left:r.left-p+'px',top:r.top-p+'px',width:r.width+2*p+'px',height:r.height+2*p+'px'});
 function stop(){
  if(!ui)return;
  cancelAnimationFrame(frame);
  const host=ui.host.parentElement;ui=null;
  host.close();host.remove();
  for(const [el,[x,y]] of seen){if(el===window||el.isConnected)el.scrollTo({top:y,left:x,behavior:'instant'})}
  if(previous?.isConnected)previous.focus({preventScroll:true})
 }
 function modal(){
  stop();previous=document.activeElement;seen=new Map([[window,[scrollX,scrollY]]]);contextId=context();
  const host=document.createElement('dialog');host.setAttribute('aria-label','Açıklamalı işlem rehberi');host.dataset.tutor='open';
  host.style.cssText='position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;overflow:hidden!important';
  document.body.append(host);const inner=document.createElement('div');host.append(inner);ui=inner.attachShadow({mode:'open'});
  ui.innerHTML='<style>'+css+'</style><div class="shade"></div>';
  host.addEventListener('cancel',ev=>{ev.preventDefault();stop()});
  host.addEventListener('close',()=>{if(ui?.host.parentElement===host)stop()});
  ui.addEventListener('click',ev=>{ev.stopPropagation();const b=ev.target.closest('button');if(!b)return;
   const op=b.dataset.t;
   if(op==='close')stop();
   else if(op==='play'){stop();start()}
   else if(op==='nextPage'){stop();after?.()}
   else if(op==='pause'){paused=!paused;last=0;controls()}
   else if(op==='speed'){speed=speed===1?1.5:speed===1.5?2:1;controls()}
   else if(op==='prev')step(Math.max(0,index-1));
   else if(op==='next')step(complete?0:index+1);
   else if(op==='goto')step(+b.dataset.n)
  });
  host.showModal()
 }
 function controls(){
  const play=$('[data-t=pause]');
  play.textContent=paused?'Devam':'Duraklat';play.hidden=complete;
  $('[data-t=speed]').textContent=speed+'×';
  $('[data-t=prev]').disabled=index===0;
  $('[data-t=next]').textContent=complete?'Baştan izle':index===steps.length-1?'Bitir':'İleri →';
  $('[data-t=nextPage]').hidden=!complete||!after||!canAdvance()
 }
 function info(title,body,sample){
  modal();
  const node=document.createElement('section');node.className='info';
  node.innerHTML='<div class="row between"><small>NE İŞE YARAR?</small><button class="x" data-t="close" aria-label="Kapat">×</button></div><h2>'+e(title)+'</h2><p>'+e(body)+'</p>'+(sample?'<p class="example">'+e(sample)+'</p>':'')+'<button class="main" data-t="play">▶ Örnek işlemi izle</button>';
  ui.append(node);$('.x').focus({preventScroll:true})
 }
 function locate(s){
  if(!s)return null;
  try{return [...document.querySelectorAll(s)].find(x=>x.getClientRects().length&&x.offsetWidth>4&&getComputedStyle(x).visibility!=='hidden')}catch{return null}
 }
 function start(){
  record=getLesson();if(!record?.steps?.length)return;
  modal();steps=record.steps;paused=reduce;complete=false;
  const root=document.createElement('div');
  root.innerHTML='<section class="rehearsal"><small>ÖRNEK FORM · KAYIT YAPILMAZ</small><h2>'+e(record.title)+'</h2>'+steps.map(([s,label,v],n)=>'<div class="mock"><label>'+e(v?label:'')+'</label><b data-mock="'+n+'" class="'+(v?'':'click')+'">'+e(v?'':label)+'</b></div>').join('')+'</section><div class="focus"></div><div class="marks"></div><div class="pointer"><svg width="29" height="35" viewBox="0 0 29 35"><path fill="currentColor" stroke="white" stroke-width="2" d="M2 2 L4 29 L11 22 L17 33 L23 30 L17 19 L27 18 Z"/></svg></div><section class="coach"><div class="row between"><small class="status"></small><button class="x" data-t="close" aria-label="Gösterimi kapat">×</button></div><div class="steps">'+steps.map((x,i)=>'<button data-t="goto" data-n="'+i+'" aria-label="Adım '+(i+1)+'"></button>').join('')+'</div><div aria-live="polite"><h2></h2><div class="value"></div><p></p></div><div class="foot"><button data-t="prev" aria-label="Önceki adım">← Geri</button><button data-t="pause"></button><button data-t="speed" aria-label="Gösterim hızı"></button><button data-t="next" class="main"></button><button data-t="nextPage" class="main">Sonraki sayfa →</button></div></section>';
  ui.append(root);anchor={x:innerWidth*.28,y:innerHeight*.2};$('.x').focus({preventScroll:true});step(0)
 }
 function step(i){
  cancelAnimationFrame(frame);index=Math.min(i,steps.length);complete=index===steps.length;
  const coach=$('.coach');coach.classList.remove('above');coach.scrollTop=0;
  $('.marks').replaceChildren();$('.focus').classList.remove('on');$('.shade').classList.remove('spot');
  $('.rehearsal').classList.remove('open');$('.pointer').classList.remove('pop');$('.pointer').hidden=complete;
  $('.status').textContent=record.title+'  ·  '+(complete?'TAMAMLANDI':(index+1)+' / '+steps.length)+'  ·  DEMO';
  ui.querySelectorAll('.steps button').forEach((b,n)=>b.classList.toggle('on',n<=index));
  controls();
  if(complete){
   $('.coach h2').textContent='Örnek tamamlandı';$('.value').textContent='Gerçek kayıtlar değişmedi.';$('.coach p').textContent=record.result;
   return
  }
  const [sel,title,v,why]=steps[index];
  $('.coach h2').textContent=title;$('.value').textContent=v?'Örnek  ·  '+v:'Gösterim sırasında işlem yapılmaz.';
  $('.coach p').textContent=why;
  target=locate(sel);
  if(target){
   for(let x=target.parentElement;x&&x!==document.body;x=x.parentElement)if((x.scrollHeight>x.clientHeight||x.scrollWidth>x.clientWidth)&&!seen.has(x))seen.set(x,[x.scrollLeft,x.scrollTop]);
   target.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
   const r=target.getBoundingClientRect();
   if(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth||r.height>innerHeight*.4)target=null
  }
  if(!target){
   $('.rehearsal').classList.add('open');
   ui.querySelectorAll('[data-mock]').forEach((el,n)=>{el.parentElement.hidden=n>index;el.textContent=steps[n][2]?(n<index?steps[n][2]:''):steps[n][1]});
   target=$('[data-mock="'+index+'"]');$('.rehearsal').scrollTop=$('.rehearsal').scrollHeight
  }
  origin={...anchor};elapsed=0;last=0;
  const prev=[];
  if(!$('.rehearsal').classList.contains('open')){
   for(let n=0;n<index;n++){
    const [s,,v0]=steps[n],t=locate(s);
    if(!v0||!t||t===target||!t.matches('input,select,textarea'))continue;
    const tag=document.createElement('span');tag.className='ink';tag.textContent=v0;tag.style.zIndex='1';$('.marks').append(tag);prev.push([tag,t])
   }
  }
  const text=document.createElement('span');text.className='ink active';if(v)$('.marks').append(text);
  const duration=reduce?0:550,clickAt=duration+120,typed=clickAt+(reduce?0:Math.min(2000,(v||'').length*62)),total=typed+Math.max(2300,Math.min(5600,why.length*43));
  function draw(now){
   if(!ui)return;
   if(context()!==contextId){stop();return}
   if(!target.isConnected){step(index);return}
   if(last&&now-last<30&&!paused){frame=requestAnimationFrame(draw);return}
   if(last&&!paused&&!document.hidden)elapsed+=Math.min(100,now-last)*speed;
   last=now;const t=reduce?Math.max(elapsed,typed):elapsed;
   const r=target.getBoundingClientRect(),room=innerHeight-r.bottom;
   const conflict=innerWidth-r.right<coach.offsetWidth+24;
   coach.classList.toggle('above',conflict&&room<coach.offsetHeight+28&&r.top>room);
   const progress=duration?Math.min(1,t/duration):1,f=progress*progress*(3-2*progress);
   const x=r.left+Math.min(r.width*.68,Math.max(24,r.width-25)),y=r.top+r.height*.53;
   anchor={x:origin.x+(x-origin.x)*f,y:origin.y+(y-origin.y)*f};
   $('.pointer').style.transform='translate('+anchor.x+'px,'+anchor.y+'px)';
   place($('.focus'),r,2);$('.shade').classList.add('spot');$('.focus').classList.add('on');
   for(const [tag,el] of prev){const rect=el.getBoundingClientRect();tag.hidden=rect.top<0||rect.bottom>innerHeight;tag.style.display=tag.hidden?'none':'flex';place(tag,rect)}
   $('.pointer').classList.toggle('pop',t>=clickAt&&t<clickAt+500);
   if(v){
    place(text,r);const count=t<clickAt?0:t>=typed?v.length:Math.floor(v.length*(t-clickAt)/(typed-clickAt));
    const next=v.slice(0,count);if(text.textContent!==next)text.textContent=next;
    text.classList.toggle('active',t>=clickAt&&t<typed+400);
    if(text.scrollWidth>text.clientWidth)text.scrollLeft=text.scrollWidth
   }
   if(t>=total&&!paused){step(index+1);return}
   frame=requestAnimationFrame(draw)
  }
  draw(performance.now())
 }
 window.addEventListener('keydown',evt=>{
  if(!ui)return;
  const k=evt.key;
  if((evt.ctrlKey||evt.metaKey)&&['s','k'].includes(k.toLowerCase())){evt.preventDefault();evt.stopImmediatePropagation();return}
  if(k==='Escape'){evt.preventDefault();evt.stopImmediatePropagation();stop();return}
  if($('.coach')&&['ArrowRight','ArrowLeft',' '].includes(k)&&!(k===' '&&evt.composedPath()[0]?.tagName==='BUTTON')){
   evt.preventDefault();evt.stopImmediatePropagation();
   if(k===' '){paused=!paused;last=0;controls()}else step(k==='ArrowLeft'?Math.max(0,index-1):complete?0:index+1)
  }
 },true);
 window.addEventListener('pagehide',stop);
 function button(t,fn,cls=''){
  const b=document.createElement('button');b.type='button';b.className='tour12 '+cls;b.textContent=t;b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();fn()};return b
 }
 function hint(t,b,x){let node=button('!',()=>info(t,b,x),'tip12');node.title=t+' • Bilgi';node.setAttribute('aria-label',node.title);return node}
 function install(host){
  if(!host||host.querySelector('.play12'))return;
  const wrap=document.createElement('span');wrap.className='play12';
  wrap.append(button('!',()=>{const r=getLesson();info(r.title,r.intro,r.result)},'tip12'),button('▶ Örnek işlem',start));
  wrap.firstChild.setAttribute('aria-label','Bu sayfa ne işe yarar?');host.prepend(wrap)
 }
 const styles=document.createElement('style');styles.textContent='dialog[data-tutor]::backdrop{background:transparent!important} .play12{display:inline-flex;align-items:center;gap:5px;flex:none}.tour12{display:inline-flex;align-items:center;justify-content:center;font:600 12px system-ui;color:#214677;background:#eef4fd;border:1px solid #cbdaee;cursor:pointer;padding:7px 10px;line-height:16px;white-space:nowrap;border-radius:7px;box-sizing:border-box}.tip12{width:18px;height:18px;min-width:18px;padding:0;vertical-align:middle;margin:0 4px;border:1px solid #edb091;color:#9c3d13;background:#fff1e6;border-radius:50%;font-weight:800}.play12 .tip12{width:25px;height:25px;margin:0}.tour12:hover{background:#d8e9ff}.tour12:focus-visible{outline:2px solid #ed702a}';
 document.head.append(styles);
 return {start,stop,info,hint,install}
}
