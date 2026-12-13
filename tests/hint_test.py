import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await b.new_page(viewport={'width':1300,'height':800})
        errs=[]
        pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
        await pg.goto('file:///home/claude/work/shesh-besh.html'); await pg.wait_for_timeout(2000)
        await pg.evaluate("()=>{$('mode').value='vs';$('level').value='world';beginGame(0,'ccw');}")
        for k in range(60):
            await pg.wait_for_timeout(1000)
            st=await pg.evaluate("()=>({ph:G.phase,turn:G.turn,comp:isComputer(G.turn)})")
            if st['ph']=='roll' and not st['comp']:
                await pg.evaluate("()=>roll()")
            if st['ph']=='move' and not st['comp']:
                await pg.wait_for_timeout(1500)
                st=await pg.evaluate("()=>({ph:G.phase,comp:isComputer(G.turn)})")
                if st['ph']=='move' and not st['comp']: break
        await pg.evaluate("()=>hint()"); await pg.wait_for_timeout(6000)
        r=await pg.evaluate("()=>({hint:G.hintTurn?G.hintTurn.moves.length:null,note:G.note&&G.note.text,dice:G.dice})")
        print(r); print('errors',errs)
        await b.close()
asyncio.run(main())
