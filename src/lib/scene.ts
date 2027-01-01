import * as shader from "./scene-shaders"

export function createScene(gl: WebGL2RenderingContext) {
  const programs: WebGLProgram[] = []
  let indexBuffer: WebGLBuffer | null = null
  const dispose = () => {
    gl.useProgram(null)
    gl.deleteBuffer(indexBuffer)
    programs.forEach(program => gl.deleteProgram(program))
  }
  function program(vertex: string, fragment: string) {
    const p = gl.createProgram()!
    programs.push(p)
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source)
      gl.compileShader(s)
      gl.attachShader(p,s)
      gl.deleteShader(s)
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(s)
        dispose()
        throw new Error(error ?? "Shader failed")
      }
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p,gl.LINK_STATUS)) {
      const error = gl.getProgramInfoLog(p)
      dispose()
      throw new Error(error ?? "Link failed")
    }
    const loc = (name: string) => gl.getUniformLocation(p,name)
    return { p, stage: loc("stage"), view: loc("view"), ring: loc("ring"), pointer: loc("pointer"), fieldPose: loc("fieldPose") }
  }
  const sky = program(shader.screen,shader.atmosphere)
  const metal = program(shader.metalVertex,shader.metalFragment)
  const dust = program(shader.dustVertex,shader.dustFragment)
  const sheet = program(shader.sheetVertex,shader.sheetFragment)
  const classes = program(shader.classVertex,shader.dustFragment)
  // Share adjacent vertices so the GPU can reuse the deformed positions and
  // normals. Duplicate the seam for continuous material coordinates.
  const metalCount = 224 * 24 * 6
  const sheetCount = 80 * 48 * 6
  const indices = new Uint16Array(metalCount + sheetCount)
  function grid(rows: number, cols: number, start: number) {
    const stride = cols + 1
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const v = row * stride + col
        indices.set([v, v+stride, v+1, v+stride, v+stride+1, v+1], start+(row*cols+col)*6)
      }
    }
  }
  grid(224,24,0)
  grid(48,80,metalCount)
  indexBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  const smooth = (n: number) => {
    const t = Math.max(0,Math.min(n,1))
    return t*t*(3-2*t)
  }
  let ringReady = false
  function draw(w: number,h: number,y: number,stops: number[],time: number,mx: number,my: number) {
    const [about, projects, experience, contact, actionsBottom, legendTop] = stops
    const depart = smooth(y / about)
    const work = smooth((y + h*.82 - projects) / (h*.75))
    const quiet = smooth((y + h - experience) / h)
    const end = smooth((y + h - contact) / (h*.69))
    const aspect = w/h
    const small = w <= 840
    const cx = aspect*((-.012*(1-depart)+.246*depart-.52*work)*(1-end) + (small ? .06 : .265)*end)
    const lift = .09*(1-smooth((aspect-.5)/.34))
    const cy = .012 + lift*(1-depart) - .035*depart + .27*Math.sin(depart*Math.PI) - (small ? .24 : .01)*end
    const opening = Math.min(.326,aspect*.42)
    const radius = opening + depart*(.48-opening) + .43*Math.sin(depart*Math.PI)
      - .08*work + end*(Math.min(small ? .108 : .281,aspect*.18)-.4)
    const arrival = smooth((depart-.18)/.68)
    const visibility = ((1-.52*depart-.31*work-.13*quiet)*(1-end)+end)*arrival
    const stacked = small && !(w >= 641 && h <= 560)
    // Fit the rotated cloud between the controls and legend even on short
    // screens. The amber lobe extends a little farther than the cyan one.
    const top = stacked ? actionsBottom : 72
    const gap = Math.max(1,legendTop-top)
    const fieldRadius = Math.min(gap*.37/h, stacked ? aspect*.38 : Math.min(.31,aspect*.205))
    const fieldY = .5-(top+gap*.52)/h + (stacked ? y/h : depart*.46)
    const fieldOpacity = 1-smooth(depart/.84)
    const pixelRatio = gl.drawingBufferHeight/h
    function use(pass: typeof sky, size = 1) {
      gl.useProgram(pass.p)
      gl.uniform4f(pass.stage,depart,work,quiet,end)
      gl.uniform4f(pass.view,aspect,time,y/h,pixelRatio*size)
      gl.uniform4f(pass.ring,cx,cy,radius,visibility*(small ? .6 : 1))
      gl.uniform2f(pass.pointer,mx,my)
      gl.uniform4f(pass.fieldPose,stacked ? 0 : aspect*.23,fieldY,fieldRadius,fieldOpacity)
    }
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    use(sky)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    if (fieldOpacity > 0) {
      use(sheet)
      gl.drawElements(gl.TRIANGLES,sheetCount,gl.UNSIGNED_SHORT,metalCount*indices.BYTES_PER_ELEMENT)
      use(classes,Math.max(.5,Math.min(1,fieldRadius*h/(small ? 174 : 265))))
      gl.drawArrays(gl.POINTS,0,small ? 2300 : 5200)
    }
    // Some drivers defer pipeline creation until the first draw. Submit the
    // transparent ring once at startup so scrolling doesn't pay that cost.
    if (arrival > 0 || !ringReady) {
      ringReady = true
      gl.enable(gl.DEPTH_TEST)
      gl.enable(gl.CULL_FACE)
      use(metal)
      gl.drawElements(gl.TRIANGLES,metalCount,gl.UNSIGNED_SHORT,0)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      use(dust)
      gl.drawArrays(gl.POINTS,0,small ? 2400 : 6500)
    }
  }
  return { draw,dispose }
}
