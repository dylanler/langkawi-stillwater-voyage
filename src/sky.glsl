varying vec3 direction;
uniform float time, day, dusk, storm, dawn;
uniform vec3 sun, haze;
uniform sampler2D skyMap;

float hash(vec2 p) {
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float stars(vec2 coord,float scale){
  vec2 f=coord*scale;
  float h=hash(floor(f));
  float r=length(fract(f)-.5);
  return step(.972,h)*(1.-smoothstep(.03,.24,r))*(.7+.3*sin(time*1.7+h*10347.));
}
vec2 skyUV(vec3 d) {
  return vec2(atan(d.x,-d.z)/6.2831853+.358+time*.000085,(asin(clamp(d.y,0.,1.))-.015)/.91);
}
// Normalized angular dependence of molecular and forward aerosol scattering.
float mie(float mu,float g) {
  return (1.-g*g)/pow(max(.0001,1.+g*g-2.*g*mu),1.5);
}
void main(){
  vec3 d=normalize(direction);
  float h=max(0.,d.y);
  float mu=clamp(dot(d,sun),-1.,1.);
  float sd=length(d-sun);
  float rayleigh=.75*(1.+mu*mu);
  float path=1./sqrt(.016+h*h);
  vec3 extinction=exp(-vec3(.055,.122,.274)*path);
  vec3 sky=(1.-extinction)*rayleigh*vec3(.49,.99,1.67);
  vec3 tint=mix(vec3(1.,.91,.79),mix(vec3(1.,.32,.055),vec3(1.,.6,.3),dawn),dusk);
  vec3 afterglow=mix(vec3(.021,.084,.263),vec3(1.23,.165,.071),exp(-h*4.1));
  afterglow+=vec3(.41,.031,.047)*exp(-pow(abs(h-.11)*8.,2.));
  vec3 air=mix(sky,afterglow,dusk);
  air+=tint*(.024*mie(mu,.69)+.0041*mie(mu,.92))*(1.-storm);
  vec3 night=mix(vec3(.026,.062,.15),vec3(.002,.005,.027),1.-exp(-h*6.));
  night+=vec3(.025,.081,.14)*exp(-sd*5.);
  vec2 starUV=vec2(atan(d.x,-d.z),asin(clamp(h,0.,1.)));
  night+=vec3(.72,.9,1.)*(stars(starUV,101.)+stars(starUV,191.)*.62)*smoothstep(.028,.131,h);
  air=mix(night,air,day);
  air=mix(air,mix(vec3(.54,.62,.64),vec3(.05,.11,.21),min(1.,h*3.))*(.14+.86*day),storm*.94);

  vec2 uv=skyUV(d);
  vec3 cloud=texture2D(skyMap,uv).rgb;
  float bank=smoothstep(.0,.055,h)*(1.-smoothstep(.68,.79,h));
  float cover=cloud.r*bank*(1.-.5*exp(-sd*4.));
  float scatter=clamp((cloud.g*.85+cloud.b*.72)/(cloud.r+.016),0.,1.);
  float rim=exp(-sd*3.6);
  vec3 lit=mix(vec3(1.45,1.51,1.61),vec3(1.81,.59,.125),dusk);
  vec3 base=mix(vec3(.19,.36,.56),vec3(.17,.051,.129)+rim*vec3(.53,.04,.007),dusk);
  vec3 cc=mix(base,lit,scatter*scatter*scatter)+tint*rim*(.09+.64*scatter);
  cc=mix(vec3(.009,.018,.054)+vec3(.043,.067,.12)*scatter,cc,day);
  cc=mix(cc,(vec3(.031,.052,.089)+.34*scatter)*(.16+.84*day),storm*.94);
  vec3 col=mix(air,cc,cover*mix(.6,1.,day));

  // Sample cloud optical depth along the arc to the sun. The shafts are
  // sky radiance so that hills naturally occlude them in both views.
  if(sd<.78 && day>0. && storm<1.) {
    vec2 delta=skyUV(sun)-uv;
    delta.x-=floor(delta.x+.5);
    float light=0.;
    for(int i=1;i<=8;i++){
      float opacity=texture2D(skyMap,uv+delta*(float(i)*.109)).r;
      light+=1.-smoothstep(.07,.93,opacity);
    }
    vec2 radial=delta*vec2(6.28,.91);
    radial/=max(.0001,length(radial));
    float shafts=texture2D(skyMap,radial*.138+vec2(.72+time*.00019,.43)).g;
    float beams=light*.021+.46*shafts*smoothstep(.024,.1,sd);
    col+=tint*beams*(1.-smoothstep(.05,.78,sd))*day*(1.-storm)*(1.-cover*.74);
  }
  col=mix(haze,col,smoothstep(-.018,.062,d.y));
  vec3 shine=mix(vec3(.46,.73,1.),mix(vec3(1.,.87,.64),vec3(1.,.52,.115),dusk),day);
  float radius=mix(.017,.021,day);
  float core=1.-smoothstep(.8*radius,1.12*radius,sd);
  float corona=exp(-sd*37.)*3.6+exp(-sd*11.)*.38;
  col+=shine*(core*(3.+day*13.)+corona*(.32+.68*day))*(1.-storm*.997)*exp(-1.11*cover);
  vec3 seaBounce=vec3(.014,.149,.194)*(.08+.92*day)*(1.-.62*storm);
  col=mix(seaBounce,col,smoothstep(-.32,-.01,d.y));
  gl_FragColor=vec4(col,1.);
}
