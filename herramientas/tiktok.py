# Dice si un vídeo de TikTok existe y qué cuenta:  python3 herramientas/tiktok.py URL [URL ...]
# ok: true (existe), false (no existe o es privado), null (TikTok no ha contestado, probar más tarde)
import sys,re,json,subprocess,time
def mira(u):
    u=u.split('?')[0]
    for i in range(3):
        h=subprocess.run(['curl','-sL','--max-time','25','-A','Mozilla/5.0',u],capture_output=True,text=True,errors='ignore').stdout
        m=re.search(r'id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>',h,re.S)
        if m:
            v=json.loads(m[1]).get('__DEFAULT_SCOPE__',{}).get('webapp.video-detail')
            if v is None: return {'u':u,'ok':None}
            it=v.get('itemInfo',{}).get('itemStruct',{})
            if v.get('statusCode'): return {'u':u,'ok':False,'msg':v.get('statusMsg')}
            return {'u':u,'ok':True,'by':it.get('author',{}).get('uniqueId'),'f':time.strftime('%Y-%m-%d',time.gmtime(int(it.get('createTime') or 0))),'poi':(it.get('poi') or {}).get('name'),'v':(it.get('stats') or {}).get('playCount'),'d':(it.get('desc') or '')[:260]}
        time.sleep(2+i*2)
    return {'u':u,'ok':None}
if __name__=='__main__':
    for u in sys.argv[1:]: print(json.dumps(mira(u),ensure_ascii=False)); time.sleep(.8)
