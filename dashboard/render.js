// Turns the saved site into HTML and CSS. The canvas, the preview and the published pages all use this file.
import {esc,defOf,ADV,BOX,WIDGETS,ribbon,DEFS} from './widgets.js';
export const MQ={t:'(max-width:1024px)',m:'(max-width:767px)'};
export const styleControls=n=>[...(defOf(n).s||[]),...(WIDGETS[n.type]&&n.type!=='section'?BOX:[]),...ADV].filter(x=>!x.prop);
const SIDE={t:'top',r:'right',b:'bottom',l:'left'};
const clean=v=>String(v).replace(/[{}<>;]/g,'');
function decl(ctrl,v){
  if(ctrl.t==='dims'){const[a,b]=ctrl.css.split('-');return Object.entries(v||{}).filter(([,x])=>x!==''&&x!=null).map(([k,x])=>b?`${a}-${SIDE[k]}-${b}:${clean(x)}`+(b==='width'?`;${a}-${SIDE[k]}-style:solid`:''):`${a}-${SIDE[k]}:${clean(x)}`).join(';')}
  return v===''||v==null?'':`${ctrl.css}:${clean(v)}`}
function rules(n,dev,count){
  const s=n.s?.[dev]||{},out=[],me=`.${n.id}.${n.id}`;
  for(const c of styleControls(n)){const v=s[c.k];if(v==null||v===''||!c.css)continue;const d=decl(c,v);if(!d)continue;
    out.push((c.sel?c.sel.split(',').map(x=>me+(x[0]==='>'?x:' '+x)).join(','):me)+`{${d}}`);
    if(c.css==='text-align')out.push(`${me} .prose{margin-inline:${v==='center'?'auto':v==='right'?'auto 0':'0'}}`)}
  if(n.type==='column'&&s.w){const w=parseFloat(s.w);if(/%$/.test(s.w)&&w>0){const per=dev==='d'?count:Math.max(1,Math.floor(100/w+.02));out.push(`${me}{flex:0 0 ${w>=99.9?'100%':`calc((100% - var(--g)*${per-1})*${(w/100-.0002).toFixed(4)})`}}`)}else out.push(`${me}{flex:0 0 ${clean(s.w)}}`)}
  return out}
export function walk(nodes,f,parent=null){nodes.forEach((n,i)=>{f(n,parent,i,nodes);if(n.kids)walk(n.kids,f,n)})}
export function cssOf(site,page){
  const out={d:[],t:[],m:[]};let custom='';
  const take=(n,p)=>{for(const d of['d','t','m'])out[d].push(...rules(n,d,p?.kids?.length||1));if(n.a?.css)custom+='\n'+n.a.css.replace(/selector/g,`.${n.id}.${n.id}`).replace(/<\/?style/gi,'')};
  take(site.header);take(site.footer);walk(page.tree,take);
  const g=site.settings,c=g.colours;
  return`:root{${Object.entries(c).map(([k,v])=>`--${k}:${clean(v.value)}`).join(';')};--text:"${clean(g.fontText)}",sans-serif;--head:"${clean(g.fontHead)}",sans-serif;--size:${+g.size||18}px;--wide:${+g.wide||1200}px}\n${out.d.join('\n')}\n@media${MQ.t}{${out.t.join('\n')}}\n@media${MQ.m}{${out.m.join('\n')}}${custom}\n${(g.css||'').replace(/<\/?style/gi,'')}`}
