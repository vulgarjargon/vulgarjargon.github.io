const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const walls = document.querySelectorAll('.wall')
const random = (min, max) => min + Math.random() * (max - min)
const pick = list => list[Math.floor(Math.random() * list.length)]

function writeMessage(wall, row, rows, near, far, initial) {
  const line = document.createElement('div')
  line.className = 'message'
  const size = Math.min(random(8, 11), 68 * innerHeight / innerWidth / rows)
  const start = random(near, near + (far - near) * .18)
  const count = Math.min(Math.floor((far - start) / (size * 1.2)), Math.floor(random(4, 11)))
  line.style[wall.classList.contains('left') ? 'left' : 'right'] = start + 'vw'
  line.style.top = (row + random(.4, .6)) * 100 / rows + '%'
  line.style.fontSize = size + 'vw'
  const hue = random(0, 360)
  for (let i = 0; i < count; i++) {
    const glyph = document.createElement('span')
    glyph.textContent = pick(letters)
    glyph.style.color = `hsl(${hue + random(-60, 60)} 82% 46%)`
    if (i && i % 4 === 0) glyph.style.marginLeft = '.45em'
    line.append(glyph)
  }
  wall.append(line)
  if (motion.matches) return
  const duration = random(6500, 13000)
  const delay = initial ? -random(1200, duration * .88) : random(100, 1300)
  const fade = line.animate([
    {opacity: 0}, {opacity: 1, offset: .14},
    {opacity: 1, offset: .8}, {opacity: 0}
  ], {duration, delay, fill: 'both'})
  if (!initial) {
    Array.from(line.children, (glyph, i) => glyph.animate(
      [{opacity: 0}, {opacity: 1}], {duration: 400, delay: delay + i * 115, fill: 'backwards'}
    ))
  }
  fade.onfinish = () => {
    if (!line.isConnected) return
    line.remove()
    writeMessage(wall, row, rows, near, far, false)
  }
}

function populate() {
  const rows = Math.min(9, Math.max(3, Math.round(6 * innerHeight / innerWidth)))
  for (const wall of walls) {
    wall.replaceChildren()
    for (let row = 0; row < rows; row++) {
      for (const [near, far] of [[2, 94], [105, 195], [205, 295], [305, 395], [405, 495]]) {
        writeMessage(wall, row, rows, near, far, true)
      }
    }
  }
}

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

document.fonts.load('1em Veyruna').then(() => {
  startArtifacts()
  motion.addEventListener('change', startArtifacts)
  populate()
  document.addEventListener('click', populate)
  motion.addEventListener('change', populate)
  let resize
  window.addEventListener('resize', () => {
    clearTimeout(resize)
    resize = setTimeout(populate, 150)
  })
})
