# Diccionario por significado: cada palabra del español y del croata, con sus vecinas inglesas en Numberbatch (CC BY-SA 4.0). Es lo que da vocabulario general al alumno
import json,numpy as np,re,unicodedata,wordfreq,pickle,sys; from maestro import *; from textos import *
NB=A+'/palabras/'; pl=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c)).replace('đ','d')
def carga(l): W=json.load(open(NB+l+'.json')); V=np.load(NB+l+'.npy').astype(np.float32); V/=np.linalg.norm(V,axis=1,keepdims=True)+1e-9; return W,V
We,Ve=carga('en'); fe=np.array([wordfreq.word_frequency(w,'en') for w in We]); ok=[i for i,w in enumerate(We) if re.fullmatch(r"[a-z][a-z'\-]+",w) and fe[i]>1.5e-6]; We=[We[i] for i in ok]; Ve=Ve[ok]; fe=fe[ok]; print('en',len(We))
R,K=sitios(); usa={'es':set(),'hr':set()}; tok=lambda s:re.findall(r"[^\W\d_]{2,}",s.lower())
for p in R:
    for v in p['tr'].values():
        for l,i in(('es',0),('hr',1)):
            if v[i]: usa[l]|=set(tok(v[i]))
    usa['es']|=set(tok(p.get('kw','')))
O=[]
for l,wl,n in(('es','es',24000),('hr','sh',26000)):
    W,V=carga(l); ix={w:i for i,w in enumerate(W)}; F=[w for w in dict.fromkeys(list(usa[l])+wordfreq.top_n_list(wl,n)) if w in ix and re.fullmatch(r"[^\W\d_]{2,}",w)]
    X=V[[ix[w] for w in F]]
    for b in range(0,len(F),2000):
        S=X[b:b+2000]@Ve.T+.012*np.log10(fe/1e-6)[None]; o=np.argpartition(-S,4,1)[:,:4]
        for i in range(len(S)):
            j=o[i][np.argsort(-S[i][o[i]])]; s=S[i][j]
            if s[0]<.5: continue
            w=np.exp((s-s[0])/.04); w=w*(w>.12); w/=w.sum(); O.append((l,F[b+i],[We[k] for k,y in zip(j,w) if y>0],[float(y) for y in w if y>0],float(s[0]),max(wordfreq.word_frequency(F[b+i],wl),1e-8)))
    print(l,len(F),sum(o[0]==l for o in O))
for w in 'masaje ponzano queso bocata resaca currar asequible bailar perro abrigo paraguas sombrero mirador'.split()+'jeftino kiša djecom šešir večera zalazak roštilj klizanje mirno pas knjižara ljuto'.split():
    print([ (o[0],o[1],o[2],[round(x,2) for x in o[3]]) for o in O if o[1]==w])
Ma=Maestro(3); T=list(dict.fromkeys(x for o in O for x in o[2])); top=[w for w in We if wordfreq.word_frequency(w,'en')>4e-6]; print(len(T),len(top)); Ma(T+top)
pickle.dump((O,top),open(A+'/lexico.pkl','wb')); print(len(O))
