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
  const url=auth+'/account'+(authOrigin && !document.documentElement.classList.contains('paid-preview')?'?return=tools':'')
  if(local && !authOrigin) {
    fetch('/configured').then(r=>r.ok?r.json():false).then(ready=>{
      if(ready) location.assign(url)
      else show('Patreon','This local preview has no Patreon credentials.')
    }).catch(()=>show('Patreon','The sign-in service is unavailable.'))
  } else location.assign(url)
}
$('login').onclick=()=>patreon()
const gallery = $('gallery')
const printRequest = $('print-request')
const printForm = printRequest.querySelector('form')
const printStatus = $('print-status')
const printHint = printStatus.textContent
const printButton = printForm.querySelector('[type=submit]')
$('print-art').onclick = () => {
  printForm.hidden = false
  $('print-sent').hidden = true
  printStatus.textContent = printHint
  $('print-work').textContent = artworks[activeArt][2]
  printRequest.showModal()
}
printRequest.querySelector('.icon').onclick = () => printRequest.close()
printForm.onsubmit = async event => {
  event.preventDefault()
  if (printButton.disabled) return
  const data = new URLSearchParams(new FormData(printForm))
  data.set('artwork', artworks[activeArt][0])
  printButton.disabled = true
  $('print-art').disabled = true
  for (const input of printForm.querySelectorAll('input')) input.disabled = true
  printStatus.textContent = 'Sending…'
  try {
    const endpoint = authOrigin || 'https://vulgarjargon-members.vulgarjargon.workers.dev'
    const response = await fetch(endpoint + '/print-request', {
      method:'POST', body:data, credentials:'omit', signal:AbortSignal.timeout(15000)
    })
    if (response.status !== 201) throw response
    printForm.hidden = true
    $('print-sent').hidden = false
    printForm.reset()
  } catch (error) {
    printStatus.textContent = error.status === 429
      ? 'Too many requests. Try again in a minute.'
      : 'Couldn’t confirm delivery. Please try again.'
  } finally {
    $('print-art').disabled = printButton.disabled = false
    for (const input of printForm.querySelectorAll('input')) input.disabled = false
  }
}
// Shuffle once per page load so gallery navigation keeps the same order.
for (let i = artworks.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1))
  const item = artworks[i]
  artworks[i] = artworks[j]
  artworks[j] = item
}
let activeArt = 0

const feature = $('feature')
const photo = feature.querySelector('img')
let featured = photo
const reducedArtMotion = matchMedia('(prefers-reduced-motion: reduce)')

const player = $('cd-player')
const sample = player.querySelector('audio')
const playButton = player.querySelector('button')
const seek = player.querySelector('input')
const elapsed = player.querySelector('time')
const trackName = player.querySelector('span')
const covers = new Map(artworks.filter(row => row[3]).map(([id,,,ext]) => [id, 'art/'+id+'.'+ext]))
sample.onerror = () => { elapsed.textContent = 'Error' }

function playSample() {
  sample.play().catch(error => {
    if (error.name !== 'AbortError' && sample.error && !sample.onerror) elapsed.textContent = 'Error'
  })
}
function stopSample() {
  sample.pause()
  if (sample.currentTime) sample.currentTime = 0
}
function syncSample() {
  const seconds = sample.currentTime
  seek.value = seconds
  seek.style.setProperty('--progress', 100*seconds/seek.max+'%')
  elapsed.textContent = Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
playButton.onclick = () => sample.paused ? playSample() : sample.pause()
sample.onplay = sample.onpause = () => {
  player.classList.toggle('playing',!sample.paused)
  playButton.setAttribute('aria-label',(sample.paused ? 'Play ' : 'Pause ')+trackName.textContent)
}
sample.ontimeupdate = syncSample
sample.onloadedmetadata = () => { seek.max = sample.duration }
seek.oninput = () => {
  sample.currentTime = Number(seek.value)
  syncSample()
}

function makeCD(id) {
  const cd = document.createElement('span')
  cd.className = 'cd'
  cd.style.setProperty('--offset', (Number(id.slice(-1)) * 43 - 70)+'deg')
  cd.innerHTML = '<span class="disc"></span><span class="jewel"></span>'
  cd.style.setProperty('--cover', 'url('+covers.get(id)+')')
  return cd
}

function reflectCD(cd, x, y) {
  if (reducedArtMotion.matches) return
  cd.style.setProperty('--spin', (x*94 - y*62)+'deg')
  cd.style.setProperty('--shine', (x*85 + y*33)+'%')
}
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
  featured.classList.remove('zoomed')
  featured.style.transformOrigin = ''
}

