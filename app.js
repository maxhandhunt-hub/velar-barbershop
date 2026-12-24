import {services,team,steps,rooms,pairs,faq,contacts} from './data.js'
import {setupMedia} from './media.js'
import {setupBooking} from './booking.js'

const $ = selector=>document.querySelector(selector)
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const price = n=>n.toLocaleString('ru-RU')+' ₽'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const light = navigator.connection?.saveData || navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2
function fade(el) {
  if(!reduce.matches) el.animate([{opacity:.45},{opacity:1}],{duration:400,easing:'ease-out'})
}
function photo(el,name,alt){
  el.alt=alt
  const src='media/'+name+'.webp'
  if(el.getAttribute('src')===src) return
  el.onload=()=>fade(el)
  el.srcset='media/'+name+'-sm.webp 760w, '+src+(el.id==='room'?' 1672w':' 1254w')
  el.src=src
}
function controls(id,items,label,onselect){
  const parent=$(id)
  parent.innerHTML=items.map((item,i)=>'<button>'+label(item,i)+'</button>').join('')
  const buttons=[...parent.children]
  function select(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    onselect(i)
  }
  buttons.forEach((button,i)=>button.onclick=()=>select(i))
  select(0)
  return select
}

const header=$('header'), burger=$('#burger'),nav=$('nav')
function menu(open){
  nav.classList.toggle('open',open)
  burger.setAttribute('aria-expanded',open)
  burger.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')
}
burger.onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!burger.contains(e.target)) menu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){menu(false);burger.focus()}
})
header.addEventListener('focusout',e=>{if(e.relatedTarget && !header.contains(e.relatedTarget)) menu(false)})
function headerState(){header.classList.toggle('scrolled',scrollY>48)}
headerState()
addEventListener('scroll',headerState,{passive:true})

const selectService=controls('#servicesList',services,s=>s[0]+icon('arr'),i=>{
  const [title,minutes,cost,desc,details,alt]=services[i]
  photo($('#serviceImage'),'service-0'+(i+1),alt)
  const info=$('#serviceInfo')
  info.innerHTML='<h3>'+title+'</h3><p>'+desc+'</p><small>'+details+'</small><b>'+minutes+' мин &nbsp; · &nbsp; '+price(cost)+'</b><br><button class="primary" data-book aria-label="Записаться на услугу — '+title+'">Записаться '+icon('ne')+'</button>'
  fade(info)
})

const slider=$('.compare input')
slider.oninput=()=>{
  $('.compare').style.setProperty('--split',slider.value+'%')
  slider.setAttribute('aria-valuetext',slider.value+'% до, '+(100-slider.value)+'% после')
}
const selectPair=controls('#pairs',pairs,x=>x,i=>{
  photo($('#after'),'after-'+(i+1),pairs[i]+' — после')
  photo($('#before'),'before-'+(i+1),pairs[i]+' — до')
  slider.value=50
  slider.oninput()
})
$('#portraits').innerHTML=team.map(([name,specialty,desc,example],i)=>
  '<article><img loading="lazy" src="media/team-'+(i+1)+'-sm.webp" alt="Барбер '+name+'"><h3>'+name+'</h3><small>'+specialty+'</small><p>'+desc+'</p><a class="link" href="#results" data-pair="'+example+'">Пример работы '+icon('arr')+'</a><button class="outline" data-book="'+i+'">Выбрать мастера '+icon('ne')+'</button></article>'
).join('')
document.querySelectorAll('[data-pair]').forEach(el=>el.onclick=()=>selectPair(Number(el.dataset.pair)))
let room=0
function changeRoom(delta){
  room=(room+delta+rooms.length)%rooms.length
  photo($('#room'),'space-0'+(room+1),rooms[room])
  $('figcaption').textContent='0'+(room+1)+' / 04 · '+rooms[room]
}
$('.switch button').onclick=()=>changeRoom(-1)
$('.switch button:last-child').onclick=()=>changeRoom(1)
let start
$('#room').ontouchstart=e=>start=e.touches[0]
$('#room').ontouchend=e=>{
  const end=e.changedTouches[0], dx=start.clientX-end.clientX
  if(Math.abs(dx)>Math.max(45,Math.abs(end.clientY-start.clientY))) changeRoom(Math.sign(dx))
}
$('#questions').innerHTML=faq.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')
const published=contacts.filter(([,value])=>value)
$('#channels').innerHTML=published.length
  ? published.map(([label,value,url])=>'<div>'+label+(url?'<a href="'+url+'">'+value+'</a>':'<span>'+value+'</span>')+'</div>').join('')
  : '<a href="#services">Услуги и цены</a><a href="#process">Этапы визита</a><a href="#faq">Частые вопросы</a><button data-book>Демозапись '+icon('ne')+'</button>'

let timer
function notify(text){
  clearTimeout(timer)
  $('#message').textContent=text
  timer=setTimeout(()=>$('#message').textContent='',4000)
}
setupBooking({$,price,selectService,notify})
setupMedia({$,steps,icon,controls,notify,reduce,light,fade})
function near(el,action){
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){observer.disconnect();action()}
  },{rootMargin:'160px'})
  observer.observe(el)
}
if(!reduce.matches && !light) document.querySelectorAll('main .wrap h2').forEach(el=>near(el,()=>el.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],{duration:680,easing:'ease-out'})))
if(!light && window.WebGL2RenderingContext) near($('#care'),async()=>{
  const canvas=$('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl) return
  try {const {display}=await import('./product.js');display(canvas,gl,reduce)}
  catch {canvas.hidden=true;$('.product img').hidden=false;$('#rotate').hidden=true}
})
