// The drag-and-drop page editor
import {S,on,commit,undo,redo,isLive} from './store.js';
import {WIDGETS,SECTION,COLUMN,ADV,BOX,I,esc,uid,defOf,nameOf,make,col,sec,inner,DEFS} from './widgets.js';
import {cssOf,ctx,nodeHtml,headerHtml,footerHtml,siteData,walk,fontsUrl,styleControls} from './render.js';
import {h,ib,control,cleanHtml,richDo,RICH} from './controls.js';
import {blocks,extra} from './seed.js';
import {ui} from './app.js';
let root,frame,cv,win,panel,tree,mode='add',tab='c',hover=null,editing=null,drag=null,treeOpen=false,ready=null;const cache=new Map(),gOpen={},tOpen={};
/* Simple view shows the few settings most people need. Full view shows everything. */
let full=localStorage.getItem('bw-full')==='1';
const setFull=v=>{full=v;localStorage.setItem('bw-full',v?'1':'0');tab='c';if(!v){treeOpen=false;if(S.dev==='t')S.dev='d';if(S.sel)S.sel=aim(S.sel)}frame.parentElement.dataset.dev=S.dev;bar();drawPanel();drawTree();fit();overlay()};
const HS=[['clamp(24px,2.2vw,30px)','Small'],['','Normal'],['clamp(36px,4vw,56px)','Large'],['clamp(42px,5.6vw,78px)','Huge']],TS=[['16px','Small'],['','Normal'],['21px','Large'],['25px','Huge']];
const size=o=>({k:'fs',l:'Size',t:'steps',o});
const QUICK={heading:['al',size(HS),'c'],quote:['al',size(HS),'c'],text:['al',size(TS),'c'],list:[size(TS),'c'],button:['al'],card:['al'],person:['al'],image:['ar','pos'],section:['bgc',{k:'p',l:'Space above and below',t:'space'},'photo','side'],header:['bgc'],footer:['bgc']};
const TUCK={heading:['tag','href'],button:['newtab','pray'],film:['src','phone','start'],video:['title'],form:['subject','done'],header:['menu','stick'],section:['full','ribbon','dove','over'],map:['z'],faq:['cols'],image:['href','alt']};
const COMMON=['heading','text','image','button','video','quote','next','events'];
// In the simple view, clicking a column or inner columns selects the whole section instead
const aim=id=>{if(full||!id)return id;const f=find(id);return f&&(f.n.type==='column'||f.n.inner)?path(id)[0].id:id};
const env={tied:{},open:{}};Object.defineProperties(env,Object.fromEntries(['palette','pick','alt','setAlt','links','ask'].map(k=>[k,{get:()=>ui[k]}])));
const T=()=>S.page.tree;
export function find(id){if(id==='header'||id==='footer')return{n:S.site[id],p:null,l:null,i:0};let r=null;walk(T(),(n,p,i,l)=>{if(n.id===id)r={n,p,l,i}});return r}
const path=id=>{const out=[];let f=find(id);while(f){out.unshift(f.n);f=f.p&&find(f.p.id)}return out};
const el=id=>cv.querySelector(`[data-n="${id}"]`);
const inside=(n,id)=>{let y=n.id===id;if(n.kids)walk(n.kids,x=>{if(x.id===id)y=true});return y};
const reId=n=>{n=structuredClone(n);const go=x=>{x.id=uid();if(x.a)delete x.a.anchor;x.kids?.forEach(go)};go(n);return n};
/* ---- drawing the page ---- */
export function draw(){
  if(!cv||!S.page)return;const c=ctx(S.site,S.page,true);c.fn=win.BWSite;const data=siteData(S.site),dj=JSON.stringify(data),pg=cv.getElementById('page');
  cv.getElementById('dyn').textContent=cssOf(S.site,S.page);const f=fontsUrl(S.site.settings),fl=cv.getElementById('fonts');if(fl.href!==f)fl.href=f;
  if(!pg.firstChild){pg.innerHTML=DEFS+'<div data-k="header"></div><main id="main"></main><div class="add-zone"><button type="button" data-add="1">Add a section</button><button type="button" data-blocks="1">Ready-made sections</button></div><div data-k="footer"></div>';cache.clear()}
  const part=(key,html,put)=>{if(cache.get(key)===html+dj)return;cache.set(key,html+dj);const t=cv.createElement('template');t.innerHTML=html;const e=t.content;const els=[...e.children];put(e);els.forEach(x=>win.BWSite.init(x.parentNode||x,data,true))};
  part('header',headerHtml(c),e=>pg.querySelector('[data-k=header]').replaceChildren(e));part('footer',footerHtml(c),e=>pg.querySelector('[data-k=footer]').replaceChildren(e));
  const main=pg.querySelector('main'),ids=new Set(T().map(n=>n.id));[...main.children].forEach(e=>{if(!ids.has(e.dataset.n)){cache.delete(e.dataset.n);e.remove()}});
  T().forEach((n,i)=>{let e=main.querySelector(`:scope>[data-n="${n.id}"]`);const html=nodeHtml(n,c,T()[i-1]);
    if(!e||cache.get(n.id)!==html+dj){const t=cv.createElement('template');t.innerHTML=html;const x=t.content.firstElementChild;if(e)e.replaceWith(x);else main.append(x);e=x;cache.set(n.id,html+dj);const w=cv.createElement('div');e.replaceWith(w);w.append(e);win.BWSite.init(w,data,true);w.replaceWith(e)}
    if(main.children[i]!==e)main.insertBefore(e,main.children[i]||null)});
  overlay()}
