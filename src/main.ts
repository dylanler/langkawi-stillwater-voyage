import * as T from 'three'
import { makeOcean } from './ocean'
import { makeArchipelago } from './islands'
import { makeBoat } from './boat'
import { Voyage } from './voyage'
import { mountHud } from './hud'

const canvas = document.querySelector('canvas')!
const loading = document.getElementById('loading')!
canvas.addEventListener('webglcontextcreationerror', () => {
  loading.textContent = 'Stillwater needs WebGL 2. Please enable hardware acceleration in your browser.'
})
const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
renderer.setClearColor(0, 0)
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.04
const gl = renderer.getContext()
const debug = gl.getExtension('WEBGL_debug_renderer_info')
const software = debug && /SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(43, 1, 0.12, 1500)
const ocean = makeOcean(scene, renderer)
const islands = makeArchipelago(scene, ocean.harbor.shade)
const boat = makeBoat()
scene.add(boat.root)
function resize() {
  const w = innerWidth,
    h = innerHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  const maxPixels = software ? 1_580_000 : 5_800_000
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(maxPixels / (w * h))))
  renderer.setSize(w, h)
  ocean.resize(w, h)
}
window.addEventListener('resize', resize)
resize()

const game = new Voyage(camera, canvas)
const hud = mountHud(game, camera)
let prev = performance.now()
function frame(now: number) {
  const dt = Math.max(0.001, Math.min((now - prev) / 1000, 0.16))
  prev = now
  game.update(dt)
  const { p, time: t, heading, hour, wind, storm, speed, trim } = game
  boat.root.position.copy(p)
  boat.root.rotation.set(0.019 * Math.cos(t) * wind, -heading, 0.035 * Math.sin(t * 1.6) * wind, 'YXZ')
  const day = ocean.update(t, hour, wind, storm, p, heading, speed)
  islands(t, day, p, wind)
  boat.animate(t, Math.min(0.08, dt), wind, trim, day)
  ocean.render(camera)
  hud()
  if (loading.isConnected) loading.remove()
  requestAnimationFrame(frame)
}
// Wait for all water and sky textures so the first visible frame is fully lit.
T.DefaultLoadingManager.onLoad = () => {
  requestAnimationFrame(frame)
}
