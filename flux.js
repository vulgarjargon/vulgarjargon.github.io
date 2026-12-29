// A swept, twisted cross-section. The shader builds a continuous moving frame
// along the curve, so rotating the sculpture doesn't move its surface grooves.
function createFlux(canvas) {
  const gl = canvas.getContext('webgl2', {alpha: true, antialias: true})
  if (!gl) return null
  const vertex = `#version 300 es
  layout(location=0) in vec2 params;
  uniform vec2 size, turn;
  uniform float time, twist;
  out vec3 n, p;
  out vec2 uv;
  const float tau=6.2831853;
  mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 curve(float t) {
    float r=1.52+.64*cos(3.*t+.22*sin(time));
    return vec3(r*cos(2.*t), r*sin(2.*t), .84*sin(3.*t)+.19*cos(2.*t+time));
  }
  vec3 surface(float t, float a) {
    vec3 c=curve(t);
    vec3 T=normalize(curve(t+.001)-curve(t-.001));
    vec3 X=normalize(cross(T,vec3(0.,0.,1.)));
    vec3 Y=cross(X,T);
    float roll=2.*t+.66*sin(3.*t-time*.7)*twist+time*.44;
    float v=a+roll;
    float r=.54+.105*sin(4.*t+time)+.05*cos(3.*a+3.*t);
    vec2 q=rotation(roll)*vec2(1.15*cos(v),.68*sin(v));
    return c+r*(X*q.x+Y*q.y);
  }
  vec3 orient(vec3 v){
    v.yz=rotation(turn.y+.14*sin(time*.53))*v.yz;
    v.xz=rotation(turn.x+.21*sin(time*.38))*v.xz;
    v.xy=rotation(-.29+.09*sin(time*.46))*v.xy;
    return v;
  }
  void main() {
    uv=params;
    float t=params.x*tau,a=params.y*tau;
    vec3 pos=surface(t,a);
    vec3 V=surface(t+.002,a)-surface(t-.002,a);
    vec3 W=surface(t,a+.003)-surface(t,a-.003);
    n=orient(normalize(cross(V,W)));
    p=orient(pos);
    gl_Position=vec4((p.xy+vec2(-.08, .02))*min(size.x,size.y)/size/3.06,-p.z*.2,1.);
  }`
  const fragment = `#version 300 es
  precision highp float;
  uniform float time, hue, lines;
  in vec3 n, p;
  in vec2 uv;
  out vec4 pixel;
  const float tau=6.2831853;
  float band(float d,float w){return exp(-abs(d)/w);}
  vec3 spectrum(float h){
    vec3 c=.53+.47*cos(tau*(h+vec3(0.,.35,.66)));
    return pow(c,vec3(1.32));
  }
  void main(){
    vec3 N=normalize(n);
    if(N.z<0.)N=-N;
    vec3 R=reflect(vec3(0,0,-1),N);
    float t=uv.x*tau, a=uv.y*tau;
    float face=N.z;
    float f=1.-face;
    float d=R.y*.63+R.x*.52+.26*sin(4.*R.z+2.*p.x)+.2*p.y;
    float b=R.x*.67-R.y*.39+.3*R.z;
    float stripe=uv.y*lines+uv.x*3.+1.6*sin(3.*t+.4*time);
    float aa=1.-smoothstep(.26,.9,fwidth(stripe));
    float g=cos(stripe*tau);
    float groove=pow(.5+.5*g,4.)*aa;
    float light=.14+.78*band(d-.48,.24)+.75*band(d+.58,.14)+.5*band(b-.64,.15);
    float spec=band(d-.58,.033)+band(b+.35,.032)+.75*band(d+.74,.028);
    float h=hue+.227+.115*sin(2.*t+a+.3*time)+.13*R.z+.065*d+.068*p.y+.09*sin(b*4.)+.12*f;
    vec3 color=spectrum(h);
    vec3 fill=mix(color,vec3(.85,.88,1.),.15+.21*face)*light;
    fill+=spectrum(h-.18)*(.9*band(b-.33,.087)+.56*band(d+.03,.072));
    fill+=vec3(1.,.96,.98)*(spec*.97+.23*pow(f,2.));
    fill*=.91+.22*g*aa-.45*groove;
    fill+=vec3(.95,.98,1.)*pow(.5+.5*cos(stripe*tau+1.7),12.)*aa*(.15+light*.49);
    fill*=smoothstep(-2.3,.75,p.z)*.77+.23;
    fill+=.26*spectrum(h+.3)*pow(f,3.);
    pixel=vec4(fill,1.);
  }`
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const loc = name=>gl.getUniformLocation(program,name)
  const uniforms=Object.fromEntries(['size','turn','time','twist','hue','lines'].map(k=>[k,loc(k)]))
  const U=384, V=112
  const vertices=[], indices=[]
  for(let i=0;i<=U;i++) for(let j=0;j<=V;j++){
    vertices.push(i/U,j/V)
    const a=i*(V+1)+j, b=a+V+1
    if(i<U && j<V) indices.push(a,b,a+1,b,b+1,a+1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  return ({x,y,time,twist,hue,lines})=>{
    const scale=Math.min(devicePixelRatio,2,1500/Math.max(canvas.clientWidth,1))
    const w=Math.round(canvas.clientWidth*scale), h=Math.round(canvas.clientHeight*scale)
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w
      canvas.height=h
      gl.viewport(0,0,w,h)
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(uniforms.size,w,h)
    gl.uniform2f(uniforms.turn,x,y)
    for (const [key,value] of Object.entries({time,twist,hue,lines})) gl.uniform1f(uniforms[key],value)
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  }
}

