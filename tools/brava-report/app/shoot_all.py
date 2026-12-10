import sys, asyncio, os
import os as _os; BASE = _os.environ.get("BRAVA_BASE", "/home/claude")
from playwright.async_api import async_playwright
URL = "file://" + os.path.abspath(sys.argv[1] if len(sys.argv)>1 else "out/index.html")
OUT = sys.argv[2] if len(sys.argv)>2 else BASE+"/app/shots_all"
os.makedirs(OUT, exist_ok=True)
T=["TQ-41004","TQ-6313.004"]; A=["TQ-1222.36","TQ-1222.25","TQ-1222.33","TQ-1222.35"]
keys=["opening","safety","team","overview","integrated","consolidated","deliveries","nexttanks","map","unit-TAG"]+[f"{k}-{t}" for t in T for k in("sheet","planning")]+["unit-ATI"]+[f"{k}-{t}" for t in A for k in("sheet","planning")]+["finance","scurve","milestones","constraints","report","panel","closing"]
if len(sys.argv)>3: keys=sys.argv[3].split(",")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        page = await (await b.new_context(viewport={"width":1920,"height":1080})).new_page()
        errs=[]
        page.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
        page.on("console", lambda m: errs.append(f"{m.type}: {m.text}") if m.type=="error" else None)
        for i,k in enumerate(keys):
            await page.goto(URL+"#"+k); await page.wait_for_timeout(3000)
            await page.screenshot(path=f"{OUT}/{i:02d}_{k}.png")
        print("\n".join(errs[:20]) or "sem erros")
        await b.close()
asyncio.run(main())
