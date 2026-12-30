'use strict'
window.addEventListener('hashchange',()=>location.reload())
async function openLetter(){
 const fragment=location.hash.slice(1)
 if(!/^[a-zA-Z0-9_-]{43}$/.test(fragment))throw Error('link')
 const bytes=Uint8Array.from(atob(fragment.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
 async function read(id){
  const res=await fetch('data/'+id+'.bin',{credentials:'omit',redirect:'error'})
  if(!res.ok)throw Error('offline')
  const data=new Uint8Array(await res.arrayBuffer())
  return crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:new TextEncoder().encode(id)},key,data.slice(12))
 }
 const {chapters,gift,sizes}=JSON.parse(new TextDecoder().decode(await read('letter')))
 document.title=gift.to+' — с любовью ♡'
 const cache=new Map()
 async function loadPhoto(el,id){
  el.dataset.request=id
  el.removeAttribute('src')
  if(!cache.has(id))cache.set(id,read(id).then(data=>URL.createObjectURL(new Blob([data],{type:'image/webp'}))))
  try{
   const url=await cache.get(id)
   if(el.dataset.request===id)el.src=url
  }catch{
   cache.delete(id)
   if(el.dataset.request===id)el.alt='Не удалось загрузить фото. Коснись, чтобы повторить.'
  }
 }
 const $=s=>document.querySelector(s), main=$('main'), intro=$('#intro'),dialog=$('dialog'),view=$('#view'),g=gift
const pine='<img alt="" class="pine" src="pine.webp">'
function stars(n){
 return Array.from({length:n},(_,i)=>{
  let x=(i*37+7)%99, y=(i*71+i*i*3+13)%98
  if(n===35){
   // Scatter glints evenly on the glass without rows.
   const angle=i*2.39996, r=42*Math.sqrt(i/n)
   x=46+Math.cos(angle)*r
   y=44+Math.sin(angle)*r
  }else if(n===15&&x>18&&x<80&&y>53&&y<85){x=i%2?7:91}
  return '<i aria-hidden="true" style="left:'+x+'%;top:'+y+'%;--turn:'+(160+i%5*37)+'deg;--i:'+i+'">'+(i%3?'·':'✦')+'</i>'
 }).join('')
}
intro.innerHTML=pine+pine+stars(15)+'<button class="env"><span class="note">'+chapters[0][0]+'</span><span class="front"></span><span class="flap"><b>♡</b></span><strong>'+g.to+'</strong><small>'+g.date+'</small></button><div class="hint">'+g.hint+'</div><button id="skip">'+g.skip+' →</button>'
const ids=[...new Set([...chapters.flatMap(c=>c[2]),g.final])]
function photo(n,wide=false,background=false){
let [w,h]=sizes[n]
return '<button class="photo" data-id="'+n+'"><img loading="lazy" decoding="async" width="'+w+'" height="'+h+'" alt="Семейный снимок '+(ids.indexOf(n)+1)+'" data-image="'+n+'" alt-size="'+(background?'cover':wide?'large':'small')+'"></button>'
}
function chapter([title,sub,pics,copy],j){
 if(j===1){
  return `<section class="page p1">
   <div class="pics">${photo(pics[0],false,true)}</div>
   <div class="dedication">
    <h2>${title}</h2>
    <em>${sub}</em>
    <p>${copy}</p>
   </div>
  </section>`
 }
 return '<section class="page p'+j+'"><h2 tabindex="-1">'+title+'</h2><em>'+sub+'</em>'+(j===4?'<p>'+copy+'</p>':'')+'<div class="pics">'+pics.map((n,i)=>photo(n,!j||j===3&&!i)).join('')+'</div>'+(j===4?'':'<p>'+copy+'</p>')+'</section>'
}
main.innerHTML=chapters.map(chapter).join('')+
'<section class="magic">'+pine+'<p>'+g.wish+'</p><button id="orb" aria-label="Загадать желание"><span class="pendulum"><span class="cap"></span><span class="glass"><img loading="lazy" alt="" data-image="'+g.ball+'" alt-size="large">'+stars(35)+'</span></span></button><em id="try">'+g.try+'</em><div id="secret" hidden aria-live="polite"><p>'+g.surprise+'</p><div>'+g.reveal.map(n=>photo(n)).join('')+'</div><em>'+g.more+'</em></div></section><article>'+g.letter.map(t=>'<p>'+t+'</p>').join('')+'</article><section class="end">'+stars(10)+'<h2>'+g.end+'</h2>'+photo(g.final,true)+'<p>'+chapters[0][0]+'</p><em>3 января ♡</em><button id="again">'+g.again+'</button></section>'
let timer,index,start
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function openGift(){clearTimeout(timer);intro.hidden=true;main.hidden=false;scrollTo(0,0);$('h2').focus({preventScroll:true})}
$('.env').onclick=()=>{intro.classList.add('opening');clearTimeout(timer);timer=setTimeout(openGift,reduced.matches?0:1850)}
$('#skip').onclick=openGift
$('#again').onclick=()=>{main.hidden=true;intro.hidden=false;intro.className='';$('#secret').hidden=true;$('.magic').classList.remove('lit');scrollTo(0,0);$('.env').focus()}
$('#orb').onclick=()=>{let m=$('.magic');m.classList.remove('lit');$('#secret').hidden=false;void m.offsetWidth;m.classList.add('lit')}
function zoom(on){view.classList.toggle('big',on);$('#zoom').textContent=on?'Уменьшить':'Увеличить';view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;view.scrollTop=(view.scrollHeight-view.clientHeight)/2}
function show(i){
index=(i+ids.length)%ids.length
let img=$('#view img');loadPhoto(img,ids[index]+'-1600');img.alt='Снимок '+(index+1)
$('#count').textContent=(index+1)+' / '+ids.length;zoom(false)
}
main.onclick=e=>{let b=e.target.closest('.photo');if(b){dialog.showModal();show(ids.indexOf(+b.dataset.id))}}
$('#close').onclick=()=>dialog.close()
$('#prev').onclick=()=>show(index-1)
$('#next').onclick=()=>show(index+1)
$('#zoom').onclick=()=>zoom(!view.classList.contains('big'))
dialog.onkeydown=e=>{if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)}
view.ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null
view.ontouchend=e=>{if(!start||view.className)return;let t=e.changedTouches[0],x=start.clientX-t.clientX;if(Math.abs(x)>45&&Math.abs(x)>Math.abs(start.clientY-t.clientY))show(index+Math.sign(x))}

