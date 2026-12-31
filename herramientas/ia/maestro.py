# El maestro: all-MiniLM-L6-v2 (Apache 2.0) en inglés. Da un vector de 384 números por frase. Guarda lo ya calculado
import numpy as np,onnxruntime as ort,os,json,hashlib,sys,time
from tokenizers import Tokenizer
A=os.path.dirname(os.path.abspath(__file__)); X=A+'/maestro/x/onnx/'
class Maestro:
    def __init__(s,hilos=3):
        o=ort.SessionOptions(); o.intra_op_num_threads=hilos; o.inter_op_num_threads=1; s.s=ort.InferenceSession(X+'model.onnx',o,providers=['CPUExecutionProvider']); s.t=Tokenizer.from_file(X+'tokenizer.json'); s.t=s.t.compile()
        s.f=A+'/maestro/cache.npz'; s.C={}
        if os.path.exists(s.f): z=np.load(s.f,allow_pickle=False); s.C=dict(zip(z['k'].tolist(),z['v']))
    def __call__(s,L,lote=64,ver=True):
        F=[x for x in dict.fromkeys(L) if x not in s.C]; t0=time.time()
        if F:
            E=s.t.encode_batch(F,padding=None); o=np.argsort([len(e.ids) for e in E])
            for b in range(0,len(F),lote):
                ix=o[b:b+lote]; m=max(len(E[i].ids) for i in ix); I=np.zeros((len(ix),m),np.int64); M=np.zeros_like(I)
                for j,i in enumerate(ix): n=len(E[i].ids); I[j,:n]=E[i].ids; M[j,:n]=1
                h=s.s.run(None,{'input_ids':I,'attention_mask':M,'token_type_ids':np.zeros_like(I)})[0]; v=(h*M[...,None]).sum(1)/M.sum(1,keepdims=True); v/=np.linalg.norm(v,axis=1,keepdims=True)
                for j,i in enumerate(ix): s.C[F[i]]=v[j].astype(np.float16)
                if ver and (b//lote)%100==0: print(b,len(F),round(time.time()-t0),'s',flush=True)
            np.savez(s.f,k=np.array(list(s.C)),v=np.stack(list(s.C.values())))
        return np.stack([s.C[x] for x in L]).astype(np.float32)
if __name__=='__main__':
    from textos import sitios
    M=Maestro(); R,K=sitios(); T=[l.rstrip('\n').split('\t') for l in open(A+'/pruebas/prueba.tsv')]; Q=M([t[3] for t in T])
    P=[p for p in R if p['c']=='madrid']; tx=[ [x for x in [f"{p['n']}. {(p['tr'].get('esp') or [0,0,''])[2] or ''}",p['tr']['w'][2],p['tr']['g'][2],p.get('kw','')] ] for p in P]
    V=np.stack([M([t[i] for t in tx]) for i in range(4)],1); print(V.shape); S=np.einsum('qd,pad->qpa',Q,V)
    for i,t in enumerate(T):
        s=np.sort(S[i],1)[:,-2:].mean(1); o=np.argsort(-s)[:5]; print(t[3],'->',', '.join(P[j]['id'][:26]+f"[{P[j]['t'][:6]}]" for j in o))