export const fontsUrl=g=>`https://fonts.googleapis.com/css2?${[...new Set([g.fontText,g.fontHead])].map(f=>`family=${encodeURIComponent(f).replace(/%20/g,'+')}:wght@400;500;600;700`).join('&')}&display=swap`;
export const ctx=(site,page,edit)=>({site,page,edit,home:page.slug==='index',fn:window.BWSite||globalThis.BWSite});
const hides=n=>(n.a?.hide||[]).map(d=>` hide-${d}`).join('');
const attrs=(n,c)=>`${n.a?.anchor?` id="${esc(n.a.anchor)}"`:''}${c.edit?` data-n="${n.id}"`:''}`;
const cls=n=>`${n.id}${hides(n)}${n.a?.anim?` anim-${esc(n.a.anim)}`:''}${n.a?.cls?' '+esc(n.a.cls):''}`;
export function nodeHtml(n,c,prev){
  if(n.type==='section'){const p=n.p,over=p.over||prev?.s?.d?.bgc||'var(--page)',alt=c.site.alts?.[p.photo]||'';
    return`<section class="sec ${cls(n)}${p.full?' full':''}${p.ribbon?' has-ribbon':''}${p.photo&&p.side?' has-side':''}"${attrs(n,c)}>${p.ribbon?ribbon(over,p.ribbon==='flip',p.dove):''}${p.photo?`<img class="photo ${esc(p.side||'')}" src="${esc(p.photo)}" alt="${esc(alt)}" style="object-position:${esc(p.pos||'50% 50%')}"${c.edit?'':' loading="lazy"'}>`:''}${p.shade?`<div class="shade" style="background:${esc(p.shade)}"></div>`:''}<div class="row">${n.kids.map(k=>nodeHtml(k,c)).join('')}</div></section>`}
  if(n.type==='column')return`<div class="col ${cls(n)}${n.p.side?' side-by-side':''}"${attrs(n,c)}>${n.kids.map(k=>nodeHtml(k,c)).join('')}${c.edit&&!n.kids.length?'<div class="drop-here">Drag a widget here</div>':''}</div>`;
  const w=WIDGETS[n.type];if(!w)return'';
  return`<div class="w w-${n.type} ${cls(n)}"${attrs(n,c)}>${w.r(n.p,c,n)}</div>`}
const menuLink=(h,c)=>h?.[0]==='#'&&!c.home?'./'+h:h||'#';
const menu=c=>c.site.menu.map(m=>`<a href="${esc(menuLink(m.href,c))}">${esc(m.text)}</a>`).join('');
const brand=(p,c)=>`<a class="brand" href="${c.home?'#main':'./'}">${p.logo?`<img src="${esc(p.logo)}" alt="" width="64" height="64">`:''}<span>${esc(p.name)}${p.tag?`<small>${esc(p.tag)}</small>`:''}</span></a>`;
export const headerHtml=c=>{const h=c.site.header;return`<header class="top ${cls(h)}${h.p.stick?' stick':''}"${c.edit?' data-n="header"':''}>${brand(h.p,c)}<button class="menu" aria-expanded="false" aria-controls="nav">${esc(h.p.menu||'Menu')}</button><nav id="nav">${menu(c)}</nav></header>`};
export const footerHtml=c=>{const f=c.site.footer,p=f.p;return`<footer class="foot ${cls(f)}"${c.edit?' data-n="footer"':''}>${brand(p,c)}${p.nav?`<nav aria-label="Footer">${menu(c)}</nav>`:''}${p.html?`<div class="credits">${p.html}</div>`:''}</footer>${p.dock?.length?`<div class="dock">${p.dock.map(d=>`<a href="${esc(menuLink(d.href,c))}">${esc(d.text)}</a>`).join('')}</div>`:''}`};
export const siteData=site=>({weekly:site.meetings.weekly,events:site.meetings.events,skip:site.meetings.skip,phone:site.settings.phone,maps:site.settings.maps});
const nbsp=h=>h.replace(/(\d) (am|pm)\b/g,'$1\u00a0$2').replace(/SG1 5BZ(?!%)/g,'SG1\u00a05BZ');
export function pageHtml(site,page,{version='',base=''}={}){
  const c=ctx(site,page,false),g=site.settings,v=version?`?v=${version}`:'';
  const body=nbsp(headerHtml(c)+`\n<main id="main">\n${page.tree.map((n,i)=>nodeHtml(n,c,page.tree[i-1])).join('\n')}\n</main>`+footerHtml(c));
  return`<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${base?`<base href="${base}">`:''}
${g.draft?'<meta name="robots" content="noindex">':''}<title>${g.draft?'Draft: ':''}${esc(page.title)}</title>
<meta name="description" content="${esc(page.desc)}">
<link rel="icon" href="${esc(site.header.p.logo)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${esc(fontsUrl(g))}">
<link rel="stylesheet" href="assets/site.css${v}"><style>${cssOf(site,page)}</style><script>document.documentElement.classList.add('js')</script></head>
<body${site.footer.p.dock?.length?' class="docked"':''}><a class="skip" href="#main">Skip to content</a>${DEFS}
${body}
<script>window.BWDATA=${JSON.stringify(siteData(site)).replace(/</g,'\\u003c')}</script><script src="assets/site.js${v}"></script></body></html>
`}
// Every photo or film a site uses, so unused files are not published
export const usedFiles=text=>[...new Set([...text.matchAll(/assets\/([\w.-]+\.\w+)/g)].map(m=>m[1]))];
