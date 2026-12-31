# De los pesos del alumno a los archivos de la app: app/ia/lector.json (medidas y trozos de palabra) y app/ia/lector.bin (pesos en 8 bits; los trozos, en 8 o en 4)
import sys,pickle,json,numpy as np,os,gzip; A=os.path.dirname(os.path.abspath(__file__)); f=sys.argv[1]; q4=int(sys.argv[2]) if len(sys.argv)>2 else 0; O=sys.argv[3] if len(sys.argv)>3 else A+'/../../app/ia/'
o=pickle.load(open(f,'rb')); P,c,voc=o['P'],o['c'],o['voc']; D=json.load(open(A+'/../../app/voz/red.json')) if os.path.exists(A+'/../../app/voz/red.json') else json.load(open(O+'lector.json'))
s=sorted(range(len(voc)),key=lambda i:voc[i]); E=np.asarray(P['E'])[1:][s]; bl=[];T={};off=0
def mete(k,b,forma,e): global off; bl.append(b); T[k]=[off,*forma,e]; off+=len(b)
m=7 if q4 else 127; e=np.abs(E).max(1)/m+1e-12; l=np.clip(np.round((np.log2(e)+14)*16),0,255).astype(np.uint8); e2=2.**(l/16-14); Q=np.clip(np.round(E/e2[:,None]),-m,m).astype(np.int8); mete('Ee',l.tobytes(),[len(voc)],0)
if q4: Q=Q+8; b=(Q[:,::2]|(Q[:,1::2]<<4)).astype(np.uint8); mete('E',b.tobytes(),[len(voc),E.shape[1]],4)
else: mete('E',Q.tobytes(),list(E.shape),8)
def w(k,x):
    x=np.asarray(x)
    if x.ndim==1: # los vectores sueltos van enteros
        global off
        x=x.astype('<f4'); r=(-off)%4
        if r: bl.append(b'\0'*r); off+=r
        mete(k,x.tobytes(),[len(x)],32); return
    e=float(np.abs(x).max()/127); mete(k,np.round(x/e).astype(np.int8).tobytes(),list(x.shape),e)
for k in('Wp','pos','li','wa','nf','Wo','Wb','H1','h1','H2','h2','Hd'): w(k,P[k])
for i in range(c['capas']):
    for k in('n1','n2','Q','O','A','a','B'): w(f'c{i}.{k}',P[f'c{i}'][k])
# las frases con rasgos, en 4 bits, y sus parejas rasgo-cifra
fz=np.load(A+'/frases.npz'); Z,Y=fz['Z'],fz['Y']; q=(np.round(Z/np.abs(Z).max(1,keepdims=True)*7)+8).astype(np.uint8); mete('F',(q[:,::2]|(q[:,1::2]<<4)).tobytes(),[len(q),128],4); par=[];ini=[]
for y in Y: j=np.where(y>0)[0]; ini.append(len(j)); par+=[int(a) for a in j]+[int(round(y[a]*3)) for a in j]
mete('Fn',np.array(ini,np.uint8).tobytes(),[len(ini)],0); mete('Fp',np.array(par,np.uint8).tobytes(),[len(par)],0)
json.dump(dict(v=1,c={k:c[k] for k in('d','e','capas','ff','cab','h')},T=T,rasgos=D['rasgos'],tipos=D['tipos'],voc=' '.join(voc[i] for i in s)),open(O+'lector.json','w'),separators=(',',':')); b=b''.join(bl); open(O+'lector.bin','wb').write(b)
print('lector.bin',len(b),'gz',len(gzip.compress(b)),'lector.json',os.path.getsize(O+'lector.json'),'gz',len(gzip.compress(open(O+'lector.json','rb').read())))
