uniform float time,wind,speed,hullLevel;
uniform vec3 boat;
varying vec3 point, normalW;
varying vec4 proj;
void gerstner(vec2 dir,float waveLength,float height,inout vec3 p,inout vec3 n){
  float k=6.2831853/waveLength;
  float phase=k*(dot(dir,position.xz+modelMatrix[3].xz)-sqrt(9.81/k)*time);
  float a=height*wind;
  p+=vec3(.58*dir.x*cos(phase),sin(phase),.58*dir.y*cos(phase))*a;
  n.xz-=k*a*dir*cos(phase);
  n.y-=.58*k*a*sin(phase);
}
void main(){
  vec3 p=position+modelMatrix[3].xyz;
  vec3 n=vec3(0.,1.,0.);
  gerstner(vec2(.80,.60),11.8,.088,p,n);
  gerstner(vec2(-.28,.96),6.1,.047,p,n);
  gerstner(vec2(.96,-.28),3.8,.028,p,n);
  gerstner(vec2(.6,.8),1.65,.014,p,n);
  vec2 fwd=vec2(sin(boat.z),-cos(boat.z));
  vec2 right=vec2(-fwd.y,fwd.x);
  vec2 rel=p.xz-boat.xy;
  float side=dot(rel,right);
  float trail=4.22-dot(rel,fwd);
  float x=abs(side)-(.18+.276*trail);
  float crest=exp(-x*x*4.1)*smoothstep(.0,1.68,trail)*(1.-smoothstep(3.,22.,trail));
  float rise=crest*min(.17,.027*speed);
  float hull=abs(side)-.8*(1.-pow(min(abs(trail-4.22)/4.32,1.),2.27));
  float openSea=smoothstep(-.07,.36,hull+max(0.,abs(trail-4.22)-4.2));
  p.y=mix(hullLevel-.09,p.y+rise,openSea);
  n.xz+=rise*8.2*x*(sign(side)*right+.276*fwd);
  normalW=n;
  point=p;
  proj=projectionMatrix*viewMatrix*vec4(p.x,0.,p.z,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
