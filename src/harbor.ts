import * as T from 'three'
import { ball, batch, box, canvasTex, piece, rod, surface, tile, tube, type XYZ } from './craft'

// Bake soft ambient shadows into the same harbour plan used for the pilings.
export function harborPlan() {
  const bounds = new T.Vector4(20, -68, 48, 32)
  const texture = canvasTex(768, 512, () => {})
  texture.colorSpace = T.NoColorSpace
  texture.flipY = false
  const ctx = texture.image.getContext('2d')!
  ctx.scale(768 / bounds.z, 512 / bounds.w)
  ctx.translate(-bounds.x, -bounds.y)
  function shade(x: number, z: number, width: number, depth: number, strength: number) {
    ctx.save()
    ctx.translate(x, z)
    ctx.scale(width, depth)
    const falloff = ctx.createRadialGradient(0, 0, 0.07, 0, 0, 1)
    falloff.addColorStop(0, 'white')
    falloff.addColorStop(1, 'transparent')
    ctx.globalAlpha = strength
    ctx.fillStyle = falloff
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
    texture.needsUpdate = true
  }
  return { texture, bounds, shade }
}
export type Shade = ReturnType<typeof harborPlan>['shade']

// Box-project the merged boards and beams. Grain is vertical on the siding,
// lengthwise on the wharf. Leave the window and lantern batches unmodified.
function weatherBoards() {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    map: tile('driftwood', true),
    normalMap: tile('driftwood-detail'),
    side: T.DoubleSide,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec3 relief=texture2D(normalMap,vNormalMapUv).rgb;
      roughnessFactor=relief.b;
      normal=normalize(tbn*vec3(relief.rg*2.-1.,1.));
    `)
  }
  return (g: T.Group) => {
    batch(g)
    for (const mesh of g.children) {
      if (!(mesh instanceof T.Mesh && mesh.material.vertexColors)) continue
      const { position: p, normal: n, uv, color } = mesh.geometry.attributes
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
        if (Math.abs(n.getY(i)) > 0.65) uv.setXY(i, x / 3.7, z / 2.6)
        else uv.setXY(i, y / 3.7, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? z : x) / 2.6)
        const wet = T.MathUtils.smoothstep(y, -0.55, 1.05)
        color.setXYZ(i, color.getX(i) * (.42 + .58 * wet), color.getY(i) * (.6 + .4 * wet), color.getZ(i))
      }
      mesh.material = material
    }
  }
}

function sampan(scene: T.Scene, x: number, z: number, angle: number, paint: string, post: XYZ) {
  const hull = new T.Group()
  const edge = '#f5c575'
  for (const side of [-1, 1]) {
    const sideAt = (u: number, t: number): XYZ => {
      const k = 2 * u - 1
      return [k * (2.49 + t * .37), t * .66 - .23 + .39 * k ** 4, side * (.38 + t * .33) * (1 - k * k)]
    }
    for (const [start, end, color] of [[0, .56, '#643122'], [.56, .87, paint], [.87, 1, edge]] as const) {
      piece(hull, surface(24, 1, (u, t) => sideAt(u, start + (end - start) * t)), color)
    }
    tube(hull, '#552a18', Array.from({ length: 13 }, (_, i) => sideAt(i / 12, 1)), .043)
  }
  for (let i = -2; i <= 2; i++) box(hull, '#a6552e', i * .84, .34, 0, .25, .074, 1.32 - .119 * i * i)
  rod(hull, edge, [-1.85, .61, .29], [1.35, .47, -.55], .038)
  ball(hull, '#b55e2b', 1.5, .47, -.57, .46, .057, .144).rotation.y = .25
  batch(hull)
  hull.position.set(x, 0, z)
  hull.rotation.y = angle
  scene.add(hull)
  const bow = hull.localToWorld(new T.Vector3(2.81, .79, 0))
  tube(scene, '#ae8449', [bow.toArray(), [(bow.x+post[0])*.5,.57,(bow.z+post[2])*.5], post], .024)
  return (t: number) => {
    hull.rotation.x = .054 * Math.sin(t * 1.42 + x)
    hull.position.y = .089 * Math.sin(t * 1.63 + z)
  }
}

function roof(g: T.Group, x: number, y: number, z: number, style: number) {
  const color = ['#ad4427', '#527c77', '#8a321e', '#9c6739'][style]
  const beam = '#57331f', trim = '#e9b471'
  const height = [2.98, 1.48, 2.45, 1.88][style]
  const hip = [0, 2.36, 0, 1.48][style]
  const kick = [.38, .085, .18, .12][style]
  const width = [3.55, 3.7, 3.44, 3.71][style]
  const ridge = y + 3 + height
  const at = (side: number, u: number, t: number): XYZ => [
    x + side * t * width,
    ridge - height * t - .54 * t * (1 - t) + kick * u ** 6,
    z + u * (3.53 - hip * (1 - t)),
  ]
  for (const side of [-1, 1]) {
    piece(g, surface(18, 8, (u,t) => at(side, 2*u-1, t)), color)
    for (let j = 0; j <= 16; j++) {
      const points = Array.from({length: 6}, (_, i) => at(side, j/8-1, i/5))
      tube(g, j%16 ? beam : trim, points, j%16 ? .032 : .097, 8)
    }
    rod(g, trim, at(side, -1, 1), at(side, 1, 1), .083)
    if (hip) {
      piece(g, surface(12, 6, (u,t) => {
        const p = at(2*u-1, side, t)
        p[1] -= .13*t*(1-Math.abs(2*u-1))
        return p
      }), color)
      rod(g, trim, at(-1, side, 1), at(1, side, 1), .089)
    } else {
      // Recessed timber gable and ventilation slots.
      const face = z + (side > 0 ? 1.48 : -2.88)
      piece(g, surface(2, 1, (u,t) => [x + width*(2*u-1)*(1-t), y+2.9+height*t, face]), beam)
      for (let j = 0; j < 5; j++) box(g, trim, x, y+3.49+j*.19, face+side*.08, 2.1-j*.3, .072, .09)
      const tip = at(side, 1, 1)
      tube(g, trim, [at(side, 1, .9), tip, [tip[0]+side*.31,tip[1]+.19,tip[2]]], .063, 6)
    }
    // A raised secondary roof, with an open strip between its eaves and the main pitch.
    if (style === 2) {
      piece(g, surface(10, 2, (u,t) => [x+side*1.46*t,ridge+.75-1.16*t,z+7.35*(u-.5)]), color)
      rod(g, trim, [x,ridge+.75,z+3.68], [x+side*1.46,ridge-.41,z+3.68], .071)
      box(g, beam, x+side*.82,ridge-.29,z,.12,.81,6.92)
    }
  }
  tube(g, trim, [at(0,-1,0),at(0,0,0),at(0,1,0)],.086)
  if (!hip) {
    for (const sign of [-1,1]) {
      const tip = at(0,sign,0)
      rod(g, trim, tip, [x,tip[1]+.46,tip[2]+sign*.14], .109, .016)
    }
  }
}

export function village(scene: T.Scene, shade: Shade) {
  const wood = '#974f29',
    edge = '#db9957',
    dark = '#502c22'
  const glow = new T.MeshBasicMaterial({ color: 0xffe89a })
  const weather = weatherBoards()
  function piling(group: T.Group, x: number, z: number, y: number, r: number) {
    rod(group, wood, [x, -1, z], [x, y, z], r)
    shade(x, z, 1.03, .91, .92)
  }
  const windows = new T.MeshBasicMaterial({ color: 0xffcb69 })
  const lights: T.Sprite[] = []
  const lampWorld = canvasTex(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#fff9ad')
    grad.addColorStop(0.19, '#ffc25999')
    grad.addColorStop(0.54, '#ff6a213a')
    grad.addColorStop(1, '#fc480000')
    c.fillStyle = grad
    c.fillRect(0, 0, 64, 64)
  })
  const flare = new T.SpriteMaterial({
    map: lampWorld,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  function bulb(g: T.Group, x: number, y: number, z: number) {
    ball(g, glow, x, y, z, 0.079, 0.109, 0.079, 0)
    const sprite = new T.Sprite(flare)
    sprite.scale.setScalar(2)
    sprite.position.set(x, y, z)
    lights.push(sprite)
  }
  const g = new T.Group()
  function hut(g: T.Group, x: number, y: number, z: number, index: number) {
    const walls = ['#ae5727', '#8a3922', '#487367', '#9d672c'][index % 4]
    shade(x, z, 6.1, 6.1, .83)
    roof(g, x, y, z, index)
    box(g, wood, x, y, z, 6.6, 0.27, 6.5)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        piling(g, x + i * 3, z + j * 3, y + .36, .14)
      }
    box(g, walls, x, y + 1.52, z - 0.72, 5, 2.86, 4.28)
    for (let j = 0; j < 19; j++) box(g, wood, x - 2.43 + 0.27 * j, y + 1.59, z + 1.431, 0.025, 2.73, 0.012)
    for (let i = -2; i <= 2; i++) {
      if (i === 0) {
        box(g, dark, x, y + 1.26, z + 1.48, 1.03, 2.35, .14)
        box(g, wood, x, y + 1.21, z + 1.56, .84, 2.13, .09)
        ball(g, edge, x+.27, y+1.12, z+1.64, .065, .065, .065)
        continue
      }
      if (index === 1 && Math.abs(i) === 2) continue
      box(g, edge, x + i * 1.13, y + 1.47, z + 1.44, 0.076, 2.86, 0.08)
      box(g, dark, x + i * 1.01, y + 1.52, z + 1.48, 0.83, 1.24, 0.075)
      box(g, windows, x + i * 1.01, y + 1.52, z + 1.55, 0.62, 1.06, 0.045)
      box(g, dark, x + i * 1.01, y + 1.52, z + 1.58, 0.055, 1.12, 0.041)
    }
    for (let sign = -1; sign <= 1; sign += 2) {
      box(g, dark, x + sign * 2.83, y + 1.45, z + 2.63, 0.13, 3.06, 0.14)
      box(g, wood, x + sign * 2.87, y + 0.96, z + 1, 0.104, 0.101, 4)
      box(g, wood, x + sign * 2.06, y + 0.96, z + 2.94, 1.82, 0.109, 0.117)
      for (let i = 0; i < 7; i++)
        box(g, edge, x + sign * (1.2 + i * 0.25), y + 0.49, z + 2.94, 0.067, 0.94, 0.079)
      for (let j = 0; j < 3; j++) {
        box(g, dark, x + sign * 2.53, y + 1.62, z - j * 1.27 + 0.64, 0.09, 1.38, 0.97)
        box(g, windows, x + sign * 2.58, y + 1.62, z - j * 1.27 + 0.64, 0.053, 1.14, 0.71)
      }
      rod(g, wood, [x, .25, z + 3], [x + sign * 3, y, z + 3], .071)
      if (index % 2) {
        box(g, edge, x + sign * 2.09, y + .62, z + 2.94, 1.84, .067, .084)
      } else {
        rod(g, wood, [x + sign * 2.83, y + 2, z + 2.65], [x + sign * 1.7, y + 3.01, z + 2.65], .066)
      }
    }
    tube(
      g,
      dark,
      [
        [x - 2.89, y + 2.98, z + 2.88],
        [x, y + 2.54, z + 2.92],
        [x + 2.89, y + 2.98, z + 2.88],
      ],
      0.022,
    )
    const bulbs = index % 2 ? 2 : 3
    for (let i = -bulbs; i <= bulbs; i++) bulb(g, x + i * 2.42 / bulbs, y + 2.43 + .31 * (i/bulbs)**2, z + 2.93)
  }
  for (let i = 0; i < 4; i++) hut(g, 31 + i * 7.61, 1.56 + 0.25 * (i % 3), -62 + 1.62 * i, i)
  for (let i = 0; i < 4; i++) {
    const length = 8 - i * 1.62
    box(g, wood, 31 + i * 7.61, 1.43, -51.62 - length * 0.5, 1.83, 0.22, length + 0.5)
  }
  box(g, wood, 45, 1.32, -51.34, 1.87, 0.25, 0.96)
  for (let j = 0; j < 37; j++) {
    box(g, wood, 45, 1.35, -51 + j * 0.33, 1.86, 0.18, 0.32)
    if (j % 8 === 0) {
      for (const dx of [-0.87, 0.87])
        piling(g, 45 + dx, -51 + j * .33, 2.1, .1)
    }
  }
  for (let i = -2; i <= 2; i++) {
    box(g, wood, 44 + i * 7.38, 1.42, -51.62, 7.4, 0.19, 1.51)
    for (let j = 0; j < 3; j++)
      piling(g, 41 + i * 7.38 + j * 2.8, -51.16, 1.63, .12)
  }
  for (let i = 0; i < 6; i++) {
    box(g, wood, 45, 1.32 - i * .22, -38.82 + .28 * i, 1.81, .13, .32)
    shade(29 + i*5.8, -51.62, 6, 2.1, .5)
  }
  for (const side of [-1, 1]) rod(g, dark, [45+side*.8,1.2,-39], [45+side*.8,.12,-37.41],.083)
  const boats = [
    sampan(scene, 32.4, -49.17, .11, '#129599', [33.62, 1.57, -51.16]),
    sampan(scene, 42.74, -44.5, 1.51, '#db3b1d', [44.13, 1.94, -48.36]),
    sampan(scene, 52, -49.24, 2.96, '#18779a', [48.38, 1.61, -51.16]),
  ]
  const raft = new T.Group()
  hut(raft, -96, 0.75, 56, 2)
  for (let i = -2; i <= 2; i++) {
    box(raft, edge, -96 + i * 5, 0.38, 60, 0.55, 0.41, 20)
    box(raft, wood, -96, 0.38, 60 + i * 5, 20, 0.41, 0.54)
    for (let j = -2; j <= 2; j++) {
      ball(raft, '#1a6587', -96 + i * 5, 0.18, 60 + j * 5, 0.63, 0.58, 0.63, 0)
      rod(raft, wood, [-96 + i * 5, 0.42, 60 + j * 5], [-96 + i * 5, 1.4, 60 + j * 5], 0.065)
    }
    tube(
      raft,
      dark,
      [
        [-106, 1.3, 60 + i * 5],
        [-96, 0.85, 60 + i * 5],
        [-86, 1.3, 60 + i * 5],
      ],
      0.033,
    )
  }
  weather(raft)
  weather(g)
  scene.add(g, raft, ...lights)
  return (t: number, day: number) => {
    boats.forEach(move => move(t))
    glow.color.set('#ffbe66').multiplyScalar(4.2-day*1.54)
    raft.position.y = 0.115 * Math.sin(t * 1.04)
    windows.color.set('#ffbf57').lerp(new T.Color('#9d5732'), day * 0.82)
    flare.opacity = 1 - day * 0.61
  }
}
