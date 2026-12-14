// Google AdSense (Auto ads) for viewers without Premium.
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
  premium().then(function(p){
    if(p)return;
    active=true;
    var s=document.createElement('script');
    s.async=true;s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+CLIENT;
    document.head.appendChild(s);
  });
  return {active:function(){return active}};
})();
