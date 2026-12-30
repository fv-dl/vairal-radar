# 1. Baja de OpenFreeMap el trozo de España que usa el mapa (carpeta raw/, no se sube):  python3 herramientas/plano/baja.py
import json,math,urllib.request,concurrent.futures as cf,os
D=[p['ll'] for p in json.load(open('datos/madrid.json'))['sitios']]
URL=json.load(urllib.request.urlopen(urllib.request.Request('https://tiles.openfreemap.org/planet',headers={'User-Agent':'Mozilla/5.0'})))['tiles'][0]
def t(lat,lon,z):
    n=2**z; return int((lon+180)/360*n), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
W=set()
def caja(z,s,w,n,e):
    x0,y0=t(n,w,z); x1,y1=t(s,e,z)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1): W.add((z,x,y))
for z in range(0,8): caja(z,39.2,-5.6,41.7,-2.4)
caja(8,39.4,-5.2,41.5,-2.7); caja(9,39.6,-4.9,41.3,-3.0); caja(10,39.75,-4.4,41.05,-3.2)
caja(11,40.2,-4.0,40.68,-3.4); caja(12,40.28,-3.88,40.58,-3.5); caja(13,40.33,-3.82,40.53,-3.54); caja(14,40.35,-3.79,40.51,-3.58)
for z in (11,12,13,14):
    for a,b in D:
        x,y=t(a,b,z)
        for dx in (-1,0,1):
            for dy in (-1,0,1): W.add((z,x+dx,y+dy))
print(len(W),{z:sum(1 for q in W if q[0]==z) for z in range(15)})
os.makedirs('raw',exist_ok=True)
def b(q):
    f='raw/%d-%d-%d.pbf'%q
    if os.path.exists(f): return os.path.getsize(f)
    for i in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(URL.format(z=q[0],x=q[1],y=q[2]),headers={'User-Agent':'Mozilla/5.0'}),timeout=20); d=r.read()
            if d[:2]==b'\x1f\x8b': import gzip; d=gzip.decompress(d)
            open(f,'wb').write(d); return len(d)
        except Exception as e: err=e
    print(q,err); return 0
with cf.ThreadPoolExecutor(12) as ex: T=list(ex.map(b,sorted(W)))
print('MB',sum(T)/1e6,'max',max(T))