/* ---- outlines and handles ---- */
const at=e=>{const r=e.getBoundingClientRect();return{x:r.left+win.scrollX,y:r.top+win.scrollY,w:r.width,h:r.height}};
const px=(e,r)=>{e.style.cssText+=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;return e};
export function overlay(){
  if(!cv||sizing)return;
  const ov=cv.getElementById('ov'),out=[],D=(c,k)=>{const e=cv.createElement('div');e.className=c;if(k)e.append(k);return e};
  if(drag){if(drag.to?.line)out.push(px(D('line'),drag.to.line));if(drag.to?.box)out.push(px(D('into'),drag.to.box));ov.replaceChildren(...out);return}
  const kind=n=>n.type==='section'&&!n.inner?'section':n.type==='column'?'column':'';
  if(hover&&hover!==S.sel&&!editing){const f=find(hover),e=f&&el(hover);if(e){const b=px(D('bx hov '+kind(f.n)),at(e)),t=D('tag',nameOf(f.n));t.style.top=at(e).y>30?'-23px':'0';b.append(t);out.push(b)}}
  const s=S.sel&&find(S.sel),e=s&&el(S.sel);
  if(e){const r=at(e),b=px(D('bx sel '+kind(s.n)),r);
    {const fixed=!s.l,tb=D('tb');tb.style.cssText=`left:0;top:${r.y>42?-37:2}px`;const B=(i,l,f)=>{const x=cv.createElement('button');x.type='button';x.innerHTML=I[i];x.title=l;x.setAttribute('aria-label',l);x.onmousedown=ev=>ev.preventDefault();x.onclick=ev=>{ev.stopPropagation();if(editing)stopEdit();f()};return x};
      const hd=cv.createElement('button');hd.type='button';hd.className='hd';hd.innerHTML=(fixed?'':I.move)+esc(nameOf(s.n));hd.title=fixed?nameOf(s.n):'Drag to move';if(!fixed)hd.onpointerdown=ev=>start(ev,{move:s.n},hd,true);tb.append(hd);
      if(s.p&&full)tb.append(B('back','Select what it is in',()=>select(s.p.id)));if(!fixed){const U=B('up','Move up',()=>nudge(s.n.id,-1)),N=B('down','Move down',()=>nudge(s.n.id,1));U.disabled=s.i===0;N.disabled=s.i===s.l.length-1;tb.append(U,N,B('copy','Make a copy',()=>dup(s.n.id)),B('bin','Delete',()=>del(s.n.id)))}
      if(editing?.rich)RICH.forEach(([c,l,x],i)=>{const q=cv.createElement('button');q.type='button';q.title=l;q.setAttribute('aria-label',l);q.className=i?'':'cut';q.innerHTML=x||I[c==='link'?'links':'list'];q.onmousedown=ev=>ev.preventDefault();q.onclick=()=>{editing.busy=true;richDo(cv,c,env).finally(()=>{if(editing)editing.busy=false})};tb.append(q)});b.append(tb)}
    out.push(b)}
  const secId=[hover,S.sel].map(x=>x&&path(x)[0]).find(n=>n&&n.type==='section');
  if(secId&&!editing){const i=T().indexOf(secId),x=el(secId.id);if(x){const r=at(x);[[r.y,i],[r.y+r.h,i+1]].forEach(([y,k])=>{const p=cv.createElement('button');p.type='button';p.className='plus';p.innerHTML=I.plus+'<span>Add a section here</span>';p.style.top=Math.max(16,y)+'px';p.onclick=ev=>{ev.stopPropagation();addSection(k)};out.push(p)})}}
  const row=[S.sel,hover].map(x=>x&&path(x).filter(n=>n.type==='section').pop()).find(Boolean);
  if(row&&row.kids.length>1&&!editing){const C=row.kids.map(k=>el(k.id)).filter(Boolean).map(at);for(let i=0;i<C.length-1;i++){const a=C[i],b=C[i+1];if(Math.abs(a.y-b.y)>4||b.x<a.x)continue;const z=D('rz');z.style.cssText=`left:${(a.x+a.w+b.x)/2}px;top:${a.y}px;height:${Math.max(a.h,b.h)}px`;z.title='Drag to change the column widths';z.onpointerdown=ev=>resize(ev,row,i,z);out.push(z)}}
  ov.replaceChildren(...out)}
/* ---- choosing ---- */
export function select(id,o={}){if(editing&&!o.keep)stopEdit();S.sel=id;hover=null;if(id){mode='edit';if(o.tab)tab=o.tab;if(o.scroll){const e=el(id);if(e){const r=e.getBoundingClientRect();if(r.top<0||r.top>win.innerHeight-120)win.scrollBy({top:r.top-90,behavior:'smooth'})}}}else if(mode==='edit')mode='add';drawPanel();drawTree();overlay()}
/* ---- changing the structure ---- */
const touch=(l)=>{commit(l);draw();drawTree()};
export function del(id){const f=find(id);if(!f?.l)return;if(f.n.type==='column'&&f.l.length===1)return del(f.p.id);f.l.splice(f.i,1);if(f.n.type==='column')balance(f.p);S.sel=null;hover=null;mode='add';touch('Delete '+nameOf(f.n).toLowerCase());drawPanel();ui.toast(nameOf(f.n)+' deleted','Undo',()=>undo())}
export function dup(id){const f=find(id);if(!f?.l)return;const n=reId(f.n);f.l.splice(f.i+1,0,n);if(n.type==='column')balance(f.p);touch('Duplicate '+nameOf(n).toLowerCase());select(n.id,{scroll:true})}
const balance=s=>s.kids.forEach(k=>k.s.d.w=+(100/s.kids.length).toFixed(2)+'%');
export function nudge(id,d){const f=find(id);if(!f?.l||!f.l[f.i+d])return;f.l.splice(f.i,1);f.l.splice(f.i+d,0,f.n);touch('Move '+nameOf(f.n).toLowerCase());drawPanel();select(id,{scroll:true})}
const LAY=[[100],[50,50],[33.33,66.67],[66.67,33.33],[33.33,33.33,33.34],[25,50,25],[25,25,25,25],[20,20,20,20,20]];
const layBtn=(w,f)=>h('button',{type:'button',class:'lay','aria-label':w.map(x=>Math.round(x)+'%').join(', '),title:w.map(x=>Math.round(x)+'%').join(' / '),onclick:()=>f(w)},w.map(x=>h('i',{style:`flex:${x}`})));
async function addSection(i=T().length){const w=await ui.choose('Choose the columns',ok=>h('div',{class:'lays'},LAY.map(x=>layBtn(x,ok))));if(!w)return;const n=sec(w.map(x=>col(x)));T().splice(i,0,n);touch('Add a section');select(n.id,{scroll:true})}
export function insertBlock(node,i=T().length){const n=reId(node);T().splice(i,0,n);touch('Add '+nameOf(n).toLowerCase());select(n.id,{scroll:true})}
const fresh=t=>t==='section'?inner([col(50),col(50)]):make(t);
function quickAdd(t){const n=fresh(t),p=S.sel?path(S.sel):[];const c=[...p].reverse().find(x=>x.type==='column'),lone=p.length>3&&t==='section';
  if(c&&!lone){const k=p[p.indexOf(c)+1];c.kids.splice(k?c.kids.indexOf(k)+1:c.kids.length,0,n)}else if(lone)p[1].kids.push(n);else{const s=sec([col(100,[n])]);const i=p[0]?T().indexOf(p[0])+1:T().length;T().splice(i<1?T().length:i,0,s)}
  touch('Add '+nameOf(n).toLowerCase());select(n.id,{scroll:true});choosePhoto(n)}
