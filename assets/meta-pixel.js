// Meta Pixel ("Buckswood Pixel", dataset 1698729201802693) – loaded by assets/consent.js on every page.
// Loads Meta's script only with consent:
//  - Outside the EEA, the UK and Switzerland (/api/geo, by the viewer's IP country) it runs without asking.
//  - Inside, Google's consent message (TCF, see consent.js) must say the viewer accepted storage (purpose 1),
//    ad profiles (3, 4) and measurement (7).
//  - Pages without Google's ad script (Premium, legal pages) reuse the last answer from this browser.
// Without consent nothing is loaded and events are dropped.
// Every event gets an event ID and is also sent to /api/track (Conversions API, same ID, Meta keeps one),
// so it still counts when an ad blocker stops Meta's script. Purchases go server-side from /api/activate.
// Events:
//   PageView, ViewContent (episode starts), EpisodeLocked (paywall shown), UnlockContent (coins spent), EpisodeCompleted (episode watched to the end),
//   CompleteRegistration (signed in by email link),
//   InitiateCheckout (Premium / coin checkout), Lead (sign-in link requested), Purchase + Subscribe.
window.BWMeta=(function(){
  var PIXEL='1698729201802693',KEY='bw-meta-consent';
  var state=null,loaded=false,queue=[];
  function stored(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function store(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  function load(){
    if(loaded)return;loaded=true;
    /* Meta base code */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init',PIXEL);
    send('PageView',{},uid());
    queue.forEach(function(a){send.apply(null,a)});queue=[];
  }
  function set(v){
    store(v?'1':'0');
    if(v){state=true;load();if(loaded&&window.fbq)fbq('consent','grant')}
    else{state=false;queue=[];if(loaded&&window.fbq)fbq('consent','revoke')}
  }
  function fromTcf(d){
    if(!d||(d.eventStatus!=='tcloaded'&&d.eventStatus!=='useractioncomplete'))return;
    if(d.gdprApplies===false){set(true);return}
    var p=(d.purpose&&d.purpose.consents)||{};
    set(!!(p[1]&&p[3]&&p[4]&&p[7]));
  }
  // Google's ad script brings __tcfapi a moment after the page loads; wait up to 15 s.
  var tries=0;
  (function watch(){
    if(typeof window.__tcfapi==='function'){try{__tcfapi('addEventListener',2,function(d,ok){if(ok)fromTcf(d)})}catch(e){}return}
    if(++tries<30)setTimeout(watch,500);
  })();
  if(stored()==='1'){state=true;load()}else if(stored()==='0')state=false;
  // Outside the EEA/UK/CH no consent is needed (Google's message is not shown there, and not on every page).
  if(stored()!=='1'){
    try{fetch('/api/geo',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(g){if(g&&g.consent===false)set(true)}).catch(function(){})}catch(e){}
  }
  function uid(){return 'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}

  function send(name,params,id){
    id=id||uid();
    var std=/^(PageView|ViewContent|InitiateCheckout|Lead|Purchase|Subscribe|CompleteRegistration|AddToCart|Search)$/.test(name);
    if(window.fbq)fbq(std?'track':'trackCustom',name,params||{},{eventID:id});
    if(name==='Purchase'||name==='Subscribe')return; // already sent by the server (/api/activate)
    try{
      var body=JSON.stringify({name:name,params:params||{},id:id,url:location.href,mc:1,fbp:cookie('_fbp'),fbc:cookie('_fbc')});
      if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/track',new Blob([body],{type:'application/json'}))))
        fetch('/api/track',{method:'POST',body:body,keepalive:true,headers:{'Content-Type':'application/json'}}).catch(function(){});
    }catch(e){}
  }
  function track(name,params,id){
    if(state===false)return;
    if(loaded)send(name,params,id);else queue.push([name,params,id||uid()]);
  }
  function cookie(n){var m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
  // Sent with checkout requests so the server can match the later purchase (Conversions API).
  function ctx(){return state===true?{mc:1,fbp:cookie('_fbp'),fbc:cookie('_fbc')}:{mc:0}}
  return {track:track,ctx:ctx,consented:function(){return state===true}};
})();
