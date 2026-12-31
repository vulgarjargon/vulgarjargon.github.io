// Keep the logo fixed while stretching the plate.
const seam = 375
const stretch = 1.07
// Coordinates in the original 2172 x 724 artwork, including both jagged tips.
const edge = new Path2D(`M26 41 Q96 20 199 18 L214 22 251 28 314 38 377 36 410 39 469 35
  550 41 575 41 602 44 700 41 773 42 830 37 884 43 933 39 976 44 1048 42
  1130 45 1175 42 1210 45 1243 42 1275 45 1318 42 1369 48 1427 49 1509 42
  1534 43 1580 50 Q1657 77 1763 45 Q1686 83 1639 126 L1586 141 1524 145
  1488 153 1417 149 1390 149 1334 154 1274 153 1198 149 1103 154 1052 153
  979 148 919 154 874 151 795 155 731 155 650 152 590 157 470 158 385 157
  338 162 302 170 213 169 Q112 145 26 194 Q100 129 80 114 C133 78 126 42 26 41Z`)
;(() => {
  const plate = document.querySelector('.plate')
  const sight = document.querySelector('#sight')
  const ctx = document.createElement('canvas').getContext('2d')
  sight.innerHTML = `<svg viewBox="-40 -40 80 80" focusable="false">
    <circle r="20" stroke-dasharray="23.416 8" stroke-dashoffset="-4"/>
    <path d="M-34 0H-9 M9 0H34 M0 -34V-9 M0 9V34"/>
    <path stroke-width=".9" d="M-27 -2v4 M27 -2v4 M-2 -27h4 M-2 27h4"/>
    <circle r="7" opacity=".75" stroke-width=".75"/>
  </svg>`
  function hide() {
    sight.hidden = true
    plate.classList.remove('tracking')
    sight.classList.remove('pressed')
  }
  function track(event) {
    if (event.pointerType === 'touch' && !event.buttons) return hide()
    const bounds = plate.querySelector('canvas').getBoundingClientRect()
    const scale = 2172 / bounds.width
    const x = (event.clientX - bounds.left) * scale
    const y = (event.clientY - bounds.top) * 198 / bounds.height
    const originalX = x < seam ? x : seam + (x-seam)/stretch
    if (!ctx.isPointInPath(edge,originalX,y)) return hide()
    sight.style.transform = 'translate3d('+ event.clientX +'px,'+event.clientY+'px,0)'
    if (sight.hidden) {
      plate.classList.add('tracking')
      sight.hidden = false
    }
    sight.classList.toggle('pressed',Boolean(event.buttons))
  }
  for (const type of ['pointerenter','pointermove','pointerdown','pointerup']) plate.addEventListener(type,track)
  for (const type of ['pointercancel','pointerleave']) plate.addEventListener(type,hide)
  for (const type of ['blur','scroll','resize','hashchange']) window.addEventListener(type,hide)
  document.addEventListener('visibilitychange',hide)
  document.addEventListener('keydown',hide)
})()

// Render the complete row in one typeface on the extended plate.
;(() => {
  const plate = document.querySelector('.plate')
  const links = [...plate.querySelectorAll('nav a')]
  const layer = document.createElement('canvas')
  layer.width = 2172
  layer.height = 198
  layer.setAttribute('aria-hidden','true')
  plate.prepend(layer)
  const ctx = layer.getContext('2d')
  const image = new Image()
  image.onload = () => {
    // Clip each section in source coordinates so the glass stays independent.
    ctx.save()
    ctx.clip(edge)
    ctx.drawImage(image,0,0,seam,198,0,0,seam,198)
    ctx.restore()
    ctx.save()
    ctx.translate(seam,0)
    ctx.scale(stretch,1)
    ctx.translate(-seam,0)
    ctx.clip(edge)
    ctx.drawImage(image,seam,0,1460,198,seam,0,1460,198)
    ctx.restore()
    // Reflect the grain just above and below the old lettering into the type area.
    const surface=ctx.getImageData(0,0,2172,198)
    const pixels=surface.data
    const grain=pixels.slice()
    for(let y=64;y<133;y++) {
      const blend=Math.min(1,(y-64)/10,(132-y)/9)
      const weight=(y-64)/68
      const top=60+Math.abs((y-64)%24-12)
      const bottom=125+Math.abs((y-64)%18-9)
      for(let x=401;x<1714;x++){
        const mask=blend*Math.min(1,(x-401)/7,(1714-x)/7)
        for(let c=0;c<3;c++){
          const i=(y*2172+x)*4+c
          const sx=x+Math.round(1.8*Math.sin(y*.63+x*.21))
          const a=grain[(top*2172+sx)*4+c]
          const b=grain[(bottom*2172+sx)*4+c]
          const clean=grain[(bottom*2172+sx-241)*4+c]
          const edge=Math.min(1,Math.max(0,(x-1610)/55))
          pixels[i]+=mask*((a*(1-weight)+b*weight)*(1-edge)+clean*edge-pixels[i])
        }
      }
    }
    const mobile=matchMedia('(max-width:740px)')
    const desktopSpans=[[430,567],[712,936],[1081,1252],[1397,1711]]
    const mobileSpans=[[397,591],[621,930],[960,1214],[1244,1705]]
    let previous
    function update(){
      const current=links.findIndex(link=>link.hasAttribute('aria-current'))
      if(current===previous) return
      if(previous===undefined) ctx.putImageData(surface,0,0)
      links.forEach((link,i)=>{
        if(previous!==undefined && i!==previous && i!==current) return
        const [left,right]=(mobile.matches ? mobileSpans : desktopSpans)[i]
        if(previous!==undefined) ctx.putImageData(surface,0,0,left-18,50,right-left+36,92)
        const label=link.textContent
        const active=link.hasAttribute('aria-current')
        ctx.save()
        ctx.font=mobile.matches ? '96px "Times New Roman", serif' : '59px "Times New Roman", serif'
        ctx.translate(left,mobile.matches ? 130 : 117)
        ctx.scale((right-left)/ctx.measureText(label).width,1)
        ctx.shadowBlur=2
        ctx.shadowColor='#fffaf0'
        ctx.fillStyle='#f2eae0'
        ctx.fillText(label,0,2)
        ctx.shadowColor='#100c0a'
        ctx.shadowBlur=3
        ctx.fillStyle='#171310'
        ctx.fillText(label,0,-1.5)
        ctx.shadowBlur=0
        const ink=ctx.createLinearGradient(0,-40,0,0)
        ink.addColorStop(0,active?'#480000':'#151210')
        ink.addColorStop(.42,active?'#ab0800':'#4b4543')
        ink.addColorStop(1,active?'#770000':'#272221')
        ctx.fillStyle=ink
        ctx.fillText(label,0,0)
        ctx.restore()
      })
      previous=current
    }
    mobile.addEventListener('change',()=>{
      previous=undefined
      update()
    })
    new MutationObserver(update).observe(plate,{subtree:true,attributes:true,attributeFilter:['aria-current']})
    update()
  }
  image.src='assets/reference.webp'
})()
