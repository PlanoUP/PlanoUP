import asyncio, os
import os as _os; BASE = _os.environ.get("BRAVA_BASE", "/home/claude")
from playwright.async_api import async_playwright
URL="file://"+BASE+"/app/out/index.html"; OUT=BASE+"/app/shots"; os.makedirs(OUT,exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        ctx=await b.new_context(viewport={"width":1920,"height":1080},accept_downloads=True)
        pg=await ctx.new_page(); errs=[]
        pg.on("console",lambda m: errs.append(f"{m.type}: {m.text}") if m.type in("error","warning") else None)
        pg.on("pageerror",lambda e: errs.append(f"pageerror: {e}"))
        await pg.goto(URL+"#reportview"); await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f"{OUT}/reportview_full.png")
        async with pg.expect_download(timeout=240000) as dl:
            await pg.get_by_role("button",name="Relatório semanal completo").click()
        d=await dl.value; path=f"{OUT}/{d.suggested_filename}"; await d.save_as(path)
        print("download",d.suggested_filename,os.path.getsize(path))
        await pg.wait_for_timeout(500); await pg.screenshot(path=f"{OUT}/reportview_after.png")
        print("\n".join(errs[:20]) or "sem erros")
        await b.close()
asyncio.run(main())