let artViewportWidth = window.innerWidth
window.addEventListener('resize', () => {
  if (window.innerWidth === artViewportWidth) return
  artViewportWidth = window.innerWidth
  if (artZoom !== 1 || artX || artY) resetArt()
})

featured.draggable = false
feature.onpointerdown = e => {
  if (e.target !== featured) return
  if (e.pointerType === 'touch' || e.button !== 0) return
  dragged = false
  artDrag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:artX, top:artY}
  featured.setPointerCapture(e.pointerId)
}
feature.onlostpointercapture = () => {
  artDrag = null
  featured.classList.remove('dragging')
}

function scaleArt(next, event) {
  if (next === artZoom) return
  if (artZoom === 1 && event && next > 1) {
    const rect = featured.getBoundingClientRect()
    featured.style.transformOrigin = (event.clientX - rect.left) + 'px ' + (event.clientY - rect.top) + 'px'
  } else if (artZoom === 1 && next < 1) featured.style.transformOrigin = ''
  if (next > 1 && artZoom <= 1) {
    resetTilt()
    loadArtwork(true)
  }
  featured.classList.toggle('zoomed', next > 1)
  artZoom = next
  featured.style.scale = next
}

feature.addEventListener('wheel', e => {
  if (featured.matches('iframe') || e.ctrlKey || e.metaKey || !e.deltaY) return
  e.preventDefault()
  const delta = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? feature.clientHeight : 1)
  let next = Math.max(.5, Math.min(4, artZoom * Math.exp(-delta * .0016)))
  if ((artZoom - 1) * (next - 1) < 0 || Math.abs(next - 1) < .001) next = 1
  scaleArt(next, e)
}, {passive:false})

let artRequest
const zoomId = 'DcgYMZ2GOgr'
const zoomURL = "https://vulgarjargon.github.io/20k/"

