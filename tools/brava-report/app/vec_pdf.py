import asyncio, json, os, sys
from playwright.async_api import async_playwright
OUT=sys.argv[1]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg=await b.new_page(viewport={"width":1920,"height":1080})
        await pg.goto("file://"+__import__("os").environ.get("BRAVA_BASE","/home/claude")+"/app/out/index.html#bol-cover"); await pg.wait_for_function("window.BTE&&window.BTE.pagesSvg",timeout=60000); await pg.wait_for_timeout(1500)
        svgs=await pg.evaluate("window.BTE.pagesSvg()")
        print(len(svgs))
        # tamanho do sheet: 1680x1188 (W/H do sheet pode vir com width/height próprios)
        import re
        svgs=[re.sub(r'url\(#([^)]+)\)',lambda m,i=i:f'url(#p{i}_{m.group(1)})',re.sub(r'id="([^"]+)"',lambda m,i=i:f'id="p{i}_{m.group(1)}"',s_)) for i,s_ in enumerate(svgs)]
        html='<html><head><meta charset="utf-8"><style>@page{size:1680px 1188px;margin:0}body{margin:0}div.pg{width:1680px;height:1188px;page-break-after:always;overflow:hidden}div.pg:last-child{page-break-after:auto}</style></head><body>'+''.join(f'<div class="pg">{s}</div>' for s in svgs)+'</body></html>'
        open('/tmp/vec.html','w').write(html)
        p2=await b.new_page(); await p2.goto("file:///tmp/vec.html"); await p2.wait_for_timeout(2500)
        await p2.pdf(path=OUT,width="1680px",height="1188px",print_background=True,margin={"top":"0","bottom":"0","left":"0","right":"0"})
        await b.close()
asyncio.run(main())
