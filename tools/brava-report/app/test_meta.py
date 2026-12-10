import asyncio
import os as _os; BASE = _os.environ.get("BRAVA_BASE", "/home/claude")
from playwright.async_api import async_playwright
U="file://"+BASE+"/app/out/index.html#sheet-TQ-41004"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx=await b.new_context(viewport={"width":1920,"height":1080},accept_downloads=True); pg=await ctx.new_page(); errs=[]
        pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.goto(U); await pg.wait_for_timeout(2500)
        await pg.get_by_title("Abrir o registro fotográfico").click(); await pg.wait_for_timeout(800)
        inp=pg.locator("input[list]").first; print("act input", await inp.count(), await inp.is_editable())
        opts=await pg.locator("datalist option").count(); print("datalist options",opts)
        await inp.fill("12 · Realizar Lavagem Fina do Fundo"); await inp.press("ArrowRight")
        ta=pg.locator("textarea").first; await ta.fill("Lavagem fina do fundo com hidrojato, frente norte.")
        await pg.wait_for_timeout(1200); await pg.screenshot(path="shots/gal_meta.png")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        print("url after typing",pg.url.split('#')[1])
        await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.get_by_title("Abrir o registro fotográfico").click(); await pg.wait_for_timeout(800)
        print("persist act:",await pg.locator("input[list]").first.input_value()); print("persist cap:",await pg.locator("textarea").first.input_value())
        await pg.keyboard.press("Escape"); await pg.goto("file://"+BASE+"/app/out/index.html#reportview"); await pg.wait_for_timeout(3000)
        async with pg.expect_download(timeout=240000) as dl: await pg.get_by_role("button",name="Relatório semanal completo").click()
        d=await dl.value; await d.save_as("shots/meta_full.pdf"); print("pdf ok")
        print(errs or "sem erros"); await b.close()
asyncio.run(main())
