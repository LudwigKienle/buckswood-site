// "Get the Android app" card, only for visitors on an Android phone or tablet.
// It sits in the page, never over it: home page under the featured series, series and genre
// pages above the questions, player page below the Premium box. It stays away from the paywall
// (body.paywall), because purchases on the website carry no Google Play fee.
// Not shown in the installed web app. Closing it keeps it away for 60 days (this browser only).
// No iPhone version until the iOS app is in the App Store.
(function(){
  var KEY='bw-app-hint',DAYS=60,ua=navigator.userAgent;
  if(!/Android/i.test(ua)||/\bSilk\b|\bAFT[A-Z]/.test(ua))return; // Fire tablets and TVs have no Google Play
  if(window.Capacitor||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches))return;
  try{if(Date.now()-(+localStorage.getItem(KEY)||0)<DAYS*864e5)return}catch(e){}

  // The referrer shows up in the Play Console (acquisition reports): which page brought the install.
  function link(place){
    return 'https://play.google.com/store/apps/details?id=art.buckswood.app&referrer='
      +encodeURIComponent('utm_source=buckswood.art&utm_medium=website&utm_campaign=app_hint&utm_content='+place);
  }
  function mount(){
    var place,spot;
    if((spot=document.querySelector('main.watch .more')))place='watch';
    else if((spot=document.getElementById('ranked'))){place='home';spot=spot.closest('.row')}
    else if((spot=document.getElementById('faq'))){place=/^\/genre\//.test(location.pathname)?'genre':'series';spot=spot.closest('.row')}
    if(!spot)return;
    var css=document.createElement('style');
    css.textContent='.app-hint{display:flex;align-items:center;gap:12px;margin-top:28px;padding:14px 6px 14px 14px;border-radius:16px;background:var(--film);border:1px solid var(--grain);max-width:560px}'
      +'.app-hint img{width:46px;height:46px;border-radius:11px;flex:none}'
      +'.app-hint p{flex:1;min-width:0;margin:0;font-size:13px;line-height:1.35;color:var(--ash)}'
      +'.app-hint b{display:block;font-size:15px;font-weight:600;letter-spacing:-.015em;color:var(--paper)}'
      +'.app-hint .btn{flex:none;min-height:44px}'
      +'.app-hint .app-x{flex:none;width:36px;height:44px;padding:0;border:0;background:none;color:var(--ash);font-size:22px;line-height:1;cursor:pointer}'
      +'@media (max-width:380px){.app-hint img{display:none}}'
      +'body.paywall .app-hint{display:none}';
    document.head.appendChild(css);
    var box=document.createElement('aside');box.className='app-hint';box.setAttribute('aria-label','Android app');
    box.innerHTML='<img src="/assets/icons/icon-192.png" alt="" width="46" height="46">'
      +'<p><b>Buckswood app</b>Free on Google Play. Sign in to use your coins and Premium.</p>'
      +'<a class="btn btn-spot btn-sm" rel="noopener" aria-label="Get the Buckswood app on Google Play">Get app</a>'
      +'<button class="app-x" type="button" aria-label="Close">×</button>';
    box.querySelector('a').href=link(place);
    box.querySelector('button').addEventListener('click',function(){
      try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}
      box.remove();
    });
    spot.parentNode.insertBefore(box,spot);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
