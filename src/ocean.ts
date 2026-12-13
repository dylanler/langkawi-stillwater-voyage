import * as T from 'three'
import { v, tile, rng, tau } from './craft'
import { harborPlan } from './harbor'
import { makeSpray } from './spray'
import { film, skyLight } from './lighting'
import sky from './sky.glsl?raw'
import waves from './waves.glsl?raw'
import sea from './sea.glsl?raw'

const smooth = T.MathUtils.smoothstep

export function seaLevel(x: number, z: number, t: number) {
  function wave(dx: number, dz: number, length: number, height: number) {
    const k = tau / length
    return Math.sin(k * (dx * x + dz * z - Math.sqrt(9.81 / k) * t)) * height
  }
  return wave(0.8, 0.6, 11.8, 0.088) + wave(-0.28, 0.96, 6.1, 0.047) + wave(0.96, -0.28, 3.8, 0.028)
}

function coralGarden() {
  const random = rng(808)
  const reef = new T.Scene()
  // Reefs are culled in patches. Only shallow water near the eye can show them.
  const form = new T.IcosahedronGeometry(1, 0)
  // A shaded base and cream tips give the colonies relief through refraction.
  const albedo = []
  const points = form.attributes.position
  for (let i = 0; i < points.count; i++) {
    const value = .64 + .41 * points.getY(i) - .19 * points.getX(i)
    albedo.push(value, value, value)
  }
  form.setAttribute('color', new T.Float32BufferAttribute(albedo, 3))
  const mat = new T.MeshBasicMaterial({ vertexColors: true })
  let forms: T.InstancedMesh
  const branchRandom = rng(2330)
  const obj = new T.Object3D()
  let count = 0
  function coral(x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
    obj.position.set(x, y, z)
    obj.rotation.set(random() * 0.34, random() * 6, random() * 0.42 - 0.22)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    forms.setColorAt(count, new T.Color(c).multiplyScalar(0.6 + random() * 0.74))
    forms.setMatrixAt(count++, obj.matrix)
  }
  const colors = ['#eb805b', '#ff8940', '#e46da0', '#48baa5', '#52777a', '#f2d385']
  for (let i = 0; i < 230; i++) {
    const a = random() * tau,
      r = i < 6 ? 9 + random() * 5 : 25 + random() * 255
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    forms = new T.InstancedMesh(form, mat, 200)
    forms.position.set(x, 0, z)
    count = 0
    coral(0, -5, 0, 3, 1.8, 3, '#237c79')
    for (let j = 0; j < 9; j++) {
      const px = random() * 4 - 2,
        pz = random() * 4 - 2
      const c = colors[Math.floor(random() * colors.length)]
      coral(px, -3.8, pz, 0.9, 0.95, 0.8, '#387573')
      coral(px, -2.9, pz, 0.65 + random() * 0.55, 0.18 + random() * 0.41, 0.68, c)
      // Overlapping plates with pale, upturned growing margins.
      if (j % 3 !== 0) {
        const tint = new T.Color(c)
        for (let k = 0; k < 9; k++) {
          const angle = k * 2.4
          const radius = .34 + .36 * branchRandom()
          const spread = .62 - k * .057
          obj.position.set(px+spread*Math.cos(angle), -2.68+k*.047, pz+spread*Math.sin(angle))
          obj.rotation.set(.28*Math.sin(angle), -angle, .29)
          obj.scale.set(radius,.083,radius*.66)
          obj.updateMatrix()
          forms.setMatrixAt(count, obj.matrix)
          forms.setColorAt(count++, tint.clone().lerp(new T.Color('#fff1ae'),k*.03))
        }
      } else {
        for (let k = 0; k < 6; k++) {
          const dir = (k * tau) / 6 + branchRandom() * 0.25
          const height = branchRandom() * 0.64 + 0.29
          for (let step = 0; step < 3; step++) {
            const spread = 0.115 + 0.132 * step,
              thick = 0.105 - 0.017 * step
            obj.position.set(
              px + Math.sin(dir) * spread,
              -2.59 + height * 0.27 * step,
              pz + Math.cos(dir) * spread,
            )
            obj.rotation.set(0.48 * Math.cos(dir), 0, -0.48 * Math.sin(dir))
            obj.scale.set(thick, height * 0.33, thick)
            obj.updateMatrix()
            forms.setMatrixAt(count, obj.matrix)
            forms.setColorAt(count++, new T.Color(c).lerp(new T.Color('#fff0ce'), step * 0.24))
          }
        }
      }
    }
    forms.count = count
    reef.add(forms)
  }
  return reef
}

