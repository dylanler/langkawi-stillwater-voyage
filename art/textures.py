"""Generate the seamless water, stone and caustic maps. Run from repository root."""
from PIL import Image
import numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter
rng = np.random.default_rng(401)
s=1024
y,x = np.mgrid[0:s,0:s].astype(float)/s
def layer(n,m=None):
    if not m: m=n
    return map_coordinates(rng.normal(size=(m,n)),[y*m,x*n],order=3,mode="grid-wrap")
def fb(n,oct,f=.6):
    return sum(layer(n*2**i)*f**i for i in range(oct))
def norm(a):
    return np.clip((a-a.mean())/a.std()*.17+.5,0,1)
def save(name,channels):
    Image.fromarray((np.clip(np.stack(channels,-1),0,1)*255).astype('uint8')).save('public/'+name+'.webp',quality=93)
a=sum(layer(6*2**i,10*2**i)*.533**i for i in range(6))
v,u=np.gradient(a)
save("swells",[norm(u),norm(v),norm(fb(9,7,.68))])
k=layer(26)+layer(57)*.21+layer(120)*.032
v,u=np.gradient(k)
light=np.histogram2d(((y+v*.105)%1).flatten(), ((x+u*.105)%1).flatten(),bins=s,range=[[0,1],[0,1]])[0]
glow=gaussian_filter(light,1.35,mode="wrap")*.32
Image.fromarray((np.clip(glow,0,1)*255).astype('uint8')).save('public/caustics.webp',quality=94)
a=layer(19,4)+.55*layer(36,12)+.63*fb(10,6,.77)+.15*layer(440)
a=norm(a)*.58+.37
save("limestone",[a,a*1.035,a*.99])