// An empty photo opens the photo picker straight away
async function choosePhoto(n){if(n.type!=='image'||n.p.src)return;const f=await ui.pick('');if(f){n.p.src=f;touch('Choose a photo');drawPanel()}}
/* ---- copy and paste ---- */
const clip=(k,v)=>{if(v===undefined)try{return JSON.parse(localStorage.getItem('bw-'+k))}catch{return null}localStorage.setItem('bw-'+k,JSON.stringify(v))};
export function copy(id=S.sel){const f=id&&find(id);if(!f?.l)return;clip('node',f.n);clip('style',{type:f.n.type,s:f.n.s});ui.toast(nameOf(f.n)+' copied')}
export function paste(){const c=clip('node');if(!c||!defOf(c))return;const n=reId(c),p=S.sel?path(S.sel):[];
  if(n.type==='section'&&!n.inner){const i=p[0]?T().indexOf(p[0])+1:0;T().splice(i||T().length,0,n)}
  else if(n.type==='column'){const s=[...p].reverse().find(x=>x.type==='section');if(s){s.kids.push(n);balance(s)}else T().push(sec([n]))}
  else{const q=[...p].reverse().find(x=>x.type==='column');if(q&&!(n.type==='section'&&p.indexOf(q)>1)){const k=p[p.indexOf(q)+1];q.kids.splice(k?q.kids.indexOf(k)+1:q.kids.length,0,n)}else T().push(sec([col(100,[n])]))}
  touch('Paste '+nameOf(n).toLowerCase());select(n.id,{scroll:true})}
export function pasteStyle(id=S.sel){const c=clip('style'),f=id&&find(id);if(!c||!f)return;const ok=new Set(styleControls(f.n).map(x=>x.k));for(const d of['d','t','m']){const w=f.n.s[d].w;f.n.s[d]=Object.fromEntries(Object.entries(structuredClone(c.s[d]||{})).filter(([k])=>ok.has(k)&&k!=='w'));if(w)f.n.s[d].w=w}touch('Paste style');drawPanel()}
const saveBlock=async id=>{const f=find(id),name=await ui.ask({title:'Save as a ready-made section',label:'Name',value:nameOf(f.n),ok:'Save'});if(!name)return;const n=structuredClone(f.n);S.site.templates.push({id:uid(),name,node:n.type==='section'&&!n.inner?n:sec([n.type==='column'?n:col(100,[n])])});commit('Save a ready-made section');ui.toast('Saved. Find it under Sections.')};
/* ---- dragging ---- */
const scale=()=>frame.getBoundingClientRect().width/frame.offsetWidth;
function start(ev,what,src,inCanvas,click){
  if(ev.button)return;if(!inCanvas||src.closest?.('#ov'))ev.preventDefault();const x0=ev.clientX,y0=ev.clientY,view=inCanvas?win:window;let on=false,p={x:0,y:0},raf=0,ghost;
  const pt=e=>{const r=frame.getBoundingClientRect(),k=scale();return inCanvas?{x:e.clientX,y:e.clientY,px:r.left+e.clientX*k,py:r.top+e.clientY*k}:{x:(e.clientX-r.left)/k,y:(e.clientY-r.top)/k,px:e.clientX,py:e.clientY}};
  const tick=()=>{if(!on)return;const H=win.innerHeight,s=p.y<70?-Math.min(18,(70-p.y)/3):p.y>H-70?Math.min(18,(p.y-H+70)/3):0;if(s&&p.x>0&&p.x<win.innerWidth){win.scrollBy(0,s);locate()}raf=requestAnimationFrame(tick)};
  const locate=()=>{drag.to=target(p.x,p.y,drag);overlay()};
  const mv=e=>{if(!on){if(Math.hypot(e.clientX-x0,e.clientY-y0)<6)return;on=true;hold();stopEdit();drag={...what};document.body.classList.add('dragging');ghost=h('div',{class:'dragchip'},what.label||nameOf(what.move));document.body.append(ghost);tick()}
    e.preventDefault();p=pt(e);ghost.style.transform=`translate(${p.px+12}px,${p.py+10}px)`;locate()};
  const end=(e,ok)=>{view.removeEventListener('pointermove',mv,true);view.removeEventListener('pointerup',up,true);view.removeEventListener('pointercancel',no,true);removeEventListener('keydown',esck,true);cancelAnimationFrame(raf);
    if(!on){if(ok&&click)click();return}const d=drag;drag=null;ghost.remove();document.body.classList.remove('dragging');suppress=Date.now();if(ok&&d.to)drop(d);else overlay()};
  const up=e=>end(e,true),no=e=>end(e,false),esck=e=>{if(e.key==='Escape'&&on){e.stopPropagation();end(e,false)}};
  const hold=()=>{try{src.setPointerCapture(ev.pointerId)}catch{}};if(src!==cv?.documentElement)hold(); // on the page itself, wait until it is a drag, so that clicks still land
  view.addEventListener('pointermove',mv,true);view.addEventListener('pointerup',up,true);view.addEventListener('pointercancel',no,true);addEventListener('keydown',esck,true)}
