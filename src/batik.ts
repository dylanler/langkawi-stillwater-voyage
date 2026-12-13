import { canvasTex, rng, tau } from './craft'

const wax = '#ffe2a0',
  dye = '#b32920',
  dark = '#762023',
  jade = '#075456'
type C = CanvasRenderingContext2D
function dot(c: C, x: number, y: number, r: number, paint: string) {
  c.fillStyle = paint
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function leaf(c: C, x: number, y: number, a: number, s: number, paint: string) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(30, -64, 82, -12, 117, -22)
  c.bezierCurveTo(74, -11, 53, 43, 0, 0)
  c.fillStyle = paint
  c.fill()
  c.strokeStyle = wax
  c.lineWidth = 3
  c.stroke()
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(48, -12, 88, -13)
  c.stroke()
  for (let i = 0; i < 5; i++) dot(c, 15 + i * 11, -11 - i * 2, 2.8, wax)
  c.restore()
}
// Five hand-drawn petals and a curved stamen for the bunga raya.
function bloom(c: C, x: number, y: number, r: number, turn: number, paint: string, ink = wax) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.scale(r / 100, r / 100)
  for (let i = 0; i < 5; i++) {
    c.rotate(tau / 5)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-30, -18, -65, -62, -46, -75)
    c.bezierCurveTo(-44, -94, -28, -86, -22, -95)
    c.bezierCurveTo(-9, -112, 0, -93, 17, -97)
    c.bezierCurveTo(40, -103, 35, -84, 46, -80)
    c.bezierCurveTo(70, -53, 28, -17, 0, 0)
    c.fillStyle = paint
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = 3.1
    c.stroke()
    for (let j = -3; j <= 3; j++) {
      c.beginPath()
      c.moveTo(1, -13)
      c.quadraticCurveTo(j * 3, -34, j * 11, -67 + Math.abs(j) * 4)
      c.lineWidth = 1.9
      c.stroke()
      dot(c, j * 11, -75 + Math.abs(j) * 4, 2.25, ink)
    }
  }
  dot(c, 0, 0, 17, dark)
  dot(c, 0, 0, 9, '#ffb529')
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(45, -10, 72, -71)
  c.lineWidth = 4
  c.stroke()
  for (let j = 0; j < 7; j++) dot(c, 71 + 11 * Math.cos(j * 0.9), -69 + 12 * Math.sin(j * 0.9), 4, '#ffbd31')
  c.restore()
}
function vine(c: C, x: number, y: number, a: number, s: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(s, s)
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(175, -199, 380, -100, 317, 23)
  c.bezierCurveTo(289, 81, 201, 31, 257, -3)
  c.strokeStyle = jade
  c.lineWidth = 9
  c.stroke()
  leaf(c, 69, -64, -1.02, 1.27, jade)
  leaf(c, 102, -79, 0.44, 0.9, '#179695')
  leaf(c, 131, -89, -0.74, 1.38, jade)
  leaf(c, 156, -97, -0.28, 0.93, '#de691d')
  leaf(c, 265, -85, -0.75, 0.94, '#188683')
  leaf(c, 318, -42, -0.33, 0.92, jade)
  for (let j = 0; j < 10; j++) dot(c, 79 + 13 * j, -95 - j * 10, 5 - j * 0.32, dye)
  bloom(c, 224, -87, 47, 0.5, '#e36818')
  c.restore()
}
function border(c: C, x: number, y: number, a: number, w: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(1, w)
  c.fillStyle = dark
  c.fillRect(0, 0, 1550, 108)
  c.fillStyle = '#cc3620'
  c.fillRect(0, 12, 1540, 80)
  c.fillStyle = wax
  c.fillRect(0, 13, 1540, 4)
  c.fillRect(0, 89, 1540, 3)
  for (let i = 0; i < 1590; i += 84) {
    c.strokeStyle = '#ffb44d'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(i, 54)
    c.lineTo(i + 42, 20)
    c.lineTo(i + 84, 54)
    c.lineTo(i + 42, 87)
    c.closePath()
    c.stroke()
    bloom(c, i + 42, 53, 24, i * 0.4, wax, dye)
    dot(c, i, 54, 6, wax)
    c.fillStyle = jade
    c.beginPath()
    c.moveTo(i + 1, 110)
    c.lineTo(i + 42, 168)
    c.lineTo(i + 83, 110)
    c.fill()
    c.fillStyle = '#e38128'
    c.beginPath()
    c.moveTo(i + 15, 110)
    c.lineTo(i + 42, 148)
    c.lineTo(i + 69, 110)
    c.fill()
    dot(c, i + 42, 123, 6, wax)
  }
  c.restore()
}
function fiber(c: C, w: number, h: number) {
  const rnd = rng(91)
  for (let i = 0; i < h; i++) {
    c.fillStyle = 'rgba(115,49,8,' + rnd() * 0.075 + ')'
    c.fillRect(0, i, w, 1)
  }
  for (let i = 0; i < w; i++) {
    c.fillStyle = 'rgba(255,236,160,' + rnd() * 0.1 + ')'
    c.fillRect(i, 0, 1, h)
  }
  for (let i = 0; i < 25000; i++) dot(c, rnd() * w, rnd() * h, rnd() * 1.35, '#ffc87877')
}
export function sailCloth() {
  return canvasTex(1344, 1512, (c) => {
    c.fillStyle = '#fff1c6'
    c.fillRect(0, 0, 1344, 1512)
    c.save()
    c.globalAlpha = 0.19
    for (let j = 0; j < 15; j++)
      for (let i = 0; i < 14; i++) bloom(c, i * 109 + (j % 2) * 55, j * 111, 39, j + i, '#e8a242')
    c.restore()
    border(c, 0, 0, 0, 1)
    border(c, 1344, 1512, Math.PI, 1.24)
    border(c, 1344, 0, Math.PI / 2, 0.86)
    border(c, 0, 1512, -Math.PI / 2, 0.94)
    c.save()
    c.translate(686, 762)
    c.scale(1, 1.18)
    vine(c, -30, -90, -1.28, 1.05)
    vine(c, 55, -41, -0.23, 1.16)
    vine(c, -62, 0, 2.91, 1.13)
    vine(c, 0, 92, 1.85, 1.1)
    vine(c, -265, 205, 3.74, 0.72)
    vine(c, 278, -211, 0.76, 0.61)
    leaf(c, -192, 69, 2.3, 1.15, '#da750e')
    leaf(c, 145, 138, 1.07, 1.42, jade)
    leaf(c, 79, 136, 1.37, 1.62, '#19888b')
    leaf(c, -130, -185, -2.4, 1.4, jade)
    bloom(c, 230, 170, 118, 0.5, '#e35619')
    bloom(c, -222, -217, 112, 0.1, '#d24313')
    bloom(c, 0, 0, 245, -0.09, '#c82619')
    c.restore()
    for (let j = 1; j < 7; j++) {
      c.fillStyle = '#7c451135'
      c.fillRect(192 * j, 0, 3, 1512)
      c.fillStyle = '#fff8da70'
      c.fillRect(192 * j + 3, 0, 2, 1512)
    }
    fiber(c, 1344, 1512)
  })
}
export function hullPaint() {
  return canvasTex(2048, 192, (c) => {
    c.fillStyle = jade
    c.fillRect(0, 0, 2048, 192)
    for (let i = 0; i < 2048; i += 256) {
      leaf(c, i + 99, 93, -0.37, 1.35, '#f7ab27')
      leaf(c, i + 106, 100, 0.5, 1.1, '#0897a1')
      bloom(c, i + 56, 96, 70, i, dye)
      dot(c, i + 213, 104, 11, wax)
    }
    for (const y of [0, 170]) {
      c.fillStyle = '#e76f16'
      c.fillRect(0, y, 2048, 21)
      c.fillStyle = wax
      c.fillRect(0, y + 4, 2048, 5)
    }
    fiber(c, 2048, 192)
  })
}
export function timber() {
  return canvasTex(1024, 128, (c) => {
    const rnd = rng(133)
    c.fillStyle = '#a84a1b'
    c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 450; i++) {
      c.strokeStyle = rnd() > 0.53 ? '#63220044' : '#f6a55348'
      c.lineWidth = rnd() * 2
      c.beginPath()
      const x = rnd() * 1550 - 500,
        y = rnd() * 128
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 230, y + rnd() * 14 - 7, x + 410, y)
      c.stroke()
    }
  })
}
export function flag() {
  return canvasTex(420, 210, (c) => {
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 ? 'white' : '#e61b26'
      c.fillRect(0, i * 15, 420, 15)
    }
    c.fillStyle = '#071962'
    c.fillRect(0, 0, 210, 120)
    dot(c, 89, 60, 48, '#ffc31c')
    dot(c, 101, 60, 43, '#071962')
    c.beginPath()
    for (let i = 0; i < 28; i++) {
      const a = (tau * i) / 28,
        r = i % 2 ? 15 : 37
      c.lineTo(140 + Math.sin(a) * r, 60 + Math.cos(a) * r)
    }
    c.fillStyle = '#ffcb21'
    c.fill()
  })
}
