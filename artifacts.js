const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const random = (min, max) => min + Math.random() * (max - min)
const pick = list => list[Math.floor(Math.random() * list.length)]

const artifacts = document.querySelector('.artifacts')

function drift(delay) {
  const glyph = document.createElement('span')
  glyph.textContent = pick(letters)
  glyph.style.top = random(4, 89) + '%'
  glyph.style.fontSize = `clamp(18px, ${random(3, 6)}vmin, 64px)`
  glyph.style.color = `hsl(${random(0, 360)} 84% 45%)`
  artifacts.append(glyph)
  const flight = glyph.animate([
    {transform: 'translateX(-100%)', opacity: 0},
    {opacity: .5, offset: .14},
    {opacity: .5, offset: .82},
    {transform: 'translateX(100vw)', opacity: 0}
  ], {duration: random(2400, 4600), delay, direction: pick(['normal', 'reverse'])})
  flight.onfinish = () => {
    if (!glyph.isConnected) return
    glyph.remove()
    drift(random(500, 2200))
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
