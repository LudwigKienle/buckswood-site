// Google AdSense fixed banners (no Auto ads) for viewers without Premium.
// Loads Google's ad script only when:
//  - the viewer is not Premium (/api/me; the bw_premium cookie is HttpOnly, so we ask the server),
//  - the page opted in with <script src="/assets/adsense.js" defer></script>.
// Pages without that tag (checkout, Premium/login, cancel, legal pages) never load ads.
// Consent: Google's own certified consent message (see assets/consent.js) shows with
// this script in the EEA/UK/CH and controls whether ads may be personalised.
window.BWAds=(function(){
  var CLIENT='ca-pub-2272299323344536',active=false;
  function premium(){
    if(window.BW&&BW.membership)return BW.membership().then(function(){return BW.isPremium()},function(){return false});
    return fetch('/api/me',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():{}})
      .then(function(d){return !!d.premium},function(){return false});
  }
  // No Auto ads anywhere (no anchor bars, no full-screen vignettes, no side rails):
  // the script loads without ?client=, so Google only fills the fixed banners below.
  // Video ads between episodes come from the IMA SDK in watch.html.
  premium().then(function(p){
    if(p)return;
    active=true;
    var s=document.createElement('script');
    s.async=true;s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    document.head.appendChild(s);
    fillSlots();
  });
  // Fixed banners: <div class="ad-slot" data-ad-slot="…"></div> stays empty (and hidden by
  // CSS) for Premium; for everyone else it gets a responsive AdSense display unit.
  // Pages mark a paywall with <body class="paywall"> (watch.html): no banner is requested then;
  // BWAds.refill() fills it once a free or unlocked episode shows.
  function fillSlots(){
    if(!active||document.body.classList.contains('paywall'))return;
    var slots=document.querySelectorAll('.ad-slot[data-ad-slot]');
    for(var i=0;i<slots.length;i++){
      var d=slots[i];if(d.firstChild)continue;
      var ins=document.createElement('ins');
      ins.className='adsbygoogle';ins.style.display='block';
      ins.setAttribute('data-ad-client',CLIENT);ins.setAttribute('data-ad-slot',d.getAttribute('data-ad-slot'));
      ins.setAttribute('data-ad-format','auto');ins.setAttribute('data-full-width-responsive','true');
      d.appendChild(ins);d.classList.add('on');
      try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}
    }
  }
  return {active:function(){return active},refill:fillSlots};
})();
