import { motion } from './motion'
import type { Mode } from './weather'

const vertex = `
  attribute vec2 p;
  varying vec2 uv;
  void main() {
    uv = vec2(.5 + p.x*.5, .5 - p.y*.5);
    gl_Position = vec4(p,0.,1.);
  }`

// Sample the near rock shelf and figure separately from the distant print.
// The two source plates have different compositions. Coordinates are in print UVs.
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D image;
uniform sampler2D field;
uniform vec4 sky;
uniform float portrait;
uniform vec2 camera;
float density(vec2 point){return texture2D(field,point).r;}
float luminance(vec3 c){return dot(c,vec3(.25,.63,.12));}
// A soft matte falls entirely inside the fog around the hiker, then follows
// the ledge all the way down. It remains opaque over the displaced silhouette.
float foreground(vec2 p){
  vec2 pos=mix(vec2(.704,.71),vec2(.703,.79),portrait);
  float dx=abs(p.x-pos.x);
  vec2 extent=mix(vec2(.018,.065),vec2(.035,.041),portrait);
  float figure=(1.-smoothstep(extent.x,extent.x*2.0,dx))*
    smoothstep(pos.y-extent.y-.018,pos.y-extent.y,p.y);
  float shelf=smoothstep(mix(.735,.786,portrait),mix(.756,.811,portrait),p.y)
    *smoothstep(mix(.612,.536,portrait),mix(.64,.569,portrait),p.x);
  return max(figure,shelf);
}
void main(){
  vec2 p=vec2(uv.x,abs(uv.y-.031*(1.-portrait)));
  vec2 ratio=mix(vec2(1.777,.999),vec2(.46,1.),portrait);
  vec2 sun=mix(vec2(.666,.322),vec2(.663,.585),portrait);
  vec2 discUV=(p-sun)*ratio/mix(.167,.076,portrait);
  float radius=length(discUV);
  vec3 raw=texture2D(image,p).rgb;
  if((abs(camera.x)+abs(camera.y))>.00001 && p.x>.5 && p.y>.535){
    vec2 q=p-camera;
    float alpha=max(foreground(p),foreground(q));
    // The trees beyond the shelf anchor the edge of the panorama.
    float edge=1.-smoothstep(.77,.91,p.x);
    raw=mix(raw,texture2D(image,q).rgb,alpha*edge);
  }
  float y=luminance(raw);
  float red=smoothstep(.19,.56,raw.r-raw.g);
  float disc=red*(1.-smoothstep(1.055,1.095,radius));
  float skyY=(p.y-sun.y)*mix(1.,2.,portrait)+.32;
  float paperLight=smoothstep(.28,.99,y);
  float mist=(1.-smoothstep(.29,.56,p.x))*(1.-smoothstep(.67,.85,p.y))*(1.-portrait);
  vec3 stock=mix(vec3(.995,.90,.756),vec3(.975,.932,.875),portrait);
  vec3 paper=vec3(.976,.951,.89);
  vec3 day=raw+(paper-stock)*paperLight;
  day=mix(day,paper+vec3(y-.91)*.32,mist*.44);
  float halo=exp(-max(0.,radius-1.)*2.6);
  float relief=density(p*ratio*1.34+camera*1.2);
  float air=smoothstep(.84,.922,y)*(1.-smoothstep(.34,.6,skyY));
  float cloud=density(p*ratio*vec2(.94,2.2)+camera.yx);
  float ice=smoothstep(.24,.92,y);
  day=mix(day,raw*vec3(.96,1.06,1.05)+vec3(0.,.02,.05),red);
  day+=vec3(.064,.012,-.048)*halo*(1.-red)*(.5+.5*ice);
  day+=vec3(.065,.044,.024)*ice*(relief-.5);
  vec3 rain=mix(vec3(.018,.082,.123),vec3(.75,.835,.85),pow(y,1.46));
  rain=mix(rain,vec3(.79,.863,.867)+(y-.9)*.21,mist*.6);
  rain=mix(rain,vec3(.78,.85,.845),disc);
  rain-=vec3(.22,.184,.155)*(1.-cloud)*max(air,disc)*(1.-.57*mist);
  rain=mix(rain,vec3(.765,.847,.888),portrait*(1.-smoothstep(.35,.52,uv.y))*.34);
  rain+=vec3(.055,.044,.034)*ice*(relief-.5);
  vec3 snow=mix(vec3(.05,.13,.22),vec3(.95,.978,.999),smoothstep(.005,.98,y));
  float frost=smoothstep(.09,.85,relief)*smoothstep(.12,.49,y)*.27;
  snow=mix(snow,vec3(.98,.99,1.),frost);
  snow=mix(snow,vec3(.785,.879,.935),max(air,disc)*(.96-.45*cloud));
  snow=mix(snow,vec3(.99,.638,.49),disc*(.3+.38*cloud));
  float valley=smoothstep(.29,.725,skyY);
  vec3 night=vec3(.014,.037,.078)+vec3(.077,.195,.344)*y;
  night*=.38+.62*smoothstep(-.05,.49,skyY);
  night+=vec3(.34,.38,.4)*paperLight*valley*(1.-mist);
  night*=1.-.46*mist;
  float ridge=1.-smoothstep(.72,.91,y);
  night+=vec3(.25,.32,.42)*halo*(.36+.64*ice)*(.48+.52*ridge);
  float marble=density(discUV*.52);
  vec3 moon=vec3(1.,.951,.797)-.12*(1.-marble)*smoothstep(.25,.93,radius);
  night=mix(night,moon,disc);
  float coat=red*(1.-disc);
  day=mix(day,raw,coat);
  rain=mix(rain,raw*.86,coat);
  snow=mix(snow,raw,coat);
  night=mix(night,raw*.91,coat);
  gl_FragColor=vec4(sky.x*day+sky.y*rain+sky.z*snow+sky.w*night,1.);
}`

export function lighting(canvas: HTMLCanvasElement, photo: HTMLImageElement, noise: Uint8ClampedArray) {
  const layer = canvas.parentElement!
  const fallback = { grade: (_mode: Mode) => {}, move: (_x: number, _y: number) => {} }
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
  })
  if (!gl) return softLight(canvas, photo)
  const program = gl.createProgram()!
  function shader(type: number, source: string) {
    const sh = gl!.createShader(type)!
    gl!.shaderSource(sh, source)
    gl!.compileShader(sh)
    gl!.attachShader(program, sh)
    gl!.deleteShader(sh)
  }
  shader(gl.VERTEX_SHADER, vertex)
  shader(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fallback
  gl.useProgram(program)
  const p = gl.getAttribLocation(program, 'p')
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    256,
    256,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    new Uint8Array(noise.buffer as ArrayBuffer),
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.uniform1i(gl.getUniformLocation(program, 'field'), 1)
  gl.activeTexture(gl.TEXTURE0)
  const camera = gl.getUniformLocation(program, 'camera')
  const light = gl.getUniformLocation(program, 'sky')
  const portrait = gl.getUniformLocation(program, 'portrait')
  let weights = [1, 0, 0, 0]
  let animation = 0
  let loaded = false

  function draw() {
    if (!loaded) return
    gl!.uniform4fv(light, weights)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }
  function load() {
    if (!photo.naturalWidth) return
    canvas.width = photo.naturalWidth
    canvas.height = photo.naturalHeight
    gl!.viewport(0, 0, canvas.width, canvas.height)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, photo)
    gl!.uniform1f(portrait, Number(canvas.width < canvas.height))
    loaded = true
    draw()
    layer.classList.add('ready')
  }
  if (photo.complete) load()
  photo.addEventListener('load', load)
  canvas.addEventListener('webglcontextlost', () => {
    loaded = false
    layer.classList.remove('ready')
  })

  let previous = [0, 0]
  function move(x: number, y: number) {
    if (
      !loaded ||
      (Math.abs(x - previous[0]) + Math.abs(y - previous[1]) < 0.00018 && (x !== 0 || y !== 0))
    )
      return
    if (previous[0] === x && previous[1] === y) return
    previous = [x, y]
    gl!.uniform2f(camera, x, y)
    if (!animation) draw()
  }
  function grade(mode: Mode) {
    cancelAnimationFrame(animation)
    const start = performance.now()
    let rendered = -100
    const from = weights
    const end = ['sun', 'rain', 'snow', 'moon'].map((key) => Number(key === mode))
    function update(now: number) {
      const t = motion.reduced ? 1 : Math.max(0, Math.min(1, (now - start) / 1100))
      if (t === 1 || now - rendered >= 1000 / 60 - 1) {
        weights = from.map((x, i) => x + (end[i] - x) * t * t * (3 - 2 * t))
        draw()
        rendered = now
      }
      animation = t < 1 ? requestAnimationFrame(update) : 0
    }
    update(start)
  }
  return { grade, move }
}

// On systems without WebGL, colour the plate just once per change. The browser
// crossfades canvases on the compositor. No pixel reads during scroll or animation.
function softLight(canvas: HTMLCanvasElement, photo: HTMLImageElement) {
  const parent = canvas.parentElement!
  const staging = document.createElement('canvas')
  const context = staging.getContext('2d', { willReadFrequently: true })!
  let original: ImageData | undefined
  let mode: Mode = 'sun'
  let current: HTMLCanvasElement | undefined
  const clamp = (x: number) => Math.max(0, Math.min(1, x))
  function grade(next: Mode, force = false) {
    mode = next
    if (!original || (!force && current?.dataset.sky === mode)) return
    const { width: w, height: h, data: src } = original
    const portrait = w < h
    const output = context.createImageData(w, h)
    const pixels = output.data
    const sx = portrait ? 0.663 : 0.666
    const sy = portrait ? 0.585 : 0.322
    const radius = w * (portrait ? 0.167 : 0.094)
    for (let j = 0; j < h; j++) {
      const y = j / h
      const dy = ((y - sy) * h) / radius
      const valley = clamp((y - sy + 0.015) * (portrait ? 5.5 : 2.4))
      for (let x = 0; x < w; x++) {
        const i = 4 * (j * w + x)
        const r = src[i],
          g = src[i + 1],
          b = src[i + 2]
        const lum = (r * 0.25 + g * 0.63 + b * 0.12) / 255
        const red = clamp((r - g - 57) / 90)
        const disc = y < (portrait ? 0.69 : 0.57) ? red : 0
        const coat = red - disc
        let cr, cg, cb
        if (mode === 'moon') {
          const dx = (x - sx * w) / radius
          const halo = clamp(1.68 - Math.sqrt(dx * dx + dy * dy))
          const ink = lum * (0.26 + 0.74 * clamp(y / sy))
          const moon = halo * halo * (0.4 + 0.6 * lum)
          const ice = lum * lum * valley
          cr = 3 + 18 * ink + 90 * ice + 62 * moon
          cg = 9 + 46 * ink + 97 * ice + 80 * moon
          cb = 19 + 76 * ink + 105 * ice + 98 * moon
          cr += (251 - cr) * disc
          cg += (235 - cg) * disc
          cb += (197 - cb) * disc
        } else if (mode === 'rain') {
          const fog = lum * lum * 0.68 + lum * 0.32
          cr = 7 + 193 * fog
          cg = 22 + 198 * fog
          cb = 32 + 192 * fog
          cr += (194 - cr) * disc
          cg += (215 - cg) * disc
          cb += (222 - cb) * disc
        } else if (mode === 'snow') {
          const light = clamp(lum * 1.07)
          cr = 16 + 212 * light
          cg = 33 + 206 * light
          cb = 47 + 203 * light
          cr += (238 - cr) * disc
          cg += (183 - cg) * disc
          cb += (164 - cb) * disc
        } else {
          const paper = lum * (1 - red)
          cr = r - paper * 4
          cg = g + paper * (portrait ? 4 : 12)
          cb = b + paper * (portrait ? 2 : 31)
        }
        pixels[i] = cr + (r - cr) * coat
        pixels[i + 1] = cg + (g - cg) * coat
        pixels[i + 2] = cb + (b - cb) * coat
        pixels[i + 3] = 255
      }
    }
    const layer = document.createElement('canvas')
    layer.width = w
    layer.height = h
    layer.dataset.sky = mode
    layer.getContext('2d')!.putImageData(output, 0, 0)
    layer.style.opacity = '1'
    parent.append(layer)
    const old = current
    current = layer
    if (old && !motion.reduced && !force && layer.animate) {
      const animation = layer.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 950,
        easing: 'ease-in-out',
      })
      animation.onfinish = () => old.remove()
    } else old?.remove()
  }
  function load() {
    const k = Math.min(1, 1440 / Math.max(photo.naturalWidth, photo.naturalHeight))
    const w = (staging.width = Math.round(photo.naturalWidth * k))
    const h = (staging.height = Math.round(photo.naturalHeight * k))
    if (!w || !h) return
    context.drawImage(photo, 0, 0, w, h)
    original = context.getImageData(0, 0, w, h)
    grade(mode, true)
  }
  photo.addEventListener('load', load)
  if (photo.complete) load()
  return { grade, move: (_x: number, _y: number) => {} }
}
