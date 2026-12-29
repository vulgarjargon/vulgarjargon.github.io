// Keep the logo fixed and fit a new engraving between Writings and Contact.
const seam = 375
const stretch = 1.07
;(() => {
  const plate = document.querySelector('.plate')
  const sight = document.querySelector('#sight')
  // Coordinates in the original 2172 x 724 artwork, including both jagged tips.
  const edge = new Path2D(`M26 41 Q114 25 211 19 L233 18 Q270 33 346 39 L418 36 500 40 535 36
    603 42 697 42 776 38 841 46 912 39 1052 46 1173 42 1242 47 1329 47 1443 49 1537 43
    1571 47 Q1671 80 1763 45 Q1692 77 1639 122 L1588 140 1490 151 1395 148 1306 151
    1244 146 1159 151 1061 150 981 146 891 150 832 147 750 151 674 144 600 151 477 156
    374 148 293 169 215 168 156 159 Q78 153 26 194 Q117 110 112 79 Q106 43 26 41Z`)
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
    const bounds = plate.getBoundingClientRect()
    const scale = 2172 / bounds.width
    const x = (event.clientX - bounds.left) * scale
    const y = (event.clientY - bounds.top) * scale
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
    ctx.drawImage(image,seam,0,1460,198,seam,0,1460*stretch,198)
    const fade = ctx.createLinearGradient(1857,0,1906,0)
    fade.addColorStop(0,'black')
    fade.addColorStop(1,'transparent')
    ctx.globalCompositeOperation='destination-in'
    ctx.fillStyle=fade
    ctx.fillRect(0,0,2172,198)
    const lower = ctx.createLinearGradient(0,157,0,198)
    lower.addColorStop(0,'black')
    lower.addColorStop(1,'transparent')
    ctx.fillStyle=lower
    ctx.fillRect(0,0,2172,198)
    ctx.globalCompositeOperation='source-over'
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
    const spans=[[408,534],[585,791],[842,1157],[1208,1365],[1416,1711]]
    function update(){
      ctx.putImageData(surface,0,0)
      links.forEach((link,i)=>{
        const [left,right]=spans[i]
        const label=link.textContent
        const active=link.hasAttribute('aria-current')
        ctx.save()
        ctx.font='59px "Times New Roman", serif'
        ctx.translate(left,117)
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
    }
    new MutationObserver(update).observe(plate,{subtree:true,attributes:true,attributeFilter:['aria-current']})
    update()
  }
  image.src='assets/reference.png'
})()
