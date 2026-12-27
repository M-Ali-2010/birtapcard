import { STAGE_FRAGMENT, STAGE_VERTEX } from './stage-shader'

export type StageView = {
  /** Middle and radius of the plate in CSS pixels from the canvas's top left. */
  centre: [x: number, y: number]
  radius: number
  tilt: number
  turn: [rim: number, wave: number, leaves: number, heart: number]
  lit: number
  lean: [x: number, y: number]
  bowl: [radius: number, closeness: number]
}

const UNIFORMS = ['uSize', 'uCentre', 'uRadius', 'uTilt', 'uTurn', 'uLit', 'uPart', 'uLean', 'uBowl', 'uPaint', 'uGirih'] as const
const PAINT_SIZE = 1536

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = source
  })
}

/** The logo plate as pixels. An SVG has no size of its own as a texture, so it is drawn to a canvas first. */
async function paintPlate(): Promise<HTMLCanvasElement> {
  const plate = await loadImage('/venues/qurutob/plate.svg')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = PAINT_SIZE
  canvas.getContext('2d')?.drawImage(plate, 0, 0, PAINT_SIZE, PAINT_SIZE)
  return canvas
}

/** One canvas of the lit scene. Throws where WebGL 2 is missing or the phone refuses it: the drawn plate stays. */
export class Stage {
  private readonly gl: WebGL2RenderingContext
  private readonly at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>

  private constructor(readonly canvas: HTMLCanvasElement, private readonly part: 'cloth' | 'plate', image: TexImageSource) {
    const gl = canvas.getContext('webgl2', { alpha: part === 'plate', antialias: false, depth: false, stencil: false, powerPreference: 'low-power' })
    if (!gl) throw new Error('WebGL 2 is not available')
    this.gl = gl
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, STAGE_VERTEX], [gl.FRAGMENT_SHADER, STAGE_FRAGMENT]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'corner')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'The scene did not compile')
    gl.useProgram(program)
    this.at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as typeof this.at

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const edge = part === 'cloth' ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge)
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    // Each canvas needs only its own picture, so both names read the one texture there is.
    gl.uniform1i(this.at.uPaint, 0)
    gl.uniform1i(this.at.uGirih, 0)
    gl.uniform1f(this.at.uPart, part === 'cloth' ? 0 : 1)
  }

  static async create(canvas: HTMLCanvasElement, part: 'cloth' | 'plate'): Promise<Stage> {
    return new Stage(canvas, part, part === 'cloth' ? await loadImage('/venues/qurutob/girih-height.webp') : await paintPlate())
  }

  draw({ centre, radius, tilt, turn, lit, lean, bowl }: StageView, sharpness: number) {
    const { gl, at, canvas } = this
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    const scale = Math.min(window.devicePixelRatio || 1, sharpness)
    const [width, height] = [Math.round(clientWidth * scale), Math.round(clientHeight * scale)]
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
    gl.uniform2f(at.uSize, width, height)
    gl.uniform2f(at.uCentre, centre[0] * scale, centre[1] * scale)
    gl.uniform1f(at.uRadius, radius * scale)
    gl.uniform1f(at.uTilt, tilt)
    gl.uniform4f(at.uTurn, ...turn)
    gl.uniform1f(at.uLit, lit)
    gl.uniform2f(at.uLean, ...lean)
    gl.uniform2f(at.uBowl, ...bowl)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
