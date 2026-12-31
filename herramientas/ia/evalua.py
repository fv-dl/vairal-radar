# Aciertos con el alumno: con las 40 de ajuste se decide; las 50 de la prueba solo se miran al final
import json,re,numpy as np,os; from textos import *
A=os.path.dirname(os.path.abspath(__file__)); _R,_K=sitios(); MA=[p for p in _R if p['c']=='madrid']; IDS=[p['id'] for p in MA]
TN={m[0]:m[1:] for m in re.findall(r"(\w+): \['\w+', '([^']*)', '([^']*)', '([^']*)'\]",open(A+'/../../app/textos.js').read())}
def _f(p): return ' | '.join([p['n']]+[' '.join(x for x in v if x) for v in p['tr'].values()]+[p.get('kw','')]+p.get('et',[]))
_FT=[_f(p) for p in MA]; AJ=[l.rstrip('\n').split('\t') for l in open(A+'/pruebas/ajuste.tsv')]; PR=[l.rstrip('\n').split('\t') for l in open(A+'/pruebas/prueba.tsv')]; JU={k:set(v) for k,v in json.load(open(A+'/pruebas/juicio.json')).items()}
JA={t[0]:{p['id'] for p,x in zip(MA,_FT) if p['t'] in t[5].split(',') and re.search(t[4],x,re.I)} for t in AJ}
def textos_sitio(p,l): # los cinco aspectos de un sitio en un idioma
    t=p['tr']; g=lambda k:(t.get(k) or ['','',''])[l] or ''
    return [f"{p['n']}, {TN[p['t']][l]}",'. '.join(x for x in(g('esp'),g('uq')) if x) or g('w'),g('w'),g('g') or g('w'),p.get('kw','') or p['n']]
def aspectos(m,S=MA):
    V=np.zeros((5,len(S),128),np.float32)
    for l in range(3):
        for a in range(5): V[a]+=m([textos_sitio(p,l)[a] for p in S],0 if a==4 else l)[0]
    return V/np.linalg.norm(V,axis=2,keepdims=True)
def cuenta(S,Q,J,ids=IDS):
    h=[];r=[];P=[]
    for s,k in zip(S,Q): L=[ids[j] for j in np.argsort(-s)[:10]]; i=next((i for i,x in enumerate(L) if x in J[k]),99); h.append(i<5); r.append(1/(i+1) if i<10 else 0); P.append(sum(x in J[k] for x in L[:5])/min(5,len(J[k])))
    return [float(np.mean(x)) for x in(h,r,P)]
def pun(q,V,modo='mezcla'):
    S=np.einsum('qd,apd->qap',q,V); o=np.sort(S,1)[:,::-1]; return .5*o[:,:2].mean(1)+.5*S[:,1:].mean(1)
def evalua(m,prueba=False):
    V=aspectos(m); r=''
    for nom,T,J in(('ajuste',AJ,JA),)+((('PRUEBA',PR,JU),) if prueba else ()):
        x=[cuenta(pun(m([t[1+l] for t in T],l)[0],V),[t[0] for t in T],J) for l in range(3)]; r+=f' {nom} '+' '.join(f'{a[0]:.3f}/{a[1]:.3f}' for a in x)+' P5 '+'/'.join(f'{a[2]:.3f}' for a in x)
    return r
if __name__=='__main__':
    import sys; from alumno import Alumno; print({k:len(v) for k,v in JA.items()})
    for f in sys.argv[1:]: print(f,evalua(Alumno(f),True))
