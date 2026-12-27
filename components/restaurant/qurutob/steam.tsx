'use client'

import { useEffect, useRef } from 'react'

const VERTEX = `attribute vec2 corner; varying vec2 at; void main() { at = corner * .5 + .5; gl_Position = vec4(corner, 0., 1.); }`
const FRAGMENT = `precision mediump float; varying vec2 at; uniform float time;
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { return .55 * noise(p) + .28 * noise(p * 2.1 + 5.) + .17 * noise(p * 4.3 + 9.); }
void main() {
  vec2 p = at; float rise = time * .16;
  float sway = (cloud(vec2(p.x * 1.6, p.y * 1.3 - rise * 1.6)) - .5) * (.18 + .75 * p.y);
  p.x += sway;
  float wisp = cloud(vec2(p.x * 5.2, p.y * 2.1 - rise * 2.6));
  float strand = smoothstep(.46, .86, wisp + .16 * cloud(vec2(p.x * 9., p.y * 3. - rise * 4.)));
  float column = smoothstep(.40 + .12 * at.y, .04, abs(p.x - .5));
  float fade = smoothstep(0., .2, at.y) * smoothstep(1., .42, at.y);
  float a = strand * column * fade * .72;
  gl_FragColor = vec4(vec3(1., .985, .96) * a, a);
}`

/** Steam over a hot dish. A small soft picture stretched wide: cheap enough for any phone, and asleep when unseen. */
export function Steam({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const release = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    clearTimeout(release.current)
    const element = canvas.current
    const gl = element?.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' })
    if (!element || !gl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'corner')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const time = gl.getUniformLocation(program, 'time')
    let frame = 0
    let last = 0

    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      if (now - last < 32) return
      last = now
      gl!.uniform1f(time, now / 1000)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    }
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(draw)
    })
    seen.observe(element)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      // A phone allows only a few of these at a time. Not at once: React may be about to use the canvas again.
      release.current = setTimeout(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), 400)
    }
  }, [])

  return <canvas ref={canvas} className={className} width={200} height={230} aria-hidden="true" />
}
