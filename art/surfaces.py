"""Original seamless limestone and timber PBR maps and a tropical canopy atlas."""
from math import sin, cos, pi, sqrt
from random import Random
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter

size = 1024
y, x = np.mgrid[0:size, 0:size] / size
rng = np.random.default_rng(727)


def noise(n, m=None, u=x, v=y):
    m = m or n
    return map_coordinates(rng.normal(size=(m, n)), [v*m, u*n], order=3, mode="grid-wrap")


def fbm(n, count):
    return sum(noise(n * 2**i) * .61**i for i in range(count))


def save(name, r, g, b):
    pixels = np.clip(np.stack((r, g, b), -1) * 255, 0, 255)
    Image.fromarray(pixels.astype('uint8')).save(f'public/{name}.webp', quality=94)


def relief(name, height, roughness):
    gy, gx = np.gradient(gaussian_filter(height, 1, mode="wrap"))
    norm = np.sqrt(1 + gx*gx + gy*gy)
    # RG stores the surface gradient as a tangent normal. B stores roughness.
    save(name, .5 - .5*gx/norm, .5 + .5*gy/norm, roughness)


def limestone():
    u = x + .013*fbm(7, 6)
    v = y + .01*fbm(6, 6)
    ridges = noise(7, 8, u, v)
    faults = abs(noise(4, 5, u, v)) + abs(noise(13, 6, u, v)) * .034
    fracture = np.exp(-faults*16) + .48*np.exp(-abs(ridges)*19)
    pads = np.floor(v*11)/11
    beds = noise(5, 11, u, pads)
    grit = fbm(25, 5)
    crags = fbm(11, 5) - abs(ridges)*.52 + beds*.56 - 2.6*fracture
    stain = np.clip(fbm(5, 4)*.4+.28, 0, 1)
    value = .69 + .073*crags + .046*grit - .18*fracture
    save('karst', value+.078*stain, value+.018*stain, value-.06*stain+.027)
    relief('karst-detail', 2.3*crags+grit*.96, .76+.065*grit+.14*fracture)


def timber():
    v = y + .003*noise(5, 9) + .002*noise(9, 21)
    grain = noise(6, 143, x, v)+.7*noise(8, 425, x, v)
    seam = (v*12) % 1
    salt = fbm(7, 6)
    gaps = np.clip(np.minimum(seam, 1-seam)*22, 0, 1)
    board = noise(3, 12, x, np.floor(v*12)/12)
    a = (.8+.058*board+.059*grain+.043*salt)*(.46+.54*gaps)
    save('driftwood', a+.054, a+.02, a-.035)
    relief('driftwood-detail', gaps*2.6+.29*grain, .69+.08*grain+.07*salt)


def canopy():
    rand = Random(972)
    r = rand.uniform
    # Each tile has a different branching habit. Foliage sprays overlap in
    # layers from the shaded interior toward the sunlit outer shoots.
    atlas = Image.new("RGBA", (2048, 1024))
    for index in range(8):
        tile = Image.new("RGBA", (512, 512))
        draw = ImageDraw.Draw(tile)
        groups = []
        lean = r(-56, 56)
        for j in range(14):
            x0 = (j/13-.5)*362
            yy = [132, 187, 123, 124][index % 4]
            yy += [abs(x0)*.48, abs(x0)*.05, abs(x0)*1.13, 68*sin(x0/50)][index % 4]
            top = (256+x0+lean*.37, yy+r(-48, 49))
            mid = (256+lean*.52+x0*.15, r(288, 340))
            draw.line([(256, 470), (256+lean*.35, 370), mid, top], (77, 63, 48), width=4)
            for k in range(15):
                f = r(0,.79)**2
                a = r(0,2*pi)
                radius = sqrt(rand.random())*r(39,78)
                px = top[0]*(1-f)+mid[0]*f+radius*cos(a)
                py = top[1]*(1-f)+mid[1]*f+radius*sin(a)
                groups.append((px, py, r(19,49), r(.76,1.19)))
        for px, py, rad, tone in sorted(groups, key=lambda item: -item[1]):
            light = (.35+.66*(1-py/512))*tone
            for k in range(64):
                angle = r(0,2*pi)
                dx = sqrt(rand.random())*rad*cos(angle)
                dy = sqrt(rand.random())*rad*sin(angle)*.82
                hx, hy = px+dx, py+dy
                length = r(4,13)
                if min(hx, hy, 512-hx, 512-hy)<length+5:
                    continue
                level = light*(r(.71,1.13)-dy*.33/rad)
                tint = tuple(int(min(255, c*level)) for c in (221, 255, 176))
                angle = r(-1.1,1.1)+.87*dx/rad
                l = length*sin(angle)
                h = length*cos(angle)
                draw.polygon([(hx-l,hy+h), (hx+h*.45,hy+l*.45),
                              (hx+l,hy-h), (hx-h*.32,hy-l*.32)],tint)
        atlas.paste(tile, ((index % 4)*512, (index//4)*512))
    atlas.resize((1536,768), Image.Resampling.LANCZOS).save('public/canopy.webp',quality=88)


if __name__ == '__main__':
    canopy()
    limestone()
    timber()
