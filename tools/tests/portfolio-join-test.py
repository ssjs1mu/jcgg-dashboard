import json,random,sys,subprocess,time,os,urllib.request,asyncio
from playwright.async_api import async_playwright
seed=int(sys.argv[1]); random.seed(seed); N=int(sys.argv[2]); R=int(sys.argv[3])
S=subprocess.Popen(['node','tools/tests/portfolio-join-server.js'],env=dict(os.environ,JIT='120')); H=subprocess.Popen(['python3','-m','http.server','8098','--bind','127.0.0.1','-d','.'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
def post(o): return json.loads(urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8099/',json.dumps(o).encode())).read())
T=[{'id':f't{i}','c':f'AB{i%5:03}','d':f'2026-12-{1+i%18:02}','sym':'SBIN','side':'B','q':i+1,'r':100,'src':'x'} for i in range(200)]
st={'v':1,'t':1,'data':{'jc_pf_tb':json.dumps({'files':[],'trades':T}),'jc_pf_mark':json.dumps({'AB000|SBIN':'T'}),'jc_pf_led2':json.dumps({'files':[],'E':{},'bal':{}})}}
assert post({'action':'pf_state_save','base':0,'state':json.dumps(st)})['ok']
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); P=[]
    async def fwd(r):
        d=await r.fetch(url='http://127.0.0.1:8099/'); await r.fulfill(response=d)
    for i in range(N):
        c=await b.new_context(); await c.add_init_script("localStorage.setItem('jc_admin_key','t')")
        await c.route('https://**',lambda r:r.abort()); await c.route('https://script.google.com/**',fwd)
        p=await c.new_page(); p.on('dialog',lambda d:asyncio.ensure_future(d.accept())); await p.goto('http://127.0.0.1:8098/version.json'); await p.add_script_tag(path='pf-core.js'); await p.evaluate("PF.stateSync()"); P.append(p)
    alive={t['id']:t['q'] for t in T}; marks={}; led={}; nid=0
    for rd in range(R):
        ops=[]; used=set()
        for i,p in enumerate(P):
            for _ in range(random.randint(0,3)):
                k=random.choice(['add','del','edit','mark','led'])
                if k=='add': nid+=1; ops.append((i,"([id,q])=>{const t=PF.tb();t.trades.push({id,c:'ZZ001',d:'2026-12-21',sym:'TCS',side:'B',q,r:9,src:'x'});PF.LS.set('jc_pf_tb',t)}",[f'n{nid}',nid])); alive[f'n{nid}']=nid; used.add(f'n{nid}')
                elif k in('del','edit'):
                    have=dict(await p.evaluate("PF.tb().trades.map(t=>[t.id,t.q])")); c=[x for x in alive if x not in used and have.get(x)==alive[x]]
                    if not c: continue
                    x=random.choice(c); used.add(x)
                    if k=='del': ops.append((i,"(id)=>{const t=PF.tb();t.trades=t.trades.filter(x=>x.id!==id);PF.LS.set('jc_pf_tb',t)}",x)); del alive[x]
                    else: q=random.randint(1000,9999); ops.append((i,"([id,q])=>{const t=PF.tb();t.trades.find(x=>x.id===id).q=q;PF.LS.set('jc_pf_tb',t)}",[x,q])); alive[x]=q
                elif k=='mark': m=f'C{rd}|{i}|{random.random()}'; ops.append((i,"(k)=>{const m=PF.LS.get('jc_pf_mark',{});m[k]='I';PF.LS.set('jc_pf_mark',m)}",m)); marks[m]='I'
                else:
                    c=f'LD{random.randint(0,3)}'
                    if c in used: continue
                    used.add(c); v=rd*100+i+1; hh=f'{8+rd//60:02}:{rd%60:02}'
                    ops.append((i,"([c,v,at])=>PF.addLedger(c+'_'+v+'.pdf','22-12-2026 '+at,{[c]:[{d:'2026-12-20',dr:v,cr:0,n:'x'}]},false,{from:'2026-04-01',to:'2027-03-31'})",[c,v,hh])); led[c]=v
        async def run(i,js,a): await asyncio.sleep(random.random()*.15); await P[i].evaluate(js,a)
        async def push(i): await asyncio.sleep(random.random()*.25); await P[i].evaluate("PF.statePush()")
        # ops of one page stay in order; saves run at the same time, also in the middle of the edits
        async def page(i):
            for o in [o for o in ops if o[0]==i]: await run(*o)
        await asyncio.gather(*[page(i) for i in range(N)],*[push(i) for i in range(N)],*([P[random.randrange(N)].evaluate("PF.stateSync()")]))
    for _ in range(5):
        for p in P: await p.evaluate("(async()=>{for(let i=0;i<50;i++){try{await PF.stateSync();await PF.statePush();}catch(e){} const d=PF.LS.get('jc_pf_dstat',{}); if(d.ok&&localStorage.getItem('jc_pf_dirty')!=='1')break; await new Promise(r=>setTimeout(r,100));}})()")
    bad=[]
    for i,p in enumerate(P):
        x=await p.evaluate("({t:Object.fromEntries(PF.tb().trades.map(t=>[t.id,t.q])),n:PF.tb().trades.length,m:PF.LS.get('jc_pf_mark',{}),l:Object.fromEntries(Object.entries(PF.led().E).map(([c,e])=>[c,e.reduce((a,z)=>a+z.dr,0)]))})")
        if x['t']!=alive or x['n']!=len(alive): bad.append((i,'trades','missing',[k for k in alive if k not in x['t']][:5],'extra',[k for k in x['t'] if k not in alive][:5],'diff',[k for k in alive if k in x['t'] and x['t'][k]!=alive[k]][:5]))
        if any(k not in x['m'] for k in marks) : bad.append((i,'marks'))
        if any(x['l'].get(c)!=v for c,v in led.items()): bad.append((i,'led',x['l'],led))
    s=json.loads(urllib.request.urlopen('http://127.0.0.1:8099/stat').read()); D=json.loads(post({'action':'pf_state_load'})['state'])['data']; dt={t['id']:t['q'] for t in json.loads(D['jc_pf_tb'])['trades']}
    print('seed',seed,'OK' if not bad and dt==alive else 'BAD',bad,'drive=model',dt==alive,'trades',len(alive),s); await b.close()
try: asyncio.run(main())
finally: S.kill(); H.kill()
