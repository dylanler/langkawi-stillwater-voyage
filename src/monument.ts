import * as T from 'three'
import { sites } from './chart'
import { ball, batch, canvasTex, piece, rod, rng, surface, tau, tube, v, type XYZ } from './craft'

function plinth(scene: T.Scene) {
  const base = new T.Group()
  const random = rng(9324)
  const steps = ['#8a6250', '#e2bf9c', '#98513a', '#f8dfb4']
  for (let i = 0; i < 4; i++) {
    rod(base, steps[i], [0, i === 0 ? -1 : .7 + i*.34, 0], [0, 1.04 + i*.34, 0],
      15.72 - i*.47, 15.48 - i*.47, 48)
  }
  // Concentric paving inlays, low stone bollards and bronze links.
  for (const radius of [6.9, 7.2, 11.3, 12.8]) {
    piece(base, new T.RingGeometry(radius, radius+.16, 72), '#975034', 0, 2.067, 0).rotation.x = -Math.PI/2
  }
  const at = (a: number, y: number): XYZ => [13.35 * Math.sin(a), y, 13.35 * Math.cos(a)]
  for (let i=0; i<36; i++) {
    const a = i*tau/36
    rod(base, '#ab764e', at(a,2.03), at(a,2.72), .122, .089)
    ball(base, '#e8b257', ...at(a,2.76), .14,.14,.14)
    tube(base, '#67463a', [at(a,2.64), at(a+tau/72,2.38), at(a+tau/36,2.64)], .024, 6)
  }
  // Rock cairn and curved name plaque.
  rod(base, '#5d4135', [0,2,0], [0,4.24,0], 6.03, 4.39, 32)
  for (let i=0; i<44; i++) {
    const a = 2.4*i
    const r = 4.42*random()
    const rock = ball(base, ['#936b4e','#805541','#b8865b','#745143'][i%4],
      Math.cos(a)*r, 4.14-r*.24, Math.sin(a)*r, 1.06+random(), .84+random(), 1.42, 0)
    rock.rotation.set(random()*.73, a, random()*.53)
  }
  const label = canvasTex(1024, 192, c => {
    c.fillStyle = '#5e2d23'
    c.fillRect(0,0,1024,192)
    c.strokeStyle = '#ebbc74'
    c.lineWidth = 7
    c.strokeRect(9,9,1006,174)
    c.fillStyle = '#ffe7ac'
    c.textAlign = 'center'
    c.font = 'bold 120px Georgia, serif'
    c.fillText('L A N G K A W I',512,137,941)
  })
  const plaque = new T.MeshStandardMaterial({ map: label, roughness: .65 })
  piece(base,surface(32,1,(u,t)=>{
    const a=(u-.5)*1.81
    return [6.12*Math.sin(a),2.25+1.69*t,6.12*Math.cos(a)]
  }),plaque)
  batch(base)
  scene.add(base)
  return base
}

// Closed, tapered vanes, curved along their length and cambered in section.
function feather(g: T.Group, color: string, start: XYZ, end: XYZ, width: number, arch: number) {
  const axis = v(...end).sub(v(...start)).normalize()
  const side = v(-axis.y, axis.x, 0).normalize()
  const depth = v().crossVectors(axis, side)
  const geo = surface(8, 9, (u,t) => {
    const p = v(...start).lerp(v(...end), t)
    const taper = width * Math.sin(Math.PI*t)**.66 * (1.26-.63*t)
    p.addScaledVector(side,taper*Math.cos(tau*u))
    p.addScaledVector(depth,taper*.36*Math.sin(tau*u))
    p.y += arch*Math.sin(Math.PI*t)
    return p.toArray()
  })
  piece(g, geo, color)
}

