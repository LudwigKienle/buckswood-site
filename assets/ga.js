// Google Analytics 4 (property "Buckswood Studios (buckswood.art)", 571406716) – loaded by assets/consent.js on every page.
// Loads Google's script only with consent, by the same rules as assets/meta-pixel.js:
//  - Outside the EEA, the UK and Switzerland (/api/geo, by the viewer's IP country) it runs without asking.
//  - Inside, Google's consent message (TCF, see consent.js) must say the viewer accepted storage (purpose 1),
//    content measurement (8) and audience statistics (9), for Google (vendor 755).
//  - Pages without Google's ad script (Premium, legal pages) reuse the last answer from this browser.
// Withdrawing consent stops the measurement at once and deletes the _ga cookies.
// Measurement only: no ad cookies, no Google signals, no ad personalisation. Emails, session tokens and
// Stripe checkout IDs never reach Google (cleanUrl, and only the listed event fields are sent).
// Events come from BW.track (assets/catalog.js) and are renamed below; numbers show up in the ELAT intranet.
window.BWGa=(function(){
  var ID='G-JZ8ZVDL8WE',KEY='bw-ga-consent';
  var live=/(^|\.)buckswood\.art$/.test(location.hostname); // no numbers from previews or localhost
  var state=null,loaded=false,queue=[];
  var NAMES={ViewContent:'episode_start',EpisodeCompleted:'episode_complete',EpisodeLocked:'paywall_view',UnlockContent:'episode_unlock',
    InitiateCheckout:'begin_checkout',Purchase:'purchase',CompleteRegistration:'login',Lead:'sign_in_link',
    StoryChatOffer:'story_chat_offer',StoryChatStart:'story_chat_start',AdReward:'ad_reward'};
  function stored(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function store(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  // Keep the path, the episode and campaign tags; drop everything else (session_id, login, #s=token …).
  function cleanUrl(u){
    try{
      var x=new URL(u),keep=new URLSearchParams();
      x.searchParams.forEach(function(v,k){if(/^(ep|s|utm_[a-z]+|gclid)$/.test(k))keep.set(k,v.slice(0,100))});
      var q=keep.toString();return x.origin+x.pathname+(q?'?'+q:'');
    }catch(e){return location.origin+location.pathname}
  }
  // Same payment, same number (Google drops doubles by it), but the checkout ID itself stays here.
  function hash(t){
    t=String(t);var a=2166136261,b=5381;
    for(var i=0;i<t.length;i++){a=Math.imul(a^t.charCodeAt(i),16777619);b=Math.imul(b,33)^t.charCodeAt(i)}
    return 'bw-'+(a>>>0).toString(36)+(b>>>0).toString(36);
  }
  function gtag(){window.dataLayer.push(arguments)}
  function load(){
    if(loaded)return;loaded=true;
    window.dataLayer=window.dataLayer||[];
    gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
    gtag('js',new Date());
    var ref=document.referrer,cfg={page_location:cleanUrl(location.href),allow_google_signals:false,allow_ad_personalization_signals:false};
    if(ref){var own=/^https:\/\/([\w-]+\.)*buckswood\.art\//.test(ref);cfg.page_referrer=own?cleanUrl(ref):cleanUrl(ref).replace(/^(https?:\/\/[^\/]+).*/,'$1/')} // other sites: host only, a Stripe path holds the checkout ID
    if(/^https:\/\/([\w-]+\.)*stripe\.com(\/|$)/.test(ref))cfg.ignore_referrer=true; // back from paying is not a new source
    gtag('config',ID,cfg);
    var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+ID;
    document.head.appendChild(s);
    queue.forEach(function(a){send(a[0],a[1],a[2])});queue=[];
  }
  function dropCookies(){
    document.cookie.split(';').forEach(function(c){
      var n=c.split('=')[0].trim();if(!/^_ga(_|$)/.test(n))return;
      ['','; domain=.buckswood.art','; domain='+location.hostname].forEach(function(d){document.cookie=n+'=; path=/; max-age=0'+d});
    });
  }
  function set(v){
    store(v?'1':'0');window['ga-disable-'+ID]=!v;
    if(v){state=true;load()}else{state=false;queue=[];dropCookies()}
  }
  function fromTcf(d){
    if(!d||(d.eventStatus!=='tcloaded'&&d.eventStatus!=='useractioncomplete'))return;
    if(d.gdprApplies===false){set(true);return}
    var p=(d.purpose&&d.purpose.consents)||{},g=(d.vendor&&d.vendor.consents)||{};
    set(!!(p[1]&&p[8]&&p[9]&&g[755]));
  }
  if(live){
    // Google's ad script brings __tcfapi a moment after the page loads; wait up to 15 s.
    var tries=0;
    (function watch(){
      if(typeof window.__tcfapi==='function'){try{__tcfapi('addEventListener',2,function(d,ok){if(ok)fromTcf(d)})}catch(e){}return}
      if(++tries<30)setTimeout(watch,500);
    })();
    if(stored()==='1'){state=true;load()}
    else{
      if(stored()==='0')state=false;
      try{fetch('/api/geo',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(g){if(g&&g.consent===false)set(true)}).catch(function(){})}catch(e){}
    }
  }else state=false;

  function send(name,p,id){
    var n=NAMES[name];if(!n)return; // Subscribe is left out: the same payment already arrives as Purchase
    p=p||{};
    var o={},item=(p.content_ids||[])[0];
    if(p.content_category)o.series=p.content_category;
    if(p.episode)o.episode=p.episode;
    if(p.coins!==undefined)o.coins=p.coins;
    if(name==='CompleteRegistration')o.method='email_link';
    if(item){
      o.item_id=item;o.item_name=p.content_name;
      if(n==='purchase'||n==='begin_checkout')o.items=[{item_id:item,item_name:p.content_name,price:p.value,quantity:1}];
    }
    if(p.value!==undefined&&p.currency){o.value=p.value;o.currency=p.currency}
    if(n==='purchase'&&id)o.transaction_id=hash(id);
    gtag('event',n,o);
  }
  function track(name,params,id){
    if(state===false)return;
    if(loaded)send(name,params,id);else queue.push([name,params,id]);
  }
  return {track:track,consented:function(){return state===true}};
})();
