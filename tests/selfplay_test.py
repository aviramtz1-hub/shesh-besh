import asyncio, sys, time
from playwright.async_api import async_playwright
SECS=int(sys.argv[1]) if len(sys.argv)>1 else 150
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1300,'height':800})
        errs=[]
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
        await pg.goto('file:///home/claude/work/shesh-besh.html')
        await pg.wait_for_timeout(2500)
        await pg.evaluate('''()=>{
          window.__t=[];const orig=window.engAnalyse;
          window.engAnalyse=async function(...a){const t0=performance.now();const r=await orig.apply(this,a);window.__t.push(Math.round(performance.now()-t0));return r;};
          $('mode').value='vs';$('level').value='world';beginGame(7,'ccw');
        }''')
        t0=time.time()
        while time.time()-t0<SECS:
            await pg.wait_for_timeout(5000)
            st=await pg.evaluate('()=>({ph:G.phase,off:G.state.off,n:__t.length,bo:BO.size})')
            if st['ph']=='over': break
        st=await pg.evaluate('()=>({ph:G.phase,off:G.state.off,t:__t,bo:BO.size,lvl:G.level,nin:NN.nin})')
        print(st); print('errors',errs[:5])
        await pg.screenshot(path='selfplay.png')
        await b.close()
asyncio.run(main())
