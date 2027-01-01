const alphabet = document.querySelector('section div')

function recolor() {
  for (const letter of alphabet.children) {
    const hue = Math.floor(Math.random() * 360)
    const lightness = hue > 40 && hue < 185 ? 39 : 54
    letter.style.color = `hsl(${hue} 88% ${lightness}%)`
    letter.style.setProperty('--edge', `hsl(${hue} 80% ${lightness - 16}%)`)
  }
}

for (const character of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234') {
  const letter = document.createElement('span')
  letter.textContent = character
  alphabet.append(letter)
}
recolor()
document.fonts.load('1em Veyruna').then(() => {
  alphabet.style.opacity = 1
})
document.addEventListener('click', recolor)
