// Account button on every page (top right) and a "My account" link in the footer.
// Shows "Sign in", the coin balance or "Premium", so buyers see at once that their coins
// arrived. Uses BW.membership() where assets/catalog.js is loaded (it fires "bw:member"
// whenever the wallet changes), otherwise asks /api/me itself.
(function(){
  var css=document.createElement('style');
  css.textContent='.acct-chip{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:5px 13px 5px 9px;border-radius:999px;border:1px solid var(--grain,#2a2a2d);color:var(--paper,#f3efe8);text-decoration:none;font-size:13.5px;font-weight:600;white-space:nowrap;background:transparent}'
    +'.acct-chip:hover{border-color:var(--bucket,#e0a84a)}'
    +'.acct-chip svg{width:17px;height:17px;flex:none}'
    +'.acct-chip .coin-dot{width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe7a3,#d99a2b 70%);flex:none}'
    +'.acct-chip.premium{border-color:var(--bucket,#e0a84a);color:var(--bucket,#e0a84a)}'
    +'@media (max-width:560px){.acct-chip .lbl-long{display:none}.acct-chip{padding:5px 10px 5px 8px}}'
    +'@media (max-width:480px){.acct-chip.anon .lbl{display:none}.acct-chip.anon{padding:5px 8px}}';
  document.head.appendChild(css);

  var PERSON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
  var chip=null;
  function mount(){
    var spot=document.querySelector('header.top .end')||document.querySelector('#top .navlinks');
    if(spot&&!location.pathname.match(/^\/account/)){
      chip=document.createElement('a');chip.className='acct-chip';chip.href='/account';
      chip.setAttribute('aria-label','My account');chip.classList.add('anon');
      chip.innerHTML=PERSON+'<span class="lbl">Sign in</span>';
      spot.insertBefore(chip,spot.firstChild);
    }
    var legal=document.querySelector('footer nav[aria-label="Legal"]')||document.querySelector('footer nav:last-of-type');
    if(legal&&!legal.querySelector('a[href="/account"]')){
      var a=document.createElement('a');a.href='/account';a.textContent='My account';
      legal.insertBefore(a,legal.firstChild);
    }
  }
  function show(m){
    if(!chip||!m)return;
    var lbl=chip.querySelector('.lbl');chip.classList.toggle('premium',!!m.premium);chip.classList.toggle('anon',!m.premium&&!(m.member||m.coins>0));
    if(m.premium){chip.innerHTML=PERSON+'<span class="lbl">Premium</span>';return}
    if(m.member||m.coins>0){chip.innerHTML='<span class="coin-dot" aria-hidden="true"></span><span class="lbl">'+(m.coins|0)+'<span class="lbl-long"> coins</span></span>';chip.setAttribute('aria-label','My account: '+(m.coins|0)+' coins');return}
    if(lbl)lbl.textContent='Sign in';
  }
  function load(){
    if(window.BW&&BW.membership){BW.membership().then(show);return}
    var h={};try{var t=JSON.parse(localStorage.getItem('bw-session'));if(t)h.Authorization='Bearer '+t}catch(e){}
    new Promise(function(go){if(window.BWCalm)BWCalm(go);else go()}).then(function(){return fetch('/api/me',{credentials:'same-origin',headers:h})}).then(function(r){return r.ok?r.json():{}}).then(function(d){
      try{if(d&&typeof d.token==='string')localStorage.setItem('bw-session',JSON.stringify(d.token))}catch(e){}
      show(d);
    }).catch(function(){});
  }
  document.addEventListener('bw:member',function(e){show(e.detail)});
  function start(){mount();load()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
