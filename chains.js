/* One depth buffer for all previews. Keep the last frame on each card while idle. */
const addChains = (() => {
  let render
  function makeRenderer() {
    const surface = document.createElement('canvas')
    const gl = surface.getContext('webgl', {antialias:true, depth:true})
    if (!gl) return null
    const program = gl.createProgram()
    function shader(type, source) {
      const part = gl.createShader(type)
      gl.shaderSource(part, source)
      gl.compileShader(part)
      if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part))
      gl.attachShader(program, part)
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec3 position, normal;
      uniform vec2 light;
      uniform float aspect;
      varying vec3 n, p;
      void main() {
        p = position;
        n = normal;
        vec2 xy = position.xy + light * position.z * .19;
        gl_Position = vec4(xy * vec2(1.,aspect) / 63., -position.z / 12., 1.);
      }`)
    shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec3 n, p;
      uniform vec2 light;
      void main() {
        vec3 N = normalize(n);
        vec3 R = reflect(normalize(vec3(p.xy * .004 - light * .48, -1.)), N);
        float h = dot(R, normalize(vec3(.34,.93,.12)));
        float key = smoothstep(.22,.52,h) * (1. - smoothstep(.74,.93,h));
        float edge = exp(-abs(h + .58)*13.);
        float strip = pow(max(0.,dot(R,normalize(vec3(-.8,.4,.45)))),18.);
        vec3 metal = mix(vec3(.12,.105,.095),vec3(.66,.64,.61),smoothstep(-.24,.05,h));
        metal += vec3(1.,.95,.87)*key*.57 + vec3(.84,.91,1.)*edge + strip;
        metal += .24*pow(1.-abs(N.z),3.);
        float grain = fract(sin(dot(floor(p.xy*vec2(4.,35.)), vec2(12.9898,78.233)))*43758.5453);
        metal += (grain-.5)*.10;
        float contact = smoothstep(0.,5.,length(p.xy));
        metal *= mix(.45,1.,max(contact,smoothstep(2.,3.,p.z)));
        metal *= .82 + .18*smoothstep(-2.,1.,p.z);
        gl_FragColor = vec4(metal,1.);
      }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.enable(gl.DEPTH_TEST)

    // Sweep a round wire along two semicircles joined by straight rails.
    const vertices = [], indices = []
    const sides = 14, arc = 14
    const {sin, cos, PI} = Math
    for (const strand of [-1,1]) {
      const angle = strand * .419
      const rotate = (x,y,z) => [x*cos(angle)-y*sin(angle), x*sin(angle)+y*cos(angle), z]
      for (let i=-11; i<=11; i++) {
        const x = i*6.4
        const roll = .54 + (i%2 ? PI/2 : 0) + .12*sin(i*1.7+strand)
        const lift = strand === 1 ? 5.2*Math.exp(-x*x/290) : 0
        const first = vertices.length/6
        const count = 2*(arc+1)
        for (let j=0; j<count; j++) {
          const end = j<=arc ? 1 : -1
          const a = (j%(arc+1)/arc - end*.5)*PI
          for (let k=0; k<sides; k++) {
            const b = k*2*PI/sides
            const u = (2+.66*cos(b))*sin(a), v = .66*sin(b)
            vertices.push(...rotate(x+end*1.95+(2+.66*cos(b))*cos(a),
              u*cos(roll)-v*sin(roll), lift+u*sin(roll)+v*cos(roll)),
              ...rotate(cos(a)*cos(b),sin(a)*cos(b)*cos(roll)-sin(b)*sin(roll),
                sin(a)*cos(b)*sin(roll)+sin(b)*cos(roll)))
            const row = first+j*sides, next = first+(j+1)%count*sides
            const l = (k+1)%sides
            indices.push(row+k,next+k,row+l,row+l,next+k,next+l)
          }
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
    for (const [offset,name] of ['position','normal'].entries()) {
      const loc = gl.getAttribLocation(program,name)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset*12)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
    const light = gl.getUniformLocation(program,'light')
    const aspect = gl.getUniformLocation(program,'aspect')
    return (ctx,x,y) => {
      if (gl.isContextLost()) return false
      const {width,height} = ctx.canvas
      if (surface.width!==width || surface.height!==height) {
        surface.width=width
        surface.height=height
        gl.viewport(0,0,width,height)
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(aspect,width/height)
      gl.uniform2f(light,x,y)
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
      ctx.clearRect(0,0,width,height)
      ctx.drawImage(surface,0,0)
      return true
    }
  }

  return wrap => {
    if (render===undefined) render=makeRenderer()
    if (!render) return
    const canvas=document.createElement('canvas')
    canvas.className='chains'
    canvas.setAttribute('aria-hidden','true')
    wrap.append(canvas)
    const ctx=canvas.getContext('2d')
    let pending=0, x=0, y=0, tx=0, ty=0
    function draw() {
      pending=0
      if (!canvas.isConnected || !canvas.clientWidth) return
      x+=(tx-x)*.3
      y+=(ty-y)*.3
      wrap.classList.toggle('has-chains',render(ctx,x,y))
      if (Math.abs(tx-x)+Math.abs(ty-y)>.004) schedule()
    }
    function schedule() {
      if (!pending) pending=requestAnimationFrame(draw)
    }
    new ResizeObserver(()=>{
      if (!canvas.clientWidth) return
      const scale=Math.min(2,1600/canvas.clientWidth)
      canvas.width=Math.round(canvas.clientWidth*scale)
      canvas.height=Math.round(canvas.clientHeight*scale)
      schedule()
    }).observe(canvas)
    const target=wrap.closest('.tool-frame')?.parentElement || wrap
    target.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const r=target.getBoundingClientRect()
      tx=2*(e.clientX-r.left)/r.width-1
      ty=1-2*(e.clientY-r.top)/r.height
      schedule()
    })
    for (const event of ['pointerleave','pointercancel','click'])
      target.addEventListener(event,()=>{tx=ty=0; schedule()})
  }
})()
