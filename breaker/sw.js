const C='breaker-r3-72e50b214408', A='breaker-assets';
const FILES=['./','index.html','manifest.webmanifest','icon-7aac2616-180.png','icon-7aac2616-192.png','icon-7aac2616-512.png'];
const ASSETS=[];
let filling=null;
function fill(){ if(filling) return filling; filling=caches.open(A).then(async c=>{
  const have=new Set((await c.keys()).map(r=>new URL(r.url).pathname.split('/').pop()));
  const want=new Set(ASSETS.map(a=>a.split('/').pop()));
  for(const r of await c.keys()) if(!want.has(new URL(r.url).pathname.split('/').pop())) await c.delete(r);   // 옛 파일 정리
  const todo=ASSETS.filter(a=>!have.has(a.split('/').pop()));
  const run=async()=>{ while(todo.length){ const a=todo.shift(); try{ const r=await fetch(a); if(r.ok) await c.put(a,r); }catch(e){} } };
  await Promise.all([run(),run(),run(),run()]);
}).finally(()=>{ filling=null; }); return filling; }
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k!==A).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('message',e=>{ if(e.data==='fill') e.waitUntil(fill()); });
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  if(new URL(e.request.url).pathname.includes('/a/')){   // 나눈 파일: 저장본 먼저
    e.respondWith(caches.open(A).then(async c=>{ const hit=await c.match(e.request,{ignoreSearch:true}); if(hit) return hit;
      const r=await fetch(e.request); if(r.ok) c.put(e.request,r.clone()); return r; }));
    return;
  }
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request,{ignoreSearch:true});
    const nav=e.request.mode==='navigate';   // 417 게임 화면 = 아이패드가 들고 있는 옛 파일(약 10분) 대신 늘 사이트에 물어봄(바뀐 게 없으면 짧은 답만)
    const net=fetch(nav?e.request.url:e.request,nav?{cache:'no-cache'}:undefined).then(r=>{if(r.ok) c.put(e.request,r.clone());return r;}).catch(()=>hit);
    if(nav) return net.then(r=>r||hit);   // 게임 화면: 인터넷 되면 항상 새 버전, 안 되면 저장본
    return hit||net;
  }));
});
