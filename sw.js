// Zorgt dat de app snel en ook zonder internet opent, en toont pushmeldingen bij belangrijke updates
const CACHE='uren-v3';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./icon-180.png'])).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// alleen echte antwoorden van de app bewaren, nooit een doorverwijzing naar het inlogscherm
const bewaarbaar=res=>res&&res.ok&&!res.redirected&&res.type==='basic';
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // de planneromgeving en de demo zijn eigen pagina's: daar niet de app laten zien
  if(u.origin===location.origin&&/\/(planner|demo)(\/|$)/.test(u.pathname))return;
  if(u.origin===location.origin){
    // controle op een nieuwe versie (?chk=) altijd via internet
    if(u.searchParams.has('chk')){e.respondWith(fetch(r));return}
    // eerst de bewaarde versie (snel opstarten), en op de achtergrond de nieuwste ophalen voor de volgende keer
    const sleutel=r.mode==='navigate'?'./index.html':r;
    e.respondWith(caches.open(CACHE).then(c=>c.match(sleutel).then(m=>{
      const vers=fetch(r).then(res=>{if(bewaarbaar(res))c.put(sleutel,res.clone());return res});
      if(m){e.waitUntil(vers.catch(()=>{}));return m}
      return vers.catch(()=>c.match('./index.html'))})));
    return;
  }
  if(/(^|\.)cdnjs\.cloudflare\.com$|^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    // Excel-bibliotheek en lettertypen: één keer ophalen, daarna uit het geheugen
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})));
  }
});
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
