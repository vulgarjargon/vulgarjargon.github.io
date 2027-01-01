// One entry per card. Keep restricted destinations outside this directory.
const toolCatalog = [
  {
    id:'veyruna', name:'Veyruna Calligraphy',
    description:'A display font for a fictional alphabet of 30 letters.',
    actions:[['Download font · TTF (ZIP)','Veyruna-Calligraphy.zip','public']],
    notes:[['How to type','Type A–Z for the first 26 letters and 1–4 for the last four. Uppercase and lowercase keys produce the same shapes.']]
  },
  {
    id:'shaderfreak', name:'Shader Freak', locked:true,
    description:'Stack shaders on text, shapes and images to build layered graphics in your browser.',
    actions:[['Launch Shader Freak','shaderfreak']],
    notes:[['Getting started','Drop an image onto the canvas. Right-click its layer and choose Add shader. Adjust the effect, then stack another shader on the same layer. Requires WebGL 2.']]
  },
  {
    id:'effector', name:'Effector', locked:true,
    description:'Chain 18 audio effects, from filters and distortion to granular delay and buffer shuffling.',
    actions:[['Download VST3 · Windows x64','effector']],
    notes:[['Install','Close your DAW. Extract the ZIP and copy the entire Effector.vst3 folder into C:\\Program Files\\Common Files\\VST3. Reopen your DAW and rescan plug-ins.']]
  },
  {
    id:'dm3', name:'DM3',
    description:'Turn images into a looping flight through a 3D corridor and export a vertical MP4.',
    actions:[['Launch DM3','../toys/dm3.html','public']],
    notes:[
      ['Build a loop','Add one image or a sequence, then adjust the tunnel speed, rotation and depth. Choose Tunnel zoom or Fly toward a column before exporting.'],
      ['Export MP4','Use Chrome or Edge with hardware acceleration and WebCodecs support. Save loop renders a 1080 × 1920 video in your browser.']
    ]
  },
  {
    id:'spectral-donor', name:'spectral_donor',
    description:'Give one sound the tone of another while keeping its rhythm and attack.',
    actions:[['Download v0.3 · Windows x64','spectral-donor.zip']],
    notes:[
      ['Install','Close your DAW and copy the entire spectral_donor.vst3 folder into C:\\Program Files\\Common Files\\VST3. Reopen your DAW and rescan plug-ins. The standalone app runs directly from the extracted folder.'],
      ['Route two sounds','Insert the plug-in on the source track. Send another track to its sidechain as the donor. Start in Smooth mode and turn up Intensity. The donor shapes the sound without playing through the output.'],
      ['Shape the transfer','Choose Detailed for fine texture or Formant for vocal resonances. Adjust Spectral Smoothing for detail and Time Smoothing for movement. Use Freeze to hold a single moment of the donor.'],
      ['Balance the result','Restore punch with Transients and Dynamics. Reduce Contrast if the sound gets harsh. Blend with Mix and adjust Out. Double-click a control to reset it.']
    ]
  },
  {
    id:'pseazy',name:'PSeazy',locked:true,
    description:'Turn Photoshop screen recordings into vertical reels that follow your canvas.',
    actions:[['Windows x64 · RAR','pseazy-win'],['macOS · ZIP','pseazy-mac']],
    notes:[['Version 1.0','Extract the archive first. Follow the included setup guide for your system. The macOS package includes launch and build scripts.']]
  },
  {
    id:'spine',name:'Spine',locked:true,
    description:'Draw with repeating shapes. Turn your own images into custom brushes.',
    actions:[['Launch Spine 1.0','spine'],['Download brushes · RAR','spine-brushes']],
    notes:[['Custom shapes','Open the brush preview at the top of the menu. Choose a PNG from the extracted brush pack or use your own image.']]
  },
  {
    id:'zum',name:'Zum',locked:true,
    description:'Build an infinite zoom from layers of images and steer it in real time.',
    actions:[['Launch Zum','zum'],['Download assets · RAR','zum-brushes']],
    notes:[['Getting started','Extract the asset pack or bring your own images. Load them into Zum, set the zoom center and choose a direction.']]
  },
  {
    id:'projects',name:'Project Files',locked:true,
    description:'Explore two layered Photoshop files and an Ableton Live set with stems.',
    actions:[['Spina · PSD','spina'],['Red and Not Red · PSD','red'],['Self Referential · Live set + stems','self']]
  },
  {
    id:'tutorials',name:'Tutorials',
    description:'Watch full studio sessions and Photoshop tutorials on collage, type and texture.',
    actions:[
      ['Photoshop collage · 2 hours','oOyYHmkOrfA','public'],
      ['Glass emboss with displacement maps','glass'],
      ['Typography for a music poster','6-PDz3r91_Y','public'],
      ...['2026-03-06','2025-12-04','2025-11-04','2025-10-30','2025-10-09','2025-10-06',
        '2025-09-28','2025-09-24','2025-09-22-A','2025-09-22-B'].map(date =>
        ['Full process · '+date,'process-'+date])
    ]
  }
]

