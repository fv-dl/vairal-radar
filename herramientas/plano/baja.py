# 1. Baja de OpenFreeMap el trozo de mapa que usa cada ciudad (carpeta raw/, no se sube):  python3 herramientas/plano/baja.py [londres]
# Normas de OpenFreeMap para bajar mapa (openfreemap.org/tos, a 31 de diciembre de 2026): 4 peticiones a la vez como mucho, un User-Agent
# propio que diga qué app es, y 3.000 teselas y 50 MB por descarga. Si se llega al tope, se para: lo bajado queda en raw/ y otra vez se sigue por ahí.
import gzip,json,math,urllib.request,concurrent.futures as cf,os
import sys
A_LA_VEZ,MAX_TESELAS,MAX_MB=4,3000,50
QUIEN={'User-Agent':'vairal-radar/1.0 (baja el mapa para usarlo sin cobertura)'}
# ciudad: madrid (por defecto) o londres. Cajas: [zoom, sur, oeste, norte, este]
CIU=sys.argv[1] if len(sys.argv)>1 else 'madrid'
CAJAS={'madrid':[(z,39.2,-5.6,41.7,-2.4) for z in range(8)]+[(8,39.4,-5.2,41.5,-2.7),(9,39.6,-4.9,41.3,-3.0),(10,39.75,-4.4,41.05,-3.2),(11,40.2,-4.0,40.68,-3.4),(12,40.28,-3.88,40.58,-3.5),(13,40.33,-3.82,40.53,-3.54),(14,40.35,-3.79,40.51,-3.58)],
 'londres':[(z,50.2,-2.6,52.8,1.6) for z in range(8)]+[(8,50.6,-1.9,52.3,1.2),(9,50.9,-1.3,52.0,0.8),(10,51.15,-0.85,51.85,0.45),(11,51.28,-0.55,51.70,0.25),(12,51.38,-0.36,51.62,0.10),(13,51.43,-0.28,51.58,0.04),(14,51.455,-0.245,51.565,0.01)]}[CIU]
D=[p['ll'] for p in json.load(open(f'datos/{CIU}.json'))['sitios']]
URL=json.load(urllib.request.urlopen(urllib.request.Request('https://tiles.openfreemap.org/planet',headers=QUIEN)))['tiles'][0]
def t(lat,lon,z):
    n=2**z; return int((lon+180)/360*n), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
W=set()
def caja(z,s,w,n,e):
    x0,y0=t(n,w,z); x1,y1=t(s,e,z)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1): W.add((z,x,y))
for c in CAJAS: caja(*c)
for z in (11,12,13,14):
    for a,b in D:
        x,y=t(a,b,z)
        for dx in (-1,0,1):
            for dy in (-1,0,1): W.add((z,x+dx,y+dy))
print(len(W),{z:sum(1 for q in W if q[0]==z) for z in range(15)})
os.makedirs('raw',exist_ok=True)
fich=lambda q:'raw/%d-%d-%d.pbf'%q
FALTAN=[q for q in sorted(W) if not os.path.exists(fich(q))]; TANDA=FALTAN[:MAX_TESELAS]; bajado=0
def b(q):
    global bajado
    f=fich(q)
    if bajado>(MAX_MB-2)*1e6: return 0 # dos de margen: puede haber cuatro a medias
    for i in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(URL.format(z=q[0],x=q[1],y=q[2]),headers=QUIEN),timeout=20); d=r.read(); bajado+=len(d)
            if d[:2]==b'\x1f\x8b': d=gzip.decompress(d)
            open(f,'wb').write(d); return len(d)
        except Exception as e: err=e
    print(q,err); return 0
with cf.ThreadPoolExecutor(A_LA_VEZ) as ex: list(ex.map(b,TANDA))
T=[os.path.getsize(fich(q)) for q in W if os.path.exists(fich(q))]
print('MB',sum(T)/1e6,'max',max(T,default=0))
if len(T)<len(W): sys.exit(f'Faltan {len(W)-len(T)} teselas de {len(W)}. Ejecutadlo otra vez para seguir por donde iba.')
