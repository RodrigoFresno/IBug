var CACHE='ibug-v18';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var url=new URL(e.request.url);
  if(url.pathname.endsWith('.mp3'))return; /* audio bypasses SW */
  e.respondWith(caches.match(e.request).then(function(hit){
    var net=fetch(e.request).then(function(res){
      if(res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
      return res;
    }).catch(function(){return hit});
    return hit||net;
  }));
});