function eagle() {
  const g = new T.Group()
  const rust = '#9d4221', chestnut = '#772b1b', ivory = '#fff0d0'
  const feathers = ['#461e19','#57221b','#612718','#79311c']
  ball(g, chestnut, 0,-.017,-.06,.336,.38,.636,3).rotation.x=-.42
  ball(g, ivory, 0,.156,.312,.282,.323,.367,3).rotation.x=-.42
  for (const s of [-1,1]) {
    // Leading shoulder, elbow and wrist. The primaries rise above the wrist.
    const wing = surface(28, 16, (t,u) => {
      const span = .13+1.69*t
      const fullness = .091+.166*Math.sin(Math.PI*t)
      const lift = .025+.62*t+.094*Math.sin(5.6*t)
      const breadth = .23+.28*Math.sin(t*Math.PI)
      return [s*span,lift+Math.cos(u*tau)*fullness,Math.sin(u*tau)*breadth-.17*t]
    })
    piece(g, wing, rust)
    for (let i=0; i<8; i++) {
      const f=i/7
      feather(g,feathers[Math.floor(f*3)],
        [s*(1.21-.21*f), .51-.23*f, .014-.39*f],
        [s*(2.28+.34*Math.sin(f*3.52)),1.12-.97*f,-.09-.76*f],
        .119+.032*f, -.16+.19*f)
    }
    // A second, shorter row crosses the primary roots. Overlap the shoulder
    // feathers in shallow arcs so the lower edge reads as a scalloped fan.
    for (let i=0; i<15; i++) {
      const f=i/14
      const x=.22+1.12*f, y=.077+.46*f+.14*Math.sin(f*3.51)
      feather(g, i%2 ? '#ab4c24' : '#90371e', [s*x, y, .19],
        [s*(x+.38+.45*f), y-.36+.43*f, .091], .118, -.04)
      feather(g, i%2 ? '#ba592c' : '#a74521', [s*x, y+.083, .29],
        [s*(x+.19+.33*f), y-.203+.23*f, .28], .089, -.062)
    }
    for (let i=0; i<5; i++) {
      const f=(i+.5)/5
      feather(g,feathers[i%4],[0,-.16,-.3],[s*.49*f,-.69+.16*f,-1.17+.32*f],.122,-.02)
    }
    ball(g,rust,s*.166,-.235,.12,.126,.22,.156,2)
    tube(g,'#d48a32',[[s*.17,-.28,.149],[s*.205,-.44,.065],[s*.237,-.588,.25]],.054,9)
    for(let j=-1;j<=1;j++) {
      const x=s*.237+j*.068
      tube(g,'#e7a446',[[s*.237,-.554,.174],[x,-.568,.307],[x,-.622,.38]],.035,8)
      rod(g,'#352420',[x,-.619,.373],[x,-.68,.38],.028,.002)
    }
  }
  const head = new T.Group()
  ball(head,ivory,0,.045,.02,.228,.209,.249,4)
  for (const s of [-1,1]) {
    // Eye sockets, pupils and overhanging brow.
    ball(head,'#652f1b',s*.131,.058,.209,.068,.047,.046,2)
    ball(head,'#f49a28',s*.132,.053,.233,.044,.039,.031,2)
    ball(head,'#171915',s*.132,.055,.253,.027,.031,.017,2)
    ball(head,'#fcf0c3',s*.123,.065,.268,.009,.009,.008)
    ball(head,ivory,s*.126,.105,.201,.104,.04,.055,2).rotation.z=s*.29
    for(let i=0;i<6;i++) {
      const f=i/6
      feather(head, i%2 ? '#f4d6a4' : ivory, [s*.155,.036,.1-f*.22],
        [s*(.147+.134*f),-.23-f*.17,.013-.26*f],.064, .024)
    }
  }
  // Curved hooked beak, with a distinct lower mandible.
  piece(head,surface(12,16,(u,t)=>{
    const radius=.103*(1-t**1.83)
    return [Math.sin(tau*u)*radius, .048-t*t*.19+Math.cos(tau*u)*radius*.88, .189+.25*Math.sin(t*1.84)]
  }),'#ee952a')
  ball(head,'#ac5718',0,-.054,.282,.084,.041,.106,2)
  head.position.set(.008,.331,.574)
  head.rotation.y=.37
  g.add(head)
  batch(g)
  return g
}

export function dataranLang(scene: T.Scene) {
  const { x, z } = sites[2]
  const plaza = plinth(scene)
  plaza.position.set(x,0,z)
  plaza.rotation.y=-.48
  const statue=eagle()
  statue.position.set(x,8.24,z)
  statue.rotation.y=plaza.rotation.y
  statue.scale.setScalar(5.08)
  scene.add(statue)
}
