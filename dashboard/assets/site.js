// Behaviour for the published Welcome site. The editor uses the same file inside its canvas.
window.BWSite=(()=>{
const pad=n=>String(n).padStart(2,'0'),utc=s=>{const[y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)},nb=t=>t.replace(/(\d) (am|pm)/g,'$1\u00a0$2');
const ukNow=()=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,+x.value]));
const longDate=d=>new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}).format(d).replace(/ (\d+) /,'\u00a0$1\u00a0');
const mins=t=>{if(!t)return null;const[h,m]=t.split(':').map(Number);return h*60+m};
const clock=t=>{const[h,m]=t.split(':').map(Number);return[(h%12||12)+(m?':'+pad(m):''),h<12?'am':'pm']};
const range=(a,b)=>{if(!a)return'';const x=clock(a);if(!b)return x.join(' ');const y=clock(b);return(x[1]===y[1]?x[0]:x.join(' '))+' to '+y.join(' ')};
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],nth={1:'first',2:'second',3:'third',4:'fourth',5:'last'};
const timeOf=m=>nb(m.timeText||range(m.from,m.to));
const timeLabel=m=>{const t=timeOf(m);return m.week&&m.day!==''?`${t}${t?', ':''}${nth[m.week]} ${days[m.day]} of the month`:t};
const eventDates=e=>e.last&&e.last!==e.first?`${longDate(utc(e.first))} to ${longDate(utc(e.last))}`:longDate(utc(e.first));
const falls=(m,d)=>{if(m.day===''||+m.day!==d.getUTCDay())return false;const n=d.getUTCDate();if(!m.week)return true;
  return +m.week===5?new Date(+d+7*864e5).getUTCMonth()!==d.getUTCMonth():Math.ceil(n/7)===+m.week};
function next(data,u=ukNow()){
  const today=Date.UTC(u.year,u.month-1,u.day),now=u.hour*60+u.minute;let reg=null;
  for(let k=0;k<70&&!reg;k++){const d=new Date(today+k*864e5),md=`${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`,full=`${d.getUTCFullYear()}-${md}`;
    if((data.skip||[]).some(s=>s===md||s===full))continue;
    reg=(data.weekly||[]).filter(m=>m.inNext&&falls(m,d)&&(k||now<(mins(m.to)??mins(m.from)??1320))).sort((a,b)=>(mins(a.from)??1080)-(mins(b.from)??1080)).map(m=>({...m,d,when:longDate(d)+(timeOf(m)?', '+timeOf(m):''),on:!k&&!!m.from&&now>=mins(m.from)}))[0]||null}
  const one=(data.events||[]).filter(e=>e.first&&utc(e.last||e.first)>=today).sort((a,b)=>utc(a.first)-utc(b.first))[0];
  if(one&&(!reg||utc(one.first)<=+reg.d))return{...one,d:new Date(Math.max(utc(one.first),today)),when:eventDates(one)+(one.timeText?', '+one.timeText:''),where:one.where||'Ring us for the time and place.',on:false,today};
  return reg&&{...reg,today}}
