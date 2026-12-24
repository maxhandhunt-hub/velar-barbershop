export function setupMedia({$,steps,icon,controls,notify,reduce,light,fade}){
  const audio=$('audio'),sound=$('#sound')
  audio.volume=1
  const portfolioSound=new URLSearchParams(location.search).get('sound')==='on'
  let resume=false,playAttempt=0
  try{resume=localStorage.getItem('velar-sound')==='on'}catch{}
  function soundUI(active,remember=true,unlock=false){
    sound.setAttribute('aria-pressed',active)
    sound.classList.toggle('sound-unlock',unlock)
    sound.lastElementChild.textContent=active?'Звук вкл.':unlock?'Включить звук':'Звук выкл.'
    sound.setAttribute('aria-label',active?'Выключить звук':'Включить звук')
    if(remember)try{localStorage.setItem('velar-sound',active?'on':'off')}catch{}
  }
  async function listen(automatic=false){
    const attempt=++playAttempt
    try{
      await audio.play()
      if(attempt!==playAttempt||audio.paused)return
      resume=false
      soundUI(true)
    }catch(err){
      if(attempt!==playAttempt)return
      resume=automatic
      soundUI(false,!automatic,portfolioSound)
      if(!automatic)notify('Звук недоступен. Попробуйте ещё раз.')
    }
  }
  sound.onclick=()=>{
    resume=false
    if(audio.paused) listen()
    else{++playAttempt;audio.pause();soundUI(false)}
  }
  // A portfolio demo requests audio. Respect browser autoplay restrictions
  // and retain the explicit sound button when a user gesture is necessary.
  if(portfolioSound){
    soundUI(false,false,true)
    listen(true)
  }

  const hero=$('.hero'),film=$('#reel'),watch=$('#watch'),exit=$('#exitFilm')
  const background=$('#backdropToggle')
  const timer=$('#filmText small')
  const defaultTime=timer.textContent
  function updateTimer(){
    if(!Number.isFinite(film.duration)){timer.textContent=defaultTime;return}
    const seconds=Math.max(0,Math.ceil(film.duration-(exit.hidden?0:film.currentTime)))
    timer.textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  }
  let auto=!reduce.matches&&!light, visible=false
  function backgroundUI(){
    const running=!film.paused
    background.hidden=!exit.hidden
    background.innerHTML=icon(running?'pause':'play')
    background.setAttribute('aria-label',running?'Приостановить фоновое видео':'Запустить фоновое видео')
  }
  sound.setAttribute('aria-label','Включить звук')
  function filmUI(open,playing){
    hero.classList.toggle('playing',open)
    exit.hidden=!open
    watch.setAttribute('aria-pressed',playing)
    $('#watch use').setAttribute('href',playing?'#pause':'#play')
    $('#filmText').firstChild.nodeValue=playing?'Пауза':open?'Продолжить':'Смотреть фильм'
    updateTimer()
    backgroundUI()
  }
  function loadFilm(){
    if(!film.src || film.error)film.src='media/hero-'+(matchMedia('(orientation: portrait)').matches?'small':'01')+'.mp4'
  }
  film.onplaying=()=>{
    hero.classList.add('hasVideo')
    backgroundUI()
  }
  film.onpause=backgroundUI
  film.onerror=()=>hero.classList.remove('hasVideo')
  async function syncBackground(manual=false){
    if(!exit.hidden)return
    if(!visible||document.hidden||!auto){film.pause();return}
    loadFilm()
    try{await film.play()}
    catch(err){
      if(err.name==='AbortError')return
      auto=false
      backgroundUI()
      if(manual)notify('Фоновое видео недоступно.')
    }
  }
  background.onclick=()=>{auto=film.paused;syncBackground(true)}
  function stopFilm(){
    film.pause()
    filmUI(false,false)
    if(!auto)hero.classList.remove('hasVideo')
    syncBackground()
  }
  film.onloadedmetadata=updateTimer
  film.ontimeupdate=()=>{if(!exit.hidden)updateTimer()}
  watch.onclick=async()=>{
    if(!exit.hidden&&!film.paused){film.pause();filmUI(true,false);return}
    loadFilm()
    if(exit.hidden && film.readyState)film.currentTime=0
    if(resume){resume=false;listen()}
    filmUI(true,true)
    try{await film.play()}
    catch(err){if(err.name!=='AbortError'){auto=false;stopFilm();notify('Фильм недоступен. Попробуйте позже.')}}
  }
  exit.onclick=()=>{stopFilm();watch.focus()}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!exit.hidden)exit.click()})
  const filmObserver=new IntersectionObserver(([e])=>{
    visible=e.intersectionRatio>=.2
    if(e.intersectionRatio<.5&&!exit.hidden)stopFilm()
    else syncBackground()
  },{threshold:[.2,.5]})
  filmObserver.observe(hero)
  const stage=$('#stageFilm'),poster=$('#stagePoster'),toggle=$('#toggleStage')
  const consultation={src:poster.src,srcset:poster.srcset}
  let current=0,inView=false,requested=false
  function stageUI(playing){
    toggle.innerHTML=icon(playing?'pause':'play')
    toggle.setAttribute('aria-label',playing?'Приостановить этап':'Смотреть этап')
  }
  function pauseStage(){stage.pause();stageUI(false)}
  async function playStage(){
    requested=true
    if(!stage.src) stage.src='media/process-0'+(current+1)+'.mp4'
    try{
      await stage.play()
      if(!requested||document.hidden){pauseStage();return}
      poster.hidden=true
      stageUI(true)
      fade(stage)
    }catch(err){
      if(err.name==='AbortError')return
      requested=false
      poster.hidden=false
      stageUI(false)
      notify('Видео недоступно. Показана фотография этапа.')
    }
  }
  controls('#steps',steps,([name],i)=>'<small>0'+(i+1)+'</small>'+name,i=>{
    current=i
    pauseStage()
    stage.removeAttribute('src')
    stage.load()
    poster.hidden=false
    if(i){
      poster.src='media/process-0'+(i+1)+'.webp'
      poster.removeAttribute('srcset')
    }else if(poster.src!==consultation.src){
      poster.srcset=consultation.srcset
      poster.src=consultation.src
    }
    poster.alt=steps[i][0]
    stage.setAttribute('aria-label',steps[i][0])
    $('#narrative').textContent=steps[i][1]
    fade($('#narrative'))
    fade(poster)
    if(inView&&!reduce.matches&&!light) playStage()
    else requested=false
  })
  toggle.onclick=()=>{if(stage.paused)playStage();else{requested=false;pauseStage()}}
  function sync(){
    syncBackground()
    if(document.hidden||!inView)pauseStage()
    else if(requested&&stage.paused)playStage()
    if(document.hidden&&!exit.hidden){film.pause();filmUI(true,false)}
  }
  document.addEventListener('visibilitychange',sync)
  new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync()},{threshold:.05}).observe(stage)
  reduce.addEventListener('change',()=>{if(reduce.matches){requested=false;auto=false;pauseStage();stopFilm()}})
}

