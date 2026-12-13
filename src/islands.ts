import * as T from 'three'
import { box, ball, rod, tube, rng, canvasTex, surface, tile, piece, v, batch, tau, type XYZ } from './craft'
import { dataranLang } from './monument'
import { village, type Shade } from './harbor'
import { sites } from './chart'

import { canopy, limestone } from './coast'

export function makeArchipelago(scene: T.Scene, shade: Shade) {
  const random = rng(722)
  const stone = limestone()
  const forest = canopy()
  const treeMesh = forest.mesh
  const rocks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    stone,
    4500,
  )
  const boulder = rocks.geometry
  const rockTint = new Float32Array(boulder.attributes.position.count * 3).fill(.77)
  boulder.setAttribute('color', new T.BufferAttribute(rockTint, 3))
  const obj = new T.Object3D()
  let n = 0,
    nr = 0
  function tree(x: number, y: number, z: number, w: number, light: number) {
    if (n >= 28000) return
    obj.position.set(x, y, z)
    obj.scale.set(w * 1.18, w * (0.84 + random() * 0.67), w)
    obj.rotation.set(0, 0, 0)
    obj.updateMatrix()
    treeMesh.setMatrixAt(n, obj.matrix)
    treeMesh.setColorAt(n++, new T.Color().setHSL(0.205 + random() * 0.185, 0.34 + random() * 0.19, light * 1.1))
  }
  function rock(x: number, y: number, z: number, w: number, h: number, d: number) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(random() * 0.55, random() * Math.PI, random() * 0.43)
    obj.updateMatrix()
    rocks.setMatrixAt(nr++, obj.matrix)
  }
  const sands = new T.MeshStandardMaterial({
    color: '#ffe1a5',
    map: tile('limestone', true),
    side: T.DoubleSide,
    roughness: 1,
  })
  sands.vertexColors = true
  function karst(x: number, z: number, r: number, h: number, slender = 1, tropical = false) {
    const seed = random() * tau,
      tilt = random() * 0.2 - 0.1
    function cliff(u: number, t: number): XYZ {
      const a = u * tau
      const ragged =
        0.052 * Math.cos(a * 5 + seed) +
        0.08 * Math.sin(a * 3 + seed + t * 2) +
        0.035 * Math.sin(a * 13 + t * 1.4) +
        0.029 * Math.cos(a * 21 + seed - t * 0.9)
      const taper = tropical ? Math.pow(1 - t, 0.62) : Math.pow(1 - t, 0.29) * (1 + 0.11 * Math.sin(t * 3.1))
      const shelf = Math.sin(t * 32 + 2.4 * Math.cos(3 * a + seed))
      const chips = 0.016 * Math.sin(37 * a + 2.1 * shelf) + 0.013 * Math.sin(a * 24 - 15 * t)
      const flank = r * (0.94 + ragged + chips + .027 * shelf) * taper
      const crag =
        1 + 0.096 * Math.sin(a * 3 + seed) + 0.034 * Math.cos(a * 10 + t) + 0.061 * Math.cos(a * 5 - seed)
      return [
        x + Math.sin(a) * flank * slender + tilt * r * t,
        t * h * (1 + (crag - 1) * (1 - t ** 6)) - 0.89,
        z + Math.cos(a) * flank,
      ]
    }
    const geo = surface(92, 28, cliff)
    const uv = geo.attributes.uv,
      colors = []
    for (let i = 0; i < uv.count; i++) {
      const t = uv.getY(i),
        a = uv.getX(i) * tau
      const c = new T.Color(t > 0.88 || tropical ? '#4a714c' : t < 0.085 ? '#887966' : '#c8d0d1')
      c.multiplyScalar(
        (0.68 + 0.23 * Math.sin(a * 12 + seed) * Math.sin(a * 7 - t * 2)) * (0.73 + random() * 0.36),
      )
      colors.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    piece(scene, geo, stone).castShadow = false
    const count = Math.floor(r * 24)
    for (let i = 0; i < count; i++) {
      const u = random(),
        a = u * tau
      let t = Math.sqrt(random())
      if (i % 4 === 1) t = 0.105 + random() * 0.1
      if (
        !tropical &&
        t < 0.78 &&
        t > 0.25 &&
        Math.sin(a * 4 + seed + t * 3) + Math.cos(a * 11 - t * 5) < 0.52
      )
        continue
      const [px, py, pz] = cliff(u, t),
        size = Math.min(7.5, r * 0.31) * (0.36 + random() * 0.77)
      const bright = 0.093 + 0.134 * t + 0.059 * Math.sin(a) + random() * 0.166
      tree(px, py + size * 0.136, pz, size, Math.max(0.076, bright))
    }
    for (let i = 0; i < r * 1.9; i++) {
      const [px, , pz] = cliff(random(), random() * 0.16)
      const w = r * (0.017 + random() * 0.05)
      rock(px, 0.18, pz, w, w * (0.44 + random() * 1.34), w)
    }
  }
  let palms = new T.Group()
  function palm(x: number, y: number, z: number, h: number) {
    const a = random() * tau,
      bend = h * (0.12 + random() * 0.32)
    const at = (t: number): XYZ => [
      x + Math.cos(a) * bend * (2 * t - t * t),
      y + t * h,
      z + Math.sin(a) * bend * (2 * t - t * t),
    ]
    for (let i = 0; i < 6; i++)
      rod(palms, i % 2 ? '#745133' : '#795638', at(i / 6), at((i + 1) / 6), h * 0.018, h * 0.016, 6)
    const [px, py, pz] = at(1)
    for (let i = 0; i < 12; i++) {
      const dir = i * 2.4 + a,
        spread = (0.28 + random() * 0.2) * h,
        lift = (i / 12 - 0.45) * h * 0.39
      const frond = surface(2, 22, (u, t) => {
        const w = (u - 0.5) * h * 0.154 * Math.pow(Math.sin(t * Math.PI), 0.7) * (Math.round(t * 22) % 2 ? 1 : 0.48)
        return [
          Math.sin(dir) * spread * t + w * Math.cos(dir),
          Math.sin(t * 2.98) * h * 0.125 + lift * t - Math.abs(w) * 0.8,
          Math.cos(dir) * spread * t - w * Math.sin(dir),
        ]
      })
      piece(palms, frond, ['#4c8a32', '#7baa36', '#24592e', '#5a8e23'][i % 4], px, py, pz)
    }
  }
  function beach(x: number, z: number, r: number, num: number) {
    const beachGeo = surface(144, 28, (u, b) => {
        const a = tau * u,
          rad = r * b * (1 + 0.04 * Math.sin(a * 7) + 0.029 * Math.cos(a * 11))
        return [x + Math.cos(a) * rad, 2.3 - 3.15 * b ** 4, z + Math.sin(a) * rad]
      })
    const {position, uv} = beachGeo.attributes
    const beachColors = []
    for(let i=0; i<position.count; i++) {
      const px = position.getX(i), pz = position.getZ(i)
      const dry = T.MathUtils.smoothstep(position.getY(i),.12,.92)
      uv.setXY(i,px/8,pz/8)
      beachColors.push(.37+.63*dry,.43+.57*dry,.48+.52*dry)
    }
    beachGeo.setAttribute('color', new T.Float32BufferAttribute(beachColors,3))
    piece(scene, beachGeo, sands)
    for (let i = 0; i < num; i++) {
      const a = random() * tau,
        d = r * (random() * 0.23 + 0.53)
      palm(x + Math.sin(a) * d, 1.16, z + Math.cos(a) * d, 4 + random() * 5.4)
      for (let j = 0; j < 3; j++)
        tree(
          x + Math.sin(a) * d + random() * 3,
          1.7,
          z + Math.cos(a) * d + random() * 3,
          1.3 + random() * 2.7,
          0.26 + random() * 0.23,
        )
    }
    batch(palms)
    scene.add(palms)
    palms = new T.Group()
    for (let i = 0; i < 28; i++) {
      const a = random() * tau
      rock(x + Math.sin(a) * r * 0.91, 0.43, z + Math.cos(a) * r * 0.91, 1.34, 0.45 + random(), 1.28)
    }
  }
  beach(-82, -107, 45, 35)
  karst(-91, -121, 29, 38, 0.98)
  karst(-72, -108, 20, 27, 0.82)
  karst(-63, -120, 13, 35, 0.75)
  karst(-93, -95, 18, 21)
  karst(-52, -111, 8, 15, 0.75)
  // Reclining profile of Dayang Bunting, with the brow, chin, chest, belly and legs.
  for (const [x, r, h] of [
    [-134, 24, 21],
    [-115, 22, 26],
    [-101, 13, 23],
    [-90, 16, 16],
    [-75, 23, 25],
    [-52, 23, 21],
    [-31, 32, 34],
    [-1, 24, 18],
    [20, 14, 10],
  ])
    karst(x, -241, r, h, 1.17, true)
  beach(136, -157, 61, 31)
  karst(142, -157, 48, 42)
  karst(113, -164, 21, 30)
  karst(95, -149, 13, 23)
  karst(-183, 15, 31, 45, 0.85)
  karst(-141, 154, 37, 26)
  for (const { x, z, r, height } of sites.slice(5)) {
    beach(x, z, r, 47)
    karst(x + 1, z + 5, r * 0.69, height, 1.01, true)
    karst(x - r * 0.32, z - 5, r * 0.38, height * 0.71, 1, true)
  }
  treeMesh.count = n
  rocks.count = nr
  scene.add(treeMesh, rocks)
  // Beyond the sailing chart, soft rows of receding islands.
  const backdrop: T.MeshBasicMaterial[] = []
  const ridge = canvasTex(512, 128, (c) => {
    const tint = c.createLinearGradient(0, 0, 0, 128)
    tint.addColorStop(0, '#bfc5de')
    tint.addColorStop(0.55, '#e2e3e6')
    tint.addColorStop(1, '#fff8ec')
    c.fillStyle = tint
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 950; i++) {
      c.fillStyle = 'rgba(255,250,220,' + random() * 0.019 + ')'
      c.beginPath()
      const x = random() * 512
      c.moveTo(x, 0)
      c.lineTo(x + random() * 44 - 22, 127)
      c.lineTo(x + random() * 20 - 10, 127)
      c.fill()
    }
  })
  ridge.wrapS = T.RepeatWrapping
  ridge.repeat.x = 18
  for (let i = 0; i < 2; i++) {
    const hull = surface(4096, 1, (u, t) => {
      const a = u * tau,
        r = 345 + i * 129 + t * 47
      const bump =
        10 * Math.sin(11 * a + i * 7) +
        8 * Math.cos(a * 17 - i) +
        8 * Math.sin(a * 24 + i * 5) +
        Math.sin(a * 52) * 2 +
        Math.sin(a * 133 + i) * 0.75
      const rough = Math.sin(a * 151) + 0.84 * Math.sin(a * 207) + 0.47 * Math.sin(a * 479) + random() * 0.87
      const h = Math.max(0, 16 + i * 12 + bump * 0.79 + rough * 0.76) * t
      return [Math.sin(a) * r, h - 3, Math.cos(a) * r]
    })
    const m = new T.MeshBasicMaterial({ map: ridge, side: T.DoubleSide, fog: false })
    backdrop.push(m)
    piece(scene, hull, m).castShadow = false
  }
  dataranLang(scene)
  const houses = village(scene, shade)
  const eagles = birds(scene)
  return function update(t: number, day: number, boat: T.Vector3, wind: number) {
    backdrop.forEach((mat, i) =>
      mat.color
        .set('#407099')
        .lerp((scene.fog as T.FogExp2).color, 0.48 + 0.35 * i)
        .lerp(new T.Color('#12203e'), 1 - day),
    )
    forest.update(t, day, wind)
    houses(t, day)
    eagles(t, boat)
  }
}