export function makeOcean(scene: T.Scene, renderer: T.WebGLRenderer) {
  const output = film(renderer)
  const mirror = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const bed = new T.WebGLRenderTarget(1, 1)
  const reef = coralGarden()
  const { spray, move } = makeSpray()
  scene.add(spray)
  const harbor = harborPlan()
  const reflected = new T.PerspectiveCamera()
  const fog = (scene.fog = new T.FogExp2('#ffd8ae', 0.0044))
  let azimuthScale = 1
  const u = {
    time: { value: 0 },
    day: { value: 1 },
    dusk: { value: 0 },
    dawn: { value: 0 },
    sun: { value: v() },
    storm: { value: 0 },
    wind: { value: 1 },
    haze: { value: fog.color },
    boat: { value: v() },
    hullLevel: { value: 0 },
    speed: { value: 0 },
    harbor: { value: harbor.texture },
    bounds: { value: harbor.bounds },
    mirror: { value: mirror.texture },
    bed: { value: bed.texture },
    swells: { value: tile('swells') },
    caustics: { value: tile('caustics') },
    skyMap: { value: tile('clouds') },
  }
  const skyDome = new T.Mesh(
    new T.SphereGeometry(1100, 48, 32),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
        gl_Position.z=gl_Position.w*.999999;
      }`,
      fragmentShader: sky,
      side: T.BackSide,
      depthWrite: false,
      uniforms: u,
    }),
  )
  skyDome.frustumCulled = false
  skyDome.renderOrder = 5
  const environment = skyLight(renderer, scene, skyDome)
  const geom = new T.PlaneGeometry(2, 2, 144, 144)
  geom.rotateX(-Math.PI / 2)
  const pos = geom.attributes.position
  const warp = (t: number) => t * 32 + Math.pow(t, 7) * 850
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, warp(pos.getX(i)), 0, warp(pos.getZ(i)))
  const ocean = new T.Mesh(
    geom,
    new T.ShaderMaterial({ vertexShader: waves, fragmentShader: sea, uniforms: u }),
  )
  ocean.frustumCulled = false
  const ambient = new T.HemisphereLight('#d4eaff', '#ffa674', 1.6)
  const key = new T.DirectionalLight()
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 80 })
  key.shadow.normalBias = 0.009
  key.shadow.bias = -0.00007
  const fill = new T.DirectionalLight('#fff0cb', 0.8)
  fill.position.set(5, 9, 6)
  scene.add(skyDome, ocean, ambient, key, key.target, fill)
  const rainPos: number[] = []
  const rand = rng(7)
  for (let i = 0; i < 3100; i++) {
    const x = rand() * 42 - 21,
      y = rand() * 24,
      z = rand() * 42 - 21
    rainPos.push(x, y, z, x - 0.12, y - 0.53, z + 0.095)
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(rainPos, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xc8fbff, transparent: true, depthWrite: false }),
  )
  scene.add(rain)
  function update(
    t: number,
    hours: number,
    wind: number,
    storm: number,
    boat: T.Vector3,
    heading: number,
    speed: number,
  ) {
    const height = Math.sin(((hours - 6.37) * Math.PI) / 12)
    const day = (u.day.value = smooth(height, -0.19, 0.052))
    const dusk = (u.dusk.value = 1 - smooth(height, 0.094, 0.57))
    u.dawn.value = 1 - smooth(hours, 10, 16)
    const elevation = height < 0 ? 0.036 - height * 0.168 : 0.036 + height * 1.09
    const azimuth = (-0.046 - 0.285 * Math.sin(((hours - 0.93) * Math.PI) / 12)) * azimuthScale
    u.sun.value.set(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      -Math.cos(elevation) * Math.cos(azimuth),
    )
    u.time.value = t
    u.storm.value = storm
    u.wind.value = wind
    u.boat.value.set(boat.x, boat.z, heading)
    u.speed.value = speed
    u.hullLevel.value = boat.y
    move(boat, heading, speed, t, day, output.sceneColor.height)
    fog.color
      .set('#aedeee')
      .lerp(new T.Color('#d29880'), dusk)
      .lerp(new T.Color('#94a9b8'), storm)
      .lerp(new T.Color('#1a3354'), 1 - day)
    fog.density = 0.00283 + 0.003 * storm
    environment(u.sun.value, day, storm)
    // Follow the boat on a texel grid in the sun's perpendicular plane.
    const direction = u.sun.value.clone()
    direction.y = Math.max(0.31, direction.y)
    direction.normalize()
    const across = v().crossVectors(direction, key.up).normalize()
    const up = v().crossVectors(across, direction)
    const texel = 20 / key.shadow.mapSize.x
    const focus = key.target.position.copy(boat)
    focus.y += 2.5
    for (const axis of [across, up]) {
      const offset = focus.dot(axis)
      focus.addScaledVector(axis, Math.round(offset / texel) * texel - offset)
    }
    key.position.copy(focus).addScaledVector(direction, 38)
    key.intensity = (0.82 + day * 4.5) * (1 - storm * 0.86)
    key.color
      .set('#fff8e4')
      .lerp(new T.Color('#ffb567'), dusk)
      .lerp(new T.Color('#75acff'), 1 - day)
    fill.intensity = 0.19 + day * 0.26
    fill.color.set('#ffebd4').lerp(new T.Color('#ffc07e'), 1 - day)
    ambient.intensity = 0.46 + day * 0.24 - storm * 0.12
    ambient.color.set('#cfe7ff').lerp(new T.Color('#7697dc'), 1 - day)
    ambient.groundColor.set('#ffbc81').lerp(new T.Color('#0c5995'), 1 - day)
    rain.visible = storm > 0.03
    if (rain.visible) {
      const p = rainGeo.attributes.position
      for (let i = 0; i < p.count; i += 2) {
        const y = (rainPos[3 * i + 1] + 240000 - t * 16) % 24
        p.setY(i, y)
        p.setY(i + 1, y - 0.53)
      }
      p.needsUpdate = true
      rain.material.opacity = storm * 0.33
    }
    return day
  }
  function render(camera: T.PerspectiveCamera) {
    const dir = camera.getWorldDirection(v())
    reflected.copy(camera)
    reflected.position.y *= -1
    dir.y *= -1
    reflected.lookAt(dir.add(reflected.position))
    // Oblique near plane on the mirror camera clips submerged geometry.
    reflected.updateMatrixWorld()
    const plane = new T.Plane(v(0, 1, 0), 0.018).applyMatrix4(reflected.matrixWorldInverse)
    const clip = new T.Vector4(...plane.normal.toArray(), plane.constant)
    const corner = new T.Vector4(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
      .applyMatrix4(reflected.projectionMatrixInverse)
    if (clip.dot(corner) > 0.001) {
      clip.multiplyScalar(2 / clip.dot(corner))
      const e = reflected.projectionMatrix.elements
      e[2] = clip.x
      e[6] = clip.y
      e[10] = clip.z + 1
      e[14] = clip.w
    }
    ocean.position.set(Math.round(camera.position.x), 0, Math.round(camera.position.z))
    rain.position.set(camera.position.x, camera.position.y - 11, camera.position.z)
    spray.visible = ocean.visible = false
    renderer.setRenderTarget(mirror)
    renderer.render(scene, reflected)
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(bed)
    for (const patch of reef.children) {
      patch.visible =
        (patch.position.x - camera.position.x) ** 2 + (patch.position.z - camera.position.z) ** 2 < 60 ** 2
    }
    renderer.render(reef, camera)
    renderer.setRenderTarget(output.sceneColor)
    spray.visible = ocean.visible = true
    renderer.render(scene, camera)
    output.finish()
    renderer.shadowMap.autoUpdate = true
  }
  function resize(w: number, h: number) {
    azimuthScale = Math.min(1, (w / h) * 1.12)
    output.resize()
    mirror.setSize(Math.ceil(w * 0.72), Math.ceil(h * 0.72))
    bed.setSize(Math.ceil(w * 0.57), Math.ceil(h * 0.57))
  }
  return { update, render, resize, harbor }
}
