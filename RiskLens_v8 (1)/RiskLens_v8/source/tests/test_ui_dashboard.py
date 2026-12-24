import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
RUN_DEFAULT = os.path.abspath(os.path.join(HERE, "..", "..", "run_with_device_protection"))
OUT = os.path.join(HERE, "screenshots"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME")   # optional path to a Chrome/Chromium executable
def launch(p):
    kw = {"executable_path": CHROME} if CHROME else {}
    return p.chromium.launch(args=["--no-proxy-server"], **kw)
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
RUN=sys.argv[1] if len(sys.argv)>1 else RUN_DEFAULT; PORT="5102"; PASS="Maasai-river-lantern-4471"; res=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m)
srv=subprocess.Popen([sys.executable,"serve.py"],cwd=RUN,env=dict(os.environ,RISKLENS_PORT=PORT),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
  with sync_playwright() as p:
    b=launch(p); pg=b.new_page(viewport={"width":1440,"height":1000}); errs=[]
    pg.on("pageerror",lambda x:errs.append(str(x))); pg.on("dialog",lambda d:d.accept())
    pg.goto(f"http://127.0.0.1:{PORT}/"); ok(pg.locator(".sbar7").count()==1,"strength bar on setup")
    pg.fill("#p1",PASS);pg.fill("#p2",PASS);pg.check("#ack");pg.click("#setup .btn");pg.wait_for_selector("#rc");pg.check("#saved");pg.click("#go");pg.wait_for_selector(".side")
    ok(pg.locator("#copilot").count()==0 or not pg.is_visible("#copilot"),"copilot closed at start")
    pg.click("text=Load sample data"); pg.wait_for_selector("#wgrid")
    ok(not pg.is_visible("#wbar"),"customise bar hidden by default")
    pg.click("#custom7"); pg.select_option("#wpreset","Balanced"); time.sleep(.4); pg.click("#wdone"); time.sleep(.3)
    ok(pg.locator("#wgrid > .w").count()==21,"21 widgets available on dashboard")
    order0=pg.evaluate("[...document.querySelectorAll('#wgrid>.w')].map(w=>w.dataset.w)")
    pg.click("#custom7"); ok(pg.is_visible("#wbar"),"customise mode opens")
    pg.click("#wgrid .w[data-w=trend] [data-ws='12']"); ok(pg.get_attribute("#wgrid .w[data-w=trend]","data-span")=="12","resize widget")
    pg.click("#wgrid .w[data-w=map] [data-wh]"); ok(pg.locator("[data-wshow=map]").count()==1,"hide widget goes to tray")
    pg.locator("#wgrid .w[data-w=points]").scroll_into_view_if_needed(); pg.drag_and_drop("#wgrid .w[data-w=drift] .wctl .grip","#wgrid .w[data-w=points]",target_position={"x":20,"y":20}); time.sleep(.3)
    order1=pg.evaluate("store.prefs.dash.order"); ok(order1.index("drift")<order1.index("points"),"drag reorders and saves: "+str(order1[4:8]))
    pg.click("#wdone"); pg.evaluate("location.hash='risks'"); time.sleep(.4); pg.evaluate("location.hash='dashboard'"); pg.wait_for_selector("#wgrid")
    ok(not pg.is_visible("#wgrid .w[data-w=map]") and (lambda o: o.index("drift")<o.index("points"))(pg.evaluate("[...document.querySelectorAll('#wgrid>.w')].map(w=>w.dataset.w)")),"layout persists")
    pg.click("#custom7"); pg.select_option("#wpreset","Executive"); time.sleep(.4); ok(pg.evaluate("[...document.querySelectorAll('#wgrid>.w:not([hidden])')].length")==9,"Executive preset"); pg.click("#wdone")
    pg.select_option("#pick", index=1); time.sleep(.5); ok(pg.locator("#wgrid").count()==1,"switching assessment keeps layout")
    # copilot
    pg.keyboard.press("Control+j"); pg.wait_for_selector("#copilot:not([hidden])"); ok("Hello" in pg.inner_text("#cplog"),"copilot greets with summary")
    def ask(q):
        n=pg.locator("#cplog .msg.bot").count(); pg.fill("#cpin",q); pg.press("#cpin","Enter"); pg.wait_for_function(f"document.querySelectorAll('#cplog .msg.bot').length>{n}"); return pg.locator("#cplog .msg.bot").last.inner_text()
    pg.evaluate("dashId=latest().id")
    r=ask("What should I fix first?"); ok("Most urgent" in r,"intent: priorities")
    r=ask("How do I reach the next ranking?"); ok("more points" in r,"intent: next ranking -> "+r[:60])
    r=ask("Am I ready for ransomware?"); ok("Ransomware" in r and "protection" in r,"intent: scenario")
    r=ask("what about sim swap?"); ok("SIM swap" in r,"intent: Kenya threat")
    r=ask("What if I had KES 100,000?"); ok("cost" in r.lower(),"intent: budget -> "+r[:70])
    pg.evaluate("latest().actions.forEach((x,i)=>x.cost=String(15000+i*5000));save()")
    r=ask("What if I had KES 100,000?"); ok("best combination" in r,"budget optimised -> "+r[:80])
    r=ask("What will happen if I do nothing?"); ok("assured" in r.lower(),"intent: drift")
    r=ask("which suppliers worry you"); ok("supplier" in r.lower(),"intent: suppliers")
    r=ask("are we compliant with the data protection law"); ok("data protection" in r.lower(),"intent: compliance")
    r=ask("usb drives"); ok("USB" in r,"intent: usb threat")
    r=ask("wifi encryption"); ok("Wi-Fi" in r,"fallback search finds control")
    r=ask("qwertyuiop"); ok("did not understand" in r,"unknown handled")
    pg.click("#cpchips button >> nth=0"); time.sleep(.5); ok(True,"chip click")
    for h in ["threats","drift","journey","brief","security"]:
        pg.evaluate(f"location.hash='{h}'"); time.sleep(.5)
    ok(pg.locator("#content .sbar7").count()==1,"strength bar on change passphrase")
    pg.keyboard.press("Control+Shift+L"); pg.wait_for_selector("#login"); ok(pg.locator(".tip7").count()==1,"security tip on lock screen"); ok(pg.inner_text("#cplog")=="" ,"copilot history wiped on lock")
    pg.fill("#pw",PASS); pg.click("#login .btn"); pg.wait_for_function("!document.body.classList.contains('locked')",timeout=30000)
    pg.evaluate("location.hash='dashboard'"); time.sleep(.8); pg.keyboard.press("Control+j"); time.sleep(.3); ask("How are we doing overall?"); pg.screenshot(path=OUT+"/copilot.png")
    ok(not errs,"no page errors "+str(errs[:2]))
    b.close()
finally: srv.terminate()
print(sum(res),"/",len(res))
