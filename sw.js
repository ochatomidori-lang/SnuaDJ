(function offlineWorker(build,cdn) {
    const base=self.registration.scope,prefix='snua-dj:'+base+':',cacheKey=prefix+build;
    const urls=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'].map(path=>new URL(path,base).href);
    self.addEventListener('install',event=>event.waitUntil((async()=>{
      const cache=await caches.open(cacheKey);
      await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
      const page=await cache.match(urls[0],{ignoreVary:true});
      if(!page) throw new Error('App shell not cached');
      if(page.redirected) await cache.put(urls[0],new Response(await page.text(),{headers:{'Content-Type':'text/html; charset=utf-8'}}));
      // The interface also has complete inline styles, so a CDN outage cannot block installation.
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
      try {
        const r=await fetch(cdn,{signal:controller.signal,credentials:'omit'});
        if(r.ok) await cache.put(cdn,r);
      } catch {} finally {clearTimeout(timer);}
      await self.skipWaiting();
    })()));
    self.addEventListener('activate',event=>event.waitUntil((async()=>{
      const names=await caches.keys();
      await Promise.all(names.filter(name=>name.startsWith(prefix)&&name!==cacheKey).map(name=>caches.delete(name)));
      await self.clients.claim();
    })()));
    self.addEventListener('fetch',event=>{
      const request=event.request;
      if(request.method!=='GET') return;
      const url=new URL(request.url);url.search='';url.hash='';
      const key=url.href===base?urls[0]:url.href;
      if(key!==cdn&&!urls.includes(key)) return;
      event.respondWith((async()=>{
        const cache=await caches.open(cacheKey);
        const hit=await cache.match(key,{ignoreVary:true});
        if(hit) return hit;
        if(key===cdn) return new Response('',{headers:{'Content-Type':'application/javascript'}});
        const fresh=await fetch(request);
        if(fresh.ok) await cache.put(key,fresh.clone());
        return fresh;
      })());
    });
  })(1798181405953,"https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4");