function loadArtwork(full = false) {
  const [id,,alt,,slug] = artworks[activeArt]
  if (featured.dataset.id !== id && !player.hidden) {
    stopSample()
    player.hidden = true
  }
  if (id === zoomId) {
    if (featured.dataset.id === id) return
    if (artRequest) artRequest.removeAttribute('src')
    artRequest = null
    resetArt()
    featured = document.createElement('iframe')
    featured.dataset.id = id
    featured.title = alt
    featured.allowFullscreen = true
    featured.src = zoomURL
    feature.replaceChildren(featured)
    return
  }
  if (id.startsWith('record-')) {
    if (featured.dataset.id === id) return
    if (artRequest) artRequest.removeAttribute('src')
    artRequest = null
    resetArt()
    featured = makeCD(id)
    featured.dataset.id = id
    featured.setAttribute('role','img')
    featured.setAttribute('aria-label',alt)
    feature.replaceChildren(featured)
    if (covers.has(id)) {
      trackName.textContent = alt
      player.setAttribute('aria-label',alt+' preview')
      playButton.setAttribute('aria-label','Play '+alt)
      const link = player.querySelector('a')
      link.href = 'https://soundcloud.com/vulgarjargon/'+slug
      link.title = 'Listen to '+alt+' on SoundCloud'
      link.setAttribute('aria-label',link.title)
      sample.src = 'art/'+id+'.mp3?v=preview'
      syncSample()
      player.hidden = false
      feature.append(player)
    }
    return
  }
  if (featured !== photo) {
    featured = photo
    delete photo.dataset.id
    feature.replaceChildren(photo)
  }
  const meta = typeof previews === 'undefined' ? null : previews[id]
  const original = 'art/'+id+'.webp'
  const src = full || !meta ? original : 'art/display/'+id+'.webp'
  if (featured.dataset.id !== id) {
    resetArt()
    featured.dataset.id = id
    featured.alt = alt
    if (artRequest) artRequest.removeAttribute('src')
    artRequest = null
    if (!meta) {
      featured.removeAttribute('width')
      featured.removeAttribute('height')
      featured.src = original
      return
    }
    featured.width = meta[0]
    featured.height = meta[1]
    featured.src = 'art/grid/'+id+'.webp'
  }
  if (featured.getAttribute('src') === original || featured.getAttribute('src') === src || artRequest?.getAttribute('src') === src) return
  if (artRequest) artRequest.removeAttribute('src')
  const next = artRequest = new Image()
  next.fetchPriority = 'high'
  next.onload = async () => {
    // Keep the preview visible while the browser decodes the larger image.
    if (next.decode) await next.decode().catch(() => {})
    if (next !== artRequest) return
    artRequest = null
    featured.src = src
  }
  next.onerror = () => {
    if (next !== artRequest) return
    artRequest = null
    if (src !== original) loadArtwork(true)
    else if (featured.getAttribute('src') !== 'art/display/'+id+'.webp') featured.src = 'art/thumbs/'+id+'.webp'
  }
  next.src = src
}

const gridLoader = window.IntersectionObserver && new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    const img = entry.target
    gridLoader.unobserve(img)
    img.src = img.dataset.src
  }
}, {rootMargin:'180px'})

function populateGallery(index = activeArt) {
  if (!thumbnails.childElementCount) {
    artworks.forEach(([slug,,description], i) => {
      const button = document.createElement('button')
      if (slug === zoomId) {
        button.className = 'zoom-tile'
        button.innerHTML = '<img src="art/grid/20k.webp" alt="20K">'
      } else if (slug.startsWith('record-')) {
        const cd = makeCD(slug)
        button.className = 'cd-tile'
        button.append(cd)
        button.onpointermove = e => {
          const r = button.getBoundingClientRect()
          reflectCD(cd, (e.clientX-r.left)/r.width-.5, (e.clientY-r.top)/r.height-.5)
        }
        button.onpointerleave = () => reflectCD(cd,0,0)
      } else {
        const img = new Image()
        img.decoding = 'async'
        img.fetchPriority = 'low'
        const src = (typeof previews !== 'undefined' && previews[slug] ? 'art/grid/' : 'art/thumbs/')+slug+'.webp'
        img.alt = description
        if (gridLoader) {
          img.dataset.src = src
          gridLoader.observe(img)
        } else img.src = src
        button.append(img)
      }
      const direction = Math.random() < 0.5 ? -1 : 1
      button.style.rotate = direction * (1 + Math.random() * 2) + 'deg'
      button.setAttribute('aria-label', 'Select '+description)
      button.onclick = () => {
        populateGallery(i)
        if (covers.has(slug)) playSample()
        if (feature.getBoundingClientRect().top < 0) {
          window.scrollTo({top:0,behavior:reducedArtMotion.matches ? 'instant' : 'smooth'})
        }
      }
      thumbnails.append(button)
    })

  }
  activeArt = (index + artworks.length) % artworks.length
  thumbnails.querySelector('[aria-current]')?.removeAttribute('aria-current')
  thumbnails.children[activeArt].setAttribute('aria-current', 'true')
  loadArtwork(artZoom > 1 && featured.dataset.id === artworks[activeArt][0])
  if (!gallery.hidden && location.hash.startsWith('#art/')) history.replaceState(null, '', '#art/'+artworks[activeArt][0])
}