let suppress=0,sizing=false;
function target(x,y,d){
  if(x<0||x>win.innerWidth||y<0||y>win.innerHeight)return null;const sy=win.scrollY,Y=y+sy,mine=d.move,type=mine?.type||d.type;
  const between=()=>{const E=T().map(n=>el(n.id)).filter(Boolean).map(at);let i=E.filter(r=>r.y+r.h/2<Y).length;const top=E[i]?E[i].y:E.length?E.at(-1).y+E.at(-1).h:at(cv.querySelector('main')).y;return{list:T(),i,line:{x:0,y:top-3,w:win.innerWidth,h:6}}};
  if(d.block||(type==='section'&&mine&&!mine.inner))return between();
  const els=cv.elementsFromPoint(x,y).filter(e=>!e.closest('#ov'));
  if(type==='column'){const r=els.map(e=>e.closest('.row')).find(Boolean),s=r&&find(r.parentElement.dataset.n)?.n;if(!s||inside(mine,s.id))return null;const K=s.kids.map(k=>at(el(k.id))),X=x+win.scrollX,flat=K.length<2||Math.abs(K[0].y-K[1].y)<4;const i=K.filter(k=>flat?k.x+k.w/2<X:k.y+k.h/2<Y).length,k=K[i],l=K.at(-1);return{list:s.kids,own:s,i,line:flat?{x:(k?k.x:l.x+l.w)-3,y:(k||l).y,w:6,h:(k||l).h}:{x:l.x,y:(k?k.y:l.y+l.h)-3,w:l.w,h:6}}}
  let c=els.map(e=>e.closest('.col')).find(Boolean);while(c&&((mine&&inside(mine,c.dataset.n))||(type==='section'&&path(c.dataset.n).length>2)))c=c.parentElement.closest('.col');
  if(!c)return{...between(),wrap:true};
  const n=find(c.dataset.n).n,row=n.p.side,K=n.kids.map(k=>el(k.id)).filter(Boolean).map(at),r=at(c),X=x+win.scrollX;if(!K.length)return{list:n.kids,i:0,box:r};
  const i=K.filter(k=>row?(k.y+k.h<Y||(k.y<=Y&&k.x+k.w/2<X)):k.y+k.h/2<Y).length,k=K[i],q=K[i-1];
  return{list:n.kids,i,line:row?{x:(k?k.x-5:q.x+q.w+3),y:(k||q).y,w:5,h:(k||q).h}:{x:r.x,y:k?(q?(q.y+q.h+k.y)/2:k.y)-3:q.y+q.h+2,w:r.w,h:6}}}
function drop(d){
  let{list,i,wrap,own}=d.to,n=d.move||(d.block?reId(d.block):fresh(d.type)),lab='Add ';
  if(d.move){lab='Move ';const f=find(n.id);if(f.l===list){if(i===f.i||i===f.i+1)return select(n.id);if(f.i<i)i--}f.l.splice(f.i,1);if(n.type==='column'&&f.p!==own){if(f.p.kids.length)balance(f.p);else{const q=find(f.p.id);q.l.splice(q.i,1)}}}
  if(wrap)n=sec([col(100,[n])]);list.splice(i,0,n);if(own&&d.move&&n.type==='column'&&Math.abs(own.kids.reduce((a,k)=>a+parseFloat(k.s.d.w||0),0)-100)>1)balance(own);
  const t=wrap?n.kids[0].kids[0]:n;touch(lab+nameOf(t).toLowerCase());select(t.id);if(!d.move)choosePhoto(t)}
function resize(ev,s,i,z){ev.preventDefault();ev.stopPropagation();const a=s.kids[i],b=s.kids[i+1],dev=S.dev,wd=k=>parseFloat(k.s[dev].w??k.s.d.w)||100/s.kids.length,A=wd(a),Bw=wd(b),W=at(el(s.id).querySelector(':scope>.row')).w,x0=ev.clientX,tip=cv.createElement('b');sizing=true;z.append(tip);z.setPointerCapture(ev.pointerId);
  z.onpointermove=e=>{const d=Math.max(5-A,Math.min(Bw-5,(e.clientX-x0)/W*100)),r=e.shiftKey?1:.5,v=Math.round((A+d)/r)*r;a.s[dev].w=+v.toFixed(2)+'%';b.s[dev].w=+(A+Bw-v).toFixed(2)+'%';tip.textContent=`${Math.round(v)}% | ${Math.round(A+Bw-v)}%`;cv.getElementById('dyn').textContent=cssOf(S.site,S.page);const p=at(el(a.id)),q=at(el(b.id));z.style.left=(p.x+p.w+q.x)/2+'px'};
  z.onpointerup=z.onpointercancel=()=>{sizing=false;z.onpointermove=z.onpointerup=z.onpointercancel=null;suppress=Date.now();touch('Change column widths');drawPanel()}}