function init(root,data,edit){
  const all=s=>[...root.querySelectorAll(s)];
  all('.next').forEach(x=>{const m=next(data);if(!m)return;const n=Math.round((m.d-m.today)/864e5),a=x.querySelector('.btn');
    x.querySelector('.lab').textContent=m.on?'On now':'Next meeting: '+(n<1?'today':n===1?'tomorrow':`in ${n} days`);
    x.querySelector('h3').textContent=m.name;x.querySelector('.day').textContent=m.when;x.querySelector('.where').textContent=m.where||'';
    a.href=m.map?data.maps:'tel:'+data.phone.replace(/\s/g,'');a.textContent=m.map?'Get directions':'Ring '+data.phone});
  all('.evs').forEach(x=>{const u=ukNow(),t=Date.UTC(u.year,u.month-1,u.day);let n=0;x.querySelectorAll('[data-until]').forEach(e=>{const gone=utc(e.dataset.until)<t;e.hidden=gone;n+=!gone});const none=x.querySelector('.none');if(none)none.hidden=n>0});
  all('.verses').forEach(x=>{const V=JSON.parse(x.dataset.v),im=x.querySelector('img');
    x.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;const v=V[b.dataset.i];x.querySelector('blockquote').textContent=v.verse;x.querySelector('.ref').textContent=v.ref;if(im&&v.img){im.src=v.img;im.alt=v.alt||''}
      const p=x.querySelector('[data-pray]');if(p)p.dataset.pray=`Please pray for me. I need ${v.word.toLowerCase()}.`;x.querySelectorAll('[data-i]').forEach(y=>y.setAttribute('aria-pressed',y===b))})});
  all('.tabs').forEach(x=>{const T=[...x.querySelectorAll('[role=tab]')],P=[...x.querySelectorAll('[role=tabpanel]')],go=i=>T.forEach((t,j)=>{t.setAttribute('aria-selected',i===j);t.tabIndex=i===j?0:-1;P[j].hidden=i!==j});
    T.forEach((t,i)=>{t.onclick=()=>go(i);t.onkeydown=e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){const j=(i+k+T.length)%T.length;go(j);T[j].focus()}}})});
  all('.count').forEach(x=>{const tick=()=>{let s=Math.max(0,Math.floor((new Date(x.dataset.to)-new Date())/1000));if(isNaN(s))s=0;[[86400,'days'],[3600,'hours'],[60,'minutes']].forEach(([n,l])=>{x.querySelector(`[data-u=${l}]`).textContent=Math.floor(s/n);s%=n})};tick();if(!edit)setInterval(tick,30000)});
  if(edit)return;
  const film=root.querySelector('.w-film video');
  if(film){const still=()=>{film.autoplay=false;film.pause();film.poster=film.dataset.end;film.load()};
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)still();else{film.muted=true;film.play().catch(e=>{if(e.name==='NotAllowedError')still()})}
    const s=film.querySelector('source:last-of-type');if(s)s.addEventListener('error',()=>{film.poster=film.dataset.end})}
  const m=root.querySelector('.menu'),n=root.querySelector('#nav');
  if(m&&n){m.onclick=()=>{const o=n.classList.toggle('open');m.setAttribute('aria-expanded',o);m.textContent=o?'Close':'Menu'};n.addEventListener('click',e=>{if(e.target.closest('a')&&n.classList.contains('open'))m.click()})}
  all('.w-form form').forEach(f=>{const g=k=>f.elements[k],msg={name:'Enter your name so we know who is writing.',email:'Enter an email address we can reply to, such as name@example.com.',message:'Write a short message before sending.'},out=f.querySelector('.sent');
    const check=k=>{const e=g(k);if(!e)return false;const bad=!e.value.trim()||!e.checkValidity();e.setAttribute('aria-invalid',bad);e.parentNode.querySelector('.err').textContent=bad?msg[k]:'';return bad};
    f.addEventListener('submit',async e=>{e.preventDefault();const bad=Object.keys(msg).filter(check);out.textContent='';if(bad.length){g(bad[0]).focus();return}
      const url=f.dataset.to;if(!url){out.textContent=`This form is not connected yet, so nothing was sent. Please ring ${data.phone}.`;return}
      const b=f.querySelector('.btn');b.disabled=true;out.textContent='Sending…';
      try{const r=await fetch(url,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}});if(!r.ok)throw 0;f.reset();out.textContent=f.dataset.done||'Thank you. Your message has been sent.'}catch{out.textContent=`Your message could not be sent. Please try again, or ring ${data.phone}.`}b.disabled=false});
    Object.keys(msg).forEach(k=>g(k)&&g(k).addEventListener('input',()=>{if(g(k).getAttribute('aria-invalid')==='true')check(k)}))});
  all('[data-pray]').forEach(a=>a.addEventListener('click',e=>{const f=root.querySelector('.w-form form'),t=f&&f.elements.message;if(!t)return;e.preventDefault();if(!t.value.trim()||t.dataset.auto===t.value){t.value=a.dataset.pray+' ';t.dataset.auto=t.value}
    const s=f.elements.subject;if(s&&!s.value)s.value='Prayer request';f.scrollIntoView({block:'center'});(f.elements.name||t).focus({preventScroll:true})}));
  all('[data-copy]').forEach(b=>b.onclick=async()=>{const w=b.textContent;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Address copied'}catch{b.textContent='Could not copy. Press and hold the address instead.'}setTimeout(()=>b.textContent=w,2500)});
  const G=all('.gal button');if(G.length){const box=document.createElement('dialog');box.className='viewer';box.setAttribute('aria-label','Photo viewer');box.innerHTML='<img alt=""><div><button data-s="-1" aria-label="Previous photo">←</button><button data-s="1" aria-label="Next photo">→</button><button>Close</button></div>';document.body.append(box);
    let L=[],at=0;const show=i=>{at=(i+L.length)%L.length;const s=L[at].querySelector('img'),d=box.querySelector('img');d.src=s.src;d.alt=s.alt};
    G.forEach(b=>b.onclick=()=>{L=[...b.closest('.gal').querySelectorAll('button')];show(L.indexOf(b));box.showModal()});
    box.onclick=e=>{const b=e.target.closest('button');if(b)b.dataset.s?show(at+ +b.dataset.s):box.close()};box.onkeydown=e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)}}
  const an=all('.anim-fade,.anim-rise');if(an.length){const o=new IntersectionObserver(L=>L.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}}),{threshold:.12});an.forEach(e=>o.observe(e))}
}
return{init,next,range,timeLabel,eventDates,days,nth,ukNow}})();
if(window.BWDATA)BWSite.init(document,window.BWDATA,false);
