import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1300,'height':800})
        errs=[]
        pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
        await pg.goto('file:///home/claude/work/shesh-besh.html'); await pg.wait_for_timeout(2000)
        await pg.evaluate("()=>{$('mode').value='vs';$('level').value='world';beginGame(0,'ccw');G.phase='over';}")
        # a fixed position: opening 3-1, rate a weak move (two checkers down from 24-point? -> pick the worst by 1-ply)
        r=await pg.evaluate("""async()=>{
          const s=initialState(),p=W;const turns=aiTurns(s,p,[3,1]);
          const v=turns.map(t=>feAfter(fePos(t.s,p)));let wi=0;v.forEach((x,i)=>{if(x<v[wi])wi=i;});
          G.rated={player:p,before:s,after:turns[wi].s,dice:[3,1],moves:turns[wi].mv};
          const t0=performance.now();await openRating();
          return {ms:Math.round(performance.now()-t0),score:rateData&&rateData.r.score,loss:rateData&&rateData.r.loss.toFixed(2),n:rateData&&rateData.r.n,best:rateData&&movesText(p,rateData.r.turns[rateData.r.bi].mv),txt:document.querySelector('#rating .verdict')&&document.querySelector('#rating .verdict').textContent};
        }""")
        print(r); print('errors',errs)
        await pg.screenshot(path='rate.png')
        await b.close()
asyncio.run(main())
