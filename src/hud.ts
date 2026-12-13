import * as T from 'three'
import {
  createElement,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  CircleHelp,
  Camera,
  Wind,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  ChevronDown,
  Map,
  Check,
  X,
  Navigation,
  Sailboat,
  CloudRain,
  Waves,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  MapPin,
  type IconNode,
} from 'lucide'
import { cameras, weather, Voyage } from './voyage'
import { sites, degrees, distance, circles } from './chart'
import { v } from './craft'
import './style.css'

const icon = (node: IconNode) => createElement(node, { 'stroke-width': 1.65 }).outerHTML
const $ = (s: string) => document.querySelector<HTMLElement>(s)!
const set = (s: string, content: string) => {
  const el = $(s)
  if (el.textContent !== content) el.textContent = content
}
const hours = (h: number) =>
  String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h * 60) % 60).padStart(2, '0')
const direction = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const phases = ['Golden Subuh', 'Tropical Noon', 'Senja', 'Starlit Night']
const phasesAt = [6.92, 12.4, 18.19, 22]
const skyIcons = [Sunrise, Sun, Sunset, Moon].map(icon)
const phase = (h: number) => (h < 5.92 || h >= 18.91 ? 3 : h < 9 ? 0 : h < 16 ? 1 : 2)
const compass = Array.from({ length: 101 }, (_, i) => {
  const deg = (i - 50) * 5
  return `<b style="left:${deg * 3.15}px" class="${deg % 45 === 0 ? 'major' : deg % 15 === 0 ? 'mid' : ''}">${deg % 45 === 0 ? '<span>' + direction[(deg / 45 + 8) % 8] + '</span>' : ''}</b>`
}).join('')
function button(id: string, name: string, symbol: IconNode) {
  return `<button class="round glass" id="${id}" title="${name}" aria-label="${name}">${icon(symbol)}</button>`
}
export function mountHud(game: Voyage, camera: T.PerspectiveCamera) {
  const hud = $('#hud')
  hud.innerHTML = `
    <div class="vignette"></div>
    <div class="brand"><img src="/mark.svg" alt=""/><div><h1>Stillwater</h1><div>Langkawi &amp; Perhentian</div></div></div>
    <div id="ribbon" aria-label="Boat heading"><div id="ticks">${compass}</div><i></i><strong></strong></div>
    <nav>${button('audio', 'Enable sound', VolumeX)}${button('full', 'Enter fullscreen', Maximize)}${button('help', 'Sailing controls', CircleHelp)}</nav>
    <div id="labels">${sites.map((s, i) => `<button class="waypoint" data-course="${i}"><span>${s.name}</span><i></i></button>`).join('')}</div>
    <button id="autopilot" class="glass" hidden>${icon(Navigation)}<span></span>${icon(X)}</button>
    <div class="telemetry">
      <div id="gauge">
        <svg viewBox="0 0 64 64" fill="none" class="dial"><circle cx="32" cy="32" r="28" stroke="white" stroke-opacity=".65" stroke-width="5" stroke-dasharray="1.2 3.20"/><circle id="arc" cx="32" cy="32" r="31" stroke="currentColor" stroke-linecap="round" stroke-width="2.2" stroke-dasharray="116 200"/></svg>
        ${icon(Sailboat)}
      </div>
      <div><div class="speed"><strong></strong> kn</div><div class="trim"></div></div>
    </div>
    <div class="toolbar glass">
      <button id="clock" aria-label="Time of day"><span class="symbol"></span><span class="timeTitle"><b></b> <em></em></span>${icon(ChevronDown)}</button>
      <button id="wind" aria-label="Weather"><span class="symbol"></span><b></b>${icon(ChevronDown)}</button>
      <button id="camera" aria-label="Camera mode">${icon(Camera)}<b></b>${icon(ChevronDown)}</button>
    </div>
    <div id="chart" class="glass"><canvas id="plot" width="420" height="420"></canvas>
      <button id="map-open" aria-label="Choose destination" title="Sailing chart"></button>
      ${sites.map((s, i) => `<button class="pin" title="Sail to ${s.name}" aria-label="Set course for ${s.name}" data-course="${i}"></button>`).join('')}
      ${button('map-icon', 'Sailing chart', Map)}
    </div>
    <div id="touch">${[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((i, j) => button('steer' + j, ['Turn left', 'Trim up', 'Trim down', 'Turn right'][j], i)).join('')}</div>
    <section class="panel glass" id="menu" hidden></section>
    <aside id="lore" aria-live="polite" class="glass" hidden></aside>
  `
  const menu = $('#menu'),
    lore = $('#lore')
  let opened = '',
    seen = -1,
    lastMode = -1,
    lastSky = -1,
    lastWeather = -1
  function close() {
    menu.hidden = true
    opened = ''
    hud.querySelectorAll('[aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'))
  }
  const shortDistance = (i: number) => Math.round(Math.max(0, distance(game.p, sites[i]) - sites[i].r)) + ' m'
  function open(id: string) {
    const again = opened === id
    close()
    if (again) return
    opened = id
    menu.hidden = false
    menu.className = 'panel glass ' + id
    $('#' + id).setAttribute('aria-expanded', 'true')
    const title = (label: string) =>
      `<header><h2>${label}</h2><button aria-label="Close" class="close">${icon(X)}</button></header>`
    let body = ''
    if (id === 'wind' || id === 'camera') {
      const isWind = id === 'wind'
      const current = isWind ? game.weather : game.cameraMode
      body =
        title(isWind ? 'Weather' : 'Camera') +
        (isWind ? weather : cameras)
          .map(
            (name, i) =>
              `<button class="option ${current === i ? 'chosen' : ''}" data-choice="${i}">${icon(isWind ? [Waves, Wind, CloudRain][i] : Camera)}${name}${current === i ? icon(Check) : ''}</button>`,
          )
          .join('')
      if (!isWind)
        body +=
          '<p>Drag to look around. Scroll to zoom. In drone mode use W A S D to fly and Q / E for height.</p>'
    } else if (id === 'clock') {
      body =
        title('Time of day') +
        `
        <div id="timeRow"><strong>${hours(game.hour)}</strong><button id="cycle"></button></div>
        <input id="hour" aria-label="Hour" type="range" min="0" max="23.99" step="0.01" value="${game.hour}">
        <div class="phases">${phases.map((ph, i) => `<button data-hour="${i}">${skyIcons[i]}${ph}</button>`).join('')}</div>`
    } else if (id === 'map-open') {
      body = title('Sailing chart') + '<p>Choose a destination to set a course.</p>'
      for (const coast of [0, 1]) {
        body += '<h3>' + ['Andaman Sea', 'South China Sea'][coast] + '</h3>'
        sites.forEach((s, i) => {
          if (s.coast === coast)
            body += `<button class="option ${i === game.destination ? 'chosen' : ''}" data-course="${i}">${icon(i === game.destination ? Navigation : MapPin)} ${s.name}<small>${shortDistance(i)}</small></button>`
        })
      }
      body += '<p class="caption">An imagined passage between two coasts</p>'
    } else {
      body =
        title('Sailing controls') +
        `
        <p>Set the sail, follow the wind, and draw close to each landmark to read its story.</p>
        <dl>
        <dt>Trim sail</dt><dd>W / S &nbsp; or &nbsp; ↑ / ↓</dd>
        <dt>Steer</dt><dd>A / D &nbsp; or &nbsp; ← / →</dd>
        <dt>Change camera</dt><dd>C</dd>
        <dt>Orbit and zoom</dt><dd>Drag • scroll</dd>
        <dt>Fly drone</dt><dd>W A S D + Q / E</dd>
        <dt>Toggle interface</dt><dd>H</dd>
        </dl>
        <p>Select a gold marker on the compass or a landmark to start autopilot. Steer or trim to take the helm again.</p>`
    }
    menu.innerHTML = body
    if (id === 'clock') {
      const input = $('#hour') as HTMLInputElement
      const cycle = $('#cycle')
      const cycleText = () =>
        (cycle.innerHTML = game.cycling ? icon(Pause) + ' Pause cycle' : icon(Play) + ' Cycle time')
      cycleText()
      cycle.onclick = () => {
        game.cycling = !game.cycling
        cycleText()
      }
      function hour(h: number) {
        game.cycling = false
        game.hour = h
        input.value = String(h)
        cycleText()
        timeUI()
      }
      input.oninput = () => hour(+input.value)
      menu
        .querySelectorAll<HTMLButtonElement>('[data-hour]')
        .forEach((b) => (b.onclick = () => hour(phasesAt[+b.dataset.hour!])))
      timeUI()
    }
    menu.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(
      (b) =>
        (b.onclick = () => {
          const val = +b.dataset.choice!
          if (id === 'camera') game.view(val)
          else game.weather = val
          close()
          updateToolbar()
        }),
    )
    $('.close').onclick = close
  }
  function timeUI() {
    if (opened !== 'clock') return
    set('#timeRow strong', hours(game.hour))
    if (game.cycling) ($('#hour') as HTMLInputElement).value = String(game.hour)
    menu
      .querySelectorAll<HTMLButtonElement>('[data-hour]')
      .forEach((b, i) => b.classList.toggle('chosen', i === phase(game.hour)))
  }
  function updateToolbar() {
    if (lastMode !== game.cameraMode) {
      set('#camera b', cameras[game.cameraMode])
      lastMode = game.cameraMode
    }
    if (lastSky !== phase(game.hour)) {
      lastSky = phase(game.hour)
      set('#clock b', phases[lastSky])
      $('#clock .symbol').innerHTML = skyIcons[lastSky]
    }
    if (lastWeather !== game.weather) {
      lastWeather = game.weather
      set('#wind b', weather[lastWeather])
      $('#wind .symbol').innerHTML = icon([Waves, Wind, CloudRain][lastWeather])
    }
    set('#clock em', hours(game.hour))
    timeUI()
  }
  for (const id of ['camera', 'wind', 'clock', 'map-open', 'help']) {
    const trigger = $('#' + id)
    trigger.setAttribute('aria-expanded', 'false')
    trigger.onclick = () => open(id)
  }
  $('#map-icon').onclick = () => open('map-open')
  const sound = $('#audio')
  sound.onclick = async () => {
    await game.audio.toggle()
    sound.innerHTML = icon(game.audio.enabled ? Volume2 : VolumeX)
    sound.title = game.audio.enabled ? 'Mute sound' : 'Enable sound'
    sound.setAttribute('aria-label', sound.title)
  }
  const full = $('#full')
  full.hidden = !document.fullscreenEnabled
  full.onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  document.addEventListener('fullscreenchange', () => {
    full.innerHTML = icon(document.fullscreenElement ? Minimize : Maximize)
    full.title = document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'
    full.setAttribute('aria-label', full.title)
  })
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      close()
      lore.hidden = true
      hud.classList.remove('off')
    }
    if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) hud.classList.toggle('off')
    if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey) sound.click()
  })
  window.addEventListener('pointerdown', (e) => {
    if (!(e.target as HTMLElement).closest('#menu,button[aria-expanded],#map-icon')) close()
  })
  hud.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-course]')
    if (target) {
      game.sailTo(+target.dataset.course!)
      close()
    }
  })
  $('#autopilot').onclick = () => game.sailTo(-1)
  ;['a', 'w', 's', 'd'].forEach((key, i) => {
    const b = $('#steer' + i)
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      game.press(key)
    }
    b.onlostpointercapture = () => game.release(key)
  })
  const labels = hud.querySelectorAll<HTMLElement>('.waypoint')
  const pins = hud.querySelectorAll<HTMLElement>('.pin')
  function updateLabels() {
    const occupied: number[] = []
    const target = game.destination
    const order = target >= 0 ? [target] : [0, 1, 5, 6, 4, 3, 2]
    labels.forEach((b) => (b.hidden = true))
    for (const i of order) {
      if (i === game.nearby) continue
      const s = sites[i],
        b = labels[i]
      const anchor = i === 1 || i === 2 || i === 4 ? s.height + .45 : s.height * .68
      const point = v(s.x, anchor, s.z).project(camera)
      const x = (point.x + 1) * innerWidth * 0.5,
        y = (1 - point.y) * innerHeight * 0.5
      const central = Math.abs(x - innerWidth * .5) < 217
      const top = central && target >= 0 ? 224 : 162
      if (point.z > 1 || point.z < 0 || x < 85 || x > innerWidth - 85 || y < top || y > innerHeight * 0.64)
        continue
      if (
        target < 0 &&
        (occupied.length > 1 ||
          Math.abs(x - innerWidth * 0.5) < innerWidth * 0.125 ||
          occupied.some((px) => Math.abs(x - px) < 199))
      )
        continue
      occupied.push(x)
      b.hidden = false
      b.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'
      b.classList.toggle('chosen', target === i)
    }
  }
  function updateLore() {
    if (seen === game.nearby) return
    seen = game.nearby
    lore.hidden = seen < 0
    if (seen < 0) return
    const s = sites[seen]
    lore.innerHTML = `<header><h3>${s.coast ? 'South China Sea' : 'Andaman Sea'}</h3><button aria-label="Close story">${icon(X)}</button></header><h2>${s.name}</h2><p lang="ms">${s.ms}</p><p>${s.en}</p>`
    lore.querySelector('button')!.onclick = () => (lore.hidden = true)
  }
  const ctx = ($('#plot') as HTMLCanvasElement).getContext('2d')!
  const drawMap = chartRenderer(ctx, pins)
  function render() {
    const d = degrees(game.heading)
    $('#ticks').style.transform = 'translateX(' + -(d > 180 ? d - 360 : d) * 3.15 + 'px)'
    set('#ribbon strong', String(d).padStart(3, '0') + '°')
    set('.speed strong', game.speed.toFixed(1))
    set('.trim', 'Sail ' + Math.round(game.trim * 100) + '%')
    $('#arc').style.strokeDasharray = game.trim * 194 + ' 200'
    $('#autopilot').hidden = game.destination < 0
    if (game.destination >= 0)
      set('#autopilot span', sites[game.destination].name + ' · ' + shortDistance(game.destination))
    updateToolbar()
    updateLabels()
    updateLore()
    drawMap(game)
  }
  return render
}
function chartRenderer(c: CanvasRenderingContext2D, pins: NodeListOf<HTMLElement>) {
  function circle(r: number, col: string, l = 1) {
    c.strokeStyle = col
    c.lineWidth = l
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  return (game: Voyage) => {
    const p = game.p
    c.resetTransform()
    c.clearRect(0, 0, 420, 420)
    c.translate(210, 210)
    c.save()
    circle(200, '#fff1c591', 2)
    circle(164, '#fff1c58c', 1.4)
    circle(89, '#fffdeb53', 1.5)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 28px DM Sans'
    for (let i = 0; i < 72; i++) {
      if (i % 18 === 0) {
        c.fillStyle = i ? '#feffef' : '#ffcf7e'
        c.save()
        c.translate(0, -183)
        c.rotate((-i * Math.PI) / 36)
        c.fillText(direction[i / 9], 0, 0)
        c.restore()
      } else if (i % 18 !== 1 && i % 18 !== 17) {
        c.fillStyle = i % 3 ? '#ffffde66' : '#fffce8ba'
        c.fillRect(-1, -193, 2, i % 3 ? 8 : 13)
      }
      c.rotate(Math.PI / 36)
    }
    c.beginPath()
    c.arc(0, 0, 163, 0, Math.PI * 2)
    c.clip()
    const scale = 0.92
    for (const s of circles) {
      c.beginPath()
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2
        const r = s.r * (1 + 0.15 * Math.sin(7 * a + s.x) + 0.11 * Math.cos(a * 11 + s.z))
        c.lineTo((s.x - p.x + Math.cos(a) * r) * scale, (s.z - p.z + Math.sin(a) * r) * scale)
      }
      c.closePath()
      c.lineWidth = 3
      c.strokeStyle = '#fff2bdad'
      c.fillStyle = '#609e83bf'
      c.fill()
      c.stroke()
    }
    if (game.route.length) {
      c.setLineDash([5, 7])
      c.lineWidth = 2.5
      c.strokeStyle = '#ffdc87'
      c.beginPath()
      c.moveTo(0, 0)
      for (const s of game.route) c.lineTo((s.x - p.x) * scale, (s.z - p.z) * scale)
      c.stroke()
    }
    c.rotate(game.heading)
    c.shadowColor = '#05202c'
    c.shadowBlur = 5
    c.fillStyle = '#fff8e2'
    c.beginPath()
    c.moveTo(0, -26)
    c.lineTo(17, 20)
    c.lineTo(0, 10)
    c.lineTo(-17, 20)
    c.fill()
    c.restore()
    pins.forEach((b, i) => {
      const s = sites[i],
        k = Math.min(142 / distance(p, s), scale)
      b.style.left = 50 + ((s.x - p.x) * k) / 4.2 + '%'
      b.style.top = 50 + ((s.z - p.z) * k) / 4.2 + '%'
      b.classList.toggle('chosen', game.destination === i)
    })
  }
}