const memberApps = new Set(['shaderfreak','effector','spine','zum','pseazy'])
// Cosmetic only. The Worker verifies the session on every protected request.
if(typeof authOrigin!=='undefined' && authOrigin) {
  const key='vj-preview-until'
  const result=location.hash.match(/^#tools\?until=(\d+)$/)
  if(result || location.hash==='#logout') {
    sessionStorage.setItem('vj-checked','1')
    sessionStorage.removeItem('vj-check')
    localStorage.setItem(key,result?.[1] || '0')
    history.replaceState(null,'',location.pathname+(result?'#tools':''))
  }
  let timer
  function refreshLocks(){
    clearTimeout(timer)
    const remaining=Number(localStorage.getItem(key))-Date.now()
    document.documentElement.classList.toggle('paid-preview',remaining>0)
    document.querySelector('#login span').textContent=remaining>0?'Account':'Connect with Patreon'
    if(remaining>0) timer=setTimeout(refreshLocks,Math.min(remaining,900000))
  }
  refreshLocks()
  window.addEventListener('storage',refreshLocks)
  window.addEventListener('pageshow',()=>{
    refreshLocks()
    if(sessionStorage.getItem('vj-check')){
      sessionStorage.removeItem('vj-check')
      if(document.documentElement.classList.contains('paid-preview')) return
      location.replace(authOrigin+'/status')
    }
  })
  document.addEventListener('click',event=>{
    const link=event.target.closest('a')
    if(!event.ctrlKey && !event.metaKey && !event.shiftKey &&
      (event.target.closest('#login') || link?.origin===authOrigin))
      sessionStorage.setItem('vj-check','1')
  },true)
}
function toolFrame(card) {
  const frame=document.createElement('div')
  frame.className='tool-frame'
  const rim=document.createElement('div')
  rim.className='tool-rim'
  frame.append(rim)
  card.append(frame)
  // Measure the stationary link so the moving edges can't feed back into the tilt.
  const motion=matchMedia('(prefers-reduced-motion: no-preference)')
  card.onpointermove=e=>{
    if(e.pointerType==='touch' || !motion.matches) return
    const rect=card.getBoundingClientRect()
    const x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))
    const y=Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))
    frame.style.setProperty('--light-x',x)
    frame.style.setProperty('--light-y',y)
  }
  card.onpointerleave=card.onpointercancel=card.onclick=()=>{
    frame.style.removeProperty('--light-x')
    frame.style.removeProperty('--light-y')
  }
  return frame
}

