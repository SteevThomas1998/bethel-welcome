// Demo only: shows previews and photos that this visitor added, from their own browser
const C='bw-demo';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='claim')e.waitUntil(self.clients.claim())});
const part=async(r,req)=>{const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range')||'');if(!m)return r;const b=await r.blob(),a=+m[1],z=Math.min(m[2]?+m[2]:b.size-1,b.size-1);return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':r.headers.get('Content-Type'),'Content-Range':`bytes ${a}-${z}/${b.size}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),s=self.registration.scope;if(e.request.method!=='GET'||!u.href.startsWith(s))return;
  let p=u.pathname.slice(new URL(s).pathname.length);const page=/^(preview|live)\//.test(p);if(!page&&!p.startsWith('assets/'))return;if(p.endsWith('/'))p+='index.html';
  e.respondWith(caches.open(C).then(c=>c.match(s+p)).then(r=>r?part(r,e.request):page?new Response('<!DOCTYPE html><meta charset="utf-8"><title>Demo</title><p style="font:18px sans-serif;padding:40px">This demo page is not here any more. Go back to the dashboard and choose Preview.</p>',{status:404,headers:{'Content-Type':'text/html; charset=utf-8'}}):fetch(e.request)))});
