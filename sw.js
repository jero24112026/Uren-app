// Zorgt dat de app ook zonder internet opent, en toont pushmeldingen bij belangrijke updates
const CACHE='uren-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./icon-180.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    // eerst internet (zodat updates binnenkomen), anders de bewaarde versie
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
    return;
  }
  if(/(^|\.)cdnjs\.cloudflare\.com$|^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    // Excel-bibliotheek en lettertypen: één keer ophalen, daarna uit het geheugen
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res})));
  }
});
// pushmelding binnen: laten zien
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={tekst:e.data?e.data.text():''}}
  const titel=d.titel||'JobTijd',opties={body:d.tekst||'Er is nieuws in JobTijd.',icon:'./icon-192.png',badge:'./icon-192.png',tag:d.tag||'jobtijd',renotify:true,data:{url:d.url||'./'}};
  e.waitUntil(self.registration.showNotification(titel,opties));
});
// tik op de melding: open de app (of breng hem naar voren)
self.addEventListener('notificationclick',e=>{
  e.notification.close();const doel=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if(w.url.startsWith(self.registration.scope)&&'focus' in w){w.focus();if('navigate' in w)w.navigate(doel).catch(()=>{});return}}return clients.openWindow(doel)}));
});
