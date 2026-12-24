/* مدينة زوي: حفظ مؤقت لصور الخريطة وملفات اللعبة */
const DAY=864e5, PREFIX='zoui-tiles-', NAME=()=>PREFIX+Math.floor(Date.now()/(7*DAY)), MAX=1500;
const SHELL='zoui-shell-v1';
let puts=0;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==NAME())await caches.delete(k);
  await self.clients.claim();
})()));
async function trim(c){const keys=await c.keys();for(const k of keys.slice(0,Math.max(0,keys.length-MAX)))await c.delete(k)}
async function save(key,res){try{await (await caches.open(SHELL)).put(key,res)}catch(_){}}

/* مكتبات بإصدار ثابت: من الهاتف أولاً */
async function lib(e){
  const url=e.request.url;
  try{const hit=await caches.match(url);if(hit)return hit}catch(_){}
  try{const res=await fetch(url,{mode:'cors',credentials:'omit'});
    if(res.ok){e.waitUntil(save(url,res.clone()));return res}}catch(_){}
  return fetch(e.request);
}
/* ملفات اللعبة: من الشبكة أولاً حتى تصل التحديثات، ومن الهاتف عند انقطاعها */
async function game(e){
  const r=e.request;
  try{const res=await fetch(r);
    if(res.status===200)e.waitUntil(save(r,res.clone()));
    return res;
  }catch(err){
    const hit=await caches.match(r,{ignoreSearch:r.mode==='navigate'});
    if(hit)return hit;throw err;
  }
}
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||r.headers.has('range'))return;
  if(u.hostname==='cdnjs.cloudflare.com'||(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')))return e.respondWith(lib(e));
  if(u.origin===self.location.origin)return e.respondWith(game(e));
  if(u.hostname!=='server.arcgisonline.com'||!u.pathname.includes('/MapServer/tile/'))return;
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