/* ---- typing on the page ---- */
const setPath=(o,k,v)=>{const q=k.split('.'),l=q.pop();q.reduce((a,x)=>a[x],o)[l]=v};
function edit(e,id,ev){const n=find(id).n,rich=e.dataset.rich,k=rich||e.dataset.edit;editing={e,n,k,rich,was:JSON.stringify(n.p)};if(rich)e.contentEditable='true';else{e.contentEditable='plaintext-only';if(e.contentEditable!=='plaintext-only')e.contentEditable='true'}
  e.focus();if(ev){const q=cv.caretPositionFromPoint?.(ev.clientX,ev.clientY),r=q?null:cv.caretRangeFromPoint?.(ev.clientX,ev.clientY),nd=q?q.offsetNode:r?.startContainer;if(nd&&e.contains(nd))cv.getSelection().collapse(nd,q?q.offset:r.startOffset)}
  e.oninput=()=>{const v=rich?cleanHtml(e.innerHTML):e.textContent;setPath(n.p,k,v);const F=panel.querySelector(`[data-k="${k}"]`),i=F?.querySelector(rich?'.rich':'input,textarea');if(i)rich?i.innerHTML=v:i.value=v;overlay()};e.onblur=()=>setTimeout(()=>{if(editing?.e===e&&!editing.busy&&cv.activeElement!==e)stopEdit()},0);
  e.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Escape'||(ev.key==='Enter'&&!rich)){ev.preventDefault();stopEdit()}if((ev.metaKey||ev.ctrlKey)&&ev.key==='s')ev.preventDefault()};e.onpaste=ev=>{ev.preventDefault();cv.execCommand('insertText',false,ev.clipboardData.getData('text/plain'))};overlay()}
function stopEdit(){if(!editing)return;const{e,n,k,rich}=editing;editing=null;setPath(n.p,k,rich?cleanHtml(e.innerHTML):e.textContent);e.oninput=e.onblur=e.onkeydown=e.onpaste=null;e.removeAttribute('contenteditable');cache.delete(path(n.id)[0]?.id);commit('Edit text');draw();if(!panel.contains(document.activeElement))drawPanel()}
/* ---- canvas events ---- */
function wire(){
  const nid=e=>e.target.closest?.('[data-n]')?.dataset.n;
  cv.addEventListener('pointermove',e=>{if(drag||editing||e.buttons)return;const x=e.target.closest('#ov')?hover:aim(nid(e))||null;if(x!==hover){hover=x;overlay()}});
  cv.documentElement.addEventListener('pointerleave',()=>{if(!drag&&hover){hover=null;overlay()}});
  cv.addEventListener('pointerdown',e=>{if(e.target.closest('#ov,.add-zone')||editing?.e.contains(e.target))return;ui.closeMenu();const id=aim(nid(e)),f=id&&find(id);if(f?.l&&e.pointerType!=='touch')start(e,{move:f.n},cv.documentElement,true)});
  cv.addEventListener('click',e=>{if(e.target.closest('#ov'))return;if(editing?.e.contains(e.target)){if(e.target.closest('a,button,summary'))e.preventDefault();return}
    const z=e.target.closest('.add-zone button');if(z){z.dataset.add?addSection():setMode('blocks');return}
    const pick=e.target.closest('.pick button,[role=tab]');e.preventDefault();if(Date.now()-suppress<250)return;const id=aim(nid(e));if(!id){select(null);return}
    const t=e.target.closest('[data-edit],[data-rich]');if(id!==S.sel)select(id);if(e.target.closest('.w-image .ghost'))return choosePhoto(find(id).n);if(t&&t.closest('[data-n]').dataset.n===id&&!pick)edit(t,id,e)});
  cv.addEventListener('dblclick',e=>{const t=e.target.closest('[data-edit],[data-rich]'),id=nid(e);if(t&&!editing){if(S.sel!==id)select(id);const x=el(id);const q=t.isConnected?t:x;edit(q,id)}});
  cv.addEventListener('contextmenu',e=>{const id=aim(nid(e));if(!id||editing)return;e.preventDefault();select(id);const r=frame.getBoundingClientRect(),k=scale();menuFor(id,r.left+e.clientX*k,r.top+e.clientY*k)});
  cv.addEventListener('submit',e=>e.preventDefault());cv.addEventListener('dragstart',e=>e.preventDefault());cv.addEventListener('keydown',keys);win.addEventListener('resize',()=>overlay());new win.ResizeObserver(()=>{if(!drag)overlay()}).observe(cv.getElementById('page'))}
function menuFor(id,x,y){const f=find(id),n=f.n;if(!f.l)return;ui.menu(x,y,[[`Edit ${nameOf(n).toLowerCase()}`,()=>select(id)],['Duplicate',()=>dup(id),'⌘D'],['Copy',()=>copy(id),'⌘C'],['Paste',paste,'⌘V',!clip('node')],['Paste style',()=>pasteStyle(id),'⇧⌘V',!clip('style')],['Clear its styles',()=>{const w=['d','t','m'].map(d=>n.s[d].w);n.s={d:{},t:{},m:{}};['d','t','m'].forEach((d,i)=>{if(w[i])n.s[d].w=w[i]});touch('Clear styles');drawPanel()}],null,['Move up',()=>nudge(id,-1),'⌥↑',f.i===0],['Move down',()=>nudge(id,1),'⌥↓',f.i===f.l.length-1],['Save as a ready-made section',()=>saveBlock(id)],['Show in the Navigator',()=>{treeOpen=true;path(id).forEach(q=>tOpen[q.id]=true);bar();drawTree()}],null,['Delete',()=>del(id),'⌫']])}
export function keys(e){
  if(!S.page||!root?.isConnected||document.querySelector('dialog[open]'))return;const t=e.target;if(t.closest?.('input,textarea,select,[contenteditable=true],[contenteditable=plaintext-only]'))return;const m=e.metaKey||e.ctrlKey,k=e.key.toLowerCase(),go=f=>{e.preventDefault();f()};
  if(m&&k==='z')go(()=>e.shiftKey?redo():undo());else if(m&&k==='y')go(redo);else if(m&&k==='s')go(()=>ui.toast('Everything saves by itself'));else if(m&&k==='p')go(()=>ui.preview(S.page));
  else if(m&&e.shiftKey&&k==='v')go(()=>pasteStyle());else if(m&&k==='v')go(paste);else if(S.sel){if(m&&k==='c'){if(!String((e.view||window).getSelection?.()||''))go(()=>copy())}else if(m&&k==='d')go(()=>dup(S.sel));else if(k==='delete'||k==='backspace')go(()=>del(S.sel));else if(k==='escape')go(()=>select(null));else if(e.altKey&&k==='arrowup')go(()=>nudge(S.sel,-1));else if(e.altKey&&k==='arrowdown')go(()=>nudge(S.sel,1))}}
/* ---- the panel ---- */
function setMode(m){mode=m;if(m!=='edit'){S.sel=null;drawTree();overlay()}drawPanel()}
const wire1=n=>{const p={heading:5,text:9,times:16,image:14,verses:16,film:18,form:18,map:18,gallery:14,video:14,person:14,card:16}[n.type]||6;return n.type==='section'?h('div',{class:'wr'},n.kids.map(c=>h('div',{class:'wc',style:`flex:${parseFloat(c.s.d.w)||50}`},c.kids.slice(0,4).map(wire1)))):h('i',{class:'wi k-'+n.type,style:`height:${p}px`})};
const isDark=n=>/--(main|night|dark)/.test((n.s.d.bgc||'')+(n.s.d.bgi||''))||n.p.shade;
const blockTile=(name,node,rm)=>{const b=h('button',{type:'button',class:'blk',title:'Drag onto the page, or click to add at the end',onclick:e=>{if(!e.detail)insertBlock(node)}},h('div',{class:'thumb'+(isDark(node)?' dk':'')},wire1(node)),h('span',{},name));b.onpointerdown=e=>start(e,{block:node,label:name},b,false,()=>insertBlock(node));return rm?h('div',{class:'blkw'},b,ib('bin','Delete '+name,rm,{class:'sm'})):b};
export function drawPanel(){
  if(!panel)return;const keep=panel.querySelector('.pb')?.scrollTop||0,same=panel.dataset.for===mode+S.sel+tab;
  const top=h('div',{class:'pt',role:'tablist','aria-label':'Panel'},[['add','Add','plus'],['blocks','Sections','block'],['page','Page','page']].map(([k,l,i])=>h('button',{type:'button',role:'tab','aria-selected':mode===k,onclick:()=>setMode(k)},h('span',{html:I[i]}),l)));
  const body=h('div',{class:'pb'});panel.replaceChildren(top,body);panel.dataset.for=mode+S.sel+tab;
  if(mode==='add'){const g=h('div',{}),q=h('input',{type:'search',placeholder:'Search, for example “photo”','aria-label':'Search things to add',oninput:()=>fill()});
    const fill=()=>{const s=q.value.trim().toLowerCase(),A=Object.entries(WIDGETS),used=!full&&!s,G=used?[['Used most',COMMON.map(k=>[k,WIDGETS[k]])],['More to add',A.filter(([k])=>!COMMON.includes(k))]]:['Church','Basic'].map(c=>[c,A.filter(([k,w])=>w.cat===c&&(!s||(w.n+' '+k).toLowerCase().includes(s)))]);g.replaceChildren(...G.map(([c,L],i)=>{const fold=used&&i;return L.length?h(fold?'details':'section',fold?{class:'fold',open:gOpen.more,ontoggle:e=>gOpen.more=e.target.open}:{},h(fold?'summary':'h3',{},c),h('div',{class:'tiles'},L.map(([k,w])=>{const b=h('button',{type:'button',class:'tile',html:I[k],onclick:e=>{if(!e.detail)quickAdd(k)}},h('span',{},w.n));b.onpointerdown=e=>start(e,{type:k,label:w.n},b,false,()=>quickAdd(k));return b}))):null}).filter(Boolean));if(!g.children.length)g.append(h('p',{class:'hint'},`Nothing called “${q.value}”. Try “photo” or “verse”.`))};fill();
    body.append(q,h('p',{class:'hint'},'Drag one onto the page, or click to add it.'),g,view());return}
  if(mode==='blocks'){body.append(h('p',{class:'hint'},'Whole sections, ready to change. Drag one onto the page, or click to add it at the end.'));
    if(S.site.templates.length)body.append(h('h3',{},'Saved by you'),h('div',{class:'blks'},S.site.templates.map((t,i)=>blockTile(t.name,t.node,()=>{S.site.templates.splice(i,1);commit('Delete a ready-made section');drawPanel()}))));
    body.append(h('h3',{},'From the Welcome theme'),h('div',{class:'blks'},Object.values(blocks).map(f=>{const n=f();return blockTile(n.a.name,n)})),h('h3',{},'More'),h('div',{class:'blks'},Object.entries(extra).map(([k,f])=>blockTile(k,f()))));return}
  if(mode==='page'){const p=S.page,F=(d)=>control(d,p[d.k],(v,f)=>{p[d.k]=v;if(f){commit('Change page details');bar()}},env);body.append(h('h2',{},'This page'),F({k:'name',l:'Name in the editor',t:'text'}),F({k:'title',l:'Title',t:'text',h:'Shown on the browser tab and in Google.'}),F({k:'desc',l:'Description',t:'area',h:'One or two sentences, shown in Google.'}),p.slug==='index'?h('p',{class:'hint'},'This is the home page.'):h('p',{class:'hint'},`Address: …/${p.slug}.html. Change it on the Pages screen.`),h('div',{class:'stack'},h('button',{type:'button',class:'b s',onclick:()=>select('header')},'Edit the header'),h('button',{type:'button',class:'b s',onclick:()=>select('footer')},'Edit the footer'),h('a',{class:'b s',href:'#/design'},'Colours and fonts')));return}
  const f=find(S.sel);if(!f){mode='add';return drawPanel()}const n=f.n,def=defOf(n),isW=!!WIDGETS[n.type]&&n.type!=='section';
  const P=path(n.id);if(!full)tab='c';body.append(h('div',{class:'ph'},h('h2',{},nameOf(n)),h('button',{type:'button',class:'b s',onclick:()=>select(null)},'Done')),full?h('div',{class:'crumb'},P.slice(0,-1).map(q=>[h('button',{type:'button',onclick:()=>select(q.id)},nameOf(q)),' › '])):P.length>1?h('div',{class:'crumb'},'Part of ',h('button',{type:'button',onclick:()=>select(P[0].id)},nameOf(P[0]))):n.type==='section'?h('p',{class:'crumb'},'This is a whole section of the page.'):null);
  if(full)body.append(h('div',{class:'seg3',role:'tablist'},[['c','Content'],['s','Style'],['a','Advanced']].map(([k,l])=>h('button',{type:'button',role:'tab','aria-selected':tab===k,onclick:()=>{tab=k;drawPanel()}},l))));
  const set=(o,k,l)=>(v,fin,re)=>{if(v===''||v==null){if(o===n.p)o[k]=v;else delete o[k]}else o[k]=v;if(fin)commit(l);draw();if(re)drawPanel();else if(fin)bar()};
  const prop=d=>{if(d.when&&!d.when(n.p))return h('span',{hidden:true});const e=control(d,n.p[d.k],(v,f,re)=>set(n.p,d.k,'Change '+d.l.toLowerCase())(v,f,re||(d.re&&f)),env);e.dataset.k=d.k;return e};
  const sty=d=>{if(d.prop)return prop(d);const s=n.s[S.dev],v=s[d.k];env.inherit=x=>S.dev==='d'?'Auto':n.s.t[x.k]&&S.dev==='m'?n.s.t[x.k]:n.s.d[x.k]||'Auto';return control(d,v,(nv,fin,re)=>{if((d.t==='dims'||d.t==='space')&&!Object.keys(nv).length)nv='';set(s,d.k,'Change '+d.l.toLowerCase())(nv,fin,re)},env)};
  const groups=(L,first)=>{const G={};L.forEach(d=>(G[d.g||'Settings']??=[]).push(d));return Object.entries(G).map(([g,ds],i)=>{const key=n.type+tab+g,used=ds.some(d=>!d.prop&&n.s[S.dev][d.k]!=null);return h('details',{open:gOpen[key]??i<first,ontoggle:e=>gOpen[key]=e.target.open},h('summary',{},g,used?h('span',{class:'dot',title:'Changed'}):null),h('div',{class:'gb'},ds.map(sty)))})};
  const forDev=h('p',{class:'fordev'},h('span',{html:I[{d:'desk',t:'tab',m:'phone'}[S.dev]]}),{d:'These changes apply to every screen size.',t:'These changes apply to tablets and phones only.',m:'These changes apply to phones only.'}[S.dev]);
  if(tab==='c'){if(def.note)body.append(h('p',{class:'note'},def.note,' ',h('a',{href:'#/meetings'},'Open Meetings')));
    if(n.type==='header'||n.type==='footer')body.append(h('p',{class:'note'},'Shown on every page. ',h('a',{href:'#/menu'},'Change the menu links')));
    if(n.type==='section')body.append(h('div',{class:'f'},h('span',{class:'lb'},'Columns'),h('div',{class:'lays'},LAY.slice(0,7).map(w=>layBtn(w,()=>{while(n.kids.length>w.length){const k=n.kids.pop();n.kids.at(-1).kids.push(...k.kids)}while(n.kids.length<w.length)n.kids.push(col(10));n.kids.forEach((k,i)=>k.s.d.w=w[i]+'%');touch('Change columns');drawPanel()})))));
    const C=(def.c||[]).filter(d=>!(n.inner&&['ribbon','dove','over'].includes(d.k))&&(full||!TUCK[n.type]?.includes(d.k)));C.forEach(d=>body.append(prop(d)));if(!C.length&&!def.note&&n.type!=='section')body.append(h('p',{class:'hint'},'Nothing to fill in here.'));
    if(!full){const Q=(QUICK[n.type]||[]).map(q=>typeof q==='string'?(def.s||[]).find(d=>d.k===q):q).filter(d=>d&&!(d.k==='side'&&!n.p.photo)&&!(d.k==='pos'&&!n.p.src)).map(d=>d.k==='photo'?{...d,l:'Background photo'}:d.k==='pos'?{...d,l:'Part to keep in view',grid:true}:d);if(Q.length){body.append(h('h3',{class:'look'},'Look'));if(S.dev!=='d')body.append(forDev);Q.forEach(d=>body.append(sty(d)))}}}
  if(tab==='s'){body.append(forDev);const L=def.s||[];body.append(...groups(L,2));if(!L.length)body.append(h('p',{class:'hint'},'No style settings. See Advanced.'))}
  if(tab==='a'){body.append(forDev,...groups([...ADV,...(isW?BOX:[])],1));
    if(f.l)body.append(h('fieldset',{class:'f'},h('legend',{class:'lb'},'Show on'),[['d','Computers'],['t','Tablets'],['m','Phones']].map(([k,l])=>h('label',{class:'sw'},h('input',{type:'checkbox',role:'switch',checked:!(n.a.hide||[]).includes(k),onchange:e=>{const H=new Set(n.a.hide||[]);e.target.checked?H.delete(k):H.add(k);n.a.hide=[...H];touch('Change where it shows')}}),h('span',{},l)))));
    const A=d=>control(d,n.a[d.k],set(n.a,d.k,'Change '+d.l.toLowerCase()),env);
    if(f.l)body.append(A({k:'anim',l:'Entrance',t:'select',o:[['','None'],['fade','Fade in'],['rise','Rise gently']],h:'Plays once on the live site. Visitors who turn off movement do not see it.'}),A({k:'name',l:'Name in the Navigator',t:'text'}),control({k:'anchor',l:'Link name',t:'text',h:'Lets menus and buttons jump here, as #name.'},n.a.anchor,(v,fin)=>{if(!fin)return;v=v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(v)n.a.anchor=v;else delete n.a.anchor;touch('Change link name');drawPanel()},env));
    body.append(A({k:'css',l:'Custom CSS',t:'code',h:'Write “selector” to mean this item. For example: selector { color: navy }'}))}
  body.append(view());if(same)body.scrollTop=keep}
const view=()=>h('div',{class:'viewsw'},h('p',{class:'hint'},full?'You are seeing every setting.':'You are seeing the main settings.'),h('button',{type:'button',class:'b s',onclick:()=>setFull(!full)},full?'Use the simple view':'Show every setting'));
/* ---- navigator ---- */
function drawTree(){
  if(!tree)return;tree.hidden=!treeOpen;if(!treeOpen)return;if(S.sel)path(S.sel).slice(0,-1).forEach(n=>tOpen[n.id]=true);
  const row=(n,d)=>{const o=tOpen[n.id],li=h('li',{},h('div',{class:'tr'+(S.sel===n.id?' on':''),'data-t':n.id,style:`padding-left:${8+d*14}px`},n.kids?h('button',{type:'button',class:'tw','aria-label':(o?'Close ':'Open ')+nameOf(n),'aria-expanded':!!o,html:o?I.down:I.next&&'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg>',onclick:()=>{tOpen[n.id]=!o;drawTree()}}):h('span',{class:'tw'}),h('button',{type:'button',class:'tn','aria-current':S.sel===n.id?'true':null,onclick:e=>select(n.id,{scroll:true}),onpointerdown:e=>treeDrag(e,n)},h('span',{html:I[n.type]||I.section}),nameOf(n),(n.a?.hide||[]).length?h('small',{},'part hidden'):null)));if(n.kids&&o)li.append(h('ul',{},n.kids.map(k=>row(k,d+1))));return li};
  tree.replaceChildren(h('div',{class:'th'},h('h2',{},'Navigator'),ib('x','Close the Navigator',()=>{treeOpen=false;bar();drawTree()},{class:'sm'})),h('ul',{class:'tl'},row(S.site.header,0),T().map(n=>row(n,0)),row(S.site.footer,0)))}
const can=(p,n)=>n.type==='column'?p?.type==='section':n.type==='section'&&!n.inner?!p:p?.type==='column'&&!(n.type==='section'&&path(p.id).length>2);
function treeDrag(e,n){const f=find(n.id);if(!f.l||e.button)return;const y0=e.clientY,b=e.currentTarget;let to=null,on=false;
  const mv=ev=>{if(!on&&Math.abs(ev.clientY-y0)<6)return;on=true;tree.querySelectorAll('.tr').forEach(r=>r.classList.remove('bf','af','in'));to=null;const r=document.elementsFromPoint(ev.clientX,ev.clientY).map(x=>x.closest('.tr')).find(Boolean),t=r&&find(r.dataset.t);if(!t?.l||inside(n,t.n.id))return;const q=r.getBoundingClientRect(),z=(ev.clientY-q.top)/q.height;
    if(t.n.kids&&z>.3&&z<.7&&can(t.n,n)){to={list:t.n.kids,i:t.n.kids.length,own:t.n};r.classList.add('in')}else if(can(t.p,n)){to={list:t.l,i:t.i+(z>.5),own:t.p};r.classList.add(z>.5?'af':'bf')}};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(on){addEventListener('click',x=>{x.stopPropagation();x.preventDefault()},{capture:true,once:true});setTimeout(()=>{if(to)drop({move:n,to});else drawTree()})}};addEventListener('pointermove',mv);addEventListener('pointerup',up)}
