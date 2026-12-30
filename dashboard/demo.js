// Demo: does the server's job inside the visitor's browser. Nothing here can reach the real website.
(()=>{
const K='bw-demo-',C='bw-demo',at=p=>new URL(p,document.baseURI).href;
const get=k=>{try{return JSON.parse(localStorage.getItem(K+k))}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem(K+k,JSON.stringify(v))}catch{throw Error('This browser has no room left for the demo. Choose Start again to clear it.')}};
const store=()=>{if(!('caches'in window)||!navigator.serviceWorker)throw Error('This browser window cannot show previews or added photos. Try an ordinary window, not a private one.');return caches.open(C)};
const T={webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',mp4:'video/mp4'};
const media=()=>[...(get('added')||[]),...window.DEMO_MEDIA].filter(m=>!(get('gone')||[]).includes(m.name));
const keep=(kind,site)=>{let H=[{id:String(Date.now()),time:Date.now(),kind,site},...(get('history')||[])].slice(0,15);put('history',H)};
const list=()=>(get('history')||[]).map(({id,time,kind})=>({id,time,kind}));
const pages=async(dir,files)=>{const c=await store();for(const r of await c.keys())if(r.url.startsWith(at(dir+'/')))await c.delete(r);
  for(const[n,t]of Object.entries(files))await c.put(at(dir+'/'+n),new Response(t.replace(/(["'(])assets\//g,'$1../assets/'),{headers:{'Content-Type':'text/html; charset=utf-8'}}))};
const ready=navigator.serviceWorker?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(async r=>{if(navigator.serviceWorker.controller)return;const w=new Promise(f=>navigator.serviceWorker.addEventListener('controllerchange',f,{once:true}));r.active.postMessage('claim');await Promise.race([w,new Promise(f=>setTimeout(f,2500))])}).catch(()=>{}):Promise.resolve();
window.DEMO={
async reset(){for(const k of Object.keys(localStorage))if(k.startsWith('bw-'))localStorage.removeItem(k);try{await caches.delete(C)}catch{}location.hash='';location.reload()},
async api(path,body){
  if(path==='start'){await ready;const p=get('published'),s=get('site');return{site:s,media:media(),history:list(),published:p,same:!!p&&p.json===JSON.stringify(s),live:at('../')}}
  if(path==='save'){const old=get('site'),h=get('history')||[];if(old&&(!h[0]||Date.now()-h[0].time>6e5))keep('saved',old);put('site',body);return{ok:true}}
  if(path==='snapshot'){keep('kept',get('site'));return{history:list()}}
  if(path.startsWith('history/')){const x=(get('history')||[]).find(h=>h.id===path.slice(8));if(!x)throw Error('That version is no longer there.');return x.site}
  if(path.startsWith('upload')){const name=new URLSearchParams(path.split('?')[1]).get('name'),i=name.lastIndexOf('.'),ext=name.slice(i+1).toLowerCase();
    if(!T[ext])throw Error('Use a JPG, PNG, WebP or GIF photo, or an MP4 film.');if(body.size>2e7)throw Error('That file is too big for the demo. The limit is 20 MB.');
    const c=await store(),stem=name.slice(0,i).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'file',has=n=>[...(get('added')||[]),...window.DEMO_MEDIA].some(m=>m.name===n);let f=stem+'.'+ext,n=2;while(has(f))f=`${stem}-${n++}.${ext}`;
    await c.put(at('assets/'+f),new Response(body,{headers:{'Content-Type':T[ext]}}));put('added',[{name:f,size:body.size,time:Date.now()/1000},...(get('added')||[])]);return{name:f,media:media()}}
  if(path==='remove'){put('gone',[...(get('gone')||[]),body.name]);return{media:media()}}
  if(path==='preview'){await pages('preview',body.files);return{ok:true}}
  if(path==='publish'){await pages('live',body.files);const s=get('site'),p={time:Date.now(),json:JSON.stringify(s)};put('published',p);keep('published',s);return{time:p.time,changed:true,live:at('live/index.html'),history:list()}}
  throw Error('That is not part of the demo.')}
};
})();
