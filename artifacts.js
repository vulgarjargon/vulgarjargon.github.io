const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const random = (min, max) => min + Math.random() * (max - min)
const pick = list => list[Math.floor(Math.random() * list.length)]

const artifacts = document.querySelector('.artifacts')

function makeGlyph() {
  const glyph = document.createElement('span')
  glyph.textContent = pick(letters)
  glyph.style.color = `hsl(${random(0, 360)} 84% 45%)`
  artifacts.append(glyph)
  return glyph
}

function burst(glyph) {
  const {left, top, width, height} = glyph.getBoundingClientRect()
  const phase = random(0, 2 * Math.PI)
  for (let i = 0; i < 14; i++) {
    const fragment = makeGlyph()
    const angle = phase + (i + Math.random()) * 2 * Math.PI / 14
    const distance = random(65, 225)
    const x = Math.cos(angle) * distance
    const y = Math.sin(angle) * distance
    fragment.style.left = left + width / 2 + 'px'
    fragment.style.top = top + height / 2 + 'px'
    fragment.style.fontSize = Math.max(13, height * random(.45, .85)) + 'px'
    const scatter = fragment.animate([
      {transform: 'translate(-50%, -50%)', opacity: .85},
      {opacity: .65, offset: .55},
      {transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${random(-160, 160)}deg) scale(.45)`, opacity: 0}
    ], {duration: random(600, 1100), easing: 'cubic-bezier(.15,.6,.35,1)'})
    scatter.onfinish = () => fragment.remove()
  }
}

function drift(delay) {
  const glyph = makeGlyph()
  glyph.className = 'drifter'
  glyph.style.top = random(4, 89) + '%'
  glyph.style.fontSize = `clamp(18px, ${random(3, 6)}vmin, 64px)`
  const flight = glyph.animate([
    {transform: 'translateX(-100%)', opacity: 0, visibility: 'visible'},
    {opacity: .5, offset: .14},
    {opacity: .5, offset: .82},
    {transform: 'translateX(100vw)', opacity: 0, visibility: 'visible'}
  ], {duration: random(2400, 4600), delay, direction: pick(['normal', 'reverse'])})
  function replace() {
    if (!glyph.isConnected) return
    glyph.remove()
    drift(random(500, 2200))
  }
  flight.onfinish = replace
  glyph.onpointerdown = event => {
    if (event.button !== 0) return
    glyph.setPointerCapture(event.pointerId)
    flight.pause()
  }
  glyph.onlostpointercapture = () => {
    if (flight.playState === 'paused') flight.play()
  }
  glyph.onclick = event => {
    event.stopPropagation()
    burst(glyph)
    flight.cancel()
    replace()
  }
}

function startArtifacts() {
  artifacts.replaceChildren()
  if (motion.matches) return
  drift(-900)
  drift(800)
  drift(2100)
}

if (window === window.top) {
  document.fonts.load('1em Veyruna').then(() => {
    startArtifacts()
    motion.addEventListener('change', startArtifacts)
  })
}
