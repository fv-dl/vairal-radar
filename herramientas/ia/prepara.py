# Junta todo lo que aprende el alumno: frases con el mismo sentido en los tres idiomas y su vector del maestro (en inglés), etiquetas de rasgos y palabras sueltas
import json,re,pickle,random,unicodedata,numpy as np,collections; from textos import *; from maestro import *
rnd=random.Random(7); R,KR=sitios(); RJ=json.load(open(next(f for f in(A+'/../../app/ia/lector.json',A+'/../../app/voz/red.json') if os.path.exists(f)))); K,TI=RJ['rasgos'],RJ['tipos']; TS=open(A+'/../../app/textos.js').read()
TN={m[0]:m[1:] for m in re.findall(r"(\w+): \['\w+', '([^']*)', '([^']*)', '([^']*)'\]",TS)}; ET={m[0] or m[1]:m[2:] for m in re.findall(r"(?:'([\w ]+)'|(\w+)): \['([^']*)', '([^']*)', '([^']*)'\]",TS[TS.find('export const ETIQ'):])}
def pl(s): s=s.lower().replace('€',' euro ').replace('£',' pound ').replace('’','').replace("'",''); return re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFD',s) if not unicodedata.combining(c)).replace('đ','d')).strip()
# --- lo del examen no puede entrar en el entrenamiento
VET=[set(),set(),set()]; VJ=[[],[],[]]
def veta(s,i): p=pl(s); VET[i].add(p); VJ[i].append(frozenset(p.split()))
for f in('prueba.tsv','ajuste.tsv','rechazo.tsv'):
    for l in open(A+'/frases/'+f if f[0]=='m' else A+'/pruebas/'+f): t=l.rstrip('\n').split('\t'); [veta(t[1+i],i) for i in range(3)]
for l in open(A+'/frases/fra-test.jsonl'): o=json.loads(l); veta(o['q'],0 if o['l']=='es' else 1)
def fuera(T):
    for i in range(3):
        if not T[i]: continue
        p=pl(T[i])
        if p in VET[i]: return True
        s=frozenset(p.split())
        if len(s)>1 and any(len(s&v)/len(s|v)>=.7 for v in VJ[i]): return True
    return False
def meta(si={},no={},ti=()):
    v=np.zeros(2*len(K)+len(TI),np.float32)
    for k,x in si.items(): v[K.index(k)]=x/3
    for k,x in no.items(): v[len(K)+K.index(k)]=x/3
    for t in ti:
        if t in TI: v[2*len(K)+TI.index(t)]=1
    return v
LAR=[];COR=[] # largas y cortas: (es,hr,en,etiqueta o None,peso de la etiqueta)
q0=0
for p in R:
    y=meta(p['ras'],{},[p['t']]); 
    for k,v in p['tr'].items():
        if v[2]: LAR.append((v[0],v[1],v[2],y if k in('w','esp') else None,.25))
    n=TN[p['t']]; COR.append((f"{p['n']}, {n[0]}",f"{p['n']}, {n[1]}",f"{p['n']}, {n[2]}",None,0)); COR.append((f"{n[0]} {p['b']}",f"{n[1]} {p['b']}",f"{n[2]} {p['b']}",None,0))
print('largas',len(LAR))
for x in json.load(open(A+'/frases/interfaz.json')): (LAR if len(x[2].split())>9 else COR).append((*x,None,0))
def rx(s): return {m[0]:int(m[1]) for m in re.findall(r'([a-z]+)(\d)',s)}
for f in('mano1.txt','mano2.txt','mano3.txt'):
    if os.path.exists(A+'/frases/'+f):
        for l in open(A+'/frases/'+f if f[0]=='m' else A+'/pruebas/'+f):
            t=l.rstrip('\n').split('|')
            if len(t)<3: continue
            y=meta(rx(t[4]),rx(t[5]) if len(t)>5 else {},t[3].split()) if len(t)>4 else None
            if fuera(t): q0+=1; continue
            COR+= [(t[0],t[1],t[2],y,1)]*(6 if y is not None else 4)
for l,f in(('es',''),('es','2'),('es','3'),('hr',''),('hr','2'),('hr','3')):
    E=open(A+f'/frases/en-{l}{f}.txt').read().rstrip('\n').split('\n'); O=[json.loads(x) for x in open(A+f'/frases/fra-{l}{f}.jsonl')]; assert len(E)==len(O)
    for o,e in zip(O,E):
        T=(o['q'],None,e) if l=='es' else (None,o['q'],e)
        if fuera(T): q0+=1; continue
        COR+=[(*T,meta(o['si'],o.get('no',{}),o.get('tipos',[])),1)]*5
