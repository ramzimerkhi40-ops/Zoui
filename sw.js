/* مدينة زوي: حفظ مؤقت لصور الخريطة التي شاهدتها حتى تظهر أسرع */
const DAY=864e5, PREFIX='zoui-tiles-', NAME=()=>PREFIX+Math.floor(Date.now()/(7*DAY)), MAX=1500;
let puts=0;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==NAME())await caches.delete(k);
  await self.clients.claim();
})()));
async function trim(c){const keys=await c.keys();for(const k of keys.slice(0,Math.max(0,keys.length-MAX)))await c.delete(k)}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.hostname!=='server.arcgisonline.com'||!u.pathname.includes('/MapServer/tile/'))return;
  e.respondWith((async()=>{
    let c;try{c=await caches.open(NAME());const hit=await c.match(r.url);if(hit)return hit}catch(_){}
    const res=await fetch(r);
    if(c&&res.ok&&res.type==='cors'){
      const copy=res.clone();
      e.waitUntil((async()=>{try{await c.put(r.url,copy);if(++puts%100===0){await trim(c);for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==NAME())await caches.delete(k)}}catch(_){}})());
    }
    return res;
  })());
});