function showTools(slug, ownerFiles=null) {
  if(!slug && typeof authOrigin!=='undefined' && authOrigin &&
    !sessionStorage.getItem('vj-checked') && !document.documentElement.classList.contains('paid-preview')){
    sessionStorage.setItem('vj-checked','1')
    location.replace(authOrigin+'/status')
    return
  }
  const tools=document.getElementById('toys')
  const page=document.getElementById('tool-page')
  const visual=document.getElementById('tool-visual')
  const item=toolCatalog.find(t=>t.id===slug)
  const owner=location.protocol==='file:' && ownerFiles
  const base=owner?'../exhibition/docs/tools/':'tools/'
  function preview(t) {
    const img=new Image()
    const meta=typeof previews==='undefined' ? null : previews[t.id]
    const original=base+t.id+'.webp'
    img.decoding='async'
    if(meta && !owner) {
      img.src='data:image/webp;base64,'+meta[2]
      img.classList.add('loading')
      const load=()=>{
        const next=new Image()
        next.src=!item && meta[0]>600 ? base+'cards/'+t.id+'.webp' : original
        next.decode().then(()=>{
          img.src=next.src
          img.classList.remove('loading')
        }).catch(()=>{
          img.src=original
          img.classList.remove('loading')
        })
      }
      if(item || !window.IntersectionObserver) load()
      else {
        const observer=new IntersectionObserver(entries=>{
          if(!entries.some(entry=>entry.isIntersecting)) return
          observer.disconnect()
          load()
        },{rootMargin:'180px'})
        observer.observe(img)
      }
    } else img.src=original
    img.alt=t.id==='veyruna' && item ? 'Veyruna lettering in purple, green, red and black over a landscape and a gray gradient.' : ''
    img.classList.add('sample-art')
    if(!t.locked || owner) return img
    const wrap=document.createElement('div')
    wrap.className='member-preview'
    if(memberApps.has(t.id)) wrap.classList.add('member-app')
    wrap.append(img)
    wrap.insertAdjacentHTML('beforeend', '<svg class="patreon-engraving" viewBox="0 0 24 24" aria-hidden="true"><use href="#patreon-mark" filter="url(#engraved-edge)"/></svg>')
    return wrap
  }
  tools.hidden=!!item
  page.hidden=!item
  visual.replaceChildren()
  if(!item) {
    if(!tools.childElementCount) for(const t of toolCatalog) {
      const card=document.createElement('a')
      card.href='#tools/'+t.id
      card.className='tool-sample'
      const name=document.createElement('h2'), description=document.createElement('p')
      name.textContent=t.name
      description.textContent=t.description
      toolFrame(card).append(preview(t),name,description)
      tools.append(card)
    }
    if(history.state?.toolsY) window.scrollTo(0,history.state.toolsY)
    return
  }
  visual.append(preview(item))
  document.getElementById('tool-name').textContent=item.name
  document.getElementById('tool-description').textContent=item.description
  const list=document.getElementById('tool-actions')
  list.replaceChildren()
  for(const [label,key,access] of item.actions) {
    const free=access==='public' || item.id==='spectral-donor'
    const link=document.createElement('a')
    link.textContent=label
    if(!free && !owner && !item.locked) {
      const lock=document.createElement('span')
      lock.textContent=key.startsWith('process-2025-09-22')?'Full Acess':'Patreon'
      link.append(lock)
    } else if(key==='self' && !owner) {
      const tier=document.createElement('span')
      tier.textContent='Full Acess'
      link.append(tier)
    }
    if(item.id==='veyruna') {
      link.href=base+key
      link.download=key
    } else if(item.id==='dm3') {
      link.href=base+key
      link.target='_blank'
      link.rel='noopener'
    } else if(memberApps.has(item.id) && (!owner || !owner[key])) {
      if(owner || !authOrigin || local) {
        const notice=document.createElement('p')
        notice.textContent='Patreon access is currently unavailable.'
        list.append(notice)
        continue
      }
      link.href=authOrigin+'/'+key
      const badge=document.createElement('span')
      badge.textContent='Patreon'
      link.append(badge)
      if(['shaderfreak','spine','zum'].includes(key)){
        const launch=document.createElement('a')
        launch.href=link.href
        launch.setAttribute('aria-label',label)
        launch.append(visual.firstElementChild)
        visual.append(launch)
      }
    } else if(item.id==='spectral-donor') {
      link.href=base+key
      link.download='spectral_donor-0.3.0-windows-x64.zip'
      // Older running instances of preview.mjs do not serve ZIP files.
      if(!owner && local) fetch(link.href,{method:'HEAD'}).then(response=>{
        if(response.status!==404) return
        link.removeAttribute('download')
        link.href='https://www.patreon.com/file?h=169971206&m=748049588'
        link.textContent='Download v0.3 · Windows x64 via Patreon ↗'
      }).catch(()=>{})
    } else if(item.id==='tutorials' && !free && !owner && authOrigin && !local) {
      link.href=authOrigin+'/tutorials/'+key
      link.target='_blank'
      link.rel='noopener'
    } else if(item.id==='tutorials' && (free || owner)) {
      const id=free?key:owner[key]
      link.href='https://www.youtube.com/watch?v='+id
      link.target='_blank'
      link.rel='noopener'
      const recording=owner && owner.recordings?.[key]
      if(recording) link.href=recording
      if(owner) {
        const source=document.createElement('span')
        source.textContent=recording?'Local video':'YouTube ↗'
        link.append(source)
      }
      if(!owner || recording) link.onclick=event=>{
        if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        const video=document.createElement(recording?'video':'iframe')
        video.title=label
        video.allowFullscreen=true
        video.referrerPolicy='strict-origin-when-cross-origin'
        if(recording) {
          video.controls=true
          video.src=recording
          video.preload='metadata'
        } else video.src='https://www.youtube-nocookie.com/embed/'+id
        visual.replaceChildren(video)
        const external=document.createElement('a')
        external.href='https://www.youtube.com/watch?v='+id
        external.target='_blank'
        external.rel='noopener'
        external.textContent='Watch on YouTube ↗'
        visual.append(external)
        visual.scrollIntoView({block:'nearest'})
      }
    } else if(owner) {
      link.href=owner[key]
      if(key!=='spine' && key!=='zum') link.download=''
    } else {
      const button=document.createElement('button')
      button.append(...link.childNodes)
      button.onclick=()=>show('Patreon members',authOrigin?'This resource is not yet available on the website.':'Member access is unavailable in this preview.')
      list.append(button)
      continue
    }
    list.append(link)
  }
  for(const [name,text] of item.notes||[]) {
    const note=document.createElement('details')
    const summary=document.createElement('summary'), p=document.createElement('p')
    summary.textContent=name
    p.textContent=text
    note.append(summary,p)
    list.append(note)
  }
}
