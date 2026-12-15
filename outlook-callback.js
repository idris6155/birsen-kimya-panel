(()=>{'use strict';
 const params=new URLSearchParams(location.search),state=params.get('state')||'',code=params.get('code')||'',error=params.get('error')||'';
 history.replaceState(null,'',location.pathname);
 const msg=document.getElementById('message');
 if(!/^[A-Za-z0-9_-]{43}$/.test(state)||typeof BroadcastChannel!=='function'){msg.textContent='Bağlantı doğrulanamadı. Panel üzerinden yeniden başlatın.';return}
 const ch=new BroadcastChannel('bk-outlook-auth:'+state);ch.postMessage({state,code:code&&code.length<=8192?code:'',error:error?'authorization_error':''});
 msg.textContent='Giriş yanıtı panele iletildi. Bağlantı durumu panelde gösterilir.';
 setTimeout(()=>{ch.close();try{window.close()}catch{}},350);
})();