const album=$('.p4')
album.insertAdjacentHTML('beforeend','<button id="expand" aria-expanded="false">Показать весь альбом</button>')
$('#expand').onclick=e=>{
 const all=album.classList.toggle('all')
 e.target.setAttribute('aria-expanded',all)
 e.target.textContent=all?'Свернуть альбом':'Показать весь альбом'
 if(!all)album.scrollIntoView()
}


// Draw the wire and sockets from the same curve, with fixed-size lamps on any screen.
function hangLights(section) {
 const wire = document.createElement('div')
 wire.className = 'garland'
 wire.setAttribute('aria-hidden','true')
 section.prepend(wire)
 let previousWidth = 0
 function layout(){
  const w = wire.clientWidth
  if(!w || w===previousWidth) return
  previousWidth=w
  const depth = Math.min(87, 47 + w * .027)
  const count = Math.max(7,Math.round(w / (w<600 ? 48 : 75)))
  const socket = (x,y,angle,n)=>`<g transform="translate(${x},${y}) rotate(${angle})">
   <path d="M0 0v5" stroke="#70542f" stroke-width="1.6"/>
   <rect x="-3.3" y="4" width="6.6" height="6" rx="1.4" fill="#84613b"/>
   <ellipse cy="15" rx="4" ry="7" fill="#ffda88" stroke="#be863f" stroke-width=".6"/>
   <g class="bulb" style="animation-delay:${-1.37*n}s;animation-duration:${3.5+n%4*.65}s">
    <circle cy="15" r="31" fill="url(#glow-${section.id||'end'})"/>
    <ellipse cy="15" rx="3.1" ry="6" fill="#fffde1"/>
   </g>
  </g>`
  let lamps=''
  for(let n=0;n<count;n++){
   const t=(n+.5)/count
   lamps+=socket(w*t,4*depth*t*(1-t)-7,Math.sin(n*4.8)*16+(t-.5)*18,n)
  }
  wire.innerHTML=`<svg width="${w}" height="${depth+42}">
   <defs><radialGradient id="glow-${section.id||'end'}"><stop stop-color="#fffcd7"/><stop offset=".18" stop-color="#ffdc72" stop-opacity=".85"/><stop offset=".55" stop-color="#ffbe47" stop-opacity=".26"/><stop offset="1" stop-color="#ffc248" stop-opacity="0"/></radialGradient></defs>
   <path d="M0 -7 Q${w/2} ${depth*2-7} ${w} -7" stroke="#8c713e" fill="none" stroke-width="1.5"/>${lamps}</svg>`
 }
 new ResizeObserver(layout).observe(wire)
 layout()
}
hangLights(intro)
hangLights($('.end'))

