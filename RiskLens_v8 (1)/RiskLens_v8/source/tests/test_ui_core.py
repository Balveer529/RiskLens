import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
RUN_DEFAULT = os.path.abspath(os.path.join(HERE, "..", "..", "run_with_device_protection"))
OUT = os.path.join(HERE, "screenshots"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME")   # optional path to a Chrome/Chromium executable
def launch(p):
    kw = {"executable_path": CHROME} if CHROME else {}
    return p.chromium.launch(args=["--no-proxy-server"], **kw)
import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright
RUN=sys.argv[1] if len(sys.argv)>1 else RUN_DEFAULT; PORT="5095"; PASS="Maasai-river-lantern-4471"; res=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m)
srv=subprocess.Popen([sys.executable,"serve.py"],cwd=RUN,env=dict(os.environ,RISKLENS_PORT=PORT),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
  with sync_playwright() as p:
    b=launch(p); ctx=b.new_context(viewport={"width":1440,"height":1000},accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda x:errs.append(str(x))); pg.on("dialog",lambda d:d.accept())
    pg.goto(f"http://127.0.0.1:{PORT}/"); pg.fill("#p1",PASS);pg.fill("#p2",PASS);pg.check("#ack");pg.click("#setup button[class*=btn]");pg.wait_for_selector("#rc");pg.check("#saved");pg.click("#go");pg.wait_for_selector(".side")
    pg.click("text=Load sample data"); pg.wait_for_selector(".hero6")
    ok(pg.locator(".gauge6").count()==1,"posture gauge on dashboard")
    ok(pg.locator(".pillars .pil").count()==6,"six pillars")
    # notifications
    pg.click("#ntfbtn"); pg.wait_for_selector("#drawer .feed6"); ok(pg.locator("#drawer .feed6 li").count()>=4,"notification drawer lists items"); pg.keyboard.press("Escape")
    # simulator
    pg.evaluate("location.hash='simulate/ransom'"); pg.wait_for_selector("#simplay"); pg.click("#simplay"); time.sleep(6)
    t=pg.inner_text("#simlog"); ok("Contained" in t or "all the way" in t,"simulation plays to an outcome")
    pg.check("[data-wi]:not([disabled]) >> nth=0"); pg.wait_for_selector(".wi"); ok(pg.locator(".wi").count()>=1,"what-if marks stage")
    pg.click("#wiplan"); ok("In Progress" in pg.inner_text("#wimsg") or "already" in pg.inner_text("#wimsg"),"what-if starts actions")
    # risks
    pg.evaluate("location.hash='risks'"); pg.wait_for_selector("#nradd"); pg.fill("#nrt","Only one person can run payroll"); pg.click("#nradd"); pg.wait_for_selector("text=C1")
    ok(pg.evaluate("store.risks.custom.length")==1,"custom risk added")
    pg.click("tr[data-risk='a:ransom']"); pg.wait_for_selector("#rsave"); pg.select_option("#rtr","Accept"); pg.click("#rsave"); ok("why" in pg.inner_text("#rmsg"),"accepting needs a reason")
    pg.fill("#rnote","Board agreed 2026"); pg.fill("#rown","Director"); pg.click("#rsave"); time.sleep(.5); ok(pg.evaluate("store.risks.auto.ransom.owner")=="Director","risk owner saved")
    # vendors
    pg.evaluate("location.hash='vendors'"); pg.wait_for_selector("#vadd"); n0=pg.evaluate("store.vendors.length"); pg.fill("#vn","Web host"); pg.select_option("#vd","personal"); pg.click("#vadd"); time.sleep(.3)
    ok(pg.evaluate("store.vendors.length")==n0+1,"supplier added"); pg.click("[data-vrev] >> nth=0"); time.sleep(.3); ok(pg.evaluate("!!store.vendors[0].reviewed"),"supplier review recorded")
    pg.evaluate("location.hash='dpa'"); time.sleep(.6); ok("Supplier Risk" in pg.inner_text("#content"),"DPA page links to supplier contracts")
    pg.evaluate("location.hash='roadmap'"); pg.wait_for_selector(".lanes"); ok(pg.locator(".lane").count()>=6,"roadmap lanes")
    # security
    pg.evaluate("location.hash='security'"); pg.wait_for_selector("#shieldsw"); pg.click("label.switch"); time.sleep(.4); ok(pg.evaluate("store.prefs.shield")==True,"privacy shield on")
    # backup roundtrip
    pg.evaluate("location.hash='backup'"); pg.wait_for_selector("#bk")
    with pg.expect_download() as d: pg.click("#bk")
    path=d.value.path(); data=json.load(open(path)); ok(len(data.get("vendors",[]))==4 and data["risks"]["custom"],"backup contains suppliers and risks")
    pg.evaluate("store.vendors=[];store.risks={}"); pg.set_input_files("#rs",path); time.sleep(1.5)
    ok(pg.evaluate("store.vendors.length")==4 and pg.evaluate("store.risks.custom.length")==1 and pg.evaluate("store.risks.auto.ransom.treat")=="Accept","restore brings them back")
    ok(pg.evaluate("!!store.lastBackup"),"backup date recorded")
    # excel
    with pg.expect_download() as d: pg.click("[data-do=export]")
    import zipfile; z=zipfile.ZipFile(d.value.path()); wb=z.read("xl/workbook.xml").decode(); ok("Risk Register" in wb and "Suppliers" in wb and "Posture" in wb,"Excel has new sheets")
    # lock, wrong pass, show warning
    pg.keyboard.press("Control+Shift+L"); pg.wait_for_selector("#login"); pg.fill("#pw","wrong-passphrase-1"); pg.click("#login .btn"); time.sleep(2.5)
    pg.evaluate("loginView()"); time.sleep(.3); t=pg.inner_text(".lastacc"); ok("1 failed attempt" in t,"lock screen warns of failed attempt: "+t)
    ok(pg.locator(".lockart").count()==1,"access panel art present")
    pg.fill("#pw",PASS); pg.click("#login .btn"); pg.wait_for_function("!document.body.classList.contains(\"locked\")",timeout=30000); ok(True,"unlock works")
    ok(pg.locator("#ntfbtn .count").inner_text()!="","bell shows count"); pg.click("#ntfbtn"); ok("failed unlock" in pg.inner_text("#drawer"),"notification about failed unlock")
    pg.keyboard.press("Escape"); pg.screenshot(path=OUT+"/after.png")
    pg.evaluate("location.hash='simulate/fraud'"); pg.click("#simplay"); time.sleep(4); pg.screenshot(path=OUT+"/simplay.png")
    for h in ["assess","actions","planner","frameworks","device","respond","routine","scenarios","paths","assurance","exposure","budget","insurance","brief","password","phishing","method","incident","templates","history","report/1","certificate/1"]:
        pg.evaluate(f"location.hash='{h}'"); time.sleep(.35)
    ok(not errs,"no page errors: "+str(errs[:3]))
    b.close()
finally: srv.terminate()
print(sum(res),"/",len(res))
