# Se lanza desde cualquier sitio: trabaja en esta carpeta
import os,sys; _P=os.path.dirname(os.path.abspath(__file__)); sys.path.append(_P+'/..'); os.chdir(_P)
import json,numpy as np,spacy,frecuencia,re
from spacy.vocab import Vocab
from pathlib import Path
v=spacy.blank('hr'); v.vocab.from_disk(Path('hrm/hr_core_news_lg/hr_core_news_lg-3.8.0/vocab')); X=v.vocab.vectors; print(X.shape,X.mode)
D=json.load(open('../../../datos/madrid.json'))['sitios']; P=json.load(open('../../../datos/preguntas.json'))
tok=lambda s:re.findall(r"[^\W\d_]{2,}",s.lower()); T=set()
for p in D:
    for k in('w','g','p','bk','esp'):
        for s in(p.get(k) or [])[1:]:
            if isinstance(s,str): T|=set(tok(s))
F=frecuencia.primeras('hr',54000); W=[w for w in dict.fromkeys(list(T)+F) if re.fullmatch(r"[^\W\d_]{2,}",w)]
g=lambda w: X[v.vocab.strings[w]] if v.vocab.strings.add(w) in X else None
sh=json.load(open('sh.json')); S={w:i for i,w in enumerate(sh)}; N=np.load('sh.npy').astype(np.float32)
A=[];B=[];R=[]
for w in W+[w for w in sh if '_' not in w and w not in set(W)]:
    if w in S:
        x=g(w)
        if x is not None and np.linalg.norm(x)>0: A.append(x/np.linalg.norm(x)); B.append(N[S[w]]); R.append(w)
A=np.stack(A);B=np.stack(B); print('anclas',A.shape); n=len(A); rng=np.random.default_rng(1); ix=rng.permutation(n); te,tr=ix[:800],ix[800:]
A1=np.c_[A,np.ones(n)]
best=None
for lam in(.3,1,3,10):
    M=np.linalg.solve(A1[tr].T@A1[tr]+lam*np.eye(301),A1[tr].T@B[tr]); Y=A1[te]@M; Y/=np.linalg.norm(Y,axis=1,keepdims=True); c=(Y*B[te]).sum(1).mean()
    print(lam,round(float(c),3)); best=max(best or (0,),(c,lam))
M=np.linalg.solve(A1.T@A1+best[1]*np.eye(301),A1.T@B)
O=[];Q=[]
for w in W:
    x=g(w); y=None
    if x is not None and np.linalg.norm(x)>0: y=np.r_[x/np.linalg.norm(x),1]@M; y/=np.linalg.norm(y)
    if w in S: y=N[S[w]] if y is None else (N[S[w]]+.5*y)/np.linalg.norm(N[S[w]]+.5*y)
    if y is not None: O.append(w);Q.append(y)
np.save('hr.npy',np.stack(Q).astype(np.float16)); json.dump(O,open('hr.json','w'),ensure_ascii=False); print('hr',len(O),'de',len(W),'textos sin vector',[w for w in T if w not in set(O)][:60])
es=json.load(open('es.json')); E=np.load('es.npy').astype(np.float32); f=set(frecuencia.primeras('es',30000)); ii=[i for i,w in enumerate(es) if w in f]; E=E[ii]; es=[es[i] for i in ii]; H={w:i for i,w in enumerate(O)}; Q=np.stack(Q)
for w in 'kavu kolači mirno romantično vidikovac jeftino šešir satovi tržnica djecom kiši večera glazbu čarobno skriveno sladoled cipele parfem muzej dosadno'.split():
    if w in H: s=E@Q[H[w]]; print(w,[es[i] for i in np.argsort(-s)[:6]])
