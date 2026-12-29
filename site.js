const $ = id => document.getElementById(id)
const dialog = $('message')
const local = ['localhost','127.0.0.1'].includes(location.hostname)
const auth = authOrigin || (local ? location.origin : '')
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
function show(title,text) {
  $('heading').textContent=title
  $('details').textContent=text
  dialog.showModal()
}
dialog.onclick=e=>{if(e.target===dialog){
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close()
}}
$('dismiss').onclick=()=>dialog.close()
function patreon(){
  if(!auth) return show('Patreon','Patreon sign-in is not connected.')
  const url=auth+'/account'
  if(local && !authOrigin) {
    fetch('/configured').then(r=>r.ok?r.json():false).then(ready=>{
      if(ready) location.assign(url)
      else show('Patreon','This local preview has no Patreon credentials.')
    }).catch(()=>show('Patreon','The sign-in service is unavailable.'))
  } else location.assign(url)
}
$('login').onclick=()=>patreon()
$('login').setAttribute('aria-label','Patreon login and account')
const gallery = $('gallery')
let activeArt = 0

const feature = $('feature')
const featured = feature.querySelector('img')
const thumbnails = $('upcoming')
let artZoom = 1
let artX = 0, artY = 0
let artDrag = null
let dragged = false

function resetArt() {
  artZoom = 1
  artX = artY = 0
  featured.style.translate = ''
  featured.style.scale = ''
  featured.style.transformOrigin = ''
}

featured.draggable = false
featured.onpointerdown = e => {
  if (e.pointerType === 'touch' || e.button !== 0) return
  dragged = false
  artDrag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:artX, top:artY}
  featured.setPointerCapture(e.pointerId)
}
featured.onlostpointercapture = () => {
  artDrag = null
  featured.classList.remove('dragging')
}

function scaleArt(next, event) {
  if (artZoom === 1 && event && next > 1) {
    const rect = featured.getBoundingClientRect()
    featured.style.transformOrigin = (event.clientX - rect.left) + 'px ' + (event.clientY - rect.top) + 'px'
  } else if (artZoom === 1 && next < 1) featured.style.transformOrigin = ''
  artZoom = next
  featured.style.scale = next
}

feature.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey || !e.deltaY) return
  e.preventDefault()
  const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? feature.clientHeight : 1)
  let next = Math.max(.5, Math.min(4, artZoom * Math.exp(-delta * .0016)))
  if ((artZoom - 1) * (next - 1) < 0 || Math.abs(next - 1) < .001) next = 1
  scaleArt(next, e)
}, {passive:false})

function populateGallery(index = activeArt) {
  if (!thumbnails.childElementCount) {
    artworks.forEach(([slug,,description], i) => {
      const button = document.createElement('button')
      const img = new Image()
      img.src = 'art/thumbs/'+slug+'.webp'
      img.alt = description
      button.append(img)
      const direction = Math.random() < 0.5 ? -1 : 1
      button.style.rotate = direction * (1 + Math.random() * 2) + 'deg'
      button.setAttribute('aria-label', 'Select '+description)
      button.onclick = () => populateGallery(i)
      thumbnails.append(button)
    })
  }
  activeArt = (index + artworks.length) % artworks.length
  thumbnails.querySelector('[aria-current]')?.removeAttribute('aria-current')
  thumbnails.children[activeArt].setAttribute('aria-current', 'true')
  const [id,,alt] = artworks[activeArt]
  const src = 'art/'+id+'.webp'
  if (featured.getAttribute('src') !== src) {
    const switching = featured.hasAttribute('src')
    resetArt()
    featured.onload = () => {
      if (switching && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        featured.animate([{opacity:.78, scale:.992}, {opacity:1, scale:1}], {duration:160, easing:'ease-out'})
      }
    }
    featured.src = src
  }
  if (!gallery.hidden && location.hash.startsWith('#art/')) history.replaceState(null, '', '#art/'+id)
  featured.alt = alt
}

