import * as T from 'three'
import { rng } from './craft'

// A mix of soft spume and fine ballistic droplets above the displaced crests.
// Particle seeds are fixed, so rotating the camera never re-seeds the wake.
export function makeSpray() {
  const random = rng(517)
  const seeds = new Float32Array(1500 * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = random()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const material = new T.ShaderMaterial({
    uniforms: {
      lift: { value: 0 }, time: { value: 0 }, daylight: { value: 1 }, pixels: { value: 1 },
    },
    depthWrite: false,
    transparent: true,
    vertexShader: `
      uniform float lift, time, pixels;
      varying float opacity, mist;
      void main(){
        float t=fract(position.y+time*(1.6+position.z*.7));
        float s=sign(position.x-.5);
        float k=abs(2.*position.x-1.);
        float z=-4.08+7.6*k*k+t*(.52+lift*1.14);
        float a=1.-pow(min(abs(z*.234),1.),2.27);
        float x=.12+a*.78+t*(.08+.48*position.z)*lift;
        float arc=4.*t*(1.-t);
        float y=.01+arc*lift*(.07+.39*pow(position.z,4.))*(1.-.56*k);
        vec4 mv=modelViewMatrix*vec4(x*s,y,z,1.);
        mist=step(position.z,.71);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixels*lift*mix(.031,.157,mist)*(1.4-t)/max(.5,-mv.z),1.,32.);
        opacity=arc*lift*mix(.87,.26,mist);
      }`,
    fragmentShader: `
      uniform float daylight;
      varying float opacity, mist;
      void main(){
        float d=length(gl_PointCoord-.5);
        vec3 tint=mix(vec3(.12,.68,1.4),vec3(1.55,1.64,1.49),daylight);
        gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.26*(1.-mist),.5,d)));
      }`,
  })
  const spray = new T.Points(geo, material)
  spray.frustumCulled = false
  return {
    spray,
    move(p: T.Vector3, heading: number, speed: number, time: number, day: number, height: number) {
      spray.position.copy(p)
      spray.rotation.y = -heading
      material.uniforms.daylight.value = day
      material.uniforms.lift.value = Math.min(1.4, speed * 0.204)
      material.uniforms.time.value = time
      material.uniforms.pixels.value = height
    },
  }
}
