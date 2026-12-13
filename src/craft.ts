import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const tau = Math.PI * 2
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export type XYZ = [number, number, number]
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function canvasTex(w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  fn(canvas.getContext('2d', { willReadFrequently: true })!)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
export function tile(url: string, color = false) {
  const tex = new T.TextureLoader().load('/' + url + '.webp')
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  if (color) tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function surface(n: number, m: number, point: (u: number, w: number) => XYZ) {
  const pts = [],
    uv = [],
    idx = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      pts.push(...point(i / n, j / m))
      uv.push(i / n, j / m)
      if (i < n && j < m) {
        const k = i + j * (n + 1)
        idx.push(k, k + 1, k + n + 1, k + n + 1, k + 1, k + n + 2)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

const paint = new Map<string, T.Material>()
export function color(c: string) {
  if (!paint.has(c))
    paint.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.78, side: T.DoubleSide }))
  return paint.get(c)!
}
export type Finish = string | T.Material
export function piece(g: T.Object3D, geo: T.BufferGeometry, mat: Finish, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo, typeof mat === 'string' ? color(mat) : mat)
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = true
  g.add(obj)
  return obj
}
export function box(
  g: T.Object3D,
  m: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return piece(g, new T.BoxGeometry(w, h, d), m, x, y, z)
}
export function ball(
  g: T.Object3D,
  m: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  detail = 1,
) {
  const obj = piece(g, new T.IcosahedronGeometry(1, detail), m, x, y, z)
  obj.scale.set(w, h, d)
  return obj
}
export function rod(g: T.Object3D, m: Finish, a: XYZ, b: XYZ, r: number, R = r, n = 8) {
  const A = v(...a),
    B = v(...b),
    p = A.clone().lerp(B, 0.5)
  const obj = piece(g, new T.CylinderGeometry(R, r, B.distanceTo(A), n), m, p.x, p.y, p.z)
  obj.quaternion.setFromUnitVectors(v(0, 1, 0), B.sub(A).normalize())
  return obj
}
export function tube(g: T.Object3D, m: Finish, points: XYZ[], r: number, n = 18) {
  const path = new T.CatmullRomCurve3(points.map((p) => v(...p)))
  return piece(g, new T.TubeGeometry(path, n, r, 6, false), m)
}
// Bake static details and paint into a single draw call for each type of material.
export function batch(group: T.Group, flat = false) {
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  const dyes = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: flat, roughness: 0.71 })
  group.updateMatrixWorld()
  const inv = group.matrixWorld.clone().invert()
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    let m = obj.material
    const geo: T.BufferGeometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, obj.matrixWorld))
    if (m instanceof T.MeshStandardMaterial && !m.map && !m.vertexColors && !m.metalness) {
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) m.color.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      m = dyes
    }
    if (!batches.has(m)) batches.set(m, [])
    batches.get(m)!.push(geo)
    obj.geometry.dispose()
  })
  group.clear()
  for (const [m, geos] of batches) piece(group, mergeGeometries(geos), m)
}
