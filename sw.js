/* iBug service worker v30.
   The old worker was cache-first for everything, so the first
   entry after every publish still ran the PREVIOUS version
   (stale-while-revalidate only fixed the entry after that) —
   that is how a fixed black band "came back" on the phone.
   Now navigations/HTML are NETWORK-FIRST with revalidation
   (cache is only the offline fallback), assets are
   cache-first (v30), audio bypasses the worker, and when
   this worker replaces an older one it reloads its pages once
   so an old home-screen shortcut can never keep showing a
   stale build.
   v30: assets are CACHE-FIRST. The old stale-while-revalidate
   refetched and re-cached every asset (megabytes of sprite
   sheets) on every entry, competing with the game itself —
   part of the "internet discada" slowness on both phones.
   Assets only change with a version bump, and the bump renames
   the cache, so cache-first can never serve a stale asset
   beside a fresh page. */
var CACHE='ibug-v30';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    var hadOld=ks.some(function(k){return k!==CACHE});
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))
      .then(function(){return self.clients.claim()})
      .then(function(){
        if(!hadOld)return; /* first install: never reload */
        return self.clients.matchAll({type:'window'}).then(function(cs){
          return Promise.all(cs.map(function(c){
            try{return c.navigate(c.url).catch(function(){})}catch(err){return null}
          }));
        });
      });
  }));
});
self.addEventListener('fetch',function(e){
  var url=new URL(e.request.url);
  if(url.pathname.endsWith('.mp3'))return; /* audio bypasses SW */
  var isPage=e.request.mode==='navigate'||
    url.pathname.endsWith('/')||url.pathname.endsWith('.html');
  if(isPage){
    /* network-first, revalidating past the HTTP cache
       (GitHub Pages serves max-age=600, which alone could
       keep a stale index for ten minutes) */
    e.respondWith(
      fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'})
        .then(function(res){
          if(res.ok){var copy=res.clone();
            caches.open(CACHE).then(function(c){c.put(e.request,copy)});}
          return res;
        })
        .catch(function(){return caches.match(e.request)})
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(function(hit){
    if(hit)return hit; /* cache-first: no refetch per entry */
    return fetch(e.request).then(function(res){
      if(res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
      return res;
    });
  }));
});
