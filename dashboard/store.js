// The site being edited, with undo, autosave and calls to the local server
export const S={site:null,media:[],history:[],published:null,live:'',demo:!!window.DEMO,page:null,sel:null,dev:'d',undo:[],redo:[],status:'Saved'};
const subs=new Set();export const on=f=>subs.add(f),emit=t=>subs.forEach(f=>f(t));
export async function api(path,body,type){if(window.DEMO)return window.DEMO.api(path,body);let r;try{r=await fetch('api/'+path,{method:body===undefined?'GET':'POST',headers:{'X-Key':window.KEY,...(type?{'Content-Type':type}:{})},body:body===undefined?undefined:body instanceof Blob?body:JSON.stringify(body)})}catch{throw Error('The editor has stopped. Start it again, then reload this page.')}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Something went wrong. Try again.');return j}
let last='',timer=0,saving=null;const say=t=>{if(S.status!==t){S.status=t;emit('status')}};
export const adopt=site=>{S.site=site;last=JSON.stringify(site);S.undo=[];S.redo=[]};
// Is what we have now the same as what was last published?
export const isLive=()=>S.pub===last;export const markLive=()=>{S.pub=last;emit('status');emit('change')};
async function push(){clearTimeout(timer);timer=0;const j=last;say('Saving…');try{await(saving=api('save',S.site));say(timer||j!==last?'Saving…':'Saved')}catch(e){say('Not saved');emit({error:e.message});timer=setTimeout(push,5000)}finally{saving=null}}
export const queue=()=>{clearTimeout(timer);timer=setTimeout(push,600);say('Saving…')};
export async function flush(){if(saving)await saving.catch(()=>{});if(timer)await push();if(S.status==='Not saved')throw Error('Your changes could not be saved, so nothing else was done.')}
export function commit(label){const now=JSON.stringify(S.site);if(now===last)return false;S.undo.push({label,json:last});if(S.undo.length>120)S.undo.shift();S.redo=[];last=now;queue();emit('change');return true}
function step(a,b){const e=a.pop();if(!e)return;b.push({label:e.label,json:last});last=e.json;const id=S.page?.id;S.site=JSON.parse(e.json);S.page=S.site.pages.find(p=>p.id===id)||S.site.pages[0];queue();emit('change');emit('jump');return e.label}
export const undo=()=>step(S.undo,S.redo),redo=()=>step(S.redo,S.undo);
addEventListener('beforeunload',e=>{if(S.status!=='Saved')e.preventDefault()});
