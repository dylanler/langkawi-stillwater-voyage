import * as T from 'three'
import { tile } from './craft'

// All three planes share a metre scale. Blend surface gradients, not the
// tangent normals themselves, so steep transitions have no hard UV seams.
export function limestone() {
  const stone = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  const albedo = tile('karst', true)
  const relief = tile('karst-detail')
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.rock = { value: albedo }
    shader.uniforms.detail = { value: relief }
    shader.vertexShader = 'varying vec3 worldPoint;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
      #include <project_vertex>
      vec4 p=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      worldPoint=(modelMatrix*p).xyz;`)
    shader.fragmentShader = 'varying vec3 worldPoint; uniform sampler2D rock, detail;\n' +
      shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 w=pow(abs(n),vec3(4.));
      w/=max(.001,w.x+w.y+w.z);
      vec3 p=worldPoint/10.5;
      vec3 stone=texture2D(rock,p.zy).rgb*w.x
                +texture2D(rock,p.xz).rgb*w.y
                +texture2D(rock,p.xy).rgb*w.z;
      vec3 dx=texture2D(detail,p.zy).rgb;
      vec3 dy=texture2D(detail,p.xz).rgb;
      vec3 dz=texture2D(detail,p.xy).rgb;
      vec3 grad=vec3(0.,dx.g-.5,dx.r-.5)*w.x
               +vec3(dy.r-.5,0.,dy.g-.5)*w.y
               +vec3(dz.r-.5,dz.g-.5,0.)*w.z;
      vec3 perturbed=normalize(n+1.76*(grad-n*dot(grad,n)));
      normal=mat3(viewMatrix)*perturbed;
      float dry=smoothstep(.18,1.42,worldPoint.y+stone.r*.42);
      roughnessFactor=dot(w,vec3(dx.b,dy.b,dz.b))*mix(.41,1.,dry);
      diffuseColor.rgb*=stone*mix(vec3(.27,.36,.32),vec3(1.),dry);
    `)
  }
  return stone
}

export function canopy() {
  const map = tile('canopy', true)
  const foliage = new T.MeshBasicMaterial({ map, alphaTest: 0.35, side: T.DoubleSide })
  const time = { value: 0 }, breeze = { value: 1 }
  foliage.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { time, breeze })
    shader.vertexShader = 'uniform float time, breeze;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec3 base=instanceMatrix[3].xyz;
      float seed=dot(base.xz,vec2(.137,.312));
      float species=mod(float(gl_InstanceID),8.);
      vec2 tile=vec2(mod(species,4.),floor(species*.25));
      if (fract(seed)<.5) vMapUv.x=1.-vMapUv.x;
      vMapUv=(vMapUv+tile)/vec2(4.,2.);
      vec3 lateral=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
      vec3 up=normalize(vec3(viewMatrix[0][1]*.5,1.,viewMatrix[2][1]*.5));
      float sway=(sin(seed+time*1.42)+.51*sin(time*2.27+base.z))*.014*breeze;
      float x=transformed.x+(sway+.11*sin(seed))*uv.y;
      vec3 crown=base+lateral*x*instanceMatrix[0][0]+up*transformed.y*instanceMatrix[1][1];
      vec4 mvPosition=modelViewMatrix*vec4(crown,1.);
      gl_Position=projectionMatrix*mvPosition;`,
    )
  }
  return {
    mesh: new T.InstancedMesh(new T.PlaneGeometry(1, 1), foliage, 28000),
    update(t: number, day: number, wind: number) {
      time.value = t
      breeze.value = wind
      foliage.color.set('#ffecc7').lerp(new T.Color('#396cb6'), 1 - day)
        .multiplyScalar(1.22 - Math.max(0, wind - 1) * 0.29)
    },
  }
}