// Tuck a hand-drawn flourish underneath the signature.
const signature=$('article p:last-child')
signature.textContent=signature.textContent.replace(/\s*♡$/, '')
signature.insertAdjacentHTML('beforeend',`<svg class="ink" viewBox="0 0 202 40" aria-hidden="true">
 <path pathLength="1" d="M3 19 Q66 8 121 13 Q134 15 128 17 Q109 24 61 24 C46 24 130 14 153 23 C166 26 177 15 174 10 C168 -1 151 15 178 31 C181 25 196 12 188 7 C180 2 173 13 174 16" />
</svg>`)
const snow = document.createElement('div')
snow.className='snow'
snow.setAttribute('aria-hidden','true')
snow.innerHTML=Array.from({length:34},(_,n)=>`<span style="left:${(n*37+3)%100}%;--drift:${Math.sin(n)*33}px;--flake:${2+n%4}px;animation-delay:-${n*2.39}s;animation-duration:${10+n%7}s"></span>`).join('')
$('.end').prepend(snow)
const seasons = new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries) target.classList.toggle('onscreen',isIntersecting)
})
for(const el of [$('.magic'),$('.end'),signature]) seasons.observe(el)



$('.cap').insertAdjacentHTML('beforeend',`<svg aria-hidden="true" class="ribbon" viewBox="0 0 170 100">
 <defs>
  <linearGradient id="silk" x1="0%" y1="0%" x2="95%" y2="30%">
   <stop stop-color="#6c1826"/><stop offset=".22" stop-color="#cd4943"/><stop offset=".32" stop-color="#ef8270"/><stop offset=".54" stop-color="#ab3032"/><stop offset=".83" stop-color="#7d1422"/><stop offset="1" stop-color="#dc6053"/>
  </linearGradient>
  <linearGradient id="fold" x2="20%" y2="100%"><stop stop-color="#ee7b5c"/><stop offset=".5" stop-color="#a12b35"/><stop offset="1" stop-color="#510f1d"/></linearGradient>
  <g id="loop">
   <path d="M88 43C56 40 56 85 11 80L26 69 17 58Q38 70 61 47L79 37Z" fill="url(#fold)"/>
   <path d="M85 42C15 -19 11 12 13 41Q14 61 85 45Z" fill="url(#silk)" stroke="#ffb88a" stroke-width=".6"/>
   <path d="M81 44Q14 7 15 39Q13 58 81 44" fill="url(#fold)"/>
   <path d="M19 48Q40 52 75 44" fill="none" stroke="#ffc28f" stroke-opacity=".65"/>
  </g>
 </defs>
 <use href="#loop"/><use href="#loop" transform="translate(170 0) scale(-1 1) rotate(6 85 43)"/>
 <rect x="76" y="33" width="18" height="21" rx="6" fill="url(#silk)" transform="rotate(-8 85 43)"/>
</svg>`)

 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const image=entry.target
   observer.unobserve(image)
   const w=image.clientWidth*devicePixelRatio
   loadPhoto(image,image.dataset.image+'-'+(w<=360?360:w<=820?760:1600))
  }
 },{rootMargin:'500px'})
 for(const img of document.querySelectorAll('img[data-image]'))observer.observe(img)
 view.querySelector('img').onclick=e=>{if(!e.target.hasAttribute('src'))show(index)}
}
openLetter().catch(e=>{
 const status=document.getElementById('status')
 if(status)status.textContent=e.name==='OperationError'||e.message==='link'?'Это личное письмо. Открой полную ссылку из сообщения.':'Не удалось открыть письмо. Проверь интернет и обнови страницу.'
})
