// "Watch an ad, get coins": Google rewarded ads (Google Publisher Tag, Ad Manager).
// BWReward.offer(el, {done}) puts the button into el. It appears only once Google really has
// an ad ready, so nobody presses it for nothing; without an ad, for Premium members or after
// the daily limit el stays hidden, and also while when() (optional) says no.
// done(answer) runs after the coins arrived.
// Google's rules for rewarded ads: the viewer chooses the ad, the button says what to do and
// what it brings, the ad can be closed, and coins are worth nothing outside this site.
window.BWReward=(function(){
  // Ad unit in Google Ad Manager (network 23410586336). Empty = feature off.
  var AD_UNIT='/23410586336/buckswood-rewarded';
  var RETRY=60000; // ask again this long after Google had no ad
  var MIN=5500;    // the server counts an ad after five seconds at the earliest
  var offers=[],state='idle',slot=null,ready=null,ticket='',startedAt=0,granted=false,claim=null,wired=false,emptyAt=0;

  var css=document.createElement('style');
  css.textContent='.reward[hidden]{display:none}.reward button{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;border:1px solid var(--bucket);border-radius:14px;padding:12px 16px;background:rgba(12,12,13,.75);color:var(--paper);font:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer}'
    +'.reward button:disabled{opacity:.6;cursor:default}.reward small{display:block;font-size:12.5px;font-weight:500;opacity:.75;margin-top:2px}.reward .plus{white-space:nowrap;color:var(--bucket)}'
    +'.reward .err{margin:6px 0 0;font-size:13px;color:var(--bucket)}.reward .err:empty{display:none}';
  document.head.appendChild(css);

  function allowed(){return !!AD_UNIT&&!!window.BW&&!BW.isPremium()&&BW.canBuy()&&BW.adsLeft()>0}
  function draw(){
    offers.forEach(function(o){
      o.el.hidden=!(state==='showing'||(state==='ready'&&allowed()&&(!o.when||o.when())));
      var left=BW.adsLeft();
      o.btn.disabled=state!=='ready';
      o.btn.querySelector('small').textContent=left+' of '+BW.ADS_PER_DAY+' ads left today';
    });
  }
  function error(msg){offers.forEach(function(o){o.err.textContent=msg||''})}

  function load(){
    if(state!=='idle'||!allowed()||Date.now()-emptyAt<RETRY)return;
    state='loading';
    window.googletag=window.googletag||{cmd:[]};
    if(!wired){
      wired=true;
      var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';
      s.src='https://securepubads.g.doubleclick.net/tag/js/gpt.js';
      s.onerror=function(){state='off';draw()}; // ad blocker
      document.head.appendChild(s);
      googletag.cmd.push(wire);
    }
    googletag.cmd.push(request);
  }
  function wire(){
    var p=googletag.pubads();
    p.addEventListener('rewardedSlotReady',function(e){if(e.slot!==slot)return;ready=e;state='ready';draw()});
    p.addEventListener('slotRenderEnded',function(e){if(e.slot===slot&&e.isEmpty){emptyAt=Date.now();reset()}});
    p.addEventListener('rewardedSlotGranted',function(e){if(e.slot===slot&&!granted){granted=true;claim=collect(ticket)}});
    p.addEventListener('rewardedSlotClosed',function(e){if(e.slot===slot)closed()});
    googletag.enableServices();
  }
  function request(){
    slot=googletag.defineOutOfPageSlot(AD_UNIT,googletag.enums.OutOfPageFormat.REWARDED);
    if(!slot){state='off';draw();return} // page or device does not support rewarded ads
    slot.addService(googletag.pubads());
    googletag.display(slot);
  }
  function reset(){
    if(slot)googletag.destroySlots([slot]);
    slot=null;ready=null;ticket='';granted=false;claim=null;state='idle';
    draw();
  }
  function collect(t){
    return new Promise(function(res){setTimeout(res,Math.max(0,MIN-(Date.now()-startedAt)))})
      .then(function(){return BW.adReward(t)});
  }

  function start(){
    if(state!=='ready')return;
    state='showing';error('');draw();
    // The ticket first: if the server says no, the viewer does not sit through an ad for nothing.
    BW.adReward().then(function(d){
      if(!d.ticket){state='ready';draw();error(d.error);return}
      ticket=d.ticket;startedAt=Date.now();
      // An open dialog lies above everything, also above the ad.
      document.querySelectorAll('dialog[open]').forEach(function(x){x.close()});
      ready.makeRewardedVisible();
    });
  }
  function closed(){
    var c=claim;
    reset();
    if(!c){load();return} // closed early: no coins
    c.then(function(d){
      if(d.ok){try{BW.track('AdReward',{coins:d.added})}catch(e){}}
      else error(d.error);
      offers=offers.filter(function(o){return o.el.isConnected}); // old story-chat cards are gone
      offers.forEach(function(o){if(o.done)o.done(d)});
      load();
    });
  }

  document.addEventListener('bw:member',function(){draw()});
  return {
    offer:function(el,opt){
      var o=offers.filter(function(x){return x.el===el})[0];
      if(!o){
        el.classList.add('reward');
        el.innerHTML='<button type="button"><span>Watch a video ad<small></small></span><span class="plus"></span></button><p class="err" role="status"></p>';
        o={el:el,btn:el.querySelector('button'),err:el.querySelector('.err')};
        o.btn.querySelector('.plus').textContent='+'+BW.AD_COINS+' coins';
        o.btn.addEventListener('click',start);
        offers.push(o);
      }
      o.done=opt&&opt.done;o.when=opt&&opt.when;
      draw();
      BW.membership().then(load);
    }
  };
})();