CO=[l.rstrip('\n').split('|') for l in open(A+'/frases/cosas.txt') if l.strip() and l[0]!='#']; CL=[l.rstrip('\n').split('|') for l in open(A+'/frases/colas.txt') if l.strip() and l[0]!='#']
PRE=[('','',''),('','',''),('','',''),('quiero ','želim ','i want '),('busco ','tražim ','looking for '),('donde hay ','gdje ima ','where is there '),('me apetece ','jede mi se ','i fancy '),('necesito ','trebam ','i need '),('donde puedo encontrar ','gdje mogu naći ','where can i find '),('donde ir a por ','gdje ići po ','where to go for '),('el mejor sitio de ','najbolje mjesto za ','the best place for '),('conoceis ','znate li za ','do you know ')]
BA=[p['b'] for p in R]; vis=set()
def suma(a,b): 
    d=dict(a)
    for k,x in b.items(): d[k]=max(d.get(k,0),x)
    return d
sinart=lambda s,i: re.sub([r'^(un|una|unos|unas|el|la|los|las) ',r'^$',r'^(a|an|some|the) '][i],'',s)
n=0
while n<46000:
    c=rnd.choice(CO); u=rnd.random(); L=[] if u<.3 else rnd.sample(CL,1) if u<.85 else rnd.sample(CL,2); pr=rnd.choice(PRE); T=[]
    if not L and pr[0]=='' and rnd.random()<.5 or pr[0].startswith(('el mejor','donde ir')): X=[sinart(c[i],i) for i in range(3)]
    else: X=c[:3]
    if u>.97 and L: T=[f"{L[0][i]}, {X[i]}" for i in range(3)]
    else: T=[pr[i]+X[i]+''.join(' '+x[i] for x in L) for i in range(3)]
    if rnd.random()<.12: b=rnd.choice(BA); T=[T[0]+' en '+b,T[1]+rnd.choice([' u ',' kod '])+b,T[2]+' in '+b]
    n+=1
    if T[2] in vis or fuera(T): continue
    vis.add(T[2]); si=rx(c[4]); no={}
    for x in L: si=suma(si,rx(x[3])); no=suma(no,rx(x[4]))
    no={k:x for k,x in no.items() if si.get(k,0)<=x}; si={k:x for k,x in si.items() if k not in no}
    COR.append((*T,meta(si,no,c[3].split()),.6))
print('cortas',len(COR),'vetadas',q0)
# palabras clave: en español, casi todas. Su sentido sale del de la ficha entera
KW=[]
for i,p in enumerate(R):
    w=p.get('kw','')
    if w: KW.append((w,p['tr']['w'][2]+' '+((p['tr'].get('esp') or [0,0,''])[2] or ''),i))
O,top=pickle.load(open(A+'/lexico.pkl','rb'))
Ma=Maestro(3); IN=list(dict.fromkeys([x[2] for x in LAR+COR]+[x[1] for x in KW])); print('en inglés',len(IN)); V=Ma(IN,lote=48)
# ejes: 128 de 384, elegidos con lo que de verdad se pide y se lee
E=np.concatenate([Ma([x[2] for x in LAR]),Ma([x[2] for x in COR])]); C=E.T@E/len(E); w_,U=np.linalg.eigh(C); U=U[:,::-1][:,:128]; U=np.load(A+'/ejes.npy') if os.path.exists(A+'/ejes.npy') else U; # los ejes se eligen una vez: si cambian, lo ya entrenado no vale
print('queda',float(w_[::-1][:128].sum()/w_.sum()))
pr=lambda x:(lambda y:y/(np.linalg.norm(y,axis=1,keepdims=True)+1e-9))(x@U); np.save(A+'/ejes.npy',U)
ix={s:i for i,s in enumerate(IN)}; T=pr(V).astype(np.float16)
WL=[]; WT=[]
D=dict(zip(*(lambda s:(s,pr(Ma(s))))(list(dict.fromkeys([x for o in O for x in o[2]]+top)))))
for l,w,en,pw,s,f in O: v=sum(a*D[e] for a,e in zip(pw,en)); WL.append((0 if l=='es' else 1,w,f)); WT.append(v/np.linalg.norm(v))
import wordfreq
for w in top: WL.append((2,w,wordfreq.word_frequency(w,'en'))); WT.append(D[w])
f=lambda X:[(x[0],x[1],x[2],ix[x[2]],x[3],x[4]) for x in X]
pickle.dump(dict(K=K,TI=TI,LAR=f(LAR),COR=f(COR),KW=[(a,ix[b],i) for a,b,i in KW],T=T,WL=WL,WT=np.stack(WT).astype(np.float16)),open(A+'/datos.pkl','wb')); print('palabras',len(WL))
