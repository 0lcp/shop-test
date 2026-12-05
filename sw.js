/* يخزّن ملفات النظام ليشتغل بدون إنترنت */
var CACHE='shop-v2';
var LOCAL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
var CDN=[
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jsbarcode/3.11.6/JsBarcode.all.min.js',
  'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js'
];

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(LOCAL.concat(CDN).map(function(u){
      return fetch(u,{mode:'cors',cache:'reload'}).then(function(r){if(r&&r.ok)return c.put(u,r);}).catch(function(){});
    }));
  }).then(function(){return self.skipWaiting();}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var url=req.url;
  /* مكتبات خارجية بنسخة ثابتة: من الكاش أولاً */
  if(CDN.indexOf(url)!==-1){
    e.respondWith(caches.match(url).then(function(hit){
      return hit||fetch(req).then(function(r){var cp=r.clone();caches.open(CACHE).then(function(c){c.put(url,cp);});return r;});
    }));
    return;
  }
  /* ملفات الموقع نفسه: من الإنترنت أولاً (حتى تنزل التحديثات تلقائياً) وإذا انقطع النت من الكاش */
  if(new URL(url).origin===self.location.origin){
    e.respondWith(fetch(req).then(function(r){
      if(r&&r.ok){var cp=r.clone();caches.open(CACHE).then(function(c){c.put(req,cp);});}
      return r;
    }).catch(function(){
      return caches.match(req,{ignoreSearch:true}).then(function(hit){return hit||caches.match('index.html');});
    }));
  }
  /* أي شي ثاني (طلبات Firebase) يمر بدون تدخل */
});
