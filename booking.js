import {services,team} from './data.js'

export function setupBooking({$,price,selectService,notify}){
  const dialog=$('#appointment'), form=$('form'), review=$('#review')
  const {service,barber,date,time,client,phone}=form.elements
  const inputs=[date,time,client,phone]
  const localDay=()=>{
    const now=new Date()
    return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  }
  services.forEach(([title],i)=>service.add(new Option(title,i)))
  barber.add(new Option('Любой мастер',''))
  team.forEach(([name],i)=>barber.add(new Option(name,i)))
  function total(){
    const [,min,cost]=services[service.selectedIndex]
    $('.total').textContent=min+' мин · '+price(cost)
  }
  service.onchange=()=>{selectService(service.selectedIndex);total()}
  function showReview(show){
    form.hidden=show
    review.hidden=!show
    $('#dialogTitle').textContent=show?'Ваш выбор':'Запись'
    dialog.scrollTop=0
  }
  document.addEventListener('click',e=>{
    const action=e.target.closest('[data-book]')
    if(!action) return
    if(action.dataset.book!=='') barber.value=action.dataset.book
    service.selectedIndex=[...$('#servicesList').children].findIndex(b=>b.getAttribute('aria-pressed')==='true')
    date.min=localDay()
    total()
    showReview(false)
    dialog.showModal()
  })
  $('#closeForm').onclick=()=>dialog.close()
  dialog.onclick=e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  }
  $('#edit').onclick=()=>{showReview(false);service.focus()}
  function error(input,text=''){
    input.setAttribute('aria-invalid',String(Boolean(text)))
    input.nextElementSibling.textContent=text
  }
  inputs.forEach(input=>{
    input.nextElementSibling.id=input.name+'-error'
    input.setAttribute('aria-describedby',input.nextElementSibling.id)
    input.oninput=()=>error(input)
  })
  form.onsubmit=e=>{
    e.preventDefault()
    const day=date.value
    const digits=phone.value.replace(/\D/g,'')
    error(date,!day?'Укажите дату':day<localDay()?'Выберите сегодня или более позднюю дату':'')
    error(time,!time.value?'Укажите время':new Date(day+'T'+time.value)<=new Date()?'Выберите будущее время':'')
    error(client,/^[\p{L}][\p{L}\p{M} ’'\-]*$/u.test(client.value.trim())?'':'Укажите имя буквами')
    error(phone,/^\+?[\d ()-]+$/.test(phone.value.trim()) && digits.length>=10 && digits.length<=15 && !/^(\d)\1+$/.test(digits)?'':'Введите телефон из 10–15 цифр')
    const first=inputs.find(input=>input.getAttribute('aria-invalid')==='true')
    if(first){first.focus();return}
    const data=[
      ['Услуга',service.selectedOptions[0].text],['Мастер',barber.selectedOptions[0].text],
      ['Дата',day.split('-').reverse().join('.')],['Время',time.value],
      ['Имя',client.value.trim()],['Телефон',phone.value.trim()],['Итого',$('.total').textContent]
    ]
    const list=$('#review dl')
    list.replaceChildren()
    for(const [title,value] of data){
      const term=document.createElement('dt'),description=document.createElement('dd')
      term.textContent=title
      description.textContent=value
      list.append(term,description)
    }
    showReview(true)
    $('#edit').focus({preventScroll:true})
  }
  $('#finish').onclick=()=>{
    dialog.close()
    notify('Просмотр завершён. Данные не отправлены.')
  }
  dialog.onclose=()=>{
    for(const input of inputs){input.value='';error(input)}
    $('#review dl').replaceChildren()
  }
}
