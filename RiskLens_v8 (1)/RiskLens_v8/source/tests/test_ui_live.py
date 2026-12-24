import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
RUN_DEFAULT = os.path.abspath(os.path.join(HERE, "..", "..", "run_with_device_protection"))
OUT = os.path.join(HERE, "screenshots"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME")   # optional path to a Chrome/Chromium executable
def launch(p):
    kw = {"executable_path": CHROME} if CHROME else {}
    return p.chromium.launch(args=["--no-proxy-server"], **kw)
import os, subprocess, sys, time, tempfile
from playwright.sync_api import sync_playwright
RUN=sys.argv[1] if len(sys.argv)>1 else RUN_DEFAULT; PORT="5110"; PASS="Maasai-river-lantern-4471"; res=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m)
H=tempfile.mkdtemp(); [os.makedirs(os.path.join(H,d)) for d in ("Downloads","Desktop")]
import shutil; shutil.rmtree(os.path.join(RUN,"data"),ignore_errors=True)
srv=subprocess.Popen([sys.executable,"serve.py"],cwd=RUN,env=dict(os.environ,RISKLENS_PORT=PORT,HOME=H),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
  with sync_playwright() as p:
    b=launch(p); pg=b.new_page(viewport={"width":1440,"height":1000}); errs=[]
    pg.on("pageerror",lambda x:errs.append(str(x))); pg.on("dialog",lambda d:d.accept())
    pg.goto(f"http://127.0.0.1:{PORT}/"); pg.fill("#p1",PASS);pg.fill("#p2",PASS);pg.check("#ack");pg.click("#setup .btn");pg.wait_for_selector("#rc");pg.check("#saved");pg.click("#go");pg.wait_for_selector(".side")
    pg.click("text=Load sample data"); pg.wait_for_selector("#wgrid")
    ok(pg.locator("#greet").count()==1,"greeting bar"); ok(pg.locator("#lvwidget").count()==1 and pg.evaluate("[...document.querySelectorAll('#wgrid>.w')].map(w=>w.dataset.w)[1]")=="live","live widget right under the hero")
    ok(pg.locator("#livechip.off").count()==1,"top-bar chip shows off")
    pg.click("#livechip"); pg.wait_for_selector("#lvstart"); pg.screenshot(path=OUT+"/live_off.png")
    pg.click("#lvstart"); pg.wait_for_selector("#lvstop",timeout=10000); ok(True,"live protection starts from the page")
    time.sleep(3.5); ok(pg.locator("#livechip.ok").count()==1,"chip turns green")
    open(os.path.join(H,"Downloads","test.pdf.exe"),"w").write("not really a program")
    pg.wait_for_selector(".ev8.s-high",timeout=15000); ok(True,"disguised download appears in the stream")
    pg.wait_for_selector(".toast8.s-high",timeout=8000); ok(True,"toast alert pops up")
    ok(pg.locator("#livechip.warn").count()==1,"chip shows attention")
    W=tempfile.mkdtemp(); [open(os.path.join(W,f"doc{i}.txt"),"w").write("x") for i in range(30)]
    pg.evaluate(f"api('fim/baseline',{{path:{W!r}}})"); time.sleep(6)
    for i in range(30): os.rename(os.path.join(W,f"doc{i}.txt"),os.path.join(W,f"doc{i}.txt.crypt"))
    pg.wait_for_selector(".ev8.s-critical",timeout=15000); ok("ransomware" in pg.inner_text(".ev8.s-critical").lower(),"ransomware burst raises a critical alert")
    ok(pg.locator("#livechip.crit").count()==1 and pg.locator(".orb8.big.crit").count()==1,"page and chip turn red")
    pg.fill("#cvpath",W); pg.click("#cvplace"); time.sleep(4); ok("Intact" in pg.inner_text("#cvlist"),"tripwires listed as intact")
    pg.screenshot(path=OUT+"/live_on.png", full_page=True)
    pg.click(".ev8.s-critical [data-inc]"); pg.wait_for_selector("ol.steps"); ok("ransom" in pg.evaluate("incs().at(-1).type") and "live protection" in pg.evaluate("incs().at(-1).notes"),"incident opened from the alert")
    pg.evaluate("location.hash='dashboard'"); pg.wait_for_selector("#lvwidget"); time.sleep(3.5); ok(pg.locator(".lvwe").count()>=1,"dashboard widget streams recent events")
    pg.screenshot(path=OUT+"/dash8.png", full_page=True)
    pg.keyboard.press("Control+j"); pg.wait_for_selector("#cpin"); pg.fill("#cpin","what is happening right now?"); pg.press("#cpin","Enter"); time.sleep(.6); ok("Live protection is" in pg.locator("#cplog .msg.bot").last.inner_text(),"Copilot reports live status"); pg.keyboard.press("Control+j")
    pg.evaluate("location.hash='live'"); pg.wait_for_selector("#lvackall"); pg.click("#lvackall"); time.sleep(3.5); ok(pg.locator("#livechip.ok").count()==1,"marking reviewed returns to Protected")
    pg.keyboard.press("Control+Shift+L"); pg.wait_for_selector("#login"); open(os.path.join(H,"Desktop","salary.docx.scr"),"w").write("x"); time.sleep(6)
    pg.fill("#pw",PASS); pg.click("#login .btn"); pg.wait_for_function("!document.body.classList.contains('locked')",timeout=30000)
    pg.wait_for_selector(".toast8",timeout=10000); ok("while you were away" in pg.inner_text("#toasts"),"alerts raised while locked are announced on unlock")
    pg.evaluate("location.hash='live'"); pg.wait_for_selector("#lvstop"); pg.uncheck("#lvauto") if pg.is_checked("#lvauto") else None; pg.click("#lvstop"); pg.wait_for_selector("#lvstart",timeout=10000); ok(True,"stops")
    ok(not errs,"no page errors "+str(errs[:2]))
    b.close()
finally: srv.terminate()
print(sum(res),"/",len(res))
