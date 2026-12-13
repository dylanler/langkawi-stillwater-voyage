// Offline raymarch of a tropical cloud bank. RGB stores opacity, inscattering and height.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <algorithm>
using namespace std;
float grid[128*128*128];
float clamp1(float x){return min(max(x,0.f),1.f);}
float fade(float x){return x*x*(3-2*x);}
float lerp(float a,float b,float t){return a+(b-a)*t;}
float val(int x,int y,int z){return grid[(x&127)+((y&127)<<7)+((z&127)<<14)];}
float noise(float x,float y,float z){
 int i=floor(x),j=floor(y),k=floor(z);
 float a=fade(x-i), b=fade(y-j), c=fade(z-k);
 return lerp(lerp(lerp(val(i,j,k),val(i+1,j,k),a),lerp(val(i,j+1,k),val(i+1,j+1,k),a),b),
 lerp(lerp(val(i,j,k+1),val(i+1,j,k+1),a),lerp(val(i,j+1,k+1),val(i+1,j+1,k+1),a),b),c);
}
float density(float x,float y,float z,int oct=7){
  float h=y-1;
  if(h<-.08 || h>1.63) return 0;
  x+=52;z+=41;
  float d=noise(x*.49,0,z*.49)*.88+noise(x*1.3,y*1.11,z*1.3)*.38-.11f-abs(h-.32f)*.68f-max(.15f-h,0.f)*3.f;
  if(d<-.52) return 0;
  float w=.296f;
  for(int o=0;o<oct;o++){
   d+=w*(.54f-abs(noise(x*2.7,y*3.1,z*2.7)));
   x*=2.05; y*=2.05; z*=2.05; w*=.53f;
  }
  return clamp1(d*2.2);
}
const int W=4096,H=640;
unsigned char pixels[H][W][3];
int main(){
 srand(1256);for(auto& v:grid)v=rand()*2./RAND_MAX-1.;
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 float az=(i/(float)W-.5)*M_PI*2, el=(1-j/(float)H)*.91f+.015f;
 float X=sin(az)*cos(el), Y=sin(el), Z=cos(az)*cos(el);
 float a=0,l=0,c=0;
 for(float t=.92f/Y;t<min(2.7f/Y,36.f)&&a<.997f;t+=.021f+t*.0028f){
  float x=t*X,y=t*Y,z=t*Z;
  float d=density(x,y,z);
  if(d<.002) continue;
  float s=0;
  for(float r=.044f;r<1.7f;r*=2.21f)
   s+=r*density(x+.3f*r,y+.47f*r,z+.94f*r,4);
  float b=(1-a)*(1-exp(-d*(.021+t*.0028)*13));
  l+=b*clamp1(.08f+.98f*exp(-s*5.3f-d*.46f));
  c+=b*clamp1(y-.92);a+=b;
 }
 pixels[j][i][0]=a*255;pixels[j][i][1]=l*255;pixels[j][i][2]=c*255;
 }
 FILE* f=fopen("/tmp/clouds.ppm","wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(pixels,sizeof(pixels),1,f);fclose(f);
}
