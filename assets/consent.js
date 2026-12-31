// Consent for ads is handled by Google's certified consent message (AdSense →
// Privacy & messaging → European regulations, published for buckswood.art). It
// appears in the EEA, the UK and Switzerland as soon as Google's ad script loads
// (assets/adsense.js, only for viewers without Premium) and passes the choice to
// AdSense and the IMA SDK through the IAB TCF consent string. Without consent,
// Google serves no personalised ads.
// "Cookie settings" links (data-consent) reopen Google's message so the viewer can
// change or withdraw consent. On pages that do not load ads (legal pages, Premium)
// the link goes to the home page, which loads the ad script and opens the message.
// Brake against endless reloading: on 26.12.2026 one device reloaded /account about three times
// a second all night (74,000 page views, each with server calls and a Meta event). After 10 page
// loads within 10 seconds, BWCalm(fn) waits 4 seconds before it runs fn; the next reload cancels
// the wait, so nothing is sent. A viewer who stays on the page only gets everything a bit later.
window.BWCalm = (function(){
  var KEY='bw-loads',LOADS=10,WITHIN=10000,WAIT=4000,busy=false;
  try{
    var now=Date.now(),t=JSON.parse(localStorage.getItem(KEY));
    t=(Array.isArray(t)?t:[]).filter(function(x){return x<=now&&now-x<WITHIN}).slice(1-LOADS);
    t.push(now);localStorage.setItem(KEY,JSON.stringify(t));
    if(t.length>=LOADS){busy=true;setTimeout(function(){busy=false},WAIT)}
  }catch(e){}
  return function(fn){if(busy)setTimeout(fn,WAIT);else fn()};
})();
window.BWConsent = (function(){
  window.googlefc = window.googlefc || {};
  googlefc.callbackQueue = googlefc.callbackQueue || [];
  function showGoogle(){
    googlefc.callbackQueue.push(function(){
      try{googlefc.showRevocationMessage()}catch(e){}
    });
  }
  function open(){
    if(window.BWAds&&BWAds.active())showGoogle();
    else location.href='/#cookie-settings';
  }
  function init(){
    document.querySelectorAll('[data-consent]').forEach(function(a){
      a.addEventListener('click',function(e){e.preventDefault();open()});
    });
    if(location.hash==='#cookie-settings')showGoogle();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  return {
    // Google's consent message decides; ad requests carry the viewer's choice.
    ads:function(){return true},
    open:open,
    on:function(){}
  };
})();
// Meta Pixel: loads itself only with consent (see assets/meta-pixel.js).
BWCalm(function(){
  if(window.BWMeta)return;
  var s=document.createElement('script');s.src='/assets/meta-pixel.js';s.async=true;
  document.head.appendChild(s);
});
// Google Analytics: loads itself only with consent (see assets/ga.js).
BWCalm(function(){
  if(window.BWGa)return;
  var s=document.createElement('script');s.src='/assets/ga.js';s.async=true;
  document.head.appendChild(s);
});

// Vercel Web Analytics: cookieless page-view counting (no cookies, no
// cross-site tracking, IP is not stored), loaded on every page without consent.
// See Datenschutz section 3a.
BWCalm(function(){
  if(window.va||location.hostname==='localhost')return;
  window.va=function(){(window.vaq=window.vaq||[]).push(arguments)};
  var s=document.createElement('script');s.src='/_vercel/insights/script.js';s.defer=true;
  document.head.appendChild(s);
});
