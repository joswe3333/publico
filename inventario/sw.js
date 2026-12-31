// Guarda la app para que abra sin internet. (Inventario) Los datos los maneja Firebase.
const C='inventario-v5';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const LIBS=['fonts.googleapis.com','fonts.gstatic.com','cdnjs.cloudflare.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.origin===location.origin){
    if(e.request.mode==='navigate'){
      // La página se pide fresca, pero si internet demora más de 1,5 s se abre con la copia guardada
      // y la nueva queda lista para la próxima vez.
      const K=new URL('./',self.registration.scope).href;
      const net=fetch(e.request.url,{cache:'no-cache',credentials:'same-origin'}).then(async r=>{if(r.ok){const c=await caches.open(C);await c.put(K,r.clone())}return r});
      e.waitUntil(net.catch(()=>{}));
      e.respondWith((async()=>{const old=await caches.match(K);if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),1500))])})());
      return;
    }
    e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
  }else if(LIBS.includes(u.hostname)||(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'))){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(e.request,cp));return res})));
  }
});
// Avisos: muestra la notificación del pedido y al tocarla abre Kaizen en Pedidos.
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(self.registration.showNotification(d.title||'Kaizen',{body:d.body||'Hay un pedido nuevo.',tag:d.tag||'pedido',icon:'icon-192.png',badge:'icon-192.png',vibrate:[200,100,200]}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async a=>{
    const c=a.find(x=>x.url.startsWith(self.registration.scope));
    if(c){try{await c.focus();c.postMessage('ped');return}catch(x){}}
    return self.clients.openWindow('./?t=ped')}));
});
