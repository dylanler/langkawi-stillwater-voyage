import * as T from 'three'
import { surface, piece, box, ball, tube, rod, batch, v, tau, type XYZ } from './craft'
import { sailCloth, hullPaint, timber, flag } from './batik'

const gold = new T.MeshStandardMaterial({
    color: '#ffbe46', metalness: 0.61, roughness: 0.29, side: T.DoubleSide,
  }),
  red = '#cb2a16',
  teal = '#007678',
  dark = '#481e12',
  rope = '#c49658'
function dragon(g: T.Group) {
  // A carved, curling bangau with a gilt crest, curling whiskers and a red jaw.
  tube(
    g,
    teal,
    [
      [0, 1.35, -4.14],
      [0, 1.7, -4.56],
      [0, 2, -4.33],
      [0, 2.27, -4.48],
    ],
    0.176,
  )
  tube(
    g,
    gold,
    [
      [0, 1.34, -4.29],
      [0, 1.7, -4.7],
      [0, 2.06, -4.52],
      [0, 2.15, -4.59],
    ],
    0.058,
  )
  ball(g, red, 0, 2.21, -4.55, 0.195, 0.23, 0.32)
  ball(g, gold, 0, 2.27, -4.78, 0.163, 0.124, 0.35).rotation.x = 0.15
  ball(g, dark, 0, 2.14, -4.87, 0.12, 0.074, 0.225)
  tube(
    g,
    red,
    [
      [0, 2.17, -4.57],
      [0, 2.04, -4.85],
      [0, 2.12, -5.09],
    ],
    0.073,
  )
  for (const sign of [-1, 1]) {
    ball(g, gold, sign * 0.158, 2.31, -4.56, 0.085, 0.103, 0.1)
    ball(g, '#112729', sign * 0.223, 2.33, -4.59, 0.035, 0.05, 0.051)
    ball(g, red, sign * 0.077, 2.37, -5.01, 0.069, 0.073, 0.093)
    tube(
      g,
      gold,
      [
        [sign * 0.1, 2.27, -4.48],
        [sign * 0.215, 2.48, -4.29],
        [sign * 0.24, 2.53, -4.04],
        [sign * 0.18, 2.68, -3.95],
      ],
      0.043,
    )
    tube(
      g,
      gold,
      [
        [sign * 0.12, 2.25, -4.98],
        [sign * 0.24, 2.17, -4.74],
        [sign * 0.36, 1.96, -4.63],
        [sign * 0.33, 2.02, -4.53],
      ],
      0.019,
    )
    for (let i = 0; i < 6; i++) {
      const y = 1.6 + i * 0.14,
        z = -4.45 + 0.17 * Math.sin(i * 0.54)
      rod(g, i % 2 ? gold : red, [sign * 0.1, y, z], [sign * 0.18, y + 0.28, z + 0.4], 0.115, 0.004)
      ball(g, gold, sign * 0.151, y, z - 0.1, 0.05, 0.072, 0.066)
    }
    for (let i = 0; i < 4; i++)
      rod(
        g,
        '#fff1ca',
        [sign * 0.1, 2.22, -4.77 - i * 0.065],
        [sign * 0.09, 2.135, -4.78 - i * 0.065],
        0.03,
        0.002,
      )
  }
}

