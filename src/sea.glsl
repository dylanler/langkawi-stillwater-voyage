varying vec3 point, normalW;
varying vec4 proj;
uniform sampler2D swells,mirror,caustics,bed,harbor;
uniform vec3 sun,boat,haze;
uniform vec4 bounds;
uniform float time,day,dusk,wind,storm,speed;
float hash(vec2 p) {
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec3 V=cameraPosition-point;
  float dist=length(V);
  V/=dist;
  vec2 p=point.xz;
  vec2 rel=p-boat.xy;
  vec2 fwd=vec2(sin(boat.z),-cos(boat.z));
  float along=dot(rel,-fwd);
  float side=abs(dot(rel,vec2(fwd.y,-fwd.x)));
  float ao=exp(-pow(side*.53,2.)-pow(abs(along)*.211,2.));
  float local=1.-smoothstep(2.,7.,length(rel*vec2(.94,1.)));

  vec3 ripple=texture2D(swells,p*.053+vec2(.016,-.022)*time).rgb;
  vec3 ripple2=texture2D(swells,p.yx*.113+vec2(-.011,-.019)*time).rgb;
  vec3 fine=texture2D(swells,p*.236-time*.023).rgb;
  vec3 N=normalW;
  N.xz+=((ripple.rg+ripple2.gr-1.)*.16+(fine.rg-.5)*.093)*wind;
  N=normalize(N);
  vec3 R=reflect(-V,N);
  float fres=pow(1.-clamp(dot(V,N),0.,1.),4.);
  vec2 screen=proj.xy/proj.w*.5+.5;
  // Short rays terminating on the hull refract far less than the skyline.
  vec3 slope=mat3(viewMatrix)*vec3(N.x,0.,N.z);
  vec2 off=vec2(slope.x*.15,-slope.y*.21+slope.z*.46+point.y*.12)*min(1.,26./dist);
  vec2 uv=vec2(screen.x,1.-screen.y)+off*mix(1.,.093,local);
  vec3 reflection=texture2D(mirror,clamp(uv,.002,.998)).rgb;
  vec4 reef=texture2D(bed,clamp(screen-.115*off,.002,.998));
  vec2 ground=p-4.*V.xz/max(.5,V.y)+N.xz*1.82;
  float light=texture2D(caustics,ground*.10+time*.016).r;
  light*=texture2D(caustics,ground*.119-time*.012).r;
  float depth=texture2D(swells,ground*.004).b;
  vec3 shallow=mix(vec3(.001,.067,.133),vec3(.002,.37,.337),smoothstep(.02,.92,depth));
  shallow=mix(shallow,reef.rgb*vec3(.61,.76,.59)+vec3(.0,.048,.067),reef.a*.76*(1.-smoothstep(21.,50.,dist)));
  shallow*=.76+light*2.25;
  vec3 water=mix(shallow,vec3(.001,.038,.083),smoothstep(4.,42.,dist)*.92);
  water*=mix(vec3(.012,.061,.12),vec3(.84,.91,1.),day)*mix(1.,.48,storm);
  water*=1.-ao*.93;
  float facing=clamp(.029+fres*.58+local*.68*(1.-V.y),0.,.94);
  vec3 col=mix(water,reflection*vec3(.79,.82,.87),facing);
  col*=1.-ao*.37;
  float sparkle=max(0.,dot(sun,R));
  vec3 spec=mix(vec3(.58,.78,1.),mix(vec3(1.,.99,.85),vec3(1.,.49,.115),dusk),day);
  col+=spec*(pow(sparkle,845.)*2.2+pow(sparkle,165.)*.14+pow(sparkle,2550.)*6.)*(.14+.86*day)*(1.-storm*.91)*(1.-local*.85);
  float flow=ripple.b*.36+ripple2.b*.29+fine.b*.38+texture2D(swells,p*.8+time*.04).b*.23;
  float glitter=smoothstep(.72,.95,flow)*smoothstep(.12,.26,N.x+N.z)*.72;
  col+=vec3(.81,.98,1.2)*glitter*day;
  // An occlusion mask baked from the pier plan gives every post a dark foot.
  float shade=texture2D(harbor,(p+N.xz*.57-bounds.xy)/bounds.zw).a;
  col*=1.-.78*shade;

  // The bow wave hugs the keel. Behind it, two diverging Kelvin crests
  // break into advected filaments with a quieter, aerated centre.
  float trail=along+4.22;
  float thrust=min(speed*.24,1.28);
  float foam=0., bubbles=0.;
  if (trail>0. && side<9. && trail<26. && thrust>.001){
    vec2 q=vec2(side,trail-time*(.92+.29*speed));
    vec3 eddy=texture2D(swells,q*vec2(.24,.12)+.06*ripple.rg).rgb;
    float fizz=texture2D(swells,q*.83+eddy.rg*.16).b;
    float lace=texture2D(caustics,q*vec2(.31,.18)+eddy.gr*.064).r;
    float w=side-.97*(1.-pow(min(abs(along)/4.46,1.),2.27));
    float bow=exp(-abs(w+.018+(eddy.b-.5)*.37)*5.)*smoothstep(0.,.92,trail)*(1.-smoothstep(5.,8.6,trail));
    float line=side-(.18+.276*trail)+(eddy.b-.5)*.54+(fine.b-.5)*.38;
    float fade=smoothstep(.0,1.68,trail)*(1.-smoothstep(3.,22.,trail));
    float wake=(exp(-abs(line)*3.35)+.52*exp(-abs(line+.55)*2.9))*fade;
    wake+=.8*exp(-side*side*.55)*smoothstep(2.,5.,along)*(1.-smoothstep(5.,17.,along));
    foam=min((wake+bow)*thrust,1.42);
    float aeration=fizz*.49+eddy.b*.34+lace*.25+flow*.22;
    bubbles=smoothstep(.7,1.02,aeration+foam*.25)*min(1.,foam*1.95);
    vec3 froth=mix(vec3(.36,.73,.8),vec3(1.32,1.46,1.42),smoothstep(.53,1.,aeration+.17*foam+N.z));
    col+=vec3(.016,.15,.18)*foam*(.19+.81*day);
    col=mix(col,froth*mix(vec3(.028,.092,.16),vec3(1.),day),bubbles*.97);
  }
  vec2 cell=p*6.+ripple.rg;
  float spark=step(.89,hash(floor(cell)))*(1.-smoothstep(.03,.4,length(fract(cell)-.5)));
  float bio=pow(max(0.,flow-.63),2.)*1.43+spark*1.5;
  col+=vec3(.0,.49,1.85)*(.12*foam+bubbles*bubbles*.94+bio)*(1.-day)*(1.-smoothstep(15.,55.,dist));
  col=mix(col,haze,smoothstep(65.,710.,dist)*.94);
  gl_FragColor=vec4(col,1.);
}