/* ---- top bar ---- */
let barEl;
export function bar(){
  if(!barEl)return;const D=[['d','Computer','desk'],['t','Tablet','tab'],['m','Phone','phone']].filter(x=>full||x[0]!=='t'),one=S.site.pages.length<2;
  barEl.replaceChildren(h('a',{class:'ib wide',href:'#/',html:I.back},'Back'),one?h('strong',{class:'pgn'},S.page.name):h('select',{'aria-label':'Page',onchange:e=>location.hash='#/edit/'+e.target.value},S.site.pages.map(p=>h('option',{value:p.id,selected:p===S.page},p.name))),h('div',{class:'grp'},ib('undo',S.undo.length?'Undo: '+S.undo.at(-1).label:'Nothing to undo',()=>undo(),{a:{disabled:!S.undo.length}}),ib('redo',S.redo.length?'Redo: '+S.redo.at(-1).label:'Nothing to redo',()=>redo(),{a:{disabled:!S.redo.length}})),
  h('div',{class:'grp dev',role:'group','aria-label':'Screen size'},D.map(([k,l,i])=>ib(i,l,()=>{S.dev=k;frame.parentElement.dataset.dev=k;bar();drawPanel();fit()},{a:{'aria-pressed':S.dev===k}}))),h('span',{class:'sp'}),h('span',{class:'st',role:'status'},ui.state()),full?ib('tree','Navigator',()=>{treeOpen=!treeOpen;bar();drawTree();fit()},{a:{'aria-pressed':treeOpen}}):'',h('button',{type:'button',class:'b s',onclick:()=>ui.preview(S.page)},'Preview'),h('button',{type:'button',class:'b p',disabled:isLive(),onclick:()=>ui.publish()},'Publish'))}
