# Lee los sitios de las dos ciudades en los tres idiomas
import json,os
A=os.path.dirname(os.path.abspath(__file__)); D_=A+'/../datos/' if os.path.exists(A+'/../datos/madrid.json') else A+'/../../datos/'
AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
def sitios():
    R=[]
    for c,r in(('madrid','rasgos'),('londres','rasgos-londres')):
        E=json.load(open(D_+c+'-en.json'))['sitios']; Q=json.load(open(D_+r+'.json')); K=Q['rasgos']
        for p in json.load(open(D_+c+'.json'))['sitios']:
            e=E.get(p['id'],{}); p['c']=c; p['tr']={}
            for k in('w','g','p','bk','sp','ex','uq'):
                if p.get(k): p['tr'][k]=[p[k][0],p[k][1],e.get(k) if isinstance(e.get(k),str) else None]
            if len(p['esp'])>1: p['tr']['esp']=[p['esp'][1],p['esp'][2],e.get('esp')]
            if p.get('cu',{}).get('t'): p['tr']['cut']=[*p['cu']['t'],e.get('ct')]
            s=Q['r'].get(p['id'],''); p['ras']={K[AZ.index(s[i])]:int(s[i+1]) for i in range(0,len(s),2)}; p['en']=e; R.append(p)
    return R,K
if __name__=='__main__':
    R,K=sitios(); print(len(R),K); import collections; print(collections.Counter(p['t'] for p in R)); print(collections.Counter(k for p in R for k in p['en'])); print(R[0]['tr'],R[1700]['en'],R[1700]['kw'])
