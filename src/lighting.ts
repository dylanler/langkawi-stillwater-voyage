import * as T from 'three'

// Capture the actual sky (including its lower, sea-coloured hemisphere).
// The sun light moves continuously. Only re-convolve the diffuse and glossy
// lobes when the sky has changed enough to affect indirect lighting.
export function skyLight(renderer: T.WebGLRenderer, scene: T.Scene, dome: T.Mesh) {
  const probe = new T.Scene()
  probe.add(dome.clone())
  const pmrem = new T.PMREMGenerator(renderer)
  let previous: T.WebGLRenderTarget | undefined
  const last = new T.Vector4(Infinity, 0, 0, 0)
  scene.environmentIntensity = 0.78
  return (sun: T.Vector3, daylight: number, storm: number) => {
    if (Math.abs(last.x - sun.y) < 0.052 && Math.abs(last.w - sun.x) < 0.06 && Math.abs(last.y - daylight) < 0.13 &&
        Math.abs(last.z - storm) < 0.16) return
    last.set(sun.y, daylight, storm, sun.x)
    const env = pmrem.fromScene(probe, 0, 0.1, 1500, { size: 64 })
    scene.environment = env.texture
    previous?.dispose()
    previous = env
  }
}

// Everything, including water, sky and the small lamp sprites, stays in
// scene-linear HDR until the final fullscreen pass. The DOM sits above it.
export function film(renderer: T.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const sceneColor = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType, samples: samples?.includes(4) ? 4 : 0,
  })
  const glow = Array.from({ length: 5 }, () =>
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false }),
  )
  const vertexShader = `
    varying vec2 coord;
    void main() {
      coord = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }`
  const blur = new T.ShaderMaterial({
    vertexShader,
    uniforms: {
      source: { value: sceneColor.texture },
      texel: { value: new T.Vector2() },
      extract: { value: false },
    },
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D source;
      uniform vec2 texel;
      uniform bool extract;
      vec3 tap(vec2 uv){
        vec3 c = texture2D(source,uv).rgb;
        if(!extract) return c;
        float peak = max(max(c.r,c.g),c.b);
        return c * smoothstep(.95,2.25,peak) * min(1.,12./max(.01,peak));
      }
      void main(){
        vec2 t=texel*(extract ? .5 : 1.15);
        vec3 col=tap(coord+t)+tap(coord-t)+tap(coord+vec2(t.x,-t.y))+tap(coord+vec2(-t.x,t.y));
        gl_FragColor=vec4(col*.25,1.);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const grade = new T.ShaderMaterial({
    vertexShader,
    uniforms: {
      source: { value: sceneColor.texture },
      glow: { value: glow.map((target) => target.texture) },
    },
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D source, glow[5];
      void main(){
        vec3 c=texture2D(source,coord).rgb;
        vec3 halo=.09*texture2D(glow[0],coord).rgb + .17*texture2D(glow[1],coord).rgb
                 +.23*texture2D(glow[2],coord).rgb + .26*texture2D(glow[3],coord).rgb
                 +.25*texture2D(glow[4],coord).rgb;
        gl_FragColor=vec4(c+.24*halo,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Sub-LSB dither to keep slow sky gradients free of bands.
        gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), blur)
  quad.frustumCulled = false
  const camera = new T.OrthographicCamera()
  return {
    sceneColor,
    resize() {
      const size = renderer.getDrawingBufferSize(new T.Vector2())
      sceneColor.setSize(size.x, size.y)
      for (const target of glow) {
        size.multiplyScalar(0.5).floor().max(new T.Vector2(1, 1))
        target.setSize(size.x, size.y)
      }
    },
    finish() {
      let src = sceneColor
      quad.material = blur
      for (const target of glow) {
        blur.uniforms.source.value = src.texture
        blur.uniforms.texel.value.set(1 / src.width, 1 / src.height)
        blur.uniforms.extract.value = src === sceneColor
        renderer.setRenderTarget(target)
        renderer.render(quad, camera)
        src = target
      }
      quad.material = grade
      renderer.setRenderTarget(null)
      renderer.render(quad, camera)
    },
  }
}
