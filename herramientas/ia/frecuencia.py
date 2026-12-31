# Qué palabras son frecuentes en español, croata e inglés. Listas de FrequencyWords (Hermit Dave), hechas con OpenSubtitles 2018: código MIT, listas CC BY-SA 4.0
#   https://github.com/hermitdave/FrequencyWords  content/2018/{es,hr,en}/{es,hr,en}_full.txt, copiadas en frec/
import os,re; _A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'frec'); _L={}
def _lee(l):
    if l not in _L:
        F={}; n=0
        for x in open(f'{_A}/{l}_full.txt',encoding='utf-8'):
            w,_,c=x.rstrip('\n').rpartition(' '); c=int(c); n+=c
            if re.fullmatch(r"[^\W\d_]+",w): F[w]=F.get(w,0)+c
        _L[l]=(F,n,sorted(F,key=lambda w:-F[w]))
    return _L[l]
def primeras(l,n): return _lee(l)[2][:n]
def veces(w,l): F,n,_=_lee(l); return F.get(w,0)/n # de cada palabra, qué parte del total es
