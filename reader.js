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
function stars(n){return Array.from({length:n},(_,i)=>'<i aria-hidden="true" style="left:'+((i*37+7)%99)+'%;top:'+((i*61+13)%98)+'%;--i:'+i+'">'+(i%3?'·':'✦')+'</i>').join('')}
intro.innerHTML=pine+pine+stars(24)+'<button class="env"><span class="note">'+chapters[0][0]+'</span><span class="front"></span><span class="flap"><b>♡</b></span><strong>'+g.to+'</strong><small>'+g.date+'</small></button><div class="hint">'+g.hint+'</div><button id="skip">'+g.skip+' →</button>'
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
'<section class="magic">'+pine+'<p>'+g.wish+'</p><button id="orb" aria-label="Загадать желание"><span class="pendulum"><span class="cap"></span><span class="glass"><img loading="lazy" alt="" data-image="'+g.ball+'" alt-size="large">'+stars(35)+'</span></span></button><em id="try">'+g.try+'</em><div id="secret" hidden aria-live="polite"><p>'+g.surprise+'</p><div>'+g.reveal.map(n=>photo(n)).join('')+'</div><em>'+g.more+'</em></div></section><article>'+g.letter.map(t=>'<p>'+t+'</p>').join('')+'</article><section class="end">'+stars(32)+'<h2>'+g.end+'</h2>'+photo(g.final,true)+'<p>'+chapters[0][0]+'</p><em>3 января ♡</em><button id="again">'+g.again+'</button></section>'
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
