/* ملف العيلة — service worker */
var CACHE="family-v3";
var ASSETS=["./","./index.html","./app.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable-512.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS).catch(function(){return c.add("./index.html");});}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return k===CACHE?null:caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET") return;
  var u=new URL(r.url);
  if(u.origin!==self.location.origin) return;
  if(r.mode==="navigate"){
    e.respondWith(fetch(r).then(function(res){var c=res.clone();caches.open(CACHE).then(function(x){x.put("./index.html",c);});return res;})
      .catch(function(){return caches.match("./index.html");}));
    return;
  }
  e.respondWith(caches.match(r).then(function(hit){return hit||fetch(r).then(function(res){
    if(res&&res.status===200&&res.type==="basic"){var c=res.clone();caches.open(CACHE).then(function(x){x.put(r,c);});}
    return res;}).catch(function(){return caches.match("./index.html");});}));
});
