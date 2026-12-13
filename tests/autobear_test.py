import asyncio
from playwright.async_api import async_playwright
JS="""async(mode)=>{
  S.autobear=mode;
  $('mode').value='vs';$('level').value='easy';beginGame(0,'ccw');
  await new Promise(r=>setTimeout(r,500));
  tweens.length=0;
  const st=initialState();st.pts=Array(24).fill(0);st.bar=[0,0];st.off=[13,0];
  st.pts[0]=1;st.pts[2]=1;            // white: two checkers at home (1- and 3-points)
  st.pts[23]=-15;                     // black far away
  G.state=st;G.turn=W;G.phase='rolling';
  finishRoll(6,5);                    // both bear off: only one way
  const t0={off:G.state.off[0],phase:G.phase};
  await new Promise(r=>setTimeout(r,4000));
  // and a forced move in the middle game (not bearing off) still auto-plays
  return {before:t0,after:{off:G.state.off[0],phase:G.phase},note:G.note&&G.note.text};
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for mode in ['off','on']:
            pg=await b.new_page(viewport={'width':1300,'height':800})
            errs=[];pg.on('pageerror',lambda e: errs.append(str(e)))
            await pg.goto('file:///home/claude/work/shesh-besh.html'); await pg.wait_for_timeout(1500)
            print(mode, await pg.evaluate(JS,mode), errs)
            await pg.close()
        await b.close()
asyncio.run(main())
