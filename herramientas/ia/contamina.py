# ¿Se parece alguna frase del examen a las de entrenamiento? Para cada una, la más parecida según el maestro (en inglés no hay examen de 240: se mira con el alumno)
import sys; from alumno import *; from textos import *; m=Alumno(sys.argv[1]); D=pickle.load(open(A+'/datos.pkl','rb')); T=[json.loads(l) for l in open(A+'/frases/fra-test.jsonl')]; vis={}
for x in D['COR']:
    if x[4] is not None and x[5]>=1:
        for l in(0,1):
            if x[l]: vis[(l,x[l])]=1
K=list(vis); Z=m([k[1] for k in K],[k[0] for k in K])[0]; Q=m([o['q'] for o in T],[0 if o['l']=='es' else 1 for o in T])[0]; S=Q@Z.T; j=S.argmax(1); s=S.max(1); print('parecido con la más cercana: mediana',np.median(s),'más de .9:',(s>.9).sum(),'más de .8:',(s>.8).sum()); o=np.argsort(-s)
for i in o[:14]: print(round(float(s[i]),3),T[i]['q'],'<>',K[j[i]][1])
json.dump([T[i]['q'] for i in range(len(T)) if s[i]>.8],open(A+'/cerca240.json','w'))
