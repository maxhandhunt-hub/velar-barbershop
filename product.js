import * as T from './vendor/three.module.js'

// Revolved jar profile. Draw only on load, resize and interaction.
export function display(canvas,gl,reduce){
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.1,30)
  camera.position.set(0,0,5.3)
  const jar=new T.Group()
  scene.add(jar)
  const texture=(w,h,paint)=>{
    const sheet=document.createElement('canvas')
    sheet.width=w;sheet.height=h
    paint(sheet.getContext('2d'),w,h)
    const tex=new T.CanvasTexture(sheet)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    return tex
  }
  const studio=texture(1024,512,(c,w,h)=>{
    c.fillStyle='#433d37';c.fillRect(0,0,w,h)
    for(const [x,y,width,height,color] of [
      [0,16,w,110,'#eee1cc'],[24,125,120,230,'#ffd59f'],[182,152,12,217,'#fff'],
      [318,90,70,240,'#fff7df'],[411,90,10,240,'#fff7df'],[696,70,130,300,'#ffe7c2'],
      [901,100,80,270,'#fff'],[0,377,w,136,'#20170f']]){
      c.fillStyle=color;c.fillRect(x,y,width,height)
    }
  })
  studio.mapping=T.EquirectangularReflectionMapping
  scene.environment=studio
  scene.environmentIntensity=1.6
  const label=texture(2048,256,(c,w,h)=>{
    c.fillStyle='#242322';c.fillRect(0,0,w,h)
    c.textAlign='center';c.fillStyle='#ffedce'
    c.font='94px Bodoni,serif';c.fillText('VELAR',w/2,141)
    c.font='500 18px Manrope';c.fillText('M A T T E    C L A Y',w/2,193)
    c.font='500 24px Manrope'
    c.fillText('МАТОВАЯ ГЛИНА',w/4,130)
    c.fillText('ДЛЯ ВОЛОС',w*.75,130)
    c.font='54px Bodoni,serif'
    for(const x of [0,w])c.fillText('VELAR',x,150)
  })
  label.wrapS=T.RepeatWrapping
  const rib=texture(1024,48,(c,w,h)=>{
    c.fillStyle='#777';c.fillRect(0,0,w,h)
    c.fillStyle='#eee'
    for(let x=0;x<w;x+=5)c.fillRect(x,0,2,h)
  })
  const brass=new T.MeshStandardMaterial({color:0xd7984b,roughness:.25,metalness:.92})
  const dark=new T.MeshStandardMaterial({color:0x252423,roughness:.32,metalness:.65})
  const surface=new T.MeshStandardMaterial({map:label,roughness:.46,metalness:.35})
  const lid=dark.clone()
  lid.bumpMap=rib;lid.bumpScale=.28
  function turn(points,material){
    const geometry=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),144)
    const mesh=new T.Mesh(geometry,material)
    mesh.rotation.y=Math.PI
    jar.add(mesh)
  }
  turn([[0,-.59],[.95,-.59],[.99,-.58],[1.02,-.55],[1.03,-.51],[1.03,-.49]],dark)
  turn([[1.03,-.49],[1.03,.26]],surface)
  turn([[1.03,.26],[1.03,.275],[1,.297],[1,.32]],dark)
  turn([[1,.295],[1.045,.295],[1.045,.32],[1,.32]],brass)
  turn([[1,.32],[1.057,.33],[1.057,.565]],lid)
  turn([[1.057,.565],[1.05,.59],[1.02,.61],[.99,.615],[.95,.615],[.93,.598],[0,.598]],dark)
  turn([[.94,.608],[.95,.616],[.96,.616]],brass)
  const key=new T.DirectionalLight(0xffecd4,2.3)
  key.position.set(-3,4,4);scene.add(key)
  const rim=new T.DirectionalLight(0xffddb6,3.6)
  rim.position.set(3,2,-3);scene.add(rim)
  jar.rotation.order='XYZ'
  jar.rotation.x=.27
  const draw=()=>renderer.render(scene,camera)
  function resize(){
    const {width,height}=canvas.parentElement.getBoundingClientRect()
    renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    draw()
  }
  const btn=document.querySelector('#rotate'), image=canvas.previousElementSibling
  canvas.hidden=false;resize()
  btn.hidden=false;image.hidden=true
  new ResizeObserver(resize).observe(canvas.parentElement)
  let drag,frame,target=0
  canvas.onpointerdown=e=>{
    cancelAnimationFrame(frame)
    canvas.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,jar.rotation.y,jar.rotation.x]
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onpointermove=e=>{
    if(!drag)return
    target=drag[2]+(e.clientX-drag[0])*.013
    jar.rotation.y=target
    jar.rotation.x=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.008,-.25,1.2)
    draw()
  }
  function rotate(angle){
    cancelAnimationFrame(frame)
    target+=angle
    function tick(){
      const diff=target-jar.rotation.y
      if(reduce.matches||Math.abs(diff)<.002) jar.rotation.y=target
      else{jar.rotation.y+=diff*.14;frame=requestAnimationFrame(tick)}
      draw()
    }
    tick()
  }
  canvas.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      rotate(e.key==='ArrowRight'?Math.PI/6:-Math.PI/6)
    }
  }
  btn.onclick=()=>rotate(Math.PI/2)
  canvas.onwebglcontextlost=()=>{canvas.hidden=true;btn.hidden=true;image.hidden=false}
}