function fit(){const v=frame.parentElement,W=v.clientWidth-(S.dev==='d'?0:32),w=S.dev==='d'?Math.max(1200,W):S.dev==='t'?820:390,k=Math.min(1,W/w);frame.style.width=w+'px';frame.style.height=(v.clientHeight-(S.dev==='d'?0:24))/k+'px';frame.style.transform=`scale(${k})`;frame.style.marginLeft=Math.max(0,(v.clientWidth-w*k)/2)+'px'}
export async function mount(host,page,sel){
  S.page=page;S.sel=null;hover=null;editing=null;mode='add';S.dev='d';cache.clear();cv=null;
  frame=h('iframe',{title:'The page you are editing',src:'canvas.html'});root=h('div',{class:'bld'},panel=h('aside',{class:'panel','aria-label':'Editor panel'}),h('div',{class:'stage'},barEl=h('header',{class:'bar'}),h('div',{class:'vp','data-dev':'d'},frame,localStorage.getItem('bw-tip')?null:h('div',{class:'tip'},h('p',{},h('b',{},'Click words'),' to change them. ',h('b',{},'Drag things'),' to move them. ',S.demo?'This is a demo, so the real site will not change.':'Nothing is public until you press Publish.'),h('button',{type:'button',class:'b s',onclick:e=>{localStorage.setItem('bw-tip','1');e.target.closest('.tip').remove()}},'Got it')))),tree=h('aside',{class:'tree',hidden:true,'aria-label':'Navigator'}));
  host.replaceChildren(root);bar();drawPanel();drawTree();
  await new Promise(r=>frame.addEventListener('load',r,{once:true}));win=frame.contentWindow;cv=frame.contentDocument;fit();draw();wire();if(sel&&find(sel))setTimeout(()=>select(sel,{scroll:true}),300);new ResizeObserver(fit).observe(frame.parentElement)}
export function unmount(){stopEdit();S.page=null;root=panel=tree=barEl=null;cv=null}
on(t=>{if(!root?.isConnected||!cv)return;if(t==='status'){const s=barEl.querySelector('.st');s.textContent=ui.state();barEl.querySelector('.b.p').disabled=isLive();s.classList.toggle('bad',S.status==='Not saved')}if(t==='change')bar();if(t==='jump'){editing=null;if(S.sel&&!find(S.sel)){S.sel=null;if(mode==='edit')mode='add'}draw();drawPanel();drawTree()}});
addEventListener('keydown',keys);
