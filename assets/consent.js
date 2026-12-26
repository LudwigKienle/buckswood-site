// Consent for ads is handled by Google's certified consent message (AdSense →
// Privacy & messaging → European regulations, published for buckswood.art). It
// appears in the EEA, the UK and Switzerland as soon as Google's ad script loads
// (assets/adsense.js, only for viewers without Premium) and passes the choice to
// AdSense and the IMA SDK through the IAB TCF consent string. Without consent,
// Google serves no personalised ads.
// "Cookie settings" links (data-consent) reopen Google's message so the viewer can
// change or withdraw consent. On pages that do not load ads (legal pages, Premium)
// the link goes to the home page, which loads the ad script and opens the message.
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
(function(){
  if(window.BWMeta)return;
  var s=document.createElement('script');s.src='/assets/meta-pixel.js';s.async=true;
  document.head.appendChild(s);
})();
// Google Analytics: loads itself only with consent (see assets/ga.js).
(function(){
  if(window.BWGa)return;
  var s=document.createElement('script');s.src='/assets/ga.js';s.async=true;
  document.head.appendChild(s);
})();

// Vercel Web Analytics: cookieless page-view counting (no cookies, no
// cross-site tracking, IP is not stored), loaded on every page without consent.
// See Datenschutz section 3a.
(function(){
  if(window.va||location.hostname==='localhost')return;
  window.va=function(){(window.vaq=window.vaq||[]).push(arguments)};
  var s=document.createElement('script');s.src='/_vercel/insights/script.js';s.defer=true;
  document.head.appendChild(s);
})();
