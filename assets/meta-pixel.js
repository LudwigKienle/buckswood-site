// Meta Pixel ("Buckswood Pixel", dataset 1698729201802693) – loaded by assets/consent.js on every page.
// Loads Meta's script only with consent:
//  - Google's consent message (TCF, see consent.js) answers with gdprApplies=false (outside the EEA/UK/CH),
//    or the viewer accepted storage (purpose 1), ad profiles (3, 4) and measurement (7).
//  - Pages without Google's ad script (Premium, legal pages) reuse the last answer from this browser.
// Without consent nothing is loaded and events are dropped.
// Events (browser; purchases also go server-side through api/_meta.js with the same event ID):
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
    fbq('track','PageView');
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

  function send(name,params,id){
    var std=/^(PageView|ViewContent|InitiateCheckout|Lead|Purchase|Subscribe|CompleteRegistration|AddToCart|Search)$/.test(name);
    fbq(std?'track':'trackCustom',name,params||{},id?{eventID:id}:undefined);
  }
  function track(name,params,id){
    if(state===false)return;
    if(loaded&&window.fbq)send(name,params,id);else queue.push([name,params,id]);
  }
  function cookie(n){var m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''}
  // Sent with checkout requests so the server can match the later purchase (Conversions API).
  function ctx(){return state===true?{mc:1,fbp:cookie('_fbp'),fbc:cookie('_fbc')}:{mc:0}}
  return {track:track,ctx:ctx,consented:function(){return state===true}};
})();
