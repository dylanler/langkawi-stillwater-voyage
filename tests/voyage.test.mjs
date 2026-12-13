import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())
const { Voyage } = await server.ssrLoadModule('/src/voyage.ts')
const { sites, distance, circles } = await server.ssrLoadModule('/src/chart.ts')

function createTrip() {
  globalThis.window = new EventTarget()
  return new Voyage(new PerspectiveCamera(), new EventTarget())
}
function travel(index, start, weather = 1) {
  const trip = createTrip()
  if (start) trip.p.copy(start)
  trip.weather = weather
  trip.sailTo(index)
  assert.equal(trip.destination, index)
  for (let i = 0; i < 1200 && trip.destination >= 0; i++) {
    trip.update(0.1)
    for (const island of circles) assert.ok(distance(trip.p, island) > island.r + 3)
  }
  assert.equal(trip.destination, -1, sites[index].name + ' timed out')
  for (let i = 0; i < 30; i++) trip.update(0.1)
  assert.equal(trip.nearby, index)
  assert.ok(trip.speed < 0.1)
  return trip.p
}
test('Seven arrivals from launch and all 42 crossings between sites', () => {
  const ports = sites.map((_, index) => travel(index))
  for (const [from, start] of ports.entries()) {
    for (const to of sites.keys()) if (from !== to) travel(to, start)
  }
})
test('Autopilot also reaches every port in calm and squally weather', () => {
  for (const weather of [0, 2]) for (const to of sites.keys()) travel(to, undefined, weather)
})
test('A short key tap takes the helm and steers even between frames', () => {
  const trip = createTrip()
  trip.sailTo(2)
  const before = trip.heading
  trip.press('d')
  trip.release('d')
  trip.update(0.16)
  assert.ok(trip.heading > before)
  assert.equal(trip.destination, -1)
  trip.press('s')
  for (let i = 0; i < 3; i++) trip.update(0.1)
  assert.ok(trip.trim < 0.6)
})
test('Drone controls move the camera independently of the helm', () => {
  const trip = createTrip()
  trip.update(0.016)
  trip.view(2)
  trip.press('e')
  trip.press('d')
  const before = trip.heading
  const height = trip.camera.position.y
  for (let i = 0; i < 10; i++) trip.update(0.1)
  assert.ok(trip.camera.position.y > height + 6)
  assert.equal(trip.heading, before)
})
