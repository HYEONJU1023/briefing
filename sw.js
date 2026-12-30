// 한 번 열어 본 화면은 인터넷이 없어도 보이게 저장해 둔다. 새 자료가 있으면 항상 새것을 먼저 쓴다.
const CACHE='briefing-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const key=new URL(e.request.url);key.search='';
 if(key.origin!==location.origin)return;   // 동기화(api.github.com)는 저장해 두지 않고 항상 직접 주고받는다
 e.respondWith(fetch(e.request).then(r=>{
  if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(key.href,copy))}
  return r;
 }).catch(()=>caches.match(key.href)));
});