feature.onpointermove = e => {
  if (e.pointerType === 'touch') return
  if (artDrag && artDrag.id === e.pointerId) {
    const dx = e.clientX - artDrag.x, dy = e.clientY - artDrag.y
    if (!dragged && Math.hypot(dx,dy) < 4) return
    dragged = true
    featured.classList.add('dragging')
    artX = artDrag.left + dx
    artY = artDrag.top + dy
    featured.style.translate = artX+'px '+artY+'px'
    return
  }
  const rect = feature.getBoundingClientRect()
  const x = Math.max(-.5, Math.min(.5, (e.clientX - rect.left) / rect.width - .5))
  const y = Math.max(-.5, Math.min(.5, (e.clientY - rect.top) / rect.height - .5))
  featured.style.setProperty('--pitch', -6*y+'deg')
  featured.style.setProperty('--yaw', 8*x+'deg')
}
feature.onpointerleave = () => {
  featured.style.removeProperty('--pitch')
  featured.style.removeProperty('--yaw')
}
document.addEventListener('keydown',e=>{
  if(gallery.hidden || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
  if(e.key==='Escape') resetArt()
  if(e.key==='ArrowRight') populateGallery(activeArt+1)
  if(e.key==='ArrowLeft') populateGallery(activeArt-1)
})
let gesture
gallery.ontouchstart=e=>{gesture=e.touches[0]}
gallery.ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-gesture.clientX
  const dy=e.changedTouches[0].clientY-gesture.clientY
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)) populateGallery(activeArt-Math.sign(dx))
}

history.scrollRestoration = 'manual'
const feed = $('feed')
const articles = [...document.querySelectorAll('#essays article')]

// Витрина. Вставляй ссылки в порядке показа, например '#art/DeZNtS2GIVa' или '#writings/earth'.
const showcase = []

function populateFeed() {
  for (const href of showcase) {
    const [type, id] = href.slice(1).split('/')
    const tile = document.createElement('a')
    tile.href = href
    tile.className = 'tile '+type
    if (type === 'art') {
      const art = artworks.find(([slug]) => slug === id)
      if (!art) continue
      const img = new Image()
      img.loading = 'lazy'
      img.alt = art[2]
      img.src = 'art/thumbs/'+id+'.webp'
      tile.append(img)
    } else if (type === 'writings') {
      const article = articles.find(item => item.id === id)
      if (!article) continue
      const label = document.createElement('span')
      label.className = 'tile-label'
      label.textContent = type
      label.insertAdjacentHTML('beforeend', icon('up'))
      const title = document.createElement('span')
      title.className = 'tile-title'
      title.textContent = article.querySelector('h1').textContent
      tile.append(label, title, article.querySelector('time').cloneNode(true))
    } else continue
    feed.append(tile)
  }
}

function route() {
  window.scrollTo({top:0,left:0,behavior:'instant'})
  const [path, slug] = location.hash.slice(1).split('/')
  const section = path || 'home'
  for (const link of document.querySelectorAll('.plate a')) {
    if (link.hash === '#' + section) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  dialog.close()
  if (section === 'home' && showcase.length && !feed.childElementCount) populateFeed()
  feed.hidden = section !== 'home' || !feed.childElementCount
  gallery.hidden = section !== 'art'
  $('essays').hidden = section !== 'writings'
  $('contacts').hidden = section !== 'contact'
  $('shop').hidden = section !== 'shop'
  $('toys').hidden = $('tool-page').hidden = true
  if (!gallery.hidden) {
    const index = artworks.findIndex(([id]) => id === slug)
    populateGallery(index < 0 ? activeArt : index)
  }
  if (!$('essays').hidden) {
    const selected = articles.find(article => article.id === slug)
    for (const article of articles) article.hidden = !!selected && selected !== article
    document.querySelector('.back').hidden = !selected
  }
  if (section === 'tools') showTools(slug)
  else $('tool-visual').replaceChildren()
  const heading = $('tool-page').hidden ? document.querySelector('nav [aria-current]')?.textContent : $('tool-name').textContent
  document.title = heading ? heading + ' — vulgarjargon' : 'vulgarjargon'
  if (!feed.hidden) window.scrollTo(0, history.state?.feedY || 0)
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  event.preventDefault()
  if (feed.contains(link)) history.replaceState({feedY:window.scrollY}, '')
  if ($('toys').contains(link)) history.replaceState({toolsY:window.scrollY}, '')
  if (location.hash !== link.hash) history.pushState(null, '', link.hash)
  else if (link.hash === '#home') history.replaceState(null, '')
  route()
})
window.addEventListener('hashchange',route)
route()
