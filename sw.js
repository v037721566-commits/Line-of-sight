const CACHE='line-of-sight-v13';
const LOCAL_FILES=['./','./index.html','./manifest.json','./icon.svg'];
const CDN_FILES=[
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/3.9.1/chart.min.js'
];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(LOCAL_FILES);
    await Promise.allSettled(CDN_FILES.map(url=>cache.add(url)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
/* 有網路時優先抓最新版並更新快取；沒網路才用快取（離線可用）。
   地圖圖磚與高程 API 只會快取曾經成功載入過的內容。 */
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(
    fetch(e.request).then(res=>{
      if(res && (res.ok || res.type==='opaque')){
        const copy=res.clone();
        caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});
      }
      return res;
    }).catch(async()=>{
      const cached=await caches.match(e.request,{ignoreSearch:true});
      if(cached)return cached;
      if(e.request.mode==='navigate')return caches.match('./index.html');
      throw new Error('Offline and not cached');
    })
  );
});
