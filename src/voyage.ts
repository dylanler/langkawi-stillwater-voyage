import * as T from 'three'
import { angle, bearing, circles, course, distance, sites, type Position } from './chart'
import { v } from './craft'
import { seaLevel } from './ocean'
import { CoastAudio } from './sound'

const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp
export const weather = ['Calm Glass', 'Tropical Breeze', 'Passing Squall']
export const cameras = ['Chase', 'Orbit', 'Free drone']
export class Voyage {
  p = v()
  heading = 0.89
  trim = 0.6
  speed = 4.2
  time = 0
  hour = 18.14
  cycling = false
  weather = 1
  wind = 1
  storm = 0
  cameraMode = 0
  destination = -1
  route: Position[] = []
  nearby = -1
  audio = new CoastAudio()
  private keys = new Set<string>()
  private presses = new Map<string, number>()
  press(key: string) {
    if (!this.keys.has(key)) this.presses.set(key, this.time + 0.105)
    this.keys.add(key)
  }
  release(key: string) {
    this.keys.delete(key)
  }
  private idle = true
  private rudder = 0
  private look = 0
  private yaw = 0
  private pitch = 0.111
  private tilt = 0.111
  private zoom = 17.56
  private radius = 17.56
  private offset = 0.89
  private approach = 0
  private drone = v()
  private drag?: { x: number; y: number }
  private camera: T.PerspectiveCamera
  constructor(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
    this.camera = camera
    window.addEventListener('blur', () => {
      this.keys.clear()
      this.presses.clear()
      this.drag = undefined
    })
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLInputElement) return
      if (
        ['w', 's', 'a', 'd', 'e', 'q', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(
          e.key.toLowerCase(),
        )
      ) {
        e.preventDefault()
        this.press(e.key.toLowerCase())
      }
      if (!e.repeat && e.key.toLowerCase() === 'c') this.view((this.cameraMode + 1) % 3)
    })
    window.addEventListener('keyup', (e) => this.release(e.key.toLowerCase()))
    canvas.addEventListener('pointerdown', (e) => {
      this.drag = { x: e.clientX, y: e.clientY }
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return
      if (this.cameraMode === 0) this.view(1)
      const sign = this.cameraMode === 2 ? 1 : -1
      this.look += sign * (e.clientX - this.drag.x) * 0.005
      this.tilt = clamp(
        this.tilt + sign * (e.clientY - this.drag.y) * 0.004,
        this.cameraMode === 2 ? -1.28 : -0.08,
        1.36,
      )
      this.drag = { x: e.clientX, y: e.clientY }
    })
    canvas.addEventListener('lostpointercapture', () => (this.drag = undefined))
    canvas.addEventListener('wheel', (e) => {
      if (this.cameraMode === 2) {
        this.drone.addScaledVector(this.camera.getWorldDirection(v()), -e.deltaY * 0.021)
      } else this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0008), 9, 45)
    })
  }
  view(mode: number) {
    this.cameraMode = mode
    this.look = this.yaw
    if (mode === 2) this.drone.copy(this.camera.position)
    if (mode === 0) {
      this.tilt = 0.111
      this.zoom = 17.56
    }
  }
  sailTo(i: number) {
    this.idle = false
    this.view(0)
    if (i === this.destination || i < 0) {
      this.destination = -1
      this.route = []
      this.trim = 0
      return
    }
    this.route = course(this.p, i)
    if (this.route.length) this.destination = i
    this.nearby = -1
  }
  private controls(dt: number) {
    const down = (key: string) => this.keys.has(key) || (this.presses.get(key) ?? 0) > this.time
    const pressed = (a: string, b = a) => +(down(a) || down(b))
    const throttle = pressed('w', 'arrowup') - pressed('s', 'arrowdown')
    const helm = pressed('d', 'arrowright') - pressed('a', 'arrowleft')
    const user = this.cameraMode !== 2
    if (!user) {
      this.drone.addScaledVector(this.camera.getWorldDirection(v()), throttle * 22 * dt)
      this.drone.addScaledVector(v(Math.cos(this.yaw), 0, Math.sin(this.yaw)), helm * dt * 22)
      this.drone.y += dt * 15 * (pressed('e') - pressed('q'))
      this.drone.y = clamp(this.drone.y, 1.16, 130)
      this.drone.x = clamp(this.drone.x, -300, 300)
      this.drone.z = clamp(this.drone.z, -318, 276)
    } else if (helm || throttle) {
      this.destination = -1
      this.route = []
      this.idle = false
      this.trim = clamp(this.trim + throttle * dt * 0.53, 0, 1)
    }
    const automatic = this.destination >= 0
    let change = 0
    if (automatic) {
      const target = this.route[0]
      const gap = distance(this.p, target)
      change = angle(bearing(this.p, target) - this.heading)
      this.heading += clamp(change, -1.02 * dt, 1.02 * dt)
      this.trim = clamp(1 - Math.abs(change) * 0.89, 0, 1) * Math.min(1, gap * 0.22)
      if (gap < 2.45) {
        this.route.shift()
        if (!this.route.length) {
          this.destination = -1
          this.trim = 0
        }
      }
    } else {
      this.rudder = damp(this.rudder, user ? helm : 0, 6, dt)
      this.heading += this.rudder * dt * 0.75
    }
    const speed = this.trim * (this.weather === 0 ? 4.8 : this.weather === 1 ? 7 : 9)
    this.speed = damp(this.speed, speed, automatic ? 3.4 : 1.94, dt)
    const advance =
      this.speed * dt * (this.idle ? 0.084 : 1.54) * (automatic ? Math.max(0, Math.cos(change)) : 1)
    this.p.x += Math.sin(this.heading) * advance
    this.p.z -= Math.cos(this.heading) * advance
    for (const o of circles) {
      const d = distance(this.p, o)
      if (d < o.r + 3.25) {
        this.p.x = o.x + ((this.p.x - o.x) * (o.r + 3.25)) / d
        this.p.z = o.z + ((this.p.z - o.z) * (o.r + 3.25)) / d
        if (!automatic) {
          this.speed = 0
          this.trim = 0
        }
      }
    }
    if (Math.abs(this.p.x) > 263 || this.p.z > 260 || this.p.z < -306) {
      this.speed = 0
      this.trim = 0
    }
    this.p.x = clamp(this.p.x, -263, 263)
    this.p.z = clamp(this.p.z, -306, 260)
    const close = sites.findIndex((o) => distance(this.p, o) < o.r + 19)
    this.nearby = close
  }
  update(dt: number) {
    if (this.cycling) this.hour = (this.hour + dt * 0.08) % 24
    this.wind = damp(this.wind, [0.33, 1, 2.38][this.weather], 1.65, dt)
    this.storm = damp(this.storm, +(this.weather === 2), 1.1, dt)
    const n = Math.ceil(dt / 0.034)
    for (let i = 0; i < n; i++) {
      this.controls(dt / n)
      this.time += dt / n
    }
    this.p.y = seaLevel(this.p.x, this.p.z, this.time) * this.wind
    this.audio.update(this.wind, this.storm, this.speed)
    // Open the chase framing on the final approach. Keep the wings below
    // the heading ribbon, with the boat to one side of the monument.
    const eagle = sites[2]
    const approaching = this.cameraMode === 0 && (this.destination === 2 || this.nearby === 2)
    const proximity = 1 - T.MathUtils.smoothstep(distance(this.p, eagle), 32, 78)
    this.approach = damp(this.approach, approaching ? proximity : 0, 3.8, dt)
    const targetOffset = this.idle ? 0.89 : this.destination < 0 ? 0.63 : 0.26
    const framedOffset = Math.min(0.51, this.camera.aspect * .3)
    this.offset = damp(this.offset, T.MathUtils.lerp(targetOffset, framedOffset, this.approach), 1.23, dt)
    if (this.cameraMode === 0) this.look = this.heading - this.offset
    this.yaw += angle(this.look - this.yaw) * (1 - Math.exp(-dt * 5.5))
    this.pitch = damp(this.pitch, this.tilt - this.approach * .086, 6, dt)
    this.radius = damp(this.radius, this.zoom, 4, dt)
    const cam = this.camera
    const dir = v(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      -Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch),
    )
    if (this.cameraMode === 2) {
      cam.position.lerp(this.drone, 1 - Math.exp(-dt * 7))
      cam.lookAt(dir.add(cam.position))
    } else {
      const dist = (this.radius + 5.5 * this.approach) * Math.max(1, 0.86 / cam.aspect)
      const focus = v(this.p.x, 3.17 + this.approach * 1.23, this.p.z)
      const desired = focus.clone().addScaledVector(dir, -dist)
      desired.y = Math.max(desired.y, 1.28)
      if (cam.position.lengthSq() < 0.1 || cam.position.distanceTo(desired) < 0.08) cam.position.copy(desired)
      else cam.position.lerp(desired, 1 - Math.exp(-dt * 9.1))
      cam.lookAt(focus)
    }
    cam.updateMatrixWorld()
  }
}
