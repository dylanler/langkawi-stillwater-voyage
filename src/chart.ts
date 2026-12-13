export const sites = [
  {
    name: 'Pulau Dayang Bunting',
    x: -53,
    z: -240,
    height: 34,
    r: 52,
    coast: 0,
    ms: 'Di garis langit, seorang dayang berbaring. Di sebalik bukit batu kapur, tasik air tawar menyimpan rahsianya.',
    en: 'A maiden rests along the skyline. Behind the limestone hills, a freshwater lake keeps its secrets.',
  },
  {
    name: 'Kampung Air',
    x: 43,
    z: -58,
    height: 7,
    r: 16,
    coast: 0,
    ms: 'Senja singgah di tangga kayu. Satu demi satu, pelita di serambi menyala.',
    en: 'Dusk settles on the wooden steps. One by one, the verandas glow over the tide.',
  },
  {
    name: 'Dataran Lang',
    x: 54,
    z: -184,
    height: 14,
    r: 16,
    coast: 0,
    ms: 'Di Kuah, sang helang mengembangkan sayap, menyambut mereka yang pulang dari laut.',
    en: 'At Kuah, an eagle stretches its wings to greet those returning from sea.',
  },
  {
    name: 'Tanjung Rhu',
    x: -82,
    z: -107,
    height: 34,
    r: 45,
    coast: 0,
    ms: 'Angin menyisir pantai. Di celah batu kapur, bunyi ombak menjadi bisikan.',
    en: 'The wind combs the shore. Between limestone towers, the surf falls to a whisper.',
  },
  {
    name: 'Kelong Senja',
    x: -96,
    z: 60,
    height: 7,
    r: 15,
    coast: 0,
    ms: 'Di bawah titi, ikan berenang dalam petak jaring. Di atas, air kopi masih panas.',
    en: 'Below the planks, fish turn in their net pens. Above them, the coffee is still hot.',
  },
  {
    name: 'Perhentian Kecil',
    x: 155,
    z: 46,
    height: 21,
    r: 43,
    coast: 1,
    ms: 'Di sini pedagang pernah berhenti. Di teluk ini, biarlah angin juga berehat.',
    en: 'Traders once paused here on their voyages. In this bay, let the wind rest too.',
  },
  {
    name: 'Perhentian Besar',
    x: 51,
    z: 173,
    height: 27,
    r: 58,
    coast: 1,
    ms: 'Dari pantai putih ke laut biru, taman karang terbentang di bawah lunas perahu.',
    en: 'From white sand to deep blue, a coral garden unfolds beneath the keel.',
  },
]
export const circles = sites.map(({ x, z, r }) => ({ x, z, r }))
circles.push(
  { x: -122, z: -242, r: 39 },
  { x: 10, z: -241, r: 29 },
  { x: 139, z: -158, r: 63 },
  { x: -183, z: 15, r: 35 },
  { x: -141, z: 154, r: 41 },
)
export type Position = { x: number; z: number }
export function distance(a: Position, b: Position) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const bearing = (a: Position, b: Position) => Math.atan2(b.x - a.x, a.z - b.z)
export const degrees = (a: number) => ((Math.round((a * 180) / Math.PI) % 360) + 360) % 360

// Visibility graph around expanded island outlines, including overlapping outcrops.
function safe(a: Position, b: Position) {
  const x = b.x - a.x,
    z = b.z - a.z
  return circles.every((o) => {
    const t = Math.max(0, Math.min(1, ((o.x - a.x) * x + (o.z - a.z) * z) / (x * x + z * z || 1)))
    return Math.hypot(a.x + x * t - o.x, a.z + z * t - o.z) >= o.r + 2.85
  })
}
const rim = (o: (typeof circles)[number], extra: number) =>
  Array.from({ length: 20 }, (_, i) => ({
    x: o.x + (o.r + extra) * Math.cos((i * Math.PI) / 10),
    z: o.z + (o.r + extra) * Math.sin((i * Math.PI) / 10),
  })).filter((p) => safe(p, p))
const nodes = circles.flatMap((o) => rim(o, 7))
export function course(start: Position, index: number) {
  const goals = rim(sites[index], 12)
  const pts = [start, ...nodes, ...goals],
    length = pts.length
  const costs = pts.map(() => Infinity),
    prev = pts.map(() => -1),
    open = new Set(pts.keys())
  costs[0] = 0
  while (open.size) {
    let next = -1,
      cost = Infinity
    for (const i of open)
      if (costs[i] < cost) {
        cost = costs[i]
        next = i
      }
    if (next < 0) break
    if (next >= length - goals.length) {
      const path: Position[] = []
      while (next > 0) {
        path.unshift(pts[next])
        next = prev[next]
      }
      return path
    }
    open.delete(next)
    for (const i of open) {
      const d = cost + distance(pts[next], pts[i])
      if (d < costs[i] && safe(pts[next], pts[i])) {
        costs[i] = d
        prev[i] = next
      }
    }
  }
  return []
}
