import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); RUN=sys.argv[1] if len(sys.argv)>1 else os.path.abspath(os.path.join(HERE,"..","..","run_with_device_protection"))
OUT=os.path.join(HERE,"screenshots"); os.makedirs(OUT,exist_ok=True)
PORT="5130"; PASS="Maasai-river-lantern-4471"; res=[]
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m)
srv=subprocess.Popen([sys.executable,"serve.py"],cwd=RUN,env=dict(os.environ,RISKLENS_PORT=PORT),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
  with sync_playwright() as p:
    kw={"executable_path":os.environ["CHROME"]} if os.environ.get("CHROME") else {}
    b=p.chromium.launch(args=["--no-proxy-server"],**kw); pg=b.new_page(viewport={"width":1440,"height":1000}); errs=[]
    pg.on("pageerror",lambda x:errs.append(str(x))); pg.on("dialog",lambda d:d.accept())
    pg.goto(f"http://127.0.0.1:{PORT}/"); pg.fill("#p1",PASS);pg.fill("#p2",PASS);pg.check("#ack");pg.click("#setup .btn");pg.wait_for_selector("#rc");pg.check("#saved");pg.click("#go");pg.wait_for_selector(".side")
    pg.click("text=Load sample data"); pg.wait_for_selector("#wgrid")
    ok(pg.locator(".wstabs button").count()==4,"four workspaces"); ok(pg.locator("#wgrid .w[data-w=setup]:not([hidden])").count()==1,"setup checklist on Overview")
    pg.screenshot(path=OUT+"/pro_overview.png")
    vis=lambda: pg.evaluate("[...document.querySelectorAll('#wgrid>.w:not([hidden])')].map(w=>w.dataset.w)")
    pg.click(".wstabs [data-wspace=risk]"); time.sleep(.6); ok(vis()[:3]==["riskdist","heat","threats"],"Risk workspace layout: "+str(vis()))
    pg.click(".wstabs [data-wspace=ops]"); time.sleep(.6); ok(vis()[0]=="opsw" and pg.locator(".opt").count()==6,"Operations snapshot"); pg.screenshot(path=OUT+"/pro_ops.png")
    pg.click(".wstabs [data-wspace=comp]"); time.sleep(.6); ok(vis()[0]=="compw" and pg.locator(".cm").count()==5 and pg.locator(".nistbars div").count()>=5,"Compliance snapshot"); pg.screenshot(path=OUT+"/pro_comp.png")
    # customise only affects the current workspace
    pg.click("#custom7"); pg.click("#wgrid .w[data-w=journey] [data-wh]"); pg.click("#wdone")
    pg.click(".wstabs [data-wspace=overview]"); time.sleep(.5); pg.click(".wstabs [data-wspace=comp]"); time.sleep(.5)
    ok("journey" not in vis() and pg.evaluate("store.prefs.ws")=="comp","each workspace keeps its own layout")
    pg.click(".wstabs [data-wspace=overview]"); time.sleep(.5); ok("setup" in vis(),"overview untouched")
    # command palette
    pg.keyboard.press("Control+k"); pg.wait_for_selector("#ckq"); ok(pg.locator(".ck-g").count()>=2,"palette opens with commands and pages")
    pg.fill("#ckq","backup"); time.sleep(.2); groups=pg.evaluate("[...document.querySelectorAll('.ck-g')].map(g=>g.textContent)"); ok("Controls" in groups and "Commands" in groups,"search spans commands and controls: "+str(groups))
    pg.fill("#ckq","payroll"); time.sleep(.2); ok("Payroll bureau" in pg.inner_text("#ckl"),"finds suppliers")
    pg.fill("#ckq","> timeline"); time.sleep(.2); pg.keyboard.press("Enter"); pg.wait_for_selector(".tlbar"); ok(True,"command runs: timeline opens")
    ok(pg.locator(".tl li").count()>=3,"timeline has entries"); pg.click("[data-tlf=assess]"); time.sleep(.3); ok(pg.locator(".tl li").count()>=1 and pg.locator(".tl li.t-access").count()==0,"timeline filter"); pg.screenshot(path=OUT+"/pro_timeline.png",full_page=False)
    pg.keyboard.press("Control+k"); pg.fill("#ckq","mfa"); time.sleep(.2); pg.keyboard.press("Enter"); pg.wait_for_selector(".c360"); ok("where it protects you" in pg.inner_text(".c360").lower(),"control opens Control 360")
    # control 360 from the dashboard
    pg.keyboard.press("Escape"); pg.evaluate("location.hash='dashboard'"); pg.wait_for_selector(".wstabs"); pg.click(".wstabs [data-wspace=risk]"); pg.wait_for_selector(".essentials"); pg.click(".essentials [data-control] >> nth=0"); pg.wait_for_selector(".c360")
    t=pg.inner_text(".c360").lower(); ok("iso" in t and "attack path stage" in t and "kenya threat" in t,"Control 360 links scenarios, paths, threats, frameworks")
    q=pg.evaluate("document.querySelector('.c360').dataset.q")
    pg.fill("#c3note","Admin console screenshot"); pg.click("#c3ev"); time.sleep(.3); ok(pg.evaluate(f"latest().evidence['{q}'].has===true && !!latest().evidence['{q}'].date"),"confirm evidence from Control 360")
    pg.wait_for_selector(".c360")
    if pg.locator("#c3own").count()==0:
        pg.keyboard.press("Escape"); q=pg.evaluate("latest().actions.find(x=>x.qid&&x.status!=='Resolved').qid"); pg.evaluate(f"RLpro.c360(latest(),'{q}')"); pg.wait_for_selector("#c3own")
    pg.fill("#c3own","IT lead"); pg.fill("#c3cost","25000"); pg.click("#c3save"); time.sleep(.3); ok(pg.evaluate(f"actionOf(latest(),'{q}').owner")=="IT lead","edit action from Control 360")
    pg.screenshot(path=OUT+"/pro_c360.png"); pg.keyboard.press("Escape")
    # shortcuts and breadcrumbs
    pg.keyboard.press("?"); pg.wait_for_selector(".kbt"); ok(True,"? opens shortcuts"); pg.keyboard.press("Escape")
    pg.keyboard.press("g"); pg.keyboard.press("r"); time.sleep(.5); ok(pg.evaluate("location.hash")=="#risks","G then R navigates")
    ok("RESILIENCE" in pg.evaluate("document.querySelector('main header .htxt').dataset.crumb") or "OVERVIEW" in pg.evaluate("document.querySelector('main header .htxt').dataset.crumb"),"breadcrumb set: "+pg.evaluate("document.querySelector('main header .htxt').dataset.crumb"))
    ok(not errs,"no page errors "+str(errs[:2]))
    b.close()
finally: srv.terminate()
print(sum(res),"/",len(res))
