import asyncio
from playwright.async_api import async_playwright
JS="""async(mode)=>{
  S.automove=mode;
  $('mode').value='vs';$('level').value='easy';beginGame(0,'ccw');
  await new Promise(r=>setTimeout(r,500));
  const st=initialState();st.pts=Array(24).fill(0);st.bar=[2,0];st.off=[0,0];
  st.pts[12]=13;                                // white: one on the bar, rest far
  for(const i of [18,19,20,21,22]) st.pts[i]=-2;   // black closes 5 points of white's entry area, 23 open
  st.pts[17]=-5;
  G.state=st;G.turn=W;G.phase='rolling';
  finishRoll(6,1);
  const n=aiTurns(G.state,W,G.rem).length;
  await new Promise(r=>setTimeout(r,4500));
  return {turns:n,bar:G.state.bar[0],phase:G.phase,turn:G.turn};
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for mode in ['on','off']:
            pg=await b.new_page(viewport={'width':1300,'height':800})
            errs=[];pg.on('pageerror',lambda e: errs.append(str(e)))
            await pg.goto('file:///home/claude/work/shesh-besh.html'); await pg.wait_for_timeout(1500)
            print(mode, await pg.evaluate(JS,mode), errs)
            await pg.close()
        await b.close()
asyncio.run(main())
