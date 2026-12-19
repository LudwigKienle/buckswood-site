// Google AdSense (Auto ads + fixed banners) for viewers without Premium.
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
  // The player page gets no Auto ads (no anchor bar over the player, no full-screen
  // vignettes): there the script loads without ?client=, so only the fixed banner
  // below the episode list is filled. Its video ads come from the IMA SDK in watch.html.
  var PLAYER=/^\/watch(\.html)?\/?$/.test(location.pathname);
  premium().then(function(p){
    if(p)return;
    active=true;
    var s=document.createElement('script');
    s.async=true;s.crossOrigin='anonymous';
    s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'+(PLAYER?'':'?client='+CLIENT);
    document.head.appendChild(s);
    fillSlots();
    if(!PLAYER)noVignetteToPlayer();
  });
  // A click on "Play" should start the episode, not a full-screen ad first:
  // links to the player never trigger vignettes (data-google-vignette="false").
  function noVignetteToPlayer(){
    function mark(root){
      var links=(root.querySelectorAll?root:document).querySelectorAll('a[href*="watch"]');
      for(var i=0;i<links.length;i++)links[i].setAttribute('data-google-vignette','false');
      if(root.matches&&root.matches('a[href*="watch"]'))root.setAttribute('data-google-vignette','false');
    }
    mark(document);
    if(window.MutationObserver)new MutationObserver(function(list){
      list.forEach(function(m){
        if(m.type==='attributes')return mark(m.target);
        m.addedNodes.forEach(function(n){if(n.nodeType===1)mark(n)});
      });
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  }
  // Fixed banners: <div class="ad-slot" data-ad-slot="…"></div> stays empty (and hidden by
  // CSS) for Premium; for everyone else it gets a responsive AdSense display unit.
  function fillSlots(){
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
  return {active:function(){return active}};
})();
