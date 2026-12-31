import gzip,numpy as np,collections,wordfreq,unicodedata,json,re
V={'es':{},'sh':{},'en':{}}; ES=set(wordfreq.top_n_list('es',120000)); EN=set(wordfreq.top_n_list('en',30000))
n=0
with gzip.open('nb.txt.gz','rt') as f:
    for l in f:
        p,_,r=l.partition(' '); _,_,la,w=p.split('/',3); w=w.split('/')[0]
        if '_' in w and la!='es' and la!='sh': continue
        if la=='en' and w not in EN: continue
        if la=='es' and '_' not in w and len(w)>18: continue
        if w.count('_')>2: continue
        V[la][w]=np.fromstring(r,sep=' ',dtype=np.float32)
for la,d in V.items():
    W=list(d); M=np.stack([d[w] for w in W]).astype(np.float16); np.save(la+'.npy',M); json.dump(W,open(la+'.json','w'),ensure_ascii=False); print(la,M.shape,W[:5])