function kite() {
  const g = new T.Group()
  const wing = '#973e1a',
    ivory = '#ffebcd'
  ball(g, wing, 0, 0, 0, 0.27, 0.29, 0.65)
  ball(g, ivory, 0, 0.13, 0.42, 0.256, 0.269, 0.33)
  ball(g, ivory, 0, 0.3, 0.62, 0.222, 0.23, 0.252)
  rod(g, '#fc9e22', [0, 0.293, 0.8], [0, 0.21, 1], 0.12, 0.02)
  for (const s of [-1, 1]) {
    ball(g, '#321b1a', s * 0.182, 0.347, 0.68, 0.047, 0.047, 0.047, 0)
    for (let i = 0; i < 9; i++) {
      const k = i / 9
      const pinion = ball(
        g,
        i < 3 ? '#4b221c' : wing,
        s * (1.86 - 0.94 * k),
        0.81 - 0.53 * k,
        -0.1 - 0.54 * k,
        0.65,
        0.056,
        0.138,
        0,
      )
      pinion.rotation.z = s * (0.78 - 0.59 * k)
      pinion.rotation.y = s * (0.1 + 0.88 * k)
    }
    tube(
      g,
      wing,
      [
        [0, 0.07, 0.21],
        [s * 0.83, 0.55, 0.34],
        [s * 1.46, 0.63, 0.17],
        [s * 1.93, 0.95, 0],
      ],
      0.136,
      8,
    )
    ball(g, wing, s * 0.83, 0.339, -0.018, 1.04, 0.122, 0.42).rotation.z = s * 0.36
  }
  ball(g, '#6d3219', 0, -0.17, -0.72, 0.42, 0.08, 0.52, 0)
  batch(g)
  return g
}
function birds(scene: T.Scene) {
  const flock = Array.from({ length: 5 }, (_, i) => {
    const eagle = kite()
    eagle.scale.setScalar(0.296 + (i % 3) * 0.069)
    scene.add(eagle)
    return eagle
  })
  return (t: number, boat: T.Vector3) => {
    flock.forEach((e, i) => {
      const a = t * (0.08 + i * 0.003) + i * 2.64 + 1.97
      e.position.set(
        boat.x - 15 + i * 4 + Math.sin(a) * (23 + i * 1.8),
        10 + (i % 3) * 3 + Math.sin(t * 0.67 + i),
        boat.z - 60 + Math.cos(a) * 25,
      )
      e.scale.y = e.scale.x * (0.71 + 0.16 * Math.sin(t * 4 + i))
      e.rotation.set(Math.sin(a * 4) * 0.064, a + Math.PI / 2, 0.21 + Math.sin(a * 2) * 0.15, 'YXZ')
    })
  }
}