feature.onpointermove = e => {
  if (player.contains(e.target)) return
  if (e.pointerType === 'touch' && featured === photo) return
  if (artDrag && artDrag.id === e.pointerId) {
    const dx = e.clientX - artDrag.x, dy = e.clientY - artDrag.y
    if (!dragged && Math.hypot(dx,dy) < 4) return
    dragged = true
    featured.classList.add('dragging')
    artX = artDrag.left + dx
    artY = artDrag.top + dy
    featured.style.translate = artX+'px '+artY+'px'
    if (featured === photo) return
  }
  if (featured.matches("iframe") || artZoom > 1 || reducedArtMotion.matches) return
  const rect = feature.getBoundingClientRect()
  const x = Math.max(-.5, Math.min(.5, (e.clientX - rect.left) / rect.width - .5))
  const y = Math.max(-.5, Math.min(.5, (e.clientY - rect.top) / rect.height - .5))
  if (featured !== photo) reflectCD(featured,x,y)
  featured.style.setProperty('--pitch', -6*y+'deg')
  featured.style.setProperty('--yaw', 8*x+'deg')
}
feature.onpointerleave = resetTilt
function resetTilt() {
  if (featured.matches("iframe") || artZoom > 1) return
  if (featured !== photo) reflectCD(featured,0,0)
  featured.style.removeProperty('--pitch')
  featured.style.removeProperty('--yaw')
}
document.addEventListener('keydown',e=>{
  if(e.target === seek || gallery.hidden || document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey) return
  if(e.key==='Escape') resetArt()
  if(e.key==='ArrowRight') populateGallery(activeArt+1)
  if(e.key==='ArrowLeft') populateGallery(activeArt-1)
})
let gesture
gallery.ontouchstart=e=>{gesture=player.contains(e.target) ? null : e.touches[0]}
gallery.ontouchend=e=>{
  if (!gesture) return
  const dx=e.changedTouches[0].clientX-gesture.clientX
  const dy=e.changedTouches[0].clientY-gesture.clientY
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)) populateGallery(activeArt-Math.sign(dx))
}

history.scrollRestoration = 'manual'
const feed = $('feed')

// Витрина. Вставляй ссылки в порядке показа, например '#art/DeZNtS2GIVa'.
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
      if (id.startsWith('record-')) {
        tile.setAttribute('aria-label',art[2])
        tile.append(makeCD(id))
      } else {
        const img = new Image()
        img.loading = 'lazy'
        img.alt = art[2]
        img.src = 'art/thumbs/'+id+'.webp'
        tile.append(img)
      }
    } else continue
    feed.append(tile)
  }
}

function route() {
  if (window.scrollY) window.scrollTo({top:0,left:0,behavior:'instant'})
  const [path, slug] = location.hash.slice(1).split('/')
  const links = [...document.querySelectorAll('.plate a[href]')]
  const section = links.some(link => link.hash === '#' + path) ? path : 'art'
  if (section !== path) history.replaceState(null, '', '#art')
  for (const link of links) {
    if (link.hash === '#' + section) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  dialog.close()
  printRequest.close()
  if (section === 'home' && showcase.length && !feed.childElementCount) populateFeed()
  feed.hidden = section !== 'home' || !feed.childElementCount
  gallery.hidden = section !== 'art'
  if (gallery.hidden) stopSample()
  if (gallery.hidden && artRequest) {
    artRequest.removeAttribute('src')
    artRequest = null
  }
  $('contacts').hidden = section !== 'contact'
  $('toys').hidden = $('tool-page').hidden = true
  if (!gallery.hidden) {
    const index = artworks.findIndex(([id]) => id === slug)
    populateGallery(index < 0 ? activeArt : index)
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
  route()
})
window.addEventListener('hashchange',route)
route()
