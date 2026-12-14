// Google AdSense (Auto ads) for free viewers.
// Loads Google's ad script only when ALL of these hold:
//  - the viewer chose "Accept all" in the consent banner (assets/consent.js),
//  - the viewer is not Premium (/api/me; the bw_premium cookie is HttpOnly, so we ask the server),
//  - the page opted in with <script src="/assets/adsense.js" defer></script>.
// Pages without that tag (checkout, Premium/login, cancel, legal pages) never load ads.
(function(){
  var CLIENT='ca-pub-2272299323344536',loaded=false;
  function premium(){
    if(window.BW&&BW.membership)return BW.membership().then(function(){return BW.isPremium()},function(){return false});
    return fetch('/api/me',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():{}})
      .then(function(d){return !!d.premium},function(){return false});
  }
  function load(){
    if(loaded)return;
    if(!(window.BWConsent&&BWConsent.ads()===true))return;
    loaded=true;
    premium().then(function(p){
      if(p)return;
      var s=document.createElement('script');
      s.async=true;s.crossOrigin='anonymous';
      s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+CLIENT;
      document.head.appendChild(s);
    });
  }
  if(window.BWConsent)BWConsent.on(function(c){if(c.ads)load()});
  load();
})();