function lamp(g: T.Group, z: number, y: number) {
  rod(g, dark, [0, y - 0.12, z], [0, y + 0.12, z], 0.112)
  ball(g, new T.MeshBasicMaterial({ color: new T.Color('#ffbd54').multiplyScalar(3.7) }), 0, y, z, 0.136, 0.109, 0.136, 2)
  for (let i = 0; i < 4; i++) {
    const x = 0.116 * Math.sin((i * Math.PI) / 2),
      dz = 0.116 * Math.cos((i * Math.PI) / 2)
    rod(g, dark, [x, y - 0.12, z + dz], [x, y + 0.12, z + dz], 0.011)
  }
  rod(g, gold, [0, y + 0.12, z], [0, y + 0.19, z], 0.133, 0.055)
}
// A thin, dyed sheet scatters light through the yarn. Use the deformed
// normals on both faces, with more absorption in the seams and dark inks.
function batik() {
  const silk = new T.MeshStandardMaterial({
    map: sailCloth(), vertexColors: true, side: T.DoubleSide, roughness: 0.91,
  })
  silk.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 lightDir = directionalLights[0].direction;
      vec3 viewDir = normalize(vViewPosition);
      float back = max(0., -dot(normal, lightDir));
      float forward = pow(max(0., -dot(viewDir, lightDir)), 4.);
      float lightPath = 1. / max(.32, back);
      float seam = 1.-smoothstep(0.,.026,abs(fract(7.*vMapUv.x+.5)-.5));
      // Beer-Lambert attenuation plus a broad forward scattering lobe.
      vec3 dye = pow(max(diffuseColor.rgb,vec3(.002)),vec3(1.12+.16*lightPath));
      float transmission = exp(-(.32+.49*seam)*lightPath)*back;
      float rim = pow(1.-saturate(dot(normal,viewDir)),3.);
      outgoingLight += directionalLights[0].color *
        (dye*transmission*(.15+.17*forward)+rim*(.06+.18*back));
      #include <opaque_fragment>
    `)
  }
  return silk
}

export function makeBoat() {
  const root = new T.Group(),
    frame = new T.Group()
  const grain = timber()
  const wood = new T.MeshStandardMaterial({ map: grain, side: T.DoubleSide, roughness: 0.53 })
  const deck = new T.MeshStandardMaterial({
    map: grain, vertexColors: true, roughness: 0.64, side: T.DoubleSide,
  })
  const print = new T.MeshStandardMaterial({ map: hullPaint(), side: T.DoubleSide, roughness: 0.35 })
  const width = (k: number) => 1.04 * (1 - Math.pow(Math.abs(k), 2.27)) + 0.028
  const rise = (k: number) => 0.75 * Math.pow(k, 4) + 0.33 * k * k
  function port(k: number, y: number, s: number): XYZ {
    const flare = Math.min(1, 0.33 + (y + 0.48) * 0.63)
    return [s * (width(k) * flare + 0.045), y + rise(k) * (y + 0.97) * 0.594, k * (4.2 + 0.37 * y)]
  }
  for (const sign of [-1, 1]) {
    const rails: [number, number, string | T.Material][] = [
      [-0.63, -0.25, dark],
      [-0.25, 0.03, '#8b2911'],
      [0.03, 0.19, wood],
      [0.19, 0.24, gold],
      [0.24, 0.32, red],
      [0.32, 0.69, print],
      [0.69, 0.765, wood],
    ]
    for (const [lo, hi, m] of rails) {
      piece(
        frame,
        surface(48, 2, (u, w) => port(u * 2 - 1, lo + (hi - lo) * w, sign)),
        m,
      )
      const rail: XYZ[] = []
      for (let i = 0; i <= 32; i++) rail.push(port(i / 16 - 1, hi, sign))
      tube(frame, hi === 0.765 ? gold : hi === 0.69 ? red : dark, rail, hi >= 0.69 ? 0.04 : 0.012, 56)
    }
    piece(
      frame,
      surface(48, 4, (u, w) => {
        const [x, y, z] = port(u * 2 - 1, w * 0.72, sign)
        return [x - sign * 0.051, y, z]
      }),
      wood,
    )
    for (let i = -8; i <= 8; i++) {
      const k = i / 9
      tube(
        frame,
        dark,
        [
          port(k, 0.7, sign * 0.91),
          port(k, 0.39, sign * 0.94),
          port(k, 0.13, sign * 0.9),
          [0, 0.1 + rise(k) * 0.6, k * 4.2],
        ],
        0.034,
        7,
      )
    }
  }
  // The bilge is visible between planks at steep camera angles.
  piece(frame, surface(48, 1, (u, w) => port(u * 2 - 1, 0.084, 2 * w - 1)), dark)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.116,
      len = Math.pow(1 - Math.abs(x) / 0.815, 0.48) * 3.82
    const plank = box(frame, deck, x, 0.14, 0, 0.109, 0.09, len * 2)
    const { position, uv } = plank.geometry.attributes
    const colors = []
    const stain = 0.87 + 0.17 * Math.sin(i * 17)
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, 0.5 + position.getZ(j) * 0.129, 0.5 + position.getX(j) * 3 + i * 0.048)
      const value = position.getY(j) > 0 ? stain * (1 - x * x * 0.78) : 0.21
      colors.push(value, value, value)
    }
    plank.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  }
  for (const z of [-3.42, -2.32, -0.41, 1.39, 2.55, 3.35]) {
    const level = 0.59 + rise(z / 4.5) * 0.92
    const span = width(z / 4.5)
    box(frame, wood, 0, level, z, 2 * span, 0.111, 0.36)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        ball(frame, gold, s * (span - 0.13), level + 0.056, z + j * 0.112, 0.026, 0.009, 0.026, 0)
      }
      box(frame, dark, 0, level - 0.048, z + s * 0.176, 2 * span, 0.018, 0.014)
    }
    box(frame, dark, 0, 0.5 + rise(z / 4.5) * 0.92, z, 1.95 * width(z / 4.5), 0.082, 0.21)
  }
  for (let sign = -1; sign <= 1; sign += 2) {
    tube(
      frame,
      red,
      [
        [0, -0.5, sign * 4],
        [0, 0.62, sign * 4.21],
        [0, 1.86, sign * 4.49],
        [0, 2.05, sign * 4.75],
      ],
      0.092,
    )
    tube(
      frame,
      gold,
      [
        [0, 0.24, sign * 4.19],
        [0, 0.73, sign * 4.36],
        [0, 1.86, sign * 4.57],
        [0, 2.08, sign * 4.83],
      ],
      0.036,
    )
  }
  dragon(frame)
  // Steering oar, rope coils and a woven basket on deck.
  rod(frame, wood, [0.51, 1.1, 2.64], [0.8, -0.08, 4.79], 0.046)
  ball(frame, wood, 0.79, 0.14, 4.44, 0.115, 0.082, 0.65).rotation.x = 0.5
  for (let i = 0; i < 5; i++) {
    const coil = piece(
      frame,
      new T.TorusGeometry(0.22 + i * 0.009, 0.021, 5, 25),
      rope,
      -0.35,
      0.22 + i * 0.039,
      1.89,
    )
    coil.rotation.x = Math.PI / 2
  }
  rod(frame, '#d58a39', [0.35, 0.18, 1.94], [0.35, 0.53, 1.94], 0.15, 0.23, 16)
  for (let i = 0; i < 7; i++)
    piece(
      frame,
      new T.TorusGeometry(0.165 + i * 0.012, 0.012, 4, 18),
      i % 3 ? rope : dark,
      0.35,
      0.2 + i * 0.051,
      1.94,
    ).rotation.x = Math.PI / 2
  rod(frame, wood, [0, 0.15, -0.44], [0, 7.86, -0.44], 0.116, 0.062, 12)
  rod(frame, gold, [0, 7.76, -0.44], [0, 7.96, -0.44], 0.078, 0.02)
  for (const y of [1.02, 1.33, 1.82, 6.84, 7.58]) {
    rod(frame, rope, [0, y, -0.44], [0, y + 0.116, -0.44], 0.125 - y * 0.006)
  }
  const footA = v(-1.59, 2.04, 3.12),
    footB = v(0.31, 1.75, -1.1)
  const headA = v(-1.28, 4.63, 2.56),
    headB = v(0.36, 7.63, -1.1)
  for (const [a, b] of [
    [footA, footB],
    [headA, headB],
  ]) {
    rod(frame, wood, a.clone().lerp(b, -0.045).toArray(), a.clone().lerp(b, 1.048).toArray(), 0.059)
    for (let j = 0; j < 10; j++) {
      rod(
        frame,
        rope,
        a
          .clone()
          .lerp(b, j / 9 - 0.008)
          .toArray(),
        a
          .clone()
          .lerp(b, j / 9 + 0.008)
          .toArray(),
        0.068,
      )
    }
  }
  for (const s of [-1, 1]) {
    rod(frame, dark, [0, 7.54, -0.44], [s * 0.09, 1.37, -4.07], 0.017)
    rod(frame, rope, [0, 6.92, -0.44], [s * 0.97, 0.78, -1.41], 0.014)
    tube(frame, dark, [headA.toArray(), [-0.88, 2.62, 3.37], [s * 0.48, 1.09, 3.7]], 0.015)
  }
  rod(frame, rope, [0, 7.7, -0.44], footA.toArray(), 0.012)
  rod(frame, wood, [0, 1.26, 4.15], [0, 3.06, 4.32], 0.036, 0.024)
  ball(frame, gold, 0, 3.07, 4.32, 0.047, 0.064, 0.047)
  lamp(frame, 3.35, 1.28)
  lamp(frame, -3.45, 1.33)
  batch(frame)
  // Sunward glints on the rounded gunwale, carved prow and varnished spar.
  for (const material of [gold, wood, print]) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 eye = normalize(vViewPosition);
        vec3 key = directionalLights[0].direction;
        float edge = pow(1. - saturate(dot(eye,normal)), 3.);
        float grazing = smoothstep(-.28,.62,dot(normal,key));
        float backlight = smoothstep(.02,.83,-dot(eye,key));
        outgoingLight += directionalLights[0].color * edge * grazing * (.082+.33*backlight);
        #include <opaque_fragment>
      `)
    }
  }
  root.add(frame)
  const lantern = new T.PointLight('#ff8626', 1, 5)
  lantern.position.set(0.12, 1.42, 3.27)
  root.add(lantern)
  const cloth = surface(68, 58, (u, w) =>
    footA.clone().lerp(footB, u).lerp(headA.clone().lerp(headB, u), w).toArray(),
  )
  const occlusion = new T.BufferAttribute(new Float32Array(cloth.attributes.position.count * 3), 3)
  cloth.setAttribute('color', occlusion)
  piece(root, cloth, batik())
  const base = cloth.attributes.position.clone()
  const pennant = surface(24, 4, (u, w) => [-u * 0.54, 7.42 + w * 0.37 * (1 - u), u * 1.28 - 0.44])
  piece(root, pennant, red)
  const ensign = surface(24, 6, (u, w) => [-u * 0.34, 2.57 + w * 0.431, 4.33 + u * 0.83])
  piece(root, ensign, new T.MeshStandardMaterial({ map: flag(), side: T.DoubleSide }))
  let oscillation = 0, billow = 0.86,
    velocity = 0
  function animate(t: number, dt: number, wind: number, trim: number, day: number) {
    lantern.intensity = 7.65 - day * 7
    const pressure = (0.51 + trim * 0.37) * Math.min(1.27, wind + 0.37) + 0.083 * Math.sin(2.8 * t)
    velocity += (pressure - billow) * dt * 27
    velocity *= Math.exp(-dt * 4.6)
    billow += velocity * dt
    oscillation += dt * .44 * wind
    const phase = t * 2.2 + oscillation
    const p = cloth.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = cloth.attributes.uv.getX(i),
        w = cloth.attributes.uv.getY(i)
      const strain = Math.sin(w * Math.PI)
      // The two spars pin the top and foot. Pressure carries diagonal
      // wrinkles down the cloth and the unsupported leech flutters faster.
      const flutter = Math.sin(17 * w + 5 * u - phase * 1.7) * 0.074 * Math.min(wind, 1.6)
      const fold = tau * (5.2 * u + 0.58 * w + 0.24 * strain) + 0.68 * Math.sin(phase - 6 * u + 4 * w)
      const pleats = 0.054 * Math.sin(fold) + 0.016 * Math.sin(2 * fold + 0.68)
      const radial = 0.036 * Math.sin(34 * w + 10 * u - phase) * (1 - u)
      const b = strain * (billow * (0.31 + 0.79 * Math.sin(Math.PI * u)) +
        (1 - u) * flutter + pleats * (1.18 - 0.46 * strain) + radial)
      const shade = 1 - strain * (0.135 + 0.122 * Math.sin(fold) + 0.06 * Math.cos(fold * 2))
      occlusion.setXYZ(i, shade, shade, shade)
      p.setXYZ(i, base.getX(i) - b * 0.92, base.getY(i) + 0.07 * b, base.getZ(i) - b * 0.38)
    }
    p.needsUpdate = true
    occlusion.needsUpdate = true
    cloth.computeVertexNormals()
    for (const geom of [pennant, ensign]) {
      const q = geom.attributes.position
      for (let i = 0; i < q.count; i++) {
        const u = geom.attributes.uv.getX(i),
          w = geom.attributes.uv.getY(i)
        q.setX(i, -u * 0.55 + Math.sin(8 * u - t * 5 + 1.2 * w) * u * 0.15 * wind)
        q.setY(
          i,
          (geom === pennant ? 7.42 + w * 0.37 * (1 - u) : 2.57 + w * 0.431) +
            u * (Math.sin(u * 6 - t * 3) * 0.068 - 0.18 / Math.max(0.5, wind)),
        )
      }
      q.needsUpdate = true
      geom.computeVertexNormals()
    }
  }
  return { root, animate }
}